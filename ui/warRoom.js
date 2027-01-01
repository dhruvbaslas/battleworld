// Battleworld v2.3 — War Room UI (Major Orders, City HQ Roster & Directives, Live Feed, Tactical Siege, Armory & Standings)
import { DOMAINS, DOMAIN_BY_ID, FACTION_BY_ID, CANON_SEED } from '../data/domains.js';
import { escapeHTML } from '../core/state.js';

const AFF_META = {
  tech: { icon: '⚙', label: 'Tech', cls: 'text-sky-300 border-sky-400/35 bg-sky-500/12' },
  mystic: { icon: '✦', label: 'Mystic', cls: 'text-violet-300 border-violet-400/35 bg-violet-500/12' },
  cosmic: { icon: '◈', label: 'Cosmic', cls: 'text-amber-300 border-amber-400/35 bg-amber-500/12' },
};

function formatDeadline(endsAt) {
  const diff = Math.max(0, (Number(endsAt) || 0) - Date.now());
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(hrs / 24);
  if (days >= 1) return `${days}d ${hrs % 24}h remaining`;
  return `${hrs}h remaining`;
}

function timeAgo(ts) {
  if (!ts) return '';
  const mins = Math.max(0, Math.floor((Date.now() - Number(ts)) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function renderWarRoomView(container, {
  liveWarData,
  liveIncursionData,
  census,
  xp = 0,
  mvpScore = 0,
  iso8Balance = 0,
  homeDomainId = 'arachnia',
  armory = null,
  siegeMap = null,
  ordersData = null,
  cityHq = null,
  blueprints = [],
  territoryState = null,
  rankings = null,
  isSignedIn = false,
  onFlyDomain,
  onSolveIncursion,
  onOpenCensus,
  onOpenPlay,
  onOpenSiege,
  onClaimMajorOrder,
  onPostDirective,
  onBuyArmoryItem,
  onEquipArmoryItem,
  onRefundPartials,
  onFundBlueprint,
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

  const ownedSet = new Set(armory?.owned || []);
  const loadout = armory?.loadout || {};
  const items = armory?.items || [];
  const refundable = Number(armory?.partialRefundable || 0);
  const medals = Number(armory?.conquestMedals || 0);
  const clearedCount = siegeMap?.clearedCount || 0;
  const totalCities = siegeMap?.totalCities || 44;
  const bounty = siegeMap?.cities?.find(c => c.isBounty);
  const revenge = siegeMap?.revengeAlerts?.[0];

  // Global Major Order
  const mo = ordersData?.majorOrder || siegeMap?.majorOrder || null;
  const moGoal = Math.max(1, Number(mo?.goal_count || 25));
  const moProg = Math.min(moGoal, Number(mo?.progress_count || 0));
  const moPct = Math.round((moProg / moGoal) * 100);
  const myMoContribs = Number(ordersData?.myMajorContrib?.contributions || 0);
  const moCompleted = Boolean(mo && (mo.status === 'completed' || moProg >= moGoal));
  const moClaimed = Boolean(ordersData?.myMajorContrib?.claimed);

  // My City HQ Roster (Resident Citizens + Canon #1 Defenders) + Rally Directive
  const residents = Array.isArray(cityHq?.residents) ? cityHq.residents : [];
  const canonDefenders = CANON_SEED.filter(([, did]) => did === homeDomainId).map(([name]) => `${name}#1`);
  const directive = cityHq?.directive || null;
  const directiveTargetDom = directive?.target_domain_id ? DOMAIN_BY_ID.get(directive.target_domain_id) : null;
  const defaultDirTarget = directive?.target_domain_id || bounty?.id || DOMAINS.find(d => d.id !== homeDomainId)?.id || 'doomstadt';

  // Live Activity Feed
  const feed = (ordersData?.recentFeed?.length ? ordersData.recentFeed : (siegeMap?.recentFeed || [])).slice(0, 8);

  const cityDome = blueprints.find(b => b.blueprint_key === 'dome_shield');
  const domePct = cityDome ? Math.min(100, Math.round((cityDome.funded_iso8 / Math.max(1, cityDome.cost_iso8)) * 100)) : 0;

  container.innerHTML = `
    ${mo ? `<div class="major-order-banner space-y-2 text-xs">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9px] font-mono-tech uppercase text-amber-300 font-bold tracking-wider">Global Major Order · ${escapeHTML(formatDeadline(mo.ends_at))}</div>
          <div class="font-display text-sm font-bold text-white">${escapeHTML(mo.title)}</div>
          <div class="text-[10.5px] text-slate-300 leading-snug mt-0.5">${escapeHTML(mo.description)}</div>
        </div>
        <span class="font-mono-tech text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40 shrink-0">${moProg}/${moGoal}</span>
      </div>
      <div class="major-order-progress"><div class="major-order-fill" style="width:${moPct}%"></div></div>
      <div class="flex items-center justify-between gap-2 text-[10px] text-slate-300">
        <span>Your ops: <strong class="text-white">${myMoContribs}</strong> · Reward: <strong class="text-amber-300">+${mo.reward_iso8} Iso-8 &amp; 🏅 ${mo.reward_medals} Medal</strong></span>
        ${moCompleted && myMoContribs >= 1 && !moClaimed
          ? `<button type="button" id="wr-claim-mo" class="min-h-[36px] px-3 rounded-xl btn-primary text-white font-bold text-[10.5px] shrink-0">Claim +${mo.reward_iso8} Iso-8 &amp; Medal</button>`
          : (moClaimed ? '<span class="play-done-pill shrink-0">✓ Claimed</span>' : '<span class="font-mono-tech text-emerald-300 shrink-0">Active</span>')}
      </div>
    </div>` : ''}

    <div class="rounded-2xl p-3.5 border border-amber-400/35 bg-gradient-to-br from-amber-500/12 via-black/40 to-emerald-500/10 space-y-2.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9px] font-mono-tech uppercase text-amber-300 font-bold tracking-wider">Siege Progress · ${escapeHTML(homeDom.name)}</div>
          <div class="font-display font-bold text-white truncate">${clearedCount}/${totalCities} Cities Cleared · 🏅 ${medals} Medals</div>
        </div>
        <span class="text-[9.5px] font-mono-tech px-2 py-0.5 rounded-full border border-emerald-400/45 bg-emerald-500/15 text-emerald-200 shrink-0">Solo &amp; Team</span>
      </div>
      <div class="grid grid-cols-3 gap-1.5 text-center">
        <div class="rounded-xl bg-black/50 border border-amber-400/35 py-2 px-1">
          <div class="text-[8.5px] font-mono-tech text-amber-300 uppercase">Iso-8</div>
          <div class="font-mono-tech text-sm font-bold text-amber-200 tabular-nums mt-0.5">◈ ${Number(iso8Balance).toLocaleString()}</div>
        </div>
        <div class="rounded-xl bg-black/50 border border-emerald-400/30 py-2 px-1">
          <div class="text-[8.5px] font-mono-tech text-emerald-300 uppercase">Total XP</div>
          <div class="font-mono-tech text-sm font-bold text-white tabular-nums mt-0.5">⚡ ${Number(xp).toLocaleString()}</div>
        </div>
        <div class="rounded-xl bg-black/50 border border-sky-400/30 py-2 px-1">
          <div class="text-[8.5px] font-mono-tech text-sky-300 uppercase">MVP</div>
          <div class="font-mono-tech text-sm font-bold text-sky-200 tabular-nums mt-0.5">★ ${Number(mvpScore).toLocaleString()}</div>
        </div>
      </div>
      ${revenge ? `<button type="button" id="wr-defend-revenge" class="w-full min-h-[42px] rounded-xl bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400 text-rose-100 text-[11px] font-bold">⚠ ${escapeHTML(DOMAIN_BY_ID.get(revenge.attacker_domain_id)?.name || revenge.attacker_domain_id)} raided ${escapeHTML(homeDom.name)}! Defend Now →</button>` : ''}
      <button type="button" id="wr-open-siege" class="btn-primary w-full min-h-[48px] rounded-xl text-white text-sm font-bold shadow-lg">⚔ Play 5-Round Siege${directiveTargetDom ? ` · HQ Target: ${escapeHTML(directiveTargetDom.name)}` : (bounty ? ` · Bounty: ${escapeHTML(DOMAIN_BY_ID.get(bounty.id)?.name || bounty.id)}` : '')}</button>
      ${iso8Balance < 100 && onOpenPlay ? `<button type="button" id="wr-earn-iso8" class="w-full min-h-[38px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[10.5px] font-bold">Need Iso-8? Play Today's Briefing &amp; Quests →</button>` : ''}
    </div>

    <div class="city-hq-card space-y-2.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold tracking-wider">My City HQ · #${homeDom.num} ${escapeHTML(homeDom.name)}</div>
          <div class="font-display text-sm font-bold text-white">Squad Roster &amp; Rally Directive</div>
        </div>
        <span class="font-mono-tech text-[10px] text-emerald-300 shrink-0">${residents.length} Citizens · ${canonDefenders.length} Canon</span>
      </div>

      ${directive ? `<div class="rounded-xl p-2.5 bg-sky-500/12 border border-sky-400/40 space-y-1">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-mono-tech uppercase text-sky-300 font-bold">Active Directive: ${escapeHTML(directive.directive_mode || 'attack')} → ${escapeHTML(directiveTargetDom?.name || directive.target_domain_id || 'Target')}</span>
          <button type="button" id="wr-hq-siege" class="px-2.5 py-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/50 text-sky-100 text-[10px] font-bold shrink-0">Deploy →</button>
        </div>
        ${directive.motto ? `<div class="text-[11px] text-white italic">"${escapeHTML(directive.motto)}" <span class="text-[9.5px] font-mono-tech text-slate-400 not-italic">— ${escapeHTML(directive.updated_by || 'Citizen')}</span></div>` : ''}
      </div>` : `<div class="text-[11px] text-slate-400">No Rally Directive pinned yet — set a shared target below for your citymates!</div>`}

      <div class="space-y-1">
        <div class="text-[9.5px] font-mono-tech uppercase text-slate-400">Live Residents &amp; Canon Defenders</div>
        <div class="city-hq-roster">
          ${residents.slice(0, 10).map(r => `<span class="city-hq-chip border-emerald-400/40 text-emerald-200">★ ${escapeHTML(r.citizen_id)} <span class="text-slate-400">${r.mvp_score || r.xp || 0}</span></span>`).join('')}
          ${canonDefenders.map(cd => `<span class="city-hq-chip border-amber-400/35 text-amber-200">${escapeHTML(cd)}</span>`).join('')}
          ${!residents.length && !canonDefenders.length ? '<span class="text-[10.5px] text-slate-400">No defenders registered yet.</span>' : ''}
        </div>
      </div>

      <form id="wr-directive-form" class="city-directive-form">
        <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold">Pin City Rally Directive</div>
        <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-1.5">
          <select id="wr-dir-target" class="min-h-[38px] bg-black/60 border border-white/15 rounded-lg px-2.5 text-[11px] text-white">
            ${DOMAINS.filter(d => d.id !== homeDomainId).sort((a, b) => a.name.localeCompare(b.name)).map(d => `<option value="${d.id}" ${d.id === defaultDirTarget ? 'selected' : ''}>#${d.num} ${escapeHTML(d.name)}</option>`).join('')}
          </select>
          <select id="wr-dir-mode" class="min-h-[38px] bg-black/60 border border-white/15 rounded-lg px-2 text-[11px] text-white">
            <option value="attack" ${(directive?.directive_mode || 'attack') === 'attack' ? 'selected' : ''}>⚔ Attack</option>
            <option value="defend" ${directive?.directive_mode === 'defend' ? 'selected' : ''}>🛡 Defend</option>
            <option value="bounty" ${directive?.directive_mode === 'bounty' ? 'selected' : ''}>★ Bounty</option>
          </select>
        </div>
        <div class="flex gap-1.5">
          <input id="wr-dir-motto" type="text" maxlength="80" value="${escapeHTML(directive?.motto || '')}" placeholder="Rally motto (e.g. Focus Doomstadt tonight!)" class="flex-1 min-w-0 min-h-[38px] bg-black/60 border border-white/15 rounded-lg px-2.5 text-[11px] text-white placeholder-slate-500 outline-none focus:border-sky-400" />
          <button type="submit" ${isSignedIn ? '' : 'disabled'} class="min-h-[38px] px-3 rounded-lg text-[11px] font-bold shrink-0 ${isSignedIn ? 'btn-primary text-white' : 'bg-white/8 text-slate-500 border border-white/10'}">Pin Order</button>
        </div>
      </form>
    </div>

    ${refundable > 0 ? `<div class="rounded-2xl p-3 border border-amber-400/55 bg-amber-500/15 flex items-center justify-between gap-2 text-xs">
      <div class="min-w-0">
        <div class="font-bold text-amber-200">Stuck Partial Blueprints: ◈ ${refundable} Iso-8</div>
        <div class="text-[10px] text-slate-200 leading-snug">Reclaim it to unlock full Personal Armory weapons right away!</div>
      </div>
      <button type="button" id="wr-refund-btn" class="min-h-[42px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-[10.5px] shrink-0">Refund +${refundable}</button>
    </div>` : ''}

    <div class="ge-card rounded-2xl p-4 space-y-2.5 border border-sky-400/30">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold tracking-wider">Personal 3-Slot Armory</div>
          <div class="font-display text-sm font-bold text-white">Same costs in every city · Instant unlock</div>
        </div>
        <span class="text-[9.5px] font-mono-tech text-emerald-300">${ownedSet.size} Owned</span>
      </div>
      <div class="space-y-1.5">
        ${items.length ? items.map(it => {
          const owned = ownedSet.has(it.key);
          const equipped = loadout[it.slot] === it.key;
          const aff = AFF_META[it.affinity] || AFF_META.tech;
          const canBuy = !owned && iso8Balance >= it.cost;
          return `<div class="rounded-xl p-2.5 bg-black/40 border ${equipped ? 'border-emerald-400/60' : 'border-white/10'} flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-semibold text-white text-[11.5px] truncate">${escapeHTML(it.label)}</span>
                <span class="text-[8.5px] font-mono-tech px-1.5 py-0.5 rounded border ${aff.cls}">${aff.icon} ${it.slot.toUpperCase()}</span>
              </div>
              <div class="text-[9.5px] text-slate-400 mt-0.5">${escapeHTML(it.desc)}</div>
            </div>
            ${equipped ? `<span class="text-[9.5px] font-mono-tech px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shrink-0">✓ Active</span>` : (owned
              ? `<button type="button" data-eq-item="${escapeHTML(it.key)}" class="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-bold text-white shrink-0">Equip</button>`
              : `<button type="button" data-buy-item="${escapeHTML(it.key)}" ${canBuy ? '' : 'disabled'} class="min-h-[38px] px-2.5 rounded-xl text-[10px] font-bold shrink-0 ${canBuy ? 'btn-primary text-white' : 'bg-white/8 text-slate-500 border border-white/10'}">◈ ${it.cost}</button>`)}
          </div>`;
        }).join('') : '<div class="text-[11px] text-slate-400">Sign in to view &amp; unlock your personal loadout.</div>'}
      </div>
    </div>

    ${cityDome ? `<div class="ge-card rounded-2xl p-3.5 space-y-2 border border-emerald-400/25">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9px] font-mono-tech uppercase text-emerald-300 font-bold">Shared City Buff · ${escapeHTML(homeDom.name)}</div>
          <div class="text-xs font-semibold text-white">Team Dome Shield (+30 HP for everyone)</div>
        </div>
        <button type="button" data-fundbp="dome_shield" ${cityDome.status === 'active' || iso8Balance <= 0 ? 'disabled' : ''} class="min-h-[38px] px-2.5 rounded-xl text-[10px] font-bold shrink-0 ${cityDome.status === 'active' ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40' : (iso8Balance > 0 ? 'bg-white/10 hover:bg-white/20 text-white border border-white/20' : 'bg-white/5 text-slate-500 border border-white/10')}">${cityDome.status === 'active' ? '✓ Active' : `Chip In +${Math.min(50, Math.max(0, cityDome.cost_iso8 - cityDome.funded_iso8))}`}</button>
      </div>
      <div class="w-full h-1.5 bg-black/55 rounded-full overflow-hidden"><div class="h-full bg-emerald-400" style="width:${domePct}%"></div></div>
    </div>` : ''}

    <div class="rounded-2xl p-4 border border-rose-400/40 bg-gradient-to-br from-rose-950/50 via-slate-950/80 to-slate-900/90 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9.5px] font-mono-tech uppercase text-rose-300 font-bold tracking-wider">Daily Global Incursion</div>
          <div class="font-display text-sm font-bold text-white truncate">${incDom ? '#' + incDom.num + ' ' + escapeHTML(incDom.name) : 'Scanning rift...'}</div>
        </div>
        <span class="font-mono-tech text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/40 shrink-0">${incPct}%</span>
      </div>
      <div class="w-full h-2 bg-black/55 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400" style="width:${incPct}%"></div></div>
      <div class="text-[10px] text-slate-300">${incSolves}/${incTarget} citizens stabilized today’s rift worldwide.</div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" id="wr-inc-fly" class="min-h-[42px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white">Fly to Rift</button>
        <button type="button" id="wr-inc-solve" class="min-h-[42px] rounded-xl ${liveIncursionData?.solvedByMe ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200' : 'btn-primary text-white'} text-[11px] font-bold">${liveIncursionData?.solvedByMe ? '✓ Stabilized' : 'Stabilize (+75 Iso-8)'}</button>
      </div>
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-2 border border-amber-400/25">
      <div class="flex items-center justify-between gap-2">
        <div class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold tracking-wider">Faction Standings · ${escapeHTML(liveWarData?.seasonKey || 'Season')}</div>
        <button type="button" id="wr-open-census" class="text-[11px] font-semibold text-emerald-300">Census →</button>
      </div>
      <div class="space-y-1.5">
        ${warTop.map((w, i) => {
          const f = FACTION_BY_ID.get(w.factionId); if (!f) return '';
          const p = Math.max(4, Math.round((w.totalScore / warMax) * 100));
          return `<div class="space-y-0.5"><div class="flex justify-between text-[10.5px]"><span class="font-semibold text-slate-100">#${i + 1} ${escapeHTML(f.short)}</span><span class="font-mono-tech text-amber-300">${w.totalScore} pts</span></div><div class="w-full h-1.5 bg-black/50 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${p}%;background:${f.color}"></div></div></div>`;
        }).join('')}
      </div>
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-2">
      <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold tracking-wider">Live Earth-15513 Activity Feed</div>
      <div class="live-feed-list">
        ${feed.length ? feed.map(ev => `<div class="live-feed-item">
          <span class="min-w-0 flex-1">${escapeHTML(ev.summary || `${ev.citizenKey} acted on ${ev.targetDomainId}`)}</span>
          <span class="font-mono-tech text-[9.5px] text-slate-400 shrink-0">${escapeHTML(timeAgo(ev.createdAt))}</span>
        </div>`).join('') : '<div class="text-[11px] text-slate-400">No recent Siege or Blueprint activity yet — launch the first Siege!</div>'}
      </div>
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-1.5">
      <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold tracking-wider">Top Territories &amp; MVPs</div>
      ${topDomains.slice(0, 4).map(row => `<button type="button" data-wrfly="${row.d.id}" class="w-full min-h-[40px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-black/35 hover:bg-white/10 border border-white/10 text-left">
        <span class="text-[11px] font-semibold text-white truncate">#${row.d.num} ${escapeHTML(row.d.name)}</span>
        <span class="font-mono-tech text-[10px] text-amber-300 shrink-0">${row.pts} dom</span>
      </button>`).join('')}
      ${mvpCitizens.slice(0, 3).map((c, i) => `<div class="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/25 text-[10.5px]">
        <span class="font-mono-tech text-emerald-300 font-bold truncate">#${i + 1} ${escapeHTML(c.citizen_id)}</span>
        <span class="font-mono-tech text-amber-200 shrink-0">${c.mvp_score || 0} MVP</span>
      </div>`).join('')}
    </div>
  `;

  container.querySelector('#wr-claim-mo')?.addEventListener('click', () => onClaimMajorOrder?.());
  container.querySelector('#wr-open-siege')?.addEventListener('click', () => onOpenSiege?.(directiveTargetDom?.id || bounty?.id || null, 'attack'));
  container.querySelector('#wr-hq-siege')?.addEventListener('click', () => onOpenSiege?.(directiveTargetDom?.id || bounty?.id || null, directive?.directive_mode === 'defend' ? 'defend' : 'attack'));
  container.querySelector('#wr-defend-revenge')?.addEventListener('click', () => onOpenSiege?.(homeDomainId, 'defend'));
  container.querySelector('#wr-refund-btn')?.addEventListener('click', () => onRefundPartials?.());
  container.querySelector('#wr-earn-iso8')?.addEventListener('click', () => onOpenPlay?.());
  container.querySelector('#wr-inc-fly')?.addEventListener('click', () => { if (incDom) onFlyDomain?.(incDom); });
  container.querySelector('#wr-inc-solve')?.addEventListener('click', () => onSolveIncursion?.());
  container.querySelector('#wr-open-census')?.addEventListener('click', () => onOpenCensus?.());
  container.querySelector('#wr-directive-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const targetDomainId = container.querySelector('#wr-dir-target')?.value;
    const directiveMode = container.querySelector('#wr-dir-mode')?.value || 'attack';
    const motto = container.querySelector('#wr-dir-motto')?.value?.trim() || '';
    if (targetDomainId) onPostDirective?.({ targetDomainId, directiveMode, motto });
  });
  container.querySelectorAll('[data-buy-item]').forEach(btn => btn.onclick = () => onBuyArmoryItem?.(btn.dataset.buyItem));
  container.querySelectorAll('[data-eq-item]').forEach(btn => btn.onclick = () => onEquipArmoryItem?.(btn.dataset.eqItem));
  container.querySelectorAll('[data-fundbp]').forEach(btn => btn.onclick = () => onFundBlueprint?.(btn.dataset.fundbp));
  container.querySelectorAll('[data-wrfly]').forEach(btn => btn.onclick = () => { const dm = DOMAIN_BY_ID.get(btn.dataset.wrfly); if (dm) onFlyDomain?.(dm); });
}
