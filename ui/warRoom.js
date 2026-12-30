// Battleworld v2.0 — War Room UI Module (Phase 1 live season standings & rankings; Phase 2/3 Blueprints & WS ready)
import { DOMAINS, DOMAIN_BY_ID, FACTION_BY_ID } from '../data/domains.js';
import { escapeHTML } from '../core/state.js';

export function renderWarRoomView(container, { liveWarData, liveIncursionData, census, onFlyDomain, onSolveIncursion, onOpenCensus }) {
  if (!container) return;
  const incDom = liveIncursionData?.domainId ? DOMAIN_BY_ID.get(liveIncursionData.domainId) : null;
  const incPct = liveIncursionData?.pct || 0;
  const incSolves = liveIncursionData?.solves || 0;
  const incTarget = liveIncursionData?.target || 25;
  const warTop = (liveWarData?.standings || []).slice(0, 6);
  const warMax = Math.max(1, ...warTop.map(w => w.totalScore || 0));

  const domLeaders = liveWarData?.domainLeaders || {};
  const topDomains = DOMAINS
    .map(d => ({ d, pts: domLeaders[d.id]?.points || 0, fac: domLeaders[d.id]?.factionId ? FACTION_BY_ID.get(domLeaders[d.id].factionId) : null }))
    .sort((a, b) => b.pts - a.pts)
    .slice(0, 6);

  const mvpCitizens = (census?.citizens || []).filter(c => !c.isCanon).slice(0, 5);

  container.innerHTML = `
    <div class="rounded-2xl p-4 border border-rose-400/45 bg-gradient-to-br from-rose-950/55 via-slate-950/80 to-slate-900/90 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9.5px] font-mono-tech uppercase text-rose-300 font-bold tracking-wider">Daily Global Incursion</div>
          <div class="font-display text-base font-bold text-white truncate">${incDom ? '#' + incDom.num + ' ' + escapeHTML(incDom.name) : 'Scanning rift...'}</div>
        </div>
        <span class="font-mono-tech text-xs font-bold px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/40 shrink-0">${incPct}%</span>
      </div>
      <div class="w-full h-2 bg-black/55 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all" style="width:${incPct}%"></div></div>
      <div class="text-[10.5px] text-slate-300">${incSolves}/${incTarget} citizens stabilized today’s rift worldwide.</div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" id="wr-inc-fly" class="min-h-[44px] py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white">Fly to Rift</button>
        <button type="button" id="wr-inc-solve" class="min-h-[44px] py-2 rounded-xl ${liveIncursionData?.solvedByMe ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200' : 'btn-primary text-white'} text-[11px] font-bold">${liveIncursionData?.solvedByMe ? '✓ Stabilized' : 'Stabilize (+120 XP)'}</button>
      </div>
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-2.5 border border-amber-400/30">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold tracking-wider">Leading Factions · Tug-of-War</div>
          <div class="font-display text-sm font-bold text-white">${escapeHTML(liveWarData?.seasonKey || 'Current Season')}</div>
        </div>
        <button type="button" id="wr-open-census" class="text-[11px] font-semibold text-emerald-300 hover:text-white min-h-[36px] px-1">Full Census →</button>
      </div>
      <div class="space-y-2">
        ${warTop.length ? warTop.map((w, i) => {
          const f = FACTION_BY_ID.get(w.factionId); if (!f) return '';
          const p = Math.max(4, Math.round((w.totalScore / warMax) * 100));
          return `<div class="space-y-0.5"><div class="flex justify-between text-[11px]"><span class="font-semibold text-slate-100">#${i + 1} ${escapeHTML(f.short)}</span><span class="font-mono-tech text-amber-300">${w.totalScore} pts</span></div><div class="w-full h-1.5 bg-black/50 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${p}%;background:${f.color}"></div></div></div>`;
        }).join('') : '<div class="text-[11px] text-slate-400">Loading live faction standings...</div>'}
      </div>
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-2">
      <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold tracking-wider">Active Battlefronts</div>
      <div class="space-y-1.5">
        ${topDomains.map(row => `<button type="button" data-wrfly="${row.d.id}" class="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/35 hover:bg-white/10 border border-white/10 text-left">
          <div class="min-w-0"><div class="text-[11.5px] font-semibold text-white truncate">#${row.d.num} ${escapeHTML(row.d.name)}</div><div class="text-[9.5px] font-mono-tech text-slate-400 truncate">${row.fac ? escapeHTML(row.fac.short) : escapeHTML(row.d.regionBelt)}</div></div>
          <span class="font-mono-tech text-[10px] text-amber-300 shrink-0">${row.pts} pts</span>
        </button>`).join('')}
      </div>
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-2">
      <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold tracking-wider">MVP Citizens</div>
      ${mvpCitizens.length ? mvpCitizens.map((c, i) => `<button type="button" data-wrfly="${c.domainId}" class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-black/35 hover:bg-white/10 border border-white/8 text-[11px]">
        <span class="font-mono-tech text-emerald-300 font-bold truncate">#${i + 1} ${escapeHTML(c.display)}</span>
        <span class="font-mono-tech text-amber-200 shrink-0">${c.xp} XP</span>
      </button>`).join('') : '<div class="text-[11px] text-slate-400">Claim a Passport to appear on the global MVP board.</div>'}
    </div>

    <div class="rounded-2xl p-3.5 border border-white/10 bg-black/35 text-[10.5px] text-slate-400 leading-relaxed">
      <strong class="text-slate-200">Crowdfunded Blueprints &amp; Live 1v1 WebSocket Wars</strong> (Active Intercept, Affinity Counters, 5-sec Overcharge) unlock in Phases 2–3. Your current faction points and XP carry straight over!
    </div>
  `;

  container.querySelector('#wr-inc-fly').onclick = () => { if (incDom) onFlyDomain?.(incDom); };
  container.querySelector('#wr-inc-solve').onclick = () => onSolveIncursion?.();
  container.querySelector('#wr-open-census').onclick = () => onOpenCensus?.();
  container.querySelectorAll('[data-wrfly]').forEach(btn => {
    btn.onclick = () => { const dm = DOMAIN_BY_ID.get(btn.dataset.wrfly); if (dm) onFlyDomain?.(dm); };
  });
}
