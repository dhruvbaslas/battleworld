// Battleworld v2.0 — Reusable Non-Blocking 3-Detent Investigation Sheet
// Shared by Relic Hunt, Daily Mystery, and Spot It on the Globe.
// Upper Three.js canvas stays 100% live, orbitable, pinch-zoomable & tappable!

import { DOMAINS, DOMAIN_BY_ID, REGION_BELTS, haversineDistance, distanceLabel } from '../data/domains.js';
import { appStore, escapeHTML } from '../core/state.js';

const DETENTS = ['peek', 'half', 'expanded'];

export function createInvestigationSheet({
  onPreviewDomain,     // (domain) => pan camera & pulse border WITHOUT closing sheet
  onCommitDomain,      // (domain) => execute Scan / Guess / Spot commit
  onSetViewOffset,     // (detent, open) => apply PerspectiveCamera.setViewOffset on mobile
  onCenterSignal,      // () => fly camera to active ring center (Relic Hunt)
  onClose              // () => cleanup mode & rings
} = {}) {
  let root = null;
  let mode = null;         // 'relic' | 'mystery' | 'spot'
  let title = '';
  let objective = '';
  let progressSteps = [];  // [{ label, state: 'done'|'active'|'pending' }]
  let sortMode = 'nearest'; // 'az' | 'nearest' | 'region'
  let query = '';
  let detent = 'half';
  let selectedId = null;
  let anchorProvider = () => DOMAINS[0]; // anti-spoiler: NEVER hidden mystery target!
  let inRingIds = new Set();
  let guessedIds = new Set();
  let statusTagByDomain = new Map(); // domainId -> { label, color, icon }
  let ctaLabel = 'Select';
  let showCenterBtn = false;
  let extraHeaderHtml = '';
  let resultBannerHtml = '';
  let maxGuesses = null;
  let guessCount = 0;
  let lockedOut = false;

  function ensureDom() {
    if (root) return root;
    root = document.createElement('section');
    root.id = 'inv-sheet';
    root.className = 'inv-sheet closed detent-half hud-chrome';
    root.setAttribute('aria-label', 'Investigation panel');
    root.innerHTML = `
      <div class="inv-top-row">
        <button type="button" id="inv-handle" class="inv-handle" aria-label="Drag or tap to resize panel">
          <span class="inv-handle-pill"></span>
        </button>
        <div class="inv-head-bar">
          <div class="min-w-0 flex-1">
            <div id="inv-kicker" class="inv-kicker"></div>
            <div id="inv-title" class="inv-title truncate"></div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" id="inv-detent-btn" class="inv-icon-btn" title="Resize panel" aria-label="Cycle panel height">↕</button>
            <button type="button" id="inv-close-btn" class="inv-icon-btn" title="Close" aria-label="Close investigation panel">✕</button>
          </div>
        </div>
        <div id="inv-progress" class="inv-progress hidden"></div>
        <div id="inv-objective" class="inv-objective"></div>
      </div>
      <div class="inv-controls">
        <input id="inv-search" type="search" placeholder="Search 44 realms..." class="inv-search" autocomplete="off" />
        <div class="inv-sort-pill" role="tablist" aria-label="Sort realms">
          <button type="button" data-invsort="az" class="inv-sort-btn">A–Z</button>
          <button type="button" data-invsort="nearest" class="inv-sort-btn active">Nearest</button>
          <button type="button" data-invsort="region" class="inv-sort-btn">Region</button>
        </div>
        <button type="button" id="inv-center-btn" class="inv-center-btn hidden">◎ Center Signal</button>
      </div>
      <div id="inv-banner" class="hidden px-3 pt-1.5"></div>
      <div id="inv-list" class="inv-list" role="listbox" aria-label="Battleworld realms"></div>
    `;
    document.body.appendChild(root);

    // Drag grabber (>= 48x48 touch target) + tap-to-cycle detent
    const handle = root.querySelector('#inv-handle');
    let dragging = false, startY = 0, lastDelta = 0, moved = false;
    handle.addEventListener('touchstart', e => {
      dragging = true; moved = false; startY = e.touches[0].clientY; lastDelta = 0;
      root.style.transition = 'none';
    }, { passive: true });
    handle.addEventListener('touchmove', e => {
      if (!dragging) return;
      lastDelta = e.touches[0].clientY - startY;
      if (Math.abs(lastDelta) > 6) moved = true;
      if (lastDelta > -140 && lastDelta < 220) {
        root.style.transform = `translateY(${Math.max(-60, lastDelta)}px)`;
      }
    }, { passive: true });
    handle.addEventListener('touchend', () => {
      if (!dragging) return;
      dragging = false; root.style.transition = ''; root.style.transform = '';
      if (!moved) { cycleDetent(); return; }
      if (lastDelta > 85) setDetent(detent === 'expanded' ? 'half' : 'peek');
      else if (lastDelta < -60) setDetent(detent === 'peek' ? 'half' : 'expanded');
    });
    handle.addEventListener('click', () => { if (!moved) cycleDetent(); });

    root.querySelector('#inv-detent-btn').onclick = () => cycleDetent();
    root.querySelector('#inv-close-btn').onclick = () => close();
    root.querySelector('#inv-center-btn').onclick = () => onCenterSignal?.();

    const search = root.querySelector('#inv-search');
    search.addEventListener('input', e => {
      query = e.target.value || '';
      renderList();
    });
    search.addEventListener('focus', () => {
      if (window.innerWidth < 1024 && detent !== 'expanded') setDetent('expanded');
    });

    root.querySelectorAll('[data-invsort]').forEach(btn => {
      btn.onclick = () => {
        sortMode = btn.dataset.invsort;
        root.querySelectorAll('[data-invsort]').forEach(b => b.classList.toggle('active', b.dataset.invsort === sortMode));
        renderList();
      };
    });

    // Keyboard-safe viewport height adjustment on mobile
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        if (!root || root.classList.contains('closed')) return;
        if (window.visualViewport.height < window.innerHeight * 0.72 && document.activeElement === search) {
          setDetent('expanded');
        }
      });
    }
    return root;
  }

  function setDetent(next) {
    if (!DETENTS.includes(next)) return;
    detent = next;
    if (root) {
      root.classList.remove('detent-peek', 'detent-half', 'detent-expanded');
      root.classList.add(`detent-${detent}`);
      const dBtn = root.querySelector('#inv-detent-btn');
      if (dBtn) dBtn.textContent = detent === 'expanded' ? '↓' : (detent === 'peek' ? '↑' : '↕');
    }
    appStore.set({ sheetDetent: detent });
    onSetViewOffset?.(detent, Boolean(root && !root.classList.contains('closed')));
  }

  function cycleDetent() {
    const idx = DETENTS.indexOf(detent);
    setDetent(DETENTS[(idx + 1) % DETENTS.length]);
  }

  function getSortedDomains() {
    const q = query.trim().toLowerCase();
    const filtered = DOMAINS.filter(d =>
      !q || d.name.toLowerCase().includes(q) || d.regionBelt.toLowerCase().includes(q) || d.zone.toLowerCase().includes(q) || String(d.num) === q
    );
    const anchor = anchorProvider?.() || DOMAINS[0];
    if (sortMode === 'az') {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortMode === 'region') {
      return [...filtered].sort((a, b) => {
        const bi = REGION_BELTS.indexOf(a.regionBelt) - REGION_BELTS.indexOf(b.regionBelt);
        return bi !== 0 ? bi : a.name.localeCompare(b.name);
      });
    }
    // Nearest: Haversine from dynamic anchor (in Mystery mode, strictly last guess or camera center!)
    return [...filtered].sort((a, b) => {
      const ar = inRingIds.has(a.id) ? 0 : 1;
      const br = inRingIds.has(b.id) ? 0 : 1;
      if (ar !== br) return ar - br;
      return haversineDistance(anchor, a) - haversineDistance(anchor, b);
    });
  }

  function renderHeader() {
    if (!root) return;
    const guessBadge = (mode === 'mystery' && maxGuesses)
      ? ` · Guesses: ${Math.min(maxGuesses, guessCount)} / ${maxGuesses}`
      : '';
    root.querySelector('#inv-kicker').textContent = (mode === 'relic' ? 'UNIFIED RELIC HUNT' : (mode === 'mystery' ? 'DAILY MYSTERY REALM' : 'SPOT IT ON THE GLOBE')) + guessBadge;
    root.querySelector('#inv-title').textContent = title || 'Investigate Battleworld';
    root.querySelector('#inv-objective').innerHTML = extraHeaderHtml || escapeHTML(objective || '');

    const progEl = root.querySelector('#inv-progress');
    if (progressSteps.length) {
      progEl.classList.remove('hidden');
      progEl.innerHTML = progressSteps.map(st => `<span class="inv-pstep ${st.state}">${escapeHTML(st.label)}</span>`).join('<span class="inv-parrow">→</span>');
    } else {
      progEl.classList.add('hidden');
    }

    const cb = root.querySelector('#inv-center-btn');
    cb.classList.toggle('hidden', !showCenterBtn);

    const bn = root.querySelector('#inv-banner');
    if (resultBannerHtml) { bn.classList.remove('hidden'); bn.innerHTML = resultBannerHtml; }
    else { bn.classList.add('hidden'); bn.innerHTML = ''; }
  }

  function renderList() {
    if (!root) return;
    const listEl = root.querySelector('#inv-list');
    const items = getSortedDomains();
    const anchor = anchorProvider?.() || DOMAINS[0];

    if (!items.length) {
      listEl.innerHTML = `<div class="text-center text-xs text-slate-400 py-5">No realms match "${escapeHTML(query)}".</div>`;
      return;
    }

    let lastBelt = null;
    const rows = items.map(d => {
      const beltHeader = sortMode === 'region' && d.regionBelt !== lastBelt
        ? `<div class="inv-belt-hdr">${escapeHTML(d.regionBelt)}</div>`
        : '';
      lastBelt = d.regionBelt;
      const isSel = selectedId === d.id;
      const isGuessed = guessedIds.has(d.id);
      const isInRing = inRingIds.has(d.id);
      const tag = statusTagByDomain.get(d.id);
      const distTxt = sortMode === 'nearest' ? distanceLabel(d, anchor) : d.regionBelt;
      const nbrs = isSel ? (d.neighbors || []).map(nid => DOMAIN_BY_ID.get(nid)).filter(Boolean) : [];

      return `${beltHeader}
        <div class="inv-row ${isSel ? 'selected' : ''} ${isGuessed ? 'guessed' : ''}" data-invrow="${d.id}" role="option" aria-selected="${isSel}">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="inv-dot" style="background:${d.color}"></span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="text-xs font-semibold text-white truncate">#${d.num} ${escapeHTML(d.name)}</span>
                ${isInRing ? '<span class="inv-ring-badge">In Ring</span>' : ''}
              </div>
              <div class="text-[10px] font-mono-tech text-slate-400 truncate">${escapeHTML(distTxt)}${tag ? ` · <span style="color:${tag.color}">${escapeHTML(tag.icon || '')} ${escapeHTML(tag.label)}</span>` : ''}</div>
            </div>
            ${isSel && !isGuessed && !lockedOut ? `<button type="button" class="inv-commit-btn" data-invcommit="${d.id}">${escapeHTML(ctaLabel)}</button>` : (isGuessed ? '<span class="text-[10px] font-mono-tech text-slate-400 shrink-0">✓</span>' : '<span class="text-[10px] text-slate-500 shrink-0">→</span>')}
          </div>
          ${nbrs.length ? `
            <div class="inv-nbr-row">
              <span class="text-[9px] font-mono-tech text-slate-400 shrink-0">Neighbors:</span>
              ${nbrs.map(nb => {
                const short = nb.name.replace(/^The /, '').replace(/\s*\([^)]*\)/g, '').trim();
                return `<button type="button" class="inv-nbr-chip" data-invnbr="${nb.id}">${escapeHTML(short.length > 16 ? short.slice(0, 15) + '…' : short)}</button>`;
              }).join('')}
            </div>` : ''}
        </div>`;
    }).join('');

    listEl.innerHTML = rows;

    listEl.querySelectorAll('[data-invrow]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('[data-invcommit]') || e.target.closest('[data-invnbr]')) return;
        const dm = DOMAIN_BY_ID.get(el.dataset.invrow);
        if (!dm) return;
        selectedId = dm.id;
        onPreviewDomain?.(dm);
        renderList();
      });
    });

    listEl.querySelectorAll('[data-invcommit]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const dm = DOMAIN_BY_ID.get(btn.dataset.invcommit);
        if (dm) onCommitDomain?.(dm);
      });
    });

    listEl.querySelectorAll('[data-invnbr]').forEach(chip => {
      chip.addEventListener('click', e => {
        e.stopPropagation();
        const nb = DOMAIN_BY_ID.get(chip.dataset.invnbr);
        if (!nb) return;
        selectedId = nb.id;
        onPreviewDomain?.(nb);
        renderList();
        const targetEl = listEl.querySelector(`[data-invrow="${nb.id}"]`);
        targetEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    });
  }

  function open(config = {}) {
    ensureDom();
    mode = config.mode || 'relic';
    title = config.title || 'Investigate';
    objective = config.objective || '';
    progressSteps = config.progressSteps || [];
    sortMode = config.sortMode || 'nearest';
    anchorProvider = config.anchorProvider || (() => DOMAINS[0]);
    inRingIds = new Set(config.inRingIds || []);
    guessedIds = new Set(config.guessedIds || []);
    statusTagByDomain = config.statusTagByDomain instanceof Map ? config.statusTagByDomain : new Map();
    ctaLabel = config.ctaLabel || 'Select';
    showCenterBtn = !!config.showCenterBtn;
    extraHeaderHtml = config.extraHeaderHtml || '';
    resultBannerHtml = config.resultBannerHtml || '';
    maxGuesses = config.maxGuesses ?? null;
    guessCount = Number(config.guessCount ?? guessedIds.size ?? 0);
    lockedOut = !!config.lockedOut;
    selectedId = config.selectedId || null;
    query = '';
    root.querySelector('#inv-search').value = '';
    root.querySelectorAll('[data-invsort]').forEach(b => b.classList.toggle('active', b.dataset.invsort === sortMode));
    root.classList.remove('closed');
    root.classList.add('open');
    appStore.set({ sheetOpen: true, investigationMode: mode });
    setDetent(config.detent || 'half');
    renderHeader();
    renderList();
  }

  function update(patch = {}) {
    if (!root || root.classList.contains('closed')) return;
    if (patch.title !== undefined) title = patch.title;
    if (patch.objective !== undefined) objective = patch.objective;
    if (patch.progressSteps !== undefined) progressSteps = patch.progressSteps;
    if (patch.inRingIds !== undefined) inRingIds = new Set(patch.inRingIds);
    if (patch.guessedIds !== undefined) guessedIds = new Set(patch.guessedIds);
    if (patch.statusTagByDomain instanceof Map) statusTagByDomain = patch.statusTagByDomain;
    if (patch.ctaLabel !== undefined) ctaLabel = patch.ctaLabel;
    if (patch.extraHeaderHtml !== undefined) extraHeaderHtml = patch.extraHeaderHtml;
    if (patch.resultBannerHtml !== undefined) resultBannerHtml = patch.resultBannerHtml;
    if (patch.showCenterBtn !== undefined) showCenterBtn = !!patch.showCenterBtn;
    if (patch.maxGuesses !== undefined) maxGuesses = patch.maxGuesses;
    if (patch.guessCount !== undefined) guessCount = Number(patch.guessCount);
    if (patch.lockedOut !== undefined) lockedOut = !!patch.lockedOut;
    if (patch.selectedId !== undefined) selectedId = patch.selectedId;
    renderHeader();
    renderList();
  }

  function highlightFromGlobe(domainId) {
    if (!root || root.classList.contains('closed')) return false;
    selectedId = domainId;
    renderList();
    const row = root.querySelector(`[data-invrow="${domainId}"]`);
    row?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return true;
  }

  function close() {
    if (!root || root.classList.contains('closed')) return;
    root.classList.remove('open');
    root.classList.add('closed');
    mode = null;
    appStore.set({ sheetOpen: false, investigationMode: null });
    onSetViewOffset?.(detent, false);
    onClose?.();
  }

  function isOpen() {
    return Boolean(root && !root.classList.contains('closed'));
  }

  return { open, update, close, isOpen, setDetent, getMode: () => mode, highlightFromGlobe, getSortMode: () => sortMode };
}
