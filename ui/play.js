// Battleworld v2.3 — Play Pillar UI, Today's Briefing & Fair 3-Card Artifact Decode Puzzle
import { REWARD_TRACK } from '../data/domains.js';
import { DAILY_LOGIN_REWARDS, DAILY_ORDER_DEFS, STREAK_FREEZE_COST, MAX_STREAK_FREEZES } from '../core/economy.js';
import { shuffleDecodeChoices } from '../data/relics.js';
import { escapeHTML } from '../core/state.js';

function formatTimeRemaining(endsAt) {
  const diff = Math.max(0, (Number(endsAt) || 0) - Date.now());
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(hrs / 24);
  if (days >= 1) return `${days}d ${hrs % 24}h left`;
  return `${hrs}h left`;
}

export function renderPlayPillarView(container, {
  xp = 0,
  iso8Balance = 100,
  streak = 0,
  ordersData = null,
  isSignedIn = false,
  dayState = {},
  relicHuntDone = false,
  relicHuntStops = 0,
  interceptorBest = 0,
  guideWatchedCount = 0,
  guideTotalCount = 35,
  onClaimDailyBonus,
  onBuyStreakFreeze,
  onClaimOrder,
  onOpenMystery,
  onOpenTrivia,
  onOpenDilemma,
  onOpenRelicHunt,
  onOpenGuide,
  onOpenHerodle,
  onOpenConnections,
  onOpenInterceptor,
  onOpenStory,
  onCreateDuel,
  onOpenWarRoom,
}) {
  if (!container) return;
  const nextMilestone = REWARD_TRACK.find(r => xp < r.xp) || REWARD_TRACK[REWARD_TRACK.length - 1];
  const prevMilestoneXp = [...REWARD_TRACK].reverse().find(r => r.xp <= xp)?.xp || 0;
  const span = Math.max(1, nextMilestone.xp - prevMilestoneXp);
  const pct = nextMilestone.xp <= xp ? 100 : Math.max(4, Math.min(100, Math.round(((xp - prevMilestoneXp) / span) * 100)));

  const mystDone = !!dayState?.mystery?.won;
  const mystLost = !mystDone && (dayState?.mystery?.guesses?.length || 0) >= 6;
  const trivDone = dayState?.intel?.status === 'completed' || dayState?.world?.status === 'completed';
  const dilDone = !!dayState?.dilemmaDone;

  const srvStreak = ordersData ? (ordersData.streak ?? streak ?? 0) : (streak || 0);
  const freezes = ordersData?.streakFreezes ?? 1;
  const loginDay = ordersData?.loginBonusDay ?? 0;
  const nextDayNum = ordersData?.dailyBonusClaimed ? Math.max(1, loginDay) : ((loginDay % 7) + 1);
  const nextDropIso = DAILY_LOGIN_REWARDS[nextDayNum - 1] || 40;
  const dailyBonusClaimed = !!ordersData?.dailyBonusClaimed;
  const dilemmaBuff = ordersData?.dailyDilemmaBuff || null;
  const intelCharges = Number(ordersData?.intelBuffCharges || 0);

  const orders = Array.isArray(ordersData?.orders) && ordersData.orders.length
    ? ordersData.orders
    : DAILY_ORDER_DEFS.map(d => ({ orderKey: d.key, label: d.label, progress: 0, target: d.target, complete: false, claimed: false, iso8: d.iso8, xp: d.xp }));
  const orderLabelMap = Object.fromEntries(DAILY_ORDER_DEFS.map(d => [d.key, d.label]));
  const completedOrders = orders.filter(o => o.complete).length;
  const chestReady = Boolean(ordersData?.chestReady || (completedOrders >= 3 && !ordersData?.chestClaimed));
  const chestClaimed = Boolean(ordersData?.chestClaimed);

  const mo = ordersData?.majorOrder || null;
  const moGoal = Math.max(1, Number(mo?.goal_count || 25));
  const moProg = Math.min(moGoal, Number(mo?.progress_count || 0));
  const moPct = Math.round((moProg / moGoal) * 100);
  const myMoContribs = Number(ordersData?.myMajorContrib?.contributions || 0);
  const moClaimed = Boolean(ordersData?.myMajorContrib?.claimed);

  container.innerHTML = `
    <div class="ge-card rounded-2xl px-3.5 py-2.5 space-y-2 border border-emerald-400/25">
      <div class="grid grid-cols-2 gap-2">
        <div class="rounded-xl bg-black/45 border border-emerald-400/25 px-2.5 py-1.5 flex items-center justify-between">
          <span class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold">⚡ XP</span>
          <span class="font-mono-tech text-xs font-bold text-white tabular-nums">${Number(xp || 0).toLocaleString()}</span>
        </div>
        <div class="rounded-xl bg-black/45 border border-amber-400/30 px-2.5 py-1.5 flex items-center justify-between">
          <span class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold">◈ Iso-8</span>
          <span class="font-mono-tech text-xs font-bold text-amber-200 tabular-nums">${Number(iso8Balance).toLocaleString()}</span>
        </div>
      </div>
      <div class="flex items-center justify-between gap-2 text-[9.5px] font-mono-tech">
        <span class="text-slate-300 font-semibold uppercase tracking-wider">Road to Secret Wars</span>
        <span class="text-emerald-300 font-bold">Next: ${escapeHTML(nextMilestone.label)}</span>
      </div>
      <div class="w-full h-1.5 bg-black/55 rounded-full overflow-hidden">
        <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-300 transition-all" style="width:${pct}%"></div>
      </div>
      <div class="flex items-center justify-between gap-2 text-[9.5px] text-slate-400">
        <span class="truncate">Unlocks: ${escapeHTML(nextMilestone.unlock)} (${nextMilestone.xp} XP)</span>
        ${(dilemmaBuff || intelCharges > 0) ? `<span class="text-emerald-300 font-mono-tech shrink-0">${dilemmaBuff === 'loyal_shield' ? '🛡 +20 Block' : (dilemmaBuff === 'rebel_strike' ? '⚔ +15% Strike' : '')}${dilemmaBuff && intelCharges > 0 ? ' · ' : ''}${intelCharges > 0 ? `💡 Intel ×${intelCharges}` : ''}</span>` : ''}
      </div>
    </div>

    <div class="briefing-strip">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9px] font-mono-tech uppercase tracking-widest text-emerald-300 font-bold">Today's Briefing</div>
          <div class="font-display font-bold text-white text-sm">Daily Supply &amp; Tactical Orders</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="streak-freeze-pill" title="Protects your streak if you miss 1 UTC day">🔥 ${srvStreak}d · ❄ ${freezes}/${MAX_STREAK_FREEZES}</span>
        </div>
      </div>

      <div class="supply-drop-card">
        <div class="min-w-0 flex-1">
          <div class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold">7-Day Supply Drop · Day ${nextDayNum}/7</div>
          <div class="text-xs font-bold text-white">${dailyBonusClaimed ? `Claimed today (+${DAILY_LOGIN_REWARDS[Math.max(0, loginDay - 1)] || 40} Iso-8)` : `Ready: +${nextDropIso} Iso-8${nextDayNum === 7 ? ' + ❄ Freeze!' : ''}`}</div>
          <div class="flex items-center gap-1 mt-1 overflow-x-auto no-scrollbar">
            ${DAILY_LOGIN_REWARDS.map((amt, i) => {
              const dNum = i + 1;
              const done = dailyBonusClaimed ? dNum <= loginDay : dNum < nextDayNum;
              const cur = dNum === nextDayNum && !dailyBonusClaimed;
              return `<span class="px-1.5 py-0.5 rounded text-[8.5px] font-mono-tech border ${done ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200' : (cur ? 'bg-amber-400 text-black font-bold border-amber-300' : 'bg-black/40 border-white/10 text-slate-400')}">D${dNum}:${amt}${dNum === 7 ? '❄' : ''}</span>`;
            }).join('')}
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" id="btn-claim-daily-bonus" ${dailyBonusClaimed ? 'disabled' : ''} class="min-h-[40px] px-3 rounded-xl text-[11px] font-bold ${dailyBonusClaimed ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200' : 'btn-primary text-white'}">${dailyBonusClaimed ? '✓ Claimed' : `Claim +${nextDropIso}`}</button>
          ${freezes < MAX_STREAK_FREEZES ? `<button type="button" id="btn-buy-freeze" ${(!isSignedIn || iso8Balance < STREAK_FREEZE_COST) ? 'disabled' : ''} class="min-h-[40px] px-2.5 rounded-xl border text-[10px] font-bold ${isSignedIn && iso8Balance >= STREAK_FREEZE_COST ? 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-400/50 text-sky-100' : 'bg-white/5 border-white/10 text-slate-500'}" title="Buy 1 Streak Freeze (${STREAK_FREEZE_COST} Iso-8)">+❄ ${STREAK_FREEZE_COST}</button>` : ''}
        </div>
      </div>

      <div class="daily-orders-list">
        ${orders.map(o => {
          const lbl = orderLabelMap[o.orderKey] || o.label || o.orderKey;
          const ready = o.complete && !o.claimed;
          return `<div class="daily-order-row ${o.complete ? 'done' : ''}">
            <div class="min-w-0 flex-1">
              <div class="text-[11px] font-semibold text-white truncate">${o.claimed ? '✓ ' : ''}${escapeHTML(lbl)}</div>
              <div class="text-[9.5px] font-mono-tech text-slate-400">${o.progress}/${o.target} · +${o.iso8 || 50} Iso-8 · +${o.xp || 75} XP</div>
            </div>
            ${o.claimed
              ? '<span class="play-done-pill shrink-0">Claimed</span>'
              : (ready
                ? `<button type="button" data-claim-order="${escapeHTML(o.orderKey)}" class="min-h-[36px] px-2.5 rounded-lg btn-primary text-white text-[10px] font-bold shrink-0">Claim</button>`
                : `<span class="text-[9.5px] font-mono-tech text-slate-400 shrink-0">${o.progress}/${o.target}</span>`)}
          </div>`;
        }).join('')}
      </div>

      <div class="commander-chest-card">
        <div class="min-w-0">
          <div class="text-[9.5px] font-mono-tech uppercase text-violet-300 font-bold">Commander Chest (${completedOrders}/3 Orders)</div>
          <div class="text-[11px] font-semibold text-white">${chestClaimed ? 'Opened today! Come back tomorrow UTC.' : 'Finish all 3 Daily Orders for +100 Iso-8 & +150 XP'}</div>
        </div>
        ${chestClaimed
          ? '<span class="play-done-pill shrink-0">✓ Opened</span>'
          : `<button type="button" id="btn-claim-chest" ${chestReady ? '' : 'disabled'} class="min-h-[38px] px-3 rounded-xl text-[10.5px] font-bold shrink-0 ${chestReady ? 'btn-primary text-white' : 'bg-white/8 border border-white/10 text-slate-500'}">${chestReady ? 'Open Chest' : `${completedOrders}/3`}</button>`}
      </div>

      ${mo ? `<div class="major-order-banner space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[9px] font-mono-tech uppercase text-amber-300 font-bold">Global Major Order · ${escapeHTML(formatTimeRemaining(mo.ends_at))}</div>
            <div class="font-display font-bold text-white text-xs truncate">${escapeHTML(mo.title)}</div>
          </div>
          <span class="font-mono-tech text-[10px] font-bold text-emerald-300 shrink-0">${moProg}/${moGoal}</span>
        </div>
        <div class="major-order-progress"><div class="major-order-fill" style="width:${moPct}%"></div></div>
        <div class="flex items-center justify-between gap-2 text-[9.5px] text-slate-300">
          <span>Reward: +${mo.reward_iso8} Iso-8 &amp; 🏅 ${mo.reward_medals} Medal · Your ops: ${myMoContribs}</span>
          ${(mo.status === 'completed' || moProg >= moGoal) && myMoContribs >= 1 && !moClaimed
            ? `<button type="button" id="btn-play-claim-mo" class="px-2.5 py-1 rounded-lg btn-primary text-white font-bold text-[10px]">Claim +${mo.reward_iso8}</button>`
            : `<button type="button" id="btn-play-war-mo" class="text-sky-300 font-semibold underline">War Room →</button>`}
        </div>
      </div>` : ''}
    </div>

    <div class="space-y-2">
      <button type="button" id="play-card-mystery" class="play-primary-card w-full ${mystDone ? 'done' : ''}">
        <div class="flex items-start justify-between gap-2">
          <div class="text-left min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-display font-bold text-white text-sm">Daily Mystery</span>
              ${mystDone ? '<span class="play-done-pill">✓ Solved</span>' : (mystLost ? '<span class="text-[9px] font-mono-tech text-rose-300 font-bold">6/6 Used</span>' : `<span class="text-[9px] font-mono-tech text-sky-300 font-bold">${dayState?.mystery?.guesses?.length || 0}/6</span>`)}
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">Guess today's hidden realm in 6 tries</div>
          </div>
          <div class="text-right shrink-0">
            <div class="play-reward-pill">+100 Iso-8</div>
            <div class="text-[9px] font-mono-tech text-slate-400 mt-1">~2 min</div>
          </div>
        </div>
      </button>

      <button type="button" id="play-card-trivia" class="play-primary-card w-full ${trivDone ? 'done' : ''}">
        <div class="flex items-start justify-between gap-2">
          <div class="text-left min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-display font-bold text-white text-sm">Trivia Hub</span>
              ${trivDone ? '<span class="play-done-pill">✓ Done</span>' : ''}
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">Lore + Atlas quiz · ≥4/5 grants +15% Siege Buff!</div>
          </div>
          <div class="text-right shrink-0">
            <div class="play-reward-pill">+20 / round</div>
            <div class="text-[9px] font-mono-tech text-slate-400 mt-1">416 Qs</div>
          </div>
        </div>
      </button>

      <button type="button" id="play-card-dilemma" class="play-primary-card w-full ${dilDone ? 'done' : ''}">
        <div class="flex items-start justify-between gap-2">
          <div class="text-left min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-display font-bold text-white text-sm">Daily Dilemma</span>
              ${dilDone ? '<span class="play-done-pill">✓ Done</span>' : ''}
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">21 rotating choices · Grants today's Siege buff</div>
          </div>
          <div class="text-right shrink-0">
            <div class="play-reward-pill">+50 Iso-8</div>
            <div class="text-[9px] font-mono-tech text-slate-400 mt-1">~15 sec</div>
          </div>
        </div>
      </button>

      <button type="button" id="play-card-relic" class="play-primary-card relic w-full ${relicHuntDone ? 'done' : ''}">
        <div class="flex items-start justify-between gap-2">
          <div class="text-left min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-display font-bold text-white text-sm">Relic Hunt</span>
              ${relicHuntDone ? '<span class="play-done-pill">✓ Claimed</span>' : `<span class="text-[9px] font-mono-tech text-amber-300 font-bold">Stop ${Math.min(3, relicHuntStops + 1)}/3</span>`}
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">Track 3 signals &amp; decode a relic</div>
          </div>
          <div class="text-right shrink-0">
            <div class="play-reward-pill">+150 Iso-8</div>
            <div class="text-[9px] font-mono-tech text-slate-400 mt-1">~3 min</div>
          </div>
        </div>
      </button>
    </div>

    <div class="pt-1 space-y-2">
      <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold tracking-wider px-0.5">Marvel Arcade &amp; Story</div>
      <button type="button" id="play-card-interceptor" class="w-full min-h-[48px] rounded-2xl p-3 text-left flex items-center justify-between gap-3 border border-rose-400/45 bg-gradient-to-r from-rose-950/55 to-slate-900/80 hover:border-rose-300 transition">
        <div class="min-w-0">
          <div class="font-display font-bold text-white text-xs sm:text-sm">Incursion Interceptor <span class="text-[8.5px] font-mono-tech px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200 ml-1">3D LIVE</span></div>
          <div class="text-[10.5px] text-slate-300">Scout, Armored &amp; Gold Stabilizer rifts · ≥250 pts = +75 Iso-8</div>
        </div>
        <span class="font-mono-tech text-[10px] text-amber-300 font-bold shrink-0">Best ${interceptorBest}</span>
      </button>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" id="play-card-herodle" class="min-h-[48px] ge-card rounded-2xl p-3 text-left hover:border-emerald-400/50 transition">
          <div class="font-display font-bold text-white text-xs">Hero-dle</div>
          <div class="text-[10px] text-slate-400">2-guess Clue · +75 Iso-8 daily</div>
        </button>
        <button type="button" id="play-card-conn" class="min-h-[48px] ge-card rounded-2xl p-3 text-left hover:border-amber-400/50 transition">
          <div class="font-display font-bold text-white text-xs">Connections 4×4</div>
          <div class="text-[10px] text-slate-400">24+ grids · +75 Iso-8 daily</div>
        </button>
        <button type="button" id="play-card-guide" class="min-h-[48px] ge-card rounded-2xl p-3 text-left hover:border-sky-400/50 transition">
          <div class="font-display font-bold text-white text-xs">Watch Order Guide</div>
          <div class="text-[10px] text-slate-400">${guideWatchedCount}/${guideTotalCount} watched/read</div>
        </button>
        <button type="button" id="play-card-story" class="min-h-[48px] ge-card rounded-2xl p-3 text-left hover:border-violet-400/50 transition">
          <div class="font-display font-bold text-white text-xs">Story Chronicle</div>
          <div class="text-[10px] text-slate-400">8 Secret Wars chapters</div>
        </button>
      </div>
      <div class="ge-card rounded-2xl p-3 flex items-center justify-between gap-2.5 border border-sky-400/25">
        <div class="min-w-0">
          <div class="font-display font-bold text-white text-xs">Challenge a Friend</div>
          <div class="text-[10px] text-slate-400">Share a 5-question duel link</div>
        </div>
        <button type="button" id="play-card-duel" class="min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-sky-200 text-[11px] font-bold shrink-0">Create Link</button>
      </div>
    </div>
  `;

  container.querySelector('#btn-claim-daily-bonus')?.addEventListener('click', () => onClaimDailyBonus?.());
  container.querySelector('#btn-buy-freeze')?.addEventListener('click', () => onBuyStreakFreeze?.());
  container.querySelectorAll('[data-claim-order]').forEach(btn => {
    btn.onclick = () => onClaimOrder?.(btn.dataset.claimOrder);
  });
  container.querySelector('#btn-claim-chest')?.addEventListener('click', () => onClaimOrder?.('commander_chest'));
  container.querySelector('#btn-play-claim-mo')?.addEventListener('click', () => onClaimOrder?.('major_order'));
  container.querySelector('#btn-play-war-mo')?.addEventListener('click', () => onOpenWarRoom?.());

  container.querySelector('#play-card-mystery').onclick = () => onOpenMystery?.();
  container.querySelector('#play-card-trivia').onclick = () => onOpenTrivia?.();
  container.querySelector('#play-card-dilemma').onclick = () => onOpenDilemma?.();
  container.querySelector('#play-card-relic').onclick = () => onOpenRelicHunt?.();
  container.querySelector('#play-card-interceptor').onclick = () => onOpenInterceptor?.();
  container.querySelector('#play-card-herodle').onclick = () => onOpenHerodle?.();
  container.querySelector('#play-card-conn').onclick = () => onOpenConnections?.();
  container.querySelector('#play-card-guide').onclick = () => onOpenGuide?.();
  container.querySelector('#play-card-story').onclick = () => onOpenStory?.();
  container.querySelector('#play-card-duel').onclick = () => onCreateDuel?.();
}

// Fair 1-screen 3-Card Artifact Decode Mini-Puzzle (Stop 3 Finale)
export function openRelicDecodePuzzle(relic, { alreadyClaimed = false, dayKey = '2026-12-31', onSolved } = {}) {
  let modal = document.getElementById('relic-decode-v2');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'relic-decode-v2';
    modal.className = 'hidden fixed inset-0 z-[66] flex items-center justify-center p-4 bg-black/84 backdrop-blur-md';
    document.body.appendChild(modal);
  }
  const picks = { origin: null, realm: null, power: null };
  let cluesShown = 1;
  let wrongEliminated = false;

  const dc = relic.decodeChoices || {
    origin: [relic.origin || 'Battleworld Core', 'Hydra Lab', 'Stark Tower'],
    realm: [relic.domain, 'Killville', 'Mutopia'],
    power: [relic.powerSource || 'Cosmic Energy', 'Gamma Blood', 'Tech Pulse']
  };
  const correctByCat = {
    origin: dc.origin[0],
    realm: dc.realm[0],
    power: dc.power[0],
  };

  // Deterministic shuffle keyed by dayKey + relic.id so correct answer is NEVER fixed at index 0
  const opts = {
    origin: shuffleDecodeChoices(dc.origin, `${dayKey}:${relic.id}:origin`),
    realm: shuffleDecodeChoices(dc.realm, `${dayKey}:${relic.id}:realm`),
    power: shuffleDecodeChoices(dc.power, `${dayKey}:${relic.id}:power`),
  };
  // Ensure deterministic pick of 1 wrong option per category to eliminate when Hint is used after clues 1..3
  const eliminatedByCat = {
    origin: opts.origin.find(v => v !== correctByCat.origin) || null,
    realm: opts.realm.find(v => v !== correctByCat.realm) || null,
    power: opts.power.find(v => v !== correctByCat.power) || null,
  };

  function render() {
    const ready = picks.origin && picks.realm && picks.power;
    const isExact = picks.origin === correctByCat.origin && picks.realm === correctByCat.realm && picks.power === correctByCat.power;
    const hintBtnText = cluesShown < 3 ? 'Show Hint' : (wrongEliminated ? 'All Hints Used' : 'Eliminate 1 Wrong');

    modal.innerHTML = `
      <div class="ge-glass rounded-3xl w-full max-w-md max-h-[88dvh] overflow-y-auto p-5 border border-amber-400/45 shadow-2xl space-y-3.5">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border border-white/20" style="background:${relic.color}28">${relic.glyph || '◈'}</div>
            <div class="min-w-0">
              <div class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold tracking-wider">Stop 3 Finale · Decode Relic</div>
              <h2 class="font-display text-lg font-bold text-white leading-tight truncate">${escapeHTML(relic.name)}</h2>
            </div>
          </div>
          <button type="button" id="rdv2-close" class="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center shrink-0" aria-label="Close decode puzzle">✕</button>
        </div>

        <div class="rounded-2xl p-3 bg-black/40 border border-white/10 space-y-1.5">
          <div class="flex items-center justify-between text-[9.5px] font-mono-tech">
            <span class="text-sky-300 font-bold uppercase">Plain-English Clues (${cluesShown}/3)</span>
            <button type="button" id="rdv2-hint" ${cluesShown >= 3 && wrongEliminated ? 'disabled' : ''} class="text-amber-300 font-bold underline disabled:opacity-50">${hintBtnText}</button>
          </div>
          ${(relic.clues || [relic.hint]).slice(0, cluesShown).map((c, i) => `<div class="text-[11px] text-slate-200 leading-snug"><strong class="text-amber-200">${i + 1}.</strong> ${escapeHTML(c)}</div>`).join('')}
        </div>
        <div class="text-[10.5px] text-emerald-200 font-medium text-center">Pick <strong>1 matching card in each row</strong> below (Origin, Realm &amp; Power), then tap Decode.</div>

        ${['origin', 'realm', 'power'].map(cat => {
          const title = cat === 'origin' ? '1. Origin' : (cat === 'realm' ? '2. Realm' : '3. Power Source');
          return `<div class="space-y-1">
            <div class="text-[9.5px] font-mono-tech uppercase text-slate-400 font-bold">${title}</div>
            <div class="grid grid-cols-3 gap-1.5">
              ${opts[cat].map(val => {
                const isElim = wrongEliminated && val === eliminatedByCat[cat];
                const sel = !isElim && picks[cat] === val;
                return `<button type="button" data-rdcat="${cat}" data-rdval="${escapeHTML(val)}" ${isElim ? 'disabled' : ''} class="min-h-[44px] px-2 py-1.5 rounded-xl border text-[10px] font-semibold leading-tight text-center transition ${isElim ? 'bg-black/25 border-white/5 text-slate-600 line-through opacity-40 cursor-not-allowed' : (sel ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100' : 'bg-white/5 border-white/12 text-slate-200 hover:bg-white/12')}">${escapeHTML(val)}</button>`;
              }).join('')}
            </div>
          </div>`;
        }).join('')}

        <div id="rdv2-feedback" class="text-[11px] font-semibold text-center min-h-[16px]"></div>
        <button type="button" id="rdv2-submit" ${ready ? '' : 'disabled'} class="w-full min-h-[46px] rounded-2xl ${ready ? 'btn-primary text-white font-bold' : 'bg-white/10 text-slate-500 font-semibold'} text-xs">
          ${alreadyClaimed ? 'Verify & Complete Replay (Lore Only)' : 'Decode Relic (+150 Iso-8)'}
        </button>
      </div>`;

    modal.querySelector('#rdv2-close').onclick = () => modal.classList.add('hidden');
    modal.querySelector('#rdv2-hint').onclick = () => {
      if (cluesShown < 3) cluesShown = Math.min(3, cluesShown + 1);
      else if (!wrongEliminated) {
        wrongEliminated = true;
        for (const c of ['origin', 'realm', 'power']) {
          if (picks[c] === eliminatedByCat[c]) picks[c] = null;
        }
      }
      render();
    };
    modal.querySelectorAll('[data-rdcat]').forEach(btn => {
      btn.onclick = () => {
        if (btn.disabled) return;
        picks[btn.dataset.rdcat] = btn.dataset.rdval;
        render();
      };
    });
    modal.querySelector('#rdv2-submit').onclick = () => {
      if (!ready) return;
      if (!isExact) {
        const fb = modal.querySelector('#rdv2-feedback');
        fb.className = 'text-[11px] font-semibold text-center text-amber-300';
        const wrong = [picks.origin !== correctByCat.origin ? 'Origin' : null, picks.realm !== correctByCat.realm ? 'Realm' : null, picks.power !== correctByCat.power ? 'Power' : null].filter(Boolean);
        fb.textContent = `Check: ${wrong.join(', ')}. Use Show Hint to reveal clues or rule out 1 wrong card!`;
        return;
      }
      modal.innerHTML = `
        <div class="ge-glass rounded-3xl w-full max-w-sm p-6 border border-emerald-400/55 shadow-2xl text-center space-y-3">
          <div class="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center text-3xl border border-emerald-400/60" style="background:${relic.color}30">${relic.glyph || '★'}</div>
          <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold tracking-widest">Relic Decoded &amp; Vaulted</div>
          <h2 class="font-display text-xl font-bold text-white">${escapeHTML(relic.name)}</h2>
          <p class="text-[11.5px] text-slate-300 leading-relaxed">${escapeHTML(relic.lore || relic.hint)}</p>
          <div class="rounded-xl p-2.5 bg-black/40 border border-white/10 text-[11px] font-mono-tech text-amber-300">
            ${alreadyClaimed ? 'Replay complete — daily Iso-8 already claimed.' : '+150 Iso-8 · +150 XP · Stamped to Relic Vault!'}
          </div>
          <button type="button" id="rdv2-done" class="btn-primary w-full min-h-[46px] rounded-2xl text-white font-bold text-xs">Continue Exploring</button>
        </div>`;
      onSolved?.(relic);
      modal.querySelector('#rdv2-done').onclick = () => modal.classList.add('hidden');
    };
  }

  render();
  modal.classList.remove('hidden');
}
