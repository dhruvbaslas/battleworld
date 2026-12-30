// Battleworld v2.0 — Zero-Build Web Push Crypto Engine (RFC 8292 VAPID ES256 + RFC 8291 aes128gcm)
// Uses native Web Crypto API only — works identically in Cloudflare Workers, Durable Objects & Node 22+.
// Zero runtime npm dependencies.

const enc = new TextEncoder();

export function b64urlEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(str) {
  const norm = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concatBytes(...chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out;
}

// Convert DER-encoded ECDSA signature (if returned by runtime) to raw 64-byte IEEE P1363 (r||s)
function ensureRawEcdsaSig(sigBuf) {
  const bytes = new Uint8Array(sigBuf);
  if (bytes.length === 64) return bytes;
  if (bytes[0] !== 0x30) return bytes;
  let off = 2;
  if (bytes[1] & 0x80) off = 2 + (bytes[1] & 0x7f);
  if (bytes[off] !== 0x02) throw new Error('Invalid DER signature');
  const rLen = bytes[off + 1];
  const rStart = off + 2;
  const r = bytes.slice(rStart, rStart + rLen);
  const sOff = rStart + rLen;
  if (bytes[sOff] !== 0x02) throw new Error('Invalid DER signature S');
  const sLen = bytes[sOff + 1];
  const s = bytes.slice(sOff + 2, sOff + 2 + sLen);
  const out = new Uint8Array(64);
  const rTrim = r[0] === 0 && r.length > 32 ? r.slice(1) : r;
  const sTrim = s[0] === 0 && s.length > 32 ? s.slice(1) : s;
  out.set(rTrim, 32 - rTrim.length);
  out.set(sTrim, 64 - sTrim.length);
  return out;
}

// Generate an ECDSA P-256 VAPID keypair ready for atomic storage in `internal_keys`
export async function generateVapidKeyPair() {
  const kp = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const pubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const privJwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  return {
    publicKeyRaw: b64urlEncode(pubRaw),
    privateKeyJwk: JSON.stringify(privJwk),
  };
}

// RFC 8292: Sign a VAPID ES256 JWT for the push service origin
export async function signVapidJwt({ audience, subject, publicKeyRaw, privateKeyJwk, expSeconds = 12 * 3600 }) {
  const jwk = typeof privateKeyJwk === 'string' ? JSON.parse(privateKeyJwk) : privateKeyJwk;
  const privKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = b64urlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payloadB64 = b64urlEncode(enc.encode(JSON.stringify({
    aud: audience,
    exp: nowSec + expSeconds,
    sub: subject || 'mailto:admin@battle-world.pages.dev',
  })));
  const signingInput = enc.encode(`${headerB64}.${payloadB64}`);
  const sig = ensureRawEcdsaSig(await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privKey,
    signingInput
  ));
  const jwt = `${headerB64}.${payloadB64}.${b64urlEncode(sig)}`;
  return {
    jwt,
    authorization: `vapid t=${jwt}, k=${publicKeyRaw}`,
  };
}

async function hkdfExtractAndExpand(salt, ikm, info, length) {
  const baseKey = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    baseKey,
    length * 8
  );
  return new Uint8Array(bits);
}

// RFC 8291 (aes128gcm) Payload Encryption
export async function encryptWebPushPayload(payload, p256dhB64, authB64) {
  const plaintext = typeof payload === 'string'
    ? enc.encode(payload)
    : enc.encode(JSON.stringify(payload));
  const uaPublicBytes = b64urlDecode(p256dhB64);
  const authSecret = b64urlDecode(authB64);

  if (uaPublicBytes.length !== 65 || uaPublicBytes[0] !== 0x04) {
    throw new Error('Invalid p256dh uncompressed P-256 public key');
  }
  if (authSecret.length !== 16) {
    throw new Error('Invalid auth secret length (expected 16 bytes)');
  }

  // Generate ephemeral sender ECDH P-256 keypair
  const asKeyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const asPublicBytes = new Uint8Array(await crypto.subtle.exportKey('raw', asKeyPair.publicKey));
  const uaPublicKey = await crypto.subtle.importKey(
    'raw',
    uaPublicBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  // ECDH shared secret (32 bytes)
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'ECDH', public: uaPublicKey },
    asKeyPair.privateKey,
    256
  ));

  // RFC 8291 Section 3.3 / 3.4 key schedule
  const keyInfo = concatBytes(enc.encode('WebPush: info\0'), uaPublicBytes, asPublicBytes);
  const ikm = await hkdfExtractAndExpand(authSecret, ecdhSecret, keyInfo, 32);

  // Random 16-byte salt for RFC 8188 aes128gcm content encoding
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);

  const cek = await hkdfExtractAndExpand(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfExtractAndExpand(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

  // Delimiter byte 0x02 marks final record (RFC 8188)
  const padded = concatBytes(plaintext, new Uint8Array([0x02]));
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, tagLength: 128 },
    aesKey,
    padded
  ));

  // RFC 8188 header: salt (16) || rs (4 BE uint32 = 4096) || idlen (1 = 65) || keyid (65)
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  const idlen = new Uint8Array([asPublicBytes.length]);
  return concatBytes(salt, rs, idlen, asPublicBytes, ciphertext);
}

// Helper for round-trip verification in unit tests (subscriber side)
export async function decryptWebPushPayload(encryptedBody, uaPrivateKey, uaPublicBytes, authSecret) {
  const salt = encryptedBody.slice(0, 16);
  const idlen = encryptedBody[20];
  const asPublicBytes = encryptedBody.slice(21, 21 + idlen);
  const ciphertext = encryptedBody.slice(21 + idlen);

  const asPublicKey = await crypto.subtle.importKey(
    'raw',
    asPublicBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'ECDH', public: asPublicKey },
    uaPrivateKey,
    256
  ));
  const keyInfo = concatBytes(enc.encode('WebPush: info\0'), uaPublicBytes, asPublicBytes);
  const ikm = await hkdfExtractAndExpand(authSecret, ecdhSecret, keyInfo, 32);
  const cek = await hkdfExtractAndExpand(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfExtractAndExpand(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const plainPadded = new Uint8Array(await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: nonce, tagLength: 128 },
    aesKey,
    ciphertext
  ));
  let end = plainPadded.length - 1;
  while (end >= 0 && plainPadded[end] === 0) end--;
  if (plainPadded[end] !== 0x02) throw new Error('Invalid RFC 8188 delimiter byte');
  return new TextDecoder().decode(plainPadded.slice(0, end));
}

// Send an encrypted Web Push message via standard fetch(); returns { ok, status, gone }
export async function sendWebPush(subscription, payloadObj, vapidKeys, { ttl = 86400, urgency = 'normal' } = {}) {
  const endpointUrl = new URL(subscription.endpoint);
  if (endpointUrl.protocol !== 'https:' && endpointUrl.hostname !== '127.0.0.1' && endpointUrl.hostname !== 'localhost') {
    return { ok: false, status: 400, gone: false, error: 'Insecure push endpoint' };
  }
  const { authorization } = await signVapidJwt({
    audience: endpointUrl.origin,
    subject: vapidKeys.subject || 'mailto:admin@battle-world.pages.dev',
    publicKeyRaw: vapidKeys.publicKeyRaw,
    privateKeyJwk: vapidKeys.privateKeyJwk,
  });
  const body = await encryptWebPushPayload(payloadObj, subscription.p256dh, subscription.auth);
  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': authorization,
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aes128gcm',
      'TTL': String(ttl),
      'Urgency': urgency,
    },
    body,
  });
  return {
    ok: res.status >= 200 && res.status < 300,
    status: res.status,
    gone: res.status === 404 || res.status === 410,
  };
}
