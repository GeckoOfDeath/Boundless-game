import { Animal, Biome, BuildingType, Citizen, EraId, RACES, RaceId, TILE_PX, TreeType, WarUnit } from './types';

// Rich, vibrant GBA Pokemon Unbound / Borrius palette
export const BIOME_COLORS: Record<Biome, [string, string, string]> = {
  [Biome.DEEP_WATER]: ['#143e73', '#194d8c', '#0f315c'],
  [Biome.SHALLOW_WATER]: ['#2485bd', '#2e98d1', '#1d71a6'],
  [Biome.SAND]: ['#e8d18a', '#f2de9d', '#d4ba70'],
  [Biome.PLAINS]: ['#58b34c', '#64bf56', '#4ba142'],
  [Biome.FOREST_FLOOR]: ['#37853e', '#409446', '#2e7034'],
  [Biome.HILLS]: ['#85944c', '#95a659', '#707e3d'],
  [Biome.MOUNTAIN]: ['#646a7d', '#7a8196', '#4e5363'],
  [Biome.SNOW]: ['#dde8f2', '#eff6fc', '#bfd2e3'],
  [Biome.DESERT]: ['#dca654', '#e8b564', '#c48f41'],
  [Biome.SWAMP]: ['#436954', '#4e7861', '#355444'],
  [Biome.WASTELAND]: ['#524543', '#61524f', '#3d3331'],
};

function pxHash(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) | 0;
  return ((Math.imul(n, 1274126177) ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function drawBiomeTile(
  ctx: CanvasRenderingContext2D,
  biome: Biome,
  tx: number,
  ty: number,
  sx: number,
  sy: number,
  time: number,
  coastMask: number, // bitmask: 1=N, 2=E, 4=S, 8=W is land
  detailed: boolean
) {
  const s = TILE_PX;
  const h = pxHash(tx, ty);
  const pal = BIOME_COLORS[biome];

  // Classic Pokemon Unbound subtle checkerboard meadow tone!
  if (biome === Biome.PLAINS) {
    ctx.fillStyle = (tx + ty) % 2 === 0 ? pal[0] : pal[1];
  } else {
    ctx.fillStyle = h < 0.24 ? pal[2] : h > 0.72 ? pal[1] : pal[0];
  }
  ctx.fillRect(sx, sy, s, s);

  if (!detailed) return;

  if (biome === Biome.DEEP_WATER) {
    const wave = Math.sin(time * 1.9 + tx * 0.8 + ty * 0.55);
    ctx.fillStyle = '#0d2b52';
    if (h > 0.65) ctx.fillRect(sx + 2, sy + 9, 5, 1);
    if (wave > 0.55 && h > 0.35) {
      ctx.fillStyle = 'rgba(135, 208, 255, 0.38)';
      ctx.fillRect(sx + 3, sy + 5, 6, 1);
      ctx.fillRect(sx + 6, sy + 11, 5, 1);
      if (wave > 0.88) {
        ctx.fillStyle = 'rgba(235, 250, 255, 0.65)';
        ctx.fillRect(sx + 4, sy + 5, 2, 1);
      }
    }
  } else if (biome === Biome.SHALLOW_WATER) {
    const wave = Math.sin(time * 2.5 + tx * 1.1 + ty * 0.7);
    const foamOff = Math.round(wave * 1.0);
    // Autotiled crisp shorelines matching exact land edges!
    if (coastMask > 0) {
      ctx.fillStyle = 'rgba(225, 248, 255, 0.8)';
      if (coastMask & 1) {
        ctx.fillRect(sx, sy + Math.max(0, 1 + foamOff), s, 2);
        ctx.fillStyle = '#186496';
        ctx.fillRect(sx, sy, s, 1);
        ctx.fillStyle = 'rgba(225, 248, 255, 0.8)';
      }
      if (coastMask & 4) ctx.fillRect(sx, sy + s - 3 - Math.max(0, foamOff), s, 2);
      if (coastMask & 8) ctx.fillRect(sx + Math.max(0, 1 + foamOff), sy, 2, s);
      if (coastMask & 2) ctx.fillRect(sx + s - 3 - Math.max(0, foamOff), sy, 2, s);
    } else if (wave > 0.4 && h > 0.42) {
      ctx.fillStyle = 'rgba(182, 236, 255, 0.45)';
      ctx.fillRect(sx + 3, sy + 6, 7, 1);
      ctx.fillRect(sx + 7, sy + 11, 5, 1);
    }
  } else if (biome === Biome.PLAINS) {
    // Rich Unbound grass blades, clover tufts & swaying wildflowers
    if (h > 0.78) {
      ctx.fillStyle = '#387d31';
      ctx.fillRect(sx + 3, sy + 10, 1, 3);
      ctx.fillRect(sx + 5, sy + 9, 1, 4);
      ctx.fillRect(sx + 11, sy + 4, 1, 3);
      ctx.fillStyle = '#89db70';
      ctx.fillRect(sx + 4, sy + 10, 1, 2);
      ctx.fillRect(sx + 12, sy + 3, 1, 2);
    } else if (h < 0.09) {
      // Vibrant pixel wildflower patch
      ctx.fillStyle = '#35752e';
      ctx.fillRect(sx + 3, sy + 6, 3, 3);
      ctx.fillRect(sx + 9, sy + 10, 3, 3);
      ctx.fillStyle = '#ff5e78';
      ctx.fillRect(sx + 3, sy + 5, 2, 2);
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(sx + 4, sy + 6, 1, 1);
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(sx + 10, sy + 9, 2, 2);
    } else if (h > 0.14 && h < 0.2) {
      ctx.fillStyle = '#5eb8ff';
      ctx.fillRect(sx + 8, sy + 5, 2, 2);
      ctx.fillStyle = '#e0f4ff';
      ctx.fillRect(sx + 8, sy + 5, 1, 1);
    } else if (h > 0.45 && h < 0.5) {
      // Tall Pokemon grass tuft
      ctx.fillStyle = '#31732c';
      ctx.fillRect(sx + 2, sy + 11, 2, 3);
      ctx.fillRect(sx + 5, sy + 10, 2, 4);
      ctx.fillRect(sx + 8, sy + 11, 2, 3);
      ctx.fillStyle = '#73cc60';
      ctx.fillRect(sx + 2, sy + 10, 1, 2);
      ctx.fillRect(sx + 5, sy + 9, 1, 2);
    }
  } else if (biome === Biome.FOREST_FLOOR) {
    // Rich mossy undergrowth & ferns
    ctx.fillStyle = '#245929';
    if (h > 0.48) {
      ctx.fillRect(sx + 2, sy + 11, 3, 2);
      ctx.fillRect(sx + 10, sy + 3, 3, 2);
      ctx.fillStyle = '#56ab5c';
      ctx.fillRect(sx + 3, sy + 10, 2, 1);
    }
    if (h < 0.12) {
      // Cute forest mushroom!
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(sx + 7, sy + 9, 2, 2);
      ctx.fillStyle = '#d94c4c';
      ctx.fillRect(sx + 6, sy + 7, 4, 2);
      ctx.fillStyle = '#fff5f5';
      ctx.fillRect(sx + 7, sy + 7, 1, 1);
    }
  } else if (biome === Biome.SAND) {
    if (h > 0.72) {
      ctx.fillStyle = '#bfa258';
      ctx.fillRect(sx + 3, sy + 9, 2, 1);
      ctx.fillRect(sx + 11, sy + 4, 2, 1);
    } else if (h < 0.08) {
      // Seashell pixel
      ctx.fillStyle = '#fff4e6';
      ctx.fillRect(sx + 6, sy + 8, 3, 2);
      ctx.fillStyle = '#e0a899';
      ctx.fillRect(sx + 7, sy + 8, 1, 1);
    }
  } else if (biome === Biome.DESERT) {
    ctx.fillStyle = 'rgba(156, 102, 34, 0.36)';
    ctx.fillRect(sx + 1, sy + 4, 12, 1);
    ctx.fillRect(sx + 3, sy + 11, 11, 1);
    if (h < 0.06) {
      // Tiny desert cactus
      ctx.fillStyle = '#2d6e36';
      ctx.fillRect(sx + 7, sy + 5, 2, 7);
      ctx.fillRect(sx + 5, sy + 7, 2, 2);
      ctx.fillRect(sx + 9, sy + 6, 2, 2);
    }
  } else if (biome === Biome.HILLS) {
    // Classic GBA stepped elevation ridge / cliff edge!
    ctx.fillStyle = '#5c6631';
    ctx.fillRect(sx, sy + 12, s, 4);
    ctx.fillStyle = '#4a5226';
    ctx.fillRect(sx + 2, sy + 14, 4, 2);
    ctx.fillRect(sx + 9, sy + 13, 5, 3);
    ctx.fillStyle = '#a8b867';
    ctx.fillRect(sx, sy, s, 2);
    ctx.fillStyle = '#c2d17d';
    ctx.fillRect(sx + 2, sy + 2, 6, 1);
  } else if (biome === Biome.MOUNTAIN) {
    // Bold cel-shaded craggy mountain peak
    ctx.fillStyle = '#313542';
    ctx.fillRect(sx, sy + 10, s, 6);
    ctx.fillStyle = '#4e5466';
    ctx.fillRect(sx + 1, sy + 7, 14, 8);
    ctx.fillStyle = '#6f778f';
    ctx.fillRect(sx + 3, sy + 4, 10, 8);
    ctx.fillStyle = '#8e96b0';
    ctx.fillRect(sx + 4, sy + 2, 7, 4);
    // Crisp sunlit snowcap
    ctx.fillStyle = '#dce8f5';
    ctx.fillRect(sx + 5, sy + 1, 6, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + 6, sy, 4, 2);
  } else if (biome === Biome.SNOW) {
    if (h > 0.65) {
      ctx.fillStyle = '#b0c6db';
      ctx.fillRect(sx + 2, sy + 10, 6, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 3, sy + 9, 5, 1);
    }
  } else if (biome === Biome.SWAMP) {
    if (h < 0.42) {
      ctx.fillStyle = '#25524c';
      ctx.fillRect(sx + 2, sy + 5, 10, 6);
      ctx.fillStyle = '#3e786c';
      ctx.fillRect(sx + 3, sy + 6, 6, 2);
      ctx.fillStyle = '#5a8f6a';
      ctx.fillRect(sx + 3, sy + 4, 1, 4);
      ctx.fillRect(sx + 11, sy + 5, 1, 4);
    }
  } else if (biome === Biome.WASTELAND) {
    if (h > 0.55) {
      ctx.fillStyle = '#29201f';
      ctx.fillRect(sx + 3, sy + 8, 5, 2);
      ctx.fillRect(sx + 9, sy + 4, 4, 1);
    }
  }
}

export function drawAutotiledRoad(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  era: EraId,
  mask: number // 1=N, 2=E, 4=S, 8=W
) {
  const s = TILE_PX;
  const base =
    era === 5 ? '#1c2233' : era === 4 ? '#3d4352' : era === 3 ? '#525763' : era === 2 ? '#a1988a' : '#c7a46b';
  const edge =
    era === 5 ? '#0e1320' : era === 4 ? '#282c38' : era === 3 ? '#3b3e47' : era === 2 ? '#787064' : '#9c7d4b';
  const hi =
    era === 5 ? '#2ee6ff' : era === 4 ? '#e8ecf2' : era === 2 ? '#bfb7a8' : '#dbba82';

  // Curb / road border
  ctx.fillStyle = edge;
  ctx.fillRect(sx + 3, sy + 3, 10, 10);
  if (mask & 1) ctx.fillRect(sx + 3, sy, 10, 6);
  if (mask & 4) ctx.fillRect(sx + 3, sy + 10, 10, 6);
  if (mask & 8) ctx.fillRect(sx, sy + 3, 6, 10);
  if (mask & 2) ctx.fillRect(sx + 10, sy + 3, 6, 10);

  // Inner surface
  ctx.fillStyle = base;
  ctx.fillRect(sx + 4, sy + 4, 8, 8);
  if (mask & 1) ctx.fillRect(sx + 4, sy, 8, 6);
  if (mask & 4) ctx.fillRect(sx + 4, sy + 10, 8, 6);
  if (mask & 8) ctx.fillRect(sx, sy + 4, 6, 8);
  if (mask & 2) ctx.fillRect(sx + 10, sy + 4, 6, 8);

  // Crisp GBA details: cobblestones, dashed lane lines, or glowing Cyberpunk circuit lines!
  ctx.fillStyle = hi;
  if (era === 5) {
    ctx.globalAlpha = 0.72;
    ctx.fillRect(sx + 7, sy + 7, 2, 2);
    if (mask & 1) ctx.fillRect(sx + 7, sy + 1, 2, 4);
    if (mask & 4) ctx.fillRect(sx + 7, sy + 11, 2, 4);
    if (mask & 8) ctx.fillRect(sx + 1, sy + 7, 4, 2);
    if (mask & 2) ctx.fillRect(sx + 11, sy + 7, 4, 2);
    ctx.globalAlpha = 1;
  } else if (era === 4 || era === 3) {
    ctx.globalAlpha = 0.65;
    if ((mask & 1) || (mask & 4)) ctx.fillRect(sx + 7, sy + 5, 2, 5);
    if ((mask & 2) || (mask & 8)) ctx.fillRect(sx + 5, sy + 7, 5, 2);
    ctx.globalAlpha = 1;
  } else if (era === 2) {
    ctx.fillRect(sx + 5, sy + 5, 2, 2);
    ctx.fillRect(sx + 9, sy + 9, 2, 2);
  }
}

export function drawTree(
  ctx: CanvasRenderingContext2D,
  tree: TreeType,
  stage: number,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  time: number,
  season: string,
  detailed: boolean
) {
  if (tree === 'none') return;
  const cx = sx + 8;
  const by = sy + 14;
  const scale = 0.56 + stage * 0.54;

  if (!detailed) {
    ctx.fillStyle = tree === 'scorched' ? '#2e2624' : tree === 'dead' ? '#5c4b41' : tree === 'pine' ? '#1f5e36' : '#2f7d38';
    ctx.fillRect(sx + 3, sy + 3, 10, 10);
    return;
  }

  const sway = Math.sin(time * 2.1 + tx * 0.65 + ty * 0.32) * 0.8 * stage;
  const ox = Math.round(cx + sway);

  // Rich soft contact shadow
  ctx.fillStyle = 'rgba(10, 20, 14, 0.32)';
  ctx.fillRect(cx - Math.round(6 * scale), by - 2, Math.round(12 * scale), 4);

  if (tree === 'scorched') {
    ctx.fillStyle = '#1b1615';
    ctx.fillRect(cx - 2, by - 9, 4, 9);
    ctx.fillStyle = '#332927';
    ctx.fillRect(cx - 1, by - 9, 2, 9);
    ctx.fillRect(cx - 4, by - 6, 3, 1);
    ctx.fillRect(cx + 1, by - 5, 3, 1);
    return;
  }
  if (tree === 'dead') {
    ctx.fillStyle = '#3b2e26';
    ctx.fillRect(cx - 2, by - 10, 4, 10);
    ctx.fillStyle = '#635044';
    ctx.fillRect(cx - 1, by - 9, 2, 9);
    ctx.fillRect(cx - 5, by - 7, 4, 1);
    ctx.fillRect(cx + 1, by - 6, 4, 1);
    return;
  }

  // Outlined wooden trunk
  ctx.fillStyle = '#2e1d12';
  ctx.fillRect(cx - 2, by - Math.round(6 * scale), 5, Math.round(6 * scale));
  ctx.fillStyle = '#734a2b';
  ctx.fillRect(cx - 1, by - Math.round(5 * scale), 3, Math.round(5 * scale));
  ctx.fillStyle = '#99663d';
  ctx.fillRect(cx - 1, by - Math.round(5 * scale), 1, Math.round(4 * scale));

  if (tree === 'pine') {
    const h = Math.round(15 * scale);
    // Crisp dark pine outline + 3 layered tiers
    ctx.fillStyle = '#102e1c';
    ctx.fillRect(ox - 6, by - Math.round(h * 0.56), 13, Math.round(h * 0.36));
    ctx.fillRect(ox - 5, by - Math.round(h * 0.8), 11, Math.round(h * 0.32));
    ctx.fillRect(ox - 3, by - h, 7, Math.round(h * 0.28));

    ctx.fillStyle = '#1d5734';
    ctx.fillRect(ox - 5, by - Math.round(h * 0.54), 11, Math.round(h * 0.3));
    ctx.fillStyle = '#2c7847';
    ctx.fillRect(ox - 4, by - Math.round(h * 0.78), 9, Math.round(h * 0.27));
    ctx.fillStyle = '#47a362';
    ctx.fillRect(ox - 2, by - h + 1, 5, Math.round(h * 0.23));
    if (season === 'Winter') {
      ctx.fillStyle = '#f2f8ff';
      ctx.fillRect(ox - 2, by - h + 1, 5, 2);
      ctx.fillRect(ox - 4, by - Math.round(h * 0.74), 4, 2);
      ctx.fillRect(ox + 1, by - Math.round(h * 0.52), 4, 2);
    }
  } else if (tree === 'palm') {
    ctx.fillStyle = '#18421b';
    ctx.fillRect(ox - 6, by - 12, 13, 4);
    ctx.fillStyle = '#3ea842';
    ctx.fillRect(ox - 5, by - 11, 4, 2);
    ctx.fillRect(ox + 1, by - 11, 4, 2);
    ctx.fillRect(ox - 4, by - 13, 8, 2);
    ctx.fillStyle = '#73db65';
    ctx.fillRect(ox - 3, by - 14, 6, 2);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(ox - 1, by - 9, 2, 2);
  } else {
    // Signature Pokemon Unbound lush cel-shaded rounded canopy with dark pixel outline!
    const isAutumn = season === 'Autumn' && (tx + ty) % 3 === 0;
    const outline = isAutumn ? '#5c2310' : '#133b1a';
    const dark = isAutumn ? '#ad4923' : tree === 'birch' ? '#4a8f34' : '#20632a';
    const mid = isAutumn ? '#e07a36' : tree === 'birch' ? '#70c447' : '#35913f';
    const light = isAutumn ? '#f7bd4f' : tree === 'birch' ? '#a7e866' : '#64c961';
    const r = Math.round(7 * scale);

    ctx.fillStyle = outline;
    ctx.fillRect(ox - r, by - Math.round(13 * scale), r * 2 + 1, Math.round(9 * scale));
    ctx.fillRect(ox - r + 1, by - Math.round(15 * scale), r * 2 - 1, Math.round(12 * scale));

    ctx.fillStyle = dark;
    ctx.fillRect(ox - r + 1, by - Math.round(12 * scale), r * 2 - 1, Math.round(7 * scale));
    ctx.fillStyle = mid;
    ctx.fillRect(ox - r + 2, by - Math.round(14 * scale), r * 2 - 3, Math.round(7 * scale));
    ctx.fillStyle = light;
    ctx.fillRect(ox - r + 3, by - Math.round(14 * scale), Math.max(3, r * 2 - 6), Math.round(4 * scale));
    if (season === 'Winter') {
      ctx.fillStyle = '#eef5fc';
      ctx.fillRect(ox - r + 3, by - Math.round(14 * scale), Math.max(3, r * 2 - 6), 2);
    }
  }
}

export function drawBuilding(
  ctx: CanvasRenderingContext2D,
  b: BuildingType,
  era: EraId,
  race: RaceId,
  ownerColor: string,
  sx: number,
  sy: number,
  time: number,
  tx: number,
  ty: number,
  variant: number,
  detailed: boolean,
  isNight: number // 0..1 glow intensity
) {
  if (b === 'none') return;
  const cx = sx + 8;

  if (!detailed) {
    if (b === 'wall' || b === 'gate') {
      ctx.fillStyle = era === 5 ? '#2ee6ff' : era === 4 ? '#6b7280' : era === 3 ? '#733b32' : era === 1 ? '#c49654' : '#9aa2b5';
      ctx.fillRect(sx, sy, 16, 16);
      return;
    }
    if (b === 'skydeck') {
      ctx.fillStyle = era === 5 ? '#1b2640' : era === 4 ? '#4e5563' : era === 2 ? '#7f8796' : '#8f7247';
      ctx.fillRect(sx, sy, 16, 16);
      return;
    }
    if (b === 'keep' || b === 'watchtower') {
      ctx.fillStyle = era === 5 ? '#ff4ecd' : ownerColor;
      ctx.fillRect(sx, sy, 16, 16);
      return;
    }
    if (b === 'depot') {
      ctx.fillStyle = era === 5 ? '#2ee6ff' : era === 4 ? '#f5c742' : era === 3 ? '#d98f4a' : ownerColor;
      ctx.fillRect(sx - 16, sy - 16, 32, 32);
      ctx.fillStyle = '#0e1422';
      ctx.fillRect(sx - 12, sy - 12, 24, 24);
      ctx.fillStyle = ownerColor;
      ctx.fillRect(sx - 8, sy - 8, 16, 16);
      return;
    }
    if (b === 'sam') {
      ctx.fillStyle = era === 5 ? '#38bdf8' : '#7ae582';
      ctx.fillRect(sx + 2, sy + 2, 12, 12);
      ctx.fillStyle = '#182235';
      ctx.fillRect(sx + 5, sy + 5, 6, 6);
      return;
    }
    ctx.fillStyle =
      b === 'farm'
        ? '#c7a43e'
        : b === 'park'
          ? '#42a34d'
          : b === 'arcology'
            ? '#ff4ecd'
            : b === 'skyscraper'
              ? '#5c84b3'
              : b === 'hall' || b === 'fort' || b === 'barracks'
                ? ownerColor
                : '#cfd5e0';
    ctx.fillRect(sx + 2, sy + 2, 12, 12);
    return;
  }

  if (b === 'bridge') {
    ctx.fillStyle = era >= 2 ? '#595f6e' : '#5e3d21';
    ctx.fillRect(sx, sy + 2, 16, 12);
    ctx.fillStyle = era >= 2 ? '#8f96a6' : '#a16e41';
    ctx.fillRect(sx, sy + 4, 16, 8);
    ctx.fillStyle = era >= 2 ? '#cfd6e6' : '#734b29';
    for (let px = 1; px < 16; px += 3) ctx.fillRect(sx + px, sy + 4, 1, 8);
    return;
  }

  if (b === 'plaza') {
    // Ornamental cobblestone town square + shimmering fountain!
    ctx.fillStyle = '#7c7e8a';
    ctx.fillRect(sx, sy, 16, 16);
    ctx.fillStyle = '#b8b5ab';
    ctx.fillRect(sx + 1, sy + 1, 14, 14);
    ctx.fillStyle = '#9e9b91';
    ctx.fillRect(sx + 2, sy + 2, 12, 12);
    // Fountain basin
    ctx.fillStyle = '#5c667a';
    ctx.fillRect(sx + 4, sy + 4, 8, 8);
    ctx.fillStyle = '#3cb0e6';
    ctx.fillRect(sx + 5, sy + 5, 6, 6);
    const sparkle = Math.sin(time * 6 + tx) > 0;
    ctx.fillStyle = sparkle ? '#e6fbff' : '#8ae2ff';
    ctx.fillRect(sx + 7, sy + 6, 2, 3);
    return;
  }

  if (b === 'park') {
    // Lush Pokemon Unbound courtyard garden
    ctx.fillStyle = '#4ba84a';
    ctx.fillRect(sx, sy, 16, 16);
    ctx.fillStyle = '#87db6b';
    ctx.fillRect(sx + 2, sy + 2, 12, 12);
    ctx.fillStyle = '#c4baa8';
    ctx.fillRect(sx + 6, sy, 4, 16);
    ctx.fillRect(sx, sy + 6, 16, 4);
    // Flower beds & bench
    ctx.fillStyle = '#ff6b8b';
    ctx.fillRect(sx + 2, sy + 2, 2, 2);
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(sx + 12, sy + 2, 2, 2);
    ctx.fillStyle = '#6ec6ff';
    ctx.fillRect(sx + 2, sy + 12, 2, 2);
    ctx.fillStyle = '#734a2b';
    ctx.fillRect(sx + 11, sy + 11, 4, 2);
    return;
  }

  if (b === 'farm') {
    // Rich dark soil furrows + swaying golden wheat + wooden fence rail
    ctx.fillStyle = '#614225';
    ctx.fillRect(sx + 1, sy + 1, 14, 14);
    ctx.fillStyle = '#7a5533';
    for (let fy = 2; fy <= 12; fy += 3) ctx.fillRect(sx + 2, sy + fy, 12, 2);
    const sway = Math.sin(time * 2.2 + tx * 0.8) > 0 ? 0 : 1;
    ctx.fillStyle = '#d9b543';
    for (let fy = 2; fy <= 11; fy += 3) {
      ctx.fillRect(sx + 2 + sway, sy + fy, 11, 1);
      ctx.fillStyle = '#f2d86b';
      ctx.fillRect(sx + 3 + sway, sy + fy, 2, 1);
      ctx.fillRect(sx + 8 + sway, sy + fy, 2, 1);
      ctx.fillStyle = '#d9b543';
    }
    // Corner fence posts
    ctx.fillStyle = '#8f6036';
    ctx.fillRect(sx + 1, sy + 1, 2, 2);
    ctx.fillRect(sx + 13, sy + 1, 2, 2);
    return;
  }

  if (b === 'mine') {
    ctx.fillStyle = '#2d313b';
    ctx.fillRect(sx + 1, sy + 3, 14, 12);
    ctx.fillStyle = '#5c6273';
    ctx.fillRect(sx + 2, sy + 4, 12, 10);
    ctx.fillStyle = '#17181f';
    ctx.fillRect(sx + 5, sy + 7, 6, 7);
    ctx.fillStyle = '#8f6036';
    ctx.fillRect(sx + 4, sy + 6, 8, 2);
    ctx.fillRect(sx + 4, sy + 6, 1, 8);
    ctx.fillRect(sx + 11, sy + 6, 1, 8);
    ctx.fillStyle = '#f7d154';
    ctx.fillRect(sx + 2, sy + 5, 2, 2);
    return;
  }

  if (b === 'camp') {
    // Cozy Cave-Age race-distinct shelter + crackling campfire!
    const flicker = Math.sin(time * 11 + tx * 2) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(255, 160, 50, ${0.18 + flicker * 0.14 + isNight * 0.16})`;
    ctx.beginPath();
    ctx.arc(sx + 12, sy + 11, 6 + flicker * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(sx + 1, sy + 11, 10, 3);
    if (race === 'elf') {
      // Woven leafy canopy lean-to
      ctx.fillStyle = '#1b472b';
      ctx.fillRect(sx + 1, sy + 3, 9, 9);
      ctx.fillStyle = '#3cb06d';
      ctx.fillRect(sx + 2, sy + 4, 7, 6);
      ctx.fillStyle = '#7cf0a6';
      ctx.fillRect(sx + 3, sy + 3, 5, 2);
      ctx.fillStyle = '#291a10';
      ctx.fillRect(sx + 4, sy + 9, 3, 3);
    } else if (race === 'orc') {
      // Spiked bone-and-crimson hide tent
      ctx.fillStyle = '#2e1612';
      ctx.fillRect(sx + 1, sy + 3, 10, 9);
      ctx.fillStyle = '#8f3628';
      ctx.fillRect(sx + 2, sy + 5, 8, 7);
      ctx.fillStyle = '#e8dfd1'; // bone tusk spikes!
      ctx.fillRect(sx + 1, sy + 1, 1, 4);
      ctx.fillRect(sx + 10, sy + 1, 1, 4);
      ctx.fillStyle = '#1f1210';
      ctx.fillRect(sx + 4, sy + 9, 3, 3);
    } else if (race === 'dwarf') {
      // Low carved stone dugout hut
      ctx.fillStyle = '#2c303b';
      ctx.fillRect(sx + 1, sy + 5, 10, 7);
      ctx.fillStyle = '#7c8494';
      ctx.fillRect(sx + 2, sy + 6, 8, 6);
      ctx.fillStyle = '#b8823c';
      ctx.fillRect(sx + 4, sy + 9, 3, 3);
    } else {
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(sx + 1, sy + 4, 9, 8);
      ctx.fillStyle = '#b08253';
      ctx.fillRect(sx + 2, sy + 5, 7, 7);
      ctx.fillStyle = '#d4a672';
      ctx.fillRect(sx + 4, sy + 3, 3, 4);
      ctx.fillStyle = '#291a10';
      ctx.fillRect(sx + 4, sy + 9, 3, 3);
    }
    ctx.fillStyle = '#ff6a1a';
    ctx.fillRect(sx + 11, sy + 9, 3, 3);
    ctx.fillStyle = '#fff0a6';
    ctx.fillRect(sx + 12, sy + 10, 1, 2);
    return;
  }

  // ===== RARE ERA-SPECIFIC MEGASTRUCTURE BLOCKS =====
  if (b === 'skydeck') {
    // Courtyard / elevated multi-level steel-and-neon deck
    if (era === 5) {
      ctx.fillStyle = '#141a2b';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = '#202b47';
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2ee6ff' : '#ff4ecd';
      ctx.globalAlpha = 0.25 + isNight * 0.28;
      ctx.fillRect(sx + 1, sy + 14, 14, 1);
      ctx.fillRect(sx + 14, sy + 1, 1, 14);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#2c3b61';
      ctx.fillRect(sx + 3, sy + 3, 4, 4);
      ctx.fillRect(sx + 9, sy + 9, 4, 4);
    } else if (era === 4) {
      // Concrete military base tarmac
      ctx.fillStyle = '#4e5563';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = '#5c6473';
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      if ((tx + ty) % 3 === 0) {
        ctx.fillStyle = '#d9b543';
        ctx.fillRect(sx + 6, sy + 7, 4, 2);
      }
    } else if (era === 3) {
      ctx.fillStyle = '#454852';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = '#5a5e6b';
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
    } else if (era === 2) {
      // Royal castle stone courtyard flagstones
      ctx.fillStyle = '#737985';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = (tx + ty) % 2 === 0 ? '#99a0ad' : '#8b92a1';
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
      ctx.fillStyle = '#606673';
      ctx.fillRect(sx + 1, sy + 8, 14, 1);
      ctx.fillRect(sx + 8, sy + 1, 1, 14);
    } else if (era === 1) {
      // Sandstone ziggurat terrace
      ctx.fillStyle = '#b08446';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = (tx + ty) % 2 === 0 ? '#d9b171' : '#cfa361';
      ctx.fillRect(sx + 1, sy + 1, 14, 14);
    } else {
      // Sacred mossy stone circle floor
      ctx.fillStyle = '#3b6e44';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = '#548f5c';
      ctx.fillRect(sx + 2, sy + 2, 12, 12);
      if ((tx + ty) % 2 === 0) {
        ctx.fillStyle = '#8b949e';
        ctx.fillRect(sx + 6, sy + 6, 4, 4);
      }
    }
    return;
  }

  if (b === 'wall') {
    if (era === 5) {
      // Multi-level Cyberpunk perimeter energy barrier + steel pylons
      ctx.fillStyle = '#0e1320';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = '#25314f';
      ctx.fillRect(sx + 1, sy + 3, 14, 11);
      ctx.fillStyle = '#2ee6ff';
      ctx.fillRect(sx, sy + 2, 16, 2);
      ctx.fillStyle = '#ff4ecd';
      ctx.fillRect(sx, sy + 12, 16, 2);
      ctx.fillStyle = '#7cf7ff';
      ctx.fillRect(sx + 3, sy + 6, 10, 3);
    } else if (era === 4) {
      // Modern reinforced concrete blast wall + razor trim
      ctx.fillStyle = '#2a2e38';
      ctx.fillRect(sx, sy + 2, 16, 13);
      ctx.fillStyle = '#687080';
      ctx.fillRect(sx, sy + 3, 16, 10);
      ctx.fillStyle = '#8a93a6';
      ctx.fillRect(sx, sy + 3, 16, 3);
      ctx.fillStyle = '#3c424f';
      ctx.fillRect(sx + 4, sy + 6, 2, 7);
      ctx.fillRect(sx + 11, sy + 6, 2, 7);
      ctx.fillStyle = '#d9b543';
      ctx.fillRect(sx + 1, sy + 11, 14, 1);
    } else if (era === 3) {
      // Industrial iron-ribbed brick bastion wall
      ctx.fillStyle = '#2b1d1b';
      ctx.fillRect(sx, sy + 1, 16, 14);
      ctx.fillStyle = '#733b32';
      ctx.fillRect(sx, sy + 2, 16, 11);
      ctx.fillStyle = '#8f4d42';
      ctx.fillRect(sx + 1, sy + 3, 6, 4);
      ctx.fillRect(sx + 9, sy + 8, 6, 4);
      ctx.fillStyle = '#383d47';
      ctx.fillRect(sx, sy + 1, 16, 2);
      ctx.fillRect(sx + 7, sy + 2, 2, 12);
    } else if (era === 2) {
      // Iconic Pokemon Unbound medieval stone castle curtain wall with crenellations!
      ctx.fillStyle = '#242936';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = '#6c7385';
      ctx.fillRect(sx, sy + 4, 16, 11);
      ctx.fillStyle = '#9aa2b5';
      ctx.fillRect(sx, sy + 2, 16, 5);
      // Crenellations / battlements
      ctx.fillStyle = '#c4ccde';
      ctx.fillRect(sx + 1, sy + 1, 4, 3);
      ctx.fillRect(sx + 7, sy + 1, 4, 3);
      ctx.fillRect(sx + 13, sy + 1, 2, 3);
      // Mortar brick lines
      ctx.fillStyle = '#474e5e';
      ctx.fillRect(sx + 4, sy + 9, 1, 6);
      ctx.fillRect(sx + 11, sy + 8, 1, 7);
      ctx.fillRect(sx, sy + 10, 16, 1);
    } else if (era === 1) {
      // Bronze Age mudbrick sandstone rampart
      ctx.fillStyle = '#5c401f';
      ctx.fillRect(sx, sy + 1, 16, 14);
      ctx.fillStyle = '#c49654';
      ctx.fillRect(sx, sy + 2, 16, 11);
      ctx.fillStyle = '#e0b879';
      ctx.fillRect(sx + 1, sy + 1, 5, 3);
      ctx.fillRect(sx + 9, sy + 1, 5, 3);
      ctx.fillStyle = '#8f6731';
      ctx.fillRect(sx, sy + 9, 16, 1);
    } else {
      // Paleolithic earthen palisade / log ring
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx, sy + 3, 16, 12);
      ctx.fillStyle = '#785032';
      for (let px = 1; px < 15; px += 4) {
        ctx.fillRect(sx + px, sy + 2, 3, 12);
        ctx.fillStyle = '#9e6d47';
        ctx.fillRect(sx + px, sy + 2, 1, 11);
        ctx.fillStyle = '#785032';
      }
    }
    return;
  }

  if (b === 'gate') {
    if (era === 5) {
      ctx.fillStyle = '#12192b';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = '#2ee6ff';
      ctx.fillRect(sx + 1, sy + 2, 3, 12);
      ctx.fillRect(sx + 12, sy + 2, 3, 12);
      ctx.fillStyle = 'rgba(46, 230, 255, 0.35)';
      ctx.fillRect(sx + 4, sy + 3, 8, 10);
    } else if (era >= 3) {
      // Reinforced checkpoint archway
      ctx.fillStyle = '#3b404d';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = '#1b1f29';
      ctx.fillRect(sx + 4, sy + 4, 8, 12);
      ctx.fillStyle = '#d9b543';
      ctx.fillRect(sx, sy + 1, 16, 2);
      ctx.fillStyle = '#e05252';
      ctx.fillRect(sx + 2, sy + 5, 2, 2);
      ctx.fillRect(sx + 12, sy + 5, 2, 2);
    } else {
      // Grand Castle wooden portcullis gatehouse!
      ctx.fillStyle = '#242936';
      ctx.fillRect(sx, sy, 16, 16);
      ctx.fillStyle = era === 1 ? '#c49654' : '#858d9e';
      ctx.fillRect(sx, sy + 1, 16, 14);
      ctx.fillStyle = '#181412';
      ctx.fillRect(sx + 4, sy + 5, 8, 11);
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(sx + 5, sy + 6, 6, 10);
      ctx.fillStyle = '#2b2f38';
      ctx.fillRect(sx + 7, sy + 6, 1, 10);
      ctx.fillRect(sx + 5, sy + 9, 6, 1);
      ctx.fillStyle = ownerColor;
      ctx.fillRect(sx + 1, sy + 2, 3, 5);
      ctx.fillRect(sx + 12, sy + 2, 3, 5);
    }
    return;
  }

  if (b === 'megalith') {
    // Paleolithic Great Stone Henge towering standing stone!
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(sx + 2, sy + 12, 12, 3);
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(sx + 3, sy + 1, 10, 14);
    ctx.fillStyle = '#737b87';
    ctx.fillRect(sx + 4, sy + 2, 8, 12);
    ctx.fillStyle = '#a3acb8';
    ctx.fillRect(sx + 4, sy + 2, 3, 11);
    ctx.fillStyle = '#58c488'; // glowing mossy runes
    ctx.fillRect(sx + 7, sy + 6, 2, 3);
    ctx.fillRect(sx + 6, sy + 8, 4, 1);
    return;
  }

  if (b === 'helipad') {
    ctx.fillStyle = '#404652';
    ctx.fillRect(sx, sy, 16, 16);
    ctx.fillStyle = era === 5 ? '#1c2438' : '#586070';
    ctx.fillRect(sx + 1, sy + 1, 14, 14);
    ctx.strokeStyle = era === 5 ? '#2ee6ff' : '#f5c742';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx + 2.5, sy + 2.5, 11, 11);
    ctx.fillStyle = era === 5 ? '#ff4ecd' : '#f5f2e6';
    // Crisp 'H' pad mark
    ctx.fillRect(sx + 5, sy + 4, 2, 8);
    ctx.fillRect(sx + 9, sy + 4, 2, 8);
    ctx.fillRect(sx + 5, sy + 7, 6, 2);
    return;
  }

  if (b === 'watchtower') {
    // Tall firing defensive tower with era-specific silhouette & blinking radar/beacon!
    const pulse = Math.sin(time * 5 + tx + ty) > 0.2;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(sx + 2, sy + 13, 12, 3);
    if (era === 5) {
      // Cyber plasma sentry spire
      ctx.fillStyle = '#121829';
      ctx.fillRect(sx + 3, sy - 4, 10, 19);
      ctx.fillStyle = '#2c3a5e';
      ctx.fillRect(sx + 4, sy - 3, 8, 17);
      ctx.fillStyle = '#ff4ecd';
      ctx.fillRect(sx + 4, sy - 1, 8, 2);
      ctx.fillStyle = pulse ? '#2ee6ff' : '#1b7a8c';
      ctx.fillRect(sx + 6, sy - 5, 4, 3);
    } else if (era === 4) {
      // Modern radar & SAM watchtower
      ctx.fillStyle = '#242933';
      ctx.fillRect(sx + 2, sy - 3, 12, 18);
      ctx.fillStyle = '#737d8c';
      ctx.fillRect(sx + 3, sy - 2, 10, 16);
      ctx.fillStyle = '#474f5c';
      ctx.fillRect(sx + 4, sy + 2, 8, 11);
      ctx.fillStyle = '#9aa5b5';
      ctx.fillRect(sx + 2, sy - 3, 12, 4);
      ctx.fillStyle = pulse ? '#ff4d4d' : '#732626';
      ctx.fillRect(sx + 7, sy - 5, 2, 2);
    } else if (era === 3) {
      // Industrial gun-turret brick tower
      ctx.fillStyle = '#261b19';
      ctx.fillRect(sx + 2, sy - 2, 12, 17);
      ctx.fillStyle = '#7d4034';
      ctx.fillRect(sx + 3, sy - 1, 10, 15);
      ctx.fillStyle = '#404552';
      ctx.fillRect(sx + 2, sy - 3, 12, 5);
      ctx.fillStyle = '#d9b543';
      ctx.fillRect(sx + 6, sy - 1, 4, 2);
    } else {
      // Classic Castle Corner Watchtower with fluttering kingdom banner!
      ctx.fillStyle = '#1f2430';
      ctx.fillRect(sx + 1, sy - 4, 14, 19);
      ctx.fillStyle = era === 1 ? '#b88948' : '#7b8496';
      ctx.fillRect(sx + 2, sy - 2, 12, 16);
      ctx.fillStyle = era === 1 ? '#e0b879' : '#b2bad0';
      ctx.fillRect(sx + 2, sy - 2, 4, 15);
      // Conical roof
      ctx.fillStyle = ownerColor;
      ctx.fillRect(sx + 2, sy - 4, 12, 3);
      ctx.fillRect(sx + 4, sy - 6, 8, 2);
      // Flagpole + waving pennant
      ctx.fillStyle = '#e5b84b';
      ctx.fillRect(sx + 7, sy - 10, 1, 5);
      ctx.fillStyle = ownerColor;
      ctx.fillRect(sx + 8, sy - 10, pulse ? 4 : 3, 2);
      // Arrow slit
      ctx.fillStyle = '#1a1f29';
      ctx.fillRect(sx + 7, sy + 5, 2, 4);
    }
    return;
  }

  if (b === 'barracks') {
    const pulse = Math.sin(time * 4 + tx * 2) > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.fillRect(sx + 1, sy + 13, 14, 3);
    const trim = race === 'elf' ? '#38d39f' : race === 'dwarf' ? '#d49a3b' : race === 'orc' ? '#ff5d42' : ownerColor;
    if (era === 5) {
      // Cyberpunk troop barracks + holo shield sign
      ctx.fillStyle = '#111829';
      ctx.fillRect(sx, sy + 1, 16, 14);
      ctx.fillStyle = race === 'orc' ? '#3d1e24' : race === 'elf' ? '#173a3c' : race === 'dwarf' ? '#2e261f' : '#24314f';
      ctx.fillRect(sx + 1, sy + 2, 14, 12);
      ctx.fillStyle = race === 'orc' ? '#ff4d2e' : race === 'elf' ? '#52f2bd' : '#2ee6ff';
      ctx.fillRect(sx + 2, sy + 5, 12, 2);
      ctx.fillStyle = '#0e1320';
      ctx.fillRect(sx + 5, sy + 9, 6, 5);
      ctx.fillStyle = pulse ? trim : '#ffffff';
      ctx.fillRect(sx + 7, sy + 2, 2, 2);
    } else if (era === 4) {
      // Modern Military Barracks / Quonset hut + flag
      ctx.fillStyle = '#20262e';
      ctx.fillRect(sx, sy + 2, 16, 13);
      ctx.fillStyle = race === 'orc' ? '#633c34' : race === 'elf' ? '#3e6e60' : race === 'dwarf' ? '#6b6553' : '#586950';
      ctx.fillRect(sx + 1, sy + 3, 14, 11);
      ctx.fillStyle = race === 'orc' ? '#855147' : race === 'elf' ? '#5ea38f' : race === 'dwarf' ? '#8c8369' : '#768c6b';
      ctx.fillRect(sx + 1, sy + 3, 14, 3);
      ctx.fillStyle = trim;
      ctx.fillRect(sx + 1, sy + 6, 14, 1);
      ctx.fillStyle = '#1b2028';
      ctx.fillRect(sx + 5, sy + 9, 6, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(sx + 13, sy - 3, 1, 6);
      ctx.fillStyle = ownerColor;
      ctx.fillRect(sx + 14, sy - 3, 2, 2);
    } else if (era === 3) {
      // Industrial Brick Garrison with twin vents
      ctx.fillStyle = '#241816';
      ctx.fillRect(sx, sy + 1, 16, 14);
      ctx.fillStyle = race === 'orc' ? '#5e2c26' : race === 'elf' ? '#497d6e' : race === 'dwarf' ? '#6e5238' : '#7c453a';
      ctx.fillRect(sx + 1, sy + 4, 14, 10);
      ctx.fillStyle = race === 'dwarf' ? '#c9933b' : '#3a3f4a';
      ctx.fillRect(sx + 1, sy + 1, 14, 3);
      ctx.fillStyle = '#262930';
      ctx.fillRect(sx + 2, sy - 2, 2, 3);
      ctx.fillRect(sx + 12, sy - 2, 2, 3);
      ctx.fillStyle = '#ffcb59';
      ctx.fillRect(sx + 3, sy + 7, 2, 2);
      ctx.fillRect(sx + 11, sy + 7, 2, 2);
      ctx.fillStyle = '#1e1b18';
      ctx.fillRect(sx + 6, sy + 9, 4, 5);
    } else if (era === 2) {
      // Medieval Armory & Training Hall with crossed banners & rack
      ctx.fillStyle = '#232833';
      ctx.fillRect(sx, sy + 1, 16, 14);
      ctx.fillStyle = race === 'orc' ? '#543b33' : race === 'elf' ? '#cbe3d7' : race === 'dwarf' ? '#6f7585' : '#969ead';
      ctx.fillRect(sx + 1, sy + 6, 14, 8);
      ctx.fillStyle = trim;
      ctx.fillRect(sx, sy + 1, 16, 5);
      ctx.fillStyle = '#f7d154';
      ctx.fillRect(sx + 6, sy + 2, 4, 2);
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(sx + 5, sy + 9, 6, 5);
      if (race === 'orc') {
        ctx.fillStyle = '#b9bfc9';
        ctx.fillRect(sx + 2, sy - 1, 2, 3);
        ctx.fillRect(sx + 12, sy - 1, 2, 3);
      } else {
        ctx.fillStyle = '#e5b84b';
        ctx.fillRect(sx + 2, sy - 2, 1, 4);
        ctx.fillStyle = ownerColor;
        ctx.fillRect(sx + 3, sy - 2, 3, 2);
      }
    } else {
      // Bronze / Paleolithic War Lodge & Spear Rack
      ctx.fillStyle = '#2b2016';
      ctx.fillRect(sx + 1, sy + 3, 14, 12);
      ctx.fillStyle = race === 'orc' ? '#6b3b2c' : race === 'elf' ? '#3d7a5a' : '#8f6944';
      ctx.fillRect(sx + 2, sy + 4, 12, 10);
      ctx.fillStyle = trim;
      ctx.fillRect(sx + 1, sy + 3, 14, 3);
      ctx.fillStyle = '#1c140e';
      ctx.fillRect(sx + 6, sy + 9, 4, 5);
      ctx.fillStyle = '#d4d9e2';
      ctx.fillRect(sx + 3, sy + 7, 1, 5);
      ctx.fillRect(sx + 12, sy + 7, 1, 5);
    }
    return;
  }

  if (b === 'depot') {
    // HUGE 2x2 SUPERUNIT STORAGE BUILDING anchored at bottom-right (tx, ty), extending left & up across (tx-1..tx, ty-1..ty)
    const ox = sx - 16;
    const oy = sy - 16;
    const pulse = Math.sin(time * 4 + tx) * 0.5 + 0.5;
    const raceTrim = race === 'elf' ? '#52f2bd' : race === 'dwarf' ? '#f5b041' : race === 'orc' ? '#ff5d42' : ownerColor;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(ox - 1, oy + 26, 34, 7);

    if (era === 5) {
      // Cyberpunk Orbital Mothership Bay (huge titanium gantry + glowing launch rails + energy pylons!)
      ctx.fillStyle = '#0c1220';
      ctx.fillRect(ox, oy + 1, 32, 31);
      ctx.fillStyle = race === 'orc' ? '#2c1922' : race === 'elf' ? '#132e33' : race === 'dwarf' ? '#2b2219' : '#1b2640';
      ctx.fillRect(ox + 1, oy + 2, 30, 29);
      // Launch apron grid
      ctx.fillStyle = '#10182b';
      ctx.fillRect(ox + 4, oy + 11, 24, 17);
      // Glowing rail tracks
      const glow = race === 'orc' ? '#ff4d2e' : race === 'elf' ? '#52f2bd' : '#2ee6ff';
      ctx.fillStyle = glow;
      ctx.fillRect(ox + 6, oy + 13, 2, 14);
      ctx.fillRect(ox + 24, oy + 13, 2, 14);
      ctx.fillStyle = '#ff4ecd';
      ctx.fillRect(ox + 3, oy + 5, 26, 2);
      // Open overhead bay roof
      ctx.fillStyle = race === 'dwarf' ? '#52402b' : '#2d3b5e';
      ctx.fillRect(ox + 1, oy - 3, 30, 8);
      ctx.fillStyle = glow;
      ctx.globalAlpha = 0.35 + pulse * 0.45;
      ctx.fillRect(ox + 10, oy + 13, 12, 12);
      ctx.globalAlpha = 1;
      // Corner energy pylons
      ctx.fillStyle = '#cfd8ea';
      ctx.fillRect(ox + 1, oy - 9, 4, 10);
      ctx.fillRect(ox + 27, oy - 9, 4, 10);
      ctx.fillStyle = pulse > 0.5 ? '#ff4ecd' : glow;
      ctx.fillRect(ox + 2, oy - 11, 2, 3);
      ctx.fillRect(ox + 28, oy - 11, 2, 3);
    } else if (era === 4) {
      // Modern Armored Hangar & Airfield (double-bay steel hangar, tarmac stripes, radar dish!)
      ctx.fillStyle = '#2a303c';
      ctx.fillRect(ox, oy, 32, 32);
      // Asphalt apron with yellow runway guide stripes
      ctx.fillStyle = '#3c4352';
      ctx.fillRect(ox + 1, oy + 18, 30, 13);
      ctx.fillStyle = '#f5c742';
      ctx.fillRect(ox + 7, oy + 20, 2, 9);
      ctx.fillRect(ox + 23, oy + 20, 2, 9);
      ctx.fillRect(ox + 15, oy + 21, 2, 3);
      ctx.fillRect(ox + 15, oy + 26, 2, 3);
      // Twin-bay hangar roof
      ctx.fillStyle = '#1d222b';
      ctx.fillRect(ox, oy - 4, 32, 22);
      ctx.fillStyle = race === 'orc' ? '#5c342e' : race === 'elf' ? '#35665a' : race === 'dwarf' ? '#635d4b' : '#576850';
      ctx.fillRect(ox + 1, oy - 3, 30, 20);
      ctx.fillStyle = race === 'orc' ? '#7d4a42' : race === 'elf' ? '#539484' : race === 'dwarf' ? '#857d64' : '#738a69';
      ctx.fillRect(ox + 1, oy - 3, 30, 5);
      // Race trim stripe
      ctx.fillStyle = raceTrim;
      ctx.fillRect(ox + 1, oy + 4, 30, 2);
      // Open double hangar doors
      ctx.fillStyle = '#11151c';
      ctx.fillRect(ox + 3, oy + 9, 11, 9);
      ctx.fillRect(ox + 18, oy + 9, 11, 9);
      // Roof radar dish + blinking red beacon
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 13, oy - 9, 6, 4);
      ctx.fillRect(ox + 15, oy - 6, 2, 4);
      ctx.fillStyle = pulse > 0.5 ? '#ff4444' : '#661111';
      ctx.fillRect(ox + 28, oy - 6, 2, 2);
    } else if (era === 3) {
      // Industrial Airship Hangar & Mooring Mast
      ctx.fillStyle = '#241b1a';
      ctx.fillRect(ox, oy + 1, 32, 30);
      // Gravel dockyard
      ctx.fillStyle = '#5c544d';
      ctx.fillRect(ox + 1, oy + 19, 30, 12);
      // Curved iron dirigible shed
      ctx.fillStyle = race === 'orc' ? '#5c2c26' : race === 'elf' ? '#3d7061' : race === 'dwarf' ? '#6b4e2f' : '#574a47';
      ctx.fillRect(ox + 1, oy - 4, 26, 23);
      ctx.fillStyle = race === 'dwarf' ? '#d49a3b' : '#858a96';
      ctx.fillRect(ox + 3, oy - 6, 22, 4);
      // Rib arches
      ctx.fillStyle = '#2c2526';
      ctx.fillRect(ox + 7, oy - 4, 1, 22);
      ctx.fillRect(ox + 14, oy - 4, 1, 22);
      ctx.fillRect(ox + 21, oy - 4, 1, 22);
      // Tall open bay door
      ctx.fillStyle = '#141112';
      ctx.fillRect(ox + 5, oy + 7, 18, 12);
      ctx.fillStyle = '#f5a642';
      ctx.fillRect(ox + 6, oy + 8, 2, 2);
      ctx.fillRect(ox + 20, oy + 8, 2, 2);
      // Tall Zeppelin Mooring Mast on right edge
      ctx.fillStyle = '#363b45';
      ctx.fillRect(ox + 28, oy - 12, 3, 31);
      ctx.fillStyle = pulse > 0.5 ? '#ff6a2b' : '#f7d154';
      ctx.fillRect(ox + 28, oy - 14, 3, 3);
    } else if (era === 2) {
      // Medieval Grand Siege Yard & Royal Stable
      ctx.fillStyle = '#3e352d';
      ctx.fillRect(ox, oy + 2, 32, 29);
      // Cobble courtyard
      ctx.fillStyle = '#756f68';
      ctx.fillRect(ox + 1, oy + 17, 30, 14);
      // Timber/stone main siege shed
      ctx.fillStyle = '#232833';
      ctx.fillRect(ox + 1, oy - 2, 30, 19);
      ctx.fillStyle = race === 'orc' ? '#573a32' : race === 'elf' ? '#c9ded2' : race === 'dwarf' ? '#6c7282' : '#969ead';
      ctx.fillRect(ox + 2, oy + 6, 28, 11);
      // Bold slanted roof
      ctx.fillStyle = raceTrim;
      ctx.fillRect(ox, oy - 3, 32, 9);
      ctx.fillStyle = '#e5b84b';
      ctx.fillRect(ox + 12, oy - 1, 8, 2);
      // Wide arched wooden siege doors
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(ox + 5, oy + 9, 9, 8);
      ctx.fillRect(ox + 18, oy + 9, 9, 8);
      // Crane beam & kingdom pennant
      ctx.fillStyle = '#8a5d34';
      ctx.fillRect(ox + 27, oy - 9, 2, 16);
      ctx.fillRect(ox + 20, oy - 9, 8, 2);
      ctx.fillStyle = ownerColor;
      ctx.fillRect(ox + 2, oy - 10, 6, 4);
      ctx.fillStyle = '#e5b84b';
      ctx.fillRect(ox + 1, oy - 11, 1, 8);
    } else if (era === 1) {
      // Bronze Age Chariot Yard & Foundry
      ctx.fillStyle = '#5e4c38';
      ctx.fillRect(ox, oy + 2, 32, 29);
      ctx.fillStyle = '#b59469';
      ctx.fillRect(ox + 2, oy + 18, 28, 12);
      ctx.fillStyle = '#2b2016';
      ctx.fillRect(ox + 1, oy, 30, 18);
      ctx.fillStyle = race === 'orc' ? '#703d2c' : race === 'elf' ? '#3d7a5a' : '#c98842';
      ctx.fillRect(ox + 2, oy + 1, 28, 6);
      ctx.fillStyle = '#d4b48a';
      ctx.fillRect(ox + 3, oy + 7, 4, 11);
      ctx.fillRect(ox + 14, oy + 7, 4, 11);
      ctx.fillRect(ox + 25, oy + 7, 4, 11);
      // Glowing forge pit
      ctx.fillStyle = pulse > 0.5 ? '#ff9933' : '#ff6622';
      ctx.fillRect(ox + 8, oy + 11, 5, 5);
      ctx.fillStyle = '#1f160f';
      ctx.fillRect(ox + 19, oy + 10, 5, 8);
    } else {
      // Paleolithic Mammoth Pen (huge wooden palisade paddock & hide canopy)
      ctx.fillStyle = '#5e4d38';
      ctx.fillRect(ox + 1, oy + 3, 30, 28);
      // Palisade timber fence
      ctx.fillStyle = '#6b4728';
      for (let fx = 0; fx < 32; fx += 4) {
        ctx.fillRect(ox + fx, oy + 2, 2, 6);
        ctx.fillRect(ox + fx, oy + 26, 2, 5);
      }
      ctx.fillRect(ox, oy + 4, 32, 2);
      ctx.fillRect(ox, oy + 28, 32, 2);
      // Hide awning shelter
      ctx.fillStyle = raceTrim;
      ctx.fillRect(ox + 3, oy + 1, 18, 12);
      ctx.fillStyle = '#e8d7bd';
      ctx.fillRect(ox + 5, oy + 3, 14, 8);
      // Horned skull totem
      ctx.fillStyle = '#f2ede2';
      ctx.fillRect(ox + 24, oy + 8, 4, 4);
      ctx.fillRect(ox + 22, oy + 7, 2, 2);
      ctx.fillRect(ox + 28, oy + 7, 2, 2);
    }
    return;
  }

  if (b === 'sam') {
    // Modern & Cyberpunk Anti-Air Battery / Missile Interceptor Turret (race-themed!)
    const sweep = Math.sin(time * 4.2 + tx * 0.7 + ty * 0.5);
    const led = Math.sin(time * 9 + tx + ty) > 0;
    const isCyber = era === 5;
    // Reinforced concrete/armored pad shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(sx + 1, sy + 12, 14, 4);
    ctx.fillStyle = isCyber ? '#141d30' : '#3a424d';
    ctx.fillRect(sx + 1, sy + 3, 14, 11);
    ctx.fillStyle = isCyber ? '#263455' : '#586270';
    ctx.fillRect(sx + 2, sy + 4, 12, 9);

    if (race === 'elf') {
      // Arcane Emerald Aegis Spire / Prism AA Turret
      ctx.fillStyle = '#1b473d';
      ctx.fillRect(sx + 3, sy + 4, 10, 8);
      ctx.fillStyle = isCyber ? '#52f2bd' : '#38d39f';
      ctx.fillRect(sx + 5, sy + 2, 6, 6);
      ctx.fillStyle = '#d9fff3';
      ctx.fillRect(sx + 7, sy - 2, 2, 5);
      // Rotating crystalline focus ring
      ctx.fillStyle = isCyber ? '#2ee6ff' : '#a7f3d0';
      ctx.fillRect(sx + Math.round(7 + sweep * 3), sy, 2, 2);
      ctx.fillStyle = led ? '#64ffd1' : '#0f766e';
      ctx.fillRect(sx + 4, sy + 10, 2, 2);
    } else if (race === 'dwarf') {
      // Heavy Brass Twin-Flak Iron Dome Bunker
      ctx.fillStyle = '#5c4022';
      ctx.fillRect(sx + 2, sy + 4, 12, 8);
      ctx.fillStyle = isCyber ? '#f5c742' : '#c9933b';
      ctx.fillRect(sx + 4, sy + 3, 8, 6);
      // Twin elevated heavy flak barrels
      const tilt = Math.round(sweep * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx + 4 + tilt, sy - 2, 2, 6);
      ctx.fillRect(sx + 9 + tilt, sy - 2, 2, 6);
      ctx.fillStyle = isCyber ? '#38bdf8' : '#f5b041';
      ctx.fillRect(sx + 4 + tilt, sy - 3, 2, 1);
      ctx.fillRect(sx + 9 + tilt, sy - 3, 2, 1);
      ctx.fillStyle = led ? '#ffdf6b' : '#78350f';
      ctx.fillRect(sx + 7, sy + 10, 2, 2);
    } else if (race === 'orc') {
      // Cobbled Rust-Red Quad-Rocket Junk Battery
      ctx.fillStyle = '#4a1d1d';
      ctx.fillRect(sx + 2, sy + 4, 12, 8);
      ctx.fillStyle = '#8a3228';
      ctx.fillRect(sx + 3, sy + 3, 9, 6);
      // Jagged skewed rocket tubes
      ctx.fillStyle = '#2b2220';
      ctx.fillRect(sx + 4, sy, 3, 5);
      ctx.fillRect(sx + 8, sy - 1, 3, 6);
      ctx.fillStyle = '#ff5d5d';
      ctx.fillRect(sx + 5, sy - 1, 1, 2);
      ctx.fillRect(sx + 9, sy - 2, 1, 2);
      ctx.fillStyle = led ? '#ff9933' : '#7f1d1d';
      ctx.fillRect(sx + 3, sy + 10, 2, 2);
    } else {
      // Human Crisp Iron Dome / Patriot Radar + SAM Pod
      ctx.fillStyle = isCyber ? '#1d2b44' : '#4f5d52';
      ctx.fillRect(sx + 3, sy + 4, 10, 8);
      // Rotating radar dish
      const rx = Math.round(sweep * 2.5);
      ctx.fillStyle = isCyber ? '#38bdf8' : '#cbd5e1';
      ctx.fillRect(sx + 2 + Math.max(0, rx), sy + 1, 4, 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(sx + 8, sy, 4, 6);
      // Quad white missile cells angled skyward
      ctx.fillStyle = isCyber ? '#2ee6ff' : '#f8fafc';
      ctx.fillRect(sx + 8, sy - 1, 1, 4);
      ctx.fillRect(sx + 10, sy - 1, 1, 4);
      ctx.fillStyle = led ? '#4ade80' : '#ef4444';
      ctx.fillRect(sx + 4, sy + 10, 2, 2);
    }
    return;
  }

  if (b === 'keep') {
    // Centerpiece Megastructure Landmark (multi-tile tall silhouette!)
    const pulse = Math.sin(time * 3.5 + tx) * 0.5 + 0.5;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(sx - 2, sy + 12, 20, 5);
    if (era === 5) {
      // Multi-level Cyberpunk Sky-Arcology Spire with holographic crown
      ctx.fillStyle = '#101628';
      ctx.fillRect(sx - 2, sy - 14, 20, 29);
      ctx.fillStyle = '#232f52';
      ctx.fillRect(sx - 1, sy - 13, 18, 27);
      ctx.fillStyle = '#ff4ecd';
      ctx.fillRect(sx - 1, sy - 9, 18, 2);
      ctx.fillRect(sx + 1, sy + 2, 14, 2);
      ctx.fillStyle = '#2ee6ff';
      ctx.fillRect(sx + 2, sy - 5, 12, 2);
      ctx.fillRect(sx + 2, sy + 7, 12, 2);
      ctx.fillStyle = `rgba(46, 230, 255, ${0.4 + pulse * 0.5})`;
      ctx.fillRect(sx + 3, sy - 18, 10, 4);
      ctx.fillStyle = '#e8fbff';
      ctx.fillRect(sx + 7, sy - 22, 2, 8);
    } else if (era === 4) {
      // Modern Military Command HQ Bunker + Antenna
      ctx.fillStyle = '#1e242e';
      ctx.fillRect(sx - 1, sy - 6, 18, 21);
      ctx.fillStyle = '#5f6959';
      ctx.fillRect(sx, sy - 5, 16, 19);
      ctx.fillStyle = '#808c78';
      ctx.fillRect(sx, sy - 5, 16, 4);
      ctx.fillStyle = '#d9b543';
      ctx.fillRect(sx + 3, sy + 1, 10, 2);
      ctx.fillStyle = '#ff5252';
      ctx.fillRect(sx + 7, sy - 11, 2, 2);
      ctx.fillStyle = '#cfd8ea';
      ctx.fillRect(sx + 7, sy - 9, 2, 5);
    } else if (era === 3) {
      // Industrial Star-Bastion Iron Foundry Keep
      ctx.fillStyle = '#241817';
      ctx.fillRect(sx - 1, sy - 7, 18, 22);
      ctx.fillStyle = '#733b32';
      ctx.fillRect(sx, sy - 6, 16, 20);
      ctx.fillStyle = '#383d47';
      ctx.fillRect(sx + 2, sy - 12, 4, 8);
      ctx.fillRect(sx + 10, sy - 12, 4, 8);
      ctx.fillStyle = '#f5a642';
      ctx.fillRect(sx + 5, sy + 4, 6, 8);
    } else if (era === 2) {
      // Grand Royal Castle Keep with Twin Turrets & Banners!
      ctx.fillStyle = '#1d222e';
      ctx.fillRect(sx - 2, sy - 10, 20, 25);
      ctx.fillStyle = '#8f98ad';
      ctx.fillRect(sx - 1, sy - 6, 18, 20);
      ctx.fillStyle = '#c4ccde';
      ctx.fillRect(sx - 1, sy - 6, 6, 19);
      // Twin flanking turret spires
      ctx.fillStyle = ownerColor;
      ctx.fillRect(sx - 2, sy - 11, 6, 5);
      ctx.fillRect(sx + 12, sy - 11, 6, 5);
      ctx.fillRect(sx + 4, sy - 13, 8, 7);
      // Gold trim & royal doorway
      ctx.fillStyle = '#f7d154';
      ctx.fillRect(sx + 7, sy - 16, 2, 4);
      ctx.fillRect(sx + 6, sy + 1, 4, 3);
      ctx.fillStyle = '#2d1c12';
      ctx.fillRect(sx + 5, sy + 8, 6, 6);
    } else if (era === 1) {
      // Stepped Bronze Age Ziggurat Apex
      ctx.fillStyle = '#5c3f1c';
      ctx.fillRect(sx - 1, sy - 4, 18, 19);
      ctx.fillStyle = '#b88846';
      ctx.fillRect(sx, sy + 2, 16, 12);
      ctx.fillStyle = '#cfa05b';
      ctx.fillRect(sx + 2, sy - 2, 12, 8);
      ctx.fillStyle = '#e8c484';
      ctx.fillRect(sx + 4, sy - 6, 8, 6);
      ctx.fillStyle = '#f7d154';
      ctx.fillRect(sx + 6, sy - 8, 4, 3);
    } else {
      // Great Stone Henge Sacred Fire Altar
      ctx.fillStyle = `rgba(255, 165, 50, ${0.28 + pulse * 0.25})`;
      ctx.beginPath();
      ctx.arc(sx + 8, sy + 8, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#474e59';
      ctx.fillRect(sx + 1, sy + 2, 14, 12);
      ctx.fillStyle = '#8b94a3';
      ctx.fillRect(sx + 2, sy + 3, 12, 10);
      ctx.fillStyle = '#ff6a1a';
      ctx.fillRect(sx + 6, sy + 6, 4, 4);
      ctx.fillStyle = '#fff0a6';
      ctx.fillRect(sx + 7, sy + 7, 2, 2);
    }
    return;
  }

  // Contact shadow for upright buildings
  ctx.fillStyle = 'rgba(10, 14, 24, 0.36)';
  ctx.fillRect(sx + 1, sy + 13, 15, 4);

  if (b === 'arcology' || (era === 5 && (b === 'skyscraper' || b === 'house'))) {
    // Race-distinct Cyberpunk 2077 mega-tower arcology!
    const pulse = Math.sin(time * 3.5 + tx * 0.8 + ty * 0.6) * 0.5 + 0.5;
    if (race === 'elf') {
      // Bioluminescent white-crystal botanical spire
      ctx.fillStyle = '#0e1f26';
      ctx.fillRect(sx + 2, sy - 11, 12, 26);
      ctx.fillStyle = '#d9ebe6';
      ctx.fillRect(sx + 3, sy - 10, 10, 24);
      ctx.fillStyle = '#4be8b8';
      ctx.globalAlpha = 0.72 + pulse * 0.28;
      ctx.fillRect(sx + 4, sy - 8, 8, 3);
      ctx.fillRect(sx + 2, sy + 1, 12, 2);
      ctx.fillRect(sx + 6, sy - 14, 4, 5);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#28a885';
      ctx.fillRect(sx + 3, sy + 6, 3, 6);
      ctx.fillRect(sx + 10, sy + 4, 3, 8);
      return;
    }
    if (race === 'orc') {
      // Brutalist jagged rusty iron mega-slab with crimson warning neon & scrap dishes
      ctx.fillStyle = '#140c0c';
      ctx.fillRect(sx, sy - 8, 16, 23);
      ctx.fillStyle = '#4a312c';
      ctx.fillRect(sx + 1, sy - 7, 14, 21);
      ctx.fillStyle = '#73382c';
      ctx.fillRect(sx + 1, sy - 5, 6, 18);
      ctx.fillStyle = '#ff4733';
      ctx.globalAlpha = 0.75 + pulse * 0.25;
      ctx.fillRect(sx + 2, sy - 7, 12, 2);
      ctx.fillRect(sx + 12, sy - 2, 2, 11);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f5a642';
      ctx.fillRect(sx + 3, sy + 2, 4, 2);
      ctx.fillRect(sx + 3, sy + 7, 4, 2);
      ctx.fillStyle = '#2e2b2b'; // jagged scrap spikes
      ctx.fillRect(sx + 2, sy - 11, 2, 4);
      ctx.fillRect(sx + 11, sy - 12, 2, 5);
      return;
    }
    if (race === 'dwarf') {
      // Armored bronze-and-slate forge vault megatower
      ctx.fillStyle = '#16141a';
      ctx.fillRect(sx, sy - 7, 16, 22);
      ctx.fillStyle = '#3d414d';
      ctx.fillRect(sx + 1, sy - 6, 14, 20);
      ctx.fillStyle = '#d49a3b';
      ctx.fillRect(sx + 1, sy - 6, 14, 2);
      ctx.fillRect(sx + 1, sy + 4, 14, 2);
      ctx.fillRect(sx + 1, sy - 6, 2, 20);
      ctx.fillRect(sx + 13, sy - 6, 2, 20);
      ctx.fillStyle = '#ff8c2e';
      ctx.globalAlpha = 0.72 + pulse * 0.28;
      ctx.fillRect(sx + 5, sy - 2, 6, 4);
      ctx.fillRect(sx + 5, sy + 8, 6, 3);
      ctx.globalAlpha = 1;
      return;
    }
    const neon = variant === 0 ? '#ff4ecd' : variant === 1 ? '#2ee6ff' : variant === 2 ? '#f7d154' : '#7b61ff';
    ctx.fillStyle = '#090c14';
    ctx.fillRect(sx + 1, sy - 9, 14, 24);
    ctx.fillStyle = '#182036';
    ctx.fillRect(sx + 2, sy - 8, 12, 22);
    ctx.fillStyle = '#243052';
    ctx.fillRect(sx + 3, sy - 7, 6, 20);
    ctx.fillStyle = neon;
    ctx.globalAlpha = 0.78 + pulse * 0.22;
    ctx.fillRect(sx + 2, sy - 8, 12, 2);
    ctx.fillRect(sx + 1, sy + 1, 2, 10);
    ctx.fillRect(sx + 13, sy - 2, 2, 11);
    ctx.fillRect(sx + 5, sy - 4, 6, 2);
    ctx.globalAlpha = 1;
    for (let wy = 0; wy <= 10; wy += 3) {
      ctx.fillStyle = (wy + tx) % 2 === 0 ? '#78f0ff' : '#ff8be0';
      ctx.fillRect(sx + 4, sy + wy, 3, 1);
      ctx.fillRect(sx + 9, sy + wy, 3, 1);
    }
    ctx.fillStyle = neon;
    ctx.fillRect(cx - 1, sy - 12, 2, 4);
    return;
  }

  if (b === 'skyscraper' || (era === 4 && b === 'house')) {
    if (race === 'elf') {
      // Sleek curved emerald-glass botanical tower
      ctx.fillStyle = '#17332c';
      ctx.fillRect(sx + 2, sy - 8, 12, 23);
      ctx.fillStyle = '#e4f0e9';
      ctx.fillRect(sx + 3, sy - 7, 10, 21);
      ctx.fillStyle = '#38d39f';
      ctx.fillRect(sx + 4, sy - 5, 8, 3);
      ctx.fillRect(sx + 4, sy + 2, 8, 3);
      ctx.fillStyle = '#9cf5d2';
      ctx.fillRect(sx + 5, sy + 8, 6, 4);
      return;
    }
    if (race === 'orc') {
      // Riveted red-rust concrete tower block with hazard stripes
      ctx.fillStyle = '#1f1614';
      ctx.fillRect(sx + 1, sy - 6, 14, 21);
      ctx.fillStyle = '#63433b';
      ctx.fillRect(sx + 2, sy - 5, 12, 19);
      ctx.fillStyle = '#c43e2f';
      ctx.fillRect(sx + 2, sy - 5, 12, 3);
      ctx.fillStyle = '#d9b543';
      ctx.fillRect(sx + 2, sy + 11, 4, 2);
      ctx.fillRect(sx + 9, sy + 11, 4, 2);
      ctx.fillStyle = '#ff9d5c';
      ctx.fillRect(sx + 4, sy + 1, 2, 2);
      ctx.fillRect(sx + 10, sy + 1, 2, 2);
      ctx.fillRect(sx + 4, sy + 6, 2, 2);
      ctx.fillRect(sx + 10, sy + 6, 2, 2);
      return;
    }
    if (race === 'dwarf') {
      // Heavy granite & brass skyscraper fortress
      ctx.fillStyle = '#1c1d24';
      ctx.fillRect(sx + 1, sy - 6, 14, 21);
      ctx.fillStyle = '#5c616e';
      ctx.fillRect(sx + 2, sy - 5, 12, 19);
      ctx.fillStyle = '#d49a3b';
      ctx.fillRect(sx + 2, sy - 5, 12, 2);
      ctx.fillRect(sx + 2, sy + 12, 12, 2);
      ctx.fillStyle = '#ffd573';
      ctx.fillRect(sx + 4, sy - 1, 3, 2);
      ctx.fillRect(sx + 9, sy - 1, 3, 2);
      ctx.fillRect(sx + 4, sy + 5, 3, 2);
      ctx.fillRect(sx + 9, sy + 5, 3, 2);
      return;
    }
    ctx.fillStyle = '#1b273b';
    ctx.fillRect(sx + 1, sy - 7, 14, 22);
    ctx.fillStyle = '#406087';
    ctx.fillRect(sx + 2, sy - 6, 12, 20);
    ctx.fillStyle = '#5c85b5';
    ctx.fillRect(sx + 3, sy - 5, 5, 18);
    for (let wy = -3; wy <= 10; wy += 3) {
      ctx.fillStyle = isNight > 0.05 && (wy + tx + ty) % 3 === 0 ? '#ffe599' : '#c7e6ff';
      ctx.fillRect(sx + 4, sy + wy, 2, 2);
      ctx.fillRect(sx + 8, sy + wy, 2, 2);
      ctx.fillRect(sx + 11, sy + wy, 2, 2);
    }
    ctx.fillStyle = ownerColor;
    ctx.fillRect(sx + 2, sy - 6, 12, 2);
    return;
  }

  if (b === 'hall') {
    // Race-distinct Town Hall / Great Hall!
    ctx.fillStyle = '#232838';
    ctx.fillRect(sx, sy - 3, 16, 18);
    ctx.fillStyle = race === 'elf' ? '#eef2e4' : race === 'dwarf' ? '#9ba3b5' : race === 'orc' ? '#704b3e' : '#e0d8c8';
    ctx.fillRect(sx + 1, sy + 2, 14, 12);
    ctx.fillStyle = ownerColor;
    ctx.fillRect(sx + 1, sy - 2, 14, 5);
    ctx.fillRect(sx + 4, sy - 5, 8, 4);
    if (race === 'orc') {
      // Jagged iron horn spires on orc great hall
      ctx.fillStyle = '#e8dfd1';
      ctx.fillRect(sx + 1, sy - 6, 2, 5);
      ctx.fillRect(sx + 13, sy - 6, 2, 5);
    } else if (race === 'elf') {
      ctx.fillStyle = '#63f0c4';
      ctx.fillRect(sx + 7, sy - 9, 2, 5);
    } else if (race === 'dwarf') {
      ctx.fillStyle = '#f5b041';
      ctx.fillRect(sx + 2, sy + 3, 12, 2);
      ctx.fillRect(sx + 6, sy - 6, 4, 2);
    } else {
      ctx.fillStyle = '#f7d154';
      ctx.fillRect(sx + 7, sy - 7, 2, 3);
      ctx.fillRect(sx + 6, sy + 3, 4, 2);
    }
    ctx.fillStyle = '#332419';
    ctx.fillRect(sx + 6, sy + 9, 4, 5);
    ctx.fillStyle = '#f4f1e6';
    ctx.fillRect(sx + 2, sy + 5, 2, 9);
    ctx.fillRect(sx + 12, sy + 5, 2, 9);
    return;
  }

  if (b === 'market') {
    ctx.fillStyle = '#2b1e16';
    ctx.fillRect(sx + 1, sy + 3, 14, 11);
    ctx.fillStyle = '#9c6c41';
    ctx.fillRect(sx + 2, sy + 9, 12, 4);
    const stripe = race === 'elf' ? '#2bb580' : race === 'orc' ? '#b83227' : race === 'dwarf' ? '#d49a3b' : '#e04f4f';
    for (let ax = 1; ax <= 13; ax += 4) {
      ctx.fillStyle = stripe;
      ctx.fillRect(sx + ax, sy + 4, 2, 4);
      ctx.fillStyle = '#f7efe1';
      ctx.fillRect(sx + ax + 2, sy + 4, 2, 4);
    }
    ctx.fillStyle = '#f5c742';
    ctx.fillRect(sx + 3, sy + 9, 2, 2);
    ctx.fillStyle = '#62c95f';
    ctx.fillRect(sx + 7, sy + 9, 2, 2);
    ctx.fillStyle = '#4ea8ff';
    ctx.fillRect(sx + 11, sy + 9, 2, 2);
    return;
  }

  if (b === 'factory') {
    ctx.fillStyle = '#261816';
    ctx.fillRect(sx, sy + 3, 16, 12);
    ctx.fillStyle = race === 'elf' ? '#589c8a' : race === 'dwarf' ? '#635c57' : race === 'orc' ? '#692d26' : '#854538';
    ctx.fillRect(sx + 1, sy + 4, 14, 10);
    ctx.fillStyle = race === 'dwarf' ? '#c4913b' : '#525763';
    ctx.fillRect(sx + 11, sy - 5, 4, 10);
    ctx.fillStyle = '#2e3138';
    ctx.fillRect(sx + 11, sy - 5, 4, 2);
    const drift = (time * 5.5 + tx * 3) % 7;
    ctx.fillStyle = race === 'elf' ? 'rgba(130, 248, 210, 0.55)' : 'rgba(210, 215, 225, 0.58)';
    ctx.fillRect(sx + 12 + Math.round(drift * 0.45), sy - 8 - Math.round(drift * 0.65), 3, 3);
    ctx.fillStyle = race === 'elf' ? '#6cf0c8' : '#ffcb59';
    ctx.fillRect(sx + 3, sy + 8, 2, 3);
    ctx.fillRect(sx + 7, sy + 8, 2, 3);
    return;
  }

  if (b === 'clinic') {
    ctx.fillStyle = '#2a384c';
    ctx.fillRect(sx + 1, sy + 1, 14, 14);
    ctx.fillStyle = race === 'orc' ? '#e8d7ce' : '#f2f7fc';
    ctx.fillRect(sx + 2, sy + 3, 12, 11);
    ctx.fillStyle = race === 'elf' ? '#38d39f' : race === 'dwarf' ? '#d49a3b' : race === 'orc' ? '#cc4d3d' : '#57b8a8';
    ctx.fillRect(sx + 1, sy + 1, 14, 3);
    ctx.fillStyle = '#e53935';
    ctx.fillRect(cx - 1, sy + 5, 2, 6);
    ctx.fillRect(cx - 3, sy + 7, 6, 2);
    return;
  }

  if (b === 'temple') {
    ctx.fillStyle = '#2b2d38';
    ctx.fillRect(sx + 1, sy - 2, 14, 17);
    ctx.fillStyle = race === 'orc' ? '#634139' : race === 'dwarf' ? '#a5acb8' : '#eae4d5';
    ctx.fillRect(sx + 2, sy + 3, 12, 11);
    ctx.fillStyle = ownerColor;
    ctx.fillRect(sx + 2, sy - 1, 12, 4);
    ctx.fillStyle = race === 'elf' ? '#52f2bd' : race === 'orc' ? '#ff6242' : '#f7d154';
    ctx.fillRect(cx - 1, sy - 5, 2, 4);
    ctx.fillStyle = '#4f3a29';
    ctx.fillRect(sx + 6, sy + 9, 4, 5);
    ctx.fillStyle = race === 'elf' ? '#70ffe0' : race === 'orc' ? '#ff8b42' : '#7cd8ff';
    ctx.fillRect(sx + 7, sy + 5, 2, 2);
    return;
  }

  if (b === 'fort') {
    ctx.fillStyle = '#232833';
    ctx.fillRect(sx, sy - 1, 16, 16);
    ctx.fillStyle = race === 'orc' ? '#59332d' : race === 'elf' ? '#c8ded4' : race === 'dwarf' ? '#636978' : '#757d8f';
    ctx.fillRect(sx + 1, sy + 2, 14, 12);
    ctx.fillStyle = race === 'dwarf' ? '#d49a3b' : '#9aa3b8';
    ctx.fillRect(sx + 1, sy - 1, 4, 4);
    ctx.fillRect(sx + 6, sy - 1, 4, 4);
    ctx.fillRect(sx + 11, sy - 1, 4, 4);
    ctx.fillStyle = '#241c17';
    ctx.fillRect(sx + 6, sy + 9, 4, 5);
    ctx.fillStyle = ownerColor;
    ctx.fillRect(sx + 6, sy + 4, 4, 3);
    return;
  }

  // Signature Pokemon Unbound charming 3/4 RPG Cottages & Rowhouses!
  const roofPalette =
    race === 'elf'
      ? ['#1d7d59', '#2bb580', '#63dbab']
      : race === 'dwarf'
        ? ['#784e1e', '#ab7433', '#d99e4e']
        : race === 'orc'
          ? ['#6e221d', '#a1372f', '#d45b4f']
          : variant === 0
            ? ['#8f2c24', '#c94a3d', '#e87966']
            : variant === 1
              ? ['#2a528a', '#3f76c2', '#6ea4eb']
              : era >= 2
                ? ['#8c4327', '#bd5e37', '#de8657']
                : ['#8c6a32', '#c79b4b', '#e6be6a'];
  const wallBase = era === 0 ? '#9e754a' : race === 'dwarf' ? '#a5acb8' : race === 'elf' ? '#f0ecdc' : '#e8dfcd';
  const outline = '#1e212b';

  // Crisp dark RPG outline
  ctx.fillStyle = outline;
  ctx.fillRect(sx, sy + 1, 16, 14);
  // Plaster wall + half-timber beams
  ctx.fillStyle = wallBase;
  ctx.fillRect(sx + 2, sy + 7, 12, 7);
  if (era >= 2) {
    ctx.fillStyle = '#5c412c';
    ctx.fillRect(sx + 2, sy + 7, 1, 7);
    ctx.fillRect(sx + 13, sy + 7, 1, 7);
  }
  // Layered shaded roof tiles
  ctx.fillStyle = roofPalette[0];
  ctx.fillRect(sx + 1, sy + 5, 14, 3);
  ctx.fillStyle = roofPalette[1];
  ctx.fillRect(sx + 1, sy + 3, 14, 3);
  ctx.fillStyle = roofPalette[2];
  ctx.fillRect(sx + 3, sy + 1, 10, 2);
  // Brick chimney
  if (era >= 2 && variant % 2 === 0) {
    ctx.fillStyle = '#63372c';
    ctx.fillRect(sx + 11, sy - 1, 3, 4);
  }
  // Recessed wooden doorway
  ctx.fillStyle = '#4a311f';
  ctx.fillRect(sx + 7, sy + 10, 3, 4);
  ctx.fillStyle = '#f5c742';
  ctx.fillRect(sx + 9, sy + 12, 1, 1);
  // Glowing windows with subtle flower box!
  const winColor = isNight > 0.06 ? '#ffe078' : '#7ac2f5';
  ctx.fillStyle = winColor;
  ctx.fillRect(sx + 3, sy + 9, 2, 2);
  ctx.fillRect(sx + 11, sy + 9, 2, 2);
  ctx.fillStyle = '#ff6b8b';
  if (era >= 2 && race !== 'orc') ctx.fillRect(sx + 3, sy + 11, 2, 1);
}

export function drawCitizen(
  ctx: CanvasRenderingContext2D,
  p: Citizen,
  sx: number,
  sy: number,
  time: number,
  zoom: number
) {
  const bob = Math.abs(Math.sin(time * 7.5 + p.animSeed)) * 1.4;
  const rDef = RACES[p.race];
  const x = Math.round(sx);
  const y = Math.round(sy - bob);

  if (zoom < 0.75) {
    ctx.fillStyle = p.special === 'hero' ? '#f7d154' : p.bannerColor;
    ctx.fillRect(x - 2, y - 5, 4, 5);
    return;
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.fillRect(x - 3, Math.round(sy) + 1, 7, 2);

  // Crisp 1px RPG outline silhouette
  ctx.fillStyle = '#141926';
  ctx.fillRect(x - 3, y - 10, 7, 11);

  // Animated feet
  const stride = Math.sin(time * 8 + p.animSeed) > 0 ? 1 : -1;
  ctx.fillStyle = '#2d231d';
  ctx.fillRect(x - 2, y - 1 + (stride > 0 ? 0 : -1), 2, 2);
  ctx.fillRect(x + 1, y - 1 + (stride > 0 ? -1 : 0), 2, 2);

  // Kingdom tunic / armor
  ctx.fillStyle = p.bannerColor;
  ctx.fillRect(x - 2, y - 5, 5, 4);

  // Head
  ctx.fillStyle = rDef.skinTones[p.id % rDef.skinTones.length];
  ctx.fillRect(x - 2, y - 9, 5, 4);

  // Hair / helm / race silhouettes
  ctx.fillStyle = p.profession === 'soldier' ? '#cbd5e1' : rDef.hairColors[p.id % rDef.hairColors.length];
  ctx.fillRect(x - 2, y - 10, 5, 2);
  if (p.race === 'elf') {
    ctx.fillStyle = rDef.skinTones[p.id % rDef.skinTones.length];
    ctx.fillRect(x - 3, y - 8, 1, 1);
    ctx.fillRect(x + 3, y - 8, 1, 1);
  } else if (p.race === 'dwarf') {
    ctx.fillStyle = rDef.hairColors[p.id % rDef.hairColors.length];
    ctx.fillRect(x - 2, y - 6, 5, 2);
  }

  // Tiny crisp eyes
  if (zoom >= 1.6) {
    ctx.fillStyle = '#10141f';
    ctx.fillRect(x - 1, y - 7, 1, 1);
    ctx.fillRect(x + 1, y - 7, 1, 1);
  }

  // Hero golden crown / General banner / Failure alert / Sickness
  if (p.special === 'hero') {
    ctx.fillStyle = '#f7d154';
    ctx.fillRect(x - 2, y - 13, 5, 2);
    ctx.fillRect(x - 1, y - 14, 1, 1);
    ctx.fillRect(x + 1, y - 14, 1, 1);
  } else if (p.special === 'general') {
    ctx.fillStyle = '#ffdf78';
    ctx.fillRect(x + 4, y - 12, 1, 11);
    ctx.fillStyle = p.bannerColor;
    ctx.fillRect(x + 5, y - 12, 4, 3);
  } else if (p.special === 'failure') {
    ctx.fillStyle = '#ff4d4d';
    ctx.fillRect(x - 1, y - 13, 3, 2);
  } else if (p.sick) {
    ctx.fillStyle = '#84e058';
    ctx.fillRect(x + 2, y - 12, 2, 2);
  }

  // Tiny weapon gleam for fighters
  if (zoom >= 1.1 && (p.profession === 'soldier' || p.profession === 'hero' || p.profession === 'general')) {
    ctx.fillStyle = '#e6eef8';
    ctx.fillRect(x + (p.facing > 0 ? 4 : -4), y - 7, 1, 6);
  }
}

export function drawAnimal(ctx: CanvasRenderingContext2D, a: Animal, sx: number, sy: number, time: number) {
  const bob = Math.abs(Math.sin(time * 5.5 + a.animSeed)) * 1;
  const x = Math.round(sx);
  const y = Math.round(sy - bob);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x - 3, Math.round(sy) + 1, 6, 2);

  if (a.species === 'deer') {
    ctx.fillStyle = '#472f1c';
    ctx.fillRect(x - 4, y - 5, 8, 5);
    ctx.fillStyle = '#b57f4b';
    ctx.fillRect(x - 3, y - 4, 6, 3);
    ctx.fillStyle = '#8f5f34';
    ctx.fillRect(x + (a.facing > 0 ? 2 : -3), y - 6, 2, 3);
    ctx.fillStyle = '#ead9b7';
    ctx.fillRect(x + (a.facing > 0 ? 3 : -4), y - 9, 2, 2);
  } else if (a.species === 'sheep') {
    ctx.fillStyle = '#404552';
    ctx.fillRect(x - 4, y - 5, 8, 5);
    ctx.fillStyle = '#f5f5ef';
    ctx.fillRect(x - 3, y - 4, 6, 4);
    ctx.fillStyle = '#2e2b28';
    ctx.fillRect(x + (a.facing > 0 ? 2 : -3), y - 3, 2, 2);
  } else if (a.species === 'wolf') {
    ctx.fillStyle = '#242933';
    ctx.fillRect(x - 4, y - 4, 8, 4);
    ctx.fillStyle = '#717d8e';
    ctx.fillRect(x - 3, y - 3, 6, 3);
    ctx.fillStyle = '#9aa8ba';
    ctx.fillRect(x + (a.facing > 0 ? 2 : -4), y - 4, 3, 2);
  } else if (a.species === 'boar') {
    ctx.fillStyle = '#2e1e17';
    ctx.fillRect(x - 4, y - 4, 8, 4);
    ctx.fillStyle = '#664536';
    ctx.fillRect(x - 3, y - 3, 6, 3);
    ctx.fillStyle = '#f0e7d5';
    ctx.fillRect(x + (a.facing > 0 ? 3 : -4), y - 2, 1, 1);
  } else {
    ctx.fillStyle = '#261810';
    ctx.fillRect(x - 5, y - 6, 10, 6);
    ctx.fillStyle = '#523624';
    ctx.fillRect(x - 4, y - 5, 8, 5);
    ctx.fillStyle = '#704b33';
    ctx.fillRect(x + (a.facing > 0 ? 2 : -4), y - 6, 3, 3);
  }
}

// ==================== RACE-THEMED WAR DEVICES & SUPER-UNITS ====================
function getRaceVehiclePalette(race: RaceId, fallback: string) {
  if (race === 'orc') return { hull: '#59342c', trim: '#c43e2f', glow: '#ff6e3b', metal: '#3b3330' }; // cobbled rusty iron + spikes
  if (race === 'elf') return { hull: '#d9ede3', trim: '#2bb580', glow: '#64ffd1', metal: '#7ec9b0' }; // sleek white-emerald magic
  if (race === 'dwarf') return { hull: '#5a606e', trim: '#d99e3b', glow: '#ffbf52', metal: '#8f6c2e' }; // heavy brass-riveted ironclad
  return { hull: '#4e5d47', trim: fallback, glow: '#ffe066', metal: '#8a96a8' }; // crisp tactical steel
}

export function drawWarUnit(
  ctx: CanvasRenderingContext2D,
  u: WarUnit,
  sx: number,
  sy: number,
  time: number
) {
  const pal = getRaceVehiclePalette(u.race, u.color);
  const pulse = Math.sin(time * 7 + u.id) * 0.5 + 0.5;
  const hoverOff = u.isAir ? (u.kind === 'megaship' ? -30 : u.kind === 'zeppelin' || u.kind === 'bomber' ? -24 : -18) + Math.sin(time * 3.2 + u.id) * 2.5 : 0;

  // Ground shadow (far below for airships, jets, bombers, and mega motherships!)
  ctx.fillStyle = u.isAir ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.42)';
  const shW = u.kind === 'megaship' ? 32 : u.kind === 'zeppelin' ? 28 : u.kind === 'bomber' ? 22 : u.isSuper ? 16 : 12;
  const shH = u.kind === 'megaship' ? 14 : u.kind === 'zeppelin' ? 9 : 6;
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, shW, shH, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(sx, sy + hoverOff);

  if (u.kind === 'megaship') {
    // COLOSSAL Cyberpunk Orbital Dreadnought / Mega Mothership!
    ctx.rotate(u.heading);
    // Huge outer wing nacelles
    ctx.fillStyle = '#0c101c';
    ctx.fillRect(-30, -18, 56, 36);
    ctx.fillStyle = pal.hull;
    ctx.fillRect(-28, -15, 50, 30);
    // Race-distinct silhouette armor
    if (u.race === 'orc') {
      // Jagged cobbled scrap dreadnought with glowing magma reactors
      ctx.fillStyle = '#2e1d1a';
      ctx.fillRect(-34, -12, 10, 24);
      ctx.fillStyle = '#ff4d2e';
      ctx.fillRect(-26, -12, 4, 24);
      ctx.fillRect(18, -8, 12, 3);
      ctx.fillRect(18, 5, 12, 3);
    } else if (u.race === 'elf') {
      // Crescent arcane star-carrier with glowing crystal aura
      ctx.fillStyle = '#64ffd1';
      ctx.globalAlpha = 0.4 + pulse * 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (u.race === 'dwarf') {
      // Broad gold-armored flying citadel hull
      ctx.fillStyle = '#d99e3b';
      ctx.fillRect(-26, -16, 48, 3);
      ctx.fillRect(-26, 13, 48, 3);
    }
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-18, -10, 34, 20);
    // Glowing core reactor & twin bridge lights
    ctx.fillStyle = pal.glow;
    ctx.globalAlpha = 0.72 + pulse * 0.28;
    ctx.beginPath();
    ctx.arc(2, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(2, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
    // Draw HP bar
    drawUnitBar(ctx, sx, sy + hoverOff - 22, 34, u);
    return;
  }

  if (u.kind === 'zeppelin') {
    // Giant Industrial Dirigible Airship!
    ctx.rotate(u.heading);
    ctx.fillStyle = '#1d1e24';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = u.race === 'orc' ? '#7a3529' : u.race === 'elf' ? '#e6f5ed' : u.race === 'dwarf' ? '#a67b36' : '#c7c2b6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ribs & faction stripe
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-20, -2, 40, 4);
    ctx.fillStyle = pal.metal;
    ctx.fillRect(-10, -9, 2, 18);
    ctx.fillRect(0, -9, 2, 18);
    ctx.fillRect(10, -9, 2, 18);
    // Tail fins
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-27, -7, 6, 14);
    ctx.restore();
    drawUnitBar(ctx, sx, sy + hoverOff - 16, 26, u);
    return;
  }

  if (u.kind === 'bomber' || u.kind === 'jet' || u.kind === 'interceptor') {
    ctx.rotate(u.heading);
    const sz = u.kind === 'bomber' ? 1.55 : 1.0;
    ctx.scale(sz, sz);
    // Swept flying-wing / jet silhouette
    ctx.fillStyle = '#10141f';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-9, -11);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-9, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = u.race === 'elf' ? '#e8faf2' : u.race === 'orc' ? '#63352b' : u.race === 'dwarf' ? '#737885' : '#4a5568';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -9);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 9);
    ctx.closePath();
    ctx.fill();
    // Glowing canopy & twin afterburners!
    ctx.fillStyle = u.kind === 'interceptor' ? pal.glow : '#7cd8ff';
    ctx.fillRect(1, -2, 5, 4);
    ctx.fillStyle = u.kind === 'interceptor' ? '#ff4ecd' : '#ff9933';
    ctx.fillRect(-8 - pulse * 3, -3, 4, 2);
    ctx.fillRect(-8 - pulse * 3, 1, 4, 2);
    ctx.restore();
    return;
  }

  if (u.kind === 'tank' || u.kind === 'hovertank') {
    ctx.rotate(u.heading);
    if (u.kind === 'hovertank') {
      // Glowing anti-grav cushion
      ctx.fillStyle = pal.glow;
      ctx.globalAlpha = 0.35 + pulse * 0.25;
      ctx.fillRect(-11, -8, 22, 16);
      ctx.globalAlpha = 1;
    } else {
      // Heavy steel treads
      ctx.fillStyle = '#181c24';
      ctx.fillRect(-10, -8, 20, 4);
      ctx.fillRect(-10, 4, 20, 4);
    }
    // Armored hull
    ctx.fillStyle = '#11151f';
    ctx.fillRect(-9, -6, 18, 12);
    ctx.fillStyle = pal.hull;
    ctx.fillRect(-8, -5, 16, 10);
    if (u.race === 'orc') {
      // Cobbled red scrap plates + front ram spikes!
      ctx.fillStyle = '#c43e2f';
      ctx.fillRect(-6, -4, 7, 8);
      ctx.fillStyle = '#e8dfd1';
      ctx.fillRect(9, -5, 3, 2);
      ctx.fillRect(9, 3, 3, 2);
    } else if (u.race === 'elf') {
      // Magical emerald rune trim & glowing crystal turret!
      ctx.fillStyle = '#64ffd1';
      ctx.fillRect(-6, -5, 12, 1);
      ctx.fillRect(-6, 4, 12, 1);
    } else if (u.race === 'dwarf') {
      // Gold-riveted reinforced hull
      ctx.fillStyle = '#d99e3b';
      ctx.fillRect(-8, -5, 16, 2);
      ctx.fillRect(-8, 3, 16, 2);
    }
    // Turret & long cannon barrel
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-4, -4, 9, 8);
    ctx.fillStyle = u.kind === 'hovertank' ? pal.glow : '#202633';
    ctx.fillRect(4, -1.5, 10, 3);
    if (u.race === 'elf' && u.kind === 'tank') {
      ctx.fillStyle = '#64ffd1';
      ctx.fillRect(12, -2, 3, 4);
    }
    ctx.restore();
    drawUnitBar(ctx, sx, sy - 11, 18, u);
    return;
  }

  if (u.kind === 'cannon') {
    ctx.rotate(u.heading);
    ctx.fillStyle = '#2d1e14';
    ctx.fillRect(-7, -6, 14, 12);
    ctx.fillStyle = '#6e472c';
    ctx.fillRect(-6, -5, 12, 10);
    ctx.fillStyle = pal.metal;
    ctx.fillRect(-4, -3, 14, 6);
    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(8, -2, 4, 4);
    ctx.restore();
    drawUnitBar(ctx, sx, sy - 10, 14, u);
    return;
  }

  if (u.kind === 'trebuchet' || u.kind === 'siege_tower') {
    const big = u.kind === 'siege_tower';
    ctx.fillStyle = '#21150e';
    ctx.fillRect(big ? -9 : -7, big ? -14 : -9, big ? 18 : 14, big ? 16 : 11);
    ctx.fillStyle = u.race === 'elf' ? '#a6c7b4' : u.race === 'orc' ? '#5e3528' : '#855834';
    ctx.fillRect(big ? -8 : -6, big ? -13 : -8, big ? 16 : 12, big ? 14 : 9);
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-5, big ? -13 : -10, 10, 3);
    ctx.restore();
    drawUnitBar(ctx, sx, sy - (big ? 18 : 13), 16, u);
    return;
  }

  if (u.kind === 'mammoth' || u.kind === 'colossus' || u.kind === 'chariot') {
    const big = u.kind !== 'chariot';
    ctx.fillStyle = u.kind === 'colossus' ? '#b88635' : u.kind === 'mammoth' ? '#5c4132' : pal.trim;
    ctx.fillRect(big ? -9 : -6, big ? -10 : -5, big ? 18 : 12, big ? 12 : 7);
    if (u.kind === 'mammoth') {
      ctx.fillStyle = '#f2ede4'; // huge tusks!
      ctx.fillRect(8, -4, 4, 2);
      ctx.fillRect(8, 0, 4, 2);
    } else if (u.kind === 'colossus') {
      ctx.fillStyle = pal.glow;
      ctx.fillRect(-3, -8, 6, 3);
    }
    ctx.restore();
    drawUnitBar(ctx, sx, sy - 14, 16, u);
    return;
  }

  ctx.restore();
}

function drawUnitBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, u: WarUnit) {
  if (u.hp >= u.maxHp && !u.isSuper) return;
  const pct = Math.max(0, Math.min(1, u.hp / u.maxHp));
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x - w / 2, y, w, 3);
  ctx.fillStyle = u.isSuper ? '#f7d154' : u.color;
  ctx.fillRect(x - w / 2, y, w * pct, 3);
}
