// Battleworld v2.2 — 5-Round Tactical Siege Arena UI (Baron Intent + 1.2s Timing Parry Bar + Shared Liberation + Victory PNG)
import { DOMAINS, DOMAIN_BY_ID } from '../data/domains.js';
import { escapeHTML } from '../core/state.js';
import { apiFetch, getAuthToken } from '../core/api.js';
import { AFFINITY_BEATS, ARMORY_BY_KEY } from '../core/economy.js';
import { renderWarVictoryCanvas } from './warVictoryCard.js';

const AFF_META = {
  tech: { icon: '⚙', label: 'Tech', cls: 'text-sky-300 border-sky-400/35 bg-sky-500/15' },
  mystic: { icon: '✦', label: 'Mystic', cls: 'text-violet-300 border-violet-400/35 bg-violet-500/15' },
  cosmic: { icon: '◈', label: 'Cosmic', cls: 'text-amber-300 border-amber-400/35 bg-amber-500/15' },
};

const INTENT_INFO = {
  quick: { icon: '⚔', title: 'Quick Strike', hint: 'Time the Parry Bar to block or counter!', cls: 'border-amber-400/45 bg-amber-500/12 text-amber-200' },
  heavy: { icon: '⚠', title: 'HEAVY BLAST', hint: 'Guard (-50%) or Counter-Affinity Strike to STUN!', cls: 'border-rose-400/65 bg-rose-500/18 text-rose-200 animate-pulse' },
  shield: { icon: '◈', title: 'Arcane Shield', hint: 'Use a Special to pierce ALL shield, or Charge!', cls: 'border-violet-400/55 bg-violet-500/15 text-violet-200' },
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
  let selectedTarget = null;
  let showRules = false;
  let parryRaf = null;
  let parryPos = 0; // 0..100
  let parryStartTs = 0;
  let parryLocked = false;
  let parryFeedback = null;
  let actionBusy = false;

  function stopParryLoop() {
    if (parryRaf) { cancelAnimationFrame(parryRaf); parryRaf = null; }
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'siege-arena-modal';
    modal.className = 'hidden fixed inset-0 z-[67] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="ge-glass w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-amber-400/45 max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl">
        <div class="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div class="min-w-0">
            <div class="text-[9px] font-mono-tech uppercase tracking-widest text-amber-300 font-bold">Battleworld Siege · 5 Rounds</div>
            <h2 id="sg-title" class="font-display text-base font-bold text-white truncate">Choose Your Target</h2>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" id="sg-rules-btn" class="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[10.5px] font-semibold text-amber-200">❓ Rules</button>
            <button type="button" id="sg-close-btn" class="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center text-sm" aria-label="Close Siege">✕</button>
          </div>
        </div>
        <div id="sg-rules-box" class="hidden px-4 py-2.5 bg-amber-500/12 border-b border-amber-400/30 text-[11px] text-amber-100 leading-snug shrink-0">
          <strong>3 Steps to Win:</strong> ① Read the Baron's next move badge · ② Pick <strong>Strike</strong> (1.5× counters STUN heavy blasts!), <strong>Guard</strong>, or your <strong>Armory Weapon</strong> · ③ When the Baron swings, tap the <strong>Gold center</strong> on the Parry Bar to cut damage by 80% &amp; counter-bolt!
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

  function startParryBar() {
    stopParryLoop();
    parryLocked = false;
    parryStartTs = performance.now();
    const step = (now) => {
      if (!activeSiege || activeSiege.phase !== 'parry' || parryLocked) return;
      const elapsed = now - parryStartTs;
      const cycle = 1250; // smooth 1.25s sweep
      const t = (elapsed % cycle) / cycle;
      parryPos = t <= 0.5 ? (t * 200) : ((1 - t) * 200); // triangle 0 -> 100 -> 0
      const needle = document.getElementById('sg-parry-needle');
      if (needle) needle.style.left = `${parryPos.toFixed(1)}%`;
      if (elapsed > 3200) {
        submitParry('miss');
        return;
      }
      parryRaf = requestAnimationFrame(step);
    };
    parryRaf = requestAnimationFrame(step);
  }

  async function submitParry(forcedTiming = null) {
    if (parryLocked || !activeSiege || activeSiege.phase !== 'parry') return;
    parryLocked = true;
    stopParryLoop();
    let timing = forcedTiming;
    if (!timing) {
      const dist = Math.abs(parryPos - 50);
      timing = dist <= 13 ? 'perfect' : (dist <= 30 ? 'block' : 'miss');
    }
    const r = await apiFetch('/api/siege/parry', { method: 'POST', body: { siegeId: activeSiege.id, timing } });
    if (!r.ok) { parryLocked = false; onToast?.(r.error || 'Parry error'); return; }
    parryFeedback = r.data.parryResult || null;
    const sg = r.data.siege;
    if (sg.status !== 'active') {
      lastFinish = { siege: sg, liberationPct: r.data.liberationPct, capturedNow: r.data.capturedNow, rewardIso: r.data.rewardIso, rewardXp: r.data.rewardXp };
      activeSiege = null;
      onStateChanged?.(r.data.citizen);
    } else {
      activeSiege = sg;
    }
    render();
    if (activeSiege?.phase === 'player') setTimeout(() => { parryFeedback = null; }, 1600);
  }

  async function refreshMap() {
    const r = await apiFetch('/api/siege/map');
    if (r.ok) {
      siegeMap = r.data;
      if (r.data.activeSiege && !activeSiege) activeSiege = r.data.activeSiege;
    }
  }

  async function startBattle(targetId, mode = 'attack') {
    if (!getAuthToken()) { onToast?.('Sign in with your Citizen ID to battle.'); return; }
    actionBusy = true;
    const r = await apiFetch('/api/siege/start', { method: 'POST', body: { targetDomainId: targetId, mode } });
    actionBusy = false;
    if (!r.ok) { onToast?.(r.error || 'Could not start Siege'); return; }
    lastFinish = null;
    ocPrompt = null;
    parryFeedback = null;
    activeSiege = r.data.siege;
    const homeId = getHomeDomainId?.() || 'arachnia';
    onFlyBattlefront?.(homeId, targetId);
    render();
  }

  async function sendAction(action) {
    if (actionBusy || !activeSiege || activeSiege.phase !== 'player') return;
    actionBusy = true;
    parryFeedback = null;
    const r = await apiFetch('/api/siege/action', { method: 'POST', body: { siegeId: activeSiege.id, action } });
    actionBusy = false;
    if (!r.ok) { onToast?.(r.error || 'Action failed'); return; }
    if (action !== 'guard') {
      onSpawnMissileArc?.({ from_id: activeSiege.home_domain_id, to_id: activeSiege.target_domain_id, affinity: DOMAIN_BY_ID.get(activeSiege.home_domain_id)?.affinity || 'tech' });
    }
    const sg = r.data.siege;
    if (sg.status !== 'active') {
      lastFinish = { siege: sg, liberationPct: r.data.liberationPct, capturedNow: r.data.capturedNow, rewardIso: r.data.rewardIso, rewardXp: r.data.rewardXp };
      activeSiege = null;
      onStateChanged?.(r.data.citizen);
      render();
      return;
    }
    activeSiege = sg;
    render();
    if (activeSiege.phase === 'parry') startParryBar();
  }

  function render() {
    ensureModal();
    stopParryLoop();
    const titleEl = modal.querySelector('#sg-title');
    const body = modal.querySelector('#sg-body');
    const homeId = getHomeDomainId?.() || 'arachnia';
    const homeDom = DOMAIN_BY_ID.get(homeId) || DOMAINS[0];
    const homeAff = homeDom.affinity || 'tech';

    // 1. END SCREEN
    if (lastFinish?.siege) {
      showRules = false;
      modal.querySelector('#sg-rules-box')?.classList.add('hidden');
      const sg = lastFinish.siege;
      const won = sg.status === 'won';
      const targetName = DOMAIN_BY_ID.get(sg.target_domain_id)?.name || sg.target_domain_id;
      titleEl.textContent = won ? '★ Victory!' : 'Defeated — Try Again!';
      body.innerHTML = `
        <div class="rounded-2xl p-3.5 border ${won ? 'border-emerald-400/55 bg-emerald-950/50' : 'border-rose-400/45 bg-rose-950/45'} text-center space-y-1.5">
          <div class="font-display text-xl font-bold ${won ? 'text-emerald-300' : 'text-rose-200'}">${won ? `Conquered ${escapeHTML(targetName)}!` : `${escapeHTML(sg.boss_name)} Held!`}</div>
          <div class="text-[11px] text-slate-200">${won ? `+${lastFinish.rewardIso} Iso-8 · +${lastFinish.rewardXp} XP${lastFinish.liberationPct != null ? ` · Liberation ${lastFinish.liberationPct}%` : ''}` : `Kept +${lastFinish.rewardXp} XP · Zero Iso-8 lost!`}</div>
          ${lastFinish.capturedNow ? `<div class="text-[11px] font-bold text-amber-300">🏆 SECTOR CAPTURED FOR ${escapeHTML(homeDom.name.toUpperCase())}! +100 Bonus Iso-8 &amp; Medal!</div>` : ''}
        </div>
        <div class="grid grid-cols-3 gap-1.5 text-center">
          <div class="rounded-xl bg-black/45 border border-white/10 p-2"><div class="text-[9px] text-slate-400 font-mono-tech">DAMAGE</div><div class="font-mono-tech text-sm font-bold text-white">${sg.damage_dealt}</div></div>
          <div class="rounded-xl bg-black/45 border border-white/10 p-2"><div class="text-[9px] text-slate-400 font-mono-tech">PARRIES</div><div class="font-mono-tech text-sm font-bold text-amber-300">${sg.parries_hit}</div></div>
          <div class="rounded-xl bg-black/45 border border-white/10 p-2"><div class="text-[9px] text-slate-400 font-mono-tech">BREAKS</div><div class="font-mono-tech text-sm font-bold text-sky-300">${sg.breaks_landed}</div></div>
        </div>
        <div class="rounded-2xl overflow-hidden border border-white/15 bg-black/60">
          <canvas id="sg-victory-cv" class="w-full h-auto block"></canvas>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="sg-rematch" class="btn-primary min-h-[44px] rounded-xl text-white font-bold text-xs">Fight Again</button>
          <button type="button" id="sg-dl-png" class="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-slate-100 font-semibold text-xs">Download PNG</button>
        </div>
        <button type="button" id="sg-back-map" class="w-full min-h-[40px] rounded-xl bg-white/5 border border-white/10 text-slate-300 text-[11px] font-semibold">Pick Another City</button>
      `;
      const cv = body.querySelector('#sg-victory-cv');
      renderWarVictoryCanvas(cv, {
        winner: won ? homeDom.name : targetName,
        loser: won ? targetName : homeDom.name,
        salvage: won ? `+${lastFinish.rewardIso} Iso-8 · ${lastFinish.liberationPct ?? 20}% Lib` : 'XP Kept · Retry Ready',
        mvp: `${sg.parries_hit} Parries · ${sg.breaks_landed} Breaks`,
        scoreText: `Round ${sg.round}/${sg.max_rounds} · ${sg.damage_dealt} DMG`,
      });
      body.querySelector('#sg-dl-png').onclick = () => {
        const a = document.createElement('a'); a.download = `battleworld-siege-${sg.target_domain_id}.png`; a.href = cv.toDataURL('image/png'); a.click();
      };
      body.querySelector('#sg-rematch').onclick = () => startBattle(sg.target_domain_id, sg.mode);
      body.querySelector('#sg-back-map').onclick = async () => { lastFinish = null; await refreshMap(); render(); };
      return;
    }

    // 2. ACTIVE 5-ROUND BATTLE SCREEN
    if (activeSiege && activeSiege.status === 'active') {
      const sg = activeSiege;
      const tgtDom = DOMAIN_BY_ID.get(sg.target_domain_id) || { name: sg.target_domain_id };
      const pPct = Math.max(0, Math.min(100, Math.round((sg.player_hp / Math.max(1, sg.player_max_hp)) * 100)));
      const bPct = Math.max(0, Math.min(100, Math.round((sg.boss_hp / Math.max(1, sg.boss_max_hp)) * 100)));
      const intent = INTENT_INFO[sg.boss_intent] || INTENT_INFO.quick;
      const ba = AFF_META[sg.boss_affinity] || AFF_META.cosmic;
      const ha = AFF_META[homeAff] || AFF_META.tech;
      const strikeMult = AFFINITY_BEATS[homeAff] === sg.boss_affinity ? 1.5 : (AFFINITY_BEATS[sg.boss_affinity] === homeAff ? 0.85 : 1.0);
      let loadout = {}, charges = {}, log = [];
      try { loadout = JSON.parse(sg.loadout_json || '{}'); } catch {}
      try { charges = JSON.parse(sg.weapon_charges_json || '{}'); } catch {}
      try { log = JSON.parse(sg.log_json || '[]'); } catch {}
      const wItem = loadout.weapon ? ARMORY_BY_KEY[loadout.weapon] : null;
      const sItem = loadout.special ? ARMORY_BY_KEY[loadout.special] : null;
      const wCh = wItem ? (charges[wItem.key] || 0) : 0;
      const sCh = sItem ? (charges[sItem.key] || 0) : 0;
      const canBreak = sg.boss_intent === 'heavy' && AFFINITY_BEATS[homeAff] === sg.boss_affinity;

      titleEl.textContent = `${homeDom.name} vs ${tgtDom.name}`;
      body.innerHTML = `
        <div class="flex items-center justify-between gap-2 text-[10px] font-mono-tech">
          <div class="flex items-center gap-1">
            ${[1, 2, 3, 4, 5].map(n => `<span class="px-1.5 py-0.5 rounded ${n < sg.round ? 'bg-emerald-500/30 text-emerald-200' : (n === sg.round ? 'bg-amber-400 text-black font-bold' : 'bg-white/10 text-slate-400')}">R${n}</span>`).join('')}
          </div>
          <span class="text-slate-300">Goal: <strong>0 HP</strong> in 5 rounds</span>
        </div>

        <div class="rounded-2xl p-3 bg-black/45 border border-white/12 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="font-display text-sm font-bold text-rose-200 truncate">${escapeHTML(sg.boss_name)} <span class="text-[9px] font-mono-tech px-1.5 py-0.5 rounded border ${ba.cls}">${ba.icon} ${ba.label}</span></div>
              <div class="text-[10px] font-mono-tech text-slate-300">HP ${sg.boss_hp}/${sg.boss_max_hp}${sg.boss_shield > 0 ? ` · <span class="text-violet-300">◈ +${sg.boss_shield} Shield</span>` : ''}</div>
            </div>
            <span class="text-[10px] font-mono-tech text-amber-300 shrink-0">${'★'.repeat(sg.difficulty)}</span>
          </div>
          <div class="w-full h-2.5 rounded-full bg-black/70 overflow-hidden"><div class="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all" style="width:${bPct}%"></div></div>
          <div class="rounded-xl px-2.5 py-1.5 border ${intent.cls} text-[10.5px] leading-tight">
            <strong>${intent.icon} Next: ${intent.title}</strong> — ${intent.hint}
          </div>
        </div>

        <div class="rounded-2xl p-3 bg-black/40 border border-emerald-400/25 space-y-1.5">
          <div class="flex items-center justify-between text-[11px] font-semibold">
            <span class="text-emerald-200">You (${escapeHTML(homeDom.name)}) <span class="text-[9px] font-mono-tech px-1.5 py-0.5 rounded border ${ha.cls}">${ha.icon}</span></span>
            <span class="font-mono-tech text-white">${sg.player_hp}/${sg.player_max_hp}${sg.overcharge_ready ? ' · <span class="text-violet-300">2× CRIT!</span>' : (sg.player_charge > 1 ? ' · <span class="text-amber-300">+35%</span>' : '')}</span>
          </div>
          <div class="w-full h-2.5 rounded-full bg-black/70 overflow-hidden"><div class="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all" style="width:${pPct}%"></div></div>
        </div>

        ${parryFeedback ? `<div class="rounded-xl px-3 py-2 text-center font-bold text-xs border ${parryFeedback.timing === 'perfect' ? 'bg-amber-500/25 border-amber-400 text-amber-200' : (parryFeedback.timing === 'block' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-rose-500/20 border-rose-400 text-rose-200')}">${parryFeedback.timing === 'perfect' ? '★ PERFECT PARRY! -80% DMG + 25 COUNTER!' : (parryFeedback.timing === 'block' ? `🛡 BLOCKED (-40%) · Took ${parryFeedback.taken}` : `Direct Hit! Took ${parryFeedback.taken} DMG`)}</div>` : ''}

        ${sg.phase === 'parry' ? `
          <div class="rounded-2xl p-3.5 bg-gradient-to-b from-amber-950/60 to-black/75 border-2 border-amber-400/75 space-y-2.5 text-center">
            <div class="text-xs font-bold text-amber-200">🛡 INCOMING ENEMY ATTACK (~${sg.pending_enemy_dmg} DMG)</div>
            <div id="sg-parry-track" class="relative w-full h-9 rounded-xl overflow-hidden border border-white/25 cursor-pointer select-none" style="background:linear-gradient(90deg,#7f1d1d 0%,#7f1d1d 20%,#065f46 20%,#065f46 37%,#f59e0b 37%,#fde047 50%,#f59e0b 63%,#065f46 63%,#065f46 80%,#7f1d1d 80%,#7f1d1d 100%)">
              <div class="absolute inset-0 flex items-center justify-between px-2 text-[8.5px] font-mono-tech font-bold text-white/90 pointer-events-none">
                <span>MISS</span><span>BLK</span><span class="text-black">★ PARRY</span><span>BLK</span><span>MISS</span>
              </div>
              <div id="sg-parry-needle" class="absolute top-0 bottom-0 w-2 -ml-1 bg-white shadow-[0_0_12px_#fff] rounded-full pointer-events-none" style="left:0%"></div>
            </div>
            <button type="button" id="sg-parry-btn" class="w-full min-h-[50px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-black font-display font-extrabold text-sm tracking-wide shadow-lg">TAP TO PARRY!</button>
          </div>
        ` : (ocPrompt ? `
          <div class="rounded-2xl p-3 bg-violet-950/75 border border-violet-400/60 space-y-2">
            <div class="flex justify-between text-[9.5px] font-mono-tech text-violet-200 font-bold"><span>⚡ OVERCHARGE (2× CRIT!)</span><span>5s</span></div>
            <div class="text-xs font-semibold text-white">${escapeHTML(ocPrompt.q)}</div>
            <div class="grid grid-cols-2 gap-1.5">
              ${ocPrompt.opts.map((o, i) => `<button type="button" data-sg-oc="${i}" class="min-h-[42px] px-2 rounded-xl bg-white/10 hover:bg-white/22 border border-white/20 text-[11px] text-white font-semibold">${escapeHTML(o)}</button>`).join('')}
            </div>
          </div>
        ` : `
          <div class="space-y-2">
            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-sg-act="strike" class="min-h-[52px] p-2.5 rounded-xl border text-left ${canBreak ? 'bg-amber-500/25 border-amber-400 text-white' : 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/55 text-white'}">
                <div class="font-bold text-[12px]">${canBreak ? '⚡ BREAK Strike!' : '⚔ Strike'}</div>
                <div class="text-[9.5px] font-mono-tech text-emerald-100">${Math.round(38 * strikeMult * sg.player_charge * (sg.overcharge_ready ? 2 : 1))} DMG · ${strikeMult}× ${canBreak ? 'STUN!' : ''}</div>
              </button>
              <button type="button" data-sg-act="guard" class="min-h-[52px] p-2.5 rounded-xl border border-sky-400/50 bg-sky-500/18 hover:bg-sky-500/28 text-left text-white">
                <div class="font-bold text-[12px]">🛡 Guard &amp; Charge</div>
                <div class="text-[9.5px] font-mono-tech text-sky-100">+18 HP · +35% Next · -50%</div>
              </button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-sg-act="weapon" ${wCh > 0 ? '' : 'disabled'} class="min-h-[48px] p-2 rounded-xl border text-left ${wCh > 0 ? 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/55 text-white' : 'bg-white/5 border-white/10 text-slate-500'}">
                <div class="font-bold text-[11px] truncate">🔥 ${wItem ? escapeHTML(wItem.label) : 'No Weapon'}</div>
                <div class="text-[9px] font-mono-tech">${wItem ? `${wCh}/${wItem.charges} left · ${wItem.power} DMG` : 'Equip in Armory'}</div>
              </button>
              <button type="button" data-sg-act="special" ${sCh > 0 ? '' : 'disabled'} class="min-h-[48px] p-2 rounded-xl border text-left ${sCh > 0 ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/55 text-white' : 'bg-white/5 border-white/10 text-slate-500'}">
                <div class="font-bold text-[11px] truncate">💥 ${sItem ? escapeHTML(sItem.label) : 'No Special'}</div>
                <div class="text-[9px] font-mono-tech">${sItem ? `${sCh}/${sItem.charges} left · Pierce` : 'Unlock in Armory'}</div>
              </button>
            </div>
            <button type="button" id="sg-oc-btn" ${sg.overcharge_used ? 'disabled' : ''} class="w-full min-h-[40px] rounded-xl border text-[11px] font-bold ${sg.overcharge_used ? 'bg-white/5 border-white/10 text-slate-500' : 'bg-violet-500/22 hover:bg-violet-500/32 border-violet-400/55 text-violet-100'}">${sg.overcharge_used ? '✓ Overcharge Used This Siege' : '⚡ Overcharge Trivia (+2× Next Crit)'}</button>
          </div>
        `)}

        <div class="rounded-xl p-2.5 bg-black/40 border border-white/10 space-y-1 max-h-24 overflow-y-auto">
          ${log.slice(-4).reverse().map(l => `<div class="text-[10px] text-slate-300 leading-snug">${escapeHTML(l)}</div>`).join('')}
        </div>
      `;

      body.querySelectorAll('[data-sg-act]').forEach(btn => btn.onclick = () => sendAction(btn.dataset.sgAct));
      body.querySelector('#sg-parry-btn')?.addEventListener('click', () => submitParry());
      body.querySelector('#sg-parry-track')?.addEventListener('pointerdown', () => submitParry());
      body.querySelector('#sg-oc-btn')?.addEventListener('click', async () => {
        const r = await apiFetch('/api/siege/overcharge', { method: 'POST', body: { siegeId: sg.id } });
        if (!r.ok) { onToast?.(r.error || 'Overcharge unavailable'); return; }
        ocPrompt = r.data.prompt; render();
      });
      body.querySelectorAll('[data-sg-oc]').forEach(btn => btn.onclick = async () => {
        const r = await apiFetch('/api/siege/overcharge/answer', { method: 'POST', body: { siegeId: sg.id, choiceIdx: Number(btn.dataset.sgOc) } });
        ocPrompt = null;
        if (r.ok && r.data?.correct) { activeSiege.overcharge_ready = 1; activeSiege.overcharge_used = 1; onToast?.('⚡ OVERCHARGED! Next hit deals 2× CRIT!', true); }
        else { activeSiege.overcharge_used = 1; onToast?.('Missed Overcharge — normal attack!'); }
        render();
      });
      if (sg.phase === 'parry') startParryBar();
      return;
    }

    // 3. TARGET PICKER (Conquest Map + Recommended ★ Easy + Daily Boss Bounty)
    const cities = (siegeMap?.cities || []).filter(c => c.id !== homeId);
    const easyPicks = cities.filter(c => c.difficulty === 1).slice(0, 3);
    const bounty = cities.find(c => c.isBounty);
    if (!selectedTarget || selectedTarget === homeId) selectedTarget = bounty?.id || easyPicks[0]?.id || cities[0]?.id || 'doomstadt';
    const picked = cities.find(c => c.id === selectedTarget) || { id: selectedTarget, baron: 'Realm Baron', affinity: 'cosmic', difficulty: 2, bossMaxHp: 240, rewardIso8: 125, rewardXp: 185, liberationPct: 0 };
    const pickedName = DOMAIN_BY_ID.get(picked.id)?.name || picked.id;
    const mult = AFFINITY_BEATS[homeAff] === picked.affinity ? '1.5×' : (AFFINITY_BEATS[picked.affinity] === homeAff ? '0.85×' : '1.0×');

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
          <span class="text-[10px] font-mono-tech text-amber-300 shrink-0">${'★'.repeat(picked.difficulty)} · ${picked.bossMaxHp} HP</span>
        </div>
        <div class="text-[10.5px] text-slate-300">Goal: Drop HP to <strong>0 in 5 rounds</strong> · Your ${homeAff.toUpperCase()} deals <strong class="text-emerald-300">${mult}</strong> vs ${(picked.affinity || 'cosmic').toUpperCase()}</div>
        <div class="space-y-1 pt-0.5">
          <div class="flex justify-between text-[9.5px] font-mono-tech text-slate-400"><span>Shared City Liberation</span><span class="text-sky-300">${picked.liberationPct || 0}% / 100%</span></div>
          <div class="w-full h-1.5 bg-black/70 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style="width:${picked.liberationPct || 0}%"></div></div>
        </div>
        <div class="text-[10px] text-emerald-200 pt-0.5">Win: <strong>+${picked.rewardIso8} Iso-8</strong> · +${picked.rewardXp} XP · +20% Liberation · Lose: Keep XP!</div>
      </div>

      <button type="button" id="sg-start-btn" class="btn-primary w-full min-h-[48px] rounded-2xl text-white font-bold text-sm shadow-lg">⚔ Start 5-Round Siege vs ${escapeHTML(pickedName)}</button>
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
    stopParryLoop();
    modal?.classList.add('hidden');
  }

  async function init() { await refreshMap(); }

  return { init, open, close, getMap: () => siegeMap, startBattle };
}
