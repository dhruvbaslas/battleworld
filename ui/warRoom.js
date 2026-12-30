// Battleworld v2.0 — Phase 2 War Room UI (Crowdfunded Blueprints, Rankings, MVPs, Incursion & Live 1v1 War Hook)
import { DOMAINS, DOMAIN_BY_ID, FACTION_BY_ID } from '../data/domains.js';
import { escapeHTML } from '../core/state.js';

const AFF_META = {
  tech: { icon: '⚙', label: 'Tech', cls: 'text-sky-300 border-sky-400/35 bg-sky-500/12' },
  mystic: { icon: '✦', label: 'Mystic', cls: 'text-violet-300 border-violet-400/35 bg-violet-500/12' },
  cosmic: { icon: '◈', label: 'Cosmic', cls: 'text-amber-300 border-amber-400/35 bg-amber-500/12' },
};

export function renderWarRoomView(container, {
  liveWarData,
  liveIncursionData,
  census,
  xp = 0,
  mvpScore = 0,
  iso8Balance = 0,
  homeDomainId = 'manhattan',
  blueprints = [],
  territoryState = null,
  rankings = null,
  wsStatus = 'idle',
  onFlyDomain,
  onSolveIncursion,
  onOpenCensus,
  onOpenPlay,
  onFundBlueprint,
  onDeclareWar,
}) {
  if (!container) return;
  const incDom = liveIncursionData?.domainId ? DOMAIN_BY_ID.get(liveIncursionData.domainId) : null;
  const incPct = liveIncursionData?.pct || 0;
  const incSolves = liveIncursionData?.solves || 0;
  const incTarget = liveIncursionData?.target || 25;
  const homeDom = DOMAIN_BY_ID.get(homeDomainId) || DOMAINS[0];

  const warTop = (rankings?.factions || liveWarData?.standings || []).slice(0, 6);
  const warMax = Math.max(1, ...warTop.map(w => w.totalScore || 0));

  const domLeaders = liveWarData?.domainLeaders || {};
  const topDomains = (rankings?.territories?.length
    ? rankings.territories.map(t => ({ d: DOMAIN_BY_ID.get(t.territory_id), pts: t.dominance_points || 0, hp: t.defense_hp || 1000, maxHp: t.max_defense_hp || 1000, shielded: (t.peace_shield_until || 0) > Date.now() })).filter(x => x.d)
    : DOMAINS.map(d => ({ d, pts: domLeaders[d.id]?.points || 0, hp: 1000, maxHp: 1000, shielded: false })).sort((a, b) => b.pts - a.pts)
  ).slice(0, 6);

  const mvpCitizens = rankings?.mvps?.length
    ? rankings.mvps.slice(0, 5)
    : (census?.citizens || []).filter(c => !c.isCanon).slice(0, 5).map(c => ({ citizen_id: c.display, home_domain: c.domainId, mvp_score: c.xp || 0 }));

  const shieldActive = territoryState && territoryState.peace_shield_until > Date.now();
  const shieldMin = shieldActive ? Math.ceil((territoryState.peace_shield_until - Date.now()) / 60000) : 0;

  container.innerHTML = `
    <div class="rounded-2xl p-3.5 border border-amber-400/35 bg-gradient-to-br from-amber-500/12 via-black/40 to-emerald-500/10 space-y-2.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9px] font-mono-tech uppercase text-amber-300 font-bold tracking-wider">Your Wallet &amp; Home Realm</div>
          <div class="font-display font-bold text-white truncate">${escapeHTML(homeDom.name)}</div>
        </div>
        <span class="text-[9.5px] font-mono-tech px-2 py-0.5 rounded-full border shrink-0 ${shieldActive ? 'border-sky-400/45 bg-sky-500/15 text-sky-200' : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'}">${shieldActive ? `🛡 Shield ${shieldMin}m` : '● Ready'}</span>
      </div>
      <div class="grid grid-cols-3 gap-1.5 text-center">
        <div class="rounded-xl bg-black/50 border border-amber-400/35 py-2 px-1">
          <div class="text-[8.5px] font-mono-tech text-amber-300 uppercase">War Currency</div>
          <div class="font-mono-tech text-sm font-bold text-amber-200 tabular-nums mt-0.5">◈ ${Number(iso8Balance).toLocaleString()}</div>
          <div class="text-[8px] text-slate-400">Iso-8</div>
        </div>
        <div class="rounded-xl bg-black/50 border border-emerald-400/30 py-2 px-1">
          <div class="text-[8.5px] font-mono-tech text-emerald-300 uppercase">Total XP</div>
          <div class="font-mono-tech text-sm font-bold text-white tabular-nums mt-0.5">⚡ ${Number(xp).toLocaleString()}</div>
          <div class="text-[8px] text-slate-400">Lv ${Math.floor(Number(xp) / 200) + 1}</div>
        </div>
        <div class="rounded-xl bg-black/50 border border-sky-400/30 py-2 px-1">
          <div class="text-[8.5px] font-mono-tech text-sky-300 uppercase">MVP Score</div>
          <div class="font-mono-tech text-sm font-bold text-sky-200 tabular-nums mt-0.5">★ ${Number(mvpScore).toLocaleString()}</div>
          <div class="text-[8px] text-slate-400">War Rank</div>
        </div>
      </div>
      ${iso8Balance < 50 && onOpenPlay ? `<button type="button" id="wr-earn-iso8" class="w-full min-h-[38px] rounded-xl bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/45 text-amber-200 text-[10.5px] font-bold">Need more Iso-8? Earn in Play Hub →</button>` : ''}
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-2.5 border border-sky-400/30">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold tracking-wider">Crowdfunded Blueprints</div>
          <div class="font-display text-sm font-bold text-white">Pool Iso-8 to Arm ${escapeHTML(homeDom.name)}</div>
        </div>
        <span class="text-[9px] font-mono-tech text-slate-400">${blueprints.filter(b => b.status === 'armed' || b.status === 'active').length} Armed</span>
      </div>
      <div class="space-y-2">
        ${blueprints.length ? blueprints.slice(0, 6).map(bp => {
          const pct = Math.min(100, Math.round((bp.funded_iso8 / Math.max(1, bp.cost_iso8)) * 100));
          const rem = Math.max(0, bp.cost_iso8 - bp.funded_iso8);
          const aff = AFF_META[bp.affinity] || AFF_META.tech;
          const armed = bp.status === 'armed' || bp.status === 'active';
          const canFund = !armed && iso8Balance > 0;
          const chunk = Math.min(50, rem || 50);
          return `<div class="rounded-xl p-2.5 bg-black/40 border ${armed ? 'border-emerald-400/45' : 'border-white/10'} space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-semibold text-white text-[11.5px] truncate">${escapeHTML(bp.label)}</span>
                  <span class="text-[8.5px] font-mono-tech px-1.5 py-0.5 rounded border ${aff.cls}">${aff.icon} ${aff.label}</span>
                  <span class="text-[8.5px] font-mono-tech px-1.5 py-0.5 rounded ${bp.category === 'offense' ? 'bg-rose-500/20 text-rose-200' : 'bg-emerald-500/20 text-emerald-200'}">T${bp.tier} ${bp.category === 'offense' ? 'ATK' : 'DEF'}</span>
                </div>
                <div class="text-[9.5px] font-mono-tech text-slate-400 mt-0.5">${armed ? '✓ Armed & Ready' : `${bp.funded_iso8} / ${bp.cost_iso8} Iso-8 (${pct}%)`}</div>
              </div>
              <button type="button" data-fundbp="${escapeHTML(bp.blueprint_key)}" ${canFund ? '' : 'disabled'} class="min-h-[40px] px-2.5 rounded-xl text-[10px] font-bold shrink-0 ${armed ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40' : canFund ? 'btn-primary text-white' : 'bg-white/8 text-slate-500 border border-white/10'}">
                ${armed ? 'Armed' : (iso8Balance <= 0 ? 'Need Iso-8' : `Fund +${chunk}`)}
              </button>
            </div>
            <div class="w-full h-1.5 bg-black/55 rounded-full overflow-hidden"><div class="h-full rounded-full ${armed ? 'bg-emerald-400' : 'bg-gradient-to-r from-sky-400 to-amber-300'}" style="width:${pct}%"></div></div>
          </div>`;
        }).join('') : '<div class="text-[11px] text-slate-400">Sign in with your Citizen ID to load &amp; fund territory blueprints.</div>'}
      </div>
      ${onDeclareWar ? `<button type="button" id="wr-open-live-war" class="w-full min-h-[44px] rounded-xl bg-rose-500/18 hover:bg-rose-500/28 border border-rose-400/45 text-rose-200 text-[11px] font-bold">⚔ Live 1v1 War Arena (${wsStatus === 'open' ? 'Connected' : 'Ready'})</button>` : ''}
    </div>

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
        <button type="button" id="wr-inc-solve" class="min-h-[44px] py-2 rounded-xl ${liveIncursionData?.solvedByMe ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200' : 'btn-primary text-white'} text-[11px] font-bold">${liveIncursionData?.solvedByMe ? '✓ Stabilized' : 'Stabilize (+75 Iso-8)'}</button>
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
      <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold tracking-wider">Leading Territories</div>
      <div class="space-y-1.5">
        ${topDomains.map(row => `<button type="button" data-wrfly="${row.d.id}" class="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/35 hover:bg-white/10 border border-white/10 text-left">
          <div class="min-w-0"><div class="text-[11.5px] font-semibold text-white truncate">#${row.d.num} ${escapeHTML(row.d.name)} ${row.shielded ? '<span class="text-[9px] text-sky-300">🛡</span>' : ''}</div><div class="text-[9.5px] font-mono-tech text-slate-400 truncate">HP ${row.hp}/${row.maxHp} · ${escapeHTML(row.d.regionBelt)}</div></div>
          <span class="font-mono-tech text-[10px] text-amber-300 shrink-0">${row.pts} dom</span>
        </button>`).join('')}
      </div>
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-2">
      <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold tracking-wider">MVP Players</div>
      ${mvpCitizens.length ? mvpCitizens.map((c, i) => `<button type="button" data-wrfly="${c.home_domain}" class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-black/35 hover:bg-white/10 border border-white/8 text-[11px]">
        <span class="font-mono-tech text-emerald-300 font-bold truncate">#${i + 1} ${escapeHTML(c.citizen_id)}</span>
        <span class="font-mono-tech text-amber-200 shrink-0">${c.mvp_score || 0} MVP</span>
      </button>`).join('') : '<div class="text-[11px] text-slate-400">Claim a Passport to appear on the MVP board.</div>'}
    </div>
  `;

  container.querySelector('#wr-inc-fly')?.addEventListener('click', () => { if (incDom) onFlyDomain?.(incDom); });
  container.querySelector('#wr-inc-solve')?.addEventListener('click', () => onSolveIncursion?.());
  container.querySelector('#wr-open-census')?.addEventListener('click', () => onOpenCensus?.());
  container.querySelector('#wr-open-live-war')?.addEventListener('click', () => onDeclareWar?.());
  container.querySelector('#wr-earn-iso8')?.addEventListener('click', () => onOpenPlay?.());
  container.querySelectorAll('[data-fundbp]').forEach(btn => {
    btn.onclick = () => onFundBlueprint?.(btn.dataset.fundbp);
  });
  container.querySelectorAll('[data-wrfly]').forEach(btn => {
    btn.onclick = () => { const dm = DOMAIN_BY_ID.get(btn.dataset.wrfly); if (dm) onFlyDomain?.(dm); };
  });
}
