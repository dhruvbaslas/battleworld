// Battleworld v2.1 — Live 1v1 War Arena UI (D1-backed Real-Time Battles + 3D Missile Arcs + Victory PNG)
import { DOMAINS, DOMAIN_BY_ID } from '../data/domains.js';
import { escapeHTML } from '../core/state.js';
import { apiFetch, getAuthToken } from '../core/api.js';
import { AFFINITY_BEATS } from '../core/economy.js';
import { renderWarVictoryCanvas } from './warVictoryCard.js';

const AFF_BADGE = {
  tech: { icon: '⚙', label: 'Tech', cls: 'text-sky-300 border-sky-400/35 bg-sky-500/12' },
  mystic: { icon: '✦', label: 'Mystic', cls: 'text-violet-300 border-violet-400/35 bg-violet-500/12' },
  cosmic: { icon: '◈', label: 'Cosmic', cls: 'text-amber-300 border-amber-400/35 bg-amber-500/12' },
};

function fmtCountdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createWarArena({
  getHomeDomainId,
  getBlueprints,
  getCitizenKey,
  onFlyBattlefront,
  onSpawnMissileArc,
  onToast,
  onWarEndedRefresh,
}) {
  let modal = null;
  let pill = null;
  let pollTimer = null;
  let tickTimer = null;
  let liveSnapshot = null;
  let selectedTarget = 'doomstadt';
  let overchargePrompt = null;
  let overchargeWon = false;
  let strikeCooldownUntil = 0;
  let seenStrikeIds = new Set();

  function ensureSpectatorPill() {
    if (pill) return pill;
    pill = document.createElement('button');
    pill.id = 'live-war-spectator-pill';
    pill.type = 'button';
    pill.className = 'hidden fixed left-1/2 -translate-x-1/2 z-[42] ge-glass rounded-full px-3.5 py-1.5 min-h-[38px] border border-rose-400/60 shadow-lg flex items-center gap-2 text-[11px] font-semibold text-white whitespace-nowrap';
    pill.style.top = 'calc(var(--safe-top) + 60px)';
    pill.onclick = () => open(null);
    document.body.appendChild(pill);
    return pill;
  }

  function updateSpectatorPill() {
    const p = ensureSpectatorPill();
    const w = liveSnapshot?.war;
    if (!w || w.status !== 'active') { p.classList.add('hidden'); return; }
    const a = DOMAIN_BY_ID.get(w.attacker_id)?.name || w.attacker_id;
    const d = DOMAIN_BY_ID.get(w.defender_id)?.name || w.defender_id;
    p.innerHTML = `<span class="w-2 h-2 rounded-full bg-rose-400 animate-pulse shrink-0"></span><span class="max-w-[190px] truncate">${escapeHTML(a)} vs ${escapeHTML(d)}</span><span class="font-mono-tech text-amber-300">${fmtCountdown(w.ends_at - Date.now())}</span><span class="text-emerald-300 font-bold">Watch</span>`;
    p.classList.remove('hidden');
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'war-arena-modal';
    modal.className = 'hidden fixed inset-0 z-[66] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="ge-glass w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-rose-400/40 max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl">
        <div class="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div class="min-w-0">
            <div class="text-[9px] font-mono-tech uppercase tracking-widest text-rose-300 font-bold">Live 1v1 Territory War</div>
            <h2 id="wa-title" class="font-display text-base font-bold text-white truncate">War Arena</h2>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" id="wa-fly-btn" class="hidden min-h-[40px] px-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[10.5px] font-semibold text-sky-200">Globe</button>
            <button type="button" id="wa-close-btn" class="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center text-sm" aria-label="Close War Arena">✕</button>
          </div>
        </div>
        <div id="wa-body" class="p-4 overflow-y-auto flex-1 space-y-3 text-xs"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#wa-close-btn').onclick = () => close();
    modal.querySelector('#wa-fly-btn').onclick = () => {
      const w = liveSnapshot?.war;
      if (w) { close(); onFlyBattlefront?.(w.attacker_id, w.defender_id); }
    };
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    return modal;
  }

  async function fetchLive({ quiet = false } = {}) {
    const r = await apiFetch('/api/war/live');
    if (!r.ok) return;
    liveSnapshot = r.data;
    // Trigger 3D missile arcs on newly observed strikes
    for (const s of r.data?.strikes || []) {
      if (!seenStrikeIds.has(s.id)) {
        seenStrikeIds.add(s.id);
        onSpawnMissileArc?.(s);
      }
    }
    updateSpectatorPill();
    if (!quiet && modal && !modal.classList.contains('hidden')) renderBody();
    if (r.data?.lastEnded && !r.data?.war) onWarEndedRefresh?.();
  }

  function startTimers() {
    stopTimers();
    pollTimer = setInterval(() => {
      if (!document.hidden) fetchLive({ quiet: false });
    }, 1600);
    tickTimer = setInterval(() => {
      if (document.hidden) return;
      updateSpectatorPill();
      const cdEl = document.getElementById('wa-timer');
      if (cdEl && liveSnapshot?.war) cdEl.textContent = fmtCountdown(liveSnapshot.war.ends_at - Date.now());
      const btnCd = document.getElementById('wa-cooldown-hint');
      if (btnCd) {
        const rem = Math.max(0, Math.ceil((strikeCooldownUntil - Date.now()) / 1000));
        btnCd.textContent = rem > 0 ? `Cooldown ${rem}s` : 'Ready to Fire';
      }
    }, 350);
  }
  function stopTimers() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  function renderBody() {
    ensureModal();
    const body = modal.querySelector('#wa-body');
    const titleEl = modal.querySelector('#wa-title');
    const flyBtn = modal.querySelector('#wa-fly-btn');
    const homeId = getHomeDomainId?.() || 'arachnia';
    const homeDom = DOMAIN_BY_ID.get(homeId) || DOMAINS[0];
    const w = liveSnapshot?.war;

    // 1. Victory / Ended View if just finished and user has arena open
    if (!w && liveSnapshot?.lastEnded && modal.dataset.showResult === liveSnapshot.lastEnded.id) {
      const end = liveSnapshot.lastEnded;
      const winName = DOMAIN_BY_ID.get(end.winner_id)?.name || end.winner_id;
      const loseName = DOMAIN_BY_ID.get(end.loser_id || (end.winner_id === end.attacker_id ? end.defender_id : end.attacker_id))?.name || 'Rival';
      titleEl.textContent = 'War Complete!';
      flyBtn.classList.add('hidden');
      body.innerHTML = `
        <div class="rounded-2xl overflow-hidden border border-emerald-400/45 bg-black/60">
          <canvas id="wa-victory-canvas" class="w-full h-auto block"></canvas>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="wa-dl-victory" class="btn-primary min-h-[44px] rounded-xl text-white font-bold text-xs">Download PNG</button>
          <button type="button" id="wa-new-war" class="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-slate-100 font-semibold text-xs">Back to Arena</button>
        </div>`;
      const cv = body.querySelector('#wa-victory-canvas');
      renderWarVictoryCanvas(cv, {
        winner: winName,
        loser: loseName,
        salvage: end.salvage_summary || '+150 Dominance Points',
        mvp: end.mvp_citizen_key || 'All Defenders',
        scoreText: `${end.attacker_hp_end ?? 0} vs ${end.defender_hp_end ?? 0} HP`,
      });
      body.querySelector('#wa-dl-victory').onclick = () => {
        const a = document.createElement('a');
        a.download = `battleworld-war-${end.winner_id}.png`;
        a.href = cv.toDataURL('image/png');
        a.click();
      };
      body.querySelector('#wa-new-war').onclick = () => { delete modal.dataset.showResult; renderBody(); };
      return;
    }

    // 2. ACTIVE 1v1 War View
    if (w && w.status === 'active') {
      const atkDom = DOMAIN_BY_ID.get(w.attacker_id) || { name: w.attacker_id, affinity: 'tech' };
      const defDom = DOMAIN_BY_ID.get(w.defender_id) || { name: w.defender_id, affinity: 'mystic' };
      const atkPct = Math.max(0, Math.min(100, Math.round((w.attacker_hp / Math.max(1, w.attacker_max_hp)) * 100)));
      const defPct = Math.max(0, Math.min(100, Math.round((w.defender_hp / Math.max(1, w.defender_max_hp)) * 100)));
      const bps = (getBlueprints?.() || []).filter(b => b.category === 'offense');
      const armed = bps.filter(b => b.status === 'armed');
      const strikes = liveSnapshot?.strikes || [];
      const incoming = strikes.find(s => !s.resolved && !s.intercepted && Date.now() < s.impact_at && s.from_id !== homeId && s.actor_key !== (getCitizenKey?.() || ''));
      const isAttacker = homeId === w.attacker_id;
      const onCooldown = Date.now() < strikeCooldownUntil;

      titleEl.textContent = `${atkDom.name} vs ${defDom.name}`;
      flyBtn.classList.remove('hidden');

      body.innerHTML = `
        <div class="rounded-2xl p-3 bg-black/45 border border-white/10 space-y-2.5">
          <div class="flex items-center justify-between text-[10px] font-mono-tech">
            <span class="text-rose-300 font-bold uppercase flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span>Live Battle</span>
            <span id="wa-timer" class="text-amber-300 font-bold text-xs tabular-nums">${fmtCountdown(w.ends_at - Date.now())}</span>
          </div>
          <div class="space-y-1">
            <div class="flex justify-between text-[11px] font-semibold"><span class="text-sky-200">${escapeHTML(atkDom.name)} (ATK)</span><span class="font-mono-tech text-white">${w.attacker_hp} / ${w.attacker_max_hp}</span></div>
            <div class="w-full h-2.5 rounded-full bg-black/70 overflow-hidden"><div class="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all" style="width:${atkPct}%"></div></div>
          </div>
          <div class="space-y-1">
            <div class="flex justify-between text-[11px] font-semibold"><span class="text-rose-200">${escapeHTML(defDom.name)} (DEF + Canon #1)</span><span class="font-mono-tech text-white">${w.defender_hp} / ${w.defender_max_hp}</span></div>
            <div class="w-full h-2.5 rounded-full bg-black/70 overflow-hidden"><div class="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all" style="width:${defPct}%"></div></div>
          </div>
        </div>

        ${incoming ? `<button type="button" id="wa-intercept-btn" class="w-full min-h-[48px] rounded-2xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400 text-amber-100 font-bold text-xs animate-pulse">🛡 Tap to Intercept ${escapeHTML(incoming.weapon_label)} (-45% dmg)</button>` : ''}

        ${overchargePrompt ? `
          <div class="rounded-2xl p-3 bg-violet-950/65 border border-violet-400/55 space-y-2">
            <div class="flex justify-between text-[9.5px] font-mono-tech text-violet-200 font-bold"><span>⚡ OVERCHARGE TRIVIA (2× NEXT STRIKE)</span><span>5s</span></div>
            <div class="text-xs font-semibold text-white">${escapeHTML(overchargePrompt.q)}</div>
            <div class="grid grid-cols-2 gap-1.5">
              ${overchargePrompt.opts.map((o, i) => `<button type="button" data-wa-oc="${i}" class="min-h-[42px] px-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] text-white font-semibold">${escapeHTML(o)}</button>`).join('')}
            </div>
          </div>` : ''}

        <div class="space-y-2">
          <div class="flex items-center justify-between text-[10px] font-mono-tech">
            <span class="text-emerald-300 font-bold uppercase">${isAttacker ? 'Fire Weapons' : 'Defend / Counter'}</span>
            <span id="wa-cooldown-hint" class="text-slate-400">${onCooldown ? 'Cooldown...' : 'Ready to Fire'}</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" data-wa-fire="standard" data-wa-aff="${homeDom.affinity || 'tech'}" ${onCooldown ? 'disabled' : ''} class="min-h-[48px] p-2.5 rounded-xl border text-left ${onCooldown ? 'opacity-50 bg-black/30 border-white/10' : 'bg-emerald-500/18 hover:bg-emerald-500/28 border-emerald-400/50'}">
              <div class="font-bold text-white text-[11.5px]">${overchargeWon ? '⚡ ' : ''}Strike Volley</div>
              <div class="text-[9.5px] text-slate-300 font-mono-tech">${(homeDom.affinity || 'tech').toUpperCase()} · ${overchargeWon ? '2× READY' : 'Base 35 DMG'}</div>
            </button>
            <button type="button" id="wa-overcharge-btn" ${overchargeWon ? 'disabled' : ''} class="min-h-[48px] p-2.5 rounded-xl border text-left ${overchargeWon ? 'bg-violet-500/25 border-violet-400 text-violet-100' : 'bg-white/8 hover:bg-white/15 border-violet-400/40 text-violet-200'}">
              <div class="font-bold text-[11.5px]">${overchargeWon ? '✓ Overcharged!' : '⚡ Overcharge (2×)'}</div>
              <div class="text-[9.5px] text-slate-300 font-mono-tech">5-sec trivia boost</div>
            </button>
          </div>
          ${armed.length ? `<div class="space-y-1.5">${armed.map(bp => {
            const targetAff = isAttacker ? (defDom.affinity || 'cosmic') : (atkDom.affinity || 'cosmic');
            const counter = AFFINITY_BEATS[bp.affinity] === targetAff;
            const ab = AFF_BADGE[bp.affinity] || AFF_BADGE.tech;
            return `<button type="button" data-wa-fire="${escapeHTML(bp.blueprint_key)}" data-wa-aff="${bp.affinity}" ${onCooldown ? 'disabled' : ''} class="w-full min-h-[46px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${onCooldown ? 'opacity-50 bg-black/30 border-white/10' : 'bg-rose-500/18 hover:bg-rose-500/28 border-rose-400/50'}">
              <span class="font-semibold text-white text-[11.5px] truncate">${escapeHTML(bp.label)} <span class="text-[9px] font-mono-tech ${ab.cls} px-1.5 py-0.5 rounded border ml-1">${ab.icon} ${ab.label}</span></span>
              <span class="font-mono-tech text-[10px] font-bold ${counter ? 'text-amber-300' : 'text-slate-200'} shrink-0">${counter ? '1.5× ' : ''}${bp.power} DMG</span>
            </button>`;
          }).join('')}</div>` : `<div class="text-[10.5px] text-slate-400 px-1">Tip: Arm Tier 1 blueprints (now only 100 Iso-8) in War Room to fire heavy weapons!</div>`}
        </div>

        <div class="rounded-xl p-2.5 bg-black/40 border border-white/8 space-y-1 max-h-32 overflow-y-auto">
          <div class="text-[9px] font-mono-tech uppercase text-slate-400 font-bold">Battle Feed</div>
          ${strikes.length ? strikes.slice(0, 6).map(s => `<div class="text-[10.5px] text-slate-300 flex justify-between gap-2"><span class="truncate">${s.overcharged ? '⚡ ' : ''}${escapeHTML(s.weapon_label)} → ${escapeHTML(DOMAIN_BY_ID.get(s.to_id)?.name || s.to_id)}${s.intercepted ? ' (🛡 -45%)' : ''}</span><span class="font-mono-tech text-rose-300 shrink-0">-${s.power}${s.canon_counter ? ` / ⚔ -${s.canon_counter}` : ''}</span></div>`).join('') : '<div class="text-[10.5px] text-slate-500">Launch the first strike!</div>'}
        </div>

        <button type="button" id="wa-end-btn" class="w-full min-h-[38px] rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 text-slate-400 text-[10.5px]">Finish / Settle War Now</button>
      `;

      body.querySelector('#wa-intercept-btn')?.addEventListener('click', async () => {
        const r = await apiFetch('/api/war/intercept', { method: 'POST', body: { strikeId: incoming.id } });
        onToast?.(r.ok ? '🛡 Intercepted! Damage cut by 45%!' : (r.error || 'Too late to intercept'));
        fetchLive();
      });
      body.querySelector('#wa-overcharge-btn')?.addEventListener('click', async () => {
        const r = await apiFetch('/api/war/overcharge/request', { method: 'POST' });
        if (!r.ok) { onToast?.(r.error || 'Overcharge unavailable'); return; }
        overchargePrompt = r.data.prompt;
        renderBody();
      });
      body.querySelectorAll('[data-wa-oc]').forEach(btn => btn.onclick = async () => {
        const r = await apiFetch('/api/war/overcharge/answer', { method: 'POST', body: { choiceIdx: Number(btn.dataset.waOc) } });
        overchargePrompt = null;
        if (r.ok && r.data?.correct) { overchargeWon = true; onToast?.('⚡ Overcharged! Next strike deals 2× damage!', true); }
        else onToast?.(r.data?.inWindow === false ? 'Too slow! Overcharge expired.' : 'Wrong answer — strike stays normal.');
        renderBody();
      });
      body.querySelectorAll('[data-wa-fire]').forEach(btn => btn.onclick = async () => {
        if (!getAuthToken()) { onToast?.('Sign in with your Citizen ID to fire.'); return; }
        const r = await apiFetch('/api/war/strike', {
          method: 'POST',
          body: { blueprintKey: btn.dataset.waFire, affinity: btn.dataset.waAff, overcharged: overchargeWon },
        });
        if (!r.ok) { onToast?.(r.error || 'Strike failed'); return; }
        strikeCooldownUntil = Date.now() + 3500;
        overchargeWon = false;
        onToast?.(`🚀 Fired ${r.data.strike?.weapon_label || 'strike'}! (-${r.data.strike?.power || 0} HP)`, true);
        fetchLive();
      });
      body.querySelector('#wa-end-btn')?.addEventListener('click', async () => {
        const r = await apiFetch('/api/war/settle', { method: 'POST' });
        if (r.ok && r.data?.war) {
          modal.dataset.showResult = r.data.war.id;
          liveSnapshot = { war: null, lastEnded: r.data.war, strikes: [] };
          updateSpectatorPill();
          onWarEndedRefresh?.();
          renderBody();
        }
      });
      return;
    }

    // 3. IDLE Declare War View
    titleEl.textContent = 'Launch Territory War';
    flyBtn.classList.add('hidden');
    const targets = DOMAINS.filter(d => d.id !== homeId).sort((a, b) => a.name.localeCompare(b.name));
    if (selectedTarget === homeId) selectedTarget = targets[0]?.id || 'doomstadt';
    const tgt = DOMAIN_BY_ID.get(selectedTarget) || targets[0];
    const homeAff = homeDom.affinity || 'tech';
    const tgtAff = tgt.affinity || 'cosmic';
    const isCounter = AFFINITY_BEATS[homeAff] === tgtAff;
    const armedCount = (getBlueprints?.() || []).filter(b => b.category === 'offense' && b.status === 'armed').length;
    const quickRivals = ['doomstadt', 'technopolis', 'greenland', 'higher-avalon'].filter(id => id !== homeId).slice(0, 4);

    body.innerHTML = `
      <div class="rounded-2xl p-3.5 bg-black/45 border border-white/10 space-y-2">
        <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold">Attacking From</div>
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="font-display text-base font-bold text-white">${escapeHTML(homeDom.name)}</div>
            <div class="text-[10.5px] text-slate-400">${armedCount} Armed weapon${armedCount === 1 ? '' : 's'} · Standard Strike always ready</div>
          </div>
          <span class="text-[10px] font-mono-tech px-2 py-1 rounded-lg border ${(AFF_BADGE[homeAff] || AFF_BADGE.tech).cls}">${(AFF_BADGE[homeAff] || AFF_BADGE.tech).icon} ${(AFF_BADGE[homeAff] || AFF_BADGE.tech).label}</span>
        </div>
      </div>

      <div class="space-y-2">
        <label for="wa-target-sel" class="block text-[9.5px] font-mono-tech uppercase text-rose-300 font-bold">Choose Target City</label>
        <div class="grid grid-cols-2 gap-1.5">
          ${quickRivals.map(id => {
            const dm = DOMAIN_BY_ID.get(id); if (!dm) return '';
            return `<button type="button" data-wa-pick="${id}" class="min-h-[40px] px-2.5 rounded-xl border text-[11px] font-semibold truncate ${selectedTarget === id ? 'bg-rose-500/25 border-rose-400 text-white' : 'bg-white/5 border-white/12 text-slate-300'}">${escapeHTML(dm.name)}</button>`;
          }).join('')}
        </div>
        <select id="wa-target-sel" class="w-full min-h-[44px] bg-black/60 border border-white/15 rounded-xl px-3 text-xs text-white">
          ${targets.map(d => `<option value="${d.id}" ${d.id === selectedTarget ? 'selected' : ''}>#${d.num} ${escapeHTML(d.name)} (${(d.affinity || 'cosmic').toUpperCase()})</option>`).join('')}
        </select>
      </div>

      <div class="rounded-xl p-3 border ${isCounter ? 'border-amber-400/45 bg-amber-500/12' : 'border-white/10 bg-black/35'} text-[11px] text-slate-200 leading-snug">
        <div class="font-semibold ${isCounter ? 'text-amber-200' : 'text-white'}">${isCounter ? `⚡ Type Advantage! ${homeAff.toUpperCase()} deals 1.5× vs ${tgtAff.toUpperCase()}` : `Matchup: ${homeAff.toUpperCase()} vs ${tgtAff.toUpperCase()} (1.0×)`}</div>
        <div class="text-slate-400 mt-0.5">If defenders are offline, Canon #1 auto-defends with counter-barrages. 4 min live war · winner takes +150 Dominance Points &amp; 30% salvage!</div>
      </div>

      <button type="button" id="wa-declare-btn" class="btn-primary w-full min-h-[48px] rounded-2xl text-white font-bold text-sm shadow-lg">⚔ Attack ${escapeHTML(tgt.name)} Now</button>

      ${liveSnapshot?.history?.length ? `<div class="pt-1 space-y-1.5">
        <div class="text-[9.5px] font-mono-tech uppercase text-slate-400 font-bold">Recent Wars</div>
        ${liveSnapshot.history.slice(0, 3).map(h => `<div class="rounded-xl px-3 py-2 bg-black/35 border border-white/8 flex justify-between items-center text-[10.5px]">
          <span class="text-slate-200 truncate"><strong class="text-emerald-300">${escapeHTML(DOMAIN_BY_ID.get(h.winner_id)?.name || h.winner_id)}</strong> beat ${escapeHTML(DOMAIN_BY_ID.get(h.winner_id === h.attacker_id ? h.defender_id : h.attacker_id)?.name || 'rival')}</span>
          <span class="font-mono-tech text-amber-300 shrink-0">${h.damage_dealt} DMG</span>
        </div>`).join('')}
      </div>` : ''}
    `;

    body.querySelectorAll('[data-wa-pick]').forEach(btn => btn.onclick = () => { selectedTarget = btn.dataset.waPick; renderBody(); });
    body.querySelector('#wa-target-sel').onchange = e => { selectedTarget = e.target.value; renderBody(); };
    body.querySelector('#wa-declare-btn').onclick = async () => {
      if (!getAuthToken()) { onToast?.('Sign in with your Citizen ID to declare war.'); return; }
      const r = await apiFetch('/api/war/declare', { method: 'POST', body: { defenderId: selectedTarget } });
      if (!r.ok) { onToast?.(r.error || 'Could not declare war'); return; }
      liveSnapshot = { ...liveSnapshot, war: r.data.war, strikes: [] };
      onToast?.(`⚔ War declared on ${tgt.name}!`, true);
      updateSpectatorPill();
      renderBody();
    };
  }

  async function open(targetId = null) {
    if (targetId && DOMAIN_BY_ID.has(targetId) && targetId !== getHomeDomainId?.()) selectedTarget = targetId;
    ensureModal();
    modal.classList.remove('hidden');
    await fetchLive({ quiet: true });
    renderBody();
    startTimers();
  }

  function close() {
    modal?.classList.add('hidden');
    if (!liveSnapshot?.war) stopTimers();
  }

  async function init() {
    await fetchLive({ quiet: true });
    if (liveSnapshot?.war) startTimers();
  }

  return { init, open, close, getLiveSnapshot: () => liveSnapshot };
}
