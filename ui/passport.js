// Battleworld v2.0 — Passport Relic Vault & 12-Card Canon Binder Helpers
import { COLLECTIBLE_CARDS } from '../data/domains.js';
import { RELICS } from '../data/relics.js';
import { escapeHTML } from '../core/state.js';

export function renderRelicVaultMarkup(ownedRelicIds = []) {
  const owned = new Set(ownedRelicIds || []);
  return `<div class="space-y-1.5">
    <div class="flex justify-between text-[9.5px] font-mono-tech"><span class="uppercase text-amber-300 font-bold">Relic Vault</span><span class="text-emerald-300 font-bold">${owned.size}/${RELICS.length}</span></div>
    <div class="grid grid-cols-1 gap-1.5">
      ${RELICS.map(r => {
        const ok = owned.has(r.id);
        return `<button type="button" data-vault-relic="${r.id}" class="text-left rounded-xl p-2.5 border flex items-center gap-2.5 ${ok ? 'bg-amber-500/12 border-amber-400/45' : 'bg-black/35 border-white/10 opacity-75'}">
          <span class="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 border border-white/15" style="background:${ok ? r.color + '30' : 'rgba(255,255,255,0.05)'}">${ok ? (r.glyph || '◈') : '🔒'}</span>
          <div class="min-w-0 flex-1">
            <div class="text-[11px] font-bold ${ok ? 'text-white' : 'text-slate-300'} truncate">${ok ? escapeHTML(r.name) : 'Locked Relic'}</div>
            <div class="text-[9.5px] text-slate-400 truncate">${ok ? escapeHTML(r.lore || r.hint) : 'Unlock: Track & decode via Play → Relic Hunt'}</div>
          </div>
        </button>`;
      }).join('')}
    </div>
  </div>`;
}

export function renderBinderMarkup(collectedIds = []) {
  const owned = new Set(collectedIds || []);
  return `<div class="grid grid-cols-2 gap-1.5">
    ${COLLECTIBLE_CARDS.map(c => {
      const ok = owned.has(c.id);
      return `<button type="button" data-cardfly="${c.domain}" class="text-left rounded-xl p-2.5 border transition ${ok ? '' : 'opacity-70'}" style="border-color:${ok ? c.col : 'rgba(255,255,255,0.12)'};background:${ok ? c.col + '1a' : 'rgba(0,0,0,0.4)'}">
        <div class="flex justify-between text-[8px] font-mono-tech"><span style="color:${ok ? c.col : '#94a3b8'}" class="font-bold">${c.rarity}</span><span class="text-slate-300">PWR ${c.pwr}</span></div>
        <div class="font-display font-bold text-white text-[11px] truncate mt-0.5">${ok ? escapeHTML(c.name) : '🔒 Locked'}</div>
        <div class="text-[8.5px] text-slate-400 leading-tight mt-0.5">${ok ? escapeHTML(c.tag) : escapeHTML(c.unlockHint || 'Visit realm to unlock')}</div>
      </button>`;
    }).join('')}
  </div>`;
}
