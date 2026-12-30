// Battleworld v2.0 — 35-Title Cross-Linked Watch & Read Order Directory
export const GUIDE_ITEMS = [
  {
    "id": "iron-man-1",
    "title": "Iron Man",
    "year": 2008,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 1",
    "prereqs": [],
    "leadsTo": [
      "avengers-1",
      "civil-war"
    ],
    "realms": [
      "technopolis"
    ],
    "summary": "Tony Stark builds the first Arc Reactor armor — the spark that launches the entire MCU and mirrors Battleworld’s Technopolis.",
    "spoiler": "Howard Stark’s legacy and Tony’s armor obsession directly seed the Stark vs. Rogers ideological split.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/iron-man"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Iron_Man_(film)"
      }
    ]
  },
  {
    "id": "avengers-1",
    "title": "The Avengers",
    "year": 2012,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 1",
    "prereqs": [
      "iron-man-1"
    ],
    "leadsTo": [
      "winter-soldier",
      "age-of-ultron",
      "loki-1"
    ],
    "realms": [
      "manhattan",
      "the-shield"
    ],
    "summary": "Earth’s Mightiest Heroes unite to stop Loki’s Chitauri invasion in New York — introducing the Space Stone (Tesseract).",
    "spoiler": "Loki stealing the Tesseract during Endgame’s time heist directly spawns the entire Loki series and TVA plot.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/the-avengers"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/The_Avengers"
      }
    ]
  },
  {
    "id": "winter-soldier",
    "title": "Captain America: The Winter Soldier",
    "year": 2014,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 2",
    "prereqs": [
      "avengers-1"
    ],
    "leadsTo": [
      "civil-war",
      "brave-new-world",
      "thunderbolts"
    ],
    "realms": [
      "hydra-empire",
      "the-shield"
    ],
    "summary": "Steve Rogers uncovers Hydra secretly growing inside S.H.I.E.L.D. — shaping Battleworld’s Hydra Empire & Shield factions.",
    "spoiler": "S.H.I.E.L.D.’s collapse leaves the Avengers without institutional oversight, leading directly into Civil War.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/captain-america-the-winter-soldier"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Captain_America:_The_Winter_Soldier"
      }
    ]
  },
  {
    "id": "gotg-1",
    "title": "Guardians of the Galaxy",
    "year": 2014,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 2",
    "prereqs": [],
    "leadsTo": [
      "infinity-war"
    ],
    "realms": [
      "new-xandar",
      "the-void"
    ],
    "summary": "A cosmic crew protects the Power Stone and Xandar — establishing the wider galaxy ahead of Thanos.",
    "spoiler": "Gamora’s tie to Thanos becomes the emotional hinge of the Soul Stone sacrifice in Infinity War.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/guardians-of-the-galaxy"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Guardians_of_the_Galaxy"
      }
    ]
  },
  {
    "id": "age-of-ultron",
    "title": "Avengers: Age of Ultron",
    "year": 2015,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 2",
    "prereqs": [
      "iron-man-1",
      "avengers-1"
    ],
    "leadsTo": [
      "civil-war",
      "infinity-war"
    ],
    "realms": [
      "perfection",
      "wastelands"
    ],
    "summary": "Tony & Bruce create Ultron, introducing Wanda Maximoff (Scarlet Witch) and Vision.",
    "spoiler": "Sokovia’s destruction directly triggers the Sokovia Accords in Civil War — splitting the Avengers before Thanos arrives.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/avengers-age-of-ultron"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Avengers:_Age_of_Ultron"
      }
    ]
  },
  {
    "id": "civil-war",
    "title": "Captain America: Civil War",
    "year": 2016,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 3",
    "prereqs": [
      "winter-soldier",
      "age-of-ultron"
    ],
    "leadsTo": [
      "infinity-war",
      "brave-new-world",
      "thunderbolts"
    ],
    "realms": [
      "warzone",
      "manhattan"
    ],
    "summary": "Iron Man and Captain America clash over government control of heroes — directly inspiring Battleworld’s Warzone domain.",
    "spoiler": "The Avengers enter Infinity War fractured and scattered, making Thanos’s victory possible.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/captain-america-civil-war"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Captain_America:_Civil_War"
      }
    ]
  },
  {
    "id": "doctor-strange-1",
    "title": "Doctor Strange",
    "year": 2016,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 3",
    "prereqs": [],
    "leadsTo": [
      "infinity-war",
      "no-way-home",
      "ds-mom"
    ],
    "realms": [
      "eye-of-agamotto",
      "kun-lun"
    ],
    "summary": "Stephen Strange learns mystic arts, protects the Time Stone, and discovers alternate dimensions.",
    "spoiler": "Strange glimpses 14,000,605 futures in Infinity War and later meets Clea — setting up Incursions in Multiverse of Madness.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/doctor-strange"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Doctor_Strange_(film)"
      }
    ]
  },
  {
    "id": "thor-ragnarok",
    "title": "Thor: Ragnarok",
    "year": 2017,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 3",
    "prereqs": [
      "age-of-ultron"
    ],
    "leadsTo": [
      "infinity-war"
    ],
    "realms": [
      "greenland",
      "doomgard"
    ],
    "summary": "Asgard falls while Thor and Hulk survive Gladiator Sakaar — leading directly into the opening scene of Infinity War.",
    "spoiler": "Thanos intercepts the Asgardian refugee ship right in Ragnarok’s mid-credits scene.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/thor-ragnarok"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Thor:_Ragnarok"
      }
    ]
  },
  {
    "id": "infinity-war",
    "title": "Avengers: Infinity War",
    "year": 2018,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 3",
    "prereqs": [
      "civil-war",
      "gotg-1",
      "doctor-strange-1",
      "thor-ragnarok"
    ],
    "leadsTo": [
      "endgame"
    ],
    "realms": [
      "new-xandar",
      "helios",
      "manhattan"
    ],
    "summary": "Thanos hunts all six Infinity Stones across Earth and space in an all-out war.",
    "spoiler": "The Snap erases half of all life across the universe, driving the 5-year jump and time heist in Endgame.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/avengers-infinity-war"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Avengers:_Infinity_War"
      }
    ]
  },
  {
    "id": "ant-man-wasp",
    "title": "Ant-Man and the Wasp",
    "year": 2018,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 3",
    "prereqs": [
      "civil-war"
    ],
    "leadsTo": [
      "endgame",
      "quantumania"
    ],
    "realms": [
      "technopolis",
      "chronopolis"
    ],
    "summary": "Explores the Quantum Realm — the exact physics mechanism that unlocks time travel and Kang’s later realm.",
    "spoiler": "Scott Lang is trapped in the Quantum Realm when the Snap hits, discovering how to traverse time in Endgame.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/ant-man-and-the-wasp"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Ant-Man_and_the_Wasp"
      }
    ]
  },
  {
    "id": "endgame",
    "title": "Avengers: Endgame",
    "year": 2019,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 3",
    "prereqs": [
      "infinity-war",
      "ant-man-wasp"
    ],
    "leadsTo": [
      "loki-1",
      "wandavision",
      "no-way-home",
      "ds-mom"
    ],
    "realms": [
      "manhattan",
      "the-city",
      "doomstadt"
    ],
    "summary": "The grand finale of the Infinity Saga — and the exact point where branching timelines crack open the Multiverse.",
    "spoiler": "Tony’s sacrifice saves Earth-616, while the 2012 Time Heist variant Loki escapes with the Tesseract, launching Phase 4.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/avengers-endgame"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Avengers:_Endgame"
      }
    ]
  },
  {
    "id": "wandavision",
    "title": "WandaVision",
    "year": 2021,
    "type": "Series",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 4",
    "prereqs": [
      "endgame"
    ],
    "leadsTo": [
      "ds-mom",
      "the-marvels"
    ],
    "realms": [
      "monarchy-of-m",
      "westchester"
    ],
    "summary": "Wanda Maximoff creates a reality-warping Hex around Westview — introducing Monica Rambeau and the Scarlet Witch mythos.",
    "spoiler": "Wanda acquires the Darkhold, setting up her terrifying multiverse chase in Doctor Strange: Multiverse of Madness.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/tv-shows/wandavision/1"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/WandaVision"
      }
    ]
  },
  {
    "id": "loki-1",
    "title": "Loki — Season 1",
    "year": 2021,
    "type": "Series",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 4",
    "prereqs": [
      "avengers-1",
      "endgame"
    ],
    "leadsTo": [
      "loki-2",
      "quantumania",
      "deadpool-wolverine"
    ],
    "realms": [
      "the-void",
      "chronopolis"
    ],
    "summary": "MANDATORY CORE: Introduces the TVA, Variants, Alioth, The Void, and the Sacred Timeline.",
    "spoiler": "Killing He Who Remains shatters the Sacred Timeline into infinite branches — literally enabling the Multiverse Saga.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/tv-shows/loki/1"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Loki_(TV_series)"
      }
    ]
  },
  {
    "id": "no-way-home",
    "title": "Spider-Man: No Way Home",
    "year": 2021,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 4",
    "prereqs": [
      "doctor-strange-1",
      "endgame"
    ],
    "leadsTo": [
      "ds-mom"
    ],
    "realms": [
      "spider-island",
      "manhattan"
    ],
    "summary": "A broken spell pulls alternate Spider-Men and villains across realities — showing the razor-thin edge of universe collapse.",
    "spoiler": "Strange nearly loses containment of the multiverse rift until Peter erases himself from everyone’s memory.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/spider-man-no-way-home"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Spider-Man:_No_Way_Home"
      }
    ]
  },
  {
    "id": "ds-mom",
    "title": "Doctor Strange in the Multiverse of Madness",
    "year": 2022,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 4",
    "prereqs": [
      "wandavision",
      "no-way-home",
      "loki-1"
    ],
    "leadsTo": [
      "avengers-doomsday",
      "avengers-secret-wars"
    ],
    "realms": [
      "eye-of-agamotto",
      "monarchy-of-m",
      "doomstadt"
    ],
    "summary": "MANDATORY CORE: Explicitly introduces INCURSIONS — when two universes collide and destroy one or both.",
    "spoiler": "Earth-838’s Illuminati (including Reed Richards!) warn Strange about incursions, and Clea recruits him to fix one.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/doctor-strange-in-the-multiverse-of-madness"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Doctor_Strange_in_the_Multiverse_of_Madness"
      }
    ]
  },
  {
    "id": "wakanda-forever",
    "title": "Black Panther: Wakanda Forever",
    "year": 2022,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 4",
    "prereqs": [
      "endgame"
    ],
    "leadsTo": [
      "brave-new-world",
      "avengers-doomsday"
    ],
    "realms": [
      "helios",
      "savage-land"
    ],
    "summary": "Wakanda navigates a new global balance of power and clashes with Talokan (Namor) — positioning key leaders for Doomsday.",
    "spoiler": "Global nations scramble for vibranium, shifting alliances ahead of the Avengers’ return.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/black-panther-wakanda-forever"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Black_Panther:_Wakanda_Forever"
      }
    ]
  },
  {
    "id": "quantumania",
    "title": "Ant-Man and the Wasp: Quantumania",
    "year": 2023,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 5",
    "prereqs": [
      "ant-man-wasp",
      "loki-1"
    ],
    "leadsTo": [
      "loki-2"
    ],
    "realms": [
      "chronopolis"
    ],
    "summary": "Scott and Cassie dive deep into the Quantum Realm, encountering Kang the Conqueror’s empire — inspiration for Chronopolis.",
    "spoiler": "The mid-credits scene reveals the Council of Kangs watching colliding universes.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/ant-man-and-the-wasp-quantumania"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Ant-Man_and_the_Wasp:_Quantumania"
      }
    ]
  },
  {
    "id": "loki-2",
    "title": "Loki — Season 2",
    "year": 2023,
    "type": "Series",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 5",
    "prereqs": [
      "loki-1",
      "quantumania"
    ],
    "leadsTo": [
      "deadpool-wolverine",
      "avengers-doomsday",
      "avengers-secret-wars"
    ],
    "realms": [
      "the-void",
      "doomstadt",
      "chronopolis"
    ],
    "summary": "MANDATORY CORE: Resolves the Temporal Loom crisis and establishes how all branching timelines survive.",
    "spoiler": "Loki becomes the God of Stories, physically holding the Yggdrasil Multiverse Tree together.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/tv-shows/loki/2"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Loki_(season_2)"
      }
    ]
  },
  {
    "id": "the-marvels",
    "title": "The Marvels",
    "year": 2023,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 5",
    "prereqs": [
      "wandavision",
      "endgame"
    ],
    "leadsTo": [
      "avengers-doomsday"
    ],
    "realms": [
      "hala-field",
      "sentinel-territories"
    ],
    "summary": "Quantum Bands tear a physical rift straight through space-time between two universes.",
    "spoiler": "Monica Rambeau seals the rift from the other side — waking up in a legacy X-Men universe with Beast.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/the-marvels"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/The_Marvels"
      }
    ]
  },
  {
    "id": "deadpool-wolverine",
    "title": "Deadpool & Wolverine",
    "year": 2024,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 5",
    "prereqs": [
      "loki-1",
      "loki-2"
    ],
    "leadsTo": [
      "avengers-doomsday",
      "avengers-secret-wars"
    ],
    "realms": [
      "the-void",
      "deadlands",
      "wastelands"
    ],
    "summary": "MANDATORY BRIDGE: Links Fox’s X-Men legacy universe, Anchor Beings, and The Void directly to the MCU.",
    "spoiler": "Cassandra Nova’s Void wasteland directly mirrors Battleworld’s exile borderlands.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/deadpool-and-wolverine"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Deadpool_%26_Wolverine"
      }
    ]
  },
  {
    "id": "brave-new-world",
    "title": "Captain America: Brave New World",
    "year": 2025,
    "type": "Movie",
    "tracks": [
      "saga"
    ],
    "phase": "Phase 5",
    "prereqs": [
      "winter-soldier",
      "civil-war",
      "wakanda-forever"
    ],
    "leadsTo": [
      "thunderbolts",
      "avengers-doomsday"
    ],
    "realms": [
      "warzone",
      "savage-land"
    ],
    "summary": "Sam Wilson steps up globally as Captain America amidst rising adamantium tensions and a new world order.",
    "spoiler": "Rebuilding the Avengers becomes Sam’s urgent mandate right before Doomsday.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/captain-america-brave-new-world"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Captain_America:_Brave_New_World"
      }
    ]
  },
  {
    "id": "thunderbolts",
    "title": "Thunderbolts*",
    "year": 2025,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 5",
    "prereqs": [
      "winter-soldier",
      "brave-new-world"
    ],
    "leadsTo": [
      "fantastic-four",
      "avengers-doomsday"
    ],
    "realms": [
      "warzone",
      "the-city"
    ],
    "summary": "A misfits strike team is forged into a new official squad right as Earth faces a multiverse-scale threat.",
    "spoiler": "Sets up key team dynamics heading directly into the Fantastic Four’s arrival and Doomsday.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/thunderbolts"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Thunderbolts*"
      }
    ]
  },
  {
    "id": "fantastic-four",
    "title": "The Fantastic Four: First Steps",
    "year": 2025,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 6",
    "prereqs": [
      "thunderbolts",
      "ds-mom"
    ],
    "leadsTo": [
      "avengers-doomsday",
      "avengers-secret-wars"
    ],
    "realms": [
      "doomstadt",
      "technopolis",
      "regency"
    ],
    "summary": "MANDATORY CORE: Introduces Reed, Sue, Johnny & Ben in a retro-futuristic alternate universe — setting the stage for Doctor Doom.",
    "spoiler": "Bridges the Fantastic Four directly into Earth-616’s coming collision in Avengers: Doomsday.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/the-fantastic-four-first-steps"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/The_Fantastic_Four:_First_Steps"
      }
    ]
  },
  {
    "id": "avengers-doomsday",
    "title": "Avengers: Doomsday",
    "year": 2026,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 6",
    "prereqs": [
      "endgame",
      "loki-2",
      "ds-mom",
      "the-marvels",
      "deadpool-wolverine",
      "fantastic-four"
    ],
    "leadsTo": [
      "avengers-secret-wars"
    ],
    "realms": [
      "doomstadt",
      "higher-avalon",
      "manhattan"
    ],
    "summary": "THE COLLISION: Doctor Doom enters the Multiverse Saga as surviving universes collide toward Battleworld.",
    "spoiler": "Leads directly into the grand finale — Avengers: Secret Wars.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/avengers-doomsday"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Avengers:_Doomsday"
      }
    ]
  },
  {
    "id": "avengers-secret-wars",
    "title": "Avengers: Secret Wars",
    "year": 2027,
    "type": "Movie",
    "tracks": [
      "fast",
      "saga"
    ],
    "phase": "Phase 6",
    "prereqs": [
      "avengers-doomsday",
      "loki-2",
      "deadpool-wolverine",
      "fantastic-four"
    ],
    "leadsTo": [
      "c-sw-2015"
    ],
    "realms": [
      "doomstadt",
      "the-shield",
      "manhattan",
      "the-void"
    ],
    "summary": "THE FINALE: Surviving fragments of the Multiverse collapse into Battleworld — Earth-15513.",
    "spoiler": "Culminates 20 years of MCU & legacy Marvel cinema.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/movies/avengers-secret-wars"
      },
      {
        "label": "Wiki",
        "url": "https://marvelcinematicuniverse.fandom.com/wiki/Avengers:_Secret_Wars"
      }
    ]
  },
  {
    "id": "c-ff-5",
    "title": "Fantastic Four #5–6",
    "year": 1961,
    "type": "Comic",
    "tracks": [
      "comics"
    ],
    "phase": "Origin",
    "prereqs": [],
    "leadsTo": [
      "c-books-of-doom",
      "c-triumph"
    ],
    "realms": [
      "doomstadt"
    ],
    "summary": "The debut of Doctor Victor von Doom — the brilliant rival of Reed Richards who would one day remake reality.",
    "spoiler": "Introduces Doom’s armor, Latveria, and the time platform.",
    "links": [
      {
        "label": "Marvel Unlimited",
        "url": "https://www.marvel.com/comics/issue/12904/fantastic_four_1961_5"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Fantastic_Four_Vol_1_5"
      }
    ]
  },
  {
    "id": "c-sw-1984",
    "title": "Marvel Super Heroes Secret Wars #1–12",
    "year": 1984,
    "type": "Comic",
    "tracks": [
      "comics",
      "fast"
    ],
    "phase": "Classic",
    "prereqs": [
      "c-ff-5"
    ],
    "leadsTo": [
      "c-hickman-av",
      "c-sw-2015"
    ],
    "realms": [
      "beyonder-1984",
      "manhattan"
    ],
    "summary": "The original Battleworld: The Beyonder snatches heroes and villains to fight on a stitched alien planet.",
    "spoiler": "Doom steals the Beyonder’s power — foreshadowing his godhood in 2015.",
    "links": [
      {
        "label": "Marvel Unlimited",
        "url": "https://www.marvel.com/comics/series/2063/secret_wars_1984_-_1985"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Battleworld_(Beyonder)"
      }
    ]
  },
  {
    "id": "c-triumph",
    "title": "Doctor Strange & Doctor Doom: Triumph and Torment",
    "year": 1989,
    "type": "Comic",
    "tracks": [
      "comics"
    ],
    "phase": "Origin",
    "prereqs": [
      "c-ff-5"
    ],
    "leadsTo": [
      "c-books-of-doom",
      "c-sw-2015"
    ],
    "realms": [
      "doomstadt",
      "eye-of-agamotto"
    ],
    "summary": "The defining bond between Doctor Doom and Doctor Strange — explaining why Sheriff Strange sits beside God Emperor Doom.",
    "spoiler": "Doom’s ruthless intelligence and mystic mastery rival the Sorcerer Supreme himself.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/comics"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Doctor_Strange_%26_Doctor_Doom:_Triumph_and_Torment_Vol_1_1"
      }
    ]
  },
  {
    "id": "c-books-of-doom",
    "title": "Books of Doom #1–6",
    "year": 2005,
    "type": "Comic",
    "tracks": [
      "comics"
    ],
    "phase": "Origin",
    "prereqs": [
      "c-ff-5"
    ],
    "leadsTo": [
      "c-hickman-ff",
      "c-sw-2015"
    ],
    "realms": [
      "doomstadt"
    ],
    "summary": "The definitive modern origin of Victor von Doom’s childhood, scar, and conquest of Latveria.",
    "spoiler": "Essential character study explaining Doom’s absolute conviction that only he can save existence.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/comics/series/1006/books_of_doom_2005_-_2006"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Books_of_Doom_Vol_1_1"
      }
    ]
  },
  {
    "id": "c-hickman-ff",
    "title": "Hickman’s Fantastic Four & FF",
    "year": 2009,
    "type": "Comic",
    "tracks": [
      "comics"
    ],
    "phase": "Hickman Era",
    "prereqs": [
      "c-books-of-doom"
    ],
    "leadsTo": [
      "c-hickman-av"
    ],
    "realms": [
      "doomstadt",
      "regency"
    ],
    "summary": "Jonathan Hickman lays the philosophical foundation of Reed Richards, the Council of Reeds, and Future Foundation.",
    "spoiler": "Introduces Franklin & Valeria Richards’ cosmic stakes and Doom’s hidden empathy.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/comics/creators/11743/jonathan_hickman"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Fantastic_Four_Vol_1_570"
      }
    ]
  },
  {
    "id": "c-hickman-av",
    "title": "Avengers & New Avengers (Incursions)",
    "year": 2012,
    "type": "Comic",
    "tracks": [
      "comics",
      "fast"
    ],
    "phase": "Hickman Era",
    "prereqs": [
      "c-hickman-ff"
    ],
    "leadsTo": [
      "c-time-runs-out"
    ],
    "realms": [
      "eye-of-agamotto",
      "doomstadt",
      "the-shield"
    ],
    "summary": "MANDATORY COMIC: Two Earths collide in the sky — the Illuminati have 8 hours to destroy one Earth or both die.",
    "spoiler": "Doctor Strange, Reed, Tony, Black Panther & Namor face impossible moral compromises.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/comics/series/16452/avengers_2012_-_2015"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Incursion"
      }
    ]
  },
  {
    "id": "c-time-runs-out",
    "title": "Avengers: Time Runs Out",
    "year": 2014,
    "type": "Comic",
    "tracks": [
      "comics"
    ],
    "phase": "Hickman Era",
    "prereqs": [
      "c-hickman-av"
    ],
    "leadsTo": [
      "c-sw-2015"
    ],
    "realms": [
      "the-void",
      "doomstadt"
    ],
    "summary": "The final countdown before Earth-616 and Earth-1610 collide while Doctor Doom confronts the Beyonders directly.",
    "spoiler": "Doom uses Molecule Man as a cosmic bomb to steal the Beyonders’ omnipotence.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/comics/events/323/secret_wars"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Time_Runs_Out"
      }
    ]
  },
  {
    "id": "c-sw-2015",
    "title": "Secret Wars #1–9 (2015)",
    "year": 2015,
    "type": "Comic",
    "tracks": [
      "comics",
      "fast"
    ],
    "phase": "Battleworld",
    "prereqs": [
      "c-time-runs-out",
      "c-sw-1984"
    ],
    "leadsTo": [
      "c-tie-thors",
      "c-tie-siege"
    ],
    "realms": [
      "doomstadt",
      "doomgard",
      "the-shield",
      "manhattan"
    ],
    "summary": "THE BLUEPRINT: 41 surviving realities stitched into Battleworld under God Emperor Doom and Sheriff Strange.",
    "spoiler": "Reed Richards confronts Doom inside Molecule Man’s chamber to rebuild the Prime Multiverse.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/comics/series/19648/secret_wars_2015"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Battleworld_(Latverion)"
      }
    ]
  },
  {
    "id": "c-tie-thors",
    "title": "Thors #1–4 (Secret Wars Tie-In)",
    "year": 2015,
    "type": "Comic",
    "tracks": [
      "comics"
    ],
    "phase": "Tie-Ins",
    "prereqs": [
      "c-sw-2015"
    ],
    "leadsTo": [],
    "realms": [
      "doomgard",
      "manhattan"
    ],
    "summary": "A noir murder mystery starring Battleworld’s multiverse police force — the Thor Corps out of Doomgard.",
    "spoiler": "Every dead Jane Foster victim points toward an unravelling truth about God Emperor Doom.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/comics/series/19874/thors_2015"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Thor_Corps_(Battleworld)"
      }
    ]
  },
  {
    "id": "c-tie-siege",
    "title": "Siege #1–4 (The Shield)",
    "year": 2015,
    "type": "Comic",
    "tracks": [
      "comics"
    ],
    "phase": "Tie-Ins",
    "prereqs": [
      "c-sw-2015"
    ],
    "leadsTo": [],
    "realms": [
      "the-shield",
      "deadlands",
      "perfection"
    ],
    "summary": "Abigail Brand’s garrison defends the 32°S Shield Wall against Annihilation waves, Zombies, and Ultron hordes.",
    "spoiler": "Explores why the Deadlands, Perfection & New Xandar were exiled beyond the Shield.",
    "links": [
      {
        "label": "Marvel.com",
        "url": "https://www.marvel.com/comics/series/19655/siege_2015"
      },
      {
        "label": "Wiki",
        "url": "https://marvel.fandom.com/wiki/Siege_Vol_2_1"
      }
    ]
  }
];
export const GUIDE_BY_ID = new Map(GUIDE_ITEMS.map(x => [x.id, x]));

export function collectPrereqChain(itemId, seen = new Set(), out = []) {
  const it = GUIDE_BY_ID.get(itemId);
  if (!it || seen.has(itemId)) return out;
  seen.add(itemId);
  (it.prereqs || []).forEach(pid => collectPrereqChain(pid, seen, out));
  out.push(it);
  return out;
}
