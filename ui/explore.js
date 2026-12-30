// Battleworld v2.0 — Compare Realms & Border Crossing Route UI Helpers
import { DOMAINS, DOMAIN_BY_ID, haversineDistance } from '../data/domains.js';
import { escapeHTML } from '../core/state.js';

export function buildCompareMarkup(a, b, { mvpA = 'Canon Guard', mvpB = 'Canon Guard' } = {}) {
  const distKm = haversineDistance(a, b);
  const row = (lbl, va, vb) => `<div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-2 border-b border-white/8 text-[11px]">
    <div class="font-semibold text-white truncate text-right">${escapeHTML(va)}</div>
    <div class="text-[9px] font-mono-tech uppercase text-slate-400 px-1.5">${escapeHTML(lbl)}</div>
    <div class="font-semibold text-white truncate">${escapeHTML(vb)}</div>
  </div>`;
  return `
    <div class="space-y-2.5">
      <div class="grid grid-cols-2 gap-2">
        <select id="cmp-dom-a" class="bg-black/55 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white">${DOMAINS.map(d => `<option value="${d.id}" ${d.id===a.id?'selected':''}>#${d.num} ${escapeHTML(d.name)}</option>`).join('')}</select>
        <select id="cmp-dom-b" class="bg-black/55 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white">${DOMAINS.map(d => `<option value="${d.id}" ${d.id===b.id?'selected':''}>#${d.num} ${escapeHTML(d.name)}</option>`).join('')}</select>
      </div>
      <div class="text-center text-[10px] font-mono-tech text-emerald-300">Great-Circle Distance: <strong>${distKm.toLocaleString()} km</strong></div>
      <div class="ge-card rounded-2xl p-3">
        ${row('Threat', `${a.threat}/5`, `${b.threat}/5`)}
        ${row('Baron', a.baron, b.baron)}
        ${row('Affinity', (a.affinity||'cosmic').toUpperCase(), (b.affinity||'cosmic').toUpperCase())}
        ${row('Belt', a.regionBelt, b.regionBelt)}
        ${row('#1 MVP', mvpA, mvpB)}
        ${row('Twin', a.realWorldTwin, b.realWorldTwin)}
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" data-cmpfly="${a.id}" class="min-h-[44px] rounded-xl bg-white/10 border border-white/15 text-white text-[11px] font-semibold">Fly to #${a.num}</button>
        <button type="button" data-cmpfly="${b.id}" class="min-h-[44px] rounded-xl bg-white/10 border border-white/15 text-white text-[11px] font-semibold">Fly to #${b.num}</button>
      </div>
    </div>`;
}

export function findShortestDomainPath(startId, endId) {
  if (!startId || !endId || startId === endId) return startId ? [DOMAIN_BY_ID.get(startId)].filter(Boolean) : [];
  const q = [[startId]], seen = new Set([startId]);
  while (q.length) {
    const path = q.shift();
    const cur = DOMAIN_BY_ID.get(path[path.length - 1]);
    if (!cur) continue;
    for (const n of (cur.neighbors || [])) {
      if (n === endId) return [...path, n].map(id => DOMAIN_BY_ID.get(id)).filter(Boolean);
      if (!seen.has(n)) { seen.add(n); q.push([...path, n]); }
    }
  }
  return [DOMAIN_BY_ID.get(startId), DOMAIN_BY_ID.get(endId)].filter(Boolean);
}
