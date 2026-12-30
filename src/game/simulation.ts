import { sound } from './audio';
import {
  CASUS_BELLI,
  EARLY_DISEASES,
  FAILURE_TITLES,
  GENERAL_TRAITS,
  HERO_TITLES,
  LEADER_TRAITS,
  MODERN_DISEASES,
  RELIGION_NAMES,
  genCitizenName,
  genCityName,
  genKingdomName,
  pick,
} from './names';
import {
  createArticle,
  generateFaithArticle,
  generateLeaderActionArticle,
  generateOpinionArticle,
} from './newsGen';
import {
  AaBattery,
  AaShot,
  Animal,
  AnimalSpecies,
  Army,
  Biome,
  Bird,
  BuildingType,
  ChronicleEvent,
  Citizen,
  City,
  ERAS,
  EraId,
  EventCategory,
  FearType,
  FlyingVehicle,
  FormationType,
  GovernmentType,
  Kingdom,
  LightningBolt,
  Megastructure,
  MegastructureKind,
  MeteorStrike,
  Missile,
  NewsArticle,
  NewsCategory,
  Particle,
  Projectile,
  RACES,
  RaceId,
  Religion,
  SpecialRole,
  Tile,
  Tornado,
  TradeCaravan,
  TreeType,
  WORLD_H,
  WORLD_W,
  War,
  WarDoctrine,
  WarUnit,
  WarUnitKind,
  WorldPreset,
  WorldStats,
} from './types';
import { createMulberry32, findLandSpawnPoint, generateTerrain } from './worldGen';

const MAX_TRACKED_CITIZENS = 620;
const MAX_ANIMALS = 150;
const MAX_EVENTS = 140;

export class WorldSimulation {
  public tiles: Tile[] = [];
  public citizens: Citizen[] = [];
  public animals: Animal[] = [];
  public birds: Bird[] = [];
  public vehicles: FlyingVehicle[] = [];
  public cities: City[] = [];
  public kingdoms: Kingdom[] = [];
  public religions: Religion[] = [];
  public wars: War[] = [];
  public armies: Army[] = [];
  public warUnits: WarUnit[] = [];
  public megastructures: Megastructure[] = [];
  public projectiles: Projectile[] = [];
  public missiles: Missile[] = [];
  public aaBatteries: AaBattery[] = [];
  public aaShots: AaShot[] = [];
  public particles: Particle[] = [];
  public tornadoes: Tornado[] = [];
  public bolts: LightningBolt[] = [];
  public meteors: MeteorStrike[] = [];
  public events: ChronicleEvent[] = [];
  public news: NewsArticle[] = [];
  public unreadNews = 0;
  public caravans: TradeCaravan[] = [];

  public year = 1;
  public yearAccum = 0; // seconds per year at 1x speed
  public dayPhase = 0.28;
  public worldTime = 0;
  public seed = 4219;
  public preset: WorldPreset = 'continents';
  public screenShake = 0;
  public flashAlpha = 0;

  // Counters
  public deathsByDisease = 0;
  public deathsByWar = 0;
  public deathsByOldAge = 0;
  public deathsByDisaster = 0;

  private nextId = 1;
  private rand: () => number = Math.random;
  private ecoAccum = 0;
  private cityAccum = 0;
  private diploAccum = 0;
  private warAccum = 0;
  private disasterAccum = 0;
  private fireAccum = 0;
  private birdAccum = 0;
  private activeFires: Set<number> = new Set();
  private activeSpores: Set<number> = new Set();
  private cachedForests = 0;
  private forestScanTick = 0;
  public minimapDirty = true;
  private statCache: WorldStats;

  constructor(preset: WorldPreset = 'continents', seed?: number) {
    this.statCache = this.emptyStats();
    this.reset(preset, seed ?? Math.floor(Math.random() * 999999));
  }

  private emptyStats(): WorldStats {
    return {
      year: 1,
      season: 'Spring',
      dayPhase: 0.28,
      population: 0,
      trackedAgents: 0,
      cities: 0,
      kingdoms: 0,
      activeWars: 0,
      forests: 0,
      animals: 0,
      sickCount: 0,
      highestEra: 0,
      totalDeaths: 0,
      deathsByDisease: 0,
      deathsByWar: 0,
      deathsByOldAge: 0,
      deathsByDisaster: 0,
    };
  }

  public reset(preset: WorldPreset, seed: number, spawnAllRaces = true) {
    this.preset = preset;
    this.seed = seed;
    this.rand = createMulberry32(seed);
    this.tiles = generateTerrain(preset, seed);
    this.citizens = [];
    this.animals = [];
    this.birds = [];
    this.vehicles = [];
    this.cities = [];
    this.kingdoms = [];
    this.religions = [];
    this.wars = [];
    this.armies = [];
    this.warUnits = [];
    this.megastructures = [];
    this.projectiles = [];
    this.missiles = [];
    this.aaBatteries = [];
    this.aaShots = [];
    this.nukeChainWave.clear();
    this.particles = [];
    this.tornadoes = [];
    this.bolts = [];
    this.meteors = [];
    this.events = [];
    this.news = [];
    this.unreadNews = 0;
    this.caravans = [];
    this.year = 1;
    this.yearAccum = 0;
    this.dayPhase = 0.25;
    this.worldTime = 0;
    this.screenShake = 0;
    this.flashAlpha = 0;
    this.deathsByDisease = 0;
    this.deathsByWar = 0;
    this.deathsByOldAge = 0;
    this.deathsByDisaster = 0;
    this.nextId = 1;

    // Seed flocks of ambient birds
    for (let i = 0; i < 18; i++) {
      this.birds.push({
        x: this.rand() * WORLD_W,
        y: this.rand() * WORLD_H,
        vx: (this.rand() > 0.5 ? 1 : -1) * (1.4 + this.rand() * 1.4),
        vy: (this.rand() - 0.5) * 0.7,
        phase: this.rand() * Math.PI * 2,
      });
    }

    // Seed rich wildlife
    const speciesList: AnimalSpecies[] = ['deer', 'deer', 'deer', 'sheep', 'sheep', 'boar', 'wolf', 'bear'];
    this.activeFires.clear();
    this.activeSpores.clear();
    this.cachedForests = 0;
    for (let i = 0; i < this.tiles.length; i++) {
      const tr = this.tiles[i].tree;
      if (tr !== 'none' && tr !== 'dead' && tr !== 'scorched') this.cachedForests++;
    }
    this.minimapDirty = true;

    // Seed generous wildlife across the huge 340x240 world
    for (let i = 0; i < 160; i++) {
      const sp = pick(speciesList, this.rand);
      const pt = findLandSpawnPoint(
        this.tiles,
        this.rand,
        sp === 'bear' ? [Biome.FOREST_FLOOR, Biome.HILLS, Biome.SNOW] : [Biome.PLAINS, Biome.FOREST_FLOOR, Biome.HILLS],
        [],
        0
      );
      if (pt) this.spawnAnimal(sp, pt.x, pt.y);
    }

    if (spawnAllRaces) {
      const existing: { x: number; y: number }[] = [];
      const starters: RaceId[] = ['human', 'elf', 'orc', 'dwarf'];
      for (const race of starters) {
        const pt = findLandSpawnPoint(this.tiles, this.rand, RACES[race].preferredBiomes, existing, 58);
        if (pt) {
          existing.push(pt);
          this.spawnStartingTribe(race, pt.x, pt.y, 12);
        }
      }
      this.logEvent(
        'found',
        'Dawn of a New World',
        'Four ancient races awaken across vast continents as rivers carve the valleys.',
        WORLD_W / 2,
        WORLD_H / 2,
        '#f2c14e'
      );
      if (this.kingdoms.length >= 2) {
        const k0 = this.kingdoms[0];
        const k1 = this.kingdoms[1];
        const c0 = this.cities[0];
        this.publishNews(
          generateOpinionArticle(this.nextId++, this.year, k0, k1, c0?.x ?? WORLD_W / 2, c0?.y ?? WORLD_H / 2, this.rand)
        );
      }
    } else {
      this.logEvent(
        'found',
        'Blank Sandbox World',
        'An immense untamed land awaits your hand. Spawn Humans, Elves, Orcs, or Dwarves anywhere.',
        WORLD_W / 2,
        WORLD_H / 2,
        '#f2c14e'
      );
    }

    this.recomputeStats();
  }

  public getTile(tx: number, ty: number): Tile | null {
    if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return null;
    return this.tiles[ty * WORLD_W + tx];
  }

  public isWalkable(tx: number, ty: number): boolean {
    const t = this.getTile(tx, ty);
    if (!t) return false;
    if (t.building === 'wall' || t.building === 'megalith') return false;
    return t.biome >= Biome.SAND && t.biome !== Biome.MOUNTAIN;
  }

  public getStats(): WorldStats {
    return this.statCache;
  }

  private recomputeStats() {
    let pop = 0;
    let aliveK = 0;
    let maxEra: EraId = 0;
    for (const c of this.cities) pop += Math.round(c.popTotal);
    for (const k of this.kingdoms) {
      if (k.alive) {
        aliveK++;
        if (k.era > maxEra) maxEra = k.era;
      }
    }
    this.forestScanTick++;
    if (this.forestScanTick >= 10) {
      this.forestScanTick = 0;
      let forests = 0;
      for (let i = 0; i < this.tiles.length; i++) {
        const tr = this.tiles[i].tree;
        if (tr !== 'none' && tr !== 'dead' && tr !== 'scorched') forests++;
      }
      this.cachedForests = forests;
    }
    const forests = this.cachedForests;
    let sickCount = 0;
    for (const p of this.citizens) {
      if (p.sick) sickCount++;
    }
    const seasonIdx = Math.floor(((this.yearAccum / 5.5) * 4) % 4);
    const seasons: ('Spring' | 'Summer' | 'Autumn' | 'Winter')[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
    this.statCache = {
      year: this.year,
      season: seasons[seasonIdx] ?? 'Spring',
      dayPhase: this.dayPhase,
      population: pop,
      trackedAgents: this.citizens.length,
      cities: this.cities.length,
      kingdoms: aliveK,
      activeWars: this.wars.length,
      forests,
      animals: this.animals.length,
      sickCount,
      highestEra: maxEra,
      totalDeaths: this.deathsByDisease + this.deathsByWar + this.deathsByOldAge + this.deathsByDisaster,
      deathsByDisease: this.deathsByDisease,
      deathsByWar: this.deathsByWar,
      deathsByOldAge: this.deathsByOldAge,
      deathsByDisaster: this.deathsByDisaster,
    };
  }

  public publishNews(article: NewsArticle) {
    this.news.unshift(article);
    this.unreadNews = Math.min(99, this.unreadNews + 1);
    if (this.news.length > 90) this.news.length = 90;
  }

  public logEvent(category: EventCategory, title: string, detail: string, x: number, y: number, color: string) {
    this.events.unshift({
      id: this.nextId++,
      year: this.year,
      category,
      title,
      detail,
      x,
      y,
      color,
    });
    if (this.events.length > MAX_EVENTS) this.events.length = MAX_EVENTS;

    // Mirror key chronicle events into the live World News desk with an author byline!
    const nearCity = this.findNearestCity(x, y);
    const k = nearCity ? this.kingdoms.find((kk) => kk.id === nearCity.kingdomId) : this.kingdoms.find((kk) => kk.alive);
    if (k && ['war', 'peace', 'era', 'hero', 'failure', 'religion', 'plague', 'disaster', 'politics'].includes(category)) {
      const catMap: Record<EventCategory, NewsCategory> = {
        war: 'war',
        peace: 'politics',
        era: 'era',
        hero: 'politics',
        failure: 'politics',
        religion: 'religion',
        plague: 'disaster',
        disaster: 'disaster',
        ecology: 'economy',
        politics: 'politics',
        found: 'politics',
      };
      this.publishNews(
        createArticle(
          this.nextId++,
          this.year,
          catMap[category],
          title,
          detail,
          k.race,
          k.era,
          x,
          y,
          color,
          k.name,
          this.rand,
          category === 'war' || category === 'era' || category === 'disaster' || category === 'plague'
        )
      );
    }
  }

  public addParticle(p: Particle) {
    if (this.particles.length > 420) this.particles.shift();
    this.particles.push(p);
  }

  public floatText(x: number, y: number, text: string, color: string) {
    this.addParticle({
      x,
      y,
      vx: (this.rand() - 0.5) * 0.4,
      vy: -1.1,
      life: 1.4,
      maxLife: 1.4,
      color,
      size: 1,
      kind: 'text',
      text,
    });
  }

  public spawnStartingTribe(race: RaceId, x: number, y: number, count = 8) {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const tile = this.getTile(tx, ty);
    if (!tile || tile.biome < Biome.SAND) return null;

    // Pick banner color not overused
    const used = new Set(this.kingdoms.filter((k) => k.alive).map((k) => k.color));
    const palette = RACES[race].bannerPalette;
    const color = palette.find((c) => !used.has(c)) ?? pick(palette, this.rand);

    const cityName = genCityName(race, this.rand);
    const kId = this.nextId++;
    const cId = this.nextId++;

    const kingdom: Kingdom = {
      id: kId,
      name: genKingdomName(race, cityName, this.rand),
      race,
      color,
      accentColor: '#f4f1e6',
      era: 0,
      techProgress: 0,
      government: 'Tribal Band',
      religionId: -1,
      doctrine: RACES[race].preferredDoctrine,
      leaderName: genCitizenName(race, this.rand),
      leaderTrait: pick(LEADER_TRAITS, this.rand),
      generalName: null,
      generalTrait: null,
      heroCount: 0,
      failureCount: 0,
      stability: 74,
      aggression: RACES[race].aggression * (0.85 + this.rand() * 0.35),
      grudges: {},
      relations: {},
      truces: {},
      allies: [],
      treasury: 120,
      economy: 'Steady',
      taxPolicy: 'Fair',
      tradeIncome: 0,
      foundedYear: this.year,
      alive: true,
      totalDeaths: 0,
      capitalCityId: cId,
      dominantFear: 'Famine',
      warExhaustion: 0,
      cyberIncidents: 0,
      peakPop: 0,
      peakCities: 1,
      nukeLaunched: false,
    };
    this.kingdoms.push(kingdom);

    const city: City = {
      id: cId,
      name: cityName,
      kingdomId: kId,
      race,
      x: tx + 0.5,
      y: ty + 0.5,
      radius: 4,
      popTotal: count,
      food: 90,
      wood: 45,
      ore: 10,
      gold: 18,
      happiness: 75,
      healthIndex: 62,
      sanitation: 14,
      pollution: 0,
      fortification: 5,
      religionId: -1,
      dominantFear: 'Famine',
      fearLevel: 26,
      foundedYear: this.year,
      isCapital: true,
      underSiege: false,
      outbreak: null,
      outbreakTimer: 0,
      deathsByCause: {},
      goldenAgeTimer: 0,
      crisisTimer: 0,
      buildingsCount: 1,
      farmsCount: 0,
      minesCount: 0,
      clinicsCount: 0,
      templesCount: 0,
      fortsCount: 0,
      factoriesCount: 0,
      arcologiesCount: 0,
      barracksCount: 0,
      hasDepot: false,
      depotPos: null,
      tier: 0,
    };
    this.cities.push(city);

    this.claimTerritory(city, 4);
    this.buildCityCore(city, kingdom);

    for (let i = 0; i < count; i++) {
      this.spawnCitizen(race, kId, cId, tx + 0.5 + (this.rand() - 0.5) * 3.0, ty + 0.5 + (this.rand() - 0.5) * 3.0);
    }

    this.logEvent(
      'found',
      `${kingdom.name} Founded`,
      `${RACES[race].name} cave dwellers settle ${city.name} under ${kingdom.leaderName} (${kingdom.leaderTrait}).`,
      city.x,
      city.y,
      kingdom.color
    );
    return city;
  }

  public spawnRaceAt(race: RaceId, x: number, y: number, count = 1) {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const tile = this.getTile(tx, ty);
    if (!tile || tile.biome < Biome.SAND || tile.biome === Biome.MOUNTAIN) return;

    // Join nearby friendly city of same race, otherwise found a brand new tribe!
    const nearCity = this.findNearestCity(x, y, (c) => c.race === race && Math.hypot(c.x - x, c.y - y) < 11);
    if (nearCity) {
      nearCity.popTotal += count;
      for (let i = 0; i < count; i++) {
        this.spawnCitizen(race, nearCity.kingdomId, nearCity.id, x + (this.rand() - 0.5) * 1.2, y + (this.rand() - 0.5) * 1.2);
      }
      return;
    }

    // Check if there are already too many kingdoms of same race close by
    const anyFar = !this.cities.some((c) => Math.hypot(c.x - x, c.y - y) < 7);
    if (anyFar) {
      this.spawnStartingTribe(race, x, y, Math.max(4, count + 2));
    } else {
      const k = this.kingdoms.find((kk) => kk.alive && kk.race === race);
      if (k) {
        const cap = this.cities.find((c) => c.id === k.capitalCityId);
        if (cap) {
          cap.popTotal += count;
          for (let i = 0; i < count; i++) {
            this.spawnCitizen(race, k.id, cap.id, x + (this.rand() - 0.5) * 1.2, y + (this.rand() - 0.5) * 1.2);
          }
        }
      } else {
        this.spawnStartingTribe(race, x, y, Math.max(4, count));
      }
    }
  }

  public spawnCitizen(
    race: RaceId,
    kingdomId: number,
    cityId: number,
    x: number,
    y: number,
    opts?: { special?: 'hero' | 'failure' | 'general'; profession?: Citizen['profession']; age?: number }
  ): Citizen | null {
    if (this.citizens.length >= MAX_TRACKED_CITIZENS && !opts?.special) return null;
    const k = this.kingdoms.find((kk) => kk.id === kingdomId);
    const era = k ? ERAS[k.era] : ERAS[0];
    const rDef = RACES[race];
    const maxAge = Math.max(
      20,
      Math.round((era.baseLifespan + rDef.lifespanBonus) * (0.78 + this.rand() * 0.44))
    );
    const profRoll = this.rand();
    let profession: Citizen['profession'] = opts?.profession ?? 'forager';
    if (!opts?.profession) {
      if (k && k.era >= 1 && profRoll < 0.24) profession = 'farmer';
      else if (profRoll < 0.42) profession = 'builder';
      else if (profRoll < 0.56) profession = 'soldier';
      else if (profRoll < 0.68) profession = 'miner';
      else if (profRoll < 0.78 && k && k.era >= 1) profession = 'scholar';
      else if (profRoll < 0.85 && k && k.era >= 1) profession = 'medic';
      else if (profRoll < 0.91 && k && k.religionId !== -1) profession = 'priest';
      else profession = 'forager';
    }

    let trait = pick(['Steady', 'Hardworking', 'Curious', 'Brave', 'Pious', 'Frugal', 'Restless', 'Clever'], this.rand);
    let title = '';
    let special: SpecialRole = opts?.special ?? 'none';
    if (special === 'hero') {
      const h = pick(HERO_TITLES, this.rand);
      title = h.title;
      trait = h.trait;
      profession = 'hero';
    } else if (special === 'failure') {
      const f = pick(FAILURE_TITLES, this.rand);
      title = f.title;
      trait = f.trait;
      profession = 'failure';
    } else if (special === 'general') {
      trait = pick(GENERAL_TRAITS, this.rand);
      title = 'General';
      profession = 'general';
    }

    const baseHp = (55 + era.weaponPower * 1.4) * rDef.strength * (special === 'hero' ? 2.4 : special === 'general' ? 1.85 : 1);
    const c: Citizen = {
      id: this.nextId++,
      name: genCitizenName(race, this.rand),
      race,
      kingdomId,
      cityId,
      x: Math.max(1, Math.min(WORLD_W - 1, x)),
      y: Math.max(1, Math.min(WORLD_H - 1, y)),
      vx: 0,
      vy: 0,
      targetX: x,
      targetY: y,
      age: opts?.age ?? Math.floor(this.rand() * Math.min(20, maxAge * 0.45)),
      maxAge,
      hp: baseHp,
      maxHp: baseHp,
      hunger: 75 + this.rand() * 25,
      morale: 70 + this.rand() * 25,
      profession,
      special,
      trait,
      title,
      sick: null,
      sickTimer: 0,
      attackCooldown: 0,
      kills: 0,
      retreating: false,
      state: 'idle',
      religionId: k ? k.religionId : -1,
      facing: this.rand() > 0.5 ? 1 : -1,
      animSeed: this.rand() * 100,
      isLeader: false,
      bannerColor: k ? k.color : rDef.color,
    };
    this.citizens.push(c);
    return c;
  }

  public spawnSpecialFigure(kind: 'hero' | 'failure', x: number, y: number) {
    const city = this.findNearestCity(x, y);
    if (!city) return;
    const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
    if (!k) return;
    const fig = this.spawnCitizen(city.race, k.id, city.id, x, y, { special: kind, age: 24 });
    if (!fig) return;
    if (kind === 'hero') {
      k.heroCount++;
      city.happiness = Math.min(100, city.happiness + 18);
      city.goldenAgeTimer = 18;
      k.techProgress += 35 + k.era * 30;
      k.stability = Math.min(100, k.stability + 12);
      if (fig.trait === 'Tactician' || fig.trait === 'Strategist' || fig.trait === 'Vanguard') {
        k.generalName = `${fig.name} ${fig.title}`;
        k.generalTrait = fig.trait;
      }
      if (fig.trait === 'Healer' && city.outbreak) {
        city.outbreak = null;
        city.outbreakTimer = 0;
        for (const p of this.citizens) {
          if (p.cityId === city.id) p.sick = null;
        }
      }
      this.floatText(fig.x, fig.y - 1.2, `★ ${fig.name}`, '#f7d154');
      this.addParticle({ x: fig.x, y: fig.y, vx: 0, vy: 0, life: 0.9, maxLife: 0.9, color: '#f7d154', size: 22, kind: 'ring' });
      this.logEvent(
        'hero',
        `Hero Rises: ${fig.name} the ${fig.title}`,
        `${k.name} celebrates a legendary ${fig.trait} in ${city.name}, inspiring morale and breakthroughs.`,
        fig.x,
        fig.y,
        '#f7d154'
      );
      sound.hero();
    } else {
      k.failureCount++;
      this.applyFailureDisaster(fig, city, k);
      sound.failure();
    }
  }

  private applyFailureDisaster(fig: Citizen, city: City, k: Kingdom) {
    let detail = '';
    let killed = 0;
    const roll = this.rand();
    if (roll < 0.28) {
      // Grain/food collapse
      const loss = Math.min(city.food * 0.6, 120);
      city.food = Math.max(5, city.food - loss);
      city.happiness = Math.max(10, city.happiness - 18);
      k.stability = Math.max(10, k.stability - 14);
      detail = `embezzled stores in ${city.name}, destroying ${Math.round(loss)} food and sparking famine fears.`;
    } else if (roll < 0.56) {
      // Reckless accident / explosion killing people!
      killed = Math.max(2, Math.floor(city.popTotal * 0.08));
      city.popTotal = Math.max(3, city.popTotal - killed);
      city.deathsByCause['Failure'] = (city.deathsByCause['Failure'] ?? 0) + killed;
      this.deathsByDisaster += killed;
      k.totalDeaths += killed;
      k.techProgress = Math.max(0, k.techProgress - (25 + k.era * 22));
      this.spawnExplosion(fig.x, fig.y, 2.2, false);
      detail = `botched a major project in ${city.name}, killing ${killed} citizens and setting back progress.`;
    } else if (roll < 0.8) {
      // Triggers disease outbreak
      this.triggerPlague(city.x, city.y, `${fig.name}'s Blight`);
      k.stability = Math.max(10, k.stability - 12);
      detail = `contaminated the water supply in ${city.name}, triggering a deadly outbreak!`;
    } else {
      // Military sabotage / bad war setback
      k.warExhaustion = Math.min(100, k.warExhaustion + 24);
      k.stability = Math.max(8, k.stability - 20);
      k.generalName = fig.name;
      k.generalTrait = 'Coward';
      detail = `sowed paranoia and incompetence in ${k.name}, demoralizing armies and leadership.`;
    }
    city.crisisTimer = 14;
    this.floatText(fig.x, fig.y - 1.2, `✖ ${fig.title}`, '#ff5d5d');
    this.logEvent('failure', `Failure: ${fig.name} the ${fig.title}`, `${fig.name} ${detail}`, fig.x, fig.y, '#ff6b6b');
  }

  public spawnAnimal(species: AnimalSpecies, x: number, y: number) {
    if (this.animals.length >= MAX_ANIMALS) return;
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const t = this.getTile(tx, ty);
    if (!t || t.biome < Biome.SAND || t.biome === Biome.MOUNTAIN) return;
    const hpMap: Record<AnimalSpecies, number> = { deer: 28, sheep: 22, boar: 42, wolf: 38, bear: 85 };
    this.animals.push({
      id: this.nextId++,
      species,
      x,
      y,
      vx: 0,
      vy: 0,
      targetX: x,
      targetY: y,
      hp: hpMap[species],
      maxHp: hpMap[species],
      age: this.rand() * 5,
      maxAge: 14 + this.rand() * 14,
      hunger: 70 + this.rand() * 30,
      facing: this.rand() > 0.5 ? 1 : -1,
      animSeed: this.rand() * 100,
      state: 'roam',
    });
  }

  public foundReligion(city: City, k: Kingdom) {
    const unused = RELIGION_NAMES.filter((r) => !this.religions.some((ex) => ex.name === r.name));
    const choice = unused.length > 0 ? pick(unused, this.rand) : pick(RELIGION_NAMES, this.rand);
    // Bias transhumanism only in Modern/Cyberpunk
    let chosen = choice;
    if (k.era >= 4 && this.rand() < 0.55) {
      chosen = RELIGION_NAMES.find((r) => r.doctrine === 'transhuman') ?? choice;
    } else if (k.race === 'elf' && this.rand() < 0.65) {
      chosen = RELIGION_NAMES.find((r) => r.doctrine === 'eco_sacred') ?? choice;
    } else if (k.race === 'orc' && this.rand() < 0.65) {
      chosen = RELIGION_NAMES.find((r) => r.name === 'Iron Oath') ?? choice;
    } else if (k.race === 'dwarf' && this.rand() < 0.6) {
      chosen = RELIGION_NAMES.find((r) => r.name === 'Silent Stone') ?? choice;
    }

    const r: Religion = {
      id: this.nextId++,
      name: this.religions.some((ex) => ex.name === chosen.name) ? `${chosen.name} II` : chosen.name,
      color: k.color,
      symbol: chosen.symbol,
      doctrine: chosen.doctrine,
      doctrineLabel: chosen.label,
      founderName: genCitizenName(city.race, this.rand),
      foundedYear: this.year,
      techMod: chosen.doctrine === 'scholarly' ? 1.28 : chosen.doctrine === 'transhuman' ? 1.4 : chosen.doctrine === 'zealous' ? 0.86 : 1.0,
      foodMod: chosen.doctrine === 'vitality' ? 1.28 : chosen.doctrine === 'eco_sacred' ? 1.12 : 1.0,
      healthMod: chosen.doctrine === 'vitality' ? 1.25 : chosen.doctrine === 'transhuman' ? 1.2 : 1.0,
      warMoraleMod: chosen.doctrine === 'zealous' ? 1.32 : chosen.doctrine === 'stoic' ? 1.15 : 0.95,
      forestMod: chosen.doctrine === 'eco_sacred' ? 1.65 : chosen.doctrine === 'transhuman' ? 0.65 : 1.0,
      unrestMod: chosen.doctrine === 'stoic' ? 0.65 : chosen.doctrine === 'zealous' ? 1.25 : 1.0,
      followers: Math.round(city.popTotal),
    };
    this.religions.push(r);
    city.religionId = r.id;
    k.religionId = r.id;
    for (const c of this.citizens) {
      if (c.cityId === city.id) c.religionId = r.id;
    }
    this.logEvent(
      'religion',
      `Faith Founded: ${r.name}`,
      `${r.founderName} establishes ${r.name} (${r.doctrineLabel}) in ${city.name}.`,
      city.x,
      city.y,
      '#d5a6ff'
    );
  }

  public getReligion(id: number): Religion | null {
    if (id < 0) return null;
    return this.religions.find((r) => r.id === id) ?? null;
  }

  public claimTerritory(city: City, rad: number) {
    const cx = Math.floor(city.x);
    const cy = Math.floor(city.y);
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const d = Math.hypot(dx, dy);
        // Natural slightly organic country silhouette
        const edgeJitter = ((Math.sin((cx + dx) * 0.45) + Math.cos((cy + dy) * 0.42)) * 0.85);
        if (d > rad + edgeJitter) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t || t.biome < Biome.SAND) continue;
        if (t.ownerKingdomId === -1 || t.cityId === city.id) {
          t.ownerKingdomId = city.kingdomId;
          t.cityId = city.id;
        }
      }
    }
    this.minimapDirty = true;
  }

  private expandOrganicBorder(city: City, k: Kingdom) {
    // Realistic country growth: pick border tiles and absorb fertile plains, riversides & coasts!
    const cx = Math.floor(city.x);
    const cy = Math.floor(city.y);
    const maxReach = Math.min(34, city.radius + 7 + k.era * 2 + city.tier * 2);
    for (let attempt = 0; attempt < 22; attempt++) {
      const ang = this.rand() * Math.PI * 2;
      const dist = 2 + this.rand() * (maxReach - 2);
      const tx = cx + Math.round(Math.cos(ang) * dist);
      const ty = cy + Math.round(Math.sin(ang) * dist);
      const t = this.getTile(tx, ty);
      if (!t || t.biome < Biome.SAND || t.ownerKingdomId !== -1) continue;
      // Avoid crossing huge mountain walls unless dwarves
      if (t.biome === Biome.MOUNTAIN && city.race !== 'dwarf' && this.rand() < 0.72) continue;

      // Must touch an existing tile of this same kingdom (contiguous real country shape!)
      let touchesOwn = false;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nb = this.getTile(tx + ox, ty + oy);
        if (nb && nb.ownerKingdomId === k.id) {
          touchesOwn = true;
          break;
        }
      }
      if (!touchesOwn) continue;

      t.ownerKingdomId = k.id;
      t.cityId = city.id;
      this.minimapDirty = true;
      // Occasionally absorb one adjacent twin tile for smooth filled frontiers
      const tx2 = tx + (this.rand() > 0.5 ? 1 : -1);
      const t2 = this.getTile(tx2, ty);
      if (t2 && t2.biome >= Biome.SAND && t2.ownerKingdomId === -1 && t2.biome !== Biome.MOUNTAIN) {
        t2.ownerKingdomId = k.id;
        t2.cityId = city.id;
      }
    }
  }

  private buildCityCore(city: City, k: Kingdom) {
    const cx = Math.floor(city.x);
    const cy = Math.floor(city.y);
    const center = this.getTile(cx, cy);
    if (center && center.biome >= Biome.SAND) {
      center.tree = 'none';
      center.building = k.era === 0 ? 'camp' : k.era === 5 ? 'arcology' : 'hall';
      center.buildingEra = k.era;
      center.buildingRace = city.race;
      center.road = true;
      center.ownerKingdomId = k.id;
      center.cityId = city.id;
    }
    // Cross-avenue town center street layout right from the start!
    for (let d = -2; d <= 2; d++) {
      const th = this.getTile(cx + d, cy);
      const tv = this.getTile(cx, cy + d);
      if (th && th.biome >= Biome.SAND && th.biome !== Biome.MOUNTAIN) {
        th.road = true;
        th.tree = 'none';
        if (d === 1 && k.era >= 1 && th.building === 'none') {
          th.building = 'plaza';
          th.buildingEra = k.era;
          th.buildingRace = city.race;
        }
      }
      if (tv && tv.biome >= Biome.SAND && tv.biome !== Biome.MOUNTAIN) {
        tv.road = true;
        tv.tree = 'none';
      }
    }
    // Starter neighboring cottages along the crossroads
    const starterSpots: [number, number][] = [
      [-1, -1],
      [1, -1],
      [-1, 1],
    ];
    for (const [dx, dy] of starterSpots) {
      const t = this.getTile(cx + dx, cy + dy);
      if (t && t.biome >= Biome.SAND && t.biome !== Biome.MOUNTAIN && t.building === 'none') {
        t.building = k.era === 0 ? 'camp' : k.era === 5 ? 'arcology' : k.era >= 2 ? 'house' : 'hut';
        t.buildingEra = k.era;
        t.buildingRace = city.race;
        t.buildingVariant = Math.floor(this.rand() * 4);
        t.tree = 'none';
        t.road = true;
        t.ownerKingdomId = k.id;
        t.cityId = city.id;
        city.buildingsCount++;
      }
    }
  }

  public findNearestCity(x: number, y: number, filter?: (c: City) => boolean): City | null {
    let best: City | null = null;
    let bestDist = Infinity;
    for (const c of this.cities) {
      if (filter && !filter(c)) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }

  public isAtWar(k1: number, k2: number): War | null {
    if (k1 === k2) return null;
    for (const w of this.wars) {
      if ((w.attackerId === k1 && w.defenderId === k2) || (w.attackerId === k2 && w.defenderId === k1)) return w;
    }
    return null;
  }

  public declareWar(attackerId: number, defenderId: number, casusBelli?: string) {
    if (attackerId === defenderId || this.isAtWar(attackerId, defenderId)) return;
    const a = this.kingdoms.find((k) => k.id === attackerId && k.alive);
    const d = this.kingdoms.find((k) => k.id === defenderId && k.alive);
    if (!a || !d) return;

    const ac = this.cities.find((c) => c.kingdomId === attackerId);
    const dc = this.cities.find((c) => c.kingdomId === defenderId);
    const fx = ac && dc ? (ac.x + dc.x) / 2 : WORLD_W / 2;
    const fy = ac && dc ? (ac.y + dc.y) / 2 : WORLD_H / 2;

    if (!a.generalName) {
      a.generalName = genCitizenName(a.race, this.rand);
      a.generalTrait = pick(GENERAL_TRAITS, this.rand);
    }
    if (!d.generalName) {
      d.generalName = genCitizenName(d.race, this.rand);
      d.generalTrait = pick(GENERAL_TRAITS, this.rand);
    }

    const reason = casusBelli ?? this.pickCasusBelli(a, d);
    const war: War = {
      id: this.nextId++,
      attackerId,
      defenderId,
      casusBelli: reason,
      startYear: this.year,
      attackerKills: 0,
      defenderKills: 0,
      attackerTactic: a.doctrine,
      defenderTactic: d.doctrine,
      frontX: fx,
      frontY: fy,
      tension: 100,
      lastBattleTick: this.worldTime,
    };
    this.wars.push(war);
    a.relations[defenderId] = -85;
    d.relations[attackerId] = -85;
    a.grudges[defenderId] = (a.grudges[defenderId] ?? 0) + 20;
    d.grudges[attackerId] = (d.grudges[attackerId] ?? 0) + 30;
    a.dominantFear = 'Rivals';
    d.dominantFear = 'Rivals';

    // Organize soldiers into real tactical formation armies!
    this.formArmiesForWar(war, a, d);

    // Grand opening shock-and-awe missile salvo for Modern/Cyberpunk nations!
    if (a.era >= 4 && dc) {
      this.launchMissileSalvo(a, dc.x, dc.y, a.era === 5 ? 9 : 4, a.era === 5 ? 'plasma' : 'cruise');
    }
    if (d.era >= 4 && ac) {
      this.launchMissileSalvo(d, ac.x, ac.y, d.era === 5 ? 9 : 4, d.era === 5 ? 'plasma' : 'cruise');
    }
    // Immediate vanguard tanks/planes roll out for Modern/Cyberpunk
    if (a.era >= 4 && ac) {
      const n = a.era === 5 ? 4 : 3;
      for (let m = 0; m < n; m++) {
        this.spawnWarUnit(a, a.era === 5 ? (m % 2 === 0 ? 'interceptor' : 'hovertank') : (m % 2 === 0 ? 'jet' : 'tank'), ac.x + (this.rand() - 0.5) * 4, ac.y + (this.rand() - 0.5) * 4);
      }
      this.spawnWarUnit(a, a.era === 5 ? 'megaship' : 'bomber', ac.x, ac.y);
    }
    if (d.era >= 4 && dc) {
      const n = d.era === 5 ? 4 : 3;
      for (let m = 0; m < n; m++) {
        this.spawnWarUnit(d, d.era === 5 ? (m % 2 === 0 ? 'interceptor' : 'hovertank') : (m % 2 === 0 ? 'jet' : 'tank'), dc.x + (this.rand() - 0.5) * 4, dc.y + (this.rand() - 0.5) * 4);
      }
      this.spawnWarUnit(d, d.era === 5 ? 'megaship' : 'bomber', dc.x, dc.y);
    }

    this.logEvent(
      'war',
      `War: ${a.name} vs ${d.name}`,
      `Reason: ${reason}. Generals ${a.generalName} (${a.generalTrait}) faces ${d.generalName} (${d.generalTrait}).`,
      fx,
      fy,
      '#ff5d5d'
    );
    sound.warHorn();
  }

  private pickCasusBelli(a: Kingdom, d: Kingdom): string {
    if ((a.grudges[d.id] ?? 0) > 45) return 'Blood Grudge';
    if (a.religionId !== -1 && d.religionId !== -1 && a.religionId !== d.religionId) return 'Religious Heresy';
    if (a.era >= 5 && d.era >= 4) return 'Corporate Takeover';
    if (a.race === 'elf' && d.era >= 3) return 'Deforestation Anger';
    if (a.race === 'dwarf' || d.race === 'dwarf') return 'Ore & Resource Envy';
    return pick(CASUS_BELLI, this.rand);
  }

  public makePeace(k1: number, k2?: number) {
    const targets = this.wars.filter(
      (w) =>
        (k2 !== undefined && ((w.attackerId === k1 && w.defenderId === k2) || (w.attackerId === k2 && w.defenderId === k1))) ||
        (k2 === undefined && (w.attackerId === k1 || w.defenderId === k1))
    );
    for (const w of targets) {
      const a = this.kingdoms.find((k) => k.id === w.attackerId);
      const d = this.kingdoms.find((k) => k.id === w.defenderId);
      if (a && d) {
        a.truces[d.id] = this.year + 14;
        d.truces[a.id] = this.year + 14;
        a.relations[d.id] = -10;
        d.relations[a.id] = -10;
        a.warExhaustion = Math.max(0, a.warExhaustion - 35);
        d.warExhaustion = Math.max(0, d.warExhaustion - 35);
        this.logEvent(
          'peace',
          `Peace Treaty: ${a.name} & ${d.name}`,
          `After ${Math.max(1, this.year - w.startYear)} yrs (${w.attackerKills + w.defenderKills} slain), truce signed until Year ${this.year + 14}.`,
          w.frontX,
          w.frontY,
          '#5ce0a8'
        );
      }
      // Disband armies belonging to this ended war
      for (const army of this.armies) {
        if (army.warId === w.id) {
          for (const cid of army.memberIds) {
            const c = this.citizens.find((cc) => cc.id === cid);
            if (c) {
              c.armyId = null;
              c.retreating = false;
            }
          }
        }
      }
      this.armies = this.armies.filter((ar) => ar.warId !== w.id);
      this.warUnits = this.warUnits.filter((u) => u.kingdomId !== w.attackerId && u.kingdomId !== w.defenderId ? true : this.wars.some((ow) => ow !== w && (ow.attackerId === u.kingdomId || ow.defenderId === u.kingdomId)));

      const idx = this.wars.indexOf(w);
      if (idx !== -1) this.wars.splice(idx, 1);
    }
    if (targets.length > 0) sound.peaceChime();
  }

  public sparkRebellion(kingdomId: number) {
    const k = this.kingdoms.find((kk) => kk.id === kingdomId && kk.alive);
    if (!k) return;
    const kCities = this.cities.filter((c) => c.kingdomId === kingdomId);
    let rebelCity = kCities.find((c) => !c.isCapital);
    if (!rebelCity) {
      // Split capital pop into a rebel camp nearby!
      const cap = kCities[0];
      if (!cap) return;
      const ox = Math.max(4, Math.min(WORLD_W - 4, cap.x + (this.rand() > 0.5 ? 6 : -6)));
      const oy = Math.max(4, Math.min(WORLD_H - 4, cap.y + (this.rand() > 0.5 ? 5 : -5)));
      const tile = this.getTile(Math.floor(ox), Math.floor(oy));
      if (!tile || tile.biome < Biome.SAND) return;
      rebelCity = {
        ...cap,
        id: this.nextId++,
        name: `Free ${cap.name}`,
        x: Math.floor(ox) + 0.5,
        y: Math.floor(oy) + 0.5,
        popTotal: Math.max(8, Math.round(cap.popTotal * 0.35)),
        isCapital: true,
        deathsByCause: {},
        radius: 3,
      };
      cap.popTotal = Math.max(6, Math.round(cap.popTotal * 0.65));
      this.cities.push(rebelCity);
    }

    const rId = this.nextId++;
    const color = pick(RACES[k.race].bannerPalette.filter((c) => c !== k.color), this.rand) ?? '#ff7ad9';
    const rebelKingdom: Kingdom = {
      ...k,
      id: rId,
      name: `${rebelCity.name} Rebels`,
      color,
      leaderName: genCitizenName(k.race, this.rand),
      leaderTrait: 'Ambitious',
      government: k.era >= 4 ? 'Megacorp Syndicate' : 'Republic',
      stability: 68,
      grudges: { [k.id]: 60 },
      relations: { [k.id]: -90 },
      truces: {},
      capitalCityId: rebelCity.id,
      foundedYear: this.year,
    };
    this.kingdoms.push(rebelKingdom);
    rebelCity.kingdomId = rId;
    rebelCity.isCapital = true;
    this.claimTerritory(rebelCity, rebelCity.radius);
    for (const p of this.citizens) {
      if (p.cityId === rebelCity.id) {
        p.kingdomId = rId;
        p.bannerColor = color;
      }
    }
    this.logEvent(
      'politics',
      `Civil War in ${k.name}!`,
      `${rebelKingdom.leaderName} breaks away in ${rebelCity.name} over rising unrest and fear.`,
      rebelCity.x,
      rebelCity.y,
      '#ff9f43'
    );
    this.declareWar(rId, k.id, 'Civil Rebellion');
  }

  // ==================== GOD TOOLS ====================
  public editTerrain(x: number, y: number, biome: Biome, radius: number) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius + 0.3) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        t.biome = biome;
        if (biome <= Biome.SHALLOW_WATER) {
          t.tree = 'none';
          t.building = 'none';
          t.road = false;
          t.fire = 0;
          t.ownerKingdomId = -1;
          t.cityId = -1;
          t.resource = 'none';
        } else if (biome === Biome.FOREST_FLOOR && this.rand() < 0.55) {
          t.tree = this.rand() < 0.3 ? 'pine' : 'oak';
          t.treeStage = 0.6 + this.rand() * 0.4;
        } else if (biome === Biome.WASTELAND) {
          t.tree = t.tree !== 'none' ? 'scorched' : 'none';
          t.pollution = Math.min(1, t.pollution + 0.5);
        } else if (biome === Biome.MOUNTAIN) {
          t.tree = 'none';
          t.building = 'none';
        }
      }
    }
  }

  public paintTrees(x: number, y: number, radius: number) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius + 0.2) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t || t.biome < Biome.SAND || t.biome === Biome.MOUNTAIN || t.building !== 'none' || t.road) continue;
        if (this.rand() < 0.65) {
          t.tree = t.biome === Biome.SAND ? 'palm' : t.biome === Biome.SNOW ? 'pine' : this.rand() < 0.25 ? 'birch' : 'oak';
          t.treeStage = 0.55 + this.rand() * 0.45;
          if (t.biome === Biome.WASTELAND) t.biome = Biome.PLAINS;
          t.pollution = Math.max(0, t.pollution - 0.3);
        }
      }
    }
  }

  public paintOre(x: number, y: number, radius: number) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius + 0.2) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t || t.biome < Biome.SAND) continue;
        if (this.rand() < 0.5) {
          const r = this.rand();
          t.resource = r < 0.2 ? 'crystal' : r < 0.5 ? 'gold' : 'iron';
        }
      }
    }
  }

  public triggerMeteor(x: number, y: number, isNuke = false) {
    this.meteors.push({
      x: x + (this.rand() - 0.5) * 14,
      y: y - 22,
      targetX: x,
      targetY: y,
      progress: 0,
      power: isNuke ? 7.5 : 4.2,
      isNuke,
    });
    sound.thunder();
  }

  private spawnExplosion(x: number, y: number, power: number, isNuke: boolean, fromMissile = false) {
    const r = Math.ceil(power);
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    this.screenShake = Math.min(18, this.screenShake + (isNuke ? 16 : 8));
    if (isNuke) this.flashAlpha = 0.85;

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const dist = Math.hypot(dx, dy);
        if (dist > power) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        if (dist < power * 0.45) {
          t.crater = true;
          t.scarYears = Math.max(t.scarYears ?? 0, 32 + Math.floor(this.rand() * 20));
          t.ruin = true;
          t.tree = 'none';
          t.building = 'none';
          t.road = false;
          if (t.biome >= Biome.SAND) t.biome = Biome.WASTELAND;
          t.pollution = 1;
        } else if (dist < power * 0.85) {
          if (t.tree !== 'none') t.tree = 'scorched';
          t.scarYears = Math.max(t.scarYears ?? 0, 22 + Math.floor(this.rand() * 16));
          if (t.biome >= Biome.SAND) {
            if (isNuke) t.biome = Biome.WASTELAND;
            t.fire = Math.max(t.fire, 0.75 * this.rand());
            this.activeFires.add((cy + dy) * WORLD_W + (cx + dx));
            t.pollution = Math.min(1, t.pollution + 0.65);
          }
          if (this.rand() < 0.45) t.building = 'none';
        } else if (t.tree !== 'none' && this.rand() < 0.55) {
          t.fire = Math.max(t.fire, 0.55);
          this.activeFires.add((cy + dy) * WORLD_W + (cx + dx));
        }
      }
    }
    // Remove any AA batteries destroyed in the blast & sync city counters
    for (let bi = this.aaBatteries.length - 1; bi >= 0; bi--) {
      const b = this.aaBatteries[bi];
      const t = this.getTile(b.tx, b.ty);
      if (!t || t.building !== 'sam') {
        const ownerCity = this.cities.find((c) => c.id === b.cityId);
        if (ownerCity && (ownerCity.aaCount ?? 0) > 0) ownerCity.aaCount = (ownerCity.aaCount ?? 1) - 1;
        this.aaBatteries.splice(bi, 1);
      }
    }
    this.minimapDirty = true;

    // Damage citizens, animals, cities
    let killed = 0;
    for (let i = this.citizens.length - 1; i >= 0; i--) {
      const p = this.citizens[i];
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < power * 1.15) {
        this.killCitizen(p, isNuke ? 'Nuclear Blast' : 'Meteor Strike', 'disaster');
        killed++;
      }
    }
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (Math.hypot(a.x - x, a.y - y) < power * 1.1) {
        this.animals.splice(i, 1);
      }
    }
    for (const c of this.cities) {
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < power * 1.2) {
        const loss = Math.round(c.popTotal * (isNuke ? 0.68 : 0.35));
        c.popTotal = Math.max(0, c.popTotal - loss);
        c.happiness = Math.max(5, c.happiness - 28);
        c.pollution = Math.min(100, c.pollution + (isNuke ? 65 : 22));
        this.deathsByDisaster += loss;
        killed += loss;
        if (d < power * 0.72 && isNuke) {
          c.popTotal = 0;
        }
      }
    }
    this.checkCollapse();

    // Particles
    this.addParticle({ x, y, vx: 0, vy: 0, life: 0.7, maxLife: 0.7, color: isNuke ? '#ffe999' : '#ff8c42', size: power * 18, kind: 'ring' });
    for (let i = 0; i < (isNuke ? 48 : 26); i++) {
      const ang = this.rand() * Math.PI * 2;
      const spd = 1 + this.rand() * (isNuke ? 8 : 5);
      this.addParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.8,
        life: 0.5 + this.rand() * 0.9,
        maxLife: 1.4,
        color: i % 3 === 0 ? '#fff099' : i % 2 === 0 ? '#ff6a2b' : '#4a4a55',
        size: 3 + this.rand() * 6,
        kind: i % 4 === 0 ? 'smoke' : 'fire',
      });
    }

    this.logEvent(
      'disaster',
      isNuke ? 'Thermonuclear Strike!' : 'Meteor Impact!',
      `${isNuke ? 'A blinding blast' : 'A blazing meteor'} devastated the land, claiming ${killed} lives and scorching the forests.`,
      x,
      y,
      '#ff6a2b'
    );
    sound.boom();
    if (isNuke && !fromMissile) {
      this.triggerNuclearChain(-1);
    }
  }

  public triggerFire(x: number, y: number, radius = 2) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const tx = cx + dx;
        const ty = cy + dy;
        const t = this.getTile(tx, ty);
        if (t && t.biome >= Biome.SAND) {
          t.fire = Math.max(t.fire, 0.85);
          this.activeFires.add(ty * WORLD_W + tx);
        }
      }
    }
    this.addParticle({ x, y, vx: 0, vy: -0.6, life: 0.5, maxLife: 0.5, color: '#ff8833', size: 6, kind: 'fire' });
  }

  public triggerLightning(x: number, y: number) {
    const pts: { x: number; y: number }[] = [];
    let lx = x + (this.rand() - 0.5) * 4;
    let ly = y - 16;
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      pts.push({ x: lx + (i === steps ? 0 : (this.rand() - 0.5) * 1.8), y: ly + ((y - ly) * i) / steps });
    }
    this.bolts.push({ points: pts, life: 0.25 });
    this.screenShake = Math.min(10, this.screenShake + 4);
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const t = this.getTile(tx, ty);
    if (t && t.biome >= Biome.SAND) {
      t.fire = Math.max(t.fire, 0.9);
      this.activeFires.add(ty * WORLD_W + tx);
    }
    for (const p of this.citizens) {
      if (Math.hypot(p.x - x, p.y - y) < 1.6) {
        this.killCitizen(p, 'Lightning Bolt', 'disaster');
      }
    }
    sound.thunder();
  }

  public triggerPlague(x: number, y: number, customName?: string) {
    const city = this.findNearestCity(x, y, (c) => Math.hypot(c.x - x, c.y - y) < 16);
    const era = city ? this.kingdoms.find((k) => k.id === city.kingdomId)?.era ?? 0 : 0;
    const name = customName ?? pick(era >= 3 ? MODERN_DISEASES : EARLY_DISEASES, this.rand);
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        const t = this.getTile(tx, ty);
        if (t) {
          t.plagueSpore = Math.min(1, t.plagueSpore + 0.85);
          this.activeSpores.add(ty * WORLD_W + tx);
        }
      }
    }
    if (city) {
      city.outbreak = name;
      city.outbreakTimer = 20;
      city.dominantFear = 'Plague';
      city.fearLevel = Math.min(100, city.fearLevel + 35);
      this.logEvent('plague', `Outbreak: ${name}`, `A virulent plague erupts in ${city.name}!`, city.x, city.y, '#84e058');
    }
    for (const p of this.citizens) {
      if (Math.hypot(p.x - x, p.y - y) < 5.5) {
        this.infectCitizen(p, name);
      }
    }
    for (let i = 0; i < 18; i++) {
      this.addParticle({
        x: x + (this.rand() - 0.5) * 4,
        y: y + (this.rand() - 0.5) * 4,
        vx: (this.rand() - 0.5) * 0.8,
        vy: -0.4 - this.rand() * 0.6,
        life: 1.4,
        maxLife: 1.4,
        color: '#84e058',
        size: 4 + this.rand() * 3,
        kind: 'spore',
      });
    }
    sound.plague();
  }

  public triggerQuake(x: number, y: number) {
    this.screenShake = Math.min(16, this.screenShake + 11);
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        if (Math.abs(dx - dy) <= 0.6 && this.rand() < 0.35 && t.biome >= Biome.SAND) {
          t.crater = true;
          if (t.building !== 'none' && t.buildingEra < 3) t.building = 'none';
        }
        if (t.tree !== 'none' && this.rand() < 0.25) t.tree = 'dead';
      }
    }
    for (const c of this.cities) {
      if (Math.hypot(c.x - x, c.y - y) < 7) {
        const k = this.kingdoms.find((kk) => kk.id === c.kingdomId);
        const loss = Math.round(c.popTotal * (k && k.era >= 4 ? 0.06 : 0.22));
        c.popTotal = Math.max(2, c.popTotal - loss);
        this.deathsByDisaster += loss;
        c.happiness = Math.max(10, c.happiness - 16);
      }
    }
    this.addParticle({ x, y, vx: 0, vy: 0, life: 0.75, maxLife: 0.75, color: '#c4a47c', size: 28, kind: 'ring' });
    this.logEvent('disaster', 'Earthquake!', 'Tectonic tremors split the earth and collapse fragile dwellings.', x, y, '#c4a47c');
    sound.boom();
  }

  public triggerTornado(x: number, y: number) {
    this.tornadoes.push({
      x,
      y,
      vx: (this.rand() - 0.5) * 3.5,
      vy: (this.rand() - 0.5) * 3.5,
      life: 16,
      phase: 0,
    });
    this.logEvent('disaster', 'Tornado Formed!', 'A roaring vortex tears across forests and settlements.', x, y, '#a5b4fc');
    sound.thunder();
  }

  public triggerBlessing(x: number, y: number, radius = 5) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        t.fire = 0;
        t.plagueSpore = 0;
        t.pollution = Math.max(0, t.pollution - 0.5);
        t.crater = false;
        if (t.biome === Biome.WASTELAND) t.biome = Biome.PLAINS;
        if (t.tree === 'scorched' || t.tree === 'dead') {
          t.tree = 'oak';
          t.treeStage = 0.6;
        } else if (t.tree === 'none' && (t.biome === Biome.PLAINS || t.biome === Biome.FOREST_FLOOR) && t.building === 'none' && !t.road && this.rand() < 0.18) {
          t.tree = 'oak';
          t.treeStage = 0.45;
        }
      }
    }
    for (const p of this.citizens) {
      if (Math.hypot(p.x - x, p.y - y) < radius + 1.5) {
        p.sick = null;
        p.sickTimer = 0;
        p.hp = p.maxHp;
        p.hunger = 100;
        p.morale = 100;
      }
    }
    for (const c of this.cities) {
      if (Math.hypot(c.x - x, c.y - y) < radius + 3) {
        c.outbreak = null;
        c.food += 55;
        c.happiness = Math.min(100, c.happiness + 18);
        c.healthIndex = Math.min(100, c.healthIndex + 22);
      }
    }
    for (let i = 0; i < 24; i++) {
      this.addParticle({
        x: x + (this.rand() - 0.5) * radius * 2,
        y: y - 3 + (this.rand() - 0.5) * radius * 1.4,
        vx: -0.4,
        vy: 5.5,
        life: 0.55,
        maxLife: 0.55,
        color: i % 3 === 0 ? '#7ce8ff' : '#96f2c7',
        size: 2,
        kind: 'rain',
      });
    }
    sound.blessing();
  }

  public triggerCure(x: number, y: number, radius = 8) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        t.plagueSpore = 0;
        this.activeSpores.delete((cy + dy) * WORLD_W + (cx + dx));
      }
    }
    let cured = 0;
    for (const p of this.citizens) {
      if (Math.hypot(p.x - x, p.y - y) < radius + 2) {
        if (p.sick) {
          p.sick = null;
          p.sickTimer = 0;
          cured++;
        }
        p.hp = p.maxHp;
      }
    }
    for (const c of this.cities) {
      if (Math.hypot(c.x - x, c.y - y) < radius + 3) {
        c.outbreak = null;
        c.outbreakTimer = 0;
        c.healthIndex = 100;
        c.happiness = Math.min(100, c.happiness + 12);
      }
    }
    this.addParticle({ x, y, vx: 0, vy: 0, life: 0.9, maxLife: 0.9, color: '#5ce0a8', size: radius * 14, kind: 'ring' });
    this.floatText(x, y - 1, cured > 0 ? `Cured ${cured}!` : 'Purified!', '#5ce0a8');
    sound.blessing();
  }

  public triggerGoldenAge(x: number, y: number) {
    const city = this.findNearestCity(x, y, (c) => Math.hypot(c.x - x, c.y - y) < 16);
    if (!city) return;
    const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
    if (!k) return;
    city.goldenAgeTimer = 32;
    city.gold += 350;
    city.food += 180;
    city.happiness = 100;
    k.treasury += 450;
    k.economy = 'Golden';
    k.stability = Math.min(100, k.stability + 15);
    this.spawnCaravanFrom(city, k);
    this.addParticle({ x: city.x, y: city.y, vx: 0, vy: 0, life: 1.0, maxLife: 1.0, color: '#f7d154', size: 34, kind: 'ring' });
    this.floatText(city.x, city.y - 1.5, 'Golden Age!', '#f7d154');
    this.publishNews(
      createArticle(
        this.nextId++,
        this.year,
        'economy',
        `Golden Boom Strikes ${city.name}!`,
        `Trade chests overflow as ${k.name} enters a dazzling era of prosperity. Markets cheer and caravans race down the highways.`,
        k.race,
        k.era,
        city.x,
        city.y,
        '#f7d154',
        k.name,
        this.rand,
        true
      )
    );
    sound.hero();
  }

  public forgeAlliance(k1: number, k2: number) {
    if (k1 === k2) return;
    const a = this.kingdoms.find((k) => k.id === k1 && k.alive);
    const b = this.kingdoms.find((k) => k.id === k2 && k.alive);
    if (!a || !b) return;
    this.makePeace(k1, k2);
    if (!a.allies.includes(k2)) a.allies.push(k2);
    if (!b.allies.includes(k1)) b.allies.push(k1);
    a.relations[k2] = Math.max(70, a.relations[k2] ?? 70);
    b.relations[k1] = Math.max(70, b.relations[k1] ?? 70);
    const ac = this.cities.find((c) => c.id === a.capitalCityId);
    const bc = this.cities.find((c) => c.id === b.capitalCityId);
    if (ac && bc) {
      this.layRoad(Math.floor(ac.x), Math.floor(ac.y), Math.floor(bc.x), Math.floor(bc.y), 95);
      this.spawnCaravanFrom(ac, a, bc);
    }
    this.logEvent(
      'peace',
      `Alliance: ${a.name} & ${b.name}`,
      `${a.leaderName} and ${b.leaderName} sign a historic trade and mutual defense pact.`,
      ac?.x ?? WORLD_W / 2,
      ac?.y ?? WORLD_H / 2,
      '#f7d154'
    );
    sound.peaceChime();
  }

  public cycleTaxPolicy(kingdomId: number) {
    const k = this.kingdoms.find((kk) => kk.id === kingdomId && kk.alive);
    if (!k) return;
    k.taxPolicy = k.taxPolicy === 'Low' ? 'Fair' : k.taxPolicy === 'Fair' ? 'Heavy' : 'Low';
    const cap = this.cities.find((c) => c.id === k.capitalCityId);
    if (cap) {
      this.publishNews(
        generateLeaderActionArticle(
          this.nextId++,
          this.year,
          k,
          k.taxPolicy === 'Heavy' ? 'tax_up' : 'tax_down',
          cap.x,
          cap.y,
          this.rand
        )
      );
    }
    sound.click();
  }

  public spawnCaravanFrom(origin: City, k: Kingdom, forcedDest?: City) {
    if (this.caravans.length >= 42) return;
    const candidates = forcedDest
      ? [forcedDest]
      : this.cities.filter((c) => {
          if (c.id === origin.id) return false;
          if (this.isAtWar(c.kingdomId, k.id)) return false;
          return Math.hypot(c.x - origin.x, c.y - origin.y) < 120;
        });
    if (candidates.length === 0) return;
    const dest = pick(candidates, this.rand);
    const goodsPool: TradeCaravan['goods'][] = k.era === 5 ? ['Data', 'Silk', 'Ore'] : ['Grain', 'Ore', 'Timber', 'Silk'];
    this.caravans.push({
      id: this.nextId++,
      fromCityId: origin.id,
      toCityId: dest.id,
      kingdomId: k.id,
      partnerKingdomId: dest.kingdomId,
      x: origin.x,
      y: origin.y,
      tx: dest.x,
      ty: dest.y,
      value: 25 + origin.tier * 20 + k.era * 18 + (k.allies.includes(dest.kingdomId) ? 35 : 0),
      goods: pick(goodsPool, this.rand),
      color: k.era === 5 ? '#2ee6ff' : '#f7d154',
    });
  }

  public boostEra(x: number, y: number) {
    const city = this.findNearestCity(x, y, (c) => Math.hypot(c.x - x, c.y - y) < 12);
    if (!city) return;
    const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
    if (!k) return;
    if (k.era >= 5) {
      k.techProgress += 150;
      this.floatText(city.x, city.y - 1.5, 'Peak Era!', '#ff4ecd');
      return;
    }
    const nextEra = ERAS[(k.era + 1) as EraId];
    k.techProgress = nextEra.techRequired + 5;
    this.advanceKingdomEra(k);
    sound.eraUp();
  }

  private advanceKingdomEra(k: Kingdom) {
    if (k.era >= 5) return;
    k.era = (k.era + 1) as EraId;
    const era = ERAS[k.era];
    if (k.era === 1) k.government = 'Chieftaincy';
    else if (k.era === 2) k.government = k.religionId !== -1 && this.rand() < 0.3 ? 'Theocracy' : 'Monarchy';
    else if (k.era === 3) k.government = 'Industrial Empire';
    else if (k.era === 4) k.government = 'Republic';
    else if (k.era === 5) k.government = 'Megacorp Syndicate';

    const cap = this.cities.find((c) => c.id === k.capitalCityId) ?? this.cities.find((c) => c.kingdomId === k.id);
    // Upgrade existing buildings visually (preserve megastructure architecture!)
    const megaTypes = new Set<BuildingType>(['wall', 'gate', 'watchtower', 'keep', 'barracks', 'depot', 'sam', 'helipad', 'megalith', 'skydeck']);
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      if (t.ownerKingdomId === k.id && t.building !== 'none') {
        if (t.building === 'depot' || t.building === 'barracks' || t.building === 'sam') {
          t.buildingEra = k.era;
        } else if (!megaTypes.has(t.building)) {
          t.buildingEra = k.era;
          if (k.era === 5 && (t.building === 'house' || t.building === 'skyscraper') && this.rand() < 0.45) {
            t.building = 'arcology';
          } else if (k.era === 4 && t.building === 'house' && this.rand() < 0.4) {
            t.building = 'skyscraper';
          } else if (k.era === 3 && t.building === 'hut' && this.rand() < 0.5) {
            t.building = 'house';
          } else if (k.era === 1 && t.building === 'camp') {
            t.building = 'hut';
          }
        }
      }
    }
    // Upgrade existing AA battery tech & seed Modern/Cyberpunk air defense rings!
    for (const aa of this.aaBatteries) {
      if (aa.kingdomId === k.id) aa.era = k.era;
    }
    if (k.era >= 4) {
      const kc = this.cities.filter((c) => c.kingdomId === k.id);
      const popSum = kc.reduce((s, c) => s + c.popTotal, 0);
      k.peakPop = Math.max(k.peakPop ?? 0, popSum);
      k.peakCities = Math.max(k.peakCities ?? 0, kc.length);
      const isDef = k.race === 'dwarf' || k.race === 'elf';
      const seedCount = k.era === 5 ? (isDef ? 4 : 2) : isDef ? 3 : 1;
      for (const c of kc) {
        this.seedCityAaBatteries(c, k, seedCount);
      }
    }
    // Raise living citizens' lifespans!
    for (const p of this.citizens) {
      if (p.kingdomId === k.id) {
        const boost = 10 + (k.era >= 4 ? 18 : 0) + (k.era === 5 ? 36 : 0);
        p.maxAge += boost;
        p.maxHp *= 1.18;
        p.hp = p.maxHp;
      }
    }

    if (cap) {
      this.floatText(cap.x, cap.y - 1.8, `${era.shortName}!`, era.accentColor);
      this.addParticle({ x: cap.x, y: cap.y, vx: 0, vy: 0, life: 1.0, maxLife: 1.0, color: era.accentColor, size: 32, kind: 'ring' });
      this.logEvent(
        'era',
        `${k.name} Enters ${era.name}`,
        `${k.name} advances to the ${era.shortName} era! Lifespans climb toward ${era.baseLifespan + RACES[k.race].lifespanBonus} yrs.`,
        cap.x,
        cap.y,
        era.accentColor
      );
    }
  }

  private infectCitizen(p: Citizen, disease: string) {
    if (p.sick) return;
    const city = this.cities.find((c) => c.id === p.cityId);
    const k = this.kingdoms.find((kk) => kk.id === p.kingdomId);
    const rel = k ? this.getReligion(k.religionId) : null;
    const resist =
      RACES[p.race].diseaseResist +
      (k ? k.era * 0.1 : 0) +
      (city ? city.sanitation * 0.004 : 0) +
      (rel ? (rel.healthMod - 1) * 0.5 : 0);
    if (this.rand() < Math.min(0.85, resist)) return;
    p.sick = disease;
    p.sickTimer = 6 + this.rand() * 10;
  }

  private killCitizen(p: Citizen, cause: string, bucket: 'disease' | 'war' | 'old' | 'disaster') {
    const idx = this.citizens.indexOf(p);
    if (idx === -1) return;
    this.citizens.splice(idx, 1);

    if (bucket === 'disease') this.deathsByDisease++;
    else if (bucket === 'war') this.deathsByWar++;
    else if (bucket === 'old') this.deathsByOldAge++;
    else this.deathsByDisaster++;

    const city = this.cities.find((c) => c.id === p.cityId);
    if (city) {
      city.popTotal = Math.max(0, city.popTotal - 1);
      city.deathsByCause[cause] = (city.deathsByCause[cause] ?? 0) + 1;
    }
    const k = this.kingdoms.find((kk) => kk.id === p.kingdomId);
    if (k) k.totalDeaths++;

    this.addParticle({
      x: p.x,
      y: p.y,
      vx: (this.rand() - 0.5) * 0.8,
      vy: -0.6,
      life: 0.45,
      maxLife: 0.45,
      color: bucket === 'disease' ? '#84e058' : bucket === 'old' ? '#e2e8f0' : '#ff4d4d',
      size: 3,
      kind: 'blood',
    });

    if ((city && city.popTotal <= 0) || !this.citizens.some((c) => c.kingdomId === p.kingdomId)) {
      this.checkCollapse();
    }
  }

  // ==================== MAIN TICK ====================
  public step(dt: number) {
    const clamped = Math.min(0.08, dt);
    this.worldTime += clamped;
    this.dayPhase = (this.dayPhase + clamped * 0.012) % 1;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - clamped * 28);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - clamped * 1.4);

    // Year progression (~5.5s per year at 1x)
    this.yearAccum += clamped;
    if (this.yearAccum >= 5.5) {
      this.yearAccum -= 5.5;
      this.year++;
      this.onNewYear();
    }

    // Update projectiles, meteors, bolts, tornadoes, particles, birds, flying AVs
    this.updateFX(clamped);

    // Update organized formation armies, war machines, ballistic missiles & megastructure defense turrets
    this.updateArmies(clamped);
    this.updateWarUnits(clamped);
    this.updateMissiles(clamped);
    this.updateMegastructures(clamped);

    // Update individual citizens
    this.updateCitizens(clamped);

    // Update animals
    this.updateAnimals(clamped);

    // Periodic subsystem ticks
    this.fireAccum += clamped;
    if (this.fireAccum >= 0.45) {
      this.fireAccum = 0;
      this.updateFiresAndSpores();
    }

    this.ecoAccum += clamped;
    if (this.ecoAccum >= 2.2) {
      this.ecoAccum = 0;
      this.updateEcology();
    }

    this.cityAccum += clamped;
    if (this.cityAccum >= 1.5) {
      this.cityAccum = 0;
      this.updateCities();
    }

    this.warAccum += clamped;
    if (this.warAccum >= 1.2) {
      this.warAccum = 0;
      this.updateWars();
    }

    this.diploAccum += clamped;
    if (this.diploAccum >= 4.0) {
      this.diploAccum = 0;
      this.updateDiplomacy();
    }

    this.disasterAccum += clamped;
    if (this.disasterAccum >= 11.0) {
      this.disasterAccum = 0;
      this.randomWorldEvent();
    }

    this.birdAccum += clamped;
    if (this.birdAccum >= 0.5) {
      this.birdAccum = 0;
      this.recomputeStats();
    }
  }

  private onNewYear() {
    // Check dead cities & kingdoms
    this.checkCollapse();
    for (const k of this.kingdoms) {
      if (!k.alive) continue;
      const kc = this.cities.filter((c) => c.kingdomId === k.id);
      if (kc.length > 0 && !kc.some((c) => c.id === k.capitalCityId)) {
        k.capitalCityId = kc[0].id;
        kc[0].isCapital = true;
      }
      // Track Modern/Cyberpunk peak strength for >70% destruction nuke trigger
      if (k.era >= 4) {
        const popSum = kc.reduce((s, c) => s + c.popTotal, 0);
        k.peakPop = Math.max(k.peakPop ?? 0, popSum);
        k.peakCities = Math.max(k.peakCities ?? 0, kc.length);
      }
      // Natural aging of leaders
      if (this.rand() < 0.03) {
        k.leaderName = genCitizenName(k.race, this.rand);
        k.leaderTrait = pick(LEADER_TRAITS, this.rand);
      }
    }

    // Age citizens & check natural mortality
    for (let i = this.citizens.length - 1; i >= 0; i--) {
      const p = this.citizens[i];
      p.age++;
      if (p.age >= p.maxAge) {
        this.killCitizen(p, 'Old Age', 'old');
        continue;
      }
      const k = this.kingdoms.find((kk) => kk.id === p.kingdomId);
      const era = k ? ERAS[k.era] : ERAS[0];
      // Early civilizations suffer harsher random hazards (accidents, childbirth, winter chill)
      if (k && k.era <= 1 && this.rand() < 0.012 * era.mortalityMult) {
        this.killCitizen(p, pick(['Winter Chill', 'Infection', 'Hunting Accident', 'Storm Exposure'], this.rand), 'disease');
      }
    }

    // Age animals
    for (let i = this.animals.length - 1; i >= 0; i--) {
      this.animals[i].age++;
      if (this.animals[i].age >= this.animals[i].maxAge) this.animals.splice(i, 1);
    }

    // Update religion follower counts
    for (const r of this.religions) r.followers = 0;
    for (const c of this.cities) {
      const r = this.getReligion(c.religionId);
      if (r) r.followers += Math.round(c.popTotal);
    }

    // Slowly fade decades-long battle scars once per year
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      if (t.scarYears && t.scarYears > 0) {
        t.scarYears--;
        if (t.scarYears === 0) {
          t.crater = false;
          t.ruin = false;
        }
      }
    }

    // Clean up wars involving dead kingdoms
    for (let i = this.wars.length - 1; i >= 0; i--) {
      const w = this.wars[i];
      const a = this.kingdoms.find((k) => k.id === w.attackerId && k.alive);
      const d = this.kingdoms.find((k) => k.id === w.defenderId && k.alive);
      if (!a || !d) this.wars.splice(i, 1);
    }
  }

  private updateFX(dt: number) {
    // Meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.progress += dt * (m.isNuke ? 0.9 : 1.35);
      if (this.rand() < 0.8) {
        const curX = m.x + (m.targetX - m.x) * m.progress;
        const curY = m.y + (m.targetY - m.y) * m.progress;
        this.addParticle({ x: curX, y: curY, vx: (this.rand() - 0.5) * 0.8, vy: -0.6, life: 0.35, maxLife: 0.35, color: m.isNuke ? '#a7f3ff' : '#ff9944', size: 4, kind: 'fire' });
      }
      if (m.progress >= 1) {
        this.spawnExplosion(m.targetX, m.targetY, m.power, !!m.isNuke);
        this.meteors.splice(i, 1);
      }
    }

    // Lightning bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }

    // Anti-air interceptor tracer shots
    for (let i = this.aaShots.length - 1; i >= 0; i--) {
      this.aaShots[i].life -= dt;
      if (this.aaShots[i].life <= 0) this.aaShots.splice(i, 1);
    }

    // Tornadoes
    for (let i = this.tornadoes.length - 1; i >= 0; i--) {
      const tor = this.tornadoes[i];
      tor.life -= dt;
      tor.phase += dt * 11;
      tor.vx += (this.rand() - 0.5) * 1.4 * dt;
      tor.vy += (this.rand() - 0.5) * 1.4 * dt;
      tor.x = Math.max(2, Math.min(WORLD_W - 2, tor.x + tor.vx * dt));
      tor.y = Math.max(2, Math.min(WORLD_H - 2, tor.y + tor.vy * dt));
      const t = this.getTile(Math.floor(tor.x), Math.floor(tor.y));
      if (t) {
        if (t.tree !== 'none' && this.rand() < 0.4) t.tree = 'none';
        if (t.building !== 'none' && t.buildingEra < 4 && this.rand() < 0.12) t.building = 'none';
        t.fire = 0;
      }
      for (const p of this.citizens) {
        const d = Math.hypot(p.x - tor.x, p.y - tor.y);
        if (d < 3.2) {
          p.x += (tor.x - p.x) * 1.5 * dt + Math.cos(tor.phase) * 2.5 * dt;
          p.y += (tor.y - p.y) * 1.5 * dt + Math.sin(tor.phase) * 2.5 * dt;
          p.hp -= 12 * dt;
          if (p.hp <= 0) this.killCitizen(p, 'Tornado', 'disaster');
        }
      }
      if (tor.life <= 0) this.tornadoes.splice(i, 1);
    }

    // Projectiles with dramatic splash damage, era advantage, & building destruction!
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      const splash = pr.splash ?? 0;
      let hit = false;

      if (splash <= 0.1) {
        for (let j = this.citizens.length - 1; j >= 0; j--) {
          const p = this.citizens[j];
          if (p.kingdomId === pr.ownerKingdomId) continue;
          if (!this.isAtWar(p.kingdomId, pr.ownerKingdomId)) continue;
          if (Math.hypot(p.x - pr.x, p.y - pr.y) < 0.9) {
            const pk = this.kingdoms.find((kk) => kk.id === p.kingdomId);
            const eraGap = pr.attackerEra !== undefined && pk ? Math.max(0, pr.attackerEra - pk.era) : 0;
            const dmg = pr.damage * Math.pow(1.75, eraGap);
            p.hp -= dmg;
            p.morale = Math.max(0, p.morale - (6 + eraGap * 8));
            if (p.hp <= 0) {
              const war = this.isAtWar(p.kingdomId, pr.ownerKingdomId);
              if (war) {
                if (war.attackerId === pr.ownerKingdomId) war.attackerKills++;
                else war.defenderKills++;
              }
              if (pr.ownerUnitId !== undefined) {
                const ownerU = this.warUnits.find((uu) => uu.id === pr.ownerUnitId);
                if (ownerU) ownerU.kills++;
              }
              this.killCitizen(p, pr.kind === 'plasma' ? 'Plasma Fire' : pr.kind === 'arrow' ? 'Arrow Volley' : 'Gunfire', 'war');
            }
            hit = true;
            break;
          }
        }
        // Check hit on enemy ground war machines (lower eras barely scratch tanks!)
        if (!hit) {
          for (let j = this.warUnits.length - 1; j >= 0; j--) {
            const u = this.warUnits[j];
            if (u.isAir || u.kingdomId === pr.ownerKingdomId) continue;
            if (!this.isAtWar(u.kingdomId, pr.ownerKingdomId)) continue;
            if (Math.hypot(u.x - pr.x, u.y - pr.y) < 1.3) {
              const dmg = Math.max(1.5, pr.damage - u.armor);
              u.hp -= dmg;
              if (u.hp <= 0) {
                if (pr.ownerUnitId !== undefined) {
                  const ownerU = this.warUnits.find((uu) => uu.id === pr.ownerUnitId);
                  if (ownerU) ownerU.kills++;
                }
                this.addParticle({ x: u.x, y: u.y, vx: 0, vy: 0, life: 0.7, maxLife: 0.7, color: '#ff7b29', size: 22, kind: 'ring' });
                this.warUnits.splice(j, 1);
              }
              hit = true;
              break;
            }
          }
        }
      }

      // Splash explosion when life ends OR bomb/shell touches hostile zone!
      if ((splash > 0.1 && pr.life <= 0) || (hit && splash > 0.1)) {
        this.detonateSplash(pr);
        this.projectiles.splice(i, 1);
      } else if (hit || pr.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    // Ambient birds
    for (const b of this.birds) {
      b.phase += dt * 7;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -2) b.x = WORLD_W + 1;
      if (b.x > WORLD_W + 2) b.x = -1;
      if (b.y < -2) b.y = WORLD_H + 1;
      if (b.y > WORLD_H + 2) b.y = -1;
    }

    // Cyberpunk 2077 flying AV spinner traffic between Era 5 cities!
    const cyberCities = this.cities.filter((c) => {
      const k = this.kingdoms.find((kk) => kk.id === c.kingdomId);
      return k && k.era === 5;
    });
    if (cyberCities.length > 0 && this.vehicles.length < Math.min(24, cyberCities.length * 4) && this.rand() < dt * 2.5) {
      const a = pick(cyberCities, this.rand);
      const b = cyberCities.length > 1 ? pick(cyberCities, this.rand) : a;
      this.vehicles.push({
        x: a.x + (this.rand() - 0.5) * 4,
        y: a.y + (this.rand() - 0.5) * 4,
        targetX: b.x + (this.rand() - 0.5) * 5,
        targetY: b.y + (this.rand() - 0.5) * 5,
        color: pick(['#ff4ecd', '#2ee6ff', '#f7d154'], this.rand),
        speed: 4.5 + this.rand() * 3.5,
      });
    }
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      const dx = v.targetX - v.x;
      const dy = v.targetY - v.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.8) {
        this.vehicles.splice(i, 1);
      } else {
        v.x += (dx / d) * v.speed * dt;
        v.y += (dy / d) * v.speed * dt;
      }
    }

    // Live Trade Caravans moving between cities & generating real economic wealth!
    if (this.cities.length >= 2 && this.caravans.length < Math.min(34, this.cities.length * 2) && this.rand() < dt * 1.4) {
      const origin = pick(this.cities, this.rand);
      const ok = this.kingdoms.find((kk) => kk.id === origin.kingdomId && kk.alive);
      if (ok) this.spawnCaravanFrom(origin, ok);
    }
    for (let i = this.caravans.length - 1; i >= 0; i--) {
      const cv = this.caravans[i];
      const dx = cv.tx - cv.x;
      const dy = cv.ty - cv.y;
      const d = Math.hypot(dx, dy);
      if (d < 1.0) {
        const dest = this.cities.find((c) => c.id === cv.toCityId);
        const k1 = this.kingdoms.find((k) => k.id === cv.kingdomId);
        const k2 = this.kingdoms.find((k) => k.id === cv.partnerKingdomId);
        if (dest && k1 && k2) {
          k1.treasury += cv.value;
          k2.treasury += Math.round(cv.value * 0.6);
          k1.tradeIncome += cv.value;
          dest.gold += Math.round(cv.value * 0.4);
          if (cv.goods === 'Grain') dest.food += 25;
          // Caravans gently improve relations & spread tech/religion!
          if (k1.id !== k2.id) {
            k1.relations[k2.id] = Math.min(100, (k1.relations[k2.id] ?? 0) + 2);
            k2.relations[k1.id] = k1.relations[k2.id];
            if (k1.religionId !== -1 && k2.religionId === -1 && this.rand() < 0.08) {
              k2.religionId = k1.religionId;
            }
          }
        }
        this.caravans.splice(i, 1);
      } else {
        const spd = 3.2;
        cv.x += (dx / d) * spd * dt;
        cv.y += (dy / d) * spd * dt;
      }
    }
  }

  private updateFiresAndSpores() {
    // O(active) instead of scanning all 81,600 tiles!
    for (const idx of Array.from(this.activeFires)) {
      const t = this.tiles[idx];
      if (!t || t.fire <= 0) {
        this.activeFires.delete(idx);
        continue;
      }
      const x = idx % WORLD_W;
      const y = (idx - x) / WORLD_W;
      t.fire -= 0.08;
      if (t.tree !== 'none' && t.tree !== 'scorched' && this.rand() < 0.28) {
        t.tree = 'scorched';
        t.pollution = Math.min(1, t.pollution + 0.15);
      }
      if (this.rand() < 0.22) {
        this.addParticle({ x: x + 0.5, y: y + 0.3, vx: (this.rand() - 0.5) * 0.6, vy: -1.3, life: 0.7, maxLife: 0.7, color: this.rand() < 0.5 ? '#ff7b29' : '#4a4d57', size: 3.5, kind: this.rand() < 0.5 ? 'fire' : 'smoke' });
      }
      if (t.fire > 0.25 && this.rand() < 0.24 && this.activeFires.size < 450) {
        const nx = x + Math.floor(this.rand() * 3) - 1;
        const ny = y + Math.floor(this.rand() * 3) - 1;
        const nt = this.getTile(nx, ny);
        if (nt && nt.biome >= Biome.SAND && nt.tree !== 'none' && nt.tree !== 'scorched') {
          nt.fire = Math.max(nt.fire, 0.72);
          this.activeFires.add(ny * WORLD_W + nx);
        }
      }
      if (t.fire <= 0) {
        t.fire = 0;
        this.activeFires.delete(idx);
      }
    }

    for (const idx of Array.from(this.activeSpores)) {
      const t = this.tiles[idx];
      if (!t || t.plagueSpore <= 0) {
        this.activeSpores.delete(idx);
        continue;
      }
      const x = idx % WORLD_W;
      const y = (idx - x) / WORLD_W;
      t.plagueSpore = Math.max(0, t.plagueSpore - 0.045);
      if (this.rand() < 0.08) {
        this.addParticle({ x: x + 0.5, y: y + 0.5, vx: 0, vy: -0.5, life: 0.7, maxLife: 0.7, color: '#84e058', size: 2.5, kind: 'spore' });
      }
      if (t.plagueSpore <= 0) this.activeSpores.delete(idx);
    }
  }

  private updateEcology() {
    // Sample random tiles for smooth natural forest growth & regrowth
    for (let i = 0; i < 160; i++) {
      const x = 1 + Math.floor(this.rand() * (WORLD_W - 2));
      const y = 1 + Math.floor(this.rand() * (WORLD_H - 2));
      const t = this.tiles[y * WORLD_W + x];

      if (t.tree !== 'none' && t.tree !== 'dead' && t.tree !== 'scorched') {
        if (t.treeStage < 1) t.treeStage = Math.min(1, t.treeStage + 0.06);
        // Heavy pollution kills trees!
        if (t.pollution > 0.55 && this.rand() < 0.35) {
          t.tree = 'dead';
        }
        // Natural forest seed spreading
        if (t.treeStage > 0.8 && t.ownerKingdomId === -1 && this.rand() < 0.16) {
          const nx = x + Math.floor(this.rand() * 3) - 1;
          const ny = y + Math.floor(this.rand() * 3) - 1;
          const nt = this.getTile(nx, ny);
          if (nt && nt.tree === 'none' && nt.building === 'none' && !nt.road && (nt.biome === Biome.FOREST_FLOOR || (nt.biome === Biome.PLAINS && this.rand() < 0.35))) {
            nt.tree = t.tree;
            nt.treeStage = 0.25;
          }
        }
      } else if (t.tree === 'scorched' || t.tree === 'dead') {
        // Slowly recover if clean AND battle scars have faded
        if (t.pollution < 0.25 && (t.scarYears ?? 0) <= 0 && this.rand() < 0.08) {
          t.tree = 'none';
        }
      } else if (t.biome === Biome.FOREST_FLOOR && t.building === 'none' && !t.road && t.ownerKingdomId === -1 && (t.scarYears ?? 0) <= 0 && this.rand() < 0.04) {
        t.tree = this.rand() < 0.3 ? 'pine' : 'oak';
        t.treeStage = 0.2;
      }

      // Pollution dissipates slowly in open wilderness with trees
      if (t.pollution > 0) {
        const decay = t.tree !== 'none' && t.tree !== 'dead' ? 0.05 : 0.015;
        t.pollution = Math.max(0, t.pollution - decay);
      }
      if (t.biome === Biome.WASTELAND && t.pollution < 0.1 && (t.scarYears ?? 0) <= 0 && this.rand() < 0.04) {
        t.biome = Biome.PLAINS;
        t.crater = false;
      }
    }

    // Wildlife natural breeding so ecosystems stay lively
    if (this.animals.length < 75 && this.rand() < 0.55) {
      const parent = pick(this.animals, this.rand);
      if (parent) this.spawnAnimal(parent.species, parent.x + (this.rand() - 0.5) * 2, parent.y + (this.rand() - 0.5) * 2);
    }
  }

  private updateAnimals(dt: number) {
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      const tx = Math.floor(a.x);
      const ty = Math.floor(a.y);
      const t = this.getTile(tx, ty);
      if (!t || t.biome < Biome.SAND) {
        a.targetX = WORLD_W / 2;
        a.targetY = WORLD_H / 2;
      }
      // Flee fire
      if (t && t.fire > 0.1) {
        a.state = 'flee';
        a.hp -= 16 * dt;
        if (a.hp <= 0) {
          this.animals.splice(i, 1);
          continue;
        }
      }

      // Predators hunt prey or undefended cavemen
      let targetX = a.targetX;
      let targetY = a.targetY;
      const isPredator = a.species === 'wolf' || a.species === 'bear';
      if (isPredator && this.rand() < 0.08) {
        const prey = this.animals.find((o) => (o.species === 'deer' || o.species === 'sheep') && Math.hypot(o.x - a.x, o.y - a.y) < 7);
        if (prey) {
          a.state = 'hunt';
          targetX = prey.x;
          targetY = prey.y;
          if (Math.hypot(prey.x - a.x, prey.y - a.y) < 0.7) {
            prey.hp -= a.species === 'bear' ? 28 : 16;
            if (prey.hp <= 0) {
              const pi = this.animals.indexOf(prey);
              if (pi !== -1) this.animals.splice(pi, 1);
              a.hunger = 100;
            }
          }
        } else {
          const victim = this.citizens.find((c) => {
            const k = this.kingdoms.find((kk) => kk.id === c.kingdomId);
            return k && k.era <= 1 && Math.hypot(c.x - a.x, c.y - a.y) < 4.5;
          });
          if (victim) {
            targetX = victim.x;
            targetY = victim.y;
            if (Math.hypot(victim.x - a.x, victim.y - a.y) < 0.75) {
              victim.hp -= a.species === 'bear' ? 22 : 12;
              if (victim.hp <= 0) this.killCitizen(victim, a.species === 'bear' ? 'Bear Attack' : 'Wolf Pack', 'disaster');
            }
          }
        }
      }

      const dx = targetX - a.x;
      const dy = targetY - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.4 || this.rand() < 0.015) {
        a.targetX = Math.max(2, Math.min(WORLD_W - 2, a.x + (this.rand() - 0.5) * 9));
        a.targetY = Math.max(2, Math.min(WORLD_H - 2, a.y + (this.rand() - 0.5) * 9));
        a.state = 'graze';
      } else {
        const spd = a.state === 'flee' ? 3.1 : a.state === 'hunt' ? 2.4 : a.species === 'deer' ? 1.5 : 1.05;
        const nx = a.x + (dx / dist) * spd * dt;
        const ny = a.y + (dy / dist) * spd * dt;
        if (this.isWalkable(Math.floor(nx), Math.floor(ny))) {
          a.x = nx;
          a.y = ny;
          a.facing = dx >= 0 ? 1 : -1;
        } else {
          a.targetX = a.x + (this.rand() - 0.5) * 6;
          a.targetY = a.y + (this.rand() - 0.5) * 6;
        }
      }
    }
  }

  private updateCitizens(dt: number) {
    for (let i = this.citizens.length - 1; i >= 0; i--) {
      const p = this.citizens[i];
      if (!p) continue;
      if (p.attackCooldown > 0) p.attackCooldown -= dt;
      const k = this.kingdoms.find((kk) => kk.id === p.kingdomId);
      const city = this.cities.find((c) => c.id === p.cityId);
      const era = k ? ERAS[k.era] : ERAS[0];
      const rDef = RACES[p.race];
      const tile = this.getTile(Math.floor(p.x), Math.floor(p.y));

      // Environmental hazards
      if (tile) {
        if (tile.fire > 0.25) {
          p.hp -= 14 * dt;
          if (p.hp <= 0) {
            this.killCitizen(p, 'Wildfire', 'disaster');
            continue;
          }
        }
        if (tile.plagueSpore > 0.3 && !p.sick && this.rand() < 0.08) {
          this.infectCitizen(p, city?.outbreak ?? pick(EARLY_DISEASES, this.rand));
        }
        if (tile.pollution > 0.65 && k && k.era < 5 && this.rand() < 0.015) {
          this.infectCitizen(p, 'Smog Fever');
        }
      }

      // Sickness logic (deadly early, curable in modern/cyberpunk!)
      if (p.sick) {
        p.sickTimer -= dt;
        const dmg = (k && k.era >= 4 ? 1.8 : 4.2) * (1 - rDef.diseaseResist * 0.45);
        p.hp -= dmg * dt;
        if (p.hp <= 0) {
          this.killCitizen(p, p.sick, 'disease');
          continue;
        }
        // Spread to close neighbors
        if (this.rand() < 0.014) {
          const near = this.citizens.find((o) => o !== p && !o.sick && Math.hypot(o.x - p.x, o.y - p.y) < 1.5);
          if (near) this.infectCitizen(near, p.sick);
        }
        // Recover with clinic/medic/era
        const healBoost = city ? city.clinicsCount * 0.14 : 0;
        if (p.sickTimer <= 0 || this.rand() < healBoost * dt) {
          p.sick = null;
          p.hp = Math.min(p.maxHp, p.hp + 12);
        }
      } else if (p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + (city && city.clinicsCount > 0 ? 5.5 : 1.8) * dt);
      }

      // Hunger
      p.hunger = Math.max(0, p.hunger - 0.55 * dt);
      if (p.hunger < 25 && city && city.food > 2) {
        city.food -= 0.4;
        p.hunger = 88;
      } else if (p.hunger <= 0) {
        p.hp -= 4 * dt;
        if (p.hp <= 0) {
          this.killCitizen(p, 'Starvation', 'disaster');
          continue;
        }
      }

      // War & Combat AI with real Tactics!
      const isFighter = p.profession === 'soldier' || p.profession === 'general' || p.profession === 'hero';
      const activeWar = this.wars.find((w) => w.attackerId === p.kingdomId || w.defenderId === p.kingdomId);

      if (activeWar && isFighter && k) {
        const enemyId = activeWar.attackerId === p.kingdomId ? activeWar.defenderId : activeWar.attackerId;
        const tactic = activeWar.attackerId === p.kingdomId ? activeWar.attackerTactic : activeWar.defenderTactic;
        const army = p.armyId ? this.armies.find((ar) => ar.id === p.armyId && ar.warId === activeWar.id) : undefined;
        const enemy = this.findNearestEnemy(p, enemyId, 16);
        const enemyCity =
          army?.targetCityId
            ? this.cities.find((c) => c.id === army.targetCityId && c.kingdomId === enemyId)
            : this.findNearestCity(p.x, p.y, (c) => c.kingdomId === enemyId);

        // Tactical retreat when army breaks OR soldier critically wounded
        if ((army && army.state === 'retreat') || ((p.hp < p.maxHp * 0.22 || p.morale < 18) && city && p.special !== 'hero')) {
          p.retreating = true;
          p.state = 'flee';
          if (army) {
            const slot = this.getArmySlotWorld(army, p);
            p.targetX = slot.x;
            p.targetY = slot.y;
          } else if (city) {
            p.targetX = city.x;
            p.targetY = city.y;
          }
        } else if (p.hp > p.maxHp * 0.55 && (!army || army.state !== 'retreat')) {
          p.retreating = false;
        }

        const range =
          k.era === 5 ? 6.4 : k.era === 4 ? 5.4 : k.era === 3 ? 4.6 : p.race === 'elf' ? 4.3 : army?.formation === 'siege' || tactic === 'siege' ? 4.8 : 1.4;

        // If soldier belongs to a mustering, marching, or flanking army and enemy is still far, hold exact formation slot!
        if (!p.retreating && army && (army.state === 'muster' || army.state === 'march' || army.state === 'flank' || army.state === 'regroup')) {
          const slot = this.getArmySlotWorld(army, p);
          p.targetX = slot.x;
          p.targetY = slot.y;
          p.state = 'march';
          // Still fire opportunistic ranged volleys if enemies enter weapon range!
          if (enemy && range > 1.8 && Math.hypot(enemy.x - p.x, enemy.y - p.y) <= range && p.attackCooldown <= 0) {
            this.fireSoldierProjectile(p, enemy, k, era, rDef);
          }
        } else if (!p.retreating && enemy) {
          const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
          p.state = 'fight';
          const effectiveForm = army?.formation ?? tactic;

          if (dist > range) {
            if (army) {
              // Advance coherently in formation toward contact!
              const slot = this.getArmySlotWorld(army, p);
              const blend = Math.hypot(enemy.x - p.x, enemy.y - p.y) < 4.2 ? 0.65 : 0.25;
              p.targetX = slot.x * (1 - blend) + enemy.x * blend;
              p.targetY = slot.y * (1 - blend) + enemy.y * blend;
            } else if (tactic === 'flank' || tactic === 'raid') {
              const perp = Math.atan2(enemy.y - p.y, enemy.x - p.x) + (p.id % 2 === 0 ? 0.55 : -0.55);
              p.targetX = p.x + Math.cos(perp) * 3;
              p.targetY = p.y + Math.sin(perp) * 3;
            } else {
              p.targetX = enemy.x;
              p.targetY = enemy.y;
            }
          } else {
            // In weapon range: hold disciplined line or kite backwards!
            if ((effectiveForm === 'skirmish') && dist < 2.6) {
              p.targetX = p.x - (enemy.x - p.x);
              p.targetY = p.y - (enemy.y - p.y);
            } else if (army && (effectiveForm === 'phalanx' || effectiveForm === 'line' || effectiveForm === 'siege')) {
              const slot = this.getArmySlotWorld(army, p);
              p.targetX = slot.x;
              p.targetY = slot.y;
            } else {
              p.targetX = p.x;
              p.targetY = p.y;
            }

            if (p.attackCooldown <= 0) {
              if (range > 1.8) {
                this.fireSoldierProjectile(p, enemy, k, era, rDef);
              } else {
                const rel = this.getReligion(k.religionId);
                const genBonus = k.generalTrait === 'Tactician' ? 1.2 : k.generalTrait === 'Berserker' ? 1.28 : k.generalTrait === 'Coward' ? 0.8 : 1.0;
                const formAtk = effectiveForm === 'wedge' ? 1.26 : effectiveForm === 'phalanx' ? 1.1 : 1.0;
                const enemyArmy = enemy.armyId ? this.armies.find((ar) => ar.id === enemy.armyId) : undefined;
                const enemyDef = enemyArmy?.formation === 'phalanx' || enemyArmy?.formation === 'circle' ? 0.72 : 1.0;
                const dmg =
                  era.weaponPower *
                  rDef.strength *
                  genBonus *
                  formAtk *
                  enemyDef *
                  (p.special === 'hero' ? 1.85 : p.special === 'general' ? 1.4 : 1.0) *
                  (rel ? rel.warMoraleMod : 1.0) *
                  (0.85 + this.rand() * 0.35);

                enemy.hp -= dmg;
                enemy.morale = Math.max(0, enemy.morale - (effectiveForm === 'wedge' ? 10 : 6));
                if (enemyArmy) enemyArmy.morale = Math.max(0, enemyArmy.morale - (effectiveForm === 'wedge' ? 1.6 : 0.9));
                if (enemy.hp <= 0) {
                  p.kills++;
                  if (army) army.kills++;
                  if (enemyArmy) {
                    enemyArmy.losses++;
                    enemyArmy.morale = Math.max(0, enemyArmy.morale - (enemy.special === 'general' ? 18 : 3.2));
                  }
                  if (activeWar.attackerId === p.kingdomId) activeWar.attackerKills++;
                  else activeWar.defenderKills++;
                  this.killCitizen(enemy, 'Battle', 'war');
                }
                p.attackCooldown = 0.72;
              }
              activeWar.frontX = (p.x + enemy.x) / 2;
              activeWar.frontY = (p.y + enemy.y) / 2;
              activeWar.lastBattleTick = this.worldTime;
            }
          }
        } else if (!p.retreating && enemyCity) {
          // If sieging a megastructure, damage its walls before entering!
          const mega = this.megastructures.find((m) => m.cityId === enemyCity.id && m.kingdomId === enemyId && m.wallHp > 0);
          const distToCity = Math.hypot(p.x - enemyCity.x, p.y - enemyCity.y);
          if (mega && distToCity < mega.radius + 3.2) {
            p.state = 'fight';
            if (army) {
              const slot = this.getArmySlotWorld(army, p);
              p.targetX = slot.x;
              p.targetY = slot.y;
            }
            if (p.attackCooldown <= 0) {
              mega.wallHp = Math.max(0, mega.wallHp - era.weaponPower * (army?.formation === 'siege' ? 1.8 : 0.9));
              p.attackCooldown = 0.85;
              if (this.rand() < 0.35) {
                this.addParticle({ x: mega.x + (this.rand() - 0.5) * mega.radius * 1.4, y: mega.y + (this.rand() - 0.5) * mega.radius * 1.4, vx: 0, vy: -1.5, life: 0.45, maxLife: 0.45, color: '#cbd5e1', size: 3, kind: 'smoke' });
              }
              if (mega.wallHp <= 0) {
                this.floatText(mega.x, mega.y - mega.radius, 'WALLS BREACHED!', '#ff8833');
              }
            }
          } else {
            p.state = 'march';
            p.targetX = enemyCity.x + (this.rand() - 0.5) * 2;
            p.targetY = enemyCity.y + (this.rand() - 0.5) * 2;
            if (distToCity < 2.4 && (!mega || mega.wallHp <= 0)) {
              this.captureCity(enemyCity, k);
            }
          }
        }
      } else if (city) {
        // Peacetime daily duties
        if (Math.hypot(p.targetX - p.x, p.targetY - p.y) < 0.55 || this.rand() < 0.025) {
          const rad = city.radius + 1.5;
          if (p.profession === 'forager' && this.rand() < 0.45) {
            const prey = this.animals.find((a) => (a.species === 'deer' || a.species === 'boar') && Math.hypot(a.x - city.x, a.y - city.y) < 9);
            if (prey) {
              p.state = 'hunt';
              p.targetX = prey.x;
              p.targetY = prey.y;
              if (Math.hypot(prey.x - p.x, prey.y - p.y) < 1.1) {
                prey.hp -= 18;
                if (prey.hp <= 0) {
                  const ai = this.animals.indexOf(prey);
                  if (ai !== -1) this.animals.splice(ai, 1);
                  city.food += 22;
                }
              }
            } else {
              p.targetX = city.x + (this.rand() - 0.5) * rad * 2;
              p.targetY = city.y + (this.rand() - 0.5) * rad * 2;
              p.state = 'work';
            }
          } else {
            p.targetX = city.x + (this.rand() - 0.5) * rad * 1.8;
            p.targetY = city.y + (this.rand() - 0.5) * rad * 1.8;
            p.state = p.profession === 'medic' ? 'heal' : p.profession === 'builder' ? 'build' : 'work';
          }
        }
        // Deforestation & resource gathering on contact
        if (tile && tile.tree !== 'none' && tile.tree !== 'dead' && tile.tree !== 'scorched' && p.profession === 'builder' && this.rand() < 0.025) {
          const rel = this.getReligion(city.religionId);
          const forestProtect = rDef.forestAffinity + (rel && rel.doctrine === 'eco_sacred' ? 0.55 : 0);
          if (this.rand() > forestProtect) {
            tile.tree = 'none';
            city.wood += 9;
          }
        }
      }

      // Movement
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.25) {
        const spd =
          (p.state === 'flee' ? 3.2 : p.state === 'march' || p.state === 'fight' ? 2.5 : 1.75) *
          rDef.speed *
          (p.special === 'hero' ? 1.2 : 1.0);
        const nx = p.x + (dx / dist) * spd * dt;
        const ny = p.y + (dy / dist) * spd * dt;
        if (this.isWalkable(Math.floor(nx), Math.floor(ny))) {
          p.x = nx;
          p.y = ny;
          p.facing = dx >= 0 ? 1 : -1;
        } else {
          p.targetX = p.x + (this.rand() - 0.5) * 4;
          p.targetY = p.y + (this.rand() - 0.5) * 4;
        }
      }
    }
  }

  private findNearestEnemy(p: Citizen, enemyKingdomId: number, maxRange: number): Citizen | null {
    let best: Citizen | null = null;
    let bestDist = maxRange;
    for (const o of this.citizens) {
      if (o.kingdomId !== enemyKingdomId) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = o;
      }
    }
    return best;
  }

  private captureCity(city: City, attacker: Kingdom) {
    const prevK = this.kingdoms.find((k) => k.id === city.kingdomId);
    if (!prevK || prevK.id === attacker.id) return;
    city.kingdomId = attacker.id;
    city.happiness = 38;
    city.fearLevel = Math.min(100, city.fearLevel + 25);
    city.dominantFear = 'Rivals';
    city.isCapital = false;
    this.claimTerritory(city, city.radius);
    // Transfer any megastructure complex attached to this city!
    for (const m of this.megastructures) {
      if (m.cityId === city.id) {
        m.kingdomId = attacker.id;
        m.wallHp = Math.max(m.wallHp, m.maxWallHp * 0.45);
        for (let dy = -m.radius; dy <= m.radius; dy++) {
          for (let dx = -m.radius; dx <= m.radius; dx++) {
            const t = this.getTile(Math.floor(m.x) + dx, Math.floor(m.y) + dy);
            if (t && t.cityId === city.id) t.ownerKingdomId = attacker.id;
          }
        }
      }
    }
    // Flip local citizens to occupier or flee
    for (const p of this.citizens) {
      if (p.cityId === city.id) {
        p.kingdomId = attacker.id;
        p.bannerColor = attacker.color;
        p.armyId = null;
      }
    }
    this.logEvent(
      'war',
      `${city.name} Captured!`,
      `${attacker.name} seizes ${city.name} from ${prevK.name}.`,
      city.x,
      city.y,
      attacker.color
    );
    this.addParticle({ x: city.x, y: city.y, vx: 0, vy: 0, life: 0.9, maxLife: 0.9, color: attacker.color, size: 28, kind: 'ring' });
    sound.warHorn();
  }

  private updateCities() {
    for (const city of this.cities) {
      const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
      if (!k) continue;
      const era = ERAS[k.era];
      const rDef = RACES[city.race];
      const rel = this.getReligion(city.religionId);

      // Count nearby resources & pollution
      const cx = Math.floor(city.x);
      const cy = Math.floor(city.y);
      let localPollution = 0;
      let localTrees = 0;
      for (let dy = -city.radius; dy <= city.radius; dy++) {
        for (let dx = -city.radius; dx <= city.radius; dx++) {
          const t = this.getTile(cx + dx, cy + dy);
          if (!t) continue;
          localPollution += t.pollution;
          if (t.tree !== 'none' && t.tree !== 'dead' && t.tree !== 'scorched') localTrees++;
        }
      }

      // Production scaled by tier, pop, religion
      const foodGain = (8 + city.farmsCount * 14 + k.era * 6) * (rel ? rel.foodMod : 1) * (city.goldenAgeTimer > 0 ? 1.3 : 1);
      const foodUse = Math.max(4, city.popTotal * 0.24);
      city.food = Math.max(0, Math.min(1800, city.food + foodGain - foodUse));
      city.wood = Math.min(1200, city.wood + 4 + localTrees * 0.22);
      city.ore = Math.min(1200, city.ore + 2 + city.minesCount * 5 + (city.race === 'dwarf' ? 4 : 0));
      city.gold = Math.min(5000, city.gold + 3 + city.popTotal * 0.14 + k.era * 3);

      // Tech advancement: MUCH slower, authentic historical curve toward Cyberpunk 2077!
      const techBonus = (rel ? rel.techMod : 1) * (city.goldenAgeTimer > 0 ? 1.35 : 1) * (city.crisisTimer > 0 ? 0.55 : 1);
      const eraTech = (0.45 + Math.log10(Math.max(10, city.popTotal)) * 0.85 + city.buildingsCount * 0.04) * rDef.techRate * techBonus;
      k.techProgress += eraTech;
      if (k.era < 5 && k.techProgress >= ERAS[(k.era + 1) as EraId].techRequired) {
        this.advanceKingdomEra(k);
      }

      // Industrial pollution & Deforestation!
      const pollEmit = era.pollutionRate * (0.4 + city.factoriesCount * 0.65) - city.clinicsCount * 0.14;
      city.pollution = Math.max(0, Math.min(100, city.pollution * 0.96 + pollEmit * 2.0));
      if (city.pollution > 18) {
        const pt = this.getTile(cx + Math.floor((this.rand() - 0.5) * city.radius * 2), cy + Math.floor((this.rand() - 0.5) * city.radius * 2));
        if (pt) pt.pollution = Math.min(1, pt.pollution + 0.1);
      }
      // Deforestation increases as cities expand (Elves & Eco-Sacred resist it!)
      const deforestChance = era.deforestationRate * 0.14 * (1 - rDef.forestAffinity * 0.74) * (rel ? 1 / rel.forestMod : 1);
      if (this.rand() < deforestChance) {
        const rx = cx + Math.floor((this.rand() - 0.5) * (city.radius + 4) * 2);
        const ry = cy + Math.floor((this.rand() - 0.5) * (city.radius + 4) * 2);
        const dt = this.getTile(rx, ry);
        if (dt && dt.tree !== 'none' && dt.tree !== 'dead' && dt.tree !== 'scorched') {
          dt.tree = 'none';
          city.wood += 12;
        }
      }

      // Health & Sanitation
      city.sanitation = Math.min(100, 10 + k.era * 16 + city.clinicsCount * 14);
      city.healthIndex = Math.max(15, Math.min(100, city.sanitation + 18 - city.pollution * 0.45 - (city.outbreak ? 28 : 0)));

      // Dominant Fear calculation
      if (city.outbreak) city.dominantFear = 'Plague';
      else if (city.food < 22) city.dominantFear = 'Famine';
      else if (this.wars.some((w) => w.attackerId === k.id || w.defenderId === k.id)) city.dominantFear = 'Rivals';
      else if (k.era === 5 && city.pollution > 45) city.dominantFear = 'Rogue AI';
      else if (rDef.forestAffinity > 0.5 && localTrees < 4) city.dominantFear = 'Forest Ruin';
      else if (city.happiness < 42) city.dominantFear = 'Uprising';
      else city.dominantFear = 'Gods Wrath';
      k.dominantFear = city.dominantFear;

      city.fearLevel = Math.max(5, Math.min(100, 100 - city.happiness + (city.outbreak ? 22 : 0) + (city.food < 25 ? 20 : 0)));

      // Realistic slower Population Growth (huge metropolises are EARNED!)
      const growthCap = (k.era === 0 ? 48 : k.era === 1 ? 140 : k.era === 2 ? 380 : k.era === 3 ? 980 : k.era === 4 ? 2200 : 4800) + city.arcologiesCount * 650;
      const netGrowth =
        (city.food > 20 ? 0.58 : -0.4) *
        rDef.fertility *
        (0.65 + city.healthIndex * 0.008) *
        (city.outbreak ? 0.25 : 1) *
        (k.era >= 3 ? 1.85 : 1.0);

      if (city.popTotal < growthCap && city.popTotal >= 1) {
        city.popTotal = Math.max(0, city.popTotal + netGrowth);
      }

      // Spawn physical citizen sprite up to cap
      const localSprites = this.citizens.filter((c) => c.cityId === city.id).length;
      const desiredSprites = Math.min(28, Math.max(4, Math.floor(Math.sqrt(city.popTotal) * 1.9)));
      if (localSprites < desiredSprites && this.citizens.length < MAX_TRACKED_CITIZENS) {
        this.spawnCitizen(city.race, k.id, city.id, city.x + (this.rand() - 0.5) * 2.5, city.y + (this.rand() - 0.5) * 2.5);
      }

      // Tier & Organic Country Border Sprawl
      const newTier: 0 | 1 | 2 | 3 = city.popTotal >= 520 ? 3 : city.popTotal >= 180 ? 2 : city.popTotal >= 50 ? 1 : 0;
      city.tier = newTier;
      const targetRad = 4 + newTier * 3 + (k.era >= 4 ? 2 : k.era >= 2 ? 1 : 0);
      if (city.radius < targetRad) {
        city.radius = targetRad;
        this.claimTerritory(city, Math.min(city.radius, 7));
      }
      // Continually expand country frontiers organically along fertile plains, rivers & coasts!
      if (this.rand() < 0.72) {
        this.expandOrganicBorder(city, k);
      }

      // Construct structured street-grid city blocks & districts!
      const maxBuildings = 12 + newTier * 14 + k.era * 6;
      if (city.buildingsCount < maxBuildings && city.wood >= 12) {
        this.tryBuildStructure(city, k);
      }

      // Construct big 2x2 superunit storage depot (Mammoth Pen -> Hangar -> Airfield -> Mothership Bay!)
      if (
        !city.hasDepot &&
        ((city.isCapital && city.popTotal >= 22) || (city.tier >= 1 && city.popTotal >= 65)) &&
        city.wood >= 20
      ) {
        this.tryBuildDepot(city, k);
      }

      // RARE Era-Specific Walled Megastructures (Castles, Military Bases, Multi-level Mega-Cities!)
      const hasEraMega = this.megastructures.some((m) => m.kingdomId === k.id && m.era === k.era);
      if (
        !city.hasMegastructure &&
        !hasEraMega &&
        city.tier >= (k.era === 0 ? 1 : 2) &&
        k.treasury >= (k.era === 0 ? 60 : 220) &&
        this.rand() < (k.era >= 2 ? 0.012 : 0.009)
      ) {
        this.constructMegastructure(city, k);
      }

      // Outbreak timer
      if (city.outbreakTimer > 0) {
        city.outbreakTimer -= 1.5;
        if (city.outbreakTimer <= 0) city.outbreak = null;
      }
      if (city.goldenAgeTimer > 0) city.goldenAgeTimer -= 1.5;
      if (city.crisisTimer > 0) city.crisisTimer -= 1.5;

      // Happiness
      const targetHap = Math.max(
        18,
        Math.min(
          98,
          62 +
            (city.food > 45 ? 12 : -22) +
            (city.goldenAgeTimer > 0 ? 16 : 0) -
            (city.outbreak ? 20 : 0) -
            (city.pollution * 0.25) -
            k.warExhaustion * 0.25
        )
      );
      city.happiness += (targetHap - city.happiness) * 0.14;

      // Spontaneous founding of Religion
      if (k.religionId === -1 && city.popTotal >= 28 && this.rand() < 0.06) {
        this.foundReligion(city, k);
      }

      // Expand real countries into networks of Capital + Cities + Towns + Villages!
      const kCities = this.cities.filter((c) => c.kingdomId === k.id);
      const maxCities = Math.min(12, 3 + k.era * 2);
      if (city.popTotal >= 55 && kCities.length < maxCities && this.rand() < 0.028) {
        this.tryExpandColony(city, k);
      }
    }
  }

  private tryBuildStructure(city: City, k: Kingdom) {
    const cx = Math.floor(city.x);
    const cy = Math.floor(city.y);
    const urbanRad = 3 + city.tier * 2 + Math.floor(k.era * 0.8);
    const farmRad = urbanRad + 4;

    // Structured Pokemon Unbound-style street grid: avenues every 3 tiles!
    for (let attempt = 0; attempt < 26; attempt++) {
      const wantFarm = city.farmsCount < 3 + city.tier * 4 + (k.era >= 1 ? 2 : 0) && this.rand() < 0.28;
      const rSpan = wantFarm ? farmRad : urbanRad;
      const dx = Math.floor((this.rand() - 0.5) * rSpan * 2);
      const dy = Math.floor((this.rand() - 0.5) * rSpan * 2);
      const dist = Math.hypot(dx, dy);
      if (dist < 1.2) continue;
      if (wantFarm && dist < urbanRad * 0.72) continue; // Keep farms on the green outer belt!

      const rx = cx + dx;
      const ry = cy + dy;
      const t = this.getTile(rx, ry);
      if (!t || t.biome < Biome.SAND || t.biome === Biome.MOUNTAIN || t.building !== 'none') continue;
      if (t.ownerKingdomId !== k.id && t.ownerKingdomId !== -1) continue;

      // Preserve clean avenue grid spacing every 3 tiles inside cities!
      const isAvenue = dx % 3 === 0 || dy % 3 === 0;
      if (!wantFarm && isAvenue && k.era >= 1) {
        if (!t.road) {
          t.road = true;
          t.tree = 'none';
          t.ownerKingdomId = k.id;
          t.cityId = city.id;
        }
        continue;
      }

      // Check building placement rules per district
      let type: BuildingType = k.era === 0 ? 'camp' : k.era === 1 ? 'hut' : k.era === 5 ? 'arcology' : k.era === 4 ? 'skyscraper' : 'house';

      if (wantFarm && k.era >= 1 && (t.biome === Biome.PLAINS || t.biome === Biome.FOREST_FLOOR || t.biome === Biome.SAND)) {
        type = 'farm';
        city.farmsCount++;
      } else if ((t.biome === Biome.HILLS || t.resource === 'iron' || t.resource === 'gold') && city.minesCount < 6) {
        type = 'mine';
        city.minesCount++;
      } else if (dist <= 3.5 && k.era >= 1 && city.templesCount < 1 + Math.floor(city.tier / 2) && city.religionId !== -1 && this.rand() < 0.32) {
        type = 'temple';
        city.templesCount++;
      } else if (dist <= 4.2 && k.era >= 1 && this.rand() < 0.14) {
        type = this.rand() < 0.55 ? 'market' : 'park';
      } else if (dist <= 4.5 && k.era >= 2 && city.clinicsCount < 1 + city.tier && this.rand() < 0.3) {
        type = 'clinic';
        city.clinicsCount++;
      } else if (dist >= urbanRad * 0.65 && k.era >= 3 && city.factoriesCount < 2 + city.tier * 2 && this.rand() < 0.3) {
        type = 'factory';
        city.factoriesCount++;
      } else if (dist <= urbanRad * 0.85 && (city.barracksCount ?? 0) < 1 + city.tier + (k.era >= 2 ? 1 : 0) && this.rand() < 0.34) {
        type = 'barracks';
        city.barracksCount = (city.barracksCount ?? 0) + 1;
        city.fortification = Math.min(100, city.fortification + 6);
      } else if (
        k.era >= 4 &&
        dist >= urbanRad * 0.42 &&
        (city.aaCount ?? 0) < (city.race === 'dwarf' || city.race === 'elf' ? 3 + city.tier * 2 : 1 + Math.floor(city.tier * 0.7)) &&
        this.rand() < (city.race === 'dwarf' || city.race === 'elf' ? 0.58 : 0.24)
      ) {
        type = 'sam';
        city.aaCount = (city.aaCount ?? 0) + 1;
        city.fortification = Math.min(100, city.fortification + 8);
        this.aaBatteries.push({
          tx: rx,
          ty: ry,
          cityId: city.id,
          kingdomId: k.id,
          era: k.era,
          race: city.race,
          cd: this.rand() * 0.4,
          angle: 0,
        });
      } else if (dist >= urbanRad * 0.72 && k.era >= 2 && city.fortsCount < 2 + Math.floor(city.tier / 2) && this.rand() < 0.22) {
        type = 'fort';
        city.fortsCount++;
        city.fortification = Math.min(100, city.fortification + 14);
      } else if (k.era === 5) {
        type = dist <= 4.5 || this.rand() < 0.58 ? 'arcology' : 'skyscraper';
        if (type === 'arcology') city.arcologiesCount++;
      } else if (k.era === 4) {
        type = dist <= 4.5 && this.rand() < 0.65 ? 'skyscraper' : 'house';
      } else if (k.era === 2 || k.era === 3) {
        type = 'house';
      }

      t.building = type;
      t.buildingEra = k.era;
      t.buildingRace = city.race;
      t.buildingVariant = Math.floor(this.rand() * 4);
      t.tree = 'none';
      t.road = type !== 'farm' && type !== 'park';
      t.ownerKingdomId = k.id;
      t.cityId = city.id;
      city.buildingsCount++;
      city.wood = Math.max(0, city.wood - 10);

      // Connect tile cleanly to nearest avenue/center
      if (type !== 'farm' && dist <= urbanRad + 2) {
        this.layRoad(rx, ry, cx, cy, 24);
      }
      this.minimapDirty = true;
      return;
    }
  }

  private layRoad(x0: number, y0: number, x1: number, y1: number, maxSteps = 55) {
    let x = x0;
    let y = y0;
    for (let i = 0; i < maxSteps; i++) {
      const t = this.getTile(x, y);
      if (t) {
        if (t.biome === Biome.SHALLOW_WATER) {
          // Build authentic wooden/stone bridge across rivers!
          t.building = 'bridge';
          t.road = true;
        } else if (t.biome >= Biome.SAND && t.biome !== Biome.MOUNTAIN) {
          t.road = true;
          t.tree = 'none';
        }
      }
      if (x === x1 && y === y1) break;
      if (Math.abs(x1 - x) > Math.abs(y1 - y)) x += x1 > x ? 1 : -1;
      else y += y1 > y ? 1 : -1;
    }
  }

  private tryExpandColony(parent: City, k: Kingdom) {
    for (let i = 0; i < 36; i++) {
      const ang = this.rand() * Math.PI * 2;
      const dist = 20 + this.rand() * 18;
      const nx = Math.floor(parent.x + Math.cos(ang) * dist);
      const ny = Math.floor(parent.y + Math.sin(ang) * dist);
      const t = this.getTile(nx, ny);
      if (!t || t.biome < Biome.SAND || t.biome === Biome.MOUNTAIN || t.biome === Biome.WASTELAND) continue;
      if (this.cities.some((c) => Math.hypot(c.x - nx, c.y - ny) < 17)) continue;

      const name = genCityName(parent.race, this.rand);
      const colony: City = {
        ...parent,
        id: this.nextId++,
        name,
        x: nx + 0.5,
        y: ny + 0.5,
        radius: 4,
        popTotal: 16,
        food: 95,
        wood: 60,
        isCapital: false,
        deathsByCause: {},
        buildingsCount: 1,
        farmsCount: 0,
        minesCount: 0,
        clinicsCount: 0,
        templesCount: 0,
        fortsCount: 0,
        factoriesCount: 0,
        arcologiesCount: 0,
        barracksCount: 0,
        hasDepot: false,
        depotPos: null,
        tier: 0,
        foundedYear: this.year,
      };
      this.cities.push(colony);
      this.claimTerritory(colony, 4);
      this.buildCityCore(colony, k);
      this.layRoad(nx, ny, Math.floor(parent.x), Math.floor(parent.y), 68);
      parent.popTotal = Math.max(24, parent.popTotal - 16);
      for (let s = 0; s < 5; s++) {
        this.spawnCitizen(parent.race, k.id, colony.id, nx + 0.5 + (this.rand() - 0.5) * 2.0, ny + 0.5 + (this.rand() - 0.5) * 2.0);
      }
      this.logEvent('found', `New Settlement: ${name}`, `${k.name} expands across the frontier from ${parent.name}.`, colony.x, colony.y, k.color);
      this.minimapDirty = true;
      return;
    }
  }

  private updateWars() {
    for (let i = this.wars.length - 1; i >= 0; i--) {
      const w = this.wars[i];
      const a = this.kingdoms.find((k) => k.id === w.attackerId && k.alive);
      const d = this.kingdoms.find((k) => k.id === w.defenderId && k.alive);
      if (!a || !d) {
        this.wars.splice(i, 1);
        continue;
      }
      a.warExhaustion = Math.min(100, a.warExhaustion + 1.1);
      d.warExhaustion = Math.min(100, d.warExhaustion + 1.1);

      // Adaptive generals change tactics mid-war!
      if (this.rand() < 0.12) {
        const pool: WarDoctrine[] = a.era >= 4 ? ['siege', 'flank', 'balanced'] : ['phalanx', 'flank', 'skirmish', 'raid'];
        w.attackerTactic = pick(pool, this.rand);
        w.defenderTactic = pick(pool, this.rand);
      }

      // Peace negotiation when exhausted or stalemate
      const years = this.year - w.startYear;
      if ((years >= 5 && (a.warExhaustion > 52 || d.warExhaustion > 52)) || years >= 16) {
        if (this.rand() < 0.22) {
          this.makePeace(a.id, d.id);
        }
      }
    }
  }

  private updateDiplomacy() {
    const alive = this.kingdoms.filter((k) => k.alive);
    if (alive.length < 2) return;

    // Pick a pair to update relations
    for (const a of alive) {
      a.warExhaustion = Math.max(0, a.warExhaustion - 1.2);
      for (const b of alive) {
        if (a.id >= b.id) continue;
        if (this.isAtWar(a.id, b.id)) continue;
        if ((a.truces[b.id] ?? 0) > this.year) continue;

        let rel = a.relations[b.id] ?? (a.race === b.race ? 25 : -10);
        if (a.religionId !== -1 && b.religionId !== -1 && a.religionId !== b.religionId) rel -= 0.7;
        if (a.religionId !== -1 && a.religionId === b.religionId) rel += 0.9;
        rel += (a.race === b.race ? 0.25 : -0.35);
        a.relations[b.id] = Math.max(-100, Math.min(100, rel));
        b.relations[a.id] = a.relations[b.id];

        // Spread religion along borders!
        if (a.religionId !== -1 && b.religionId === -1 && this.rand() < 0.04) {
          b.religionId = a.religionId;
          for (const c of this.cities) {
            if (c.kingdomId === b.id && c.religionId === -1) c.religionId = a.religionId;
          }
        }

        // Autonomous War Declaration when relations sour
        if (this.wars.length < 4 && a.relations[b.id] < -48 && this.rand() < 0.045 * (a.aggression + b.aggression)) {
          this.declareWar(a.id, b.id);
        }
      }

      // Civil war check when deeply unstable!
      if (alive.length < 10 && a.stability < 28 && this.rand() < 0.04) {
        this.sparkRebellion(a.id);
      }

      // Autonomous Economy, Taxes & Stability cycle
      const taxRate = a.taxPolicy === 'Heavy' ? 1.6 : a.taxPolicy === 'Low' ? 0.65 : 1.0;
      const aCities = this.cities.filter((c) => c.kingdomId === a.id);
      const pop = aCities.reduce((s, c) => s + c.popTotal, 0);
      const upkeep = this.wars.some((w) => w.attackerId === a.id || w.defenderId === a.id) ? pop * 0.42 : pop * 0.14;
      const taxIncome = Math.round(pop * 0.25 * taxRate);
      a.treasury = Math.max(-200, Math.min(25000, a.treasury + taxIncome - upkeep + a.tradeIncome * 0.2));
      a.tradeIncome = Math.round(a.tradeIncome * 0.72);

      // Update Economy State
      if (aCities.some((c) => c.goldenAgeTimer > 0)) a.economy = 'Golden';
      else if (a.treasury > 900 && a.warExhaustion < 25) a.economy = 'Boom';
      else if (a.treasury < 0) a.economy = 'Recession';
      else if (a.treasury < 140) a.economy = 'Tight';
      else a.economy = 'Steady';

      // Heavy taxes erode stability; low taxes calm unrest
      if (a.taxPolicy === 'Heavy') a.stability = Math.max(10, a.stability - 2.2);
      else if (a.taxPolicy === 'Low') a.stability = Math.min(100, a.stability + 1.8);
      if (a.economy === 'Recession') a.stability = Math.max(10, a.stability - 2.5);
      else if (a.economy === 'Boom' || a.economy === 'Golden') a.stability = Math.min(100, a.stability + 1.5);

      // Autonomous tax adjustments
      if (a.treasury < 30 && a.taxPolicy !== 'Heavy' && this.rand() < 0.25) {
        a.taxPolicy = 'Heavy';
        const cap = aCities[0];
        if (cap) this.publishNews(generateLeaderActionArticle(this.nextId++, this.year, a, 'tax_up', cap.x, cap.y, this.rand));
      } else if (a.treasury > 700 && a.taxPolicy === 'Heavy' && this.rand() < 0.28) {
        a.taxPolicy = 'Fair';
        const cap = aCities[0];
        if (cap) this.publishNews(generateLeaderActionArticle(this.nextId++, this.year, a, 'tax_down', cap.x, cap.y, this.rand));
      }
    }
  }

  private randomWorldEvent() {
    const alive = this.kingdoms.filter((k) => k.alive);
    if (alive.length === 0 || this.cities.length === 0) return;
    const city = pick(this.cities, this.rand);
    const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
    if (!k) return;

    const r = this.rand();
    if (r < 0.14) {
      this.spawnSpecialFigure('hero', city.x + (this.rand() - 0.5) * 1.5, city.y + (this.rand() - 0.5) * 1.5);
    } else if (r < 0.27) {
      this.spawnSpecialFigure('failure', city.x + (this.rand() - 0.5) * 1.5, city.y + (this.rand() - 0.5) * 1.5);
    } else if (r < 0.39 && !city.outbreak) {
      if (this.rand() < (k.era >= 4 ? 0.32 : 0.78)) this.triggerPlague(city.x, city.y);
    } else if (r < 0.51 && alive.length >= 2) {
      // Satirical / biased Rival-Race Opinion Article when tensions are simmering!
      const rivals = alive.filter((o) => o.id !== k.id && (k.relations[o.id] ?? 0) < 25);
      const rival = rivals.length > 0 ? pick(rivals, this.rand) : pick(alive.filter((o) => o.id !== k.id), this.rand);
      if (rival) {
        this.publishNews(generateOpinionArticle(this.nextId++, this.year, k, rival, city.x, city.y, this.rand));
      }
    } else if (r < 0.62) {
      // Leader Action article (Feast / Curfew / Reform)
      const act = city.fearLevel > 58 ? 'crackdown' : city.food > 80 ? 'feast' : 'reform';
      if (act === 'feast') city.happiness = Math.min(100, city.happiness + 12);
      if (act === 'reform') k.stability = Math.min(100, k.stability + 10);
      if (act === 'crackdown') k.stability = Math.max(15, k.stability - 6);
      this.publishNews(generateLeaderActionArticle(this.nextId++, this.year, k, act, city.x, city.y, this.rand));
    } else if (r < 0.72) {
      // Religion taking hold or fading article!
      const rel = this.getReligion(k.religionId);
      if (!rel) {
        this.foundReligion(city, k);
      } else {
        const rising = this.rand() < 0.62;
        if (rising) city.happiness = Math.min(100, city.happiness + 6);
        this.publishNews(generateFaithArticle(this.nextId++, this.year, k, rel, rising, city.x, city.y, this.rand));
      }
    } else if (r < 0.8) {
      // Gold/Ore rush economy bulletin!
      city.gold += 140;
      k.treasury += 180;
      this.spawnCaravanFrom(city, k);
      this.publishNews(
        createArticle(
          this.nextId++,
          this.year,
          'economy',
          `Rich Ore Vein Found Near ${city.name}!`,
          `Prospectors uncover gleaming veins outside ${city.name}, sending fresh trade wagons and tax revenue pouring into ${k.name}.`,
          k.race,
          k.era,
          city.x,
          city.y,
          '#f5c742',
          k.name,
          this.rand,
          false
        )
      );
    } else if (r < 0.88) {
      // Forest fire / lightning
      const fx = Math.floor(Math.max(4, Math.min(WORLD_W - 4, this.rand() * WORLD_W)));
      const fy = Math.floor(Math.max(4, Math.min(WORLD_H - 4, this.rand() * WORLD_H)));
      const ft = this.getTile(fx, fy);
      if (ft && ft.tree !== 'none') {
        this.triggerFire(fx, fy, 1);
        this.logEvent('ecology', 'Wildfire Ignited', 'A dry lightning spark lights up the wilderness forest.', fx, fy, '#ff8833');
      }
    } else if (r < 0.94 && k.era === 5) {
      k.cyberIncidents++;
      city.dominantFear = 'Rogue AI';
      city.happiness = Math.max(20, city.happiness - 14);
      this.logEvent('politics', `Rogue AI Breach in ${city.name}`, 'A rogue netrunner AI destabilizes corporate grids across the Neon Sprawl.', city.x, city.y, '#ff4ecd');
    } else {
      this.triggerBlessing(city.x, city.y, 4);
      this.logEvent('ecology', `Bountiful Rains in ${city.name}`, 'Gentle rains revive local woodlands and boost harvests.', city.x, city.y, '#5ce0a8');
    }
  }

  // ==================== RARE ERA MEGASTRUCTURES ====================
  public buildMegastructureAt(wx: number, wy: number) {
    const city = this.findNearestCity(wx, wy, () => true);
    if (!city) return;
    const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
    if (!k) return;
    this.constructMegastructure(city, k);
  }

  public constructMegastructure(city: City, k: Kingdom) {
    const existingIdx = this.megastructures.findIndex((m) => m.cityId === city.id);
    if (existingIdx !== -1) this.megastructures.splice(existingIdx, 1);

    const cx = Math.floor(city.x);
    const cy = Math.floor(city.y);
    const era = k.era;

    const kindMap: Record<EraId, { kind: MegastructureKind; label: string; shape: 'square' | 'circle'; radius: number; hp: number }> = {
      0: { kind: 'henge', label: 'Great Stone Henge', shape: 'circle', radius: 4, hp: 320 },
      1: { kind: 'ziggurat', label: 'Ziggurat Citadel', shape: 'square', radius: 4, hp: 520 },
      2: { kind: 'castle', label: 'Grand Castle', shape: 'square', radius: 5, hp: 850 },
      3: { kind: 'bastion', label: 'Star Bastion', shape: 'circle', radius: 5, hp: 1100 },
      4: { kind: 'base', label: 'Military Base', shape: 'square', radius: 5, hp: 1550 },
      5: { kind: 'megacity', label: 'Sky-Arcology Complex', shape: 'circle', radius: 5, hp: 2200 },
    };
    const cfg = kindMap[era];
    const r = cfg.radius;
    const turretTiles: { tx: number; ty: number }[] = [];
    const gateTiles: { tx: number; ty: number }[] = [];

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        const t = this.getTile(tx, ty);
        if (!t) continue;
        // Raise water edge lightly if needed for a clean flat foundation
        if (t.biome < Biome.SAND || t.biome === Biome.MOUNTAIN) {
          t.biome = Biome.PLAINS;
        }
        const dist = Math.hypot(dx, dy);
        const onSquareEdge = Math.abs(dx) === r || Math.abs(dy) === r;
        const isSquareCorner = Math.abs(dx) === r && Math.abs(dy) === r;
        const isCardinalGate = (dx === 0 && Math.abs(dy) === r) || (dy === 0 && Math.abs(dx) === r);
        const onCircleEdge = dist >= r - 0.55 && dist <= r + 0.55;
        const inside = cfg.shape === 'square' ? Math.abs(dx) < r && Math.abs(dy) < r : dist < r - 0.55;
        const isCircleTurret =
          onCircleEdge && Math.abs(Math.abs(dx) - Math.abs(dy)) <= 1 && Math.abs(dx) >= Math.floor(r * 0.55);

        if (cfg.shape === 'square' && !onSquareEdge && !inside) continue;
        if (cfg.shape === 'circle' && !onCircleEdge && !inside) continue;

        t.tree = 'none';
        t.ownerKingdomId = k.id;
        t.cityId = city.id;
        t.buildingEra = era;
        t.buildingRace = city.race;
        t.buildingVariant = Math.floor(this.rand() * 4);
        t.road = false;

        if (cfg.shape === 'square' ? onSquareEdge : onCircleEdge) {
          if (isCardinalGate) {
            t.building = 'gate';
            t.road = true;
            gateTiles.push({ tx, ty });
          } else if (isSquareCorner || isCircleTurret) {
            t.building = era === 0 ? 'megalith' : 'watchtower';
            if (era >= 1) turretTiles.push({ tx, ty });
          } else {
            t.building = era === 0 ? (Math.abs(dx + dy) % 2 === 0 ? 'megalith' : 'wall') : 'wall';
          }
        } else {
          // Themed interior districts inside the protected wall!
          if (dx === 0 && dy === 0) {
            t.building = 'keep';
          } else if (dx === 0 || dy === 0) {
            t.building = 'skydeck';
            t.road = true;
          } else if (era === 5) {
            // Multi-level Cyberpunk complex: arcologies + helipads + barracks + neon deck
            if ((Math.abs(dx) === 2 && Math.abs(dy) === 2)) {
              t.building = 'arcology';
            } else if ((dx === 2 && dy === -1) || (dx === -2 && dy === 1)) {
              t.building = 'helipad';
            } else if (Math.abs(dx) === 1 && Math.abs(dy) === 2) {
              t.building = 'barracks';
            } else {
              t.building = 'skydeck';
            }
          } else if (era === 4) {
            // Modern Military Base: helipads, barracks/hangars, HQ tarmac
            if ((dx === -2 && dy === -2) || (dx === 2 && dy === 2)) t.building = 'helipad';
            else if (Math.abs(dx) === 2 && Math.abs(dy) === 1) t.building = 'barracks';
            else if (dx === 2 && dy === -2) t.building = 'watchtower';
            else t.building = 'skydeck';
          } else if (era === 3) {
            // Industrial Star Bastion
            if (Math.abs(dx) === 2 && Math.abs(dy) === 2) t.building = 'factory';
            else if (Math.abs(dx) === 1 && Math.abs(dy) === 2) t.building = 'barracks';
            else t.building = 'skydeck';
          } else if (era === 2) {
            // Medieval Grand Castle interior: courtyard, barracks, chapel, market!
            if (dx === -2 && dy === -2) t.building = 'barracks';
            else if (dx === 2 && dy === -2) t.building = 'barracks';
            else if (dx === -2 && dy === 2) t.building = 'temple';
            else if (dx === 2 && dy === 2) t.building = 'market';
            else if (Math.abs(dx) === 3 && Math.abs(dy) === 3) t.building = 'watchtower';
            else t.building = 'skydeck';
          } else if (era === 1) {
            // Bronze Ziggurat Citadel
            if (Math.abs(dx) === 2 && Math.abs(dy) === 2) t.building = 'temple';
            else if (dx === -2 && dy === 1) t.building = 'barracks';
            else t.building = 'skydeck';
          } else {
            // Great Stone Henge
            if (Math.abs(dx) === 2 && Math.abs(dy) === 2) t.building = 'megalith';
            else t.building = 'skydeck';
          }
        }
      }
    }

    const mega: Megastructure = {
      id: this.nextId++,
      kind: cfg.kind,
      name: `${city.name} ${cfg.label}`,
      cityId: city.id,
      kingdomId: k.id,
      race: city.race,
      era,
      x: cx + 0.5,
      y: cy + 0.5,
      radius: r,
      shape: cfg.shape,
      wallHp: cfg.hp,
      maxWallHp: cfg.hp,
      fireCooldown: 0,
      turretTiles,
      gateTiles,
    };
    this.megastructures.push(mega);
    city.hasMegastructure = true;
    city.fortification = 100;
    city.fortsCount += Math.max(2, turretTiles.length);
    k.treasury = Math.max(0, k.treasury - (era === 0 ? 40 : 180));
    this.minimapDirty = true;

    this.floatText(mega.x, mega.y - r - 0.6, cfg.label, ERAS[era].accentColor);
    this.addParticle({ x: mega.x, y: mega.y, vx: 0, vy: 0, life: 1.2, maxLife: 1.2, color: ERAS[era].accentColor, size: (r + 2) * 14, kind: 'ring' });
    this.logEvent(
      'era',
      `Wonder Built: ${mega.name}`,
      `${k.name} completes a rare walled ${cfg.label} protecting ${city.name}!`,
      mega.x,
      mega.y,
      ERAS[era].accentColor
    );
    this.publishNews(
      createArticle(
        this.nextId++,
        this.year,
        'era',
        `${k.name} Unveils Monumental ${cfg.label}!`,
        `Architects in ${city.name} have finished a towering walled ${cfg.label}, complete with ${turretTiles.length > 0 ? `${turretTiles.length} defensive watchtowers` : 'sacred standing stones'} and themed inner districts.`,
        k.race,
        era,
        mega.x,
        mega.y,
        ERAS[era].accentColor,
        k.name,
        this.rand,
        true
      )
    );
    sound.eraUp();
  }

  private updateMegastructures(dt: number) {
    for (const m of this.megastructures) {
      if (m.fireCooldown > 0) m.fireCooldown -= dt;
      // Slowly repair walls during peacetime
      const atWar = this.wars.some((w) => w.attackerId === m.kingdomId || w.defenderId === m.kingdomId);
      if (!atWar && m.wallHp < m.maxWallHp) {
        m.wallHp = Math.min(m.maxWallHp, m.wallHp + 8 * dt);
      }
      if (!atWar || m.turretTiles.length === 0 || m.fireCooldown > 0) continue;

      // Find hostile soldiers approaching the megastructure walls
      const range = m.era === 5 ? 11.5 : m.era === 4 ? 10.5 : m.era === 3 ? 9.0 : 7.8;
      let target: Citizen | null = null;
      let bestD = range;
      for (const c of this.citizens) {
        if (c.kingdomId === m.kingdomId) continue;
        if (!this.isAtWar(m.kingdomId, c.kingdomId)) continue;
        const d = Math.hypot(c.x - m.x, c.y - m.y);
        if (d < bestD) {
          bestD = d;
          target = c;
        }
      }
      if (!target) continue;

      // Nearest watchtower fires a defense volley!
      let shooter = m.turretTiles[0];
      let sd = 999;
      for (const tw of m.turretTiles) {
        const d = Math.hypot(tw.tx + 0.5 - target.x, tw.ty + 0.5 - target.y);
        if (d < sd) {
          sd = d;
          shooter = tw;
        }
      }
      const dx = target.x - (shooter.tx + 0.5);
      const dy = target.y - (shooter.ty + 0.5);
      const len = Math.max(0.1, Math.hypot(dx, dy));
      const spd = m.era === 5 ? 18 : m.era >= 3 ? 14 : 10;
      this.projectiles.push({
        x: shooter.tx + 0.5,
        y: shooter.ty + 0.5,
        vx: (dx / len) * spd,
        vy: (dy / len) * spd,
        life: 0.9,
        maxLife: 0.9,
        color: m.era === 5 ? '#2ee6ff' : m.era >= 4 ? '#ff7070' : m.era >= 3 ? '#ffe066' : '#f4e4c1',
        kind: m.era === 5 ? 'plasma' : m.era >= 3 ? 'bullet' : 'arrow',
        ownerKingdomId: m.kingdomId,
        damage: ERAS[m.era].weaponPower * 1.15,
        attackerEra: m.era,
      });
      m.fireCooldown = m.era === 5 ? 0.35 : m.era === 4 ? 0.52 : 0.78;
    }
  }

  // ==================== ORGANIZED FORMATION ARMIES ====================
  private pickFormationForKingdom(k: Kingdom): FormationType {
    if (k.era >= 4) return pick(['line', 'siege', 'skirmish'], this.rand);
    if (k.race === 'dwarf') return 'phalanx';
    if (k.race === 'elf') return 'skirmish';
    if (k.race === 'orc') return 'wedge';
    if (k.doctrine === 'siege') return 'siege';
    if (k.doctrine === 'skirmish') return 'skirmish';
    if (k.doctrine === 'raid') return 'wedge';
    if (k.doctrine === 'phalanx') return 'phalanx';
    return 'line';
  }

  private formArmiesForWar(war: War, a: Kingdom, d: Kingdom) {
    this.ensureKingdomArmy(war, a, d.id);
    this.ensureKingdomArmy(war, d, a.id);
  }

  private ensureKingdomArmy(war: War, k: Kingdom, enemyId: number) {
    const existing = this.armies.find((ar) => ar.warId === war.id && ar.kingdomId === k.id && ar.memberIds.length > 0);
    const kCap = this.cities.find((c) => c.id === k.capitalCityId) ?? this.cities.find((c) => c.kingdomId === k.id);
    const eCap = this.cities.find((c) => c.kingdomId === enemyId);
    if (!kCap || !eCap) return;

    // Pre-modern kingdoms draft huge combined armies (promoting civilians + raising levies with barracks bonus!)
    const barracksTotal = this.cities.filter((c) => c.kingdomId === k.id).reduce((s, c) => s + (c.barracksCount ?? 0), 0);
    const desiredArmySize = k.era <= 3 ? Math.min(42, 18 + barracksTotal * 4 + k.era * 4) : Math.min(24, 10 + barracksTotal * 2);
    let fighters = this.citizens.filter(
      (c) => c.kingdomId === k.id && (c.profession === 'soldier' || c.profession === 'general' || c.profession === 'hero')
    );

    if (fighters.length < desiredArmySize) {
      const recruits = this.citizens.filter(
        (c) => c.kingdomId === k.id && c.profession !== 'soldier' && c.profession !== 'general' && c.profession !== 'hero' && c.profession !== 'medic' && c.special === 'none'
      );
      for (const r of recruits) {
        if (fighters.length >= desiredArmySize) break;
        r.profession = 'soldier';
        r.maxHp *= 1.18;
        r.hp = r.maxHp;
        fighters.push(r);
      }
      // Raise extra war levy soldiers right outside capital/barracks for grand battle scale
      const levyLimit = Math.min(6, desiredArmySize - fighters.length);
      if (levyLimit > 0 && this.citizens.length < MAX_TRACKED_CITIZENS - 10 && kCap.popTotal > 12) {
        for (let lv = 0; lv < levyLimit; lv++) {
          const levy = this.spawnCitizen(
            k.race,
            k.id,
            kCap.id,
            kCap.x + (this.rand() - 0.5) * 4.5,
            kCap.y + (this.rand() - 0.5) * 4.5,
            { age: 19 + Math.floor(this.rand() * 10) }
          );
          if (levy) {
            levy.profession = 'soldier';
            fighters.push(levy);
          }
        }
      }
    }

    if (fighters.length === 0) return;

    if (existing) {
      // Reinforce existing army with unassigned fighters
      const aliveIds = existing.memberIds.filter((id) => this.citizens.some((c) => c.id === id && c.kingdomId === k.id));
      existing.memberIds = aliveIds;
      for (const f of fighters) {
        if (!f.armyId && !existing.memberIds.includes(f.id)) {
          f.armyId = existing.id;
          existing.memberIds.push(f.id);
        }
      }
      this.assignFormationSlots(existing);
      return;
    }

    const heading = Math.atan2(eCap.y - kCap.y, eCap.x - kCap.x);
    const musterDist = 3.2;
    const general = fighters.find((f) => f.special === 'general' || f.special === 'hero') ?? fighters[0];
    const army: Army = {
      id: this.nextId++,
      name: `${k.name.split(' ')[0]} ${pick(['Legion', 'Vanguard', 'Corps', 'Host', 'Taskforce'], this.rand)}`,
      kingdomId: k.id,
      warId: war.id,
      color: k.color,
      formation: this.pickFormationForKingdom(k),
      state: 'muster',
      x: Math.max(4, Math.min(WORLD_W - 4, kCap.x + Math.cos(heading) * musterDist)),
      y: Math.max(4, Math.min(WORLD_H - 4, kCap.y + Math.sin(heading) * musterDist)),
      heading,
      targetX: eCap.x,
      targetY: eCap.y,
      morale: 92,
      maxMorale: 100,
      cohesion: 100,
      generalId: general?.id ?? null,
      memberIds: fighters.map((f) => f.id),
      targetCityId: eCap.id,
      targetArmyId: null,
      phaseTimer: 3.0,
      volleyCooldown: 0,
      kills: 0,
      losses: 0,
    };
    this.armies.push(army);
    for (const f of fighters) {
      f.armyId = army.id;
      f.retreating = false;
    }
    this.assignFormationSlots(army);
  }

  private assignFormationSlots(army: Army) {
    const members = army.memberIds
      .map((id) => this.citizens.find((c) => c.id === id))
      .filter((c): c is Citizen => !!c);
    const n = members.length;
    if (n === 0) return;

    members.forEach((m, idx) => {
      m.slotIndex = idx;
      const offset = this.computeFormationOffset(army.formation, idx, n);
      m.slotOx = offset.ox;
      m.slotOy = offset.oy;
    });
  }

  private computeFormationOffset(form: FormationType, idx: number, total: number): { ox: number; oy: number } {
    const spacing = 0.85;
    if (form === 'phalanx') {
      const cols = Math.max(3, Math.ceil(total / 2.2));
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      return { ox: -row * 0.72, oy: (col - (cols - 1) / 2) * 0.74 };
    }
    if (form === 'line') {
      const cols = Math.max(4, Math.ceil(total / 1.8));
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      return { ox: -row * 0.9, oy: (col - (cols - 1) / 2) * 0.92 };
    }
    if (form === 'wedge') {
      let row = 0;
      let rem = idx;
      while (rem >= row + 1) {
        rem -= row + 1;
        row++;
      }
      return { ox: -row * 0.88, oy: (rem - row / 2) * 0.86 };
    }
    if (form === 'skirmish') {
      const span = Math.max(1, total - 1);
      const frac = idx / span - 0.5;
      return { ox: -Math.abs(frac) * 1.9, oy: frac * Math.max(3.5, total * 0.78) };
    }
    if (form === 'circle') {
      const ang = (idx / Math.max(1, total)) * Math.PI * 2;
      const rad = Math.max(1.1, total * 0.22);
      return { ox: Math.cos(ang) * rad, oy: Math.sin(ang) * rad };
    }
    // Siege: tight front shield wall + rear firing battery
    const frontCount = Math.ceil(total * 0.55);
    if (idx < frontCount) {
      return { ox: 0.9, oy: (idx - (frontCount - 1) / 2) * spacing };
    }
    const rIdx = idx - frontCount;
    const rTotal = Math.max(1, total - frontCount);
    return { ox: -1.4, oy: (rIdx - (rTotal - 1) / 2) * 1.05 };
  }

  private getArmySlotWorld(army: Army, p: Citizen): { x: number; y: number } {
    const ox = p.slotOx ?? 0;
    const oy = p.slotOy ?? 0;
    const cos = Math.cos(army.heading);
    const sin = Math.sin(army.heading);
    return {
      x: Math.max(2, Math.min(WORLD_W - 2, army.x + ox * cos - oy * sin)),
      y: Math.max(2, Math.min(WORLD_H - 2, army.y + ox * sin + oy * cos)),
    };
  }

  private fireSoldierProjectile(p: Citizen, enemy: Citizen, k: Kingdom, era: { weaponPower: number }, rDef: { strength: number }) {
    const dx = enemy.x - p.x;
    const dy = enemy.y - p.y;
    const d = Math.max(0.1, Math.hypot(dx, dy));
    const spd = k.era === 5 ? 16 : k.era >= 3 ? 13 : 9.5;
    const rel = this.getReligion(k.religionId);
    const genBonus = k.generalTrait === 'Tactician' ? 1.2 : k.generalTrait === 'Berserker' ? 1.25 : k.generalTrait === 'Coward' ? 0.8 : 1.0;
    const dmg =
      era.weaponPower *
      rDef.strength *
      genBonus *
      (p.special === 'hero' ? 1.85 : p.special === 'general' ? 1.4 : 1.0) *
      (rel ? rel.warMoraleMod : 1.0) *
      (0.85 + this.rand() * 0.35);

    this.projectiles.push({
      x: p.x,
      y: p.y,
      vx: (dx / d) * spd,
      vy: (dy / d) * spd,
      life: 0.8,
      maxLife: 0.8,
      color: k.era === 5 ? (p.id % 2 === 0 ? '#ff4ecd' : '#2ee6ff') : k.era >= 3 ? '#ffe066' : '#f4e4c1',
      kind: k.era === 5 ? 'plasma' : k.era >= 3 ? 'bullet' : 'arrow',
      ownerKingdomId: p.kingdomId,
      damage: dmg,
      attackerEra: k.era,
    });
    p.attackCooldown = k.era === 5 ? 0.45 : 0.78;
  }

  private updateArmies(dt: number) {
    // Keep active wars supplied with organized armies
    for (const w of this.wars) {
      const a = this.kingdoms.find((k) => k.id === w.attackerId && k.alive);
      const d = this.kingdoms.find((k) => k.id === w.defenderId && k.alive);
      if (a && d) {
        if (Math.random() < 0.04) {
          this.ensureKingdomArmy(w, a, d.id);
          this.ensureKingdomArmy(w, d, a.id);
        }
      }
    }

    for (let i = this.armies.length - 1; i >= 0; i--) {
      const army = this.armies[i];
      const war = this.wars.find((w) => w.id === army.warId);
      const k = this.kingdoms.find((kk) => kk.id === army.kingdomId && kk.alive);
      if (!war || !k) {
        this.armies.splice(i, 1);
        continue;
      }
      const enemyId = war.attackerId === k.id ? war.defenderId : war.attackerId;
      // Prune fallen members
      army.memberIds = army.memberIds.filter((id) => this.citizens.some((c) => c.id === id && c.kingdomId === k.id));
      if (army.memberIds.length === 0) {
        this.armies.splice(i, 1);
        continue;
      }
      if (army.phaseTimer > 0) army.phaseTimer -= dt;
      if (army.volleyCooldown > 0) army.volleyCooldown -= dt;

      // Nearest enemy army and target city
      const enemyArmy = this.armies
        .filter((o) => o.warId === war.id && o.kingdomId === enemyId && o.memberIds.length > 0)
        .sort((x, y) => Math.hypot(x.x - army.x, x.y - army.y) - Math.hypot(y.x - army.x, y.y - army.y))[0];
      const enemyCity = this.findNearestCity(army.x, army.y, (c) => c.kingdomId === enemyId);
      const homeCity = this.findNearestCity(army.x, army.y, (c) => c.kingdomId === k.id);

      // Compute average cohesion
      let cohesionSum = 0;
      for (const id of army.memberIds) {
        const c = this.citizens.find((cc) => cc.id === id);
        if (!c) continue;
        const slot = this.getArmySlotWorld(army, c);
        const off = Math.hypot(c.x - slot.x, c.y - slot.y);
        cohesionSum += Math.max(0, 100 - off * 18);
      }
      army.cohesion = Math.round(cohesionSum / Math.max(1, army.memberIds.length));

      // State transitions
      if (army.morale < 24 && homeCity) {
        army.state = 'retreat';
        army.targetX = homeCity.x;
        army.targetY = homeCity.y;
      } else if (army.state === 'retreat' && homeCity) {
        if (Math.hypot(army.x - homeCity.x, army.y - homeCity.y) < 5) {
          army.state = 'regroup';
          army.phaseTimer = 4.0;
        }
      } else if (army.state === 'regroup') {
        army.morale = Math.min(army.maxMorale, army.morale + 14 * dt);
        if (army.phaseTimer <= 0 && army.morale >= 62) {
          army.state = 'march';
          this.assignFormationSlots(army);
        }
      } else if (army.state === 'muster') {
        if (army.phaseTimer <= 0 || army.cohesion > 75) {
          army.state = 'march';
        }
      } else {
        // Choose engagement target
        const distArmy = enemyArmy ? Math.hypot(enemyArmy.x - army.x, enemyArmy.y - army.y) : 999;
        const distCity = enemyCity ? Math.hypot(enemyCity.x - army.x, enemyCity.y - army.y) : 999;
        if (enemyArmy && distArmy <= distCity + 12) {
          army.targetArmyId = enemyArmy.id;
          army.targetCityId = null;
          army.targetX = enemyArmy.x;
          army.targetY = enemyArmy.y;
          army.state = distArmy < 7.5 ? 'engage' : 'march';
          // Flank maneuver bonus!
          if (army.formation === 'skirmish' && distArmy < 12 && distArmy > 5.5) {
            const perp = Math.atan2(enemyArmy.y - army.y, enemyArmy.x - army.x) + (army.id % 2 === 0 ? 0.6 : -0.6);
            army.targetX = army.x + Math.cos(perp) * 4;
            army.targetY = army.y + Math.sin(perp) * 4;
          }
          if (distArmy < 7.5) {
            war.frontX = (army.x + enemyArmy.x) / 2;
            war.frontY = (army.y + enemyArmy.y) / 2;
          }
        } else if (enemyCity) {
          army.targetCityId = enemyCity.id;
          army.targetArmyId = null;
          const mega = this.megastructures.find((m) => m.cityId === enemyCity.id && m.kingdomId === enemyId && m.wallHp > 0);
          army.targetX = enemyCity.x;
          army.targetY = enemyCity.y;
          if (mega && distCity < mega.radius + 3.6) {
            army.state = 'siege';
            army.formation = 'siege';
            this.assignFormationSlots(army);
          } else {
            army.state = 'march';
          }
        }
        // Slow morale recovery when out of heavy combat
        if (army.state === 'march') {
          army.morale = Math.min(army.maxMorale, army.morale + 1.8 * dt);
        }
      }

      // Advance army anchor smoothly in formation
      const dx = army.targetX - army.x;
      const dy = army.targetY - army.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.35 && army.state !== 'muster' && army.state !== 'regroup') {
        army.heading = Math.atan2(dy, dx);
        const stopAt = army.state === 'engage' ? 3.2 : army.state === 'siege' ? 6.5 : 0.4;
        if (dist > stopAt) {
          const baseSpd = army.state === 'retreat' ? 2.55 : army.formation === 'phalanx' ? 1.35 : army.formation === 'wedge' ? 1.85 : 1.6;
          const nx = army.x + (dx / dist) * baseSpd * dt;
          const ny = army.y + (dy / dist) * baseSpd * dt;
          if (this.isWalkable(Math.floor(nx), Math.floor(ny))) {
            army.x = nx;
            army.y = ny;
          } else {
            // Slide along shoreline/wall edge
            const perp = army.heading + Math.PI * 0.5;
            const sx = army.x + Math.cos(perp) * baseSpd * dt;
            const sy = army.y + Math.sin(perp) * baseSpd * dt;
            if (this.isWalkable(Math.floor(sx), Math.floor(sy))) {
              army.x = sx;
              army.y = sy;
            }
          }
        }
      }

      // Massive pre-modern armies leave battle scars, burn & plunder enemy towns as they sweep through!
      const ax = Math.floor(army.x);
      const ay = Math.floor(army.y);
      if (army.state === 'engage' || army.state === 'siege') {
        const scarT = this.getTile(ax + Math.floor((this.rand() - 0.5) * 3), ay + Math.floor((this.rand() - 0.5) * 3));
        if (scarT && scarT.biome >= Biome.SAND && scarT.biome !== Biome.MOUNTAIN) {
          scarT.scarYears = Math.max(scarT.scarYears ?? 0, 24 + Math.floor(this.rand() * 16));
          if (scarT.tree !== 'none' && this.rand() < 0.28) scarT.tree = 'scorched';
        }
      }
      if (enemyCity && Math.hypot(army.x - enemyCity.x, army.y - enemyCity.y) < enemyCity.radius + 4.2 && this.rand() < 0.14) {
        const ek = this.kingdoms.find((kk) => kk.id === enemyCity.kingdomId);
        // Plunder gold/food/wood
        const lootGold = Math.min(enemyCity.gold, 18 + Math.floor(army.memberIds.length * 1.4));
        const lootFood = Math.min(enemyCity.food, 12);
        enemyCity.gold -= lootGold;
        enemyCity.food -= lootFood;
        enemyCity.popTotal = Math.max(0, enemyCity.popTotal - (k.era >= 3 ? 6 : 3.2));
        enemyCity.happiness = Math.max(5, enemyCity.happiness - 6);
        k.treasury += lootGold;
        if (homeCity) homeCity.food = Math.min(1800, homeCity.food + lootFood);
        // Torch & level buildings and forests around the sacked town!
        const btx = Math.floor(enemyCity.x + (this.rand() - 0.5) * (enemyCity.radius + 2));
        const bty = Math.floor(enemyCity.y + (this.rand() - 0.5) * (enemyCity.radius + 2));
        const bt = this.getTile(btx, bty);
        if (bt && bt.ownerKingdomId === enemyCity.kingdomId) {
          bt.scarYears = Math.max(bt.scarYears ?? 0, 28 + Math.floor(this.rand() * 18));
          bt.ruin = true;
          if (bt.tree !== 'none') bt.tree = 'scorched';
          if (bt.building !== 'none' && bt.building !== 'skydeck') {
            if (bt.building !== 'keep' && bt.building !== 'hall' || enemyCity.popTotal <= 10 || (ek && k.era - ek.era >= 2)) {
              bt.building = 'none';
              bt.crater = true;
            }
          }
          bt.fire = 0.92;
          this.activeFires.add(bty * WORLD_W + btx);
          this.addParticle({ x: btx + 0.5, y: bty + 0.5, vx: 0, vy: -1.8, life: 0.7, maxLife: 0.7, color: '#ff7b29', size: 5, kind: 'fire' });
          this.minimapDirty = true;
        }
        if (enemyCity.popTotal <= 0) {
          this.checkCollapse();
        }
      }
    }
  }

  // ==================== ERA WAR DEVICES & SUPER-UNITS ====================
  private detonateSplash(pr: Projectile) {
    const r = pr.splash ?? 2.2;
    this.addParticle({
      x: pr.x,
      y: pr.y,
      vx: 0,
      vy: 0,
      life: 0.55,
      maxLife: 0.55,
      color: pr.kind === 'beam' || pr.kind === 'plasma' ? '#2ee6ff' : '#ff7b29',
      size: r * 14,
      kind: 'ring',
    });
    for (let s = 0; s < 5; s++) {
      this.addParticle({
        x: pr.x + (this.rand() - 0.5) * r * 0.7,
        y: pr.y + (this.rand() - 0.5) * r * 0.7,
        vx: (this.rand() - 0.5) * 3,
        vy: -1 - this.rand() * 2,
        life: 0.55,
        maxLife: 0.55,
        color: s % 2 === 0 ? '#ff9933' : '#4a4f5c',
        size: 4,
        kind: 'smoke',
      });
    }

    // Crush enemy citizens inside blast!
    for (let j = this.citizens.length - 1; j >= 0; j--) {
      const p = this.citizens[j];
      if (p.kingdomId === pr.ownerKingdomId) continue;
      if (!this.isAtWar(p.kingdomId, pr.ownerKingdomId)) continue;
      const d = Math.hypot(p.x - pr.x, p.y - pr.y);
      if (d <= r) {
        const pk = this.kingdoms.find((kk) => kk.id === p.kingdomId);
        const eraGap = pr.attackerEra !== undefined && pk ? Math.max(0, pr.attackerEra - pk.era) : 0;
        const dmg = pr.damage * (1 - d / (r + 1.5)) * Math.pow(1.9, eraGap);
        p.hp -= dmg;
        p.morale = Math.max(0, p.morale - 22);
        if (p.hp <= 0) {
          const war = this.isAtWar(p.kingdomId, pr.ownerKingdomId);
          if (war) {
            if (war.attackerId === pr.ownerKingdomId) war.attackerKills++;
            else war.defenderKills++;
          }
          if (pr.ownerUnitId !== undefined) {
            const ownerU = this.warUnits.find((uu) => uu.id === pr.ownerUnitId);
            if (ownerU) ownerU.kills++;
          }
          this.killCitizen(p, pr.kind === 'bomb' ? 'Bombardment' : pr.kind === 'beam' ? 'Orbital Beam' : 'Artillery', 'war');
        }
      }
    }

    // Break enemy armies morale rapidly under bombardment!
    for (const ar of this.armies) {
      if (ar.kingdomId === pr.ownerKingdomId) continue;
      if (!this.isAtWar(ar.kingdomId, pr.ownerKingdomId)) continue;
      if (Math.hypot(ar.x - pr.x, ar.y - pr.y) <= r + 1.8) {
        ar.morale = Math.max(0, ar.morale - 14);
      }
    }

    // Smash enemy war machines
    for (let j = this.warUnits.length - 1; j >= 0; j--) {
      const u = this.warUnits[j];
      if (u.kingdomId === pr.ownerKingdomId) continue;
      if (!this.isAtWar(u.kingdomId, pr.ownerKingdomId)) continue;
      if (Math.hypot(u.x - pr.x, u.y - pr.y) <= r + 0.8) {
        u.hp -= Math.max(8, pr.damage - u.armor * 0.5);
        if (u.hp <= 0) {
          if (pr.ownerUnitId !== undefined) {
            const ownerU = this.warUnits.find((uu) => uu.id === pr.ownerUnitId);
            if (ownerU) ownerU.kills++;
          }
          this.warUnits.splice(j, 1);
        }
      }
    }

    // Destroy enemy buildings, obliterate forests, scar ground for decades, & flatten lower-era cities!
    const tx = Math.floor(pr.x);
    const ty = Math.floor(pr.y);
    const br = Math.max(1, Math.ceil(r * 0.78));
    let hitEnemyCity: City | null = null;
    for (let dy = -br; dy <= br; dy++) {
      for (let dx = -br; dx <= br; dx++) {
        if (Math.hypot(dx, dy) > br + 0.35) continue;
        const t = this.getTile(tx + dx, ty + dy);
        if (!t) continue;
        const ek = t.ownerKingdomId >= 0 ? this.kingdoms.find((kk) => kk.id === t.ownerKingdomId) : undefined;
        const eraGap = pr.attackerEra !== undefined && ek ? Math.max(0, pr.attackerEra - ek.era) : 0;
        const totalWipe = eraGap >= 2 || pr.kind === 'beam' || pr.kind === 'bomb';

        // Battle scars linger for 25–48 years & forests get obliterated!
        if (t.biome >= Biome.SAND && t.biome !== Biome.MOUNTAIN) {
          t.scarYears = Math.max(t.scarYears ?? 0, 26 + Math.floor(this.rand() * 22));
          t.ruin = true;
          if (Math.hypot(dx, dy) <= br * 0.78) {
            t.crater = true;
            if (totalWipe || this.rand() < 0.7) t.biome = Biome.WASTELAND;
          }
          if (t.tree !== 'none') {
            t.tree = totalWipe && this.rand() < 0.65 ? 'none' : 'scorched';
          }
          if (this.rand() < 0.55) {
            t.fire = Math.max(t.fire, 0.85);
            this.activeFires.add((ty + dy) * WORLD_W + (tx + dx));
          }
        }

        if (pr.destroysBuildings && t.ownerKingdomId >= 0 && t.ownerKingdomId !== pr.ownerKingdomId && this.isAtWar(t.ownerKingdomId, pr.ownerKingdomId)) {
          if (t.building !== 'none') {
            const canFlattenCore = eraGap >= 2 || pr.kind === 'beam' || pr.kind === 'bomb';
            if (canFlattenCore || (t.building !== 'keep' && t.building !== 'hall' && t.building !== 'skydeck')) {
              if (eraGap >= 2 || this.rand() < 0.78) {
                const wasSam = t.building === 'sam';
                t.building = 'none';
                t.road = false;
                t.crater = true;
                t.fire = 0.85;
                this.activeFires.add((ty + dy) * WORLD_W + (tx + dx));
                if (wasSam) {
                  for (let bi = this.aaBatteries.length - 1; bi >= 0; bi--) {
                    const b = this.aaBatteries[bi];
                    if (b.tx === tx + dx && b.ty === ty + dy) {
                      const ownerCity = this.cities.find((c) => c.id === b.cityId);
                      if (ownerCity && (ownerCity.aaCount ?? 0) > 0) ownerCity.aaCount = (ownerCity.aaCount ?? 1) - 1;
                      this.aaBatteries.splice(bi, 1);
                    }
                  }
                }
                this.minimapDirty = true;
              }
            }
          }
        }
      }
    }

    // Apply massive direct population loss to enemy cities caught in bombardment / missile strikes!
    const impactedKingdoms = new Set<number>();
    for (const c of this.cities) {
      if (c.kingdomId === pr.ownerKingdomId || !this.isAtWar(c.kingdomId, pr.ownerKingdomId)) continue;
      if (Math.hypot(c.x - pr.x, c.y - pr.y) <= c.radius + r + 1.5) {
        hitEnemyCity = c;
        impactedKingdoms.add(c.kingdomId);
        const ek = this.kingdoms.find((kk) => kk.id === c.kingdomId);
        const eraGap = pr.attackerEra !== undefined && ek ? Math.max(0, pr.attackerEra - ek.era) : 0;
        const popLoss = Math.round((pr.damage * 0.12 + 12) * Math.pow(1.65, eraGap));
        c.popTotal = Math.max(0, c.popTotal - popLoss);
        c.happiness = Math.max(0, c.happiness - 18);
        c.pollution = Math.min(100, c.pollution + 16);
        this.deathsByWar += popLoss;
        if (eraGap >= 2 && c.popTotal < 18) {
          c.popTotal = 0; // Total annihilation of obsolete city!
        }
      }
    }

    for (const m of this.megastructures) {
      if (m.kingdomId !== pr.ownerKingdomId && this.isAtWar(m.kingdomId, pr.ownerKingdomId)) {
        if (Math.hypot(m.x - pr.x, m.y - pr.y) <= m.radius + r + 1.5) {
          const ek = this.kingdoms.find((kk) => kk.id === m.kingdomId);
          const eraGap = pr.attackerEra !== undefined && ek ? Math.max(0, pr.attackerEra - ek.era) : 0;
          m.wallHp = Math.max(0, m.wallHp - pr.damage * 1.65 * Math.pow(1.6, eraGap));
        }
      }
    }

    // Check >70% destroyed Doomsday Nuke retaliation on struck Modern+ kingdoms!
    for (const kid of impactedKingdoms) {
      const ek = this.kingdoms.find((kk) => kk.id === kid && kk.alive);
      if (ek) this.checkDoomsdayNuke(ek);
    }

    if (hitEnemyCity && hitEnemyCity.popTotal <= 0) {
      this.checkCollapse();
    }
  }

  public spawnWarUnitAt(wx: number, wy: number) {
    const tile = this.getTile(Math.floor(wx), Math.floor(wy));
    const k =
      tile && tile.ownerKingdomId >= 0
        ? this.kingdoms.find((kk) => kk.id === tile.ownerKingdomId && kk.alive)
        : this.kingdoms.filter((kk) => kk.alive).sort((a, b) => b.era - a.era)[0];
    if (!k) return;
    const pool: Record<EraId, WarUnitKind[]> = {
      0: ['mammoth'],
      1: ['chariot', 'colossus'],
      2: ['trebuchet', 'siege_tower'],
      3: ['cannon', 'zeppelin'],
      4: ['tank', 'jet', 'bomber'],
      5: ['hovertank', 'interceptor', 'megaship'],
    };
    const kind = pick(pool[k.era], this.rand);
    this.spawnWarUnit(k, kind, wx, wy);
    sound.warHorn();
  }

  public spawnWarUnit(k: Kingdom, kind: WarUnitKind, x: number, y: number): WarUnit {
    const specs: Record<WarUnitKind, { name: string; isSuper: boolean; isAir: boolean; hp: number; dmg: number; armor: number; speed: number; range: number }> = {
      mammoth: { name: 'War Mammoth', isSuper: true, isAir: false, hp: 160, dmg: 24, armor: 4, speed: 1.5, range: 1.8 },
      chariot: { name: 'Battle Chariot', isSuper: false, isAir: false, hp: 90, dmg: 18, armor: 5, speed: 3.1, range: 4.0 },
      colossus: { name: 'Bronze Colossus', isSuper: true, isAir: false, hp: 280, dmg: 42, armor: 10, speed: 1.4, range: 3.2 },
      trebuchet: { name: 'Trebuchet', isSuper: false, isAir: false, hp: 110, dmg: 55, armor: 4, speed: 1.0, range: 10.5 },
      siege_tower: { name: 'Siege Tower', isSuper: true, isAir: false, hp: 380, dmg: 38, armor: 14, speed: 1.1, range: 4.5 },
      cannon: { name: 'Ironclad Cannon', isSuper: false, isAir: false, hp: 180, dmg: 68, armor: 12, speed: 1.6, range: 9.5 },
      zeppelin: { name: 'Zeppelin Dreadnought', isSuper: true, isAir: true, hp: 460, dmg: 92, armor: 14, speed: 2.3, range: 8.5 },
      tank: { name: 'Main Battle Tank', isSuper: false, isAir: false, hp: 420, dmg: 115, armor: 30, speed: 2.8, range: 9.2 },
      jet: { name: 'Fighter Jet', isSuper: false, isAir: true, hp: 260, dmg: 95, armor: 18, speed: 7.2, range: 9.0 },
      bomber: { name: 'Strategic Bomber', isSuper: true, isAir: true, hp: 520, dmg: 165, armor: 22, speed: 4.6, range: 8.5 },
      hovertank: { name: 'Hover Tank', isSuper: false, isAir: false, hp: 620, dmg: 165, armor: 45, speed: 3.9, range: 10.5 },
      interceptor: { name: 'Cyber Interceptor', isSuper: false, isAir: true, hp: 360, dmg: 140, armor: 28, speed: 8.5, range: 10.0 },
      megaship: { name: 'Mega Mothership', isSuper: true, isAir: true, hp: 1200, dmg: 260, armor: 52, speed: 2.2, range: 13.5 },
    };
    const sp = specs[kind];
    const homeCity =
      this.cities.find((c) => c.kingdomId === k.id && c.hasDepot && c.depotPos) ??
      this.cities.find((c) => c.id === k.capitalCityId) ??
      this.cities.find((c) => c.kingdomId === k.id) ??
      null;
    const unit: WarUnit = {
      id: this.nextId++,
      kind,
      name: sp.name,
      isSuper: sp.isSuper,
      isAir: sp.isAir,
      kingdomId: k.id,
      race: k.race,
      era: k.era,
      x,
      y,
      heading: 0,
      targetX: x,
      targetY: y,
      hp: sp.hp,
      maxHp: sp.hp,
      damage: sp.dmg,
      armor: sp.armor,
      speed: sp.speed,
      range: sp.range,
      fireCooldown: 0.4,
      orbitAngle: this.rand() * Math.PI * 2,
      color: k.color,
      kills: 0,
      homeCityId: homeCity ? homeCity.id : null,
      depotPos: homeCity?.depotPos ? { ...homeCity.depotPos } : null,
      status: 'patrol',
      beamTarget: null,
    };
    this.warUnits.push(unit);
    if (sp.isSuper) {
      this.floatText(x, y - 1.5, sp.name, ERAS[k.era].accentColor);
      this.logEvent('war', `${k.name} Deploys ${sp.name}!`, `A massive ${k.race} ${sp.name} rolls out from its depot for ${k.name}.`, x, y, k.color);
    }
    return unit;
  }

  private updateWarUnits(dt: number) {
    // Auto-deploy HUGE era fleets of tanks, planes, bombers, zeppelins, & megaships during active wars!
    for (const w of this.wars) {
      for (const kid of [w.attackerId, w.defenderId]) {
        const k = this.kingdoms.find((kk) => kk.id === kid && kk.alive);
        if (!k) continue;
        const depotCity = this.cities.find((c) => c.kingdomId === k.id && c.hasDepot && c.depotPos);
        const cap = depotCity ?? this.cities.find((c) => c.id === k.capitalCityId) ?? this.cities.find((c) => c.kingdomId === k.id);
        if (!cap) continue;
        const spawnX = depotCity?.depotPos ? depotCity.depotPos.tx : cap.x;
        const spawnY = depotCity?.depotPos ? depotCity.depotPos.ty : cap.y;
        const depotBonus = this.cities.filter((c) => c.kingdomId === k.id && c.hasDepot).length;
        const myUnits = this.warUnits.filter((u) => u.kingdomId === k.id);
        const mySupers = myUnits.filter((u) => u.isSuper);
        // Modern+ Race Doctrine: Orcs & Humans field MORE attackers; Dwarves & Elves focus on AA/defense!
        const isOffensiveRace = k.era >= 4 && (k.race === 'orc' || k.race === 'human');
        const isDefensiveRace = k.era >= 4 && (k.race === 'dwarf' || k.race === 'elf');
        const unitMult = isOffensiveRace ? 1.32 : isDefensiveRace ? 0.72 : 1.0;
        const baseRegular =
          k.era === 5 ? 20 + Math.min(6, depotBonus * 2)
          : k.era === 4 ? 14 + Math.min(6, depotBonus * 2)
          : k.era === 3 ? 6 + Math.min(3, depotBonus)
          : k.era >= 2 ? 3
          : 2;
        const maxRegular = Math.max(2, Math.round(baseRegular * unitMult));
        const spawnChance = (k.era >= 4 ? 0.16 : k.era === 3 ? 0.06 : 0.025) * (isOffensiveRace ? 1.25 : isDefensiveRace ? 0.75 : 1.0);
        if (this.warUnits.length < 135 && myUnits.length < maxRegular && this.rand() < spawnChance) {
          const kind: WarUnitKind =
            k.era === 5 ? (this.rand() < 0.48 ? 'hovertank' : 'interceptor')
            : k.era === 4 ? (this.rand() < 0.48 ? 'tank' : 'jet')
            : k.era === 3 ? 'cannon'
            : k.era === 2 ? 'trebuchet'
            : k.era === 1 ? 'chariot'
            : 'mammoth';
          this.spawnWarUnit(k, kind, spawnX + (this.rand() - 0.5) * 4.5, spawnY + (this.rand() - 0.5) * 4.5);
        }
        const baseSupers =
          k.era === 5 ? 5
          : k.era === 4 ? 4
          : k.era === 3 ? 2
          : Math.max(1, Math.min(2, depotBonus));
        const maxSupers = Math.max(1, Math.round(baseSupers * unitMult));
        const superChance = (k.era >= 4 ? 0.07 : 0.015) * (isOffensiveRace ? 1.25 : isDefensiveRace ? 0.72 : 1.0);
        if (this.warUnits.length < 135 && mySupers.length < maxSupers && this.rand() < superChance) {
          const superKind: WarUnitKind =
            k.era === 5 ? (this.rand() < 0.45 ? 'megaship' : 'bomber')
            : k.era === 4 ? 'bomber'
            : k.era === 3 ? 'zeppelin'
            : k.era === 2 ? 'siege_tower'
            : k.era === 1 ? 'colossus'
            : 'mammoth';
          this.spawnWarUnit(k, superKind, spawnX + (this.rand() - 0.5) * 3, spawnY + (this.rand() - 0.5) * 3);
        }
      }
    }

    for (let i = this.warUnits.length - 1; i >= 0; i--) {
      const u = this.warUnits[i];
      u.beamTarget = null;
      const k = this.kingdoms.find((kk) => kk.id === u.kingdomId && kk.alive);
      if (!k) {
        this.warUnits.splice(i, 1);
        continue;
      }
      if (u.fireCooldown > 0) u.fireCooldown -= dt;

      // Refresh home depot reference if destroyed/missing
      const homeCity = u.homeCityId !== null ? this.cities.find((c) => c.id === u.homeCityId && c.kingdomId === k.id) : null;
      if (!homeCity) {
        const nextHome = this.cities.find((c) => c.kingdomId === k.id && c.hasDepot && c.depotPos) ?? this.cities.find((c) => c.kingdomId === k.id) ?? null;
        u.homeCityId = nextHome ? nextHome.id : null;
        u.depotPos = nextHome?.depotPos ? { ...nextHome.depotPos } : null;
      } else if (homeCity.depotPos) {
        u.depotPos = { ...homeCity.depotPos };
      }

      const war = this.wars.find((w) => w.attackerId === k.id || w.defenderId === k.id);
      const depotX = u.depotPos ? u.depotPos.tx : homeCity?.x ?? u.x;
      const depotY = u.depotPos ? u.depotPos.ty : homeCity?.y ?? u.y;
      const needsRepair = u.hp < u.maxHp * 0.42 && Boolean(u.depotPos);

      if (!war || needsRepair) {
        // Return to home hangar/depot & repair!
        const distHome = Math.hypot(depotX - u.x, depotY - u.y);
        if (u.hp < u.maxHp && distHome <= (u.isAir ? 6.5 : 3.2)) {
          u.status = 'repairing';
          u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.09 * dt);
          if (this.rand() < 0.14) {
            this.addParticle({ x: u.x + (this.rand() - 0.5) * 1.2, y: u.y + (this.rand() - 0.5) * 1.2, vx: 0, vy: -0.9, life: 0.45, maxLife: 0.45, color: '#64f0a8', size: 2.5, kind: 'heal' });
          }
        } else if (distHome > 3.2) {
          u.status = 'returning';
        } else {
          u.status = 'patrol';
        }
        if (u.isAir) {
          u.orbitAngle += dt * (u.kind === 'jet' || u.kind === 'interceptor' ? 0.9 : 0.32);
          u.targetX = depotX + Math.cos(u.orbitAngle) * 5.2;
          u.targetY = depotY + Math.sin(u.orbitAngle) * 5.2;
        } else {
          u.targetX = depotX + 0.5;
          u.targetY = depotY + 0.8;
        }
      } else {
        const enemyId = war.attackerId === k.id ? war.defenderId : war.attackerId;
        const enemyCity = this.findNearestCity(u.x, u.y, (c) => c.kingdomId === enemyId);
        const enemyArmy = this.armies
          .filter((a) => a.kingdomId === enemyId)
          .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
        const target =
          (u.kind === 'bomber' || u.kind === 'zeppelin' || u.kind === 'megaship') && enemyCity
            ? { x: enemyCity.x, y: enemyCity.y }
            : enemyArmy
              ? { x: enemyArmy.x, y: enemyArmy.y }
              : enemyCity
                ? { x: enemyCity.x, y: enemyCity.y }
                : null;

        if (target) {
          if (u.kind === 'jet' || u.kind === 'interceptor') {
            u.orbitAngle += dt * 1.45;
            u.targetX = target.x + Math.cos(u.orbitAngle) * 5.2;
            u.targetY = target.y + Math.sin(u.orbitAngle) * 5.2;
          } else {
            u.targetX = target.x;
            u.targetY = target.y;
          }

          const dist = Math.hypot(target.x - u.x, target.y - u.y);
          u.status = dist > u.range ? 'deploy' : u.kind === 'bomber' || u.kind === 'zeppelin' || u.kind === 'megaship' ? 'bomb' : 'attack';
          if (dist <= u.range && u.fireCooldown <= 0) {
            if (u.kind === 'megaship') {
              // sweeping orbital energy beam!
              u.beamTarget = { x: target.x + (this.rand() - 0.5) * 2, y: target.y + (this.rand() - 0.5) * 2 };
              this.detonateSplash({
                x: u.beamTarget.x,
                y: u.beamTarget.y,
                vx: 0,
                vy: 0,
                life: 0,
                maxLife: 0.2,
                color: '#2ee6ff',
                kind: 'beam',
                ownerKingdomId: k.id,
                ownerUnitId: u.id,
                damage: u.damage,
                splash: 3.4,
                destroysBuildings: true,
                attackerEra: u.era,
              });
              u.fireCooldown = 1.05;
            } else if (u.kind === 'bomber' || u.kind === 'zeppelin') {
              // MASS CARPET BOMBING RUN: cluster of bombs sweeping across the target!
              const bombCount = u.kind === 'bomber' ? 4 : 3;
              for (let b = 0; b < bombCount; b++) {
                this.detonateSplash({
                  x: target.x + (this.rand() - 0.5) * 6.5,
                  y: target.y + (this.rand() - 0.5) * 6.5,
                  vx: 0,
                  vy: 0,
                  life: 0,
                  maxLife: 0.25,
                  color: '#ff7b29',
                  kind: 'bomb',
                  ownerKingdomId: k.id,
                  ownerUnitId: u.id,
                  damage: u.damage * 1.15,
                  splash: u.kind === 'bomber' ? 3.9 : 3.2,
                  destroysBuildings: true,
                  attackerEra: u.era,
                });
              }
              u.fireCooldown = u.kind === 'bomber' ? 0.72 : 1.05;
            } else {
              const dx = target.x - u.x;
              const dy = target.y - u.y;
              const len = Math.max(0.1, Math.hypot(dx, dy));
              const spd = u.kind === 'hovertank' || u.kind === 'interceptor' ? 17 : u.kind === 'tank' || u.kind === 'jet' ? 15 : 9;
              const isSplash = u.kind === 'tank' || u.kind === 'cannon' || u.kind === 'trebuchet' || u.kind === 'hovertank';
              this.projectiles.push({
                x: u.x,
                y: u.y,
                vx: (dx / len) * spd,
                vy: (dy / len) * spd,
                life: Math.min(1.1, len / spd),
                maxLife: 1.1,
                color: u.race === 'elf' ? '#64ffd1' : u.kind === 'hovertank' || u.kind === 'interceptor' ? '#ff4ecd' : '#ffe066',
                kind: u.kind === 'trebuchet' ? 'boulder' : u.kind === 'hovertank' || u.kind === 'interceptor' ? 'plasma' : isSplash ? 'shell' : 'bullet',
                ownerKingdomId: k.id,
                ownerUnitId: u.id,
                damage: u.damage,
                splash: isSplash ? 2.1 : 0,
                destroysBuildings: isSplash && (u.era >= 3 || u.kind === 'trebuchet'),
                attackerEra: u.era,
              });
              u.fireCooldown = u.kind === 'jet' || u.kind === 'interceptor' ? 0.35 : u.kind === 'tank' || u.kind === 'hovertank' ? 0.9 : 1.45;
            }
          }
        }
      }

      // Move smoothly
      const dx = u.targetX - u.x;
      const dy = u.targetY - u.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.4) {
        u.heading = Math.atan2(dy, dx);
        const stopAt = u.isAir ? 0.4 : u.status === 'returning' || u.status === 'repairing' || u.status === 'patrol' ? 0.8 : u.range * 0.6;
        if (dist > stopAt) {
          const nx = u.x + (dx / dist) * u.speed * dt;
          const ny = u.y + (dy / dist) * u.speed * dt;
          if (u.isAir || this.isWalkable(Math.floor(nx), Math.floor(ny))) {
            u.x = Math.max(2, Math.min(WORLD_W - 2, nx));
            u.y = Math.max(2, Math.min(WORLD_H - 2, ny));
          }
        }
      }
    }
  }

  // ==================== EXPANDED SANDBOX TOOLS ====================
  public eraseAt(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.hypot(dx, dy) > radius + 0.35) continue;
        const tx = cx + dx;
        const ty = cy + dy;
        const t = this.getTile(tx, ty);
        if (!t) continue;
        t.building = 'none';
        t.road = false;
        t.tree = 'none';
        t.fire = 0;
        t.plagueSpore = 0;
        t.crater = false;
        this.activeFires.delete(ty * WORLD_W + tx);
        this.activeSpores.delete(ty * WORLD_W + tx);
      }
    }
    for (let i = this.citizens.length - 1; i >= 0; i--) {
      const p = this.citizens[i];
      if (Math.hypot(p.x - wx, p.y - wy) <= radius + 0.5) {
        this.killCitizen(p, 'Erased', 'disaster');
      }
    }
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (Math.hypot(a.x - wx, a.y - wy) <= radius + 0.5) {
        this.animals.splice(i, 1);
      }
    }
    for (let i = this.warUnits.length - 1; i >= 0; i--) {
      const u = this.warUnits[i];
      if (Math.hypot(u.x - wx, u.y - wy) <= radius + 0.8) {
        this.warUnits.splice(i, 1);
      }
    }
    this.checkCollapse();
    this.minimapDirty = true;
  }

  public spawnGeneralAt(wx: number, wy: number) {
    const city = this.findNearestCity(wx, wy, () => true);
    if (!city) return;
    const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
    if (!k) return;
    const g = this.spawnCitizen(city.race, k.id, city.id, wx, wy, { special: 'general', age: 28 });
    if (!g) return;
    g.profession = 'general';
    k.generalName = g.name;
    k.generalTrait = pick(GENERAL_TRAITS, this.rand);
    this.floatText(wx, wy - 1.2, `General ${g.name}`, '#f7d154');
    this.logEvent('hero', `New General: ${g.name}`, `${k.name} commissions General ${g.name} (${k.generalTrait}).`, wx, wy, k.color);
    sound.spawn();
  }

  public spawnMegaSuperAt(wx: number, wy: number) {
    const tile = this.getTile(Math.floor(wx), Math.floor(wy));
    const k =
      tile && tile.ownerKingdomId >= 0
        ? this.kingdoms.find((kk) => kk.id === tile.ownerKingdomId && kk.alive)
        : this.kingdoms.filter((kk) => kk.alive).sort((a, b) => b.era - a.era)[0];
    if (!k) return;
    const superKind: WarUnitKind =
      k.era === 5 ? 'megaship'
      : k.era === 4 ? 'bomber'
      : k.era === 3 ? 'zeppelin'
      : k.era === 2 ? 'siege_tower'
      : k.era === 1 ? 'colossus'
      : 'mammoth';
    this.spawnWarUnit(k, superKind, wx, wy);
    sound.warHorn();
  }

  public spawnProphetAt(wx: number, wy: number) {
    const city = this.findNearestCity(wx, wy, () => true);
    if (!city) return;
    const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
    if (!k) return;
    this.foundReligion(city, k);
    const rel = this.getReligion(k.religionId);
    if (rel) {
      this.floatText(wx, wy - 1.4, rel.name, rel.color);
      this.publishNews(
        createArticle(
          this.nextId++,
          this.year,
          'religion',
          `Prophet Sparks ${rel.name} in ${city.name}!`,
          `Crowds gather in awe as a new faith takes hold inside ${k.name}, preaching ${rel.doctrineLabel} doctrines.`,
          k.race,
          k.era,
          city.x,
          city.y,
          rel.color,
          k.name,
          this.rand,
          true
        )
      );
    }
    sound.peaceChime();
  }

  public spawnMerchantAt(wx: number, wy: number) {
    const city = this.findNearestCity(wx, wy, () => true);
    if (!city) return;
    const k = this.kingdoms.find((kk) => kk.id === city.kingdomId && kk.alive);
    if (!k) return;
    this.spawnCaravanFrom(city, k);
    this.floatText(city.x, city.y - 1.2, 'Caravan Sent!', '#f5c742');
    sound.click();
  }

  public paintBerries(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.hypot(dx, dy) > radius + 0.3) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (t && t.biome >= Biome.SAND && t.biome !== Biome.MOUNTAIN && t.building === 'none' && this.rand() < 0.65) {
          t.resource = 'berries';
        }
      }
    }
  }

  public paintRoad(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    const r = Math.max(0, Math.min(2, radius - 1));
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        if (t.biome === Biome.SHALLOW_WATER) {
          t.building = 'bridge';
          t.road = true;
        } else if (t.biome >= Biome.SAND && t.biome !== Biome.MOUNTAIN) {
          t.road = true;
          t.tree = 'none';
        }
      }
    }
    this.minimapDirty = true;
  }

  public paintBridge(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    const r = Math.max(0, Math.min(2, radius - 1));
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        t.building = 'bridge';
        t.road = true;
      }
    }
    this.minimapDirty = true;
  }

  public clearTreesAt(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.hypot(dx, dy) > radius + 0.35) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (t) t.tree = 'none';
      }
    }
    this.minimapDirty = true;
  }

  public flattenTerrainAt(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.hypot(dx, dy) > radius + 0.35) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        t.biome = Biome.PLAINS;
        t.crater = false;
        t.pollution = 0;
        t.fire = 0;
        this.activeFires.delete((cy + dy) * WORLD_W + (cx + dx));
      }
    }
    this.minimapDirty = true;
  }

  public triggerVolcano(wx: number, wy: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    this.screenShake = Math.max(this.screenShake, 18);
    this.flashAlpha = 0.45;
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const d = Math.hypot(dx, dy);
        const t = this.getTile(cx + dx, cy + dy);
        if (!t || d > 5.2) continue;
        if (d < 2.2) {
          t.biome = Biome.WASTELAND;
          t.building = 'none';
          t.crater = true;
          t.fire = 1.0;
          this.activeFires.add((cy + dy) * WORLD_W + (cx + dx));
        } else if (d < 4.5) {
          t.biome = Biome.WASTELAND;
          t.tree = 'scorched';
          t.fire = 0.85;
          this.activeFires.add((cy + dy) * WORLD_W + (cx + dx));
        }
      }
    }
    for (let i = this.citizens.length - 1; i >= 0; i--) {
      const p = this.citizens[i];
      if (Math.hypot(p.x - wx, p.y - wy) < 5.5) this.killCitizen(p, 'Volcano Eruption', 'disaster');
    }
    this.addParticle({ x: wx, y: wy, vx: 0, vy: 0, life: 1.0, maxLife: 1.0, color: '#ff5e1a', size: 62, kind: 'ring' });
    this.logEvent('disaster', 'Volcanic Eruption!', 'Molten lava & ash obliterate the land around the fissure.', wx, wy, '#ff6a2b');
    this.checkCollapse();
    sound.thunder();
    this.minimapDirty = true;
  }

  public triggerTsunami(wx: number, wy: number, radius = 6) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    this.screenShake = Math.max(this.screenShake, 12);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = Math.hypot(dx, dy);
        const t = this.getTile(cx + dx, cy + dy);
        if (!t || d > radius) continue;
        if (t.biome !== Biome.MOUNTAIN) {
          if (d < radius * 0.65) t.biome = Biome.SHALLOW_WATER;
          else t.biome = Biome.SAND;
          t.fire = 0;
          t.tree = 'none';
          if (t.building !== 'keep' && t.building !== 'hall') t.building = 'none';
          this.activeFires.delete((cy + dy) * WORLD_W + (cx + dx));
        }
      }
    }
    for (let i = this.citizens.length - 1; i >= 0; i--) {
      const p = this.citizens[i];
      if (Math.hypot(p.x - wx, p.y - wy) < radius * 0.8) {
        p.hp -= 55;
        if (p.hp <= 0) this.killCitizen(p, 'Tsunami', 'disaster');
      }
    }
    this.addParticle({ x: wx, y: wy, vx: 0, vy: 0, life: 0.9, maxLife: 0.9, color: '#38bdf8', size: radius * 18, kind: 'ring' });
    this.logEvent('disaster', 'Massive Tsunami!', 'A towering wave surges inland, flooding coastlines and towns.', wx, wy, '#38bdf8');
    this.checkCollapse();
    sound.thunder();
    this.minimapDirty = true;
  }

  public triggerSmog(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.hypot(dx, dy) > radius + 0.4) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (t) t.pollution = Math.min(1, t.pollution + 0.65);
      }
    }
    for (const p of this.citizens) {
      if (Math.hypot(p.x - wx, p.y - wy) <= radius + 1 && !p.sick && this.rand() < 0.25) {
        this.infectCitizen(p, 'Smog Fever');
      }
    }
  }

  public triggerFertileBloom(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.hypot(dx, dy) > radius + 0.4) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        if (t.biome === Biome.WASTELAND || t.biome === Biome.DESERT || t.biome === Biome.SWAMP) {
          t.biome = Biome.PLAINS;
        }
        t.crater = false;
        t.pollution = 0;
        if (t.building === 'none' && t.biome >= Biome.PLAINS && t.biome !== Biome.MOUNTAIN) {
          if (this.rand() < 0.42) {
            t.tree = this.rand() < 0.65 ? 'oak' : 'birch';
            t.treeStage = 1;
          } else if (this.rand() < 0.22) {
            t.resource = 'berries';
          }
        }
      }
    }
    this.addParticle({ x: wx, y: wy, vx: 0, vy: 0, life: 0.7, maxLife: 0.7, color: '#62e685', size: radius * 16, kind: 'ring' });
    this.minimapDirty = true;
  }

  public triggerCleanse(wx: number, wy: number, radius: number) {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.hypot(dx, dy) > radius + 0.5) continue;
        const t = this.getTile(cx + dx, cy + dy);
        if (!t) continue;
        t.fire = 0;
        t.plagueSpore = 0;
        t.pollution = 0;
        t.crater = false;
        this.activeFires.delete((cy + dy) * WORLD_W + (cx + dx));
        this.activeSpores.delete((cy + dy) * WORLD_W + (cx + dx));
      }
    }
    this.triggerCure(wx, wy, radius);
    this.addParticle({ x: wx, y: wy, vx: 0, vy: 0, life: 0.65, maxLife: 0.65, color: '#7cf7ff', size: radius * 14, kind: 'ring' });
    this.minimapDirty = true;
  }

  public dropFoodSupply(wx: number, wy: number) {
    const city = this.findNearestCity(wx, wy, () => true);
    if (!city) return;
    city.food = Math.min(1800, city.food + 320);
    city.wood = Math.min(1200, city.wood + 180);
    city.ore = Math.min(1200, city.ore + 140);
    city.happiness = Math.min(100, city.happiness + 18);
    this.floatText(city.x, city.y - 1.3, '+Supply Drop!', '#84e058');
    this.addParticle({ x: city.x, y: city.y, vx: 0, vy: 0, life: 0.7, maxLife: 0.7, color: '#84e058', size: 28, kind: 'ring' });
    sound.peaceChime();
  }

  public makeWorldPeace() {
    const alive = this.kingdoms.filter((k) => k.alive);
    for (const k of alive) this.makePeace(k.id);
    this.logEvent('peace', 'Global Peace Declared!', 'A divine mandate silences every battlefield across the world.', WORLD_W / 2, WORLD_H / 2, '#5ce0a8');
    sound.peaceChime();
  }

  public sparkWorldWar() {
    const alive = this.kingdoms.filter((k) => k.alive);
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        this.declareWar(alive[i].id, alive[j].id, 'World War Mandate');
      }
    }
    this.logEvent('war', 'WORLD WAR IGNITED!', 'All nations plunge into total global conflict.', WORLD_W / 2, WORLD_H / 2, '#ff5d5d');
    sound.warHorn();
  }

  public annexKingdom(winnerId: number, victimId: number) {
    const w = this.kingdoms.find((k) => k.id === winnerId && k.alive);
    const v = this.kingdoms.find((k) => k.id === victimId && k.alive);
    if (!w || !v || winnerId === victimId) return;
    const victimCities = this.cities.filter((c) => c.kingdomId === victimId);
    for (const c of victimCities) {
      this.captureCity(c, w);
    }
    this.eliminateKingdom(v, `Annexed by ${w.name}`);
    this.minimapDirty = true;
    sound.eraUp();
  }

  public triggerPropaganda(kingdomId: number) {
    const k = this.kingdoms.find((kk) => kk.id === kingdomId && kk.alive);
    if (!k) return;
    const rivals = this.kingdoms.filter((o) => o.alive && o.id !== k.id);
    if (rivals.length === 0) return;
    const rival = pick(rivals, this.rand);
    k.relations[rival.id] = Math.max(-100, (k.relations[rival.id] ?? 0) - 28);
    rival.relations[k.id] = k.relations[rival.id];
    const cap = this.cities.find((c) => c.kingdomId === k.id);
    if (cap) {
      this.publishNews(generateOpinionArticle(this.nextId++, this.year, k, rival, cap.x, cap.y, this.rand));
      this.floatText(cap.x, cap.y - 1.4, 'Propaganda!', '#f472b6');
    }
    sound.click();
  }

  public boostTechAt(kingdomId: number) {
    const k = this.kingdoms.find((kk) => kk.id === kingdomId && kk.alive);
    if (!k || k.era >= 5) return;
    const era = ERAS[k.era];
    const next = ERAS[(k.era + 1) as EraId];
    k.techProgress += (next.techRequired - era.techRequired) * 0.38;
    const cap = this.cities.find((c) => c.kingdomId === k.id);
    if (cap) {
      this.floatText(cap.x, cap.y - 1.3, '+38% Tech!', '#38bdf8');
      this.addParticle({ x: cap.x, y: cap.y, vx: 0, vy: 0, life: 0.75, maxLife: 0.75, color: '#38bdf8', size: 28, kind: 'ring' });
    }
    if (k.techProgress >= next.techRequired) {
      this.advanceKingdomEra(k);
    }
    sound.eraUp();
  }

  // ==================== COLLAPSE, DEPOTS & SUPERUNIT HELPERS ====================
  private tryBuildDepot(city: City, k: Kingdom) {
    const cx = Math.floor(city.x);
    const cy = Math.floor(city.y);
    const urbanRad = 3 + city.tier * 2 + Math.floor(k.era * 0.8);
    // Find a clean 2x2 pad anchored at bottom-right (ax, ay) extending to (ax-1..ax, ay-1..ay)
    for (let attempt = 0; attempt < 36; attempt++) {
      const ang = this.rand() * Math.PI * 2;
      const dist = 2.6 + this.rand() * (urbanRad + 1.5);
      const ax = cx + Math.round(Math.cos(ang) * dist);
      const ay = cy + Math.round(Math.sin(ang) * dist);
      const offsets: [number, number][] = [[-1, -1], [0, -1], [-1, 0], [0, 0]];
      let ok = true;
      for (const [dx, dy] of offsets) {
        const t = this.getTile(ax + dx, ay + dy);
        if (!t || t.biome < Biome.SAND || t.biome === Biome.MOUNTAIN) { ok = false; break; }
        if (t.ownerKingdomId !== k.id && t.ownerKingdomId !== -1) { ok = false; break; }
        if (t.building === 'keep' || t.building === 'hall' || t.building === 'wall' || t.building === 'gate' || t.building === 'watchtower' || t.building === 'depot' || t.building === 'plaza') { ok = false; break; }
      }
      if (!ok) continue;

      for (const [dx, dy] of offsets) {
        const t = this.getTile(ax + dx, ay + dy)!;
        t.tree = 'none';
        t.ownerKingdomId = k.id;
        t.cityId = city.id;
        t.buildingEra = k.era;
        t.buildingRace = city.race;
        t.buildingVariant = 0;
        t.road = true;
        t.building = dx === 0 && dy === 0 ? 'depot' : 'skydeck';
      }
      this.layRoad(ax, ay + 1, cx, cy, 24);
      city.hasDepot = true;
      city.depotPos = { tx: ax, ty: ay };
      city.wood = Math.max(0, city.wood - 18);
      city.buildingsCount += 2;
      this.minimapDirty = true;
      const depotName =
        k.era === 5 ? 'Orbital Bay'
        : k.era === 4 ? 'Airfield Hangar'
        : k.era === 3 ? 'Airship Hangar'
        : k.era === 2 ? 'Siege Yard'
        : k.era === 1 ? 'Chariot Foundry'
        : 'Mammoth Pen';
      this.floatText(ax, ay - 1.2, depotName, ERAS[k.era].accentColor);
      this.addParticle({ x: ax, y: ay, vx: 0, vy: 0, life: 0.75, maxLife: 0.75, color: ERAS[k.era].accentColor, size: 32, kind: 'ring' });
      return;
    }
  }

  public repairWarUnit(unitId: number) {
    const u = this.warUnits.find((o) => o.id === unitId);
    if (!u) return;
    u.hp = u.maxHp;
    this.addParticle({ x: u.x, y: u.y, vx: 0, vy: 0, life: 0.65, maxLife: 0.65, color: '#64f0a8', size: 22, kind: 'ring' });
    this.floatText(u.x, u.y - 1.2, 'Repaired!', '#64f0a8');
    sound.peaceChime();
  }

  public destroyWarUnit(unitId: number) {
    const idx = this.warUnits.findIndex((o) => o.id === unitId);
    if (idx === -1) return;
    const u = this.warUnits[idx];
    this.addParticle({ x: u.x, y: u.y, vx: 0, vy: 0, life: 0.75, maxLife: 0.75, color: '#ff7b29', size: 28, kind: 'ring' });
    this.warUnits.splice(idx, 1);
    sound.thunder();
  }

  private checkCollapse() {
    // 0) Trigger dead-man's-hand nuke checks BEFORE wiping fallen Modern+ civilizations!
    for (const k of this.kingdoms) {
      if (k.alive && k.era >= 4 && !k.nukeLaunched) {
        this.checkDoomsdayNuke(k);
      }
    }

    // 1) Remove destroyed or empty cities
    for (let i = this.cities.length - 1; i >= 0; i--) {
      const c = this.cities[i];
      const hasCitizens = this.citizens.some((p) => p.cityId === c.id);
      if (c.popTotal <= 0 || (!hasCitizens && c.popTotal < 1.5)) {
        const cx = Math.floor(c.x);
        const cy = Math.floor(c.y);
        for (let dy = -Math.max(c.radius, 8); dy <= Math.max(c.radius, 8); dy++) {
          for (let dx = -Math.max(c.radius, 8); dx <= Math.max(c.radius, 8); dx++) {
            const t = this.getTile(cx + dx, cy + dy);
            if (t && t.cityId === c.id) t.cityId = -1;
          }
        }
        for (let m = this.megastructures.length - 1; m >= 0; m--) {
          if (this.megastructures[m].cityId === c.id) this.megastructures.splice(m, 1);
        }
        this.aaBatteries = this.aaBatteries.filter((b) => b.cityId !== c.id);
        for (let cv = this.caravans.length - 1; cv >= 0; cv--) {
          if (this.caravans[cv].fromCityId === c.id || this.caravans[cv].toCityId === c.id) this.caravans.splice(cv, 1);
        }
        this.logEvent('disaster', `${c.name} Destroyed`, `The settlement of ${c.name} has fallen into ruin.`, c.x, c.y, '#94a3b8');
        this.cities.splice(i, 1);
        this.minimapDirty = true;
      }
    }

    // 2) Eliminate kingdoms with zero cities OR zero living members
    for (let i = this.kingdoms.length - 1; i >= 0; i--) {
      const k = this.kingdoms[i];
      const kc = this.cities.filter((c) => c.kingdomId === k.id);
      const kp = this.citizens.filter((p) => p.kingdomId === k.id);
      const popSum = kc.reduce((sum, c) => sum + c.popTotal, 0);
      if (!k.alive || kc.length === 0 || (kp.length === 0 && popSum < 1.5)) {
        this.eliminateKingdom(k, kc.length === 0 ? 'Destroyed' : 'Out of members');
      }
    }
  }

  private eliminateKingdom(k: Kingdom, reason: string) {
    const idx = this.kingdoms.findIndex((kk) => kk.id === k.id);
    if (idx === -1) return;
    k.alive = false;
    const cap = this.cities.find((c) => c.kingdomId === k.id);
    const ex = cap?.x ?? WORLD_W / 2;
    const ey = cap?.y ?? WORLD_H / 2;

    // Release all owned territory tiles cleanly so borders vanish immediately
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      if (t.ownerKingdomId === k.id) {
        t.ownerKingdomId = -1;
        t.cityId = -1;
      }
    }

    // Clear all entities belonging to this fallen civilization
    this.cities = this.cities.filter((c) => c.kingdomId !== k.id);
    this.citizens = this.citizens.filter((p) => p.kingdomId !== k.id);
    this.armies = this.armies.filter((a) => a.kingdomId !== k.id);
    this.warUnits = this.warUnits.filter((u) => u.kingdomId !== k.id);
    this.caravans = this.caravans.filter((cv) => cv.kingdomId !== k.id && cv.partnerKingdomId !== k.id);
    this.megastructures = this.megastructures.filter((m) => m.kingdomId !== k.id);
    this.aaBatteries = this.aaBatteries.filter((b) => b.kingdomId !== k.id);
    this.wars = this.wars.filter((w) => w.attackerId !== k.id && w.defenderId !== k.id);

    // Strip diplomatic references from surviving kingdoms
    for (const other of this.kingdoms) {
      other.allies = other.allies.filter((id) => id !== k.id);
      delete other.relations[k.id];
      delete other.grudges[k.id];
      delete other.truces[k.id];
    }

    this.kingdoms.splice(idx, 1);
    this.logEvent('politics', `Fall of ${k.name}`, `${k.name} has been wiped from the map (${reason}).`, ex, ey, '#94a3b8');
    this.publishNews(
      createArticle(
        this.nextId++,
        this.year,
        'politics',
        `END OF AN ERA: ${k.name} Has Fallen!`,
        `With its last stronghold lost (${reason.toLowerCase()}), ${k.name} is no more. Neighboring empires eye the newly unclaimed lands.`,
        k.race,
        k.era,
        ex,
        ey,
        '#94a3b8',
        k.name,
        this.rand,
        true
      )
    );
    this.minimapDirty = true;
  }

  // ==================== ANTI-AIR BATTERIES & NUCLEAR RETALIATION ====================
  private seedCityAaBatteries(city: City, k: Kingdom, count: number) {
    const cx = Math.floor(city.x);
    const cy = Math.floor(city.y);
    const maxCap = k.race === 'dwarf' || k.race === 'elf' ? 3 + city.tier * 2 : 1 + Math.floor(city.tier * 0.7);
    const urbanRad = 3 + city.tier * 2 + Math.floor(k.era * 0.8);
    let placed = 0;
    for (let attempt = 0; attempt < 40 && placed < count && (city.aaCount ?? 0) < maxCap; attempt++) {
      const ang = this.rand() * Math.PI * 2;
      const dist = Math.max(2.2, urbanRad * (0.48 + this.rand() * 0.55));
      const rx = cx + Math.round(Math.cos(ang) * dist);
      const ry = cy + Math.round(Math.sin(ang) * dist);
      const t = this.getTile(rx, ry);
      if (!t || t.biome < Biome.SAND || t.biome === Biome.MOUNTAIN || t.building !== 'none') continue;
      if (t.ownerKingdomId !== k.id && t.ownerKingdomId !== -1) continue;
      t.building = 'sam';
      t.buildingEra = k.era;
      t.buildingRace = city.race;
      t.buildingVariant = 0;
      t.tree = 'none';
      t.ownerKingdomId = k.id;
      t.cityId = city.id;
      city.aaCount = (city.aaCount ?? 0) + 1;
      city.fortification = Math.min(100, city.fortification + 6);
      this.aaBatteries.push({
        tx: rx,
        ty: ry,
        cityId: city.id,
        kingdomId: k.id,
        era: k.era,
        race: city.race,
        cd: this.rand() * 0.4,
        angle: 0,
      });
      placed++;
    }
    if (placed > 0) this.minimapDirty = true;
  }

  private pickNuclearTarget(k: Kingdom): { x: number; y: number; name: string } | null {
    // Prefer active war enemy first!
    const war = this.wars.find((w) => w.attackerId === k.id || w.defenderId === k.id);
    let targetK: Kingdom | undefined;
    if (war) {
      const enemyId = war.attackerId === k.id ? war.defenderId : war.attackerId;
      targetK = this.kingdoms.find((o) => o.id === enemyId && o.alive);
    }
    // Otherwise target most disliked living neighbor (lowest relation, tie-break nearest capital)
    if (!targetK) {
      const myCap = this.cities.find((c) => c.id === k.capitalCityId) ?? this.cities.find((c) => c.kingdomId === k.id);
      const candidates = this.kingdoms.filter((o) => o.id !== k.id && o.alive && this.cities.some((c) => c.kingdomId === o.id));
      candidates.sort((a, b) => {
        const ra = k.relations[a.id] ?? 0;
        const rb = k.relations[b.id] ?? 0;
        if (Math.abs(ra - rb) > 4) return ra - rb;
        if (!myCap) return 0;
        const ca = this.cities.find((c) => c.kingdomId === a.id);
        const cb = this.cities.find((c) => c.kingdomId === b.id);
        const da = ca ? Math.hypot(ca.x - myCap.x, ca.y - myCap.y) : 9999;
        const db = cb ? Math.hypot(cb.x - myCap.x, cb.y - myCap.y) : 9999;
        return da - db;
      });
      targetK = candidates[0];
    }
    if (!targetK) return null;
    const tCities = this.cities.filter((c) => c.kingdomId === targetK!.id);
    const tCity = tCities.sort((a, b) => b.popTotal - a.popTotal)[0];
    if (!tCity) return null;
    return { x: tCity.x, y: tCity.y, name: `${tCity.name} (${targetK.name})` };
  }

  private launchNuclearMissile(k: Kingdom, targetX: number, targetY: number, targetName: string, delay = 0, reason = 'retaliation') {
    const kCities = this.cities.filter((c) => c.kingdomId === k.id);
    const src = kCities[0];
    const sx = src ? (src.depotPos ? src.depotPos.tx : src.x) : WORLD_W / 2;
    const sy = src ? (src.depotPos ? src.depotPos.ty : src.y) : WORLD_H / 2;
    const dist = Math.hypot(targetX - sx, targetY - sy);
    this.missiles.push({
      id: this.nextId++,
      ownerKingdomId: k.id,
      ownerEra: k.era,
      race: k.race,
      startX: sx,
      startY: sy,
      targetX,
      targetY,
      progress: -delay,
      speed: Math.max(0.16, Math.min(0.42, 22 / Math.max(25, dist))),
      arcHeight: Math.min(230, 95 + dist * 1.65),
      damage: 450,
      splash: 7.8,
      kind: 'nuke',
      color: '#ff3b30',
      trail: [],
    });
    k.nukeLaunched = true;
    this.screenShake = Math.min(18, this.screenShake + 6);
    sound.warHorn();
    this.logEvent(
      'disaster',
      `☢ ${k.name} Launches Nuclear ICBM!`,
      `${k.name} fired a strategic nuclear warhead at ${targetName} (${reason}).`,
      sx,
      sy,
      '#ff3b30'
    );
    this.publishNews(
      createArticle(
        this.nextId++,
        this.year,
        'war',
        `☢ BREAKING: ${k.name} LAUNCHES NUCLEAR STRIKE!`,
        `Sirens wail worldwide as ${k.name} fires a thermonuclear warhead targeting ${targetName} amid ${reason}. Anti-air grids race to intercept.`,
        k.race,
        k.era,
        sx,
        sy,
        '#ff3b30',
        k.name,
        this.rand,
        true
      )
    );
  }

  private checkDoomsdayNuke(k: Kingdom) {
    if (!k.alive || k.era < 4 || k.nukeLaunched) return;
    const peakPop = k.peakPop ?? 0;
    const peakCities = Math.max(1, k.peakCities ?? 1);
    if (peakPop < 40) return; // avoid misfire on tiny nascent camps
    const kc = this.cities.filter((c) => c.kingdomId === k.id);
    const currPop = kc.reduce((s, c) => s + c.popTotal, 0);
    const popRatio = currPop / Math.max(1, peakPop);
    const cityRatio = kc.length / peakCities;
    const destroyedRatio = 1 - Math.min(popRatio, cityRatio);
    if (destroyedRatio >= 0.7) {
      k.nukeLaunched = true;
      if (this.rand() < 0.5) {
        const target = this.pickNuclearTarget(k);
        if (target) {
          this.launchNuclearMissile(k, target.x, target.y, target.name, 0.05, 'desperate >70% destruction');
          this.triggerNuclearChain(k.id);
        }
      }
    }
  }

  private nukeChainWave = new Set<number>();

  private triggerNuclearChain(originId: number) {
    if (this.nukeChainWave.has(originId)) return;
    this.nukeChainWave.add(originId);
    let stagger = 0.25;
    let chainCount = 0;
    for (const other of this.kingdoms) {
      if (!other.alive || other.id === originId || other.era < 4 || other.nukeLaunched) continue;
      if (this.nukeChainWave.has(other.id)) continue;
      this.nukeChainWave.add(other.id);
      if (this.rand() < 0.5) {
        const target = this.pickNuclearTarget(other);
        if (target) {
          this.launchNuclearMissile(other, target.x, target.y, target.name, stagger, 'global nuclear escalation');
          stagger += 0.24;
          chainCount++;
        }
      }
    }
    if (chainCount > 0) {
      this.logEvent(
        'war',
        `☢ GLOBAL NUCLEAR CHAIN (${chainCount} Nations)`,
        `Panic spreads through command bunkers as ${chainCount} additional nuclear powers fire retaliatory ICBMs!`,
        WORLD_W / 2,
        WORLD_H / 2,
        '#ff3b30'
      );
    }
    // Release wave tracking shortly after salvos spawn so later independent wars can still escalate if rebuilt
    if (this.nukeChainWave.size > 24) this.nukeChainWave.clear();
  }

  // ==================== BALLISTIC ARCING MISSILES (MODERN & CYBERPUNK!) ====================
  private missileAccum = 0;

  private launchMissileSalvo(k: Kingdom, targetX: number, targetY: number, count: number, kind: Missile['kind']) {
    const kCities = this.cities.filter((c) => c.kingdomId === k.id);
    if (kCities.length === 0) return;
    for (let i = 0; i < count; i++) {
      if (this.missiles.length >= 160) break;
      const src = pick(kCities, this.rand);
      const sx = src.depotPos ? src.depotPos.tx : src.x + (this.rand() - 0.5) * 3;
      const sy = src.depotPos ? src.depotPos.ty : src.y + (this.rand() - 0.5) * 3;
      const tx = Math.max(3, Math.min(WORLD_W - 3, targetX + (this.rand() - 0.5) * 11));
      const ty = Math.max(3, Math.min(WORLD_H - 3, targetY + (this.rand() - 0.5) * 11));
      const dist = Math.hypot(tx - sx, ty - sy);
      const color =
        kind === 'plasma'
          ? (k.race === 'elf' ? '#52f2bd' : k.race === 'orc' ? '#ff4d2e' : i % 2 === 0 ? '#2ee6ff' : '#ff4ecd')
          : k.race === 'elf'
            ? '#64ffd1'
            : '#ff9433';
      this.missiles.push({
        id: this.nextId++,
        ownerKingdomId: k.id,
        ownerEra: k.era,
        race: k.race,
        startX: sx,
        startY: sy,
        targetX: tx,
        targetY: ty,
        progress: -i * 0.08, // staggered rapid-fire ripple launch!
        speed: Math.max(0.24, Math.min(0.68, 26 / Math.max(22, dist))),
        arcHeight: Math.min(180, 48 + dist * 1.45 + this.rand() * 34),
        damage: k.era === 5 ? 240 : 155,
        splash: k.era === 5 ? 4.4 : 3.5,
        kind,
        color,
        trail: [],
      });
    }
    this.screenShake = Math.min(10, this.screenShake + (kind === 'plasma' ? 4 : 2.5));
  }

  private updateMissiles(dt: number) {
    // Automatic massive missile barrages during wars for Modern (Era 4) & Cyberpunk (Era 5)!
    // Race Doctrine: Orcs & Humans launch heavier salvos; Dwarves & Elves rely more on AA defense.
    this.missileAccum += dt;
    if (this.missileAccum >= 1.45) {
      this.missileAccum = 0;
      for (const w of this.wars) {
        for (const [kid, eid] of [[w.attackerId, w.defenderId], [w.defenderId, w.attackerId]]) {
          const k = this.kingdoms.find((kk) => kk.id === kid && kk.alive);
          if (!k || k.era < 4) continue;
          const enemyCities = this.cities.filter((c) => c.kingdomId === eid);
          const targetCity = enemyCities.length > 0 ? pick(enemyCities, this.rand) : null;
          if (!targetCity) continue;
          const baseSalvo = k.era === 5 ? 6 + Math.floor(this.rand() * 6) : 3 + Math.floor(this.rand() * 3);
          const mult = k.race === 'orc' ? 1.42 : k.race === 'human' ? 1.25 : k.race === 'elf' ? 0.65 : 0.6;
          const salvoSize = Math.max(1, Math.round(baseSalvo * mult));
          this.launchMissileSalvo(k, targetCity.x, targetCity.y, salvoSize, k.era === 5 ? 'plasma' : 'cruise');
        }
      }
    }

    // Advance missiles along high parabolic trajectories
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.progress += m.speed * dt;
      if (m.progress < 0) continue; // staggered launch delay

      const p = Math.min(1, m.progress);
      const x = m.startX + (m.targetX - m.startX) * p;
      const y = m.startY + (m.targetY - m.startY) * p;
      const altPx = Math.sin(p * Math.PI) * m.arcHeight;
      m.trail.push({ x, y, py: altPx });
      if (m.trail.length > 22) m.trail.shift();

      if (m.progress >= 1) {
        this.detonateMissile(m);
        this.missiles.splice(i, 1);
      }
    }

    // Anti-Air SAM / Flak Interception Pass (Modern & Cyberpunk only — realistic misses & saturation!)
    for (const aa of this.aaBatteries) {
      aa.angle += dt * (aa.race === 'dwarf' || aa.race === 'elf' ? 3.5 : 2.2);
      if (aa.cd > 0) {
        aa.cd -= dt;
        continue;
      }
      if (this.missiles.length === 0) continue;
      const isDef = aa.race === 'dwarf' || aa.race === 'elf';
      const range = (aa.era === 5 ? 19 : 14) + (isDef ? 3 : 0);

      // Find closest airborne enemy missile within engagement range
      let bestIdx = -1;
      let bestDist = range;
      let bestMx = 0;
      let bestMy = 0;
      let bestAlt = 0;
      for (let i = 0; i < this.missiles.length; i++) {
        const m = this.missiles[i];
        if (m.ownerKingdomId === aa.kingdomId || m.progress <= 0.05 || m.progress >= 0.96) continue;
        const p = m.progress;
        const mx = m.startX + (m.targetX - m.startX) * p;
        const my = m.startY + (m.targetY - m.startY) * p;
        const d = Math.hypot(mx - (aa.tx + 0.5), my - (aa.ty + 0.5));
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
          bestMx = mx;
          bestMy = my;
          bestAlt = Math.sin(p * Math.PI) * m.arcHeight;
        }
      }

      if (bestIdx === -1) continue;
      const target = this.missiles[bestIdx];
      aa.cd = isDef ? (aa.era === 5 ? 0.42 : 0.72) : (aa.era === 5 ? 0.78 : 1.25);

      let hitChance = aa.race === 'dwarf' ? 0.66 : aa.race === 'elf' ? 0.62 : aa.race === 'human' ? 0.42 : 0.36;
      if (aa.era === 5) hitChance += 0.06;
      if (target.ownerEra > aa.era) hitChance -= 0.08;
      if (target.kind === 'nuke') hitChance *= 0.48; // ICBMs are terrifyingly hard to shoot down!
      hitChance = Math.max(0.14, Math.min(0.76, hitChance));

      const intercepted = this.rand() < hitChance;
      const shotColor =
        aa.race === 'elf' ? '#52f2bd' : aa.race === 'dwarf' ? '#f5c742' : aa.race === 'orc' ? '#ff6b4a' : '#7cd8ff';

      // Slight visual miss offset if the shot fails so flak bursts feel authentic
      const missX = intercepted ? 0 : (this.rand() - 0.5) * 1.4;
      const missY = intercepted ? 0 : (this.rand() - 0.5) * 1.4;
      const airYTile = bestMy - bestAlt / 16 + missY;

      this.aaShots.push({
        x0: aa.tx + 0.5,
        y0: aa.ty + 0.35,
        x1: bestMx + missX,
        y1: airYTile,
        life: 0.28,
        maxLife: 0.28,
        color: shotColor,
        intercepted,
      });

      if (intercepted) {
        this.addParticle({
          x: bestMx,
          y: bestMy - bestAlt / 16,
          vx: 0,
          vy: 0,
          life: 0.38,
          maxLife: 0.38,
          color: '#fff4c2',
          size: target.kind === 'nuke' ? 24 : 13,
          kind: 'ring',
        });
        this.addParticle({
          x: bestMx,
          y: bestMy - bestAlt / 16,
          vx: (this.rand() - 0.5) * 2.2,
          vy: -0.6 - this.rand() * 1.2,
          life: 0.45,
          maxLife: 0.45,
          color: '#e2e8f0',
          size: 3.5,
          kind: 'smoke',
        });
        if (target.kind === 'nuke') {
          this.floatText(bestMx, bestMy - bestAlt / 16 - 1.2, 'NUKE INTERCEPTED!', '#52f2bd');
        }
        this.missiles.splice(bestIdx, 1);
      }
    }
  }

  private detonateMissile(m: Missile) {
    if (m.kind === 'nuke') {
      this.spawnExplosion(m.targetX, m.targetY, m.splash, true, true);
      return;
    }
    this.screenShake = Math.min(16, this.screenShake + (m.kind === 'plasma' ? 3.5 : 2.2));
    this.detonateSplash({
      x: m.targetX,
      y: m.targetY,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.3,
      color: m.color,
      kind: m.kind === 'plasma' ? 'beam' : 'bomb',
      ownerKingdomId: m.ownerKingdomId,
      damage: m.damage,
      splash: m.splash,
      destroysBuildings: true,
      attackerEra: m.ownerEra,
    });
    // Extra dramatic rising fireball / neon plasma ring
    this.addParticle({
      x: m.targetX,
      y: m.targetY,
      vx: 0,
      vy: 0,
      life: 0.72,
      maxLife: 0.72,
      color: m.color,
      size: m.splash * 16,
      kind: 'ring',
    });
    for (let s = 0; s < 4; s++) {
      this.addParticle({
        x: m.targetX + (this.rand() - 0.5) * 2.2,
        y: m.targetY + (this.rand() - 0.5) * 2.2,
        vx: (this.rand() - 0.5) * 3.5,
        vy: -1.8 - this.rand() * 2.4,
        life: 0.65,
        maxLife: 0.65,
        color: m.kind === 'plasma' ? m.color : '#ffaa33',
        size: 4.5,
        kind: 'fire',
      });
    }
  }
}
