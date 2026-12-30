import { Biome, ResourceNode, Tile, TreeType, WORLD_H, WORLD_W, WorldPreset } from './types';

function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2D(xi, yi, seed);
  const b = hash2D(xi + 1, yi, seed);
  const c = hash2D(xi, yi + 1, seed);
  const d = hash2D(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, seed: number, octaves = 5): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += valueNoise(x * freq, y * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return val / norm;
}

export function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTerrain(preset: WorldPreset, seed: number): Tile[] {
  const rand = createMulberry32(seed);
  const tiles: Tile[] = new Array(WORLD_W * WORLD_H);

  // Tuned macro noise scale for the huge 340x240 map so continents look sweeping and epic!
  const scale = preset === 'archipelago' ? 0.032 : preset === 'pangaea' ? 0.019 : 0.024;
  const detailScale = 0.075;

  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const nx = x / WORLD_W;
      const ny = y / WORLD_H;
      const dx = (nx - 0.5) * 2;
      const dy = (ny - 0.5) * 2;
      const distEdge = Math.sqrt(dx * dx + dy * dy);

      let elev = fbm(x * scale + 11.3, y * scale + 7.9, seed, 5);
      const coastWarp = (fbm(x * detailScale, y * detailScale, seed + 313, 3) - 0.5) * 0.14;
      const ridge = 1 - Math.abs(fbm(x * 0.028, y * 0.028, seed + 501, 4) * 2 - 1);

      if (preset === 'pangaea') {
        elev = elev * 0.78 + 0.28 + coastWarp - Math.pow(distEdge * 0.96, 2.3) * 0.72;
      } else if (preset === 'archipelago') {
        elev = elev * 1.08 - 0.1 + coastWarp - Math.pow(distEdge * 0.88, 2.6) * 0.44;
      } else if (preset === 'twin_realms') {
        const leftDist = Math.hypot((nx - 0.27) * 2.25, (ny - 0.5) * 1.75);
        const rightDist = Math.hypot((nx - 0.73) * 2.25, (ny - 0.5) * 1.75);
        const mask = Math.min(leftDist, rightDist);
        elev = elev * 0.78 + 0.27 + coastWarp - Math.pow(mask, 2.0) * 0.68;
      } else {
        // Grand multi-continent world with straits & bays
        const midCut = Math.exp(-Math.pow((nx - 0.5) * 4.8, 2)) * 0.18;
        const northCut = Math.exp(-Math.pow((ny - 0.48) * 6.5, 2)) * Math.exp(-Math.pow((nx - 0.25) * 5.0, 2)) * 0.12;
        elev = elev * 0.84 + 0.2 + coastWarp - midCut - northCut - Math.pow(distEdge * 0.95, 2.5) * 0.62;
      }

      elev += Math.pow(ridge, 3.2) * 0.18;

      const moisture = fbm(x * 0.026 + 31.1, y * 0.026 + 19.7, seed + 221, 4);
      const temp =
        1 -
        Math.abs(ny - 0.5) * 1.92 +
        (fbm(x * 0.022, y * 0.022, seed + 887, 3) - 0.5) * 0.34 -
        Math.max(0, elev - 0.6) * 0.95;

      let biome: Biome;
      if (elev < 0.255) biome = Biome.DEEP_WATER;
      else if (elev < 0.345) biome = Biome.SHALLOW_WATER;
      else if (elev < 0.382) biome = Biome.SAND;
      else if (elev > 0.79) biome = temp < 0.35 ? Biome.SNOW : Biome.MOUNTAIN;
      else if (elev > 0.66) biome = Biome.HILLS;
      else if (temp < 0.16) biome = Biome.SNOW;
      else if (moisture < 0.32 && temp > 0.44) biome = Biome.DESERT;
      else if (moisture > 0.69 && elev < 0.48 && temp > 0.34) biome = Biome.SWAMP;
      else if (moisture > 0.53) biome = Biome.FOREST_FLOOR;
      else biome = Biome.PLAINS;

      let tree: TreeType = 'none';
      let treeStage = 0;
      const treeChance = rand();
      const groveNoise = fbm(x * 0.09, y * 0.09, seed + 999, 2);

      if (biome === Biome.FOREST_FLOOR && (groveNoise > 0.38 ? treeChance < 0.74 : treeChance < 0.35)) {
        tree = temp < 0.38 ? 'pine' : treeChance < 0.2 ? 'birch' : 'oak';
        treeStage = 0.5 + rand() * 0.5;
      } else if (biome === Biome.PLAINS && treeChance < 0.075 && groveNoise > 0.52) {
        tree = treeChance < 0.03 ? 'birch' : 'oak';
        treeStage = 0.45 + rand() * 0.55;
      } else if (biome === Biome.SAND && treeChance < 0.065 && temp > 0.48) {
        tree = 'palm';
        treeStage = 0.6 + rand() * 0.4;
      } else if (biome === Biome.SNOW && treeChance < 0.18 && groveNoise > 0.46) {
        tree = 'pine';
        treeStage = 0.55 + rand() * 0.45;
      } else if (biome === Biome.SWAMP && treeChance < 0.22) {
        tree = treeChance < 0.08 ? 'dead' : 'oak';
        treeStage = 0.45 + rand() * 0.55;
      }

      let resource: ResourceNode = 'none';
      const rc = rand();
      if (biome === Biome.HILLS && rc < 0.09) resource = rc < 0.025 ? 'gold' : 'iron';
      else if (biome === Biome.MOUNTAIN && rc < 0.16) resource = rc < 0.035 ? 'crystal' : rc < 0.085 ? 'gold' : 'iron';
      else if ((biome === Biome.PLAINS || biome === Biome.FOREST_FLOOR) && tree === 'none' && rc < 0.04) resource = 'berries';

      tiles[y * WORLD_W + x] = {
        biome,
        elevation: elev,
        moisture,
        tree,
        treeStage,
        road: false,
        fire: 0,
        plagueSpore: 0,
        pollution: 0,
        resource,
        ownerKingdomId: -1,
        cityId: -1,
        building: 'none',
        buildingEra: 0,
        buildingRace: 'human',
        buildingVariant: Math.floor(rand() * 4),
        crater: false,
        ruin: false,
      };
    }
  }

  // Carve winding natural rivers from highlands down to the ocean!
  const riverCount = 14;
  for (let r = 0; r < riverCount; r++) {
    let rx = Math.floor(20 + rand() * (WORLD_W - 40));
    let ry = Math.floor(20 + rand() * (WORLD_H - 40));
    let foundHigh = false;
    for (let tries = 0; tries < 40; tries++) {
      const t = tiles[ry * WORLD_W + rx];
      if (t.elevation > 0.62) {
        foundHigh = true;
        break;
      }
      rx = Math.floor(20 + rand() * (WORLD_W - 40));
      ry = Math.floor(20 + rand() * (WORLD_H - 40));
    }
    if (!foundHigh) continue;

    for (let step = 0; step < 110; step++) {
      if (rx < 2 || ry < 2 || rx >= WORLD_W - 2 || ry >= WORLD_H - 2) break;
      const cur = tiles[ry * WORLD_W + rx];
      if (cur.biome <= Biome.SHALLOW_WATER) break;

      cur.biome = Biome.SHALLOW_WATER;
      cur.tree = 'none';
      cur.resource = 'none';
      // Green riverbanks
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nb = tiles[(ry + oy) * WORLD_W + (rx + ox)];
        if (nb && (nb.biome === Biome.DESERT || nb.biome === Biome.SAND)) {
          nb.moisture = Math.min(1, nb.moisture + 0.3);
        }
      }

      // Steer downhill with slight meander
      let bx = rx;
      let by = ry;
      let bestE = cur.elevation + 0.015;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nt = tiles[(ry + dy) * WORLD_W + (rx + dx)];
          const score = nt.elevation + (rand() - 0.5) * 0.035;
          if (score < bestE) {
            bestE = score;
            bx = rx + dx;
            by = ry + dy;
          }
        }
      }
      if (bx === rx && by === ry) {
        rx += rand() > 0.5 ? 1 : -1;
        ry += rand() > 0.5 ? 1 : -1;
      } else {
        rx = bx;
        ry = by;
      }
    }
  }

  return tiles;
}

export function findLandSpawnPoint(
  tiles: Tile[],
  rand: () => number,
  preferredBiomes: Biome[],
  existingPoints: { x: number; y: number }[],
  minDist = 42
): { x: number; y: number } | null {
  for (let attempt = 0; attempt < 360; attempt++) {
    const x = 14 + Math.floor(rand() * (WORLD_W - 28));
    const y = 14 + Math.floor(rand() * (WORLD_H - 28));
    const t = tiles[y * WORLD_W + x];
    if (t.biome < Biome.SAND || t.biome === Biome.MOUNTAIN || t.biome === Biome.WASTELAND) continue;
    if (attempt < 190 && !preferredBiomes.includes(t.biome)) continue;
    let ok = true;
    for (const p of existingPoints) {
      if (Math.hypot(x - p.x, y - p.y) < minDist) {
        ok = false;
        break;
      }
    }
    if (ok) return { x: x + 0.5, y: y + 0.5 };
  }
  // Fallback any land
  for (let attempt = 0; attempt < 260; attempt++) {
    const x = 10 + Math.floor(rand() * (WORLD_W - 20));
    const y = 10 + Math.floor(rand() * (WORLD_H - 20));
    const t = tiles[y * WORLD_W + x];
    if (t.biome >= Biome.SAND && t.biome !== Biome.MOUNTAIN) return { x: x + 0.5, y: y + 0.5 };
  }
  return null;
}
