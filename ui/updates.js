// Battleworld v2.0 — Bell / Updates Inbox Shell (Phase 1 reads data/releases.json; Phase 2 wires auto-push & D1 dispatches)
import { safeGetJSON, safeSetJSON, escapeHTML, appStore } from '../core/state.js';

const SEEN_RELEASES_KEY = 'bw_seen_releases_v2';

export function createUpdatesInbox({ onDeepLink } = {}) {
  let releases = [];
  let modal = null;

  function getSeenSet() {
    const arr = safeGetJSON(SEEN_RELEASES_KEY, []);
    return new Set(Array.isArray(arr) ? arr : []);
  }
  function markAllSeen() {
    const set = getSeenSet();
    releases.forEach(r => set.add(r.version));
    safeSetJSON(SEEN_RELEASES_KEY, [...set]);
    updateBadge();
  }
  function updateBadge() {
    const seen = getSeenSet();
    const unread = releases.filter(r => !seen.has(r.version)).length;
    appStore.set({ unreadUpdates: unread });
    document.querySelectorAll('.bw-unread-dot').forEach(dot => {
      dot.classList.toggle('hidden', unread === 0);
    });
  }

  async function load() {
    try {
      const r = await fetch('./data/releases.json', { cache: 'no-cache' });
      if (!r.ok) return;
      const j = await r.json();
      releases = Array.isArray(j.releases) ? j.releases : [];
      updateBadge();
    } catch {}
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
        <div class="px-4 py-3 border-t border-white/10 text-[10px] text-slate-400 flex items-center justify-between">
          <span>Automatic alerts &amp; Web Push arrive in Phase 2</span>
          <button type="button" id="btn-updates-read" class="text-emerald-300 font-semibold hover:text-white px-2 py-1">Mark Read</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#btn-close-updates').onclick = () => close();
    modal.querySelector('#btn-updates-read').onclick = () => { markAllSeen(); render(); };
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    return modal;
  }

  function render() {
    ensureModal();
    const seen = getSeenSet();
    const body = modal.querySelector('#updates-body');
    if (!releases.length) {
      body.innerHTML = '<div class="text-center text-slate-400 py-8">No dispatches published yet.</div>';
      return;
    }
    body.innerHTML = releases.map(rel => {
      const isNew = !seen.has(rel.version);
      return `<article class="rounded-2xl p-3.5 border ${isNew ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-white/10 bg-black/35'} space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono-tech text-[9.5px] font-bold px-2 py-0.5 rounded-full ${isNew ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/10 text-slate-300'}">v${escapeHTML(rel.version)}${isNew ? ' · NEW' : ''}</span>
          <span class="font-mono-tech text-[9.5px] text-slate-400">${escapeHTML(rel.date || '')}</span>
        </div>
        <h3 class="font-display font-bold text-white text-sm leading-snug">${escapeHTML(rel.title)}</h3>
        <ul class="space-y-1 text-[11px] text-slate-300 list-disc pl-4">${(rel.bullets || []).map(b => `<li>${escapeHTML(b)}</li>`).join('')}</ul>
        ${rel.ctaLabel && rel.ctaDeepLink ? `<button type="button" data-upd-link="${escapeHTML(rel.ctaDeepLink)}" class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[11px] font-semibold text-emerald-200">${escapeHTML(rel.ctaLabel)} →</button>` : ''}
      </article>`;
    }).join('');
    body.querySelectorAll('[data-upd-link]').forEach(btn => {
      btn.onclick = () => {
        const href = btn.dataset.updLink;
        close();
        onDeepLink?.(href);
      };
    });
  }

  function open() { render(); modal.classList.remove('hidden'); markAllSeen(); }
  function close() { modal?.classList.add('hidden'); }
  return { load, open, close, getReleases: () => releases };
}
