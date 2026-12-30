// Battleworld v2.0 — Phase 2 Zero-Touch Dispatch Pop-Up, Bell Inbox & Web Push Opt-In Engine
import { safeGetJSON, safeSetJSON, escapeHTML, appStore } from '../core/state.js';
import { apiFetch, getAuthToken } from '../core/api.js';

const SEEN_LOCAL_KEY = 'bw_seen_dispatches_v2';
const PUSH_PROMPT_DISMISSED_KEY = 'bw_push_prompt_dismissed_v2';
const SESSION_MODAL_SHOWN_KEY = 'bw_dispatch_modal_shown_session';

function b64urlToUint8Array(b64url) {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const raw = atob((b64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function isIosNonStandalone() {
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  return isIos && !isStandalone;
}

export function isWebPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function subscribeToWebPush(prefs = { updates: true, daily: true, warAlerts: true }) {
  if (!isWebPushSupported()) return { ok: false, reason: isIosNonStandalone() ? 'ios_a2hs' : 'unsupported' };
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return { ok: false, reason: 'denied' };

  const keyRes = await apiFetch('/api/push/public-key');
  if (!keyRes.ok || !keyRes.data?.publicKey) return { ok: false, reason: 'no_vapid_key' };

  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: b64urlToUint8Array(keyRes.data.publicKey),
    });
  }
  const j = sub.toJSON();
  const saveRes = await apiFetch('/api/push/subscribe', {
    method: 'POST',
    body: {
      endpoint: j.endpoint,
      p256dh: j.keys?.p256dh,
      auth: j.keys?.auth,
      prefUpdates: prefs.updates ? 1 : 0,
      prefDaily: prefs.daily ? 1 : 0,
      prefWarAlerts: prefs.warAlerts ? 1 : 0,
    },
  });
  return { ok: saveRes.ok, subscription: j, error: saveRes.error };
}

export async function updatePushPrefs(prefs) {
  const reg = await navigator.serviceWorker?.ready?.catch(() => null);
  const sub = await reg?.pushManager?.getSubscription?.().catch(() => null);
  if (!sub) return { ok: false, error: 'No active push subscription.' };
  const r = await apiFetch('/api/push/prefs', {
    method: 'PATCH',
    body: {
      endpoint: sub.endpoint,
      prefUpdates: prefs.updates ? 1 : 0,
      prefDaily: prefs.daily ? 1 : 0,
      prefWarAlerts: prefs.warAlerts ? 1 : 0,
    },
  });
  return r;
}

export async function unsubscribeWebPush() {
  const reg = await navigator.serviceWorker?.ready?.catch(() => null);
  const sub = await reg?.pushManager?.getSubscription?.().catch(() => null);
  if (sub) {
    await apiFetch('/api/push/subscribe', { method: 'DELETE', body: { endpoint: sub.endpoint } }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
  return { ok: true };
}

export async function sendTestPush() {
  const reg = await navigator.serviceWorker?.ready?.catch(() => null);
  const sub = await reg?.pushManager?.getSubscription?.().catch(() => null);
  if (!sub) return { ok: false, error: 'Enable alerts first to test notifications.' };
  return apiFetch('/api/push/test', { method: 'POST', body: { endpoint: sub.endpoint } });
}

export function createUpdatesInbox({ onDeepLink, isBusyFn } = {}) {
  let releases = [];
  let announcements = [];
  let modal = null;
  let popupModal = null;

  function getSeenSet() {
    const arr = safeGetJSON(SEEN_LOCAL_KEY, []);
    return new Set(Array.isArray(arr) ? arr : []);
  }
  function saveSeenIds(ids) {
    const set = getSeenSet();
    ids.forEach(id => set.add(String(id)));
    safeSetJSON(SEEN_LOCAL_KEY, [...set].slice(-200));
    updateBadge();
  }
  function getAllItems() {
    if (announcements.length) return announcements;
    return releases.map(r => ({
      id: `rel_${r.version}`,
      version: r.version,
      title: r.title,
      body: (r.bullets || []).join('\n• '),
      bullets: r.bullets || [],
      ctaLabel: r.ctaLabel,
      ctaDeepLink: r.ctaDeepLink,
      date: r.date || '',
      seen: getSeenSet().has(`rel_${r.version}`),
      source: 'auto_release',
    }));
  }
  function updateBadge() {
    const seen = getSeenSet();
    const items = getAllItems();
    const unread = items.filter(it => !it.seen && !seen.has(String(it.id))).length;
    appStore.set({ unreadUpdates: unread });
    document.querySelectorAll('.bw-unread-dot').forEach(dot => {
      dot.classList.toggle('hidden', unread === 0);
    });
  }

  async function markSeenServer(ids) {
    saveSeenIds(ids);
    if (!ids.length) return;
    if (getAuthToken()) {
      const numericIds = ids.map(Number).filter(n => Number.isFinite(n) && n > 0);
      if (numericIds.length) {
        await apiFetch('/api/announcements/seen', { method: 'POST', body: { ids: numericIds } }).catch(() => {});
      }
    }
  }

  async function load({ autoPopup = false } = {}) {
    try {
      const relRes = await fetch('./data/releases.json', { cache: 'no-cache' });
      if (relRes.ok) {
        const j = await relRes.json();
        releases = Array.isArray(j.releases) ? j.releases : [];
      }
    } catch {}
    try {
      const apiRes = await apiFetch('/api/announcements');
      if (apiRes.ok && Array.isArray(apiRes.data?.announcements)) {
        announcements = apiRes.data.announcements.map(a => ({
          id: a.id,
          title: a.title,
          body: a.body_md_plain || a.body || '',
          bullets: String(a.body_md_plain || '').split('\n').map(s => s.replace(/^[-•]\s*/, '').trim()).filter(Boolean),
          ctaLabel: a.cta_label || '',
          ctaDeepLink: a.cta_deep_link || '',
          priority: a.priority || 'normal',
          source: a.source || 'auto_release',
          date: a.publish_at ? new Date(a.publish_at).toISOString().slice(0, 10) : '',
          seen: !!a.seen || getSeenSet().has(String(a.id)),
        }));
      }
    } catch {}
    updateBadge();
    if (autoPopup) maybeShowAutoPopup();
  }

  function maybeShowAutoPopup() {
    if (sessionStorage.getItem(SESSION_MODAL_SHOWN_KEY) === '1') return;
    if (isBusyFn?.()) return;
    const seen = getSeenSet();
    const unread = getAllItems().filter(it => !it.seen && !seen.has(String(it.id)));
    if (!unread.length) return;
    const bundle = unread.slice(0, 3);
    sessionStorage.setItem(SESSION_MODAL_SHOWN_KEY, '1');
    showDispatchPopup(bundle);
  }

  function showDispatchPopup(bundle) {
    if (!popupModal) {
      popupModal = document.createElement('div');
      popupModal.id = 'dispatch-popup-modal';
      popupModal.className = 'hidden fixed inset-0 z-[67] flex items-center justify-center p-4 bg-black/78 backdrop-blur-md';
      document.body.appendChild(popupModal);
    }
    const primary = bundle[0];
    popupModal.innerHTML = `
      <div class="ge-glass rounded-3xl w-full max-w-md overflow-hidden border border-emerald-400/45 shadow-2xl">
        <div class="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div>
            <div class="text-[9.5px] font-mono-tech uppercase tracking-widest text-emerald-300 font-bold">Battleworld Dispatch · ${bundle.length} New</div>
            <h2 class="font-display text-lg font-bold text-white leading-tight">${escapeHTML(primary.title)}</h2>
          </div>
          <button type="button" id="dp-close" class="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center" aria-label="Dismiss dispatch">✕</button>
        </div>
        <div class="p-4 space-y-2.5 max-h-[58dvh] overflow-y-auto text-xs">
          ${bundle.map(it => `<div class="rounded-2xl p-3 bg-black/40 border border-white/10 space-y-1">
            <div class="font-display font-bold text-white text-sm">${escapeHTML(it.title)}</div>
            <ul class="space-y-0.5 text-[11px] text-slate-300 list-disc pl-4">${(it.bullets?.length ? it.bullets : [it.body]).slice(0, 4).map(b => `<li>${escapeHTML(b)}</li>`).join('')}</ul>
          </div>`).join('')}
        </div>
        <div class="px-4 py-3.5 border-t border-white/10 flex items-center gap-2">
          ${primary.ctaLabel && primary.ctaDeepLink ? `<button type="button" id="dp-cta" class="btn-primary flex-1 min-h-[44px] rounded-xl text-white font-bold text-xs">${escapeHTML(primary.ctaLabel)} →</button>` : ''}
          <button type="button" id="dp-gotit" class="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-slate-100 font-semibold text-xs">Got It</button>
          <button type="button" id="dp-all" class="min-h-[44px] px-3 rounded-xl text-emerald-300 font-semibold text-[11px]">Inbox</button>
        </div>
      </div>`;
    popupModal.classList.remove('hidden');
    const ids = bundle.map(x => x.id);
    const dismiss = () => { markSeenServer(ids); popupModal.classList.add('hidden'); };
    popupModal.querySelector('#dp-close').onclick = dismiss;
    popupModal.querySelector('#dp-gotit').onclick = dismiss;
    popupModal.querySelector('#dp-all').onclick = () => { dismiss(); open(); };
    const cta = popupModal.querySelector('#dp-cta');
    if (cta) cta.onclick = () => { dismiss(); onDeepLink?.(primary.ctaDeepLink); };
  }

  function maybeShowPushOptInPrompt() {
    if (localStorage.getItem(PUSH_PROMPT_DISMISSED_KEY) === '1') return;
    if (isBusyFn?.()) return;
    if (Notification?.permission === 'granted' && !isIosNonStandalone()) return;
    let card = document.getElementById('push-soft-prompt');
    if (card) return;
    card = document.createElement('div');
    card.id = 'push-soft-prompt';
    card.className = 'fixed bottom-20 left-3 right-3 sm:left-auto sm:right-4 sm:bottom-6 sm:max-w-sm z-[56] ge-glass rounded-2xl p-4 border border-emerald-400/45 shadow-2xl space-y-2.5';
    const ios = isIosNonStandalone();
    card.innerHTML = ios ? `
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold">iPhone Alerts Tip</div>
          <div class="font-display font-bold text-white text-sm">Add to Home Screen for Alerts</div>
        </div>
        <button type="button" id="psp-close" class="w-9 h-9 rounded-full bg-white/10 text-slate-300 flex items-center justify-center shrink-0" aria-label="Dismiss">✕</button>
      </div>
      <div class="text-[11px] text-slate-300 leading-snug">
        1. Tap Safari's <strong>Share</strong> icon (square with arrow).<br/>
        2. Choose <strong>Add to Home Screen</strong>, then open Battleworld from there to enable push alerts.
      </div>
      <button type="button" id="psp-later" class="w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs font-semibold text-white">Got It</button>
    ` : `
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold">Stay Alerted</div>
          <div class="font-display font-bold text-white text-sm">Get War &amp; Daily Alerts?</div>
        </div>
        <button type="button" id="psp-close" class="w-9 h-9 rounded-full bg-white/10 text-slate-300 flex items-center justify-center shrink-0" aria-label="Dismiss">✕</button>
      </div>
      <div class="text-[11px] text-slate-300 leading-snug">Want automatic alerts for new updates, daily Iso-8 rewards &amp; attacks on your territory? (Max 2/day.)</div>
      <div class="flex gap-2">
        <button type="button" id="psp-enable" class="btn-primary flex-1 min-h-[44px] rounded-xl text-white font-bold text-xs">Enable Alerts</button>
        <button type="button" id="psp-later" class="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-slate-200 font-semibold text-xs">Not Now</button>
      </div>
    `;
    document.body.appendChild(card);
    const closeCard = () => { localStorage.setItem(PUSH_PROMPT_DISMISSED_KEY, '1'); card.remove(); };
    card.querySelector('#psp-close').onclick = closeCard;
    card.querySelector('#psp-later').onclick = closeCard;
    const en = card.querySelector('#psp-enable');
    if (en) en.onclick = async () => {
      en.textContent = 'Enabling...';
      en.disabled = true;
      const r = await subscribeToWebPush();
      localStorage.setItem(PUSH_PROMPT_DISMISSED_KEY, '1');
      card.innerHTML = `<div class="text-xs font-semibold ${r.ok ? 'text-emerald-300' : 'text-amber-200'}">${r.ok ? '✓ Alerts enabled! Customize anytime in Passport → Edit.' : 'Alerts skipped (' + escapeHTML(r.reason || 'blocked') + ').'}</div>`;
      setTimeout(() => card.remove(), 2200);
    };
  }

  function showLiveToast(msg) {
    let t = document.getElementById('live-dispatch-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'live-dispatch-toast';
      t.className = 'fixed top-16 left-1/2 -translate-x-1/2 z-[64] ge-glass rounded-full px-4 py-2 border border-amber-400/55 shadow-xl flex items-center gap-2.5 text-xs text-white';
      document.body.appendChild(t);
    }
    t.innerHTML = `<span class="text-amber-300 font-bold">✦</span><span class="max-w-[220px] truncate">${escapeHTML(msg.title || 'New Dispatch')}</span>${msg.ctaLabel && msg.ctaDeepLink ? `<button type="button" id="ldt-go" class="px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 font-bold text-[10.5px]">${escapeHTML(msg.ctaLabel)}</button>` : ''}<button type="button" id="ldt-x" class="text-slate-400 px-1">✕</button>`;
    t.classList.remove('hidden');
    t.querySelector('#ldt-x').onclick = () => t.classList.add('hidden');
    const go = t.querySelector('#ldt-go');
    if (go) go.onclick = () => { t.classList.add('hidden'); onDeepLink?.(msg.ctaDeepLink); };
    setTimeout(() => t.classList.add('hidden'), 8000);
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'updates-modal';
    modal.className = 'hidden fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md';
    modal.innerHTML = `
      <div class="ge-glass rounded-3xl w-full max-w-md max-h-[82dvh] flex flex-col overflow-hidden border border-emerald-400/35 shadow-2xl">
        <div class="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div>
            <div class="text-[9.5px] font-mono-tech uppercase tracking-widest text-emerald-300 font-bold">Battleworld Dispatch</div>
            <h2 class="font-display text-lg font-bold text-white leading-tight">Updates &amp; Release Notes</h2>
          </div>
          <button type="button" id="btn-close-updates" class="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center" aria-label="Close updates">✕</button>
        </div>
        <div id="updates-body" class="p-4 overflow-y-auto space-y-3 text-xs flex-1"></div>
        <div class="px-4 py-3 border-t border-white/10 text-[10px] text-slate-400 flex items-center justify-between gap-2">
          <button type="button" id="btn-updates-enable-push" class="text-sky-300 font-semibold hover:text-white px-2 py-1">🔔 Alerts Settings</button>
          <button type="button" id="btn-updates-read" class="text-emerald-300 font-semibold hover:text-white px-2 py-1">Mark Read</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#btn-close-updates').onclick = () => close();
    modal.querySelector('#btn-updates-read').onclick = () => { markSeenServer(getAllItems().map(i => i.id)); render(); };
    modal.querySelector('#btn-updates-enable-push').onclick = () => { close(); maybeShowPushOptInPrompt(); };
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    return modal;
  }

  function render() {
    ensureModal();
    const seen = getSeenSet();
    const items = getAllItems();
    const body = modal.querySelector('#updates-body');
    if (!items.length) {
      body.innerHTML = '<div class="text-center text-slate-400 py-8">No dispatches published yet.</div>';
      return;
    }
    body.innerHTML = items.map(rel => {
      const isNew = !rel.seen && !seen.has(String(rel.id));
      return `<article class="rounded-2xl p-3.5 border ${isNew ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-white/10 bg-black/35'} space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono-tech text-[9.5px] font-bold px-2 py-0.5 rounded-full ${isNew ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/10 text-slate-300'}">${escapeHTML(rel.source === 'auto_weekly' ? 'WEEKLY' : rel.source === 'admin' ? 'DISPATCH' : 'RELEASE')}${isNew ? ' · NEW' : ''}</span>
          <span class="font-mono-tech text-[9.5px] text-slate-400">${escapeHTML(rel.date || '')}</span>
        </div>
        <h3 class="font-display font-bold text-white text-sm leading-snug">${escapeHTML(rel.title)}</h3>
        <ul class="space-y-1 text-[11px] text-slate-300 list-disc pl-4">${(rel.bullets?.length ? rel.bullets : [rel.body]).map(b => `<li>${escapeHTML(b)}</li>`).join('')}</ul>
        ${rel.ctaLabel && rel.ctaDeepLink ? `<button type="button" data-upd-link="${escapeHTML(rel.ctaDeepLink)}" class="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[11px] font-semibold text-emerald-200">${escapeHTML(rel.ctaLabel)} →</button>` : ''}
      </article>`;
    }).join('');
    body.querySelectorAll('[data-upd-link]').forEach(btn => {
      btn.onclick = () => { const href = btn.dataset.updLink; close(); onDeepLink?.(href); };
    });
  }

  function open() { render(); modal.classList.remove('hidden'); markSeenServer(getAllItems().map(i => i.id)); }
  function close() { modal?.classList.add('hidden'); }
  return { load, open, close, maybeShowAutoPopup, maybeShowPushOptInPrompt, showLiveToast, getReleases: () => releases };
}
