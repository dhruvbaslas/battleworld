// Battleworld v2.3 — 3-AP Tactical Command 5-Round Siege Arena UI
// Telegraphed Boss Intent, 4 Baron Archetypes, Aegis Block/Reflect, Break Stuns, Allied Assist, Tactical Hold & Victory PNG
import { DOMAINS, DOMAIN_BY_ID } from '../data/domains.js';
import { escapeHTML } from '../core/state.js';
import {
  getAuthToken,
  fetchSiegeMap,
  startSiege,
  sendSiegeAction,
  requestSiegeOvercharge,
  answerSiegeOvercharge,
} from '../core/api.js';
import {
  AFFINITY_BEATS,
  ARMORY_BY_KEY,
  BOSS_ARCHETYPES,
  buildRoundIntent,
  computeTacticalStrike,
} from '../core/economy.js';
import { renderWarVictoryCanvas } from './warVictoryCard.js';

const AFF_META = {
  tech: { icon: '⚙', label: 'Tech', cls: 'text-sky-300 border-sky-400/35 bg-sky-500/15' },
  mystic: { icon: '✦', label: 'Mystic', cls: 'text-violet-300 border-violet-400/35 bg-violet-500/15' },
  cosmic: { icon: '◈', label: 'Cosmic', cls: 'text-amber-300 border-amber-400/35 bg-amber-500/15' },
};

export function createSiegeArena({
  getHomeDomainId,
  onFlyBattlefront,
  onSpawnMissileArc,
  onToast,
  onStateChanged,
}) {
  let modal = null;
  let siegeMap = null;
  let activeSiege = null;
  let lastFinish = null;
  let ocPrompt = null;
  let ocTimer = null;
  let ocSecondsLeft = 10;
  let selectedTarget = null;
  let showRules = false;
  let actionBusy = false;

  function stopOcTimer() {
    if (ocTimer) {
      clearInterval(ocTimer);
      ocTimer = null;
    }
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'siege-arena-modal';
    modal.className = 'hidden fixed inset-0 z-[67] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="ge-glass w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-amber-400/45 max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl">
        <div class="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div class="min-w-0">
            <div class="text-[9px] font-mono-tech uppercase tracking-widest text-amber-300 font-bold">Tactical Command Siege · 5 Rounds</div>
            <h2 id="sg-title" class="font-display text-base font-bold text-white truncate">Choose Your Target</h2>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" id="sg-rules-btn" class="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[10.5px] font-semibold text-amber-200">❓ Rules</button>
            <button type="button" id="sg-close-btn" class="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center text-sm" aria-label="Close Siege">✕</button>
          </div>
        </div>
        <div id="sg-rules-box" class="hidden px-4 py-2.5 bg-amber-500/12 border-b border-amber-400/30 text-[11px] text-amber-100 leading-snug shrink-0">
          <strong>3 Steps to Win:</strong> ① Read the Baron’s <strong>Telegraphed Intent</strong> &amp; Weakness · ② Spend <strong>3 AP</strong> across Strike (counter Heavy blasts for <strong>⚡ BREAK!</strong> +4 AP next round), Aegis Brace (stack Block &amp; reflect 50%), Focus, Armory gear &amp; 0-AP Assist · ③ Tap <strong>End Turn</strong>. Deal ≥50% Boss HP by R5 for a <strong>Tactical Hold</strong>!
        </div>
        <div id="sg-body" class="p-4 overflow-y-auto flex-1 space-y-3 text-xs"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#sg-close-btn').onclick = () => close();
    modal.querySelector('#sg-rules-btn').onclick = () => {
      showRules = !showRules;
      modal.querySelector('#sg-rules-box').classList.toggle('hidden', !showRules);
    };
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    return modal;
  }

  async function refreshMap() {
    const r = await fetchSiegeMap();
    if (r.ok && r.data) {
      siegeMap = r.data;
      if (r.data.activeSiege && !activeSiege) activeSiege = r.data.activeSiege;
    }
  }

  async function startBattle(targetId, mode = 'attack') {
    if (!getAuthToken()) { onToast?.('Sign in with your Citizen ID to battle.'); return; }
    if (actionBusy) return;
    actionBusy = true;
    const r = await startSiege({ targetDomainId: targetId, mode });
    actionBusy = false;
    if (!r.ok || !r.data?.siege) { onToast?.(r.error || 'Could not start Siege'); return; }
    lastFinish = null;
    ocPrompt = null;
    stopOcTimer();
    activeSiege = r.data.siege;
    const homeId = getHomeDomainId?.() || 'arachnia';
    onFlyBattlefront?.(homeId, targetId);
    render();
  }

  async function sendAction(action) {
    if (actionBusy || !activeSiege || activeSiege.status !== 'active') return;
    actionBusy = true;
    const r = await sendSiegeAction({ siegeId: activeSiege.id, action });
    actionBusy = false;
    if (!r.ok || !r.data) {
      onToast?.(r.error || 'Action failed');
      return;
    }
    if (['strike', 'weapon', 'special', 'assist'].includes(action)) {
      onSpawnMissileArc?.({
        from_id: activeSiege.home_domain_id,
        to_id: activeSiege.target_domain_id,
        affinity: DOMAIN_BY_ID.get(activeSiege.home_domain_id)?.affinity || 'tech',
      });
    }
    const sg = r.data.siege;
    if (sg && sg.status !== 'active') {
      stopOcTimer();
      ocPrompt = null;
      lastFinish = {
        siege: sg,
        holdResult: r.data.holdResult || null,
        liberationPct: r.data.liberationPct,
        capturedNow: r.data.capturedNow,
        rewardIso: r.data.rewardIso ?? 0,
        rewardXp: r.data.rewardXp ?? 0,
      };
      activeSiege = null;
      onStateChanged?.(r.data.citizen);
      render();
      return;
    }
    if (sg) activeSiege = sg;
    render();
  }

  function render() {
    ensureModal();
    stopOcTimer();
    const titleEl = modal.querySelector('#sg-title');
    const body = modal.querySelector('#sg-body');
    const homeId = getHomeDomainId?.() || 'arachnia';
    const homeDom = DOMAIN_BY_ID.get(homeId) || DOMAINS[0];
    const homeAff = homeDom.affinity || 'tech';

    // 1. END SCREEN (Victory / Tactical Hold / Defeat)
    if (lastFinish?.siege) {
      showRules = false;
      modal.querySelector('#sg-rules-box')?.classList.add('hidden');
      const sg = lastFinish.siege;
      const won = sg.status === 'won';
      const isHold = sg.status === 'hold';
      const targetName = DOMAIN_BY_ID.get(sg.target_domain_id)?.name || sg.target_domain_id;
      const badgeCls = won ? 'victory' : (isHold ? 'hold' : 'defeat');
      const badgeText = won ? '★ Victory' : (isHold ? '🛡 Tactical Hold' : '✕ Defeated');
      const cardBorder = won ? 'border-emerald-400/55 bg-emerald-950/45' : (isHold ? 'border-amber-400/55 bg-amber-950/40' : 'border-rose-400/45 bg-rose-950/45');

      titleEl.textContent = won ? '★ Siege Victory!' : (isHold ? '🛡 Tactical Hold!' : 'Baron Held — Try Again!');
      body.innerHTML = `
        <div class="sg-summary-card border ${cardBorder} space-y-2">
          <div><span class="sg-outcome-badge ${badgeCls}">${badgeText}</span></div>
          <div class="font-display text-xl font-bold ${won ? 'text-emerald-300' : (isHold ? 'text-amber-200' : 'text-rose-200')}">
            ${won ? `Conquered ${escapeHTML(targetName)}!` : (isHold ? `Held ${escapeHTML(targetName)} at ≥50% DMG!` : `${escapeHTML(sg.boss_name)} Held!`)}
          </div>
          <div class="text-[11px] text-slate-200">
            ${(won || isHold)
              ? `+${lastFinish.rewardIso} Iso-8 · +${lastFinish.rewardXp} XP${lastFinish.liberationPct != null ? ` · Shared Liberation ${lastFinish.liberationPct}%` : ''}`
              : `Kept +${lastFinish.rewardXp} XP · Zero Iso-8 lost!`}
          </div>
          ${lastFinish.capturedNow ? `<div class="text-[11px] font-bold text-amber-300">🏆 SECTOR CAPTURED FOR ${escapeHTML(homeDom.name.toUpperCase())}! +100 Bonus Iso-8 &amp; Medal!</div>` : ''}
        </div>

        <div class="grid grid-cols-3 gap-1.5 text-center">
          <div class="rounded-xl bg-black/45 border border-white/10 p-2"><div class="text-[9px] text-slate-400 font-mono-tech">DAMAGE</div><div class="font-mono-tech text-sm font-bold text-white">${sg.damage_dealt}</div></div>
          <div class="rounded-xl bg-black/45 border border-white/10 p-2"><div class="text-[9px] text-slate-400 font-mono-tech">REFLECTS</div><div class="font-mono-tech text-sm font-bold text-amber-300">${sg.parries_hit}</div></div>
          <div class="rounded-xl bg-black/45 border border-white/10 p-2"><div class="text-[9px] text-slate-400 font-mono-tech">BREAKS</div><div class="font-mono-tech text-sm font-bold text-sky-300">${sg.breaks_landed}</div></div>
        </div>

        ${(won || isHold) ? `
          <div class="rounded-2xl overflow-hidden border border-white/15 bg-black/60">
            <canvas id="sg-victory-cv" class="w-full h-auto block"></canvas>
          </div>
        ` : ''}

        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="sg-rematch" class="btn-primary min-h-[44px] rounded-xl text-white font-bold text-xs">Fight Again</button>
          ${(won || isHold)
            ? `<button type="button" id="sg-dl-png" class="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-slate-100 font-semibold text-xs">Download PNG</button>`
            : `<button type="button" id="sg-back-map-top" class="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-slate-100 font-semibold text-xs">Pick Target</button>`}
        </div>
        ${(won || isHold) ? `<button type="button" id="sg-back-map" class="w-full min-h-[40px] rounded-xl bg-white/5 border border-white/10 text-slate-300 text-[11px] font-semibold">Pick Another City</button>` : ''}
      `;

      if (won || isHold) {
        const cv = body.querySelector('#sg-victory-cv');
        renderWarVictoryCanvas(cv, {
          winner: won ? homeDom.name : `${homeDom.name} (Hold)`,
          loser: targetName,
          salvage: `+${lastFinish.rewardIso} Iso-8 · ${lastFinish.liberationPct ?? (won ? 20 : 10)}% Lib`,
          mvp: `${sg.parries_hit} Reflects · ${sg.breaks_landed} Breaks`,
          scoreText: `Round ${sg.round}/${sg.max_rounds} · ${sg.damage_dealt} DMG`,
        });
        body.querySelector('#sg-dl-png')?.addEventListener('click', () => {
          const a = document.createElement('a');
          a.download = `battleworld-siege-${sg.target_domain_id}.png`;
          a.href = cv.toDataURL('image/png');
          a.click();
        });
      }
      body.querySelector('#sg-rematch').onclick = () => startBattle(sg.target_domain_id, sg.mode);
      const backFn = async () => { lastFinish = null; await refreshMap(); render(); };
      body.querySelector('#sg-back-map')?.addEventListener('click', backFn);
      body.querySelector('#sg-back-map-top')?.addEventListener('click', backFn);
      return;
    }

    // 2. ACTIVE 3-AP TACTICAL COMMAND BATTLE SCREEN
    if (activeSiege && activeSiege.status === 'active') {
      const sg = activeSiege;
      const tgtDom = DOMAIN_BY_ID.get(sg.target_domain_id) || { name: sg.target_domain_id };
      const pPct = Math.max(0, Math.min(100, Math.round((sg.player_hp / Math.max(1, sg.player_max_hp)) * 100)));
      const bPct = Math.max(0, Math.min(100, Math.round((sg.boss_hp / Math.max(1, sg.boss_max_hp)) * 100)));

      let loadout = {}, charges = {}, log = [], tsObj = {};
      try { loadout = JSON.parse(sg.loadout_json || '{}'); } catch {}
      try { charges = JSON.parse(sg.weapon_charges_json || '{}'); } catch {}
      try { log = JSON.parse(sg.log_json || '[]'); } catch {}
      try { tsObj = JSON.parse(sg.tactical_state_json || '{}'); } catch {}

      const archKey = sg.boss_archetype || 'juggernaut';
      const archMeta = BOSS_ARCHETYPES[archKey] || BOSS_ARCHETYPES.juggernaut;
      const intent = tsObj.intent || buildRoundIntent(archKey, sg.round, sg.boss_hp, sg.boss_max_hp, sg.boss_affinity);
      const exposedAff = sg.boss_weakness || intent.exposedAffinity || 'tech';
      const ba = AFF_META[sg.boss_affinity] || AFF_META.cosmic;
      const ha = AFF_META[homeAff] || AFF_META.tech;
      const wa = AFF_META[exposedAff] || AFF_META.tech;

      const curAp = Math.max(0, Number(sg.player_ap ?? 3));
      const maxPipDisplay = Math.max(3, curAp);
      const playerBlock = Math.max(0, Number(sg.player_block || 0));
      const assistUsed = Boolean(sg.assist_used);
      const focusUsed = Boolean(tsObj.focusUsedThisRound);
      const intelBoost = Boolean(tsObj.intelBoost);
      const dilemmaBuff = tsObj.dilemmaBuff || null;
      const allyName = tsObj.allyName || 'Canon Vanguard';

      const wItem = loadout.weapon ? ARMORY_BY_KEY[loadout.weapon] : null;
      const sItem = loadout.special ? ARMORY_BY_KEY[loadout.special] : null;
      const shItem = loadout.shield ? ARMORY_BY_KEY[loadout.shield] : null;
      const wCh = wItem ? (charges[wItem.key] || 0) : 0;
      const sCh = sItem ? (charges[sItem.key] || 0) : 0;

      const canBreakStrike = intent.intentType === 'heavy' && (AFFINITY_BEATS[homeAff] === sg.boss_affinity || homeAff === exposedAff);
      const strikePreview = computeTacticalStrike({
        baseDamage: 36,
        atkAffinity: homeAff,
        bossAffinity: sg.boss_affinity,
        chargeMult: sg.player_charge || 1.0,
        intelBoost,
        overcharged: sg.overcharge_ready === 1,
        dilemmaBuff,
        bossShield: sg.boss_shield,
        pierce: false,
        isBreak: canBreakStrike,
        actionType: 'strike',
      });
      const braceGain = 38 + (shItem?.reflectBonus || 0);
      const holdTarget = Math.ceil(sg.boss_max_hp * 0.5);

      const isStunned = sg.boss_stunned > 0;
      const intentCardCls = isStunned
        ? 'sg-intent-stunned'
        : (intent.intentType === 'heavy' ? 'sg-intent-heavy' : (intent.intentType === 'shield_blast' ? 'sg-intent-shield_blast' : ''));

      titleEl.textContent = `${homeDom.name} vs ${tgtDom.name}`;
      body.innerHTML = `
        <div class="flex items-center justify-between gap-2 text-[10px] font-mono-tech">
          <div class="flex items-center gap-1">
            ${[1, 2, 3, 4, 5].map(n => `<span class="px-1.5 py-0.5 rounded ${n < sg.round ? 'bg-emerald-500/30 text-emerald-200' : (n === sg.round ? 'bg-amber-400 text-black font-bold' : 'bg-white/10 text-slate-400')}">R${n}</span>`).join('')}
          </div>
          <span class="text-slate-300">Hold ≥${holdTarget} DMG (${sg.damage_dealt}/${holdTarget})</span>
        </div>

        <div class="rounded-2xl p-3 bg-black/45 border border-white/12 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="font-display text-sm font-bold text-rose-200 truncate">${escapeHTML(sg.boss_name)}</div>
              <div class="flex flex-wrap items-center gap-1 mt-1">
                <span class="sg-archetype-pill border border-amber-400/35 bg-amber-500/15 text-amber-200">${escapeHTML(archMeta.label)}</span>
                <span class="sg-archetype-pill border ${ba.cls}">${ba.icon} ${ba.label}</span>
                <span class="sg-weakness-pill border ${wa.cls}">Weak: ${wa.icon} ${wa.label}</span>
              </div>
            </div>
            <div class="text-right shrink-0">
              <div class="text-[10px] font-mono-tech text-amber-300">${'★'.repeat(sg.difficulty)}</div>
              <div class="text-[10px] font-mono-tech text-slate-300 mt-0.5">${sg.boss_hp}/${sg.boss_max_hp}${sg.boss_shield > 0 ? ` <span class="text-violet-300">+${sg.boss_shield}◈</span>` : ''}</div>
            </div>
          </div>
          <div class="w-full h-2.5 rounded-full bg-black/70 overflow-hidden"><div class="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all" style="width:${bPct}%"></div></div>
          <div class="sg-intent-card ${intentCardCls}">
            <div class="min-w-0">
              <div class="text-[10px] font-mono-tech font-bold uppercase ${isStunned ? 'text-emerald-300' : (intent.intentType === 'heavy' ? 'text-rose-200' : 'text-amber-200')}">
                ${isStunned ? '💫 BARON STUNNED — 0 DMG INCOMING!' : `⚠ TELEGRAPHED INTENT: ${escapeHTML(intent.label)}`}
              </div>
              <div class="text-[10.5px] text-slate-200 leading-snug mt-0.5">${isStunned ? 'Baron skips turn · Next round starts with 4 AP!' : escapeHTML(intent.hint)}</div>
            </div>
            <div class="text-right shrink-0 font-mono-tech">
              <div class="text-sm font-extrabold ${isStunned ? 'text-emerald-300' : 'text-rose-300'}">${isStunned ? '0' : intent.telegraphedDmg} DMG</div>
              ${intent.bossArmor > 0 && !isStunned ? `<div class="text-[9px] text-violet-300">+${intent.bossArmor} Shield</div>` : ''}
            </div>
          </div>
        </div>

        <div class="rounded-2xl p-3 bg-black/40 border border-emerald-400/25 space-y-2">
          <div class="flex items-center justify-between gap-2 text-[11px] font-semibold">
            <span class="text-emerald-200 truncate">You (${escapeHTML(homeDom.name)}) <span class="text-[9px] font-mono-tech px-1.5 py-0.5 rounded border ${ha.cls}">${ha.icon} ${ha.label}</span></span>
            <span class="font-mono-tech text-white shrink-0">${sg.player_hp}/${sg.player_max_hp}</span>
          </div>
          <div class="w-full h-2.5 rounded-full bg-black/70 overflow-hidden"><div class="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all" style="width:${pPct}%"></div></div>
          <div class="flex flex-wrap items-center gap-1.5">
            <div class="sg-block-bar">🛡 Aegis Block: ${playerBlock}</div>
            ${sg.overcharge_ready ? '<span class="sg-weakness-pill border border-violet-400/50 bg-violet-500/20 text-violet-200">⚡ 2× CRIT READY</span>' : ''}
            ${sg.player_charge > 1 ? '<span class="sg-weakness-pill border border-amber-400/50 bg-amber-500/20 text-amber-200">🎯 +40% FOCUS</span>' : ''}
            ${intelBoost ? '<span class="sg-weakness-pill border border-sky-400/50 bg-sky-500/20 text-sky-200">💡 +15% INTEL</span>' : ''}
            ${dilemmaBuff === 'loyal_shield' ? '<span class="sg-weakness-pill border border-emerald-400/45 bg-emerald-500/15 text-emerald-200">⚖ +20 R1 BLOCK</span>' : (dilemmaBuff === 'rebel_strike' ? '<span class="sg-weakness-pill border border-rose-400/45 bg-rose-500/15 text-rose-200">⚖ +15% STRIKE</span>' : '')}
          </div>
        </div>

        <div class="sg-ap-bar">
          <div class="text-[10.5px] font-mono-tech font-bold text-sky-200 uppercase">Action Points: ${curAp} AP</div>
          <div class="sg-ap-pips" aria-label="Action points remaining">
            ${Array.from({ length: maxPipDisplay }, (_, idx) => `<span class="sg-ap-pip ${idx < curAp ? 'active' : 'spent'}"></span>`).join('')}
          </div>
        </div>

        ${ocPrompt ? `
          <div class="rounded-2xl p-3 bg-violet-950/75 border border-violet-400/60 space-y-2">
            <div class="flex justify-between text-[9.5px] font-mono-tech text-violet-200 font-bold">
              <span>⚡ OVERCHARGE GAMBIT (2× CRIT + REFUND 1 AP!)</span>
              <span id="sg-oc-timer">${ocSecondsLeft}s</span>
            </div>
            <div class="text-xs font-semibold text-white">${escapeHTML(ocPrompt.q)}</div>
            <div class="grid grid-cols-2 gap-1.5">
              ${ocPrompt.opts.map((o, i) => `<button type="button" data-sg-oc="${i}" class="min-h-[42px] px-2 rounded-xl bg-white/10 hover:bg-white/22 border border-white/20 text-[11px] text-white font-semibold">${escapeHTML(o)}</button>`).join('')}
            </div>
          </div>
        ` : `
          <div class="sg-action-grid">
            <button type="button" data-sg-act="strike" ${curAp < 1 ? 'disabled' : ''} class="sg-action-btn ${canBreakStrike && curAp >= 1 ? 'border-amber-400 bg-amber-500/20' : ''}">
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold text-[11.5px]">${canBreakStrike ? '⚡ BREAK Strike' : '⚔ Strike'}</span>
                <span class="font-mono-tech text-[9.5px] text-sky-300">1 AP</span>
              </div>
              <div class="text-[9.5px] font-mono-tech text-slate-300 mt-0.5">${strikePreview.rawDamage} DMG (${strikePreview.multiplier}×)${canBreakStrike ? ' · STUN!' : ''}</div>
            </button>

            <button type="button" data-sg-act="guard" ${curAp < 1 ? 'disabled' : ''} class="sg-action-btn">
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold text-[11.5px]">🛡 Aegis Brace</span>
                <span class="font-mono-tech text-[9.5px] text-sky-300">1 AP</span>
              </div>
              <div class="text-[9.5px] font-mono-tech text-slate-300 mt-0.5">+${braceGain} Block · +12 HP</div>
            </button>

            <button type="button" data-sg-act="focus" ${curAp < 1 || focusUsed ? 'disabled' : ''} class="sg-action-btn">
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold text-[11.5px]">🎯 Tactical Focus</span>
                <span class="font-mono-tech text-[9.5px] text-sky-300">1 AP</span>
              </div>
              <div class="text-[9.5px] font-mono-tech text-slate-300 mt-0.5">${focusUsed ? 'Used this round' : '-35 Shield · +40% Next'}</div>
            </button>

            <button type="button" data-sg-act="assist" ${assistUsed ? 'disabled' : ''} class="sg-action-btn">
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold text-[11.5px] truncate">🤝 ${escapeHTML(allyName.split('#')[0])}</span>
                <span class="font-mono-tech text-[9.5px] text-emerald-300">0 AP</span>
              </div>
              <div class="text-[9.5px] font-mono-tech text-slate-300 mt-0.5">${assistUsed ? 'Assist used' : '48 DMG + 25 Block (1×)'}</div>
            </button>

            <button type="button" data-sg-act="weapon" ${curAp < 2 || wCh <= 0 ? 'disabled' : ''} class="sg-action-btn">
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold text-[11px] truncate">🔥 ${wItem ? escapeHTML(wItem.label) : 'Weapon'}</span>
                <span class="font-mono-tech text-[9.5px] text-amber-300">2 AP</span>
              </div>
              <div class="text-[9.5px] font-mono-tech text-slate-300 mt-0.5">${wItem ? `${wCh}/${wItem.charges} left · ${wItem.power} DMG` : 'Equip in Armory'}</div>
            </button>

            <button type="button" data-sg-act="special" ${curAp < 2 || sCh <= 0 ? 'disabled' : ''} class="sg-action-btn">
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold text-[11px] truncate">💥 ${sItem ? escapeHTML(sItem.label) : 'Special'}</span>
                <span class="font-mono-tech text-[9.5px] text-amber-300">2 AP</span>
              </div>
              <div class="text-[9.5px] font-mono-tech text-slate-300 mt-0.5">${sItem ? `${sCh}/${sItem.charges} left · Pierce` : 'Unlock in Armory'}</div>
            </button>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button type="button" id="sg-oc-btn" ${sg.overcharge_used || curAp < 1 ? 'disabled' : ''} class="min-h-[44px] px-3 rounded-xl border text-[11px] font-bold ${sg.overcharge_used || curAp < 1 ? 'bg-white/5 border-white/10 text-slate-500' : 'bg-violet-500/22 hover:bg-violet-500/32 border-violet-400/55 text-violet-100'}">${sg.overcharge_used ? '✓ Gambit Used' : '⚡ Overcharge (1 AP)'}</button>
            <button type="button" data-sg-act="end_turn" class="sg-action-btn min-h-[44px] text-center font-bold text-xs ${curAp === 0 ? 'end-turn-ready text-amber-100' : 'border-emerald-400/45 bg-emerald-500/18 text-emerald-100'}">End Turn →</button>
          </div>
        `}

        <div class="rounded-xl p-2.5 bg-black/40 border border-white/10 space-y-1 max-h-24 overflow-y-auto">
          ${log.slice(-4).reverse().map(l => `<div class="text-[10px] text-slate-300 leading-snug">${escapeHTML(l)}</div>`).join('')}
        </div>
      `;

      body.querySelectorAll('[data-sg-act]').forEach(btn => {
        btn.onclick = () => sendAction(btn.dataset.sgAct);
      });
      body.querySelector('#sg-oc-btn')?.addEventListener('click', async () => {
        if (actionBusy) return;
        actionBusy = true;
        const r = await requestSiegeOvercharge(sg.id);
        actionBusy = false;
        if (!r.ok || !r.data?.prompt) { onToast?.(r.error || 'Overcharge unavailable'); return; }
        activeSiege.player_ap = Math.max(0, (activeSiege.player_ap ?? 3) - 1);
        ocPrompt = r.data.prompt;
        ocSecondsLeft = 10;
        render();
        ocTimer = setInterval(() => {
          ocSecondsLeft = Math.max(0, ocSecondsLeft - 1);
          const el = document.getElementById('sg-oc-timer');
          if (el) el.textContent = `${ocSecondsLeft}s`;
          if (ocSecondsLeft <= 0) stopOcTimer();
        }, 1000);
      });
      body.querySelectorAll('[data-sg-oc]').forEach(btn => {
        btn.onclick = async () => {
          stopOcTimer();
          const r = await answerSiegeOvercharge(sg.id, Number(btn.dataset.sgOc));
          ocPrompt = null;
          if (r.ok && r.data?.siege) activeSiege = r.data.siege;
          if (r.ok && r.data?.correct) {
            onToast?.('⚡ OVERCHARGED! 2× CRIT ready + 1 AP refunded!', true);
          } else {
            onToast?.(r.data?.inWindow === false ? 'Overcharge timed out!' : 'Missed Overcharge — normal attack!');
          }
          render();
        };
      });
      return;
    }

    // 3. TARGET PICKER (Conquest Map + Recommended ★ Easy + Daily Boss Bounty)
    const cities = (siegeMap?.cities || []).filter(c => c.id !== homeId);
    const easyPicks = cities.filter(c => c.difficulty === 1).slice(0, 3);
    const bounty = cities.find(c => c.isBounty);
    if (!selectedTarget || selectedTarget === homeId) selectedTarget = bounty?.id || easyPicks[0]?.id || cities[0]?.id || 'doomstadt';
    const picked = cities.find(c => c.id === selectedTarget) || { id: selectedTarget, baron: 'Realm Baron', affinity: 'cosmic', archetype: 'juggernaut', difficulty: 2, bossMaxHp: 240, rewardIso8: 125, rewardXp: 185, liberationPct: 0 };
    const pickedName = DOMAIN_BY_ID.get(picked.id)?.name || picked.id;
    const mult = AFFINITY_BEATS[homeAff] === picked.affinity ? '1.5×' : (AFFINITY_BEATS[picked.affinity] === homeAff ? '0.85×' : '1.0×');
    const archLabel = BOSS_ARCHETYPES[picked.archetype]?.label || 'Baron';

    titleEl.textContent = `Siege Map · ${siegeMap?.clearedCount || 0}/${siegeMap?.totalCities || 44} Cleared`;
    body.innerHTML = `
      ${bounty ? `<button type="button" data-sg-pick="${bounty.id}" class="w-full rounded-2xl p-3 border border-amber-400/55 bg-gradient-to-r from-amber-500/20 to-rose-500/15 text-left flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[9px] font-mono-tech uppercase text-amber-300 font-bold">★ Daily Boss Bounty</div>
          <div class="font-display font-bold text-white text-sm truncate">${escapeHTML(DOMAIN_BY_ID.get(bounty.id)?.name || bounty.id)} (${escapeHTML(bounty.baron)})</div>
        </div>
        <span class="font-mono-tech text-[10px] font-bold px-2 py-1 rounded-lg bg-amber-400/25 text-amber-200 shrink-0">+${bounty.rewardIso8}</span>
      </button>` : ''}

      <div class="space-y-1.5">
        <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold">Recommended First Wins (★ Easy)</div>
        <div class="grid grid-cols-3 gap-1.5">
          ${easyPicks.map(c => `<button type="button" data-sg-pick="${c.id}" class="min-h-[44px] px-2 py-1.5 rounded-xl border text-[10.5px] font-semibold truncate ${selectedTarget === c.id ? 'bg-emerald-500/25 border-emerald-400 text-white' : 'bg-white/5 border-white/12 text-slate-300'}">${c.clearedByMe ? '✓ ' : ''}${escapeHTML(DOMAIN_BY_ID.get(c.id)?.name || c.id)}</button>`).join('')}
        </div>
      </div>

      <select id="sg-target-sel" class="w-full min-h-[44px] bg-black/60 border border-white/15 rounded-xl px-3 text-xs text-white">
        ${cities.sort((a, b) => a.difficulty - b.difficulty || (DOMAIN_BY_ID.get(a.id)?.name || '').localeCompare(DOMAIN_BY_ID.get(b.id)?.name || '')).map(c => `<option value="${c.id}" ${c.id === selectedTarget ? 'selected' : ''}>${'★'.repeat(c.difficulty)} ${c.clearedByMe ? '✓ ' : ''}${escapeHTML(DOMAIN_BY_ID.get(c.id)?.name || c.id)} — ${c.bossMaxHp} HP (+${c.rewardIso8} Iso-8)</option>`).join('')}
      </select>

      <div class="rounded-2xl p-3 bg-black/45 border border-white/12 space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <div class="font-display text-sm font-bold text-white truncate">${escapeHTML(pickedName)} · ${escapeHTML(picked.baron)}</div>
          <span class="text-[10px] font-mono-tech text-amber-300 shrink-0">${'★'.repeat(picked.difficulty)} · ${archLabel} · ${picked.bossMaxHp} HP</span>
        </div>
        <div class="text-[10.5px] text-slate-300">Goal: Drop HP to <strong>0</strong> (or ≥50% DMG for Tactical Hold) · Your ${homeAff.toUpperCase()} deals <strong class="text-emerald-300">${mult}</strong> vs ${(picked.affinity || 'cosmic').toUpperCase()}</div>
        <div class="space-y-1 pt-0.5">
          <div class="flex justify-between text-[9.5px] font-mono-tech text-slate-400"><span>Shared City Liberation</span><span class="text-sky-300">${picked.liberationPct || 0}% / 100%</span></div>
          <div class="w-full h-1.5 bg-black/70 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style="width:${picked.liberationPct || 0}%"></div></div>
        </div>
        <div class="text-[10px] text-emerald-200 pt-0.5">Win: <strong>+${picked.rewardIso8} Iso-8</strong> · Hold (≥50%): +${Math.max(40, Math.round(picked.rewardIso8 * 0.4))} Iso-8 · Lose: Keep XP!</div>
      </div>

      <button type="button" id="sg-start-btn" class="btn-primary w-full min-h-[48px] rounded-2xl text-white font-bold text-sm shadow-lg">⚔ Start Tactical Siege vs ${escapeHTML(pickedName)}</button>
    `;

    body.querySelectorAll('[data-sg-pick]').forEach(btn => btn.onclick = () => { selectedTarget = btn.dataset.sgPick; render(); });
    body.querySelector('#sg-target-sel').onchange = e => { selectedTarget = e.target.value; render(); };
    body.querySelector('#sg-start-btn').onclick = () => startBattle(selectedTarget, 'attack');
  }

  async function open(targetId = null, mode = 'attack') {
    if (targetId && DOMAIN_BY_ID.has(targetId) && targetId !== getHomeDomainId?.()) selectedTarget = targetId;
    ensureModal();
    modal.classList.remove('hidden');
    await refreshMap();
    if (mode === 'defend' && targetId) { await startBattle(targetId, 'defend'); return; }
    render();
  }

  function close() {
    stopOcTimer();
    modal?.classList.add('hidden');
  }

  async function init() { await refreshMap(); }

  return { init, open, close, getMap: () => siegeMap, startBattle };
}
