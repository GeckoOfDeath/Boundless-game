export const WORLD_W = 340;
export const WORLD_H = 240;
export const TILE_PX = 16;

export enum Biome {
  DEEP_WATER = 0,
  SHALLOW_WATER = 1,
  SAND = 2,
  PLAINS = 3,
  FOREST_FLOOR = 4,
  HILLS = 5,
  MOUNTAIN = 6,
  SNOW = 7,
  DESERT = 8,
  SWAMP = 9,
  WASTELAND = 10,
}

export type RaceId = 'human' | 'elf' | 'orc' | 'dwarf';

export type EraId = 0 | 1 | 2 | 3 | 4 | 5;

export interface EraDef {
  id: EraId;
  name: string;
  shortName: string;
  techRequired: number;
  baseLifespan: number;
  mortalityMult: number;
  weaponPower: number;
  defenseMult: number;
  deforestationRate: number;
  pollutionRate: number;
  cityLabel: [string, string, string, string]; // camp, town, city, metropolis
  accentColor: string;
}

export const ERAS: EraDef[] = [
  {
    id: 0,
    name: 'Paleolithic',
    shortName: 'Cave Age',
    techRequired: 0,
    baseLifespan: 34,
    mortalityMult: 1.9,
    weaponPower: 4,
    defenseMult: 1.0,
    deforestationRate: 0.14,
    pollutionRate: 0,
    cityLabel: ['Cave Camp', 'Tribal Band', 'Great Camp', 'High Hearth'],
    accentColor: '#c9a66b',
  },
  {
    id: 1,
    name: 'Bronze Age',
    shortName: 'Bronze',
    techRequired: 360,
    baseLifespan: 46,
    mortalityMult: 1.4,
    weaponPower: 8,
    defenseMult: 1.15,
    deforestationRate: 0.38,
    pollutionRate: 0.04,
    cityLabel: ['Hamlet', 'Village', 'Market Town', 'Bronze Citadel'],
    accentColor: '#e08b4f',
  },
  {
    id: 2,
    name: 'Medieval',
    shortName: 'Medieval',
    techRequired: 1200,
    baseLifespan: 58,
    mortalityMult: 1.1,
    weaponPower: 14,
    defenseMult: 1.38,
    deforestationRate: 0.72,
    pollutionRate: 0.1,
    cityLabel: ['Shire', 'Barony', 'Walled City', 'Grand Capital'],
    accentColor: '#9fb4d6',
  },
  {
    id: 3,
    name: 'Industrial',
    shortName: 'Industrial',
    techRequired: 3100,
    baseLifespan: 67,
    mortalityMult: 0.85,
    weaponPower: 22,
    defenseMult: 1.55,
    deforestationRate: 1.25,
    pollutionRate: 0.38,
    cityLabel: ['Rail Depot', 'Mill Town', 'Industrial City', 'Iron Metropolis'],
    accentColor: '#b58d6b',
  },
  {
    id: 4,
    name: 'Modern Age',
    shortName: 'Modern',
    techRequired: 6600,
    baseLifespan: 86,
    mortalityMult: 0.45,
    weaponPower: 36,
    defenseMult: 1.75,
    deforestationRate: 1.05,
    pollutionRate: 0.32,
    cityLabel: ['Township', 'Suburb', 'Metro Area', 'Megacity'],
    accentColor: '#56c2f5',
  },
  {
    id: 5,
    name: 'Cyberpunk 2077',
    shortName: 'Cyber 2077',
    techRequired: 13200,
    baseLifespan: 138,
    mortalityMult: 0.22,
    weaponPower: 58,
    defenseMult: 2.1,
    deforestationRate: 0.65,
    pollutionRate: 0.26,
    cityLabel: ['Data Node', 'Neon Ward', 'Mega Sprawl', 'Arcology'],
    accentColor: '#ff4ecd',
  },
];

export type WarDoctrine = 'balanced' | 'skirmish' | 'raid' | 'phalanx' | 'siege' | 'flank';

export interface RaceDef {
  id: RaceId;
  name: string;
  plural: string;
  color: string;
  bannerPalette: string[];
  skinTones: string[];
  hairColors: string[];
  outfitColor: string;
  lifespanBonus: number;
  fertility: number;
  strength: number;
  speed: number;
  techRate: number;
  forestAffinity: number; // positive resists deforestation
  diseaseResist: number;
  aggression: number;
  preferredDoctrine: WarDoctrine;
  preferredBiomes: Biome[];
}

export const RACES: Record<RaceId, RaceDef> = {
  human: {
    id: 'human',
    name: 'Human',
    plural: 'Humans',
    color: '#4ea8ff',
    bannerPalette: ['#3b82f6', '#2563eb', '#60a5fa', '#e5b84b', '#f97316', '#ec4899'],
    skinTones: ['#f3c9a4', '#d8a277', '#a66d48', '#6f452d'],
    hairColors: ['#2d201a', '#6b4226', '#d4a64a', '#9e3e2f', '#3d3d4a'],
    outfitColor: '#3b6cb8',
    lifespanBonus: 0,
    fertility: 1.15,
    strength: 1.0,
    speed: 1.0,
    techRate: 1.14,
    forestAffinity: 0.1,
    diseaseResist: 0.05,
    aggression: 0.48,
    preferredDoctrine: 'balanced',
    preferredBiomes: [Biome.PLAINS, Biome.SAND, Biome.FOREST_FLOOR],
  },
  elf: {
    id: 'elf',
    name: 'Elf',
    plural: 'Elves',
    color: '#38d39f',
    bannerPalette: ['#10b981', '#22c55e', '#14b8a6', '#84cc16', '#2dd4bf', '#a3e635'],
    skinTones: ['#f6dfc9', '#e5c1a1', '#d1b092'],
    hairColors: ['#f3e29b', '#e2e8f0', '#b7d9a7', '#7c4e2e', '#94c5f8'],
    outfitColor: '#258a66',
    lifespanBonus: 36,
    fertility: 0.72,
    strength: 0.9,
    speed: 1.18,
    techRate: 1.08,
    forestAffinity: 0.85,
    diseaseResist: 0.42,
    aggression: 0.28,
    preferredDoctrine: 'skirmish',
    preferredBiomes: [Biome.FOREST_FLOOR, Biome.PLAINS],
  },
  orc: {
    id: 'orc',
    name: 'Orc',
    plural: 'Orcs',
    color: '#ff5d5d',
    bannerPalette: ['#ef4444', '#dc2626', '#f97316', '#b91c1c', '#f43f5e', '#eab308'],
    skinTones: ['#5a8f49', '#4b7a3d', '#6e9c50', '#547348'],
    hairColors: ['#1b1817', '#3b241d', '#57534e', '#7f1d1d'],
    outfitColor: '#8a3228',
    lifespanBonus: -6,
    fertility: 1.38,
    strength: 1.34,
    speed: 1.06,
    techRate: 0.84,
    forestAffinity: -0.25,
    diseaseResist: 0.22,
    aggression: 0.76,
    preferredDoctrine: 'raid',
    preferredBiomes: [Biome.PLAINS, Biome.DESERT, Biome.HILLS, Biome.SWAMP],
  },
  dwarf: {
    id: 'dwarf',
    name: 'Dwarf',
    plural: 'Dwarves',
    color: '#f5b041',
    bannerPalette: ['#f59e0b', '#d97706', '#eab308', '#ca8a04', '#ea580c', '#c084fc'],
    skinTones: ['#e4b28d', '#d39d75', '#c38a62'],
    hairColors: ['#b54a24', '#6b3e26', '#d8a63c', '#504b4a', '#e2e8f0'],
    outfitColor: '#966524',
    lifespanBonus: 18,
    fertility: 0.85,
    strength: 1.2,
    speed: 0.86,
    techRate: 1.2,
    forestAffinity: -0.1,
    diseaseResist: 0.3,
    aggression: 0.4,
    preferredDoctrine: 'phalanx',
    preferredBiomes: [Biome.HILLS, Biome.MOUNTAIN, Biome.PLAINS],
  },
};

export type TreeType = 'none' | 'oak' | 'pine' | 'palm' | 'birch' | 'dead' | 'scorched';

export type BuildingType =
  | 'none'
  | 'camp'
  | 'hut'
  | 'house'
  | 'farm'
  | 'mine'
  | 'temple'
  | 'clinic'
  | 'fort'
  | 'factory'
  | 'skyscraper'
  | 'arcology'
  | 'hall'
  | 'market'
  | 'plaza'
  | 'park'
  | 'bridge'
  | 'wall'
  | 'gate'
  | 'watchtower'
  | 'keep'
  | 'barracks'
  | 'depot'
  | 'sam'
  | 'helipad'
  | 'megalith'
  | 'skydeck';

export type ResourceNode = 'none' | 'berries' | 'iron' | 'gold' | 'crystal';

export interface Tile {
  biome: Biome;
  elevation: number;
  moisture: number;
  tree: TreeType;
  treeStage: number; // 0..1 maturity
  road: boolean;
  fire: number; // 0..1 intensity
  plagueSpore: number; // 0..1
  pollution: number; // 0..1
  resource: ResourceNode;
  ownerKingdomId: number; // -1 if wild
  cityId: number; // -1 if none
  building: BuildingType;
  buildingEra: EraId;
  buildingRace: RaceId;
  buildingVariant?: number;
  crater: boolean;
  ruin: boolean;
  scarYears?: number; // decades-long battle scar persistence
}

export type Profession =
  | 'forager'
  | 'builder'
  | 'farmer'
  | 'miner'
  | 'soldier'
  | 'medic'
  | 'scholar'
  | 'priest'
  | 'hero'
  | 'failure'
  | 'general';

export type SpecialRole = 'none' | 'hero' | 'failure' | 'general';

export interface Citizen {
  id: number;
  name: string;
  race: RaceId;
  kingdomId: number;
  cityId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  age: number;
  maxAge: number;
  hp: number;
  maxHp: number;
  hunger: number; // 0..100 (100 full)
  morale: number; // 0..100
  profession: Profession;
  special: SpecialRole;
  trait: string;
  title: string;
  sick: string | null; // disease name
  sickTimer: number;
  attackCooldown: number;
  kills: number;
  retreating: boolean;
  state: 'idle' | 'work' | 'march' | 'fight' | 'flee' | 'hunt' | 'build' | 'heal' | 'sabotage';
  religionId: number;
  facing: number; // -1 left, 1 right
  animSeed: number;
  isLeader: boolean;
  bannerColor: string;
  armyId?: number | null;
  slotIndex?: number;
  slotOx?: number;
  slotOy?: number;
}

export type AnimalSpecies = 'deer' | 'wolf' | 'sheep' | 'boar' | 'bear';

export interface Animal {
  id: number;
  species: AnimalSpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  hp: number;
  maxHp: number;
  age: number;
  maxAge: number;
  hunger: number;
  facing: number;
  animSeed: number;
  state: 'graze' | 'roam' | 'hunt' | 'flee';
}

export interface Bird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

export interface FlyingVehicle {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  color: string;
  speed: number;
}

export type ReligionDoctrine =
  | 'zealous'
  | 'scholarly'
  | 'vitality'
  | 'eco_sacred'
  | 'stoic'
  | 'transhuman';

export interface Religion {
  id: number;
  name: string;
  color: string;
  symbol: string;
  doctrine: ReligionDoctrine;
  doctrineLabel: string;
  founderName: string;
  foundedYear: number;
  techMod: number;
  foodMod: number;
  healthMod: number;
  warMoraleMod: number;
  forestMod: number;
  unrestMod: number;
  followers: number;
}

export type GovernmentType =
  | 'Tribal Band'
  | 'Chieftaincy'
  | 'Monarchy'
  | 'Theocracy'
  | 'Republic'
  | 'Industrial Empire'
  | 'Megacorp Syndicate';

export type FearType =
  | 'Famine'
  | 'Plague'
  | 'Rivals'
  | 'Gods Wrath'
  | 'Uprising'
  | 'Forest Ruin'
  | 'Rogue AI';

export interface City {
  id: number;
  name: string;
  kingdomId: number;
  race: RaceId;
  x: number;
  y: number;
  radius: number;
  popTotal: number; // simulated total including indoor citizens
  food: number;
  wood: number;
  ore: number;
  gold: number;
  happiness: number; // 0..100
  healthIndex: number; // 0..100
  sanitation: number; // 0..100
  pollution: number; // 0..100
  fortification: number; // 0..100
  religionId: number;
  dominantFear: FearType;
  fearLevel: number; // 0..100
  foundedYear: number;
  isCapital: boolean;
  underSiege: boolean;
  outbreak: string | null;
  outbreakTimer: number;
  deathsByCause: Record<string, number>;
  goldenAgeTimer: number;
  crisisTimer: number;
  buildingsCount: number;
  farmsCount: number;
  minesCount: number;
  clinicsCount: number;
  templesCount: number;
  fortsCount: number;
  factoriesCount: number;
  arcologiesCount: number;
  barracksCount?: number;
  aaCount?: number;
  hasDepot?: boolean;
  depotPos?: { tx: number; ty: number } | null;
  tier: 0 | 1 | 2 | 3; // 0 camp/hamlet, 1 town, 2 city, 3 metropolis/arcology
  hasMegastructure?: boolean;
}

export type MegastructureKind = 'henge' | 'ziggurat' | 'castle' | 'bastion' | 'base' | 'megacity';

export interface Megastructure {
  id: number;
  kind: MegastructureKind;
  name: string;
  cityId: number;
  kingdomId: number;
  race: RaceId;
  era: EraId;
  x: number;
  y: number;
  radius: number; // ~5 => 10x10 / 11x11 complex
  shape: 'square' | 'circle';
  wallHp: number;
  maxWallHp: number;
  fireCooldown: number;
  turretTiles: { tx: number; ty: number }[];
  gateTiles: { tx: number; ty: number }[];
}

export type FormationType = 'line' | 'wedge' | 'phalanx' | 'skirmish' | 'siege' | 'circle';
export type ArmyState = 'muster' | 'march' | 'engage' | 'flank' | 'siege' | 'retreat' | 'regroup';

export interface Army {
  id: number;
  name: string;
  kingdomId: number;
  warId: number;
  color: string;
  formation: FormationType;
  state: ArmyState;
  x: number;
  y: number;
  heading: number; // radians
  targetX: number;
  targetY: number;
  morale: number;
  maxMorale: number;
  cohesion: number; // 0..100
  generalId: number | null;
  memberIds: number[];
  targetCityId: number | null;
  targetArmyId: number | null;
  phaseTimer: number;
  volleyCooldown: number;
  kills: number;
  losses: number;
}

export type WarUnitKind =
  | 'mammoth'
  | 'chariot'
  | 'colossus'
  | 'trebuchet'
  | 'siege_tower'
  | 'cannon'
  | 'zeppelin'
  | 'tank'
  | 'jet'
  | 'bomber'
  | 'hovertank'
  | 'interceptor'
  | 'megaship';

export interface WarUnit {
  id: number;
  kind: WarUnitKind;
  name: string;
  isSuper: boolean;
  isAir: boolean;
  kingdomId: number;
  race: RaceId;
  era: EraId;
  x: number;
  y: number;
  heading: number;
  targetX: number;
  targetY: number;
  hp: number;
  maxHp: number;
  damage: number;
  armor: number; // flat damage reduction vs lower eras
  speed: number;
  range: number;
  fireCooldown: number;
  orbitAngle: number;
  color: string;
  kills: number;
  homeCityId: number | null;
  depotPos: { tx: number; ty: number } | null;
  status: 'patrol' | 'deploy' | 'attack' | 'bomb' | 'returning' | 'repairing';
  beamTarget?: { x: number; y: number } | null;
}

export interface War {
  id: number;
  attackerId: number;
  defenderId: number;
  casusBelli: string;
  startYear: number;
  attackerKills: number;
  defenderKills: number;
  attackerTactic: WarDoctrine;
  defenderTactic: WarDoctrine;
  frontX: number;
  frontY: number;
  tension: number;
  lastBattleTick: number;
}

export type EconomyState = 'Boom' | 'Steady' | 'Tight' | 'Recession' | 'Golden';
export type TaxPolicy = 'Low' | 'Fair' | 'Heavy';

export interface TradeCaravan {
  id: number;
  fromCityId: number;
  toCityId: number;
  kingdomId: number;
  partnerKingdomId: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  value: number;
  goods: 'Grain' | 'Ore' | 'Timber' | 'Silk' | 'Data';
  color: string;
}

export type NewsCategory = 'politics' | 'religion' | 'economy' | 'opinion' | 'war' | 'disaster' | 'era';

export interface NewsArticle {
  id: number;
  year: number;
  category: NewsCategory;
  headline: string;
  body: string;
  author: string;
  authorRole: string;
  authorRace: RaceId;
  publication: string;
  x: number;
  y: number;
  color: string;
  isBreaking?: boolean;
}

export interface Kingdom {
  id: number;
  name: string;
  race: RaceId;
  color: string;
  accentColor: string;
  era: EraId;
  techProgress: number;
  government: GovernmentType;
  religionId: number;
  doctrine: WarDoctrine;
  leaderName: string;
  leaderTrait: string;
  generalName: string | null;
  generalTrait: string | null;
  heroCount: number;
  failureCount: number;
  stability: number; // 0..100
  aggression: number; // 0..1
  grudges: Record<number, number>; // kingdomId -> grudge value
  relations: Record<number, number>; // -100..100
  truces: Record<number, number>; // kingdomId -> until year
  allies: number[]; // kingdomIds in formal trade/defense pact
  treasury: number;
  economy: EconomyState;
  taxPolicy: TaxPolicy;
  tradeIncome: number;
  foundedYear: number;
  alive: boolean;
  totalDeaths: number;
  capitalCityId: number;
  dominantFear: FearType;
  warExhaustion: number; // 0..100
  cyberIncidents: number;
  peakPop?: number;
  peakCities?: number;
  nukeLaunched?: boolean;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'arrow' | 'bullet' | 'shell' | 'plasma' | 'spark' | 'boulder' | 'bomb' | 'beam';
  targetId?: number;
  ownerKingdomId: number;
  ownerUnitId?: number;
  damage: number;
  splash?: number;
  destroysBuildings?: boolean;
  attackerEra?: EraId;
}

export interface Missile {
  id: number;
  ownerKingdomId: number;
  ownerEra: EraId;
  race: RaceId;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number; // 0..1
  speed: number;
  arcHeight: number; // peak arc height in pixels
  damage: number;
  splash: number;
  kind: 'cruise' | 'icbm' | 'plasma' | 'barrage' | 'nuke';
  color: string;
  trail: { x: number; y: number; py: number }[];
}

export interface AaBattery {
  tx: number;
  ty: number;
  cityId: number;
  kingdomId: number;
  era: EraId;
  race: RaceId;
  cd: number;
  angle: number;
}

export interface AaShot {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
  maxLife: number;
  color: string;
  intercepted: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'smoke' | 'fire' | 'heal' | 'blood' | 'spore' | 'ring' | 'rain' | 'spark' | 'text' | 'debris' | 'neon';
  text?: string;
}

export interface Tornado {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  phase: number;
}

export interface LightningBolt {
  points: { x: number; y: number }[];
  life: number;
}

export interface MeteorStrike {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  progress: number; // 0..1
  power: number;
  isNuke?: boolean;
}

export type EventCategory =
  | 'war'
  | 'peace'
  | 'era'
  | 'hero'
  | 'failure'
  | 'religion'
  | 'plague'
  | 'disaster'
  | 'ecology'
  | 'politics'
  | 'found';

export interface ChronicleEvent {
  id: number;
  year: number;
  category: EventCategory;
  title: string;
  detail: string;
  x: number;
  y: number;
  color: string;
}

export interface WorldStats {
  year: number;
  season: 'Spring' | 'Summer' | 'Autumn' | 'Winter';
  dayPhase: number; // 0..1
  population: number;
  trackedAgents: number;
  cities: number;
  kingdoms: number;
  activeWars: number;
  forests: number;
  animals: number;
  sickCount: number;
  highestEra: EraId;
  totalDeaths: number;
  deathsByDisease: number;
  deathsByWar: number;
  deathsByOldAge: number;
  deathsByDisaster: number;
}

export type MapOverlay = 'none' | 'borders' | 'religion' | 'era' | 'health' | 'tactics' | 'trade';

export type ToolCategory = 'view' | 'spawn' | 'terrain' | 'disaster' | 'diplomacy';

export type ToolId =
  | 'pan'
  | 'inspect'
  | 'view_follow'
  | 'view_erase'
  | 'view_war_cam'
  | 'spawn_human'
  | 'spawn_elf'
  | 'spawn_orc'
  | 'spawn_dwarf'
  | 'spawn_hero'
  | 'spawn_general'
  | 'spawn_failure'
  | 'spawn_super'
  | 'spawn_megasuper'
  | 'spawn_prophet'
  | 'spawn_caravan'
  | 'spawn_deer'
  | 'spawn_wolf'
  | 'spawn_sheep'
  | 'spawn_boar'
  | 'spawn_bear'
  | 'spawn_tree'
  | 'spawn_ore'
  | 'spawn_berries'
  | 'terrain_deep'
  | 'terrain_shallow'
  | 'terrain_sand'
  | 'terrain_plains'
  | 'terrain_forest'
  | 'terrain_hills'
  | 'terrain_mountain'
  | 'terrain_snow'
  | 'terrain_desert'
  | 'terrain_swamp'
  | 'terrain_wasteland'
  | 'terrain_road'
  | 'terrain_bridge'
  | 'terrain_clear'
  | 'terrain_flatten'
  | 'disaster_meteor'
  | 'disaster_fire'
  | 'disaster_lightning'
  | 'disaster_plague'
  | 'disaster_quake'
  | 'disaster_nuke'
  | 'disaster_tornado'
  | 'disaster_volcano'
  | 'disaster_tsunami'
  | 'disaster_smog'
  | 'blessing_rain'
  | 'blessing_cure'
  | 'blessing_gold'
  | 'blessing_era'
  | 'blessing_wonder'
  | 'blessing_fertile'
  | 'blessing_cleanse'
  | 'blessing_food'
  | 'diplo_war'
  | 'diplo_peace'
  | 'diplo_ally'
  | 'diplo_rebel'
  | 'diplo_worldpeace'
  | 'diplo_worldwar'
  | 'diplo_annex'
  | 'diplo_tax'
  | 'diplo_propaganda'
  | 'diplo_tech';

export type SelectionTarget =
  | { type: 'citizen'; id: number }
  | { type: 'city'; id: number }
  | { type: 'kingdom'; id: number }
  | { type: 'animal'; id: number }
  | { type: 'warUnit'; id: number }
  | null;

export type WorldPreset = 'continents' | 'archipelago' | 'pangaea' | 'twin_realms';
