// Battleworld v2.0 — Unified Relic Hunt, Signal Bands & 3-Card Decode Data
import { DOMAINS, DOMAIN_BY_ID, haversineDistance } from './domains.js';

export const RELICS = [
  {
    "id": "relic-yggdrasil",
    "name": "Yggdrasil Root",
    "domain": "doomstadt",
    "lat": 61,
    "lon": 21,
    "alt": 0.06,
    "color": "#fde047",
    "sub": false,
    "hint": "Glowing golden canopy on the northeast ridge of Doomstadt",
    "glyph": "🌳",
    "affinity": "mystic",
    "origin": "Asgardian World Tree",
    "powerSource": "Cosmic Life-Sap",
    "lore": "A living root severed from Yggdrasil that anchors God Emperor Doom’s throne ridge above Doomstadt.",
    "clues": [
      "A glowing golden branch rises from the northern alpine capital.",
      "It shares its ridge with Castle Doom — not underground.",
      "Originates from the Norse World Tree powering Doomgard’s storms."
    ],
    "decodeChoices": {
      "origin": [
        "Asgardian World Tree",
        "Stark Arc Lab",
        "Mojave Airbase"
      ],
      "realm": [
        "Doomstadt",
        "Killville",
        "Greenland"
      ],
      "power": [
        "Cosmic Life-Sap",
        "Gamma Blood",
        "Sentient Code"
      ]
    }
  },
  {
    "id": "relic-molecule",
    "name": "Molecule Man Chamber",
    "domain": "doomstadt",
    "lat": 51,
    "lon": 7,
    "alt": -0.12,
    "color": "#38bdf8",
    "sub": true,
    "hint": "Deep inside Subterranean Cutaway beneath Doomstadt",
    "glyph": "⚛",
    "affinity": "cosmic",
    "origin": "Owen Reece (Beyond)",
    "powerSource": "Multiverse Conduit",
    "lore": "Hidden beneath Castle Doom lies the secret engine holding Battleworld’s reality together.",
    "clues": [
      "Buried beneath the capital inside the subterranean cutaway.",
      "Linked directly to the Beyonders’ stolen reality power.",
      "Switch on Subterranean view near Doomstadt to lock the signal."
    ],
    "decodeChoices": {
      "origin": [
        "Owen Reece (Beyond)",
        "Morgan le Fay",
        "Master Mold"
      ],
      "realm": [
        "Doomstadt",
        "Arachnia",
        "Marville"
      ],
      "power": [
        "Multiverse Conduit",
        "Mjolnir Lightning",
        "Vibranium Mesh"
      ]
    }
  },
  {
    "id": "relic-alioth",
    "name": "Alioth Temporal Shard",
    "domain": "the-void",
    "lat": 64,
    "lon": -151,
    "alt": 0.065,
    "color": "#c084fc",
    "sub": false,
    "hint": "Violet rift swirling just outside The Void",
    "glyph": "🌀",
    "affinity": "mystic",
    "origin": "End-of-Time Storm",
    "powerSource": "Temporal Void Energy",
    "lore": "A crystallized shard torn from a pruned timeline before Alioth could devour it whole.",
    "clues": [
      "Swirls with violet energy in the far northern pruned wasteland.",
      "Guarded by the living tempest from Loki Season 1.",
      "Found just outside #43 The Void near the polar cap."
    ],
    "decodeChoices": {
      "origin": [
        "End-of-Time Storm",
        "Alchemax 2099",
        "Hydra Vault"
      ],
      "realm": [
        "The Void (Loki)",
        "Utopolis",
        "Arcadia"
      ],
      "power": [
        "Temporal Void Energy",
        "Symbiote Bile",
        "Repulsor Plasma"
      ]
    }
  },
  {
    "id": "relic-beyonder",
    "name": "1984 Backyard Beacon",
    "domain": "beyonder-1984",
    "lat": -10,
    "lon": -135,
    "alt": 0.055,
    "color": "#2dd4bf",
    "sub": false,
    "hint": "Nostalgic green signal northeast of Beyonder's Suburb",
    "glyph": "🏡",
    "affinity": "cosmic",
    "origin": "1984 Secret Wars",
    "powerSource": "Beyonder Pocket Spark",
    "lore": "A nostalgic radio beacon from the Denver neighborhood ripped into the very first Battleworld.",
    "clues": [
      "Broadcasts a retro teal ping from a quiet suburban island.",
      "Tied to Jim Shooter’s original 1984 comic event.",
      "Look northeast of #42 1984 Beyonder’s Suburb."
    ],
    "decodeChoices": {
      "origin": [
        "1984 Secret Wars",
        "Age of Ultron",
        "Civil War Warzone"
      ],
      "realm": [
        "1984 Beyonder's Suburb",
        "Perfection",
        "The Deadlands"
      ],
      "power": [
        "Beyonder Pocket Spark",
        "Sentinel Optics",
        "Hellfire Ash"
      ]
    }
  },
  {
    "id": "relic-sector4",
    "name": "Shield Sector 4 Horn",
    "domain": "the-shield",
    "lat": -32,
    "lon": -8,
    "alt": 0.055,
    "color": "#f97316",
    "sub": false,
    "hint": "Amber watchtower along -32° South",
    "glyph": "📯",
    "affinity": "tech",
    "origin": "Shield Wall Garrison",
    "powerSource": "Sonic Barrier Charge",
    "lore": "An ancient warning horn mounted on the 16,000-mile wall to alert defenders of southern breaches.",
    "clues": [
      "Transmits an amber pulse right along latitude 32° South.",
      "Protects northern domains from Zombies and Ultron drones.",
      "Mounted along Sector 4 of #41 The Shield."
    ],
    "decodeChoices": {
      "origin": [
        "Shield Wall Garrison",
        "A-Force Council",
        "Duckworld Noir"
      ],
      "realm": [
        "The Shield",
        "Mutopia",
        "New Quack City"
      ],
      "power": [
        "Sonic Barrier Charge",
        "Pym Particles",
        "Eldritch Mist"
      ]
    }
  }
];
export const RELIC_BY_ID = new Map(RELICS.map(r => [r.id, r]));
export const SUBTERRANEAN_MARKERS = [
  {
    "id": "sub-norseheim",
    "name": "#19B Norseheim",
    "parent": "doomstadt",
    "lat": 51,
    "lon": 7
  },
  {
    "id": "sub-monster",
    "name": "#20D Monster Metropolis",
    "parent": "manhattan",
    "lat": 30,
    "lon": -97
  },
  {
    "id": "sub-shield",
    "name": "Subterranea",
    "parent": "the-shield",
    "lat": -39,
    "lon": 12
  }
];

export const SIGNAL_BANDS = {
  locked: { id: 'locked', label: 'Signal Locked!', icon: '◉', color: '#10b981', ringStyle: 'solid', radiusKm: 0, tip: 'Found! Tap to advance or decode the relic.' },
  hot:    { id: 'hot',    label: 'Hot',            icon: '●', color: '#f97316', ringStyle: 'pulse', radiusKm: 2600, tip: 'Very close — scan a bordering realm.' },
  warm:   { id: 'warm',   label: 'Warm',           icon: '◎', color: '#facc15', ringStyle: 'dashed', radiusKm: 6200, tip: 'Getting closer — check neighbor chips.' },
  cold:   { id: 'cold',   label: 'Cold',           icon: '○', color: '#38bdf8', ringStyle: 'wide',   radiusKm: 12000, tip: 'Far — spin toward the pulsing ring.' }
};

export function classifySignalBand(km) {
  if (km <= 10) return SIGNAL_BANDS.locked;
  if (km <= 2800) return SIGNAL_BANDS.hot;
  if (km <= 6500) return SIGNAL_BANDS.warm;
  return SIGNAL_BANDS.cold;
}

export function getDailyRelicHunt(dayKey) {
  const seed = String(dayKey || '2026-12-30').split('-').reduce((a, b) => (a * 37 + parseInt(b, 10)) >>> 0, 29);
  const relic = RELICS[seed % RELICS.length];
  const targetDom = DOMAIN_BY_ID.get(relic.domain) || DOMAINS[0];
  const stop1 = DOMAIN_BY_ID.get(targetDom.neighbors?.[0]) || DOMAINS[(seed + 5) % DOMAINS.length];
  const stop2Candidates = DOMAINS.filter(d => d.id !== targetDom.id && d.id !== stop1.id && (d.neighbors?.includes(targetDom.id) || d.regionBelt === targetDom.regionBelt));
  const stop2 = stop2Candidates[seed % Math.max(1, stop2Candidates.length)] || DOMAINS[(seed + 11) % DOMAINS.length];
  return {
    dayKey,
    relic,
    stops: [stop1, stop2, targetDom],
    rewardIso8: 150,
    rewardXp: 150
  };
}

export function measureSignalToStop(guessDomain, targetDomain) {
  const km = haversineDistance(guessDomain, targetDomain);
  return { km, band: classifySignalBand(guessDomain.id === targetDomain.id ? 0 : km) };
}

export function shuffleDecodeChoices(choices = [], seedStr = 'bw') {
  const arr = [...choices];
  let h = 2166136261;
  const s = String(seedStr || 'bw');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}
