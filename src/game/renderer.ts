import { WorldSimulation } from './simulation';
import { drawAnimal, drawAutotiledRoad, drawBiomeTile, drawBuilding, drawCitizen, drawTree, drawWarUnit } from './sprites';
import { Biome, ERAS, MapOverlay, SelectionTarget, TILE_PX, WORLD_H, WORLD_W } from './types';

export interface Camera {
  x: number; // world tile coord at center
  y: number;
  zoom: number; // multiplier around TILE_PX
}

// Fast cached minimap offscreen canvas so 81,600 tiles render effortlessly
let minimapCacheCanvas: HTMLCanvasElement | null = null;
let minimapCacheCtx: CanvasRenderingContext2D | null = null;
let lastMinimapTime = 0;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  sim: WorldSimulation,
  cam: Camera,
  width: number,
  height: number,
  overlay: MapOverlay,
  selection: SelectionTarget,
  hoverTile: { tx: number; ty: number } | null,
  brushRadius: number,
  showLabels: boolean
) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Deep ocean outer backdrop
  ctx.fillStyle = '#0f315c';
  ctx.fillRect(0, 0, width, height);

  // Screen shake from meteors/quakes/nukes
  const shakeX = sim.screenShake > 0 ? (Math.random() - 0.5) * sim.screenShake : 0;
  const shakeY = sim.screenShake > 0 ? (Math.random() - 0.5) * sim.screenShake : 0;

  const scale = TILE_PX * cam.zoom;
  const offsetX = Math.round(width / 2 - cam.x * scale + shakeX);
  const offsetY = Math.round(height / 2 - cam.y * scale + shakeY);

  ctx.translate(offsetX, offsetY);
  ctx.scale(cam.zoom, cam.zoom);

  // Visible tile window for fast 60fps culling
  const minTX = Math.max(0, Math.floor(cam.x - width / (2 * scale)) - 2);
  const maxTX = Math.min(WORLD_W - 1, Math.ceil(cam.x + width / (2 * scale)) + 2);
  const minTY = Math.max(0, Math.floor(cam.y - height / (2 * scale)) - 2);
  const maxTY = Math.min(WORLD_H - 1, Math.ceil(cam.y + height / (2 * scale)) + 3);

  // Full Pokemon Unbound pixel detail when zoomed in; fast atlas view when zoomed far out
  const detailed = cam.zoom >= 0.56;
  const isNight = Math.max(0, Math.sin(sim.dayPhase * Math.PI * 2 + Math.PI) * 0.22);

  const kingdomMap = new Map(sim.kingdoms.map((k) => [k.id, k]));
  const season = sim.getStats().season;

  // 1) Terrain base pass + autotiled foam + autotiled roads + resources + borders
  for (let ty = minTY; ty <= maxTY; ty++) {
    const rowOff = ty * WORLD_W;
    for (let tx = minTX; tx <= maxTX; tx++) {
      const t = sim.tiles[rowOff + tx];
      const sx = tx * TILE_PX;
      const sy = ty * TILE_PX;

      let coastMask = 0;
      if (detailed && t.biome === Biome.SHALLOW_WATER) {
        const up = ty > 0 ? sim.tiles[rowOff - WORLD_W + tx] : null;
        const dn = ty < WORLD_H - 1 ? sim.tiles[rowOff + WORLD_W + tx] : null;
        const lf = tx > 0 ? sim.tiles[rowOff + tx - 1] : null;
        const rt = tx < WORLD_W - 1 ? sim.tiles[rowOff + tx + 1] : null;
        if (up && up.biome >= Biome.SAND) coastMask |= 1;
        if (rt && rt.biome >= Biome.SAND) coastMask |= 2;
        if (dn && dn.biome >= Biome.SAND) coastMask |= 4;
        if (lf && lf.biome >= Biome.SAND) coastMask |= 8;
      }

      drawBiomeTile(ctx, t.biome, tx, ty, sx, sy, sim.worldTime, coastMask, detailed);

      // Subtle smog haze
      if (t.pollution > 0.14) {
        ctx.fillStyle = `rgba(92, 82, 74, ${Math.min(0.42, t.pollution * 0.45)})`;
        ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
      }

      // Autotiled roads (dirt -> cobblestone -> asphalt -> glowing Cyberpunk circuit!)
      if (t.road && t.building !== 'bridge') {
        const k = t.ownerKingdomId >= 0 ? kingdomMap.get(t.ownerKingdomId) : undefined;
        const era = k ? k.era : 0;
        if (detailed) {
          let rMask = 0;
          const up = ty > 0 ? sim.tiles[rowOff - WORLD_W + tx] : null;
          const dn = ty < WORLD_H - 1 ? sim.tiles[rowOff + WORLD_W + tx] : null;
          const lf = tx > 0 ? sim.tiles[rowOff + tx - 1] : null;
          const rt = tx < WORLD_W - 1 ? sim.tiles[rowOff + tx + 1] : null;
          if (up && up.road) rMask |= 1;
          if (rt && rt.road) rMask |= 2;
          if (dn && dn.road) rMask |= 4;
          if (lf && lf.road) rMask |= 8;
          drawAutotiledRoad(ctx, sx, sy, era, rMask);
        } else {
          ctx.fillStyle = era === 5 ? '#2ee6ff' : era >= 3 ? '#5c6270' : '#b89f72';
          ctx.fillRect(sx + 3, sy + 3, 10, 10);
        }
      }

      // Battle-scarred earth & craters (lingers for decades!)
      if (t.scarYears && t.scarYears > 0) {
        const scarAlpha = Math.min(0.68, (t.scarYears / 26) * 0.62);
        ctx.fillStyle = `rgba(38, 28, 22, ${scarAlpha})`;
        ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
        if (detailed) {
          ctx.fillStyle = `rgba(68, 52, 42, ${scarAlpha * 0.7})`;
          ctx.fillRect(sx + ((tx * 7) % 10), sy + ((ty * 5) % 10), 4, 2);
          ctx.fillRect(sx + ((tx * 3 + ty) % 11), sy + ((ty * 9) % 11), 3, 2);
        }
      }
      if (t.crater) {
        ctx.fillStyle = 'rgba(22, 14, 12, 0.8)';
        ctx.fillRect(sx + 1, sy + 2, 14, 12);
        ctx.fillStyle = 'rgba(66, 48, 38, 0.75)';
        ctx.fillRect(sx + 2, sy + 3, 12, 2);
        ctx.fillStyle = 'rgba(12, 8, 8, 0.9)';
        ctx.fillRect(sx + 4, sy + 5, 8, 6);
      }

      // Resource sparkles
      if (detailed && t.resource !== 'none' && t.building === 'none') {
        if (t.resource === 'berries') {
          ctx.fillStyle = '#245929';
          ctx.fillRect(sx + 4, sy + 7, 7, 5);
          ctx.fillStyle = '#e63946';
          ctx.fillRect(sx + 5, sy + 8, 2, 2);
          ctx.fillRect(sx + 8, sy + 6, 2, 2);
        } else if (t.resource === 'iron') {
          ctx.fillStyle = '#3b4252';
          ctx.fillRect(sx + 4, sy + 7, 6, 5);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(sx + 5, sy + 8, 4, 3);
        } else if (t.resource === 'gold') {
          ctx.fillStyle = '#996f14';
          ctx.fillRect(sx + 4, sy + 6, 6, 6);
          ctx.fillStyle = '#f7d154';
          ctx.fillRect(sx + 5, sy + 7, 4, 4);
        } else if (t.resource === 'crystal') {
          ctx.fillStyle = '#188ba8';
          ctx.fillRect(sx + 5, sy + 4, 6, 8);
          ctx.fillStyle = '#7cf7ff';
          ctx.fillRect(sx + 6, sy + 5, 4, 6);
        }
      }

      // Territory overlay / Map modes
      if (t.ownerKingdomId >= 0) {
        const k = kingdomMap.get(t.ownerKingdomId);
        if (k) {
          if (overlay === 'borders' || overlay === 'none') {
            ctx.fillStyle = k.color;
            ctx.globalAlpha = overlay === 'borders' ? 0.3 : detailed ? 0.08 : 0.24;
            ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
            ctx.globalAlpha = 1;
          } else if (overlay === 'religion') {
            const rel = sim.getReligion(k.religionId);
            ctx.fillStyle = rel ? rel.color : '#64748b';
            ctx.globalAlpha = 0.36;
            ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
            ctx.globalAlpha = 1;
          } else if (overlay === 'era') {
            ctx.fillStyle = ERAS[k.era].accentColor;
            ctx.globalAlpha = 0.36;
            ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
            ctx.globalAlpha = 1;
          } else if (overlay === 'health') {
            const city = sim.cities.find((c) => c.id === t.cityId);
            ctx.fillStyle = city && city.outbreak ? '#84e058' : city && city.healthIndex > 70 ? '#38bdf8' : '#f59e0b';
            ctx.globalAlpha = 0.34;
            ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
            ctx.globalAlpha = 1;
          }

          // Crisp outer kingdom borders!
          const up = ty > 0 ? sim.tiles[rowOff - WORLD_W + tx] : null;
          const dn = ty < WORLD_H - 1 ? sim.tiles[rowOff + WORLD_W + tx] : null;
          const lf = tx > 0 ? sim.tiles[rowOff + tx - 1] : null;
          const rt = tx < WORLD_W - 1 ? sim.tiles[rowOff + tx + 1] : null;
          ctx.fillStyle = k.color;
          const bw = overlay === 'borders' ? 3.2 : detailed ? 2.0 : 3.5;
          if (!up || up.ownerKingdomId !== t.ownerKingdomId) ctx.fillRect(sx, sy, TILE_PX, bw);
          if (!dn || dn.ownerKingdomId !== t.ownerKingdomId) ctx.fillRect(sx, sy + TILE_PX - bw, TILE_PX, bw);
          if (!lf || lf.ownerKingdomId !== t.ownerKingdomId) ctx.fillRect(sx, sy, bw, TILE_PX);
          if (!rt || rt.ownerKingdomId !== t.ownerKingdomId) ctx.fillRect(sx + TILE_PX - bw, sy, bw, TILE_PX);
        }
      }

      // Active fire glow
      if (t.fire > 0.05) {
        const f = 0.45 + Math.sin(sim.worldTime * 14 + tx + ty) * 0.2;
        ctx.fillStyle = `rgba(255, 110, 30, ${f * t.fire})`;
        ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
      }

      // Plague spore haze
      if (t.plagueSpore > 0.1) {
        ctx.fillStyle = `rgba(132, 224, 88, ${t.plagueSpore * 0.28})`;
        ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
      }
    }
  }

  // 2) Depth-sorted Trees & Detailed Buildings row by row
  for (let ty = minTY; ty <= maxTY; ty++) {
    const rowOff = ty * WORLD_W;
    for (let tx = minTX; tx <= maxTX; tx++) {
      const t = sim.tiles[rowOff + tx];
      const sx = tx * TILE_PX;
      const sy = ty * TILE_PX;
      if (t.building !== 'none') {
        const k = t.ownerKingdomId >= 0 ? kingdomMap.get(t.ownerKingdomId) : undefined;
        drawBuilding(
          ctx,
          t.building,
          t.buildingEra,
          t.buildingRace,
          k?.color ?? '#3b82f6',
          sx,
          sy,
          sim.worldTime,
          tx,
          ty,
          t.buildingVariant ?? 0,
          detailed,
          isNight
        );
      } else if (t.tree !== 'none') {
        drawTree(ctx, t.tree, t.treeStage, sx, sy, tx, ty, sim.worldTime, season, detailed);
      }
    }
  }

  // 3) Animals
  if (cam.zoom >= 0.45) {
    for (const a of sim.animals) {
      if (a.x < minTX || a.x > maxTX || a.y < minTY || a.y > maxTY) continue;
      drawAnimal(ctx, a, a.x * TILE_PX, a.y * TILE_PX, sim.worldTime);
    }
  }

  // 4) Citizens, Heroes, Generals & Failures
  if (cam.zoom >= 0.36) {
    for (const p of sim.citizens) {
      if (p.x < minTX || p.x > maxTX || p.y < minTY || p.y > maxTY) continue;
      drawCitizen(ctx, p, p.x * TILE_PX, p.y * TILE_PX, sim.worldTime, cam.zoom);

      if (selection && selection.type === 'citizen' && selection.id === p.id) {
        ctx.strokeStyle = '#f7d154';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x * TILE_PX - 6, p.y * TILE_PX - 14, 12, 16);
      }
    }
  }

  // 4b) Ground War Machines (Mammoths, Chariots, Trebuchets, Cannons, Tanks, Hover Tanks!)
  for (const u of sim.warUnits) {
    if (u.isAir) continue;
    if (u.x < minTX - 2 || u.x > maxTX + 2 || u.y < minTY - 2 || u.y > maxTY + 2) continue;
    if (selection && selection.type === 'warUnit' && selection.id === u.id) {
      const ux = u.x * TILE_PX;
      const uy = u.y * TILE_PX;
      if (u.depotPos) {
        ctx.strokeStyle = 'rgba(247, 209, 84, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(ux, uy);
        ctx.lineTo((u.depotPos.tx - 0.5) * TILE_PX, (u.depotPos.ty - 0.5) * TILE_PX);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const rad = u.isSuper ? 18 : 13;
      ctx.strokeStyle = '#f7d154';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(ux - rad, uy - rad, rad * 2, rad * 2);
    }
    drawWarUnit(ctx, u, u.x * TILE_PX, u.y * TILE_PX, sim.worldTime);
  }

  // 5) Projectiles
  for (const pr of sim.projectiles) {
    ctx.strokeStyle = pr.color;
    ctx.lineWidth = pr.kind === 'plasma' ? 2.6 : pr.kind === 'shell' || pr.kind === 'boulder' ? 3.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(pr.x * TILE_PX, pr.y * TILE_PX);
    ctx.lineTo((pr.x - pr.vx * 0.055) * TILE_PX, (pr.y - pr.vy * 0.055) * TILE_PX);
    ctx.stroke();
  }

  // 5b) Flying War Machines & Giant Super-Units (Zeppelins, Fighter Jets, Bombers, Mega Motherships + Orbital Beams!)
  for (const u of sim.warUnits) {
    if (!u.isAir) continue;
    if (u.x < minTX - 6 || u.x > maxTX + 6 || u.y < minTY - 6 || u.y > maxTY + 6) continue;
    if (u.beamTarget) {
      const bx = u.x * TILE_PX;
      const by = u.y * TILE_PX - 26;
      ctx.strokeStyle = u.race === 'elf' ? '#64ffd1' : u.race === 'orc' ? '#ff4d2e' : '#2ee6ff';
      ctx.lineWidth = 7;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(u.beamTarget.x * TILE_PX, u.beamTarget.y * TILE_PX);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(u.beamTarget.x * TILE_PX, u.beamTarget.y * TILE_PX);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (selection && selection.type === 'warUnit' && selection.id === u.id) {
      const ux = u.x * TILE_PX;
      const uy = u.y * TILE_PX;
      const hoverOff = (u.kind === 'megaship' ? -30 : u.kind === 'zeppelin' || u.kind === 'bomber' ? -24 : -18) + Math.sin(sim.worldTime * 3.2 + u.id) * 2.5;
      if (u.depotPos) {
        ctx.strokeStyle = 'rgba(247, 209, 84, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(ux, uy + hoverOff);
        ctx.lineTo((u.depotPos.tx - 0.5) * TILE_PX, (u.depotPos.ty - 0.5) * TILE_PX);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const rx = u.kind === 'megaship' ? 28 : u.kind === 'zeppelin' ? 24 : u.kind === 'bomber' ? 20 : 15;
      const ry = u.kind === 'megaship' ? 16 : 13;
      ctx.strokeStyle = '#f7d154';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(ux - rx, uy + hoverOff - ry, rx * 2, ry * 2);
    }
    drawWarUnit(ctx, u, u.x * TILE_PX, u.y * TILE_PX, sim.worldTime);
  }

  // 5c) Ballistic Arcing Missiles (ICBM / Cruise / Plasma Volleys with glowing high parabolic arcs!)
  for (const m of sim.missiles) {
    if (m.progress < 0) continue;
    const p = Math.min(1, m.progress);
    const gx = (m.startX + (m.targetX - m.startX) * p) * TILE_PX;
    const gy = (m.startY + (m.targetY - m.startY) * p) * TILE_PX;
    const altPx = Math.sin(p * Math.PI) * m.arcHeight;
    const mx = gx;
    const my = gy - altPx;

    // Ground shadow tracking straight beneath missile
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    const isNuke = m.kind === 'nuke';
    // Pulsing target warning reticle as missile nears impact
    if (p > 0.35 || isNuke) {
      const pulse = Math.sin(sim.worldTime * (isNuke ? 22 : 18) + m.id) * 0.5 + 0.5;
      const rad = (1 - p) * (isNuke ? 52 : 26) + (isNuke ? 12 : 5);
      ctx.strokeStyle = isNuke ? '#ff2a2a' : m.kind === 'plasma' ? m.color : '#ff4d2e';
      ctx.globalAlpha = isNuke ? 0.55 + pulse * 0.35 : 0.25 + p * 0.55;
      ctx.lineWidth = isNuke ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.arc(m.targetX * TILE_PX, m.targetY * TILE_PX, rad, 0, Math.PI * 2);
      ctx.stroke();
      if (isNuke) {
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(m.targetX * TILE_PX, m.targetY * TILE_PX, rad * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (pulse > 0.4) {
        ctx.beginPath();
        ctx.arc(m.targetX * TILE_PX, m.targetY * TILE_PX, isNuke ? 6 : 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Thick glowing curved parabolic contrail ribbon
    if (m.trail.length > 1) {
      for (let i = 1; i < m.trail.length; i++) {
        const a = m.trail[i - 1];
        const b = m.trail[i];
        const frac = i / m.trail.length;
        ctx.strokeStyle = isNuke
          ? (frac > 0.65 ? '#ff5e36' : '#fef08a')
          : m.kind === 'plasma'
            ? m.color
            : frac > 0.65
              ? '#ffaa44'
              : '#e2e8f0';
        ctx.globalAlpha = frac * (isNuke ? 0.96 : m.kind === 'plasma' ? 0.92 : 0.72);
        ctx.lineWidth = (isNuke ? 2.2 : 1.0) + frac * (isNuke ? 5.2 : m.kind === 'plasma' ? 3.2 : 2.6);
        ctx.beginPath();
        ctx.moveTo(a.x * TILE_PX, a.y * TILE_PX - a.py);
        ctx.lineTo(b.x * TILE_PX, b.y * TILE_PX - b.py);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Oriented warhead body + blazing thruster flare
    const prev = m.trail.length >= 2 ? m.trail[m.trail.length - 2] : { x: m.startX, y: m.startY, py: 0 };
    const ang = Math.atan2(my - (prev.y * TILE_PX - prev.py), mx - prev.x * TILE_PX);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(ang);
    // Glow halo
    ctx.fillStyle = isNuke ? '#ff2a2a' : m.color;
    ctx.globalAlpha = isNuke ? 0.55 : 0.4;
    ctx.beginPath();
    ctx.arc(-2, 0, isNuke ? 12 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (isNuke) {
      // Oversized strategic ICBM silhouette + warning band
      ctx.fillStyle = '#fff59d';
      ctx.fillRect(-13, -2.8, 8, 5.6);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-5, -3.2, 11.5, 6.4);
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, -3.2, 2.5, 6.4);
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(5.5, -2.6, 5.5, 5.2);
    } else {
      // Exhaust flame
      ctx.fillStyle = m.kind === 'plasma' ? '#e0fbff' : '#ffe066';
      ctx.fillRect(-7, -1.3, 4.5, 2.6);
      // Missile hull
      ctx.fillStyle = m.kind === 'plasma' ? m.color : '#f1f5f9';
      ctx.fillRect(-2.5, -1.6, 6.5, 3.2);
      ctx.fillStyle = m.kind === 'plasma' ? '#ffffff' : '#ff3b30';
      ctx.fillRect(3.5, -1.2, 2.5, 2.4);
    }
    ctx.restore();
  }

  // 5d) Anti-Air SAM / Flak Interceptor Tracer Streaks
  for (const sh of sim.aaShots) {
    const a = Math.max(0, sh.life / sh.maxLife);
    const sx0 = sh.x0 * TILE_PX;
    const sy0 = sh.y0 * TILE_PX;
    const sx1 = sh.x1 * TILE_PX;
    const sy1 = sh.y1 * TILE_PX;
    ctx.strokeStyle = sh.color;
    ctx.globalAlpha = a * 0.92;
    ctx.lineWidth = sh.intercepted ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx1, sy1);
    ctx.stroke();

    // Inner white core tracer
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = a * 0.7;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(sx0 + (sx1 - sx0) * 0.35, sy0 + (sy1 - sy0) * 0.35);
    ctx.lineTo(sx1, sy1);
    ctx.stroke();

    // Mid-air flak burst puff at target point
    ctx.fillStyle = sh.intercepted ? '#fff7c2' : '#ffaa66';
    ctx.globalAlpha = a * 0.9;
    ctx.beginPath();
    ctx.arc(sx1, sy1, sh.intercepted ? 5.5 * (1.2 - a * 0.4) : 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 6) Flying Cyberpunk 2077 Spinner AVs with headlights
  for (const v of sim.vehicles) {
    const vx = v.x * TILE_PX;
    const vy = v.y * TILE_PX;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(vx - 3, vy + 7, 6, 2);
    ctx.fillStyle = '#182033';
    ctx.fillRect(vx - 5, vy - 2, 10, 4);
    ctx.fillStyle = v.color;
    ctx.fillRect(vx - 5, vy - 1, 3, 2);
    ctx.fillRect(vx + 2, vy - 1, 3, 2);
  }

  // 6b) Live Trade Caravans & golden trade route overlay
  if (overlay === 'trade') {
    ctx.strokeStyle = 'rgba(247, 209, 84, 0.58)';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([4, 4]);
    for (const cv of sim.caravans) {
      ctx.beginPath();
      ctx.moveTo(cv.x * TILE_PX, cv.y * TILE_PX);
      ctx.lineTo(cv.tx * TILE_PX, cv.ty * TILE_PX);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Allied capital links
    ctx.strokeStyle = 'rgba(92, 224, 168, 0.55)';
    ctx.lineWidth = 2.2;
    for (const k of sim.kingdoms) {
      if (!k.alive) continue;
      const kc = sim.cities.find((c) => c.id === k.capitalCityId);
      if (!kc) continue;
      for (const allyId of k.allies) {
        if (allyId <= k.id) continue;
        const a = sim.kingdoms.find((kk) => kk.id === allyId && kk.alive);
        const ac = a ? sim.cities.find((c) => c.id === a.capitalCityId) : null;
        if (ac) {
          ctx.beginPath();
          ctx.moveTo(kc.x * TILE_PX, kc.y * TILE_PX);
          ctx.lineTo(ac.x * TILE_PX, ac.y * TILE_PX);
          ctx.stroke();
        }
      }
    }
  }
  for (const cv of sim.caravans) {
    const cx = Math.round(cv.x * TILE_PX);
    const cy = Math.round(cv.y * TILE_PX);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(cx - 4, cy + 2, 9, 2);
    ctx.fillStyle = '#2e1d12';
    ctx.fillRect(cx - 4, cy - 4, 8, 6);
    ctx.fillStyle = '#f2e8d5';
    ctx.fillRect(cx - 3, cy - 3, 6, 4);
    ctx.fillStyle = cv.color;
    ctx.fillRect(cx - 1, cy - 2, 2, 2);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(cx - 3, cy + 1, 2, 2);
    ctx.fillRect(cx + 1, cy + 1, 2, 2);
  }

  // 7) Tornadoes
  for (const tor of sim.tornadoes) {
    const tx = tor.x * TILE_PX;
    const ty = tor.y * TILE_PX;
    for (let ring = 0; ring < 7; ring++) {
      const r = 4 + ring * 2.8;
      const ox = Math.sin(tor.phase + ring * 0.9) * (ring * 1.1);
      ctx.strokeStyle = `rgba(210, 224, 248, ${0.4 + ring * 0.07})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(tx + ox, ty - ring * 4, r, r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 8) Lightning Bolts
  for (const b of sim.bolts) {
    ctx.strokeStyle = `rgba(220, 248, 255, ${b.life * 4})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    b.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x * TILE_PX, pt.y * TILE_PX);
      else ctx.lineTo(pt.x * TILE_PX, pt.y * TILE_PX);
    });
    ctx.stroke();
  }

  // 9) Falling Meteors / Nukes
  for (const m of sim.meteors) {
    const curX = (m.x + (m.targetX - m.x) * m.progress) * TILE_PX;
    const curY = (m.y + (m.targetY - m.y) * m.progress) * TILE_PX;
    ctx.fillStyle = m.isNuke ? 'rgba(130, 240, 255, 0.3)' : 'rgba(255, 90, 30, 0.35)';
    ctx.beginPath();
    ctx.arc(m.targetX * TILE_PX, m.targetY * TILE_PX, m.progress * m.power * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = m.isNuke ? '#a7f3ff' : '#ff7b29';
    ctx.beginPath();
    ctx.arc(curX, curY, m.isNuke ? 7 : 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 10) Ambient Birds
  ctx.fillStyle = '#f8fafc';
  for (const b of sim.birds) {
    if (b.x < minTX || b.x > maxTX || b.y < minTY || b.y > maxTY) continue;
    const bx = b.x * TILE_PX;
    const by = b.y * TILE_PX;
    const flap = Math.sin(b.phase) > 0 ? -1 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(bx - 1, by + 10, 3, 1);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx - 2, by + flap, 2, 1);
    ctx.fillRect(bx, by, 1, 1);
    ctx.fillRect(bx + 1, by + flap, 2, 1);
  }

  // 11) Particles & floating text
  for (const pt of sim.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x * TILE_PX, pt.y * TILE_PX, pt.size * (1.2 - alpha), 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'text' && pt.text) {
      ctx.font = 'bold 7px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0e1422';
      ctx.fillText(pt.text, pt.x * TILE_PX + 1, pt.y * TILE_PX + 1);
      ctx.fillStyle = pt.color;
      ctx.fillText(pt.text, pt.x * TILE_PX, pt.y * TILE_PX);
    } else if (pt.kind === 'rain') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pt.x * TILE_PX, pt.y * TILE_PX);
      ctx.lineTo(pt.x * TILE_PX - 2, pt.y * TILE_PX + 6);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x * TILE_PX - pt.size / 2, pt.y * TILE_PX - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  // 11b) Megastructure Siege Wall Health Bars (only when damaged or under siege)
  for (const m of sim.megastructures) {
    if (m.wallHp < m.maxWallHp) {
      const mx = m.x * TILE_PX;
      const my = (m.y - m.radius - 0.9) * TILE_PX;
      const bw = 46;
      const pct = Math.max(0, Math.min(1, m.wallHp / m.maxWallHp));
      ctx.fillStyle = 'rgba(14, 20, 34, 0.85)';
      ctx.fillRect(mx - bw / 2 - 1, my - 3, bw + 2, 6);
      ctx.fillStyle = pct > 0.5 ? '#5ce0a8' : pct > 0.25 ? '#f5b041' : '#ff5d5d';
      ctx.fillRect(mx - bw / 2, my - 2, bw * pct, 4);
    }
  }

  // 12) Organized Formation Armies: banners, morale bars, & tactic arrows
  for (const army of sim.armies) {
    const ax = army.x * TILE_PX;
    const ay = army.y * TILE_PX;
    const tx = army.targetX * TILE_PX;
    const ty = army.targetY * TILE_PX;

    // March/Attack vector arrow on tactics overlay or when zoomed in
    if (overlay === 'tactics' || cam.zoom >= 0.65) {
      ctx.strokeStyle = army.state === 'retreat' ? 'rgba(248, 250, 252, 0.5)' : army.color;
      ctx.globalAlpha = overlay === 'tactics' ? 0.68 : 0.32;
      ctx.lineWidth = overlay === 'tactics' ? 2.2 : 1.3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Crisp formation footprint box rotated along heading!
    if (overlay === 'tactics' || cam.zoom >= 0.72) {
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(army.heading);
      ctx.strokeStyle = army.state === 'retreat' ? '#e2e8f0' : army.color;
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = 0.55;
      const fw = army.formation === 'skirmish' ? 22 : army.formation === 'wedge' ? 24 : 20;
      const fh = army.formation === 'line' ? 38 : army.formation === 'skirmish' ? 44 : 28;
      ctx.strokeRect(-fw * 0.55, -fh * 0.5, fw, fh);
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // Fluttering Army Banner & Morale bar
    const poleY = ay - 14;
    ctx.fillStyle = '#0e1422';
    ctx.fillRect(ax - 1, poleY - 12, 2, 16);
    const wave = Math.sin(sim.worldTime * 8 + army.id) * 1.4;
    ctx.fillStyle = army.state === 'retreat' ? '#e2e8f0' : army.color;
    ctx.fillRect(ax + 1, poleY - 12, 12 + wave, 7);
    ctx.strokeStyle = '#141926';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(ax + 1, poleY - 12, 12 + wave, 7);
    // Tiny morale strip under banner
    const mpct = Math.max(0, Math.min(1, army.morale / army.maxMorale));
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(ax - 8, poleY - 3, 18, 3);
    ctx.fillStyle = mpct > 0.5 ? '#5ce0a8' : mpct > 0.25 ? '#f7d154' : '#ff5d5d';
    ctx.fillRect(ax - 8, poleY - 3, 18 * mpct, 3);
    // Formation badge text when zoomed in or tactics view
    if (overlay === 'tactics' || cam.zoom >= 0.9) {
      ctx.font = 'bold 5.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0b101d';
      ctx.fillText(
        `${army.formation.slice(0, 3).toUpperCase()}·${army.memberIds.length}`,
        ax + 1,
        poleY - 14
      );
      ctx.fillStyle = army.state === 'retreat' ? '#ffd6d6' : '#fff4cc';
      ctx.fillText(
        `${army.formation.slice(0, 3).toUpperCase()}·${army.memberIds.length}`,
        ax,
        poleY - 15
      );
    }
  }

  // 12b) War Tactics Frontline Arrows
  if (overlay === 'tactics' || sim.wars.length > 0) {
    for (const w of sim.wars) {
      const a = kingdomMap.get(w.attackerId);
      const d = kingdomMap.get(w.defenderId);
      if (!a || !d) continue;
      if (overlay === 'tactics') {
        const ac = sim.cities.find((c) => c.id === a.capitalCityId);
        const dc = sim.cities.find((c) => c.id === d.capitalCityId);
        if (ac && dc) {
          ctx.strokeStyle = a.color;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(ac.x * TILE_PX, ac.y * TILE_PX);
          ctx.lineTo(w.frontX * TILE_PX, w.frontY * TILE_PX);
          ctx.stroke();
          ctx.strokeStyle = d.color;
          ctx.beginPath();
          ctx.moveTo(dc.x * TILE_PX, dc.y * TILE_PX);
          ctx.lineTo(w.frontX * TILE_PX, w.frontY * TILE_PX);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      const fx = w.frontX * TILE_PX;
      const fy = w.frontY * TILE_PX;
      ctx.fillStyle = 'rgba(20, 12, 18, 0.85)';
      ctx.fillRect(fx - 7, fy - 7, 14, 14);
      ctx.strokeStyle = '#ff5d5d';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(fx - 7, fy - 7, 14, 14);
      ctx.fillStyle = '#fff1b8';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('X', fx, fy + 3);
    }
  }

  // 13) Brush cursor preview
  if (hoverTile && brushRadius >= 0) {
    ctx.strokeStyle = 'rgba(255, 240, 184, 0.92)';
    ctx.lineWidth = 1.3 / Math.max(0.5, cam.zoom * 0.7);
    const r = Math.max(0.5, brushRadius) * TILE_PX;
    ctx.beginPath();
    ctx.arc((hoverTile.tx + 0.5) * TILE_PX, (hoverTile.ty + 0.5) * TILE_PX, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // 14) City & Country Nameplates in screen space
  if (showLabels) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const c of sim.cities) {
      // At ultra-far zoom show capitals only so map stays clean & readable
      if (cam.zoom < 0.42 && !c.isCapital) continue;
      const k = kingdomMap.get(c.kingdomId);
      if (!k) continue;
      const px = offsetX + c.x * scale;
      const py = offsetY + (c.y - 1.45) * scale;
      if (px < -100 || px > width + 100 || py < -60 || py > height + 60) continue;

      const mega = c.hasMegastructure ? sim.megastructures.find((m) => m.cityId === c.id) : null;
      const megaTag =
        mega?.kind === 'castle'
          ? 'Castle'
          : mega?.kind === 'base'
            ? 'Base'
            : mega?.kind === 'megacity'
              ? 'Mega-City'
              : mega?.kind === 'bastion'
                ? 'Bastion'
                : mega?.kind === 'ziggurat'
                  ? 'Citadel'
                  : mega?.kind === 'henge'
                    ? 'Henge'
                    : null;
      const label = `${c.isCapital ? '★ ' : ''}${c.name}`;
      const sub = `${Math.round(c.popTotal)} · ${ERAS[k.era].shortName}${megaTag ? ` · ${megaTag}` : ''}`;
      ctx.font = c.isCapital ? '700 10px "Silkscreen", monospace' : '400 9px "Silkscreen", monospace';
      const w1 = ctx.measureText(label).width;
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      const w2 = ctx.measureText(sub).width;
      const boxW = Math.max(w1 + 14, w2 + 14, 68);
      ctx.font = c.isCapital ? '700 10px "Silkscreen", monospace' : '400 9px "Silkscreen", monospace';

      const isSel = selection && ((selection.type === 'city' && selection.id === c.id) || (selection.type === 'kingdom' && selection.id === k.id));

      ctx.fillStyle = isSel ? 'rgba(229, 184, 75, 0.95)' : 'rgba(14, 20, 34, 0.84)';
      ctx.fillRect(px - boxW / 2, py - 24, boxW, 22);
      ctx.strokeStyle = isSel ? '#fff0b8' : k.color;
      ctx.lineWidth = isSel ? 2 : 1.5;
      ctx.strokeRect(px - boxW / 2, py - 24, boxW, 22);

      ctx.fillStyle = isSel ? '#141b2d' : '#f4f1e6';
      ctx.fillText(label, px, py - 14);
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = isSel ? '#26324d' : ERAS[k.era].accentColor;
      ctx.fillText(sub, px, py - 5);
    }
    ctx.restore();
  }

  // 15) Gentle golden-hour / twilight color grade
  if (isNight > 0.01) {
    ctx.fillStyle = `rgba(18, 28, 62, ${isNight * 0.7})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 16) Nuclear/Meteor flash
  if (sim.flashAlpha > 0.01) {
    ctx.fillStyle = `rgba(255, 248, 220, ${sim.flashAlpha})`;
    ctx.fillRect(0, 0, width, height);
  }
}

export function renderMinimap(
  ctx: CanvasRenderingContext2D,
  sim: WorldSimulation,
  cam: Camera,
  viewW: number,
  viewH: number,
  mmW: number,
  mmH: number
) {
  if (!minimapCacheCanvas) {
    minimapCacheCanvas = document.createElement('canvas');
    minimapCacheCanvas.width = WORLD_W;
    minimapCacheCanvas.height = WORLD_H;
    minimapCacheCtx = minimapCacheCanvas.getContext('2d');
  }

  const now = performance.now();
  if (minimapCacheCtx && (sim.minimapDirty || now - lastMinimapTime > 1800)) {
    lastMinimapTime = now;
    sim.minimapDirty = false;
    const img = minimapCacheCtx.createImageData(WORLD_W, WORLD_H);
    const data = img.data;
    const kingdomRgb = new Map<number, [number, number, number]>();
    for (const k of sim.kingdoms) kingdomRgb.set(k.id, hexToRgb(k.color));

    for (let i = 0; i < sim.tiles.length; i++) {
      const t = sim.tiles[i];
      let r = 20, g = 62, b = 115;
      if (t.ownerKingdomId >= 0) {
        const rgb = kingdomRgb.get(t.ownerKingdomId);
        if (rgb) {
          r = rgb[0];
          g = rgb[1];
          b = rgb[2];
        }
      } else if (t.biome === Biome.SHALLOW_WATER) { r = 36; g = 133; b = 189; }
      else if (t.biome === Biome.SAND) { r = 232; g = 209; b = 138; }
      else if (t.biome === Biome.PLAINS) { r = 88; g = 179; b = 76; }
      else if (t.biome === Biome.FOREST_FLOOR) { r = 46; g = 122; b = 54; }
      else if (t.biome === Biome.HILLS) { r = 133; g = 148; b = 76; }
      else if (t.biome === Biome.MOUNTAIN) { r = 116; g = 124; b = 145; }
      else if (t.biome === Biome.SNOW) { r = 228; g = 237; b = 245; }
      else if (t.biome === Biome.DESERT) { r = 220; g = 166; b = 84; }
      else if (t.biome === Biome.SWAMP) { r = 67; g = 105; b = 84; }
      else if (t.biome === Biome.WASTELAND) { r = 82; g = 69; b = 67; }

      const p = i * 4;
      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = 255;
    }
    minimapCacheCtx.putImageData(img, 0, 0);
  }

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, mmW, mmH);
  if (minimapCacheCanvas) ctx.drawImage(minimapCacheCanvas, 0, 0, mmW, mmH);

  const tw = mmW / WORLD_W;
  const th = mmH / WORLD_H;

  // City dots
  for (const c of sim.cities) {
    ctx.fillStyle = c.isCapital ? '#fff4b8' : '#ffffff';
    const sz = c.isCapital ? 3 : 2;
    ctx.fillRect(c.x * tw - sz / 2, c.y * th - sz / 2, sz, sz);
  }

  // Active war beacons
  for (const w of sim.wars) {
    ctx.fillStyle = '#ff3b3b';
    ctx.fillRect(w.frontX * tw - 2, w.frontY * th - 2, 4, 4);
  }

  // Camera viewport box
  const scale = TILE_PX * cam.zoom;
  const visTilesW = viewW / scale;
  const visTilesH = viewH / scale;
  ctx.strokeStyle = '#f4f1e6';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    (cam.x - visTilesW / 2) * tw,
    (cam.y - visTilesH / 2) * th,
    visTilesW * tw,
    visTilesH * th
  );
}
