// Leaf module — zero imports. Centralized fetch() wrapper for _worker.js.
// Enforces timeouts, retry on idempotent GETs, structured errors & zero fake local success.

export const AUTH_TOKEN_KEY = 'bw_auth_token_v1';
const LEGACY_TOKEN_KEY = 'bw_session_token_v1';

export function getAuthToken() {
  try {
    return globalThis.localStorage?.getItem(AUTH_TOKEN_KEY)
      || globalThis.localStorage?.getItem(LEGACY_TOKEN_KEY)
      || '';
  } catch { return ''; }
}

export function setAuthToken(token) {
  try {
    if (token) globalThis.localStorage?.setItem(AUTH_TOKEN_KEY, token);
    else {
      globalThis.localStorage?.removeItem(AUTH_TOKEN_KEY);
      globalThis.localStorage?.removeItem(LEGACY_TOKEN_KEY);
    }
  } catch {}
}

export function isApiAvailable() {
  if (typeof location === 'undefined') return false;
  if (location.protocol === 'file:') return false;
  return location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
}

export async function apiFetch(path, opts = {}) {
  if (!isApiAvailable()) {
    return { ok: false, offline: true, status: 0, error: 'Backend API unavailable in local file mode.' };
  }
  const method = String(opts.method || 'GET').toUpperCase();
  const timeoutMs = opts.timeoutMs ?? 9000;
  const maxRetries = opts.retries ?? (method === 'GET' ? 1 : 0);

  const headers = { ...(opts.headers || {}) };
  if (opts.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAuthToken();
  if (token && opts.auth !== false && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let lastErr = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(path, {
        method,
        headers,
        body: opts.body === undefined ? undefined : (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body)),
        signal: controller.signal
      });
      clearTimeout(timer);
      let data = null;
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        data = await res.json().catch(() => null);
      } else {
        const text = await res.text().catch(() => '');
        data = { raw: text };
      }
      if (!res.ok) {
        return {
          ok: false,
          offline: false,
          status: res.status,
          code: data?.code || null,
          error: data?.error || `Request failed (${res.status}).`,
          data
        };
      }
      return { ok: true, offline: false, status: res.status, data };
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      const isAbort = err?.name === 'AbortError';
      if (attempt < maxRetries && !isAbort) {
        await new Promise(r => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      return {
        ok: false,
        offline: true,
        status: 0,
        error: isAbort ? 'Request timed out. Please try again.' : 'Network error — check your connection.'
      };
    }
  }
  return { ok: false, offline: true, status: 0, error: String(lastErr?.message || 'Network error.') };
}

// --- v2.3 Retention, Orders, City HQ & Tactical Siege Helpers ---
export function claimDailyBonus() {
  return apiFetch('/api/economy/daily-bonus', { method: 'POST', body: {} });
}

export function buyStreakFreeze() {
  return apiFetch('/api/economy/streak-freeze/buy', { method: 'POST', body: {} });
}

export function claimActivityReward(activity, opts = {}) {
  return apiFetch('/api/economy/claim', { method: 'POST', body: { activity, ...opts } });
}

export function fetchOrders() {
  return apiFetch('/api/orders');
}

export function claimOrder(orderKey) {
  return apiFetch('/api/orders/claim', { method: 'POST', body: { orderKey } });
}

export function fetchCityHq(territoryId = '') {
  const qs = territoryId ? `?territoryId=${encodeURIComponent(territoryId)}` : '';
  return apiFetch(`/api/city/hq${qs}`);
}

export function postCityDirective({ targetDomainId, directiveMode = 'attack', motto = '' }) {
  return apiFetch('/api/city/directive', {
    method: 'POST',
    body: { targetDomainId, directiveMode, motto },
  });
}

export function fetchSiegeMap() {
  return apiFetch('/api/siege/map');
}

export function startSiege({ targetDomainId, mode = 'attack' }) {
  return apiFetch('/api/siege/start', { method: 'POST', body: { targetDomainId, mode } });
}

export function sendSiegeAction({ siegeId, action }) {
  return apiFetch('/api/siege/action', { method: 'POST', body: { siegeId, action } });
}

export function requestSiegeOvercharge(siegeId) {
  return apiFetch('/api/siege/overcharge', { method: 'POST', body: { siegeId } });
}

export function answerSiegeOvercharge(siegeId, choiceIdx) {
  return apiFetch('/api/siege/overcharge/answer', { method: 'POST', body: { siegeId, choiceIdx } });
}
