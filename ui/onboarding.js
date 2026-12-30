// Battleworld v2.0 — First-60-Seconds Onboarding & Spotlight Walkthrough Controller
import { safeGet, safeSet } from '../core/state.js';

export const ONBOARD_DONE_KEY = 'bw_onboard_tour_done_v1';

export const ONBOARD_STEPS = [
  {
    selector: null,
    title: 'Explore the 3D Planet',
    body: 'Drag to spin, pinch or scroll to zoom, and tap any glowing realm to inspect its Baron, Earth Twin, #1 MVP, notes, and wiki link.'
  },
  {
    selector: '#fab-layers',
    title: 'Map Controls & Feedback',
    body: 'Switch between 4 vivid themes, Era Scrubber (1984/2015/2026), 30s Tour, Subterranean cutaway, or send feedback anytime.'
  },
  {
    selector: '#app-search-pill',
    title: 'Search Everything',
    body: 'Jump to any of the 44 realms, 35 Watch/Read Guide movies & comics (like "Endgame"), citizen IDs, or mini-games from one bar.'
  },
  {
    selector: '[data-appview="play"]',
    title: 'Play & Unified Relic Hunt',
    body: 'Play Daily Mystery, shuffled Trivia Hub (240+ Qs), Daily Dilemma, 3-Stop Relic Hunt with non-blocking radar sheet, Hero-dle & Connections 4×4!'
  },
  {
    selector: '[data-appview="war"]',
    title: 'War Room & Rankings',
    body: 'Track the Daily Global Incursion, weekly Faction Tug-of-War standings, active battlefronts, and MVP citizens across Earth-15513.'
  },
  {
    selector: '[data-appview="passport"]',
    title: 'Biometric Multiverse Passport',
    body: 'Claim your diplomatic Name#Number passport with biometric chip, MRZ strip, visa stamps, 12-card binder, Relic Vault & PIN cloud sync.',
    finalCta: 'Find My Territory →'
  }
];

export function isOnboardDone() {
  return safeGet(ONBOARD_DONE_KEY, '') === '1';
}

export function markOnboardDone() {
  safeSet(ONBOARD_DONE_KEY, '1');
}
