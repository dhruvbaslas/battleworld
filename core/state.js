// Leaf module — zero imports. Shared reactive state store, pub/sub event bus & safe storage helpers.

const listeners = new Map();
const memStorage = new Map();

export function safeGet(key, fallback = null) {
  try {
    const v = globalThis.localStorage?.getItem(key);
    return v === null || v === undefined ? fallback : v;
  } catch {
    return memStorage.has(key) ? memStorage.get(key) : fallback;
  }
}

export function safeSet(key, value) {
  try {
    globalThis.localStorage?.setItem(key, String(value));
    return true;
  } catch {
    memStorage.set(key, String(value));
    return false;
  }
}

export function safeRemove(key) {
  try {
    globalThis.localStorage?.removeItem(key);
  } catch {}
  memStorage.delete(key);
}

export function safeGetJSON(key, fallback = null) {
  const raw = safeGet(key, null);
  if (!raw) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

export function safeSetJSON(key, obj) {
  try { return safeSet(key, JSON.stringify(obj)); } catch { return false; }
}

export function escapeHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function utcDayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export const bus = {
  on(event, fn) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(fn);
    return () => listeners.get(event)?.delete(fn);
  },
  emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return;
    set.forEach(fn => {
      try { fn(payload); } catch (err) { console.error('[bus]', event, err); }
    });
  }
};

const internalState = {
  activePillar: 'explore', // 'explore' | 'play' | 'war' | 'passport'
  sheetOpen: false,
  sheetDetent: 'half',     // 'peek' | 'half' | 'expanded'
  investigationMode: null, // 'relic' | 'mystery' | 'spot' | null
  online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  unreadUpdates: 0
};

export const appStore = {
  get(key) { return key ? internalState[key] : { ...internalState }; },
  set(patch) {
    Object.assign(internalState, patch);
    bus.emit('state:change', { patch, state: { ...internalState } });
  }
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => appStore.set({ online: true }));
  window.addEventListener('offline', () => appStore.set({ online: false }));
}
