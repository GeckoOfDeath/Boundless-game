import { genCitizenName, pick } from './names';
import { EraId, Kingdom, NewsArticle, NewsCategory, RACES, RaceId, Religion } from './types';

export function getPublicationName(era: EraId, kingdomName?: string): string {
  const short = kingdomName ? kingdomName.split(' ')[0] : 'Realm';
  if (era === 0) return `The ${short} Stone Tablet`;
  if (era === 1) return `The ${short} Papyrus`;
  if (era === 2) return `The ${short} Herald`;
  if (era === 3) return `The ${short} Iron Gazette`;
  if (era === 4) return `${short} Daily Wire`;
  return `NIGHTLINE 2077 · ${short.toUpperCase()}`;
}

export function getAuthorRole(race: RaceId, era: EraId, category: NewsCategory, rand: () => number): string {
  if (era === 5) {
    if (category === 'economy') return pick(['Market Netrunner', 'Corp Analyst', 'Data-Broker'], rand);
    if (category === 'opinion') return pick(['Holo-Columnist', 'Neon Critic', 'Street Blogger'], rand);
    return pick(['Cyber-Journalist', 'Feed Editor', 'Wire Anchor'], rand);
  }
  if (category === 'religion') return pick(['Temple Archivist', 'Clerical Scribe', 'Pilgrim Reporter'], rand);
  if (category === 'economy') return pick(['Guild Factor', 'Ledger Master', 'Caravan Clerk'], rand);
  if (category === 'war') return pick(['Field Correspondent', 'War Drummer', 'Scout Chronicler'], rand);
  if (category === 'opinion') {
    if (race === 'orc') return pick(['Camp Loudmouth', 'Tusk Critic', 'Bone-Pipe Editor'], rand);
    if (race === 'elf') return pick(['Grove Essayist', 'Leaf Critic', 'Senior Bard'], rand);
    if (race === 'dwarf') return pick(['Stone Commentator', 'Tavern Auditor', 'Brewery Scribe'], rand);
    return pick(['Tavern Columnist', 'Court Pamphleteer', 'Town Crier'], rand);
  }
  if (era <= 1) return pick(['Tribal Keeper', 'Camp Storyteller', 'Elder Scribe'], rand);
  return pick(['Royal Scribe', 'Town Chronicler', 'Press Editor'], rand);
}

export function createArticle(
  id: number,
  year: number,
  category: NewsCategory,
  headline: string,
  body: string,
  authorRace: RaceId,
  era: EraId,
  x: number,
  y: number,
  color: string,
  kingdomName?: string,
  rand: () => number = Math.random,
  isBreaking = false
): NewsArticle {
  return {
    id,
    year,
    category,
    headline,
    body,
    author: genCitizenName(authorRace, rand),
    authorRole: getAuthorRole(authorRace, era, category, rand),
    authorRace,
    publication: getPublicationName(era, kingdomName),
    x,
    y,
    color,
    isBreaking,
  };
}

// Playful, witty fantasy opinion pieces triggered when inter-kingdom tensions are low/brewing!
const RIVAL_BANTER: Record<string, { headline: string; body: string }[]> = {
  human_elf: [
    {
      headline: 'Opinion: Why Elves Take Six Hours Just to Order Bread',
      body: 'Our correspondent waited behind three Elves at the bakery while they debated the feelings of the wheat. By sunset, everybody was hungry and still arguing.',
    },
    {
      headline: 'Are Trees Secretly Plotting Against Our Timber Yards?',
      body: 'Local Elf envoys insist every fallen oak is a tragedy. Meanwhile, our roof leaks and we cannot live inside poetry.',
    },
  ],
  human_orc: [
    {
      headline: 'Orc Ambassadors Insist Loud Shouting Counts as Diplomacy',
      body: 'Following another spirited summit where two tables were snapped in half, Orc negotiators proudly declared talks "mostly polite."',
    },
    {
      headline: 'Local Farmers Tired of Orcs Calling Our Pigs "Free Samples"',
      body: 'Merchants say the neighboring horde keeps borrowing livestock without returning the fences. Elders demand firmer gates and louder dogs.',
    },
  ],
  human_dwarf: [
    {
      headline: 'Dwarves Accused of Hoarding Good Iron and Steep Stairs',
      body: 'Trade wagons returned exhausted from highland roads angled like ladders. "Flat paths build weak calves," sniffed one bearded toll keeper.',
    },
    {
      headline: 'Is Anyone Sure Why Dwarves Need Twelve Hammers Per Soup Pot?',
      body: 'Smiths from the mountain holds scoffed at our wooden spoons, calling them "structurally embarrassing."',
    },
  ],
  elf_human: [
    {
      headline: 'Editorial: Humans Will Build a Shed Over Anything With Grass',
      body: 'Given five minutes and a loose axe, our neighbors turned a peaceful meadow into three crooked huts and a tax booth.',
    },
    {
      headline: 'Why Are Human Towns So Loud Before Noon?',
      body: 'Between clanging pots, shouting merchants, and stray roosters, not a single harp recital survived the morning untouched.',
    },
  ],
  elf_orc: [
    {
      headline: 'A Polite Request: Please Stop Throwing Spears at Songbirds',
      body: 'Forest wardens report the Orc scouts cannot tell the difference between a dove and a flying target. The birds are unimpressed.',
    },
  ],
  elf_dwarf: [
    {
      headline: 'Opinion: Daylight Exists, Despite Dwarf Rumors to the Contrary',
      body: 'Dwarf visitors refused to sit outside in the sunlit courtyard, complaining the sky lacked "proper load-bearing beams."',
    },
  ],
  orc_human: [
    {
      headline: 'Humans Too Busy Arguing About Taxes to Notice Wolves',
      body: 'While soft city scribes argued over paper stamps for three weeks, our scouts ate two deer right outside their wall.',
    },
    {
      headline: 'Why Do Human Hats Cost More Than a Good Axe?',
      body: 'Border raiders returned confused after looting a ribbon cart. Nobody understands what passes for wealth across the river.',
    },
  ],
  orc_elf: [
    {
      headline: 'Leaf-Eaters Offended Because We Ate the Salad Bowl Too',
      body: 'At a tense feast, our champion mistook a decorative fern for soup garnish. Elf hosts fainted immediately.',
    },
  ],
  orc_dwarf: [
    {
      headline: 'Dwarves Hide Behind Thick Walls — Totally Unfair, Say Raiders',
      body: 'Our warriors politely asked the stone gate to open. It refused. Clearly bad sportsmanship.',
    },
  ],
  dwarf_human: [
    {
      headline: 'Audit Finds Human Bridges Wobble When Someone Sneezes',
      body: 'Our engineering guild inspected a lowland crossing and immediately advised everyone to swim instead.',
    },
    {
      headline: 'Humans Claim Thin Ale Counts as a Beverage',
      body: 'Local tavern keepers were horrified to discover lowland mugs are half foam and zero heritage.',
    },
  ],
  dwarf_elf: [
    {
      headline: 'Editorial: Living in Trees Is Just Asking for Squirrels',
      body: 'Try storing a proper anvil on a branch. We rest our case.',
    },
  ],
  dwarf_orc: [
    {
      headline: 'Orcs Discover Pickaxes Are Not Actually Dinner Forks',
      body: 'After capturing a mining cart, neighboring raiders tried boiling iron ore for stew. Dentists are reportedly thriving.',
    },
  ],
};

export function generateOpinionArticle(
  id: number,
  year: number,
  writerKingdom: Kingdom,
  rivalKingdom: Kingdom,
  x: number,
  y: number,
  rand: () => number
): NewsArticle {
  const key = `${writerKingdom.race}_${rivalKingdom.race}`;
  const pool = RIVAL_BANTER[key];
  const fallback = {
    headline: `Editorial: Why ${rivalKingdom.name} Simply Cannot Get It Together`,
    body: `Commentators in ${writerKingdom.name} argue that rival customs across the border are outdated, loud, and suspiciously fond of bad bread.`,
  };
  const choice = pool && pool.length > 0 ? pick(pool, rand) : fallback;
  return createArticle(
    id,
    year,
    'opinion',
    choice.headline,
    `${choice.body} (Tensions with ${rivalKingdom.name} are simmering.)`,
    writerKingdom.race,
    writerKingdom.era,
    x,
    y,
    '#f7b731',
    writerKingdom.name,
    rand,
    false
  );
}

export function generateFaithArticle(
  id: number,
  year: number,
  k: Kingdom,
  rel: Religion,
  rising: boolean,
  x: number,
  y: number,
  rand: () => number
): NewsArticle {
  const headline = rising
    ? `${rel.symbol} ${rel.name} Surges Across ${k.name}`
    : `${rel.name} Attendance Drops in ${k.name}`;
  const body = rising
    ? `Pilgrims crowd every shrine as the ${rel.doctrineLabel.toLowerCase()} creed gains sway over ${k.leaderName}'s court. Followers now number ${rel.followers.toLocaleString()}.`
    : `Disillusioned citizens skip temple sermons amid shifting times. Scholars warn old vows may fade unless leadership intervenes.`;
  return createArticle(id, year, 'religion', headline, body, k.race, k.era, x, y, '#d5a6ff', k.name, rand, rising);
}

export function generateLeaderActionArticle(
  id: number,
  year: number,
  k: Kingdom,
  action: 'tax_up' | 'tax_down' | 'feast' | 'crackdown' | 'reform',
  x: number,
  y: number,
  rand: () => number
): NewsArticle {
  const map: Record<typeof action, { headline: string; body: string }> = {
    tax_up: {
      headline: `${k.leaderName} Raises Taxes Across ${k.name}`,
      body: `With coffers stretched thin, ${k.government} clerks begin collecting heavy levies. Merchants grumble while border guards get fresh boots.`,
    },
    tax_down: {
      headline: `Tax Relief Sparks Celebration in ${k.name}`,
      body: `${k.leaderName} slashes duties to calm restless crowds. Market stalls quickly reopen and tavern songs run late into the night.`,
    },
    feast: {
      headline: `Grand Harvest Feast Bolsters Spirits in ${k.name}`,
      body: `After a bountiful season, ${k.leaderName} throws open the granaries for a week-long festival drawing travelers from distant valleys.`,
    },
    crackdown: {
      headline: `${k.leaderName} Orders Curfew Amid Rising Fears`,
      body: `Citing growing fear of ${k.dominantFear}, guards patrol every avenue after dusk. Critics whisper the ruler is losing touch.`,
    },
    reform: {
      headline: `Civic Charter Unveiled by ${k.leaderName}`,
      body: `New guild charters and clinic funding promise steadier growth and cleaner streets across ${RACES[k.race].name} settlements.`,
    },
  };
  return createArticle(
    id,
    year,
    'politics',
    map[action].headline,
    map[action].body,
    k.race,
    k.era,
    x,
    y,
    '#60a5fa',
    k.name,
    rand,
    action === 'crackdown' || action === 'tax_up'
  );
}
