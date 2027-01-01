// Battleworld v2.3 — First-60-Seconds Onboarding & Spotlight Walkthrough Controller
import { safeGet, safeSet } from '../core/state.js';

export const ONBOARD_DONE_KEY = 'bw_onboard_tour_done_v1';
export const ONBOARD_DONE_V2_KEY = 'bw_onboard_done_v2';

export const ONBOARD_STEPS = [
  {
    selector: null,
    title: 'Explore the 3D Planet',
    body: 'Drag to spin Earth-15513, pinch or scroll to zoom, and tap any realm to inspect its Baron, Earth Twin, resident citizens & Tactical Siege target.'
  },
  {
    selector: '#fab-layers',
    title: 'Atlas Layers & Visuals',
    body: 'Switch 4 globe themes, Surface Modes, clouds, borders, Subterranean cutaway, or replay this walkthrough anytime.'
  },
  {
    selector: '#app-search-pill',
    title: 'Instant Search (⌘K)',
    body: 'Jump to any of the 44 realms, Watch & Read Guide entries, canon heroes, or live citizens from a single bar.'
  },
  {
    selector: '[data-appview="play"]',
    title: "Today's Briefing & Play",
    body: 'Claim your Daily Supply Drop, protect your Streak with Freezes, complete 3 Daily Orders, and play Mystery, Relic Hunt, Trivia & 3D Interceptor.'
  },
  {
    selector: '[data-appview="war"]',
    title: 'Tactical Siege & Major Orders',
    body: 'Join Global Major Orders, coordinate City HQ Rally Directives, and battle Barons in 3-AP Tactical Command Sieges.'
  },
  {
    selector: '[data-appview="passport"]',
    title: 'Biometric Multiverse Passport',
    body: 'Claim your diplomatic Name#Number passport with biometric chip, visa stamps, relic vault & PIN cloud sync.',
    finalCta: 'Find My Territory →'
  }
];

export function isOnboardDone() {
  return safeGet(ONBOARD_DONE_KEY, '') === '1' || safeGet(ONBOARD_DONE_V2_KEY, '') === '1';
}

export function markOnboardDone() {
  safeSet(ONBOARD_DONE_KEY, '1');
  safeSet(ONBOARD_DONE_V2_KEY, '1');
}
