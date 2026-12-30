// Battleworld v2.0 — 8 Chronological Story Chronicle Chapters
export const CHRONICLE_CHAPTERS = [
  {
    "id": "ch1-1984",
    "num": 1,
    "source": "COMICS · 1984 · Secret Wars #1–#12",
    "title": "The First Battleworld",
    "focus": "beyonder-1984",
    "clash": false,
    "text": "The Beyonder tears heroes and villains from Earth into a stitched alien arena. Steve Rogers leads the first defense while Doom quietly steals cosmic power.",
    "actors": [
      "SteveRogers#1",
      "GodEmperorDoom#1"
    ],
    "routes": [
      [
        "beyonder-1984",
        "doomstadt",
        "#2dd4bf"
      ]
    ],
    "choices": [
      {
        "label": "Rally behind Steve’s command",
        "eff": "rebel",
        "delta": 15,
        "msg": "You stand with the heroes of 1984 (+45 XP)."
      },
      {
        "label": "Study Doom’s cosmic siphon",
        "eff": "loyal",
        "delta": 15,
        "msg": "Knowledge is the sharpest weapon (+45 XP)."
      }
    ]
  },
  {
    "id": "ch2-incursion",
    "num": 2,
    "source": "COMICS · 2015 · Secret Wars #1",
    "title": "The Final Incursion",
    "focus": "manhattan",
    "clash": true,
    "text": "Earth-616 and Earth-1610 collide in the final incursion. Only a handful escape aboard the Life Raft while Doom, Strange & Molecule Man salvage the remnants into Battleworld.",
    "actors": [
      "ReedRichards#1",
      "DoctorStrange#1",
      "GodEmperorDoom#1"
    ],
    "routes": [
      [
        "manhattan",
        "doomstadt",
        "#f97316"
      ],
      [
        "doomstadt",
        "doomgard",
        "#fde047"
      ]
    ],
    "choices": [
      {
        "label": "Board Reed’s Life Raft",
        "eff": "rebel",
        "delta": 20,
        "msg": "You keep the memory of Earth-616 alive (+45 XP)."
      },
      {
        "label": "Swear survival to Doom’s miracle",
        "eff": "loyal",
        "delta": 20,
        "msg": "Doom saved what remained of reality (+45 XP)."
      }
    ]
  },
  {
    "id": "ch3-decree",
    "num": 3,
    "source": "COMICS · 2015 · Secret Wars #2",
    "title": "God Emperor Doom’s Decree",
    "focus": "doomstadt",
    "clash": false,
    "text": "At Castle Doom, God Emperor Doom issues the sacred law: no realm remembers the world before. At Doomgard, the Thor Corps swear eternal obedience.",
    "actors": [
      "GodEmperorDoom#1",
      "Thor#1",
      "DoctorStrange#1"
    ],
    "routes": [
      [
        "doomstadt",
        "doomgard",
        "#fde047"
      ],
      [
        "doomstadt",
        "higher-avalon",
        "#34d399"
      ]
    ],
    "choices": [
      {
        "label": "Salute Doom’s decree openly",
        "eff": "loyal",
        "delta": 18,
        "msg": "Peace holds beneath the marble spires (+45 XP)."
      },
      {
        "label": "Whisper the truth to Sheriff Strange",
        "eff": "rebel",
        "delta": 18,
        "msg": "Strange hides a dangerous secret (+45 XP)."
      }
    ]
  },
  {
    "id": "ch4-raft",
    "num": 4,
    "source": "COMICS · 2015 · Secret Wars #3–#4",
    "title": "The Survivors Scatter",
    "focus": "manhattan",
    "clash": false,
    "text": "Sheriff Strange unlocks the Raft after eight years. Survivors fan out across Manhattan, Bar Sinister, and the northern baronies — lighting sparks of rebellion.",
    "actors": [
      "MilesMorales#1",
      "ReedRichards#1",
      "Thanos#1"
    ],
    "routes": [
      [
        "manhattan",
        "bar-sinister",
        "#c084fc"
      ],
      [
        "manhattan",
        "arachnia",
        "#38bdf8"
      ],
      [
        "manhattan",
        "technopolis",
        "#22d3ee"
      ]
    ],
    "choices": [
      {
        "label": "Smuggle survivors into Manhattan",
        "eff": "rebel",
        "delta": 20,
        "msg": "The underground grows stronger (+45 XP)."
      },
      {
        "label": "Alert the Baron patrols",
        "eff": "loyal",
        "delta": 20,
        "msg": "Order holds — for one more night (+45 XP)."
      }
    ]
  },
  {
    "id": "ch5-baronies",
    "num": 5,
    "source": "COMICS · 2015 · Thors #1–#4",
    "title": "Mutiny Across the Baronies",
    "focus": "bar-sinister",
    "clash": true,
    "text": "Rival Barons clash from Bar Sinister to Higher Avalon and Technopolis as whispers of Earth-616 shatter Doom’s fragile truce.",
    "actors": [
      "SteveRogers#1",
      "TonyStark#1",
      "BaronMordo#1"
    ],
    "routes": [
      [
        "bar-sinister",
        "higher-avalon",
        "#f43f5e"
      ],
      [
        "technopolis",
        "hydra-empire",
        "#fb923c"
      ]
    ],
    "choices": [
      {
        "label": "Back the rebel vanguard",
        "eff": "rebel",
        "delta": 18,
        "msg": "Banners rise against the throne (+45 XP)."
      },
      {
        "label": "Fortify your faction borders",
        "eff": "loyal",
        "delta": 18,
        "msg": "Your sector holds the line (+45 XP)."
      }
    ]
  },
  {
    "id": "ch6-shield",
    "num": 6,
    "source": "COMICS · 2015 · Siege #1–#4",
    "title": "The Shield Falls (-32°S)",
    "focus": "the-shield",
    "clash": true,
    "text": "At latitude 32° South, Thanos breaches the colossal wall! Zombies from the Deadlands, Ultron drones, and the Annihilation Wave surge northward against the Thor Corps.",
    "actors": [
      "Thanos#1",
      "Thor#1",
      "Ultron#1"
    ],
    "routes": [
      [
        "deadlands",
        "the-shield",
        "#a855f7"
      ],
      [
        "perfection",
        "the-shield",
        "#ef4444"
      ],
      [
        "doomgard",
        "the-shield",
        "#fde047"
      ]
    ],
    "choices": [
      {
        "label": "Hold the wall with Thor Corps",
        "eff": "loyal",
        "delta": 22,
        "msg": "Lightning holds the breach (+45 XP)."
      },
      {
        "label": "Slip through the smoke to flank",
        "eff": "rebel",
        "delta": 22,
        "msg": "Bold strike behind enemy lines (+45 XP)."
      }
    ]
  },
  {
    "id": "ch7-finale",
    "num": 7,
    "source": "COMICS · 2015 · Secret Wars #9",
    "title": "Final Battle at Castle Doom",
    "focus": "doomstadt",
    "clash": true,
    "text": "Every army converges on Doomstadt. Reed confronts Doom beneath Castle Doom as Molecule Man grants the power to remake the multiverse.",
    "actors": [
      "ReedRichards#1",
      "GodEmperorDoom#1",
      "BlackPanther#1"
    ],
    "routes": [
      [
        "manhattan",
        "doomstadt",
        "#38bdf8"
      ],
      [
        "deadlands",
        "doomstadt",
        "#f43f5e"
      ],
      [
        "helios",
        "doomstadt",
        "#facc15"
      ]
    ],
    "choices": [
      {
        "label": "Trust Reed to rebuild the cosmos",
        "eff": "rebel",
        "delta": 25,
        "msg": "A new multiverse ignites (+45 XP)."
      },
      {
        "label": "Honor Doom’s iron sacrifice",
        "eff": "loyal",
        "delta": 25,
        "msg": "Only a god dared save existence (+45 XP)."
      }
    ]
  },
  {
    "id": "ch8-mcu",
    "num": 8,
    "source": "SERIES & MCU · Loki S2 → 2026–27",
    "title": "The Void & Road to Secret Wars",
    "focus": "the-void",
    "clash": false,
    "text": "From Loki’s throne at the End of Time and the ruins of The Void, timelines converge toward Avengers: Doomsday (2026) and Secret Wars (Dec 17, 2027).",
    "actors": [
      "Loki#1",
      "GodEmperorDoom#1",
      "Alioth#1"
    ],
    "routes": [
      [
        "the-void",
        "doomstadt",
        "#c084fc"
      ],
      [
        "the-void",
        "manhattan",
        "#38bdf8"
      ]
    ],
    "choices": [
      {
        "label": "Guard the timeline branches",
        "eff": "loyal",
        "delta": 15,
        "msg": "The Loom shines emerald (+45 XP)."
      },
      {
        "label": "Brace for the next incursion",
        "eff": "rebel",
        "delta": 15,
        "msg": "Countdown locked to Dec 17, 2027 (+45 XP)."
      }
    ]
  }
];
