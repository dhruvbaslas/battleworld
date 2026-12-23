# Battleworld 2.0 — Phase 4 Production Security Architecture

This document defines the target **Phase 4 production architecture** to migrate Battleworld 2.0 from the local preview adapter (`LocalPreviewService` / `battleworld_2_local_preview_v1`) to a hardened, server-authoritative Firebase backend. **No Firebase services, credentials, or fake endpoints are deployed in Phase 1–3.**

---

## 1. Core Security Principles

1. **Zero Client Trust:** Clients never write XP, scores, mission completions, streak counts, achievements, relic claims, or faction totals directly to Firestore.
2. **Server-Authoritative Scoring & Idempotency:** Every reward-bearing mutation executes inside **Cloud Functions Gen 2** within a Firestore transaction keyed by an idempotency document ID.
3. **Strong Identity & Abuse Prevention:** Every callable/HTTPS endpoint requires both a verified **Firebase Auth ID Token** and a valid **Firebase App Check** token (reCAPTCHA Enterprise on web / App Attest on iOS).
4. **Least-Privilege IAM & Secret Hygiene:** Separate service accounts per function role; zero admin keys in client bundles; strict CORS allowlist.

---

## 2. Authentication & App Check

- **Anonymous-to-Permanent Upgrade:** Returning preview users can start anonymously (`signInAnonymously`) and later link Email/OAuth providers (`linkWithPopup` / `linkWithCredential`) without losing their `uid` or Passport.
- **ID Token Verification:** Cloud Functions verify `request.auth.uid` and token revocation status for sensitive actions (identity rename, recovery code redemption, permanent faction confirmation).
- **App Check Enforcement:** `enforceAppCheck: true` on all Gen 2 callable functions and Firestore App Check enforcement enabled in production to block scripted replay/scraping traffic.
- **Rate Limiting:** Per-UID and per-IP sliding-window counters (backed by Firestore/Memorystore) protecting `submitIntelAnswer`, `claimRelic`, `createCitizenId`, and `redeemRecoveryCode`.

---

## 3. Firestore Data Model

| Collection | Path | Client Read | Client Write | Purpose |
|---|---|---|---|---|
| `users` | `users/{uid}` | Owner only | **Deny** | Identity metadata (`citizenId`, `displayName`, `idSource`, `renameUsed`, `confirmedFaction`, `recoveryHash`, `recoverySalt`, `createdAt`) |
| `dailyAttempts` | `dailyAttempts/{uid}_{YYYY-MM-DD}` | Owner only | **Deny** | Server-selected 5 question IDs, locked per-question answers (`ansIndex`, `correct`, `answeredAt`), final score (`0..500`), `status` (`in_progress \| completed`). **Correct answer key is NEVER sent before lock.** |
| `missions` | `missions/{uid}_{YYYY-MM-DD}` | Owner only | **Deny** | Completed daily mission IDs (`realm_visitor`, `world_surveyor`, `daily_intelligence`, `lore_explorer`), distinct `visitedRealms`, `loreReadRealms` |
| `citizenStats` | `citizenStats/{uid}` | Owner (full) / Public (safe projection) | **Deny** | Authoritative `xp`, `level`, `streak`, `lastActiveDayUtc`, `achievements[]`, `relicCount` |
| `factions` | `factions/{factionId}` | Public read | **Deny** | Aggregated global totals (`memberCount`, `totalXp`, `weeklyScore`, `domainsHeld`) updated transactionally or via sharded counters |
| `relicEvents` | `relicEvents/{uid}_{relicId}` | Owner only | **Deny** | Immutable idempotent relic claim receipts (`relicId`, `claimedAt`, `xpGranted`) |
| `auditEvents` | `auditEvents/{eventId}` | **Deny** (admin/ops only) | **Deny** | Append-only security & integrity trail (`uid`, `action`, `idempotencyKey`, `ipHash`, `userAgentHash`, `ts`) |

Additional uniqueness index collection (server-only):
- `citizenIdReservations/{normalizedCitizenId}` → `{ uid, reservedAt }` guaranteeing atomic global uniqueness across all users.

---

## 4. Deny-Direct-Write Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }
    function isOwner(uid) {
      return isSignedIn() && request.auth.uid == uid;
    }

    match /users/{uid} {
      allow read: if isOwner(uid);
      allow write: if false; // Cloud Functions Gen 2 only
    }

    match /dailyAttempts/{attemptId} {
      allow read: if isSignedIn() && attemptId.matches('^' + request.auth.uid + '_[0-9]{4}-[0-9]{2}-[0-9]{2}$');
      allow write: if false;
    }

    match /missions/{missionId} {
      allow read: if isSignedIn() && missionId.matches('^' + request.auth.uid + '_[0-9]{4}-[0-9]{2}-[0-9]{2}$');
      allow write: if false;
    }

    match /citizenStats/{uid} {
      allow read: if isOwner(uid);
      allow write: if false;
    }

    match /factions/{factionId} {
      allow read: if true; // Public read-only global aggregates
      allow write: if false;
    }

    match /relicEvents/{eventId} {
      allow read: if isSignedIn() && eventId.matches('^' + request.auth.uid + '_.*');
      allow write: if false;
    }

    match /citizenIdReservations/{id} {
      allow read, write: if false; // Strictly server-only
    }

    match /auditEvents/{eventId} {
      allow read, write: if false; // Strictly server-only
    }

    // Default deny everything else
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 5. Cloud Functions Gen 2 Contracts (Matching `LocalPreviewService`)

| Function Name | Trigger | Validation & Transaction Logic |
|---|---|---|
| `getBootstrap` | Callable | Ensures user profile & today's `YYYY-MM-DD` UTC `dailyAttempts` / `missions` docs exist; returns sanitized Intel questions **without answer keys**. |
| `submitIntelAnswer` | Callable | Validates question belongs to today's server attempt and is not already answered. Grades server-side, locks question, updates `score`, writes `auditEvents`, awards `daily_intelligence` (`+150 XP`) and `Perfect Dispatch` (`500/500`) idempotently on Q5. |
| `recordRealmVisit` | Callable | Validates `domainId` against allowlist of 44 realms; adds to distinct `visitedRealms` set; completes `realm_visitor` (`+50 XP`) & `world_surveyor` (`+120 XP`) transactionally via idempotency key. |
| `recordLoreRead` | Callable | Validates `domainId` + minimum view nonce/timestamp; completes `lore_explorer` (`+60 XP`) once per UTC day. |
| `claimRelic` | Callable | Validates `relicId` against allowlist of 5 relics; atomically creates `relicEvents/{uid}_{relicId}` (fails safely as `alreadyClaimed` if exists) and grants `+75 XP`. |
| `confirmFaction` | Callable | Verifies `confirmedFaction == null`; validates `factionId` against 12 factions; locks permanently on `users/{uid}` and increments sharded counter on `factions/{factionId}`. |
| `upsertIdentity` / `renamePreviewId` | Callable | Validates regex/profanity/reserved blocklist; reserves `citizenIdReservations/{id}` inside transaction; enforces `0` renames for linked IDs and max `1` rename for eligible new IDs. |
| `generateRecoveryCode` / `redeemRecoveryCode` | Callable | Generates CSPRNG high-entropy code shown once to user; stores only **salted `scrypt` / `argon2id` hash**; rate-limited redemption rotates code immediately upon use. |

### Idempotency Pattern
Every reward write checks and creates an immutable marker inside the same Firestore transaction:
```ts
const ledgerRef = db.doc(`auditEvents/reward_${uid}_${key}`);
const existing = await tx.get(ledgerRef);
if (existing.exists) return { granted: false };
tx.create(ledgerRef, { uid, key, xpAmount, createdAt: FieldValue.serverTimestamp() });
tx.set(statsRef, { xp: FieldValue.increment(xpAmount) }, { merge: true });
```

---

## 6. Salted Cryptographic Recovery Codes

- Format: `BW-XXXX-XXXX-XXXX-XXXX` (≥ 80 bits of entropy from `crypto.randomBytes`).
- Storage: Never store plaintext recovery codes. Store `{ salt, hash, algo: 'scrypt', version: 1, rotatedAt }`.
- Comparison: Constant-time `crypto.timingSafeEqual`.
- Lifecycle: Single-use; successful redemption invalidates the old hash and issues a fresh recovery code, logging an `auditEvents` entry.

---

## 7. Restricted IAM & Operations

- **Function Runtime SA:** Grant only `roles/datastore.user` and minimal logging permissions. No `roles/owner` or `roles/editor` on runtime accounts.
- **No Unbounded Queries:** Enforce indexed queries with `limit()` caps and max payload validators (`zod`) on all callable inputs.
- **Monitoring:** Alerts on abnormal `submitIntelAnswer` error spikes, App Check failure rate, `redeemRecoveryCode` throttling, and daily Firestore write quotas.

---

## 8. Firebase Emulator Suite Verification Plan

Before production launch, execute automated tests against local Emulators (`auth`, `firestore`, `functions`):

1. **Security Rules Tests (`@firebase/rules-unit-testing`):**
   - Assert unauthenticated reads/writes are rejected everywhere except public read of `factions`.
   - Assert authenticated users cannot read another user's `users`, `dailyAttempts`, `missions`, `citizenStats`, or `relicEvents`.
   - Assert **all** direct client writes (`set`, `update`, `delete`) fail on every collection.
2. **Cloud Functions Integration Tests:**
   - Concurrent duplicate calls to `claimRelic`, `recordRealmVisit`, `recordLoreRead`, and `submitIntelAnswer` grant XP **exactly once**.
   - Replaying a completed UTC day returns locked state with `0` extra XP.
   - `getBootstrap` never leaks `ans` keys before a question is answered.
   - `citizenIdReservations` blocks duplicate claims across two simultaneous users.
   - `confirmFaction` rejects a second faction change once confirmed.
   - `redeemRecoveryCode` rejects invalid codes, enforces rate limits, and rotates on success.
3. **End-to-End Staging Gate:**
   - Run Playwright against Firebase Hosting staging URL with real Auth + App Check debug token → validate mobile iPhone 15 Safari & desktop Chrome/Edge/Firefox flows prior to public rollout.
