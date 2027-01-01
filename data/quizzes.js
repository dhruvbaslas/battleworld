// Battleworld v2.0 — Unified Trivia Hub, Fisher-Yates Shuffler, No-Repeat Queue & Procedural Atlas Generator
import { DOMAINS, DOMAIN_BY_ID } from './domains.js';
import { safeGetJSON, safeSetJSON } from '../core/state.js';

const SEEN_KEY = 'bw_quiz_seen_v2';
let _memSeenStore = {};
function loadSeenStore() {
  const fromLs = safeGetJSON(SEEN_KEY, null);
  return (fromLs && typeof fromLs === 'object') ? fromLs : _memSeenStore;
}
function saveSeenStore(store) {
  _memSeenStore = store;
  safeSetJSON(SEEN_KEY, store);
}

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
  },
  { "id": "m61", "diff": "casual", "q": "Who creates the original Battleworld in the 1984 Secret Wars comic?", "answer": "The Beyonder", "opts": ["The Beyonder", "Doctor Doom", "Galactus", "The Watcher"], "hint": "An omnipotent cosmic being from beyond the multiverse.", "exp": "The Beyonder assembled pieces of planets to pit heroes against villains." },
  { "id": "m62", "diff": "casual", "q": "What color is Doctor Doom’s armor as God Emperor on Battleworld?", "answer": "White", "opts": ["White", "Crimson", "Emerald", "Gold"], "hint": "A regal shift from his classic green and silver.", "exp": "God Emperor Doom wears white robes and armor over Castle Doom." },
  { "id": "m63", "diff": "casual", "q": "Which Spider-Hero leads Spider-Island’s resistance against the Spider Queen?", "answer": "Agent Venom", "opts": ["Agent Venom", "Miguel O’Hara", "Miles Morales", "Kaine"], "hint": "Flash Thompson bonded to a symbiote.", "exp": "Flash Thompson fights to free mutated citizens on Spider-Island." },
  { "id": "m64", "diff": "casual", "q": "Who founded the Bar Sinister domain using clone armies?", "answer": "Mister Sinister", "opts": ["Mister Sinister", "Baron Zemo", "MODOK", "Norman Osborn"], "hint": "Nathaniel Essex, obsessive geneticist.", "exp": "Mister Sinister governs Bar Sinister from his gilded estate." },
  { "id": "m65", "diff": "casual", "q": "Which cosmic metal powers Wakanda and Captain America’s shield?", "answer": "Vibranium", "opts": ["Vibranium", "Adamantium", "Uru", "Carbonadium"], "hint": "Absorbs kinetic energy.", "exp": "Vibranium arrived on Earth via a meteor in Wakanda." },
  { "id": "m66", "diff": "casual", "q": "What metal coats Wolverine’s skeleton in Old Man Logan’s Wastelands?", "answer": "Adamantium", "opts": ["Adamantium", "Vibranium", "Promethium", "Mysterium"], "hint": "Virtually indestructible alloy.", "exp": "Weapon X bonded Adamantium to Logan’s bones." },
  { "id": "m67", "diff": "casual", "q": "What mystical ore is Thor’s hammer Mjolnir forged from?", "answer": "Uru", "opts": ["Uru", "Vibranium", "Dargonite", "Ninth Metal"], "hint": "Forged in Nidavellir by dwarves.", "exp": "Uru metal holds enchantments like worthiness." },
  { "id": "m68", "diff": "casual", "q": "Who is the Baron of the Monarchy of M?", "answer": "Magneto", "opts": ["Magneto", "Charles Xavier", "Apocalypse", "Quicksilver"], "hint": "Master of Magnetism.", "exp": "House of M rules Genosha under Magneto." },
  { "id": "m69", "diff": "master", "q": "Which survivor’s life raft carried Reed Richards into 2015 Battleworld?", "answer": "Earth-616 Raft", "opts": ["Earth-616 Raft", "Time Sled", "Bifrost Ark", "Milano Pod"], "hint": "Built by the Future Foundation during the final incursion.", "exp": "Reed’s 616 life raft survived the multiverse collapse." },
  { "id": "m70", "diff": "master", "q": "Who piloted the rival villain life raft alongside Thanos?", "answer": "The Maker", "opts": ["The Maker", "Kang", "Modok", "Mandarin"], "hint": "Evil Reed Richards from Earth-1610.", "exp": "The Maker brought the Cabal into Doom’s world." },
  { "id": "m71", "diff": "casual", "q": "Which classic hero rules the Regency with a loving family?", "answer": "Peter Parker", "opts": ["Peter Parker", "Scott Lang", "Clint Barton", "Matt Murdock"], "hint": "Renew Your Vows features Annie May Parker.", "exp": "Spider-Man, Mary Jane, and Annie defend their neighborhood from Regent." },
  { "id": "m72", "diff": "casual", "q": "Who is the main antagonist draining hero powers in The Regency?", "answer": "Regent", "opts": ["Regent", "Kingpin", "Kraven", "Electro"], "hint": "Shares his name with the domain.", "exp": "Augustus Roman uses power-siphoning tech to rule The Regency." },
  { "id": "m73", "diff": "master", "q": "Which mutant sorceress governs Limbo after the Inferno crisis?", "answer": "Magik", "opts": ["Magik", "Scarlet Witch", "Agatha Harkness", "Polaris"], "hint": "Illyana Rasputin wields the Soulsword.", "exp": "Magik rules Limbo and anchors its demonic borders." },
  { "id": "m74", "diff": "casual", "q": "Which massive dinosaur roams The Savage Land alongside Devil Dinosaur?", "answer": "Ka-Zar’s Zabu", "opts": ["Ka-Zar’s Zabu", "Fin Fang Foom", "Groot", "Lockheed"], "hint": "A loyal sabertooth tiger.", "exp": "Zabu fights beside Ka-Zar in the hidden tropical basin." },
  { "id": "m75", "diff": "casual", "q": "Which group guards Battleworld’s southern quarantine from The Shield?", "answer": "Shield Garrison", "opts": ["Shield Garrison", "Novacorps", "X-Force", "Midnight Sons"], "hint": "Led by Commander Abigail Brand.", "exp": "Brand and Ben Grimm’s wall keep zombies and Ultron out." },
  { "id": "m76", "diff": "master", "q": "Which classic Fantastic Four hero was fused into The Shield wall itself?", "answer": "Ben Grimm", "opts": ["Ben Grimm", "Johnny Storm", "Reed Richards", "Silver Surfer"], "hint": "Doom turned him into stone across the entire continent.", "exp": "The Thing literally formed the physical wall until awakened." },
  { "id": "m77", "diff": "casual", "q": "Which bright flame hero served as Battleworld’s sun?", "answer": "Johnny Storm", "opts": ["Johnny Storm", "Sentry", "Sunfire", "Nova"], "hint": "The Human Torch.", "exp": "Doom placed Johnny Storm in the sky to illuminate Battleworld." },
  { "id": "m78", "diff": "casual", "q": "Who leads the Star-Spangled aerial squadron in Hala Field?", "answer": "Carol Danvers", "opts": ["Carol Danvers", "Monica Rambeau", "Sam Wilson", "Rhodes"], "hint": "Captain Marvel.", "exp": "Carol Corps patrols the skies above Hala Field." },
  { "id": "m79", "diff": "casual", "q": "Which AI watches over New York’s futuristic sector in 2099?", "answer": "Alchemax", "opts": ["Alchemax", "Roxxon", "Oscorp", "AIM"], "hint": "Megacorporation employing Miguel O’Hara.", "exp": "Alchemax rules the corporate skyline of Domain 2099." },
  { "id": "m80", "diff": "casual", "q": "Which Spider-Man swings through Domain 2099?", "answer": "Miguel O’Hara", "opts": ["Miguel O’Hara", "Ben Reilly", "Cindy Moon", "Pavitr Prabhakar"], "hint": "Wears a red-and-blue futuristic suit with talons.", "exp": "Miguel O’Hara defends Nueva York in 2099." },
  { "id": "m81", "diff": "master", "q": "Which western frontier domain has Steve Rogers as Sheriff?", "answer": "Valley of Doom", "opts": ["Valley of Doom", "Wastelands", "Killville", "New Mars"], "hint": "1872 Marvel cowboys and outlaws.", "exp": "Sheriff Steve Rogers keeps peace in Timely under Valley of Doom." },
  { "id": "m82", "diff": "casual", "q": "Which ancient martial arts tournament decides the ruler of K’un-Lun?", "answer": "Thirteen Chambers", "opts": ["Thirteen Chambers", "Contest of Champions", "Bloodsport", "Battle of Wits"], "hint": "Shang-Chi challenges Emperor Zheng Zu.", "exp": "Shang-Chi enters the deadly trials to overthrow his father." },
  { "id": "m83", "diff": "casual", "q": "In Loki Season 2, what massive structure holds branching timelines?", "answer": "Temporal Loom", "opts": ["Temporal Loom", "Bifrost Gate", "Cosmic Cube", "Quantum Tunnel"], "hint": "Loki eventually transforms it into a glowing green tree.", "exp": "Loki weaves the dying branches into Yggdrasil at the End of Time." },
  { "id": "m84", "diff": "casual", "q": "Who runs the Time Variance Authority archives in Loki?", "answer": "Ouroboros (OB)", "opts": ["Ouroboros (OB)", "Mobius", "B-15", "Casey"], "hint": "Ke Huy Quan’s cheerful tech genius.", "exp": "OB wrote the entire TVA guidebook." },
  { "id": "m85", "diff": "casual", "q": "What is Mobius’s dream hobby outside the TVA?", "answer": "Riding a jet ski", "opts": ["Riding a jet ski", "Flying planes", "Building robots", "Painting castles"], "hint": "He collects vintage magazines about it.", "exp": "Mobius longs to finally ride a jet ski on open water." },
  { "id": "m86", "diff": "master", "q": "Which domain is inspired by Marvel’s 1602 Elizabethan world?", "answer": "King James’ England", "opts": ["King James’ England", "Higher Avalon", "Weirdworld", "Arcadia"], "hint": "Witchbreed heroes hide from Inquisition hunters.", "exp": "Angela tracks rogue monsters across 1602-era England." },
  { "id": "m87", "diff": "casual", "q": "Which mutant school becomes a fortified battlefield in Westchester?", "answer": "Xavier’s Institute", "opts": ["Xavier’s Institute", "Avengers Tower", "Baxter Building", "Sanctum Sanctorum"], "hint": "Located in Salem Center, New York.", "exp": "X-Men ’92 defends mutants from Senator Kelly and Sentinels." },
  { "id": "m88", "diff": "master", "q": "Which domain is dominated by giant mutant-hunting Sentinels?", "answer": "Sentinel Territories", "opts": ["Sentinel Territories", "Mutopia", "Perfection", "Dystopia"], "hint": "Inspired by Days of Future Past.", "exp": "Master Mold manufactures giant Sentinels to patrol the ruins." },
  { "id": "m89", "diff": "casual", "q": "Who guides the cosmic heroes aboard Knowhere and New Xandar?", "answer": "Nova Prime", "opts": ["Nova Prime", "Star-Lord", "Yondu", "Mantis"], "hint": "Commands the Worldmind and Nova Force.", "exp": "The Nova Corps resists the Annihilation Wave from New Xandar." },
  { "id": "m90", "diff": "master", "q": "Which insectoid tyrant threatens New Xandar across the Void frontier?", "answer": "Annihilus", "opts": ["Annihilus", "Mephisto", "Knull", "Gorr"], "hint": "Wields the Cosmic Control Rod.", "exp": "Annihilus leads the Annihilation Wave out of the Negative Zone." },
  { "id": "m91", "diff": "casual", "q": "What glowing object houses the mystical wisdom of Agamotto?", "answer": "Eye of Agamotto", "opts": ["Eye of Agamotto", "Darkhold", "Nega-Bands", "Tesseract"], "hint": "Worn around Doctor Strange’s neck.", "exp": "It reveals truth and, in the MCU, held the Time Stone." },
  { "id": "m92", "diff": "casual", "q": "Which forbidden spellbook corrupts Wanda Maximoff?", "answer": "The Darkhold", "opts": ["The Darkhold", "Book of Vishanti", "Necronomicon", "Cask of Winters"], "hint": "The Book of the Damned.", "exp": "Chthon authored the Darkhold on Mount Wundagore." },
  { "id": "m93", "diff": "casual", "q": "Which team of alternate-universe leaders appeared in Multiverse of Madness?", "answer": "The Illuminati", "opts": ["The Illuminati", "The Defenders", "Alpha Flight", "The Eternals"], "hint": "Included Reed Richards, Professor X, and Peggy Carter.", "exp": "Earth-838’s Illuminati warned Doctor Strange about incursions." },
  { "id": "m94", "diff": "casual", "q": "What phenomenon happens when two Earths collide and destroy universes?", "answer": "An Incursion", "opts": ["An Incursion", "A Blip", "A Convergence", "A Snap"], "hint": "Core premise of Secret Wars and Battleworld.", "exp": "Incursions erase one or both colliding realities." },
  { "id": "m95", "diff": "master", "q": "Who founded the secret society ruling The City in Ultimate Marvel lore?", "answer": "The Maker", "opts": ["The Maker", "High Evolutionary", "Arnim Zola", "Mandarin"], "hint": "Children of Tomorrow live inside a time-accelerated dome.", "exp": "Inside The City, centuries pass while days pass outside." },
  { "id": "m96", "diff": "casual", "q": "Which domain is famously ruled by Arnim Zola and fascist armies?", "answer": "Hydra Empire", "opts": ["Hydra Empire", "Killville", "Warzone", "Apocalypse"], "hint": "Cut off one head, two more grow.", "exp": "Baron Zemo and Zola command Hydra’s mechanized legions." },
  { "id": "m97", "diff": "casual", "q": "Which hero trio leads the original 1984 Secret Wars comic battle?", "answer": "Avengers, X-Men & FF", "opts": ["Avengers, X-Men & FF", "Guardians & Eternals", "Defenders & Inhumans", "S.W.O.R.D. & Nova"], "hint": "Marvel’s three flagship classic teams.", "exp": "The Beyonder teleported them straight from Central Park." },
  { "id": "m98", "diff": "casual", "q": "Where did Spider-Man first get his black symbiote suit?", "answer": "1984 Battleworld", "opts": ["1984 Battleworld", "Queens Lab", "Titan", "Kamar-Taj"], "hint": "He stepped into a strange alien repair machine.", "exp": "Secret Wars #8 introduced the alien costume that became Venom." },
  { "id": "m99", "diff": "casual", "q": "Who famously stole the Beyonder’s power during the 1984 Secret Wars?", "answer": "Doctor Doom", "opts": ["Doctor Doom", "Magneto", "Ultron", "Loki"], "hint": "History repeated itself in 2015.", "exp": "Doom briefly seized godlike omnipotence in Secret Wars #10." },
  { "id": "m100", "diff": "master", "q": "Which duck detective solves noir cases in New Quack City?", "answer": "Howard the Human", "opts": ["Howard the Human", "Donald Duck", "Hit-Monkey", "Rocket"], "hint": "The only human in a city of talking birds.", "exp": "A clever role reversal parody of Howard the Duck." },
  { "id": "m101", "diff": "casual", "q": "Which Avengers film will adapt Secret Wars in the MCU?", "answer": "Avengers: Secret Wars", "opts": ["Avengers: Secret Wars", "Avengers: Endgame", "Avengers: Ultron", "Avengers: Kang"], "hint": "Follows Avengers: Doomsday.", "exp": "Secret Wars concludes the Multiverse Saga." },
  { "id": "m102", "diff": "casual", "q": "Which actor plays Victor von Doom in Avengers: Doomsday?", "answer": "Robert Downey Jr.", "opts": ["Robert Downey Jr.", "Mads Mikkelsen", "Cillian Murphy", "Hugh Jackman"], "hint": "A stunning MCU return in green and silver.", "exp": "Announced at San Diego Comic-Con 2024." },
  { "id": "m103", "diff": "casual", "q": "Which comic team is dubbed Marvel’s First Family?", "answer": "Fantastic Four", "opts": ["Fantastic Four", "The Avengers", "The X-Men", "The Eternals"], "hint": "Reed, Sue, Johnny, and Ben.", "exp": "Their rivalry with Doctor Doom anchors Secret Wars." },
  { "id": "m104", "diff": "master", "q": "Who is Valeria Richards’s godfather in Marvel Comics?", "answer": "Doctor Doom", "opts": ["Doctor Doom", "Tony Stark", "Namor", "Stephen Strange"], "hint": "She is the only one Doom never lies to.", "exp": "Doom even helped deliver Valeria and treasures her intellect." },
  { "id": "m105", "diff": "casual", "q": "Which realm contains every pruned hero and villain from Deadpool & Wolverine?", "answer": "The Void", "opts": ["The Void", "Quantumania", "Ta Lo", "Sakaar"], "hint": "Guarded by Alioth and Cassandra Nova.", "exp": "The Void sits at the End of Time." },
  { "id": "m106", "diff": "casual", "q": "Which golden warrior leads Higher Avalon’s knights?", "answer": "Captain Britain", "opts": ["Captain Britain", "Black Knight", "Thor", "Hyperion"], "hint": "Brian Braddock guards Otherworld.", "exp": "Higher Avalon blends medieval legend and multiverse law." },
  { "id": "m107", "diff": "master", "q": "What is the name of Black Knight’s cursed weapon?", "answer": "Ebony Blade", "opts": ["Ebony Blade", "Stormbreaker", "All-Black", "Grasscutter"], "hint": "Forged from a meteorite by Merlin.", "exp": "The Ebony Blade feeds on rage and bloodlust." },
  { "id": "m108", "diff": "casual", "q": "Who rules the city-state of Utopolis alongside Hyperion?", "answer": "Squadron Sinister", "opts": ["Squadron Sinister", "The Thunderbolts", "West Coast Avengers", "Alpha Flight"], "hint": "Dark counterparts to classic icons.", "exp": "Nighthawk, Warrior Woman, and Hyperion hold Utopolis." },
  { "id": "m109", "diff": "casual", "q": "Which green giant tribe battles across Greenland?", "answer": "Gamma Hulks", "opts": ["Gamma Hulks", "Skrulls", "Kree", "Frost Giants"], "hint": "Doc Green hunts Red King’s stronghold.", "exp": "Planet Hulk lore thrives inside Greenland." },
  { "id": "m110", "diff": "casual", "q": "Which city merges Civil War’s Iron and Blue factions into a frozen stalemate?", "answer": "The Warzone", "opts": ["The Warzone", "Killville", "New Mars", "Marville"], "hint": "President Stark vs General America.", "exp": "Miriam Sharpe’s assassination left both sides locked in conflict." },
  { "id": "m111", "diff": "master", "q": "Who rules Egyptia / Helios as a ruthless pharaoh?", "answer": "Khonshu / Moon Knight", "opts": ["Khonshu / Moon Knight", "En Sabah Nur", "Doctor Doom", "Namor"], "hint": "Sun-baked pyramids ruled under a moon god.", "exp": "Helios blends ancient Egyptian myth with mutant slaves." },
  { "id": "m112", "diff": "casual", "q": "Which cosmic weapon lets Thanos erase half of life in Infinity War?", "answer": "Infinity Gauntlet", "opts": ["Infinity Gauntlet", "Ultimate Nullifier", "Cosmic Cube", "Amulet of Pazuzu"], "hint": "Holds six Infinity Stones.", "exp": "Also briefly wielded by Black Panther against God Emperor Doom." },
  { "id": "m113", "diff": "master", "q": "Which hero wields an Infinity Gauntlet against Doom in Secret Wars (2015)?", "answer": "Black Panther", "opts": ["Black Panther", "Iron Man", "Doctor Strange", "Captain Marvel"], "hint": "King T’Challa saved it from the Isle of Agamotto.", "exp": "T’Challa buys Reed time in Castle Doom’s final clash." },
  { "id": "m114", "diff": "casual", "q": "Which ancient villain leads the Four Horsemen in Domain Apocalypse?", "answer": "En Sabah Nur", "opts": ["En Sabah Nur", "Magneto", "Omega Red", "Stryfe"], "hint": "Better known as Apocalypse.", "exp": "Survival of the fittest rules his citadel." },
  { "id": "m115", "diff": "casual", "q": "Which island hosts Baron She-Hulk’s peaceful nation of heroes?", "answer": "Arcadia", "opts": ["Arcadia", "Genosha", "Krakoa", "Attilan"], "hint": "Home base of A-Force.", "exp": "Nico Minoru and Singularity help protect Arcadia." },
  { "id": "m116", "diff": "casual", "q": "Which childlike cosmic entity fell into Arcadia from the stars?", "answer": "Singularity", "opts": ["Singularity", "Franklin Richards", "America Chavez", "Layla"], "hint": "Her body looks like a pocket galaxy.", "exp": "Singularity unites the A-Force heroes." },
  { "id": "m117", "diff": "master", "q": "Who serves as Sheriff Strange’s loyal ally protecting the Raft survivors?", "answer": "Wong", "opts": ["Wong", "Mordo", "Rintrah", "Dormammu"], "hint": "Keeper of Kamar-Taj’s library.", "exp": "Strange quietly helps survivors hide before Doom finds out." },
  { "id": "m118", "diff": "casual", "q": "Which domain turns iconic X-Men and Avengers into bickering kids?", "answer": "Marville", "opts": ["Marville", "Arcadia", "Mutopia", "New Quack City"], "hint": "Home to Kid Iron Man and Kid Cyclops.", "exp": "Inspired by Skottie Young’s Giant-Size Little Marvel." },
  { "id": "m119", "diff": "casual", "q": "Which time-traveling conqueror built Chronopolis?", "answer": "Kang the Conqueror", "opts": ["Kang the Conqueror", "Doctor Doom", "Reed Richards", "Thanos"], "hint": "Master of every century at once.", "exp": "Chronopolis stitches eras together outside normal time." },
  { "id": "m120", "diff": "casual", "q": "Which hero famously rebuilds the multiverse alongside Molecule Man at the end?", "answer": "Reed Richards", "opts": ["Reed Richards", "Tony Stark", "Stephen Strange", "Carol Danvers"], "hint": "Mister Fantastic defeats Doom by winning Owen’s trust.", "exp": "Reed, Sue, Franklin, and Valeria begin restoring realities." },
  { "id": "m121", "diff": "master", "q": "Which island-prison-turned-realm is filled with assassins and MODOK?", "answer": "Killville", "opts": ["Killville", "Dystopia", "Deadlands", "Bar Sinister"], "hint": "Bullseye hunts bounties across its neon skyline.", "exp": "Only killers survive in Killville." },
  { "id": "m122", "diff": "casual", "q": "Which desert domain traps Old Man Logan alongside Red Skull’s trophies?", "answer": "The Wastelands", "opts": ["The Wastelands", "New Mars", "Greenland", "Perfection"], "hint": "Villains teamed up and defeated nearly every hero.", "exp": "Logan lives quietly until Hawkeye asks for one final ride." }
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
    // 6. Biome question (all domains -> 44 Qs)
    const biomes = domains.map(x => x.biome).filter(Boolean);
    const bioWrong = pickDistractors(biomes, d.biome, 3, idx + 31);
    if (d.biome && bioWrong.length === 3) {
      out.push({
        id: `pa-bio-${d.id}`, diff: 'casual',
        q: `What primary biome covers #${d.num} ${d.name}?`,
        answer: d.biome, opts: [d.biome, ...bioWrong],
        hint: `Region belt: ${d.regionBelt}.`,
        exp: `${d.name} features a ${d.biome} landscape.`
      });
    }
    // 7. Region Belt question (half the domains -> 22 Qs)
    const belts = domains.map(x => x.regionBelt).filter(Boolean);
    const beltWrong = pickDistractors(belts, d.regionBelt, 3, idx + 41);
    if (idx % 2 === 1 && d.regionBelt && beltWrong.length === 3) {
      out.push({
        id: `pa-belt-${d.id}`, diff: 'master',
        q: `Which geographic belt contains #${d.num} ${d.name}?`,
        answer: d.regionBelt, opts: [d.regionBelt, ...beltWrong],
        hint: `Zone: ${d.zone}.`,
        exp: `${d.name} is located in the ${d.regionBelt} region.`
      });
    }
    // 8. Reverse Baron -> Domain (all domains -> 44 Qs)
    const domWrong = pickDistractors(names, d.name, 3, idx + 53);
    if (d.baron && domWrong.length === 3) {
      out.push({
        id: `pa-revb-${d.id}`, diff: 'master',
        q: `${d.baron} rules over which Battleworld realm?`,
        answer: d.name, opts: [d.name, ...domWrong],
        hint: `Title: ${d.baronTitle}.`,
        exp: `${d.baron} governs #${d.num} ${d.name}.`
      });
    }
  });
  return out;
}

export const INTEL_WORLD_BANK = generateProceduralAtlasBank(DOMAINS);

// Short <= 90 char questions for Phase 3 War Room 5-second Overcharge trivia
export const OVERCHARGE_POOL = [...INTEL_MARVEL_BANK, ...INTEL_WORLD_BANK]
  .filter(q => q.q.length <= 90 && q.opts.length === 4);

// Curated draw weighting so World Atlas rounds lead with rich landmarks & geography instead of repetitive fill-in-the-blank spam
function prioritizeCuratedPool(track, pool, rng) {
  if (track !== 'world') return shuffleArray(pool, rng);
  const tier1 = []; // Hand-authored world landmarks + Earth twin/country/neighbor/shield Qs
  const tier2 = []; // Procedural biome / belt / baron Qs
  for (const q of pool) {
    if (q.id.startsWith('w') || q.id.startsWith('pa-ctry-') || q.id.startsWith('pa-twin-') || q.id.startsWith('pa-nbr-') || q.id.startsWith('pa-shld-')) {
      tier1.push(q);
    } else {
      tier2.push(q);
    }
  }
  return [...shuffleArray(tier1, rng), ...shuffleArray(tier2, rng)];
}

export function getCuratedQuizMix(track = 'intel', count = 5, rng = Math.random) {
  return drawNextQuestions(track, count, rng);
}

// No-Repeat Question Queue persisted in localStorage
export function drawNextQuestions(track, count = 5, rng = Math.random) {
  const bank = track === 'world' ? INTEL_WORLD_BANK : (track === 'overcharge' ? OVERCHARGE_POOL : INTEL_MARVEL_BANK);
  const store = loadSeenStore();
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
    const ordered = prioritizeCuratedPool(track, pool, rng);
    const need = count - picked.length;
    const take = ordered.slice(0, need);
    take.forEach(q => {
      picked.push(q);
      seenSet.add(q.id);
      entry.lastId = q.id;
    });
    pool = bank.filter(q => !seenSet.has(q.id) && !picked.some(p => p.id === q.id));
  }
  store[track] = { seen: [...seenSet], lastId: entry.lastId };
  saveSeenStore(store);
  return picked.map(q => shuffleOptions(q, rng));
}

// Cross-device Seen-ID sync helpers (merged with D1 citizens.seen_quiz_ids_json)
export function exportSeenQuizIds() {
  const store = loadSeenStore();
  return {
    intel: Array.isArray(store.intel?.seen) ? store.intel.seen.slice(-200) : [],
    world: Array.isArray(store.world?.seen) ? store.world.seen.slice(-320) : [],
    overcharge: Array.isArray(store.overcharge?.seen) ? store.overcharge.seen.slice(-150) : [],
  };
}

export function mergeSeenQuizIds(remote = {}) {
  if (!remote || typeof remote !== 'object') return;
  const store = loadSeenStore();
  for (const track of ['intel', 'world', 'overcharge']) {
    const loc = Array.isArray(store[track]?.seen) ? store[track].seen : [];
    const rem = Array.isArray(remote[track]) ? remote[track] : [];
    const merged = [...new Set([...loc, ...rem])].slice(-320);
    store[track] = { seen: merged, lastId: store[track]?.lastId || null };
  }
  saveSeenStore(store);
}

export function getSeenProgress(track) {
  const bank = track === 'world' ? INTEL_WORLD_BANK : (track === 'overcharge' ? OVERCHARGE_POOL : INTEL_MARVEL_BANK);
  const store = loadSeenStore();
  const seen = new Set(store[track]?.seen || []);
  return { seenCount: bank.filter(q => seen.has(q.id)).length, total: bank.length };
}

export const DAILY_DILEMMAS = [
  { id:'d1', title:'Rift at The Shield Wall', scenario:'A breach opens at 32°S. Thor Corps demands you reinforce the wall, while civilians beg for escape tunnels.', opts:[{k:'A',label:'Reinforce The Shield Wall',outcome:'The line holds! +50 Iso-8 & Shield respect.',loyalty:10,split:58},{k:'B',label:'Open Smuggler Tunnels',outcome:'Civilians reach safety! +50 Iso-8 & Rebel trust.',loyalty:-10,split:42}] },
  { id:'d2', title:'Stolen Cosmic Shard', scenario:'You recover a glowing Iso-8 shard outside Technopolis. Report it to Baron Stark or hide it for the Resistance?', opts:[{k:'A',label:'Hand to Baron Stark',outcome:'Armor defenses upgraded! +50 Iso-8.',loyalty:12,split:46},{k:'B',label:'Stash for the Raft',outcome:'Secret resistance boosted! +50 Iso-8.',loyalty:-12,split:54}] },
  { id:'d3', title:'Sheriff Strange’s Summons', scenario:'Strange asks you to investigate a banned pre-Battleworld artifact inside Higher Avalon.', opts:[{k:'A',label:'Deliver it to Doomstadt',outcome:'Court prestige rises! +50 Iso-8.',loyalty:10,split:39},{k:'B',label:'Keep it Hidden with Strange',outcome:'Hidden truth preserved! +50 Iso-8.',loyalty:-10,split:61}] },
  { id:'d4', title:'Rogue Sentinel Core', scenario:'A downed Sentinel near Westchester still broadcasts SOS signals. Salvage its tech or wipe the tracker?', opts:[{k:'A',label:'Salvage the Core',outcome:'Armory boosted! +50 Iso-8.',loyalty:8,split:52},{k:'B',label:'Wipe the Tracker',outcome:'Mutants stay hidden! +50 Iso-8.',loyalty:-8,split:48}] },
  { id:'d5', title:'Midnight Train to Doomgard', scenario:'An unmarked Bifrost carriage carries banned books from pre-Incursion Earth. Inspect or wave it through?', opts:[{k:'A',label:'Inspect the Cargo',outcome:'Thor Corps commends you! +50 Iso-8.',loyalty:12,split:41},{k:'B',label:'Wave It Through',outcome:'Lost history survives! +50 Iso-8.',loyalty:-10,split:59}] },
  { id:'d6', title:'Spider-Island Cure', scenario:'You found one vial of serum in Arachnia. Share it with Baron Noir’s guards or smuggle it to civilians?', opts:[{k:'A',label:'Supply the Guards',outcome:'Order restored fast! +50 Iso-8.',loyalty:8,split:44},{k:'B',label:'Give to Civilians',outcome:'Streets rally behind you! +50 Iso-8.',loyalty:-12,split:56}] },
  { id:'d7', title:'Weirdworld Portal', scenario:'A swirling green portal offers a shortcut straight past Doom’s checkpoints. Risk the jump or take the safe road?', opts:[{k:'A',label:'Take the Portal',outcome:'Arrived hours early! +50 Iso-8.',loyalty:-6,split:64},{k:'B',label:'Patrol the Safe Road',outcome:'Zero anomalies triggered! +50 Iso-8.',loyalty:6,split:36}] },
  { id:'d8', title:'Hala Field Ration Drop', scenario:'Storm winds blow supply crates toward Greenland’s border. Call in Carol Corps or drop them to hungry tribes?', opts:[{k:'A',label:'Alert Carol Corps',outcome:'Supply line secured! +50 Iso-8.',loyalty:10,split:43},{k:'B',label:'Drop to the Tribes',outcome:'Gamma allies thank you! +50 Iso-8.',loyalty:-8,split:57}] },
  { id:'d9', title:'Black Market Vibranium', scenario:'A merchant in Killville offers cheap Vibranium plates for your armor. Buy or report the smuggler?', opts:[{k:'A',label:'Buy the Plates',outcome:'Armor reinforced! +50 Iso-8.',loyalty:-8,split:68},{k:'B',label:'Report to Garrison',outcome:'Bounty collected! +50 Iso-8.',loyalty:12,split:32}] },
  { id:'d10', title:'Echoes of Earth-616', scenario:'An old radio in Manhattan picks up music from before Battleworld. Broadcast it city-wide or silence it?', opts:[{k:'A',label:'Broadcast the Signal',outcome:'Hope spreads across roofs! +50 Iso-8.',loyalty:-12,split:71},{k:'B',label:'Keep Frequency Quiet',outcome:'Doom’s sensors miss you! +50 Iso-8.',loyalty:8,split:29}] },
  { id:'d11', title:'Ultron Drone Defector', scenario:'One Perfection drone asks for sanctuary, claiming it hates Ultron. Trust it or disassemble it?', opts:[{k:'A',label:'Grant Sanctuary',outcome:'Shared enemy blueprints! +50 Iso-8.',loyalty:-6,split:53},{k:'B',label:'Disassemble It',outcome:'Clean scrap recovered! +50 Iso-8.',loyalty:8,split:47}] },
  { id:'d12', title:'Arcadia Lighthouse', scenario:'A rogue wave threatens Arcadia’s coast. Power the sea wall or rescue ships stranded offshore?', opts:[{k:'A',label:'Power the Sea Wall',outcome:'Harbor intact! +50 Iso-8.',loyalty:6,split:49},{k:'B',label:'Rescue the Ships',outcome:'Crews cheer A-Force! +50 Iso-8.',loyalty:-6,split:51}] },
  { id:'d13', title:'Molecule Man’s Burger', scenario:'A mysterious hermit asks for your last ration burger in exchange for a glowing secret. Trade or keep it?', opts:[{k:'A',label:'Share the Burger',outcome:'He winks and gives cosmic dust! +50 Iso-8.',loyalty:-4,split:78},{k:'B',label:'Keep Your Ration',outcome:'Full stamina preserved! +50 Iso-8.',loyalty:4,split:22}] },
  { id:'d14', title:'Warzone Truce', scenario:'Both Stark and Rogers call a 1-hour ceasefire to clear rubble. Join Stark’s engineers or Cap’s medics?', opts:[{k:'A',label:'Stark’s Engineers',outcome:'Power grid online! +50 Iso-8.',loyalty:8,split:47},{k:'B',label:'Cap’s Medics',outcome:'Dozens saved! +50 Iso-8.',loyalty:-8,split:53}] },
  { id:'d15', title:'Bar Sinister Invitation', scenario:'Mister Sinister invites you to a gala promising rare DNA boosts. Accept or tip off A-Force?', opts:[{k:'A',label:'Attend in Disguise',outcome:'Stole his cipher notes! +50 Iso-8.',loyalty:-6,split:62},{k:'B',label:'Alert A-Force',outcome:'Ambush thwarted! +50 Iso-8.',loyalty:10,split:38}] },
  { id:'d16', title:'The Void Lighthouse', scenario:'Alioth’s shadow sweeps overhead in The Void. Hide inside an old bunker or distract it with a flare?', opts:[{k:'A',label:'Use the Flare',outcome:'Squad escaped cleanly! +50 Iso-8.',loyalty:-6,split:55},{k:'B',label:'Hold Still in Bunker',outcome:'Unseen and safe! +50 Iso-8.',loyalty:6,split:45}] },
  { id:'d17', title:'K’un-Lun Scroll', scenario:'A torn scroll reveals a forgotten counter-strike technique. Share with your faction or sell to Chronopolis?', opts:[{k:'A',label:'Share with Faction',outcome:'Team morale soared! +50 Iso-8.',loyalty:10,split:69},{k:'B',label:'Trade to Chronopolis',outcome:'Bonus intel secured! +50 Iso-8.',loyalty:-8,split:31}] },
  { id:'d18', title:'Chronopolis Loop', scenario:'Kang’s clock slips back 10 minutes. Fix the anchor for stability or grab duplicate supply crates?', opts:[{k:'A',label:'Fix the Anchor',outcome:'Timeline stabilized! +50 Iso-8.',loyalty:12,split:42},{k:'B',label:'Grab the Crates',outcome:'Extra Iso-8 pocketed! +50 Iso-8.',loyalty:-10,split:58}] },
  { id:'d19', title:'New Xandar Signal', scenario:'Nova Prime requests shields to deflect an asteroid shower. Lend your energy core or fortify your home?', opts:[{k:'A',label:'Help New Xandar',outcome:'Nova Corps owes you! +50 Iso-8.',loyalty:10,split:63},{k:'B',label:'Fortify Home Base',outcome:'Walls held spotless! +50 Iso-8.',loyalty:-4,split:37}] },
  { id:'d20', title:'King James’ Witchbreed', scenario:'A young sorcerer hides from Witch Hunters in York. Shelter them or redirect the patrol?', opts:[{k:'A',label:'Shelter Them',outcome:'A new mystic ally joins! +50 Iso-8.',loyalty:-8,split:60},{k:'B',label:'Redirect Patrol',outcome:'Quiet escape achieved! +50 Iso-8.',loyalty:8,split:40}] },
  { id:'d21', title:'Savage Land Stampede', scenario:'Startled raptors thunder toward a research camp. Fire warning flares or open the canyon gate?', opts:[{k:'A',label:'Fire Warning Flares',outcome:'Herd turned safely! +50 Iso-8.',loyalty:6,split:54},{k:'B',label:'Open Canyon Gate',outcome:'Camp completely clear! +50 Iso-8.',loyalty:-4,split:46}] }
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
  },
  {
    "name": "Battleworld Biomes #9",
    "groups": [
      { "cat": "Wasteland Realms", "color": "#facc15", "emoji": "🟨", "items": ["Dystopia", "Perfection", "Deadlands", "Wastelands"] },
      { "cat": "Mystic Domains", "color": "#34d399", "emoji": "🟩", "items": ["Weirdworld", "Limbo", "Agamotto", "Kun-Lun"] },
      { "cat": "High-Tech Cities", "color": "#38bdf8", "emoji": "🟦", "items": ["Technopolis", "2099", "The City", "Utopolis"] },
      { "cat": "Spider Realms", "color": "#c084fc", "emoji": "🟪", "items": ["Arachnia", "Regency", "Spider-Isl", "Manhattan"] }
    ]
  },
  {
    "name": "Avengers: Doomsday #10",
    "groups": [
      { "cat": "Fantastic Four", "color": "#facc15", "emoji": "🟨", "items": ["Reed", "Sue", "Johnny", "Ben"] },
      { "cat": "Doomstadt Court", "color": "#34d399", "emoji": "🟩", "items": ["Doom", "Valeria", "Strange", "Owen"] },
      { "cat": "New Avengers", "color": "#38bdf8", "emoji": "🟦", "items": ["Sam", "Carol", "Shang-Chi", "Shuri"] },
      { "cat": "Multiverse Villains", "color": "#c084fc", "emoji": "🟪", "items": ["Kang", "Alioth", "Cassandra", "Ultron"] }
    ]
  },
  {
    "name": "Cosmic Powerhouses #11",
    "groups": [
      { "cat": "Heralds & Riders", "color": "#facc15", "emoji": "🟨", "items": ["Surfer", "Terrax", "Firelord", "Nova"] },
      { "cat": "Guardians", "color": "#34d399", "emoji": "🟩", "items": ["Quill", "Gamora", "Rocket", "Groot"] },
      { "cat": "Godlike Entities", "color": "#38bdf8", "emoji": "🟦", "items": ["Beyonder", "Galactus", "Eternity", "Watcher"] },
      { "cat": "Alien Empires", "color": "#c084fc", "emoji": "🟪", "items": ["Kree", "Skrull", "Shi’ar", "Xandar"] }
    ]
  },
  {
    "name": "Secret Identities #12",
    "groups": [
      { "cat": "Named Peter/Miles/Miguel", "color": "#facc15", "emoji": "🟨", "items": ["Classic", "Ultimate", "2099", "Noir"] },
      { "cat": "Hulk Variants", "color": "#34d399", "emoji": "🟩", "items": ["Maestro", "Doc Green", "Red King", "She-Hulk"] },
      { "cat": "Captain Titles", "color": "#38bdf8", "emoji": "🟦", "items": ["America", "Marvel", "Britain", "Carter"] },
      { "cat": "Doctor Titles", "color": "#c084fc", "emoji": "🟪", "items": ["Doom", "Strange", "Octopus", "Voodoo"] }
    ]
  }
];

const PROCEDURAL_CONN_POOLS = [
  { cat: 'Desert Realms', items: () => DOMAINS.filter(d => d.biome === 'desert').map(d => d.name.replace(/^The /, '')) },
  { cat: 'Alpine Realms', items: () => DOMAINS.filter(d => d.biome === 'alpine').map(d => d.name.replace(/^The /, '')) },
  { cat: 'Urban Realms', items: () => DOMAINS.filter(d => d.biome === 'urban').map(d => d.name.replace(/^The /, '')) },
  { cat: 'Gamma / Volcanic', items: () => DOMAINS.filter(d => d.biome === 'gamma').map(d => d.name.replace(/^The /, '')) },
  { cat: 'MCU-Featured Realms', items: () => DOMAINS.filter(d => d.source === 'MCU').map(d => d.name.replace(/^The /, '')) },
  { cat: 'Tech Affinity Domains', items: () => DOMAINS.filter(d => d.affinity === 'tech').map(d => d.name.replace(/^The /, '')) },
  { cat: 'Mystic Affinity Domains', items: () => DOMAINS.filter(d => d.affinity === 'mystic').map(d => d.name.replace(/^The /, '')) },
  { cat: 'North Zone Realms', items: () => DOMAINS.filter(d => d.zone === 'North').map(d => d.name.replace(/^The /, '')) },
  { cat: 'Island Realms', items: () => DOMAINS.filter(d => d.zone === 'Island').map(d => d.name.replace(/^The /, '')) },
  { cat: 'Exile / Border Realms', items: () => DOMAINS.filter(d => d.zone === 'Exile' || d.zone === 'Border').map(d => d.name.replace(/^The /, '')) },
  { cat: 'Earth Twins in USA', items: () => DOMAINS.filter(d => d.country === 'USA').map(d => d.realWorldTwin.split(',')[0].trim()) },
  { cat: 'Real-World Landmarks', items: () => DOMAINS.map(d => d.realWorldTwin.split(',')[0].trim()) },
];

export function getConnectionsPuzzle(dayKey = '2026-12-31', idx = null) {
  const daySeed = String(dayKey || '2026-12-31').split('-').reduce((a, b) => (a * 31 + (parseInt(b, 10) || 0)) >>> 0, 7);
  const totalCount = CONNECTIONS_PUZZLES.length + 12;
  const pIdx = idx === null ? (daySeed % totalCount) : (((Number(idx) || 0) % totalCount) + totalCount) % totalCount;
  if (pIdx < CONNECTIONS_PUZZLES.length) return CONNECTIONS_PUZZLES[pIdx];

  const genIdx = pIdx - CONNECTIONS_PUZZLES.length;
  const seed = (daySeed + genIdx * 97) >>> 0;
  const colors = [
    { color: '#facc15', emoji: '🟨' },
    { color: '#34d399', emoji: '🟩' },
    { color: '#38bdf8', emoji: '🟦' },
    { color: '#c084fc', emoji: '🟪' },
  ];

  // 6 disjoint attribute schemas (zero cross-group overlap) × 2 non-overlapping slice offsets = 12 distinct procedural grids
  const twinName = d => String(d.realWorldTwin || '').split(',')[0].trim();
  const presets = [
    [
      { cat: 'Desert Realms', pool: DOMAINS.filter(d => d.biome === 'desert').map(d => d.name) },
      { cat: 'Alpine Realms', pool: DOMAINS.filter(d => d.biome === 'alpine').map(d => d.name) },
      { cat: 'Urban Realms', pool: DOMAINS.filter(d => d.biome === 'urban').map(d => d.name) },
      { cat: 'Gamma Realms', pool: DOMAINS.filter(d => d.biome === 'gamma').map(d => d.name) },
    ],
    [
      { cat: 'Mystic Affinity', pool: DOMAINS.filter(d => d.affinity === 'mystic').map(d => d.name) },
      { cat: 'Tech Affinity', pool: DOMAINS.filter(d => d.affinity === 'tech').map(d => d.name) },
      { cat: 'Cosmic · North Zone', pool: DOMAINS.filter(d => d.affinity === 'cosmic' && d.zone === 'North').map(d => d.name) },
      { cat: 'Cosmic · South & Islands', pool: DOMAINS.filter(d => d.affinity === 'cosmic' && d.zone !== 'North').map(d => d.name) },
    ],
    [
      { cat: 'Threat 1–2 Realms', pool: DOMAINS.filter(d => d.threat <= 2).map(d => d.name) },
      { cat: 'Threat 3 Realms', pool: DOMAINS.filter(d => d.threat === 3).map(d => d.name) },
      { cat: 'Threat 4 Realms', pool: DOMAINS.filter(d => d.threat === 4).map(d => d.name) },
      { cat: 'Threat 5 Realms', pool: DOMAINS.filter(d => d.threat === 5).map(d => d.name) },
    ],
    [
      { cat: 'North Zone Realms', pool: DOMAINS.filter(d => d.zone === 'North').map(d => d.name) },
      { cat: 'Central Zone Realms', pool: DOMAINS.filter(d => d.zone === 'Central').map(d => d.name) },
      { cat: 'Island Zone Realms', pool: DOMAINS.filter(d => d.zone === 'Island').map(d => d.name) },
      { cat: 'Exile & Border Realms', pool: DOMAINS.filter(d => d.zone === 'Exile' || d.zone === 'Border').map(d => d.name) },
    ],
    [
      { cat: 'Desert Earth Twins', pool: DOMAINS.filter(d => d.biome === 'desert').map(twinName) },
      { cat: 'Alpine Earth Twins', pool: DOMAINS.filter(d => d.biome === 'alpine').map(twinName) },
      { cat: 'Urban Earth Twins', pool: DOMAINS.filter(d => d.biome === 'urban').map(twinName) },
      { cat: 'Gamma Earth Twins', pool: DOMAINS.filter(d => d.biome === 'gamma').map(twinName) },
    ],
    [
      { cat: 'Threat 1–2 Twins', pool: DOMAINS.filter(d => d.threat <= 2).map(twinName) },
      { cat: 'Threat 3 Twins', pool: DOMAINS.filter(d => d.threat === 3).map(twinName) },
      { cat: 'Threat 4 Twins', pool: DOMAINS.filter(d => d.threat === 4).map(twinName) },
      { cat: 'Threat 5 Twins', pool: DOMAINS.filter(d => d.threat === 5).map(twinName) },
    ],
  ];

  const baseSet = presets[genIdx % presets.length];
  const cycleShift = Math.floor(genIdx / presets.length) * 4;
  const used = new Set();
  const groups = baseSet.map((g, gi) => {
    const cleanPool = [...new Set(g.pool)].filter(it => it && !used.has(it));
    const offset = ((seed % Math.max(1, cleanPool.length)) + cycleShift) % Math.max(1, cleanPool.length);
    const items = [];
    for (let k = 0; k < cleanPool.length && items.length < 4; k++) {
      const cand = cleanPool[(offset + k) % cleanPool.length];
      if (!used.has(cand)) { used.add(cand); items.push(cand); }
    }
    return { cat: g.cat, color: colors[gi].color, emoji: colors[gi].emoji, items };
  });

  // Fallback to static if any group has < 4 items
  if (groups.some(g => g.items.length < 4) || new Set(groups.flatMap(g => g.items)).size !== 16) {
    return CONNECTIONS_PUZZLES[pIdx % CONNECTIONS_PUZZLES.length];
  }
  return { name: `Atlas Grid #${pIdx + 1}`, groups };
}
