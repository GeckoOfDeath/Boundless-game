import { RaceId, ReligionDoctrine } from './types';

export const RACE_FIRST_NAMES: Record<RaceId, string[]> = {
  human: [
    'Alden', 'Maren', 'Rowan', 'Caleb', 'Sera', 'Toby', 'Elena', 'Garrick', 'Nora', 'Julian',
    'Lyra', 'Bram', 'Fiona', 'Marcus', 'Clara', 'Damon', 'Iris', 'Owen', 'Tess', 'Victor',
    'Hanna', 'Felix', 'Mila', 'Arthur', 'Jude', 'Vera', 'Theo', 'Nadia', 'Leo', 'Freya',
  ],
  elf: [
    'Aelith', 'Sylvar', 'Lirael', 'Faelen', 'Thalia', 'Eryndor', 'Nymra', 'Calen', 'Vaelin', 'Sereia',
    'Orin', 'Ilyana', 'Taelor', 'Mirel', 'Aerin', 'Solis', 'Kaelen', 'Vaela', 'Lethar', 'Yavanna',
    'Elian', 'Caelia', 'Theron', 'Zirel', 'Haleth', 'Oriel',
  ],
  orc: [
    'Grom', 'Ursa', 'Krag', 'Mogak', 'Zug', 'Targa', 'Bruk', 'Vorg', 'Shaga', 'Drog',
    'Rakka', 'Thok', 'Korga', 'Narg', 'Hruk', 'Skar', 'Maza', 'Grish', 'Brug', 'Yaga',
    'Ogra', 'Kulk', 'Vexg', 'Torg', 'Druk', 'Rosh',
  ],
  dwarf: [
    'Borin', 'Helga', 'Thrain', 'Dagna', 'Kazak', 'Brum', 'Sigrid', 'Fundin', 'Marga', 'Torin',
    'Balin', 'Hilda', 'Grimm', 'Nori', 'Rurik', 'Katra', 'Durin', 'Astrid', 'Orik', 'Valka',
    'Hogar', 'Ingrid', 'Bram', 'Tove', 'Snorri', 'Runa',
  ],
};

export const CITY_PREFIX: Record<RaceId, string[]> = {
  human: ['Sun', 'High', 'Oak', 'River', 'Dawn', 'Bright', 'Gold', 'Silver', 'West', 'East', 'North', 'Harbor', 'Crown', 'New', 'Star'],
  elf: ['Sylva', 'Moon', 'Star', 'Leaf', 'Dew', 'Grove', 'Mist', 'Fae', 'Dawn', 'Lume', 'Whisper', 'Fern', 'Ever', 'Bloom'],
  orc: ['Iron', 'Red', 'Blood', 'Ash', 'Skull', 'Bone', 'Grim', 'War', 'Black', 'Crag', 'Fang', 'Storm', 'Rage', 'Gore'],
  dwarf: ['Stone', 'Deep', 'Iron', 'Gold', 'Anvil', 'Forge', 'Copper', 'Frost', 'Flint', 'Helm', 'Slate', 'Ore', 'Khaz', 'Hammer'],
};

export const CITY_SUFFIX: Record<RaceId, string[]> = {
  human: ['vale', 'haven', 'ford', 'wick', 'port', 'field', 'hold', 'bridge', 'march', 'ton', 'crest', 'gate', 'shire'],
  elf: ['glade', 'spire', 'veil', 'wood', 'brook', 'song', 'bower', 'dell', 'shade', 'glen', 'petal', 'bough'],
  orc: ['fang', 'rock', 'maw', 'pit', 'camp', 'scar', 'hold', 'ridge', 'keep', 'ash', 'tusk', 'gulch'],
  dwarf: ['hold', 'deep', 'forge', 'delve', 'hall', 'peak', 'crag', 'gate', 'vault', 'hearth', 'mine', 'ridge'],
};

export const KINGDOM_SUFFIX: Record<RaceId, string[]> = {
  human: ['Kingdom', 'Commonwealth', 'League', 'Dominion', 'Crown', 'Republic'],
  elf: ['Glade', 'Conclave', 'Covenant', 'Court', 'Sanctum', 'Alliance'],
  orc: ['Horde', 'Warchiefdom', 'Clanhold', 'Pact', 'Legion', 'Warband'],
  dwarf: ['Thane', 'Holdings', 'Guild', 'Kingdom', 'Compact', 'Citadel'],
};

export const RELIGION_NAMES: { name: string; symbol: string; doctrine: ReligionDoctrine; label: string }[] = [
  { name: 'Solar Covenant', symbol: '☀', doctrine: 'zealous', label: 'Zealous' },
  { name: 'Verdant Whisper', symbol: '♣', doctrine: 'eco_sacred', label: 'Eco-Sacred' },
  { name: 'Iron Oath', symbol: '⚔', doctrine: 'zealous', label: 'Militant' },
  { name: 'Archive of Stars', symbol: '★', doctrine: 'scholarly', label: 'Scholarly' },
  { name: 'Hearthmother', symbol: '♥', doctrine: 'vitality', label: 'Vitality' },
  { name: 'Silent Stone', symbol: '◆', doctrine: 'stoic', label: 'Stoic' },
  { name: 'Ashen Flame', symbol: '▲', doctrine: 'zealous', label: 'Zealous' },
  { name: 'Moss & Root', symbol: '✿', doctrine: 'eco_sacred', label: 'Eco-Sacred' },
  { name: 'First Ledger', symbol: '◈', doctrine: 'scholarly', label: 'Scholarly' },
  { name: 'Spring Chalice', symbol: '●', doctrine: 'vitality', label: 'Vitality' },
  { name: 'Chrome Gospel', symbol: '❖', doctrine: 'transhuman', label: 'Transhuman' },
  { name: 'Neon Choir', symbol: '◇', doctrine: 'transhuman', label: 'Transhuman' },
];

export const EARLY_DISEASES = [
  'Marsh Fever', 'Red Cough', 'Hollow Rot', 'Bone Chill', 'Black Pox', 'Spore Lung', 'Sweat Plague',
];

export const MODERN_DISEASES = [
  'Gray Flu', 'Smog Fever', 'Synth-Pox', 'Neuro-Rust', 'Chrome Rot', 'Optic Blight',
];

export const HERO_TITLES = [
  { title: 'Dawnbreaker', trait: 'Tactician' },
  { title: 'Plaguebane', trait: 'Healer' },
  { title: 'Skybuilder', trait: 'Architect' },
  { title: 'Iron Vanguard', trait: 'Vanguard' },
  { title: 'Star Sage', trait: 'Inventor' },
  { title: 'Storm General', trait: 'Strategist' },
  { title: 'Wildwarden', trait: 'Druid' },
  { title: 'Peacemaker', trait: 'Statesman' },
];

export const FAILURE_TITLES = [
  { title: 'Tax Bleeder', trait: 'Corrupt' },
  { title: 'Blunder Lord', trait: 'Foolish' },
  { title: 'Mad Alchemist', trait: 'Reckless' },
  { title: 'Hollow Zealot', trait: 'Fanatic' },
  { title: 'Ruin General', trait: 'Coward' },
  { title: 'Blight Broker', trait: 'Saboteur' },
  { title: 'Glitch Baron', trait: 'Rogue AI' },
];

export const LEADER_TRAITS = [
  'Shrewd', 'Cautious', 'Ambitious', 'Merciful', 'Ruthless', 'Pious', 'Curious', 'Greedy', 'Stoic', 'Erratic',
];

export const GENERAL_TRAITS = [
  'Tactician', 'Berserker', 'Fortifier', 'Siege Master', 'Flanker', 'Skirmisher', 'Coward', 'Veteran',
];

export const CASUS_BELLI = [
  'Border Dispute',
  'Ore & Resource Envy',
  'Religious Heresy',
  'Blood Grudge',
  'Imperial Expansion',
  'Trade Blockade',
  'Deforestation Anger',
  'Ideological Clash',
  'Corporate Takeover',
];

export const pick = <T,>(arr: T[], rand: () => number = Math.random): T => arr[Math.floor(rand() * arr.length)];

export function genCitizenName(race: RaceId, rand: () => number = Math.random): string {
  return pick(RACE_FIRST_NAMES[race], rand);
}

export function genCityName(race: RaceId, rand: () => number = Math.random): string {
  return `${pick(CITY_PREFIX[race], rand)}${pick(CITY_SUFFIX[race], rand)}`;
}

export function genKingdomName(race: RaceId, cityName: string, rand: () => number = Math.random): string {
  return `${cityName} ${pick(KINGDOM_SUFFIX[race], rand)}`;
}
