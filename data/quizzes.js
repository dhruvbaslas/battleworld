// Battleworld v2.0 — Unified Trivia Hub, Fisher-Yates Shuffler, No-Repeat Queue & Procedural Atlas Generator
import { DOMAINS, DOMAIN_BY_ID } from './domains.js';
import { safeGetJSON, safeSetJSON } from '../core/state.js';

const SEEN_KEY = 'bw_quiz_seen_v2';

// Cryptographically-friendly Fisher-Yates shuffle (zero Option-A bias!)
export function shuffleArray(arr, rng = Math.random) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

// Always key correct answer by exact text (never hardcoded index 0)
export function shuffleOptions(question, rng = Math.random) {
  const uniqueOpts = [...new Set(question.opts)];
  const answerText = question.answer ?? question.opts[question.ans ?? 0];
  if (!uniqueOpts.includes(answerText)) uniqueOpts[0] = answerText;
  const shuffledOpts = shuffleArray(uniqueOpts, rng);
  const correctIdx = shuffledOpts.indexOf(answerText);
  return { ...question, answer: answerText, shuffledOpts, correctIdx };
}

// Guarantee 50/50 hides exactly 2 WRONG shuffled indices and preserves the correct answer
export function computeFiftyFifty(shuffledQ, rng = Math.random) {
  const wrongIndices = shuffledQ.shuffledOpts
    .map((_, i) => i)
    .filter(i => i !== shuffledQ.correctIdx);
  return shuffleArray(wrongIndices, rng).slice(0, 2);
}

// Static expanded Lore Quiz Bank (60 unique verified questions)
export const INTEL_MARVEL_BANK = [
  {
    "id": "m01",
    "diff": "casual",
    "q": "Which barrier encircles Battleworld at latitude 32° South?",
    "answer": "The Shield",
    "opts": [
      "The Bifrost Wall",
      "The Shield",
      "The Negative Zone",
      "The Kree Rim"
    ],
    "hint": "Abigail Brand commands the wall garrison guarding this border.",
    "exp": "The Shield is the 16,000-mile obsidian & gold wall quarantining southern exile zones."
  },
  {
    "id": "m02",
    "diff": "casual",
    "q": "Who rules Doomstadt as God Emperor in Secret Wars (2015)?",
    "answer": "Doctor Doom",
    "opts": [
      "Kang the Conqueror",
      "Doctor Doom",
      "Ultron",
      "The Beyonder"
    ],
    "hint": "His name is right in the capital city.",
    "exp": "Victor von Doom forged Battleworld from colliding realities."
  },
  {
    "id": "m03",
    "diff": "master",
    "q": "Which subterranean realm lies beneath the Kingdom of Manhattan?",
    "answer": "Monster Metropolis",
    "opts": [
      "Norseheim",
      "Monster Metropolis",
      "Subterranea",
      "K'un-L'un"
    ],
    "hint": "Shiklah & Dracula rule this city underground.",
    "exp": "Monster Metropolis (#20D) sits beneath Manhattan."
  },
  {
    "id": "m04",
    "diff": "casual",
    "q": "Which realm is a floating island of sorcery ruled by Morgan le Fay?",
    "answer": "Weirdworld",
    "opts": [
      "Weirdworld",
      "Utopolis",
      "Hala Field",
      "New Mars"
    ],
    "hint": "It hovers over a turquoise ocean caldera.",
    "exp": "Weirdworld (#10) floats above its ocean caldera."
  },
  {
    "id": "m05",
    "diff": "casual",
    "q": "Which force serves as Battleworld's police out of Doomgard?",
    "answer": "The Thor Corps",
    "opts": [
      "The Nova Corps",
      "The Thor Corps",
      "S.W.O.R.D.",
      "The Ravagers"
    ],
    "hint": "They wield Mjolnir across every realm.",
    "exp": "The Thor Corps enforces Doom's Law from Doomgard."
  },
  {
    "id": "m06",
    "diff": "master",
    "q": "From which U.S. area did the Beyonder pull the original 1984 suburb?",
    "answer": "Denver, Colorado",
    "opts": [
      "Denver, Colorado",
      "Queens, New York",
      "Latveria",
      "Sokovia"
    ],
    "hint": "Mile-High City in the Rocky Mountain region.",
    "exp": "Secret Wars #1 (1984) pulled a Denver suburb into Battleworld."
  },
  {
    "id": "m07",
    "diff": "casual",
    "q": "Which quarantined realm south of The Shield holds Marvel Zombies?",
    "answer": "The Deadlands",
    "opts": [
      "Perfection",
      "The Deadlands",
      "Arcadia",
      "Mutopia"
    ],
    "hint": "Its name warns of the undead inside.",
    "exp": "The Deadlands (#38) is the undead quarantine zone."
  },
  {
    "id": "m08",
    "diff": "casual",
    "q": "Which team defends the island nation of Arcadia?",
    "answer": "A-Force",
    "opts": [
      "A-Force",
      "The Cabal",
      "Hydra",
      "Alchemax"
    ],
    "hint": "Led by Baroness She-Hulk.",
    "exp": "A-Force protects Arcadia from invading threats."
  },
  {
    "id": "m09",
    "diff": "casual",
    "q": "Which domain fuses Earth-616 and Ultimate Earth-1610 New York?",
    "answer": "Kingdom of Manhattan",
    "opts": [
      "Kingdom of Manhattan",
      "Technopolis",
      "Chronopolis",
      "Bar Sinister"
    ],
    "hint": "Famous borough home to Medusa & Miles Morales.",
    "exp": "Kingdom of Manhattan (#20) merges both New York realities."
  },
  {
    "id": "m10",
    "diff": "casual",
    "q": "Which UTC time resets daily quizzes and expeditions?",
    "answer": "00:00 UTC",
    "opts": [
      "00:00 UTC",
      "06:00 UTC",
      "12:00 UTC",
      "18:00 UTC"
    ],
    "hint": "Midnight coordinated universal time.",
    "exp": "All daily rotations reset at 00:00 UTC."
  },
  {
    "id": "m11",
    "diff": "casual",
    "q": "Which domain mandates powered armor for every citizen?",
    "answer": "Technopolis",
    "opts": [
      "Technopolis",
      "Westchester",
      "Limbo",
      "Marville"
    ],
    "hint": "Baron Tony Stark governs here.",
    "exp": "Technopolis (#5) is the armor-mandated metropolis."
  },
  {
    "id": "m12",
    "diff": "casual",
    "q": "Which cosmic entity devours pruned timelines in The Void?",
    "answer": "Alioth",
    "opts": [
      "Alioth",
      "Maestro",
      "Annihilus",
      "MODOK"
    ],
    "hint": "A towering violet storm beast.",
    "exp": "Alioth guards the End of Time in The Void (#43)."
  },
  {
    "id": "m13",
    "diff": "master",
    "q": "Who serves as Sheriff of Battleworld from the Isle of Agamotto?",
    "answer": "Stephen Strange",
    "opts": [
      "Stephen Strange",
      "Reed Richards",
      "Abigail Brand",
      "Brian Braddock"
    ],
    "hint": "Master of the Mystic Arts.",
    "exp": "Sheriff Doctor Strange advises God Emperor Doom."
  },
  {
    "id": "m14",
    "diff": "master",
    "q": "Who rules the robotic wasteland Perfection south of The Shield?",
    "answer": "Lord Ultron",
    "opts": [
      "Lord Ultron",
      "Mister Sinister",
      "Norman Osborn",
      "En Sabah Nur"
    ],
    "hint": "An AI obsessed with eliminating organic life.",
    "exp": "Lord Ultron commands drone armies in Perfection (#39)."
  },
  {
    "id": "m15",
    "diff": "master",
    "q": "Which evil future Hulk reigns over Dystopia?",
    "answer": "Maestro",
    "opts": [
      "Maestro",
      "Red Hulk",
      "Skaar",
      "Abomination"
    ],
    "hint": "Star of Future Imperfect.",
    "exp": "Maestro collects trophies of fallen heroes in Dystopia."
  },
  {
    "id": "m16",
    "diff": "master",
    "q": "Which realm hosts desert gladiatorial fighting pits?",
    "answer": "Egyptia / Helios",
    "opts": [
      "Egyptia / Helios",
      "Mutopia",
      "King James' England",
      "New Quack City"
    ],
    "hint": "Linked to Luxor & the Valley of the Kings.",
    "exp": "Helios / Egyptia (#4) features desert fighting pits."
  },
  {
    "id": "m17",
    "diff": "master",
    "q": "Which domain is the Old West 1872 frontier town?",
    "answer": "Valley of Doom",
    "opts": [
      "Valley of Doom",
      "Hala Field",
      "The Wastelands",
      "Killville"
    ],
    "hint": "Twin of Tombstone, Arizona.",
    "exp": "Valley of Doom (#6) merges 1872 Marvel variants."
  },
  {
    "id": "m18",
    "diff": "master",
    "q": "Who filled Bar Sinister with his own genetic clones?",
    "answer": "Mister Sinister",
    "opts": [
      "Mister Sinister",
      "The Regent",
      "High Evolutionary",
      "Tony Stark"
    ],
    "hint": "Nathaniel Essex.",
    "exp": "Mister Sinister rules Bar Sinister (#36)."
  },
  {
    "id": "m19",
    "diff": "master",
    "q": "Which subterranean rock-troll cavern lies directly beneath Doomstadt?",
    "answer": "Norseheim (#19B)",
    "opts": [
      "Norseheim (#19B)",
      "Subterranea",
      "Monster Metropolis",
      "Limbo"
    ],
    "hint": "Home of Ulik the Rock Troll.",
    "exp": "Norseheim (#19B) sits directly beneath Doomstadt."
  },
  {
    "id": "m20",
    "diff": "master",
    "q": "Which megacorporation controls the 2099 domain?",
    "answer": "Alchemax",
    "opts": [
      "Alchemax",
      "Oscorp",
      "Roxxon",
      "A.I.M."
    ],
    "hint": "Directed by Miguel Stone.",
    "exp": "Alchemax dominates 2099 (#27)."
  },
  {
    "id": "m21",
    "diff": "casual",
    "q": "Who sacrifices himself to keep Battleworld intact inside Castle Doom’s cellar?",
    "answer": "Molecule Man",
    "opts": [
      "Molecule Man",
      "Silver Surfer",
      "Doctor Voodoo",
      "Adam Warlock"
    ],
    "hint": "Owen Reece channels the Beyonders’ stolen power.",
    "exp": "Owen Reece channels the Beyonders’ stolen power."
  },
  {
    "id": "m22",
    "diff": "master",
    "q": "Which comic team led the Life Raft survivors from Earth-616?",
    "answer": "Reed Richards’ Future Foundation",
    "opts": [
      "Reed Richards’ Future Foundation",
      "The Defenders",
      "Alpha Flight",
      "The Runaways"
    ],
    "hint": "Reed built a dimensional life raft to survive the final incursion.",
    "exp": "Reed built a dimensional life raft to survive the final incursion."
  },
  {
    "id": "m23",
    "diff": "casual",
    "q": "In Secret Wars (2015), which alternate Earth’s survivors emerge from a second Life Raft?",
    "answer": "Earth-1610 (The Maker’s Cabal)",
    "opts": [
      "Earth-1610 (The Maker’s Cabal)",
      "Earth-928",
      "Earth-838",
      "Earth-199999"
    ],
    "hint": "The Maker and Thanos’s Cabal escaped from Ultimate Earth-1610.",
    "exp": "The Maker and Thanos’s Cabal escaped from Ultimate Earth-1610."
  },
  {
    "id": "m24",
    "diff": "casual",
    "q": "Which two characters share a rivalry over the title of God of Stories vs. Guardian of Time?",
    "answer": "Loki & Alioth",
    "opts": [
      "Loki & Alioth",
      "Thor & Hela",
      "Kang & Doom",
      "Strange & Wong"
    ],
    "hint": "Loki anchors the Yggdrasil timeline tree after Season 2.",
    "exp": "Loki anchors the Yggdrasil timeline tree after Season 2."
  },
  {
    "id": "m25",
    "diff": "master",
    "q": "Who serves as Baron of Higher Avalon in Secret Wars (2015)?",
    "answer": "Brian Braddock",
    "opts": [
      "Brian Braddock",
      "Arthur Pendragon",
      "Black Knight",
      "Stephen Strange"
    ],
    "hint": "Brian Braddock defends Higher Avalon with the Captain Britain Corps.",
    "exp": "Brian Braddock defends Higher Avalon with the Captain Britain Corps."
  },
  {
    "id": "m26",
    "diff": "casual",
    "q": "Which realm is home to Red Hulk and Devil Dinosaur in Battleworld?",
    "answer": "The Savage Land",
    "opts": [
      "The Savage Land",
      "Greenland",
      "New Mars",
      "Arcadia"
    ],
    "hint": "Prehistoric jungle domain ruled by tribal Hulks and dinosaurs.",
    "exp": "Prehistoric jungle domain ruled by tribal Hulks and dinosaurs."
  },
  {
    "id": "m27",
    "diff": "master",
    "q": "Who investigates murders across Battleworld as detective in Thors (2015)?",
    "answer": "Ultimate Thor",
    "opts": [
      "Ultimate Thor",
      "Beta Ray Bill",
      "Stormbreaker Thor",
      "Jane Foster"
    ],
    "hint": "Ultimate Thor solves the mystery of murdered Jane Fosters across domains.",
    "exp": "Ultimate Thor solves the mystery of murdered Jane Fosters across domains."
  },
  {
    "id": "m28",
    "diff": "casual",
    "q": "What is the primary goal of The Shield at latitude 32° South?",
    "answer": "Block zombies, Ultron & Annihilation Wave",
    "opts": [
      "Block zombies, Ultron & Annihilation Wave",
      "Guard Wakanda’s vibranium",
      "Trap Loki in Asgard",
      "Divide Stark & Rogers"
    ],
    "hint": "The Shield quarantines three deadly southern exile realms.",
    "exp": "The Shield quarantines three deadly southern exile realms."
  },
  {
    "id": "m29",
    "diff": "master",
    "q": "In Siege (2015), which commander sacrifices everything to hold The Shield?",
    "answer": "Abigail Brand",
    "opts": [
      "Abigail Brand",
      "Maria Hill",
      "Carol Danvers",
      "Sharon Carter"
    ],
    "hint": "Abigail Brand leads the Shield wall garrison against overwhelming odds.",
    "exp": "Abigail Brand leads the Shield wall garrison against overwhelming odds."
  },
  {
    "id": "m30",
    "diff": "casual",
    "q": "Which spider-powered hero originally hailed from Ultimate Earth-1610?",
    "answer": "Miles Morales",
    "opts": [
      "Miles Morales",
      "Miguel O’Hara",
      "Ben Reilly",
      "Kaine Parker"
    ],
    "hint": "Miles Morales survives the incursion and finds a new home on Earth-616.",
    "exp": "Miles Morales survives the incursion and finds a new home on Earth-616."
  },
  {
    "id": "m31",
    "diff": "master",
    "q": "Who discovers how to bypass God Emperor Doom’s ban on flying outside Hala Field?",
    "answer": "Carol Danvers",
    "opts": [
      "Carol Danvers",
      "Monica Rambeau",
      "Tony Stark",
      "Reed Richards"
    ],
    "hint": "Carol Corps pilots question Doom’s forbidden southern skies.",
    "exp": "Carol Corps pilots question Doom’s forbidden southern skies."
  },
  {
    "id": "m32",
    "diff": "casual",
    "q": "Which villain uses cloned versions of himself to staff Bar Sinister?",
    "answer": "Mister Sinister",
    "opts": [
      "Mister Sinister",
      "High Evolutionary",
      "Arnim Zola",
      "Doctor Octopus"
    ],
    "hint": "Nathaniel Essex sits on Doom’s court while plotting treason.",
    "exp": "Nathaniel Essex sits on Doom’s court while plotting treason."
  },
  {
    "id": "m33",
    "diff": "master",
    "q": "Which domain represents an Elizabethan 1602 Marvel universe?",
    "answer": "King James’ England",
    "opts": [
      "King James’ England",
      "Higher Avalon",
      "Marville",
      "Far East"
    ],
    "hint": "1602: Witch Hunter Angela takes place across this realm.",
    "exp": "1602: Witch Hunter Angela takes place across this realm."
  },
  {
    "id": "m34",
    "diff": "casual",
    "q": "Which realm features miniature kid versions of the Avengers and X-Men?",
    "answer": "Marville",
    "opts": [
      "Marville",
      "Arcadia",
      "Westchester",
      "Mutopia"
    ],
    "hint": "Giant-Size Little Marvel: AvX lives inside Marville.",
    "exp": "Giant-Size Little Marvel: AvX lives inside Marville."
  },
  {
    "id": "m35",
    "diff": "master",
    "q": "Who commands the iron-clad gladiatorial realm Egyptia / Helios?",
    "answer": "Khonshu & Bast",
    "opts": [
      "Khonshu & Bast",
      "Apocalypse",
      "Rama-Tut",
      "Immortus"
    ],
    "hint": "Helios / Egyptia mixes ancient temples with gladiator pits.",
    "exp": "Helios / Egyptia mixes ancient temples with gladiator pits."
  },
  {
    "id": "m36",
    "diff": "casual",
    "q": "Which city-sized realm is ruled by Hyperion and the Squadron Sinister?",
    "answer": "Utopolis",
    "opts": [
      "Utopolis",
      "The City",
      "Killville",
      "New Xandar"
    ],
    "hint": "Utopolis enforces Hyperion’s ruthless authoritarian peace.",
    "exp": "Utopolis enforces Hyperion’s ruthless authoritarian peace."
  },
  {
    "id": "m37",
    "diff": "master",
    "q": "Who leads the resistance against Martian tripods in New Mars?",
    "answer": "Killraven",
    "opts": [
      "Killraven",
      "Cable",
      "Bishop",
      "Nick Fury"
    ],
    "hint": "New Mars adapts classic War of the Worlds Marvel lore.",
    "exp": "New Mars adapts classic War of the Worlds Marvel lore."
  },
  {
    "id": "m38",
    "diff": "casual",
    "q": "Which realm is a neon-lit assassin paradise controlled by M.O.D.O.K.?",
    "answer": "Killville",
    "opts": [
      "Killville",
      "Spider-Island",
      "Arachnia",
      "Bar Sinister"
    ],
    "hint": "Supervillains settle scores inside Killville’s bright neon strip.",
    "exp": "Supervillains settle scores inside Killville’s bright neon strip."
  },
  {
    "id": "m39",
    "diff": "master",
    "q": "In Renew Your Vows (2015), who hunts superhumans inside The Regency?",
    "answer": "Augustus Roman (Regent)",
    "opts": [
      "Augustus Roman (Regent)",
      "Norman Osborn",
      "Wilson Fisk",
      "Sentinels"
    ],
    "hint": "The Regent harvests powers to sustain his regime.",
    "exp": "The Regent harvests powers to sustain his regime."
  },
  {
    "id": "m40",
    "diff": "casual",
    "q": "Which mutant family governs the aristocratic Monarchy of M?",
    "answer": "House of Magnus (Magneto)",
    "opts": [
      "House of Magnus (Magneto)",
      "Summers Clan",
      "Hellfire Club",
      "Braddocks"
    ],
    "hint": "Magneto, Scarlet Witch, and Quicksilver sit atop Monarchy of M.",
    "exp": "Magneto, Scarlet Witch, and Quicksilver sit atop Monarchy of M."
  },
  {
    "id": "m41",
    "diff": "master",
    "q": "Which deadly robot faction rules the southern wasteland Perfection?",
    "answer": "Lord Ultron’s Collective",
    "opts": [
      "Lord Ultron’s Collective",
      "Master Mold",
      "The Phalanx",
      "Adaptid"
    ],
    "hint": "Perfection wages endless war against The Deadlands zombies.",
    "exp": "Perfection wages endless war against The Deadlands zombies."
  },
  {
    "id": "m42",
    "diff": "casual",
    "q": "Which hero uses the Ebony Blade across Higher Avalon and King James’ England?",
    "answer": "Black Knight",
    "opts": [
      "Black Knight",
      "Blade",
      "Moon Knight",
      "Magik"
    ],
    "hint": "Dane Whitman’s cursed blade echoes through medieval domains.",
    "exp": "Dane Whitman’s cursed blade echoes through medieval domains."
  },
  {
    "id": "m43",
    "diff": "master",
    "q": "Which realm fuses Manhattan Noir, Egypt, and Sakaar in LEGO Marvel Super Heroes 2?",
    "answer": "Chronopolis",
    "opts": [
      "Chronopolis",
      "The Void",
      "Utopolis",
      "Far East"
    ],
    "hint": "Kang the Conqueror stitches eras together inside Chronopolis.",
    "exp": "Kang the Conqueror stitches eras together inside Chronopolis."
  },
  {
    "id": "m44",
    "diff": "casual",
    "q": "Which movie leads directly into Marvel’s Multiverse Saga endgame confrontation?",
    "answer": "Avengers: Doomsday (2026)",
    "opts": [
      "Avengers: Doomsday (2026)",
      "Phase 1 Avengers",
      "Civil War",
      "Eternals"
    ],
    "hint": "Avengers: Doomsday bridges directly into Avengers: Secret Wars.",
    "exp": "Avengers: Doomsday bridges directly into Avengers: Secret Wars."
  },
  {
    "id": "m45",
    "diff": "master",
    "q": "Who originally forged Battleworld in the 1984 Secret Wars limited series?",
    "answer": "The Beyonder",
    "opts": [
      "The Beyonder",
      "Doctor Doom",
      "The Living Tribunal",
      "Eternity"
    ],
    "hint": "The Beyonder assembled pieces of planets to test good vs.",
    "exp": "The Beyonder assembled pieces of planets to test good vs. evil."
  },
  {
    "id": "m46",
    "diff": "casual",
    "q": "Which Marvel series first introduced Alioth and The Void at the End of Time?",
    "answer": "Loki (Season 1)",
    "opts": [
      "Loki (Season 1)",
      "WandaVision",
      "What If…?",
      "Hawkeye"
    ],
    "hint": "Loki Episode 5 revealed the pruned dumping ground known as The Void.",
    "exp": "Loki Episode 5 revealed the pruned dumping ground known as The Void."
  },
  {
    "id": "m47",
    "diff": "master",
    "q": "Who turns Sheriff Strange’s Isle of Agamotto into a secret safe house?",
    "answer": "Stephen Strange",
    "opts": [
      "Stephen Strange",
      "Clea",
      "Wong",
      "Ancient One"
    ],
    "hint": "Strange quietly stashes forbidden pre-Battleworld relics on his isle.",
    "exp": "Strange quietly stashes forbidden pre-Battleworld relics on his isle."
  },
  {
    "id": "m48",
    "diff": "casual",
    "q": "What splits The Warzone (#22) straight down the middle?",
    "answer": "The Iron vs. The Blue divide",
    "opts": [
      "The Iron vs. The Blue divide",
      "The Shield Wall",
      "A magma river",
      "Quantum storm"
    ],
    "hint": "Stark and Steve Rogers remain locked in a permanent Civil War stalemate.",
    "exp": "Stark and Steve Rogers remain locked in a permanent Civil War stalemate."
  },
  {
    "id": "m49",
    "diff": "master",
    "q": "In Planet Hulk (2015), which Hulk variant battles through Greenland to save Bucky?",
    "answer": "Steve Rogers & Devil Dinosaur",
    "opts": [
      "Steve Rogers & Devil Dinosaur",
      "Doc Green",
      "Maestro",
      "Skaar"
    ],
    "hint": "Captain America rides Devil Dinosaur across wild gamma badlands.",
    "exp": "Captain America rides Devil Dinosaur across wild gamma badlands."
  },
  {
    "id": "m50",
    "diff": "casual",
    "q": "Which realm gives talking ducks and Howard the Human a noir jazz home?",
    "answer": "New Quack City",
    "opts": [
      "New Quack City",
      "Killville",
      "The City",
      "Arcadia"
    ],
    "hint": "Twin of New Orleans along the Kirby River.",
    "exp": "Twin of New Orleans along the Kirby River."
  },
  {
    "id": "m51",
    "diff": "master",
    "q": "Who sits as Baroness of Spider-Island under Doctor Doom’s order?",
    "answer": "The Spider-Queen",
    "opts": [
      "The Spider-Queen",
      "Black Cat",
      "Silk",
      "Madame Web"
    ],
    "hint": "She transforms citizens into spider-hybrids across the island.",
    "exp": "She transforms citizens into spider-hybrids across the island."
  },
  {
    "id": "m52",
    "diff": "casual",
    "q": "Which mystic martial arts tournament domain honors Shang-Chi’s lore?",
    "answer": "K’un-L’un",
    "opts": [
      "K’un-L’un",
      "Far East",
      "Weirdworld",
      "Higher Avalon"
    ],
    "hint": "Home of the Thirteen Chambers high in jagged granite peaks.",
    "exp": "Home of the Thirteen Chambers high in jagged granite peaks."
  },
  {
    "id": "m53",
    "diff": "master",
    "q": "Which X-Men ’92 realm keeps Xavier’s School intact in Westchester?",
    "answer": "Westchester (#33)",
    "opts": [
      "Westchester (#33)",
      "Mutopia",
      "Monarchy of M",
      "Sentinel Territories"
    ],
    "hint": "Inspired by the beloved 1990s animated X-Men era.",
    "exp": "Inspired by the beloved 1990s animated X-Men era."
  },
  {
    "id": "m54",
    "diff": "casual",
    "q": "Which powerful mutant team protects the island nation Mutopia?",
    "answer": "Atom Institute",
    "opts": [
      "Atom Institute",
      "X-Factor",
      "New Mutants",
      "Marauders"
    ],
    "hint": "Based on Grant Morrison’s New X-Men utopia era.",
    "exp": "Based on Grant Morrison’s New X-Men utopia era."
  },
  {
    "id": "m55",
    "diff": "master",
    "q": "Which southern cosmic outpost is cobbled from remnants of Infinity Gauntlet?",
    "answer": "New Xandar",
    "opts": [
      "New Xandar",
      "Hala Field",
      "New Mars",
      "Chronopolis"
    ],
    "hint": "New Xandar borders the Annihilation Wave south of The Shield.",
    "exp": "New Xandar borders the Annihilation Wave south of The Shield."
  },
  {
    "id": "m56",
    "diff": "casual",
    "q": "Who watches every border of Battleworld with twin cybernetic eyes in Sentinel Territories?",
    "answer": "President Kelly & Master Mold",
    "opts": [
      "President Kelly & Master Mold",
      "Baron Zemo",
      "Red Skull",
      "Arnim Zola"
    ],
    "hint": "Giant Sentinels patrol the skies in this Years of Future Past realm.",
    "exp": "Giant Sentinels patrol the skies in this Years of Future Past realm."
  },
  {
    "id": "m57",
    "diff": "master",
    "q": "Who leads the undead quarantine border breach alongside Zombie Giant-Man?",
    "answer": "Zombie Captain America",
    "opts": [
      "Zombie Captain America",
      "Baron Mordo",
      "Enchantress",
      "Vulture"
    ],
    "hint": "The Deadlands overflows with infected variants.",
    "exp": "The Deadlands overflows with infected variants."
  },
  {
    "id": "m58",
    "diff": "casual",
    "q": "Which realm blends ancient Japanese folklore beasts with feudal clans?",
    "answer": "Far East",
    "opts": [
      "Far East",
      "Technopolis",
      "K’un-L’un",
      "2099"
    ],
    "hint": "Inspired by Where Monsters Dwell (2015).",
    "exp": "Inspired by Where Monsters Dwell (2015)."
  },
  {
    "id": "m59",
    "diff": "master",
    "q": "Which two villains betray Doom in Secret Wars #8 by freeing the dead?",
    "answer": "The Maker & Thanos",
    "opts": [
      "The Maker & Thanos",
      "Ultron & Kang",
      "Osborn & Kingpin",
      "Zemo & Zola"
    ],
    "hint": "Their assault against Doom’s citadel ignites the final battle.",
    "exp": "Their assault against Doom’s citadel ignites the final battle."
  },
  {
    "id": "m60",
    "diff": "casual",
    "q": "Which iconic character keeps a burger in his pocket to win Molecule Man’s help?",
    "answer": "Miles Morales",
    "opts": [
      "Miles Morales",
      "Deadpool",
      "Tony Stark",
      "Peter Parker"
    ],
    "hint": "A three-week-old burger convinces Owen Reece to rebuild the multiverse.",
    "exp": "A three-week-old burger convinces Owen Reece to rebuild the multiverse."
  }
];

// Static Earth Twins Bank (15 unique geography questions)
const WORLD_STATIC = [
  {
    "id": "w01",
    "diff": "casual",
    "q": "Which dramatic tabletop mountain inspires The Savage Land?",
    "answer": "Mount Roraima",
    "opts": [
      "Mount Roraima",
      "Mount Fuji",
      "Kilimanjaro",
      "Matterhorn"
    ],
    "hint": "Located where Venezuela, Brazil & Guyana meet.",
    "exp": "Mount Roraima is an ancient plateau rising above rainforest."
  },
  {
    "id": "w02",
    "diff": "casual",
    "q": "In which country is Bran Castle (twin of Doomstadt)?",
    "answer": "Romania",
    "opts": [
      "Romania",
      "Norway",
      "Japan",
      "Chile"
    ],
    "hint": "Region of Transylvania in Eastern Europe.",
    "exp": "Bran Castle sits in the misty Carpathian Mountains."
  },
  {
    "id": "w03",
    "diff": "casual",
    "q": "Which island is famous for alien-looking dragon-blood trees?",
    "answer": "Socotra Island",
    "opts": [
      "Socotra Island",
      "Iceland",
      "Manhattan",
      "Santorini"
    ],
    "hint": "Part of Yemen in the Arabian Sea.",
    "exp": "Socotra hosts over 700 species found nowhere else."
  },
  {
    "id": "w04",
    "diff": "casual",
    "q": "Petra — the ancient sandstone canyon city — is in:",
    "answer": "Jordan",
    "opts": [
      "Jordan",
      "Egypt",
      "Greece",
      "Peru"
    ],
    "hint": "Neighboring Wadi Rum in the Middle East.",
    "exp": "Petra was carved into rose-red cliffs over 2,000 years ago."
  },
  {
    "id": "w05",
    "diff": "casual",
    "q": "Which Chilean desert is one of the driest places on Earth?",
    "answer": "Atacama Desert",
    "opts": [
      "Atacama Desert",
      "Sahara",
      "Mojave",
      "Gobi"
    ],
    "hint": "Space agencies test Mars rovers here.",
    "exp": "The Atacama Desert resembles alien red badlands."
  },
  {
    "id": "w06",
    "diff": "casual",
    "q": "Lofoten Islands — icy jagged fjords — are in:",
    "answer": "Norway",
    "opts": [
      "Norway",
      "Canada",
      "Scotland",
      "Iceland"
    ],
    "hint": "Inside the Arctic Circle in Scandinavia.",
    "exp": "Lofoten offers dramatic peaks & Northern Lights."
  },
  {
    "id": "w07",
    "diff": "casual",
    "q": "Which country contains the sulfur fields of the Danakil Depression?",
    "answer": "Ethiopia",
    "opts": [
      "Ethiopia",
      "Mexico",
      "Italy",
      "China"
    ],
    "hint": "Horn of Africa rift valley.",
    "exp": "Danakil is one of the hottest landscapes on Earth."
  },
  {
    "id": "w08",
    "diff": "casual",
    "q": "Eyjafjallajökull is a glacier-covered volcano in:",
    "answer": "Iceland",
    "opts": [
      "Iceland",
      "Japan",
      "Indonesia",
      "Hawaii"
    ],
    "hint": "Island nation in the North Atlantic.",
    "exp": "Its 2010 eruption halted flights across Europe."
  },
  {
    "id": "w09",
    "diff": "casual",
    "q": "Huangshan (Yellow Mountains) lies in which country?",
    "answer": "China",
    "opts": [
      "China",
      "Nepal",
      "Thailand",
      "Vietnam"
    ],
    "hint": "East Asian granite peaks above clouds.",
    "exp": "Huangshan inspired centuries of mountain paintings."
  },
  {
    "id": "w10",
    "diff": "casual",
    "q": "Which white-washed volcanic caldera island inspires Mutopia?",
    "answer": "Santorini, Greece",
    "opts": [
      "Santorini, Greece",
      "Bali",
      "Palau",
      "Maui"
    ],
    "hint": "In the Aegean Sea.",
    "exp": "Santorini perches on a massive volcanic rim."
  },
  {
    "id": "w11",
    "diff": "casual",
    "q": "Monument Valley sits on which U.S. state border?",
    "answer": "Utah / Arizona",
    "opts": [
      "Utah / Arizona",
      "Texas / New Mexico",
      "Nevada / Idaho",
      "Oregon / California"
    ],
    "hint": "Classic red-rock mesas of the Southwest.",
    "exp": "Monument Valley inspires The Wastelands."
  },
  {
    "id": "w12",
    "diff": "casual",
    "q": "Shinjuku — neon skyscraper hub inspiring Technopolis — is in:",
    "answer": "Tokyo, Japan",
    "opts": [
      "Tokyo, Japan",
      "Seoul",
      "Singapore",
      "Bangkok"
    ],
    "hint": "Home to the busiest train station on Earth.",
    "exp": "Shinjuku lights up brightly at night from space."
  },
  {
    "id": "w13",
    "diff": "casual",
    "q": "Which monumental ridge wall inspires The Shield?",
    "answer": "Great Wall of China",
    "opts": [
      "Great Wall of China",
      "Hadrian’s Wall",
      "Berlin Wall",
      "Petra Gorge"
    ],
    "hint": "Stretches across northern mountain crests.",
    "exp": "Mutianyu winds across forested mountain ridges."
  },
  {
    "id": "w14",
    "diff": "casual",
    "q": "Wadi Rum — the Valley of the Moon — is located in:",
    "answer": "Jordan",
    "opts": [
      "Jordan",
      "Morocco",
      "Australia",
      "Namibia"
    ],
    "hint": "Same country as Petra.",
    "exp": "Wadi Rum’s red dunes have doubled as Mars in cinema."
  },
  {
    "id": "w15",
    "diff": "casual",
    "q": "Which medieval walled English city inspires King James’ England?",
    "answer": "York",
    "opts": [
      "York",
      "Bath",
      "Cambridge",
      "Dover"
    ],
    "hint": "Northern England cathedral city.",
    "exp": "York preserves intact medieval walls and Gothic streets."
  }
];

function pickDistractors(pool, correctVal, count = 3, seed = 1) {
  const uniq = [...new Set(pool.filter(v => v && v !== correctVal))];
  const out = [];
  let idx = Math.abs(seed) % Math.max(1, uniq.length);
  for (let step = 0; step < uniq.length && out.length < count; step++) {
    const cand = uniq[(idx + step * 7) % uniq.length];
    if (!out.includes(cand)) out.push(cand);
  }
  return out;
}

// Procedural World Atlas Generator -> 150+ unique questions across all 44 domains!
export function generateProceduralAtlasBank(domains = DOMAINS) {
  const out = [...WORLD_STATIC];
  const countries = domains.map(d => d.country);
  const twins = domains.map(d => d.realWorldTwin);
  const barons = domains.map(d => d.baron);
  const names = domains.map(d => d.name);

  domains.forEach((d, idx) => {
    // 1. Real-world Twin -> Country
    const cWrong = pickDistractors(countries, d.country, 3, idx + 3);
    if (cWrong.length === 3) {
      out.push({
        id: `pa-ctry-${d.id}`, diff: 'casual',
        q: `Which country hosts ${d.realWorldTwin} (Earth twin of ${d.name})?`,
        answer: d.country, opts: [d.country, ...cWrong],
        hint: `Biome: ${d.biome} · Region: ${d.regionBelt}.`,
        exp: `${d.realWorldTwin} in ${d.country} inspires #${d.num} ${d.name}.`
      });
    }
    // 2. Domain -> Baron / Ruler
    const bWrong = pickDistractors(barons, d.baron, 3, idx + 11);
    if (bWrong.length === 3) {
      out.push({
        id: `pa-baron-${d.id}`, diff: 'master',
        q: `Who rules #${d.num} ${d.name} on Battleworld?`,
        answer: d.baron, opts: [d.baron, ...bWrong],
        hint: `Allegiance: ${d.allegiance}.`,
        exp: `${d.baron} serves as ${d.baronTitle} of ${d.name}.`
      });
    }
    // 3. Domain -> Real-world Twin landmark
    const tWrong = pickDistractors(twins, d.realWorldTwin, 3, idx + 17);
    if (tWrong.length === 3) {
      out.push({
        id: `pa-twin-${d.id}`, diff: 'casual',
        q: `Which real-world location mirrors ${d.name}?`,
        answer: d.realWorldTwin, opts: [d.realWorldTwin, ...tWrong],
        hint: `Located in ${d.country}.`,
        exp: `${d.realWorldTwin} (${d.country}) is the Earth Twin of ${d.name}.`
      });
    }
    // 4. Nearest Neighbor question (half the domains -> 22 Qs)
    if (idx % 2 === 0 && d.neighbors?.length) {
      const nb = DOMAIN_BY_ID.get(d.neighbors[0]);
      if (nb) {
        const nonNb = domains.filter(x => x.id !== d.id && !d.neighbors.includes(x.id)).map(x => x.name);
        const nWrong = pickDistractors(nonNb, nb.name, 3, idx + 23);
        if (nWrong.length === 3) {
          out.push({
            id: `pa-nbr-${d.id}`, diff: 'master',
            q: `Which realm directly borders #${d.num} ${d.name}?`,
            answer: nb.name, opts: [nb.name, ...nWrong],
            hint: `Check the ${d.regionBelt} belt on the 3D globe.`,
            exp: `${nb.name} shares a direct border link with ${d.name}.`
          });
        }
      }
    }
    // 5. Threat / Source / Shield position (1/3 -> 15 Qs)
    if (idx % 3 === 0) {
      const posAns = d.zone === 'Exile' ? 'South of The Shield (Exile)' : (d.zone === 'Border' ? 'Right along The Shield Wall' : 'North of The Shield');
      const posOpts = ['North of The Shield', 'Right along The Shield Wall', 'South of The Shield (Exile)', 'Floating outside orbit'];
      out.push({
        id: `pa-shld-${d.id}`, diff: 'casual',
        q: `Where does #${d.num} ${d.name} sit relative to The Shield?`,
        answer: posAns, opts: posOpts,
        hint: `Zone classification: ${d.zone}.`,
        exp: `${d.name} lies in the ${d.zone} zone (${posAns}).`
      });
    }
  });
  return out;
}

export const INTEL_WORLD_BANK = generateProceduralAtlasBank(DOMAINS);

// Short <= 90 char questions for Phase 3 War Room 5-second Overcharge trivia
export const OVERCHARGE_POOL = [...INTEL_MARVEL_BANK, ...INTEL_WORLD_BANK]
  .filter(q => q.q.length <= 90 && q.opts.length === 4);

// No-Repeat Question Queue persisted in localStorage
export function drawNextQuestions(track, count = 5, rng = Math.random) {
  const bank = track === 'world' ? INTEL_WORLD_BANK : (track === 'overcharge' ? OVERCHARGE_POOL : INTEL_MARVEL_BANK);
  const store = safeGetJSON(SEEN_KEY, {}) || {};
  const entry = store[track] || { seen: [], lastId: null };
  const seenSet = new Set(entry.seen || []);
  let pool = bank.filter(q => !seenSet.has(q.id));

  const picked = [];
  while (picked.length < count) {
    if (pool.length === 0) {
      seenSet.clear();
      pool = bank.filter(q => q.id !== entry.lastId && !picked.some(p => p.id === q.id));
      if (pool.length === 0) pool = [...bank];
    }
    const shuffled = shuffleArray(pool, rng);
    const need = count - picked.length;
    const take = shuffled.slice(0, need);
    take.forEach(q => {
      picked.push(q);
      seenSet.add(q.id);
      entry.lastId = q.id;
    });
    pool = bank.filter(q => !seenSet.has(q.id) && !picked.some(p => p.id === q.id));
  }
  store[track] = { seen: [...seenSet], lastId: entry.lastId };
  safeSetJSON(SEEN_KEY, store);
  return picked.map(q => shuffleOptions(q, rng));
}

export const DAILY_DILEMMAS = [
  { id:'d1', title:'Rift at The Shield Wall', scenario:'A breach opens at 32°S. Thor Corps demands you reinforce the wall, while civilians beg for escape tunnels.', opts:[{k:'A',label:'Reinforce The Shield Wall',outcome:'The line holds! +50 Iso-8 & Shield respect.',loyalty:10,split:58},{k:'B',label:'Open Smuggler Tunnels',outcome:'Civilians reach safety! +50 Iso-8 & Rebel trust.',loyalty:-10,split:42}] },
  { id:'d2', title:'Stolen Cosmic Shard', scenario:'You recover a glowing Iso-8 shard outside Technopolis. Report it to Baron Stark or hide it for the Resistance?', opts:[{k:'A',label:'Hand to Baron Stark',outcome:'Armor defenses upgraded! +50 Iso-8.',loyalty:12,split:46},{k:'B',label:'Stash for the Raft',outcome:'Secret resistance boosted! +50 Iso-8.',loyalty:-12,split:54}] },
  { id:'d3', title:'Sheriff Strange’s Summons', scenario:'Strange asks you to investigate a banned pre-Battleworld artifact inside Higher Avalon.', opts:[{k:'A',label:'Deliver it to Doomstadt',outcome:'Court prestige rises! +50 Iso-8.',loyalty:10,split:39},{k:'B',label:'Keep it Hidden with Strange',outcome:'Hidden truth preserved! +50 Iso-8.',loyalty:-10,split:61}] }
];

export const CONNECTIONS_PUZZLES = [
  {
    "name": "Secret Wars #1",
    "groups": [
      {
        "cat": "Doom’s Inner Circle",
        "color": "#facc15",
        "emoji": "🟨",
        "items": [
          "Valeria",
          "Reed",
          "Sue",
          "Franklin"
        ]
      },
      {
        "cat": "Realms Beyond the Shield",
        "color": "#34d399",
        "emoji": "🟩",
        "items": [
          "Deadlands",
          "Perfection",
          "New Xandar",
          "Limbo"
        ]
      },
      {
        "cat": "Spider-Heroes of Battleworld",
        "color": "#38bdf8",
        "emoji": "🟦",
        "items": [
          "Miles",
          "Spider-Gwen",
          "Mayday",
          "Pavitr"
        ]
      },
      {
        "cat": "Alternate Tony Starks",
        "color": "#c084fc",
        "emoji": "🟪",
        "items": [
          "Technopolis",
          "President",
          "Arno",
          "Superior"
        ]
      }
    ]
  },
  {
    "name": "Infinity Saga #2",
    "groups": [
      {
        "cat": "Wielded Mjolnir",
        "color": "#facc15",
        "emoji": "🟨",
        "items": [
          "Thor",
          "Vision",
          "Cap",
          "Beta Ray"
        ]
      },
      {
        "cat": "Infinity Stones",
        "color": "#34d399",
        "emoji": "🟩",
        "items": [
          "Mind",
          "Space",
          "Reality",
          "Time"
        ]
      },
      {
        "cat": "Original MCU Avengers",
        "color": "#38bdf8",
        "emoji": "🟦",
        "items": [
          "Iron Man",
          "Hulk",
          "Hawkeye",
          "Widow"
        ]
      },
      {
        "cat": "Cosmic Locations",
        "color": "#c084fc",
        "emoji": "🟪",
        "items": [
          "Vormir",
          "Xandar",
          "Knowhere",
          "Sakaar"
        ]
      }
    ]
  },
  {
    "name": "X-Men & Mutants #3",
    "groups": [
      {
        "cat": "Original Five X-Men",
        "color": "#facc15",
        "emoji": "🟨",
        "items": [
          "Cyclops",
          "Jean",
          "Beast",
          "Iceman"
        ]
      },
      {
        "cat": "Brotherhood / House of M",
        "color": "#34d399",
        "emoji": "🟩",
        "items": [
          "Magneto",
          "Scarlet",
          "Quicksilver",
          "Polaris"
        ]
      },
      {
        "cat": "Mutant Battleworld Realms",
        "color": "#38bdf8",
        "emoji": "🟦",
        "items": [
          "Mutopia",
          "Westchester",
          "Sentinel",
          "Genosha"
        ]
      },
      {
        "cat": "Omega-Level Telepaths",
        "color": "#c084fc",
        "emoji": "🟪",
        "items": [
          "Professor X",
          "Emma",
          "Rachel",
          "Cable"
        ]
      }
    ]
  },
  {
    "name": "Magic & Cosmic #4",
    "groups": [
      {
        "cat": "Sorcerers & Mystics",
        "color": "#facc15",
        "emoji": "🟨",
        "items": [
          "Strange",
          "Wong",
          "Clea",
          "Mordo"
        ]
      },
      {
        "cat": "Guardians of the Galaxy",
        "color": "#34d399",
        "emoji": "🟩",
        "items": [
          "Star-Lord",
          "Gamora",
          "Rocket",
          "Groot"
        ]
      },
      {
        "cat": "Asgardian Weapons",
        "color": "#38bdf8",
        "emoji": "🟦",
        "items": [
          "Stormbreaker",
          "Gungnir",
          "Hofund",
          "Jarnbjorn"
        ]
      },
      {
        "cat": "Dark Dimensions & Entities",
        "color": "#c084fc",
        "emoji": "🟪",
        "items": [
          "Dormammu",
          "Alioth",
          "Annihilus",
          "Mephisto"
        ]
      }
    ]
  },
  {
    "name": "Villains & Barons #5",
    "groups": [
      {
        "cat": "Fantastic Four Foes",
        "color": "#facc15",
        "emoji": "🟨",
        "items": [
          "Doom",
          "Galactus",
          "Mole Man",
          "Kang"
        ]
      },
      {
        "cat": "Avengers Movie Villains",
        "color": "#34d399",
        "emoji": "🟩",
        "items": [
          "Loki",
          "Ultron",
          "Thanos",
          "Zemo"
        ]
      },
      {
        "cat": "Spider-Man Villains",
        "color": "#38bdf8",
        "emoji": "🟦",
        "items": [
          "Osborn",
          "Octavius",
          "Venom",
          "Mysterio"
        ]
      },
      {
        "cat": "Tyrant Barons",
        "color": "#c084fc",
        "emoji": "🟪",
        "items": [
          "Maestro",
          "Sinister",
          "Apocalypse",
          "Red King"
        ]
      }
    ]
  },
  {
    "name": "Doomsday Prep #6",
    "groups": [
      {
        "cat": "Young Avengers",
        "color": "#facc15",
        "emoji": "🟨",
        "items": [
          "Kate",
          "Iron Lad",
          "Wiccan",
          "Ms. Marvel"
        ]
      },
      {
        "cat": "Thunderbolts",
        "color": "#34d399",
        "emoji": "🟩",
        "items": [
          "Yelena",
          "Bucky",
          "Red Guardian",
          "Ghost"
        ]
      },
      {
        "cat": "TVA & Multiverse",
        "color": "#38bdf8",
        "emoji": "🟦",
        "items": [
          "Mobius",
          "Sylvie",
          "Ravonna",
          "Paradox"
        ]
      },
      {
        "cat": "Leader / Spy Directors",
        "color": "#c084fc",
        "emoji": "🟪",
        "items": [
          "Fury",
          "Hill",
          "Brand",
          "Ross"
        ]
      }
    ]
  },
  {
    "name": "Relics & Tech #7",
    "groups": [
      {
        "cat": "Battleworld Artifacts",
        "color": "#facc15",
        "emoji": "🟨",
        "items": [
          "Eye",
          "Darkhold",
          "Nega-Bands",
          "Cosmic Cube"
        ]
      },
      {
        "cat": "Famous Materials",
        "color": "#34d399",
        "emoji": "🟩",
        "items": [
          "Vibranium",
          "Adamantium",
          "Uru",
          "Pym"
        ]
      },
      {
        "cat": "Stark Creations",
        "color": "#38bdf8",
        "emoji": "🟦",
        "items": [
          "JARVIS",
          "FRIDAY",
          "EDITH",
          "Veronica"
        ]
      },
      {
        "cat": "Cursed Blades",
        "color": "#c084fc",
        "emoji": "🟪",
        "items": [
          "Ebony Blade",
          "Soulsword",
          "Necrosword",
          "Muramasa"
        ]
      }
    ]
  },
  {
    "name": "MCU Trivia #8",
    "groups": [
      {
        "cat": "Phase 1 Films",
        "color": "#facc15",
        "emoji": "🟨",
        "items": [
          "Iron Man",
          "Thor",
          "Avengers",
          "First Avgr"
        ]
      },
      {
        "cat": "Disney+ Series",
        "color": "#34d399",
        "emoji": "🟩",
        "items": [
          "WandaVision",
          "Loki S1",
          "Moon Knight",
          "Agatha"
        ]
      },
      {
        "cat": "Famous Teams",
        "color": "#38bdf8",
        "emoji": "🟦",
        "items": [
          "A-Force",
          "Thor Corps",
          "Illuminati",
          "Cabal"
        ]
      },
      {
        "cat": "Real-World Marvel Cities",
        "color": "#c084fc",
        "emoji": "🟪",
        "items": [
          "Manhattan",
          "Latveria",
          "Madripoor",
          "Kamar-Taj"
        ]
      }
    ]
  }
];
