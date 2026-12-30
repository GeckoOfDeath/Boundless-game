import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChroniclePanel } from './components/ChroniclePanel';
import { HudBar } from './components/HudBar';
import { InspectorPanel } from './components/InspectorPanel';
import { NewsModal } from './components/NewsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { ToolDock } from './components/ToolDock';
import { WorldModal } from './components/WorldModal';
import { sound } from './game/audio';
import { Camera, renderMinimap, renderWorld } from './game/renderer';
import { WorldSimulation } from './game/simulation';
import {
  Biome,
  MapOverlay,
  SelectionTarget,
  TILE_PX,
  ToolCategory,
  ToolId,
  WORLD_H,
  WORLD_W,
  WorldPreset,
  WorldStats,
} from './game/types';

const MM_W = 168;
const MM_H = 118;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<WorldSimulation | null>(null);
  const camRef = useRef<Camera>({ x: WORLD_W / 2, y: WORLD_H / 2, zoom: 1.0 });
  const keysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef<{
    active: boolean;
    mode: 'pan' | 'paint';
    lastX: number;
    lastY: number;
    paintAccum: number;
  }>({ active: false, mode: 'pan', lastX: 0, lastY: 0, paintAccum: 0 });
  const hoverTileRef = useRef<{ tx: number; ty: number } | null>(null);
  const minimapDragRef = useRef(false);

  if (!simRef.current) {
    simRef.current = new WorldSimulation('continents');
    const c0 = simRef.current.cities[0];
    if (c0) {
      camRef.current = { x: c0.x, y: c0.y, zoom: 1.05 };
    }
  }

  const [started, setStarted] = useState(false);
  const [preset, setPreset] = useState<WorldPreset>('continents');
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [overlay, setOverlay] = useState<MapOverlay>('none');
  const [showLabels, setShowLabels] = useState(true);
  const [muted, setMuted] = useState(false);
  const [category, setCategory] = useState<ToolCategory>('view');
  const [activeTool, setActiveTool] = useState<ToolId>('inspect');
  const [brushRadius, setBrushRadius] = useState(2);
  const [selection, setSelection] = useState<SelectionTarget>(null);
  const [following, setFollowing] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [warFirstKingdomId, setWarFirstKingdomId] = useState<number | null>(null);
  const [allyFirstKingdomId, setAllyFirstKingdomId] = useState<number | null>(null);
  const [annexFirstKingdomId, setAnnexFirstKingdomId] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [stats, setStats] = useState<WorldStats>(() => simRef.current!.getStats());
  const [, forceTick] = useState(0);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;
  const labelsRef = useRef(showLabels);
  labelsRef.current = showLabels;
  const selRef = useRef(selection);
  selRef.current = selection;
  const followRef = useRef(following);
  followRef.current = following;
  const brushRef = useRef(brushRadius);
  brushRef.current = brushRadius;
  const toolRef = useRef(activeTool);
  toolRef.current = activeTool;

  const clampCamera = useCallback(() => {
    const c = camRef.current;
    c.zoom = Math.max(0.22, Math.min(4.2, c.zoom));
    c.x = Math.max(4, Math.min(WORLD_W - 4, c.x));
    c.y = Math.max(4, Math.min(WORLD_H - 4, c.y));
  }, []);

  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: WORLD_W / 2, y: WORLD_H / 2, tx: 0, ty: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = camRef.current;
    const scale = TILE_PX * cam.zoom;
    const x = cam.x + (sx - rect.width / 2) / scale;
    const y = cam.y + (sy - rect.height / 2) / scale;
    return { x, y, tx: Math.floor(x), ty: Math.floor(y) };
  }, []);

  const jumpTo = useCallback(
    (x: number, y: number, zoom?: number) => {
      camRef.current.x = x;
      camRef.current.y = y;
      if (zoom !== undefined) camRef.current.zoom = zoom;
      clampCamera();
    },
    [clampCamera]
  );

  const applyTool = useCallback(
    (wx: number, wy: number, isClick: boolean) => {
      const sim = simRef.current;
      if (!sim) return;
      const tool = toolRef.current;
      const r = brushRef.current;

      if (tool === 'inspect' && isClick) {
        // Pick flying/ground war units & superunits first (accounting for airborne hover height!)
        let found: SelectionTarget = null;
        let bestU = 2.4;
        for (const u of sim.warUnits) {
          const hoverTiles = u.isAir
            ? (u.kind === 'megaship' ? -30 : u.kind === 'zeppelin' || u.kind === 'bomber' ? -24 : -18) / TILE_PX
            : 0;
          const d = Math.hypot(u.x - wx, u.y + hoverTiles - wy);
          const pickRad = u.kind === 'megaship' ? 2.5 : u.isSuper ? 2.0 : 1.5;
          if (d < pickRad && d < bestU) {
            bestU = d;
            found = { type: 'warUnit', id: u.id };
          }
        }
        // Pick nearest citizen/hero/failure if no war unit hit
        if (!found) {
          let bestD = 1.3;
          for (const p of sim.citizens) {
            const d = Math.hypot(p.x - wx, p.y - wy);
            if (d < bestD) {
              bestD = d;
              found = { type: 'citizen', id: p.id };
            }
          }
        }
        if (!found) {
          let bestA = 1.2;
          for (const a of sim.animals) {
            const d = Math.hypot(a.x - wx, a.y - wy);
            if (d < bestA) {
              bestA = d;
              found = { type: 'animal', id: a.id };
            }
          }
        }
        if (!found) {
          const city = sim.findNearestCity(wx, wy, (c) => Math.hypot(c.x - wx, c.y - wy) < c.radius + 1.5);
          if (city) found = { type: 'city', id: city.id };
        }
        if (!found) {
          const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
          if (tile && tile.ownerKingdomId >= 0) {
            found = { type: 'kingdom', id: tile.ownerKingdomId };
          }
        }
        setSelection(found);
        setFollowing(false);
        if (found) sound.click();
        return;
      }

      if (tool === 'view_follow' && isClick) {
        let found: SelectionTarget = null;
        let bestU = 2.5;
        for (const u of sim.warUnits) {
          const hoverTiles = u.isAir
            ? (u.kind === 'megaship' ? -30 : u.kind === 'zeppelin' || u.kind === 'bomber' ? -24 : -18) / TILE_PX
            : 0;
          const d = Math.hypot(u.x - wx, u.y + hoverTiles - wy);
          const pickRad = u.kind === 'megaship' ? 2.5 : u.isSuper ? 2.0 : 1.5;
          if (d < pickRad && d < bestU) {
            bestU = d;
            found = { type: 'warUnit', id: u.id };
          }
        }
        if (!found) {
          let bestD = 1.6;
          for (const p of sim.citizens) {
            const d = Math.hypot(p.x - wx, p.y - wy);
            if (d < bestD) {
              bestD = d;
              found = { type: 'citizen', id: p.id };
            }
          }
        }
        if (!found) {
          let bestA = 1.6;
          for (const a of sim.animals) {
            const d = Math.hypot(a.x - wx, a.y - wy);
            if (d < bestA) {
              bestA = d;
              found = { type: 'animal', id: a.id };
            }
          }
        }
        setSelection(found);
        setFollowing(!!found);
        if (found) sound.click();
        return;
      }

      if (tool === 'view_erase') {
        sim.eraseAt(wx, wy, r);
        return;
      }

      if (tool === 'spawn_human') {
        sim.spawnRaceAt('human', wx, wy, 1);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_elf') {
        sim.spawnRaceAt('elf', wx, wy, 1);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_orc') {
        sim.spawnRaceAt('orc', wx, wy, 1);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_dwarf') {
        sim.spawnRaceAt('dwarf', wx, wy, 1);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_hero' && isClick) {
        sim.spawnSpecialFigure('hero', wx, wy);
      } else if (tool === 'spawn_general' && isClick) {
        sim.spawnGeneralAt(wx, wy);
      } else if (tool === 'spawn_super' && isClick) {
        sim.spawnWarUnitAt(wx, wy);
      } else if (tool === 'spawn_megasuper' && isClick) {
        sim.spawnMegaSuperAt(wx, wy);
      } else if (tool === 'spawn_prophet' && isClick) {
        sim.spawnProphetAt(wx, wy);
      } else if (tool === 'spawn_caravan' && isClick) {
        sim.spawnMerchantAt(wx, wy);
      } else if (tool === 'spawn_failure' && isClick) {
        sim.spawnSpecialFigure('failure', wx, wy);
      } else if (tool === 'spawn_deer') {
        sim.spawnAnimal('deer', wx, wy);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_sheep') {
        sim.spawnAnimal('sheep', wx, wy);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_boar') {
        sim.spawnAnimal('boar', wx, wy);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_wolf') {
        sim.spawnAnimal('wolf', wx, wy);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_bear') {
        sim.spawnAnimal('bear', wx, wy);
        if (isClick) sound.spawn();
      } else if (tool === 'spawn_tree') {
        sim.paintTrees(wx, wy, r);
      } else if (tool === 'spawn_berries') {
        sim.paintBerries(wx, wy, r);
      } else if (tool === 'spawn_ore') {
        sim.paintOre(wx, wy, r);
      } else if (tool === 'terrain_deep') sim.editTerrain(wx, wy, Biome.DEEP_WATER, r);
      else if (tool === 'terrain_shallow') sim.editTerrain(wx, wy, Biome.SHALLOW_WATER, r);
      else if (tool === 'terrain_sand') sim.editTerrain(wx, wy, Biome.SAND, r);
      else if (tool === 'terrain_plains') sim.editTerrain(wx, wy, Biome.PLAINS, r);
      else if (tool === 'terrain_forest') sim.editTerrain(wx, wy, Biome.FOREST_FLOOR, r);
      else if (tool === 'terrain_hills') sim.editTerrain(wx, wy, Biome.HILLS, r);
      else if (tool === 'terrain_mountain') sim.editTerrain(wx, wy, Biome.MOUNTAIN, r);
      else if (tool === 'terrain_snow') sim.editTerrain(wx, wy, Biome.SNOW, r);
      else if (tool === 'terrain_desert') sim.editTerrain(wx, wy, Biome.DESERT, r);
      else if (tool === 'terrain_swamp') sim.editTerrain(wx, wy, Biome.SWAMP, r);
      else if (tool === 'terrain_wasteland') sim.editTerrain(wx, wy, Biome.WASTELAND, r);
      else if (tool === 'terrain_road') sim.paintRoad(wx, wy, r);
      else if (tool === 'terrain_bridge') sim.paintBridge(wx, wy, r);
      else if (tool === 'terrain_clear') sim.clearTreesAt(wx, wy, r);
      else if (tool === 'terrain_flatten') sim.flattenTerrainAt(wx, wy, r);
      else if (tool === 'disaster_fire') {
        sim.triggerFire(wx, wy, r);
        if (isClick) sound.thunder();
      } else if (tool === 'disaster_lightning' && isClick) sim.triggerLightning(wx, wy);
      else if (tool === 'disaster_plague' && isClick) sim.triggerPlague(wx, wy);
      else if (tool === 'disaster_smog') sim.triggerSmog(wx, wy, r + 2);
      else if (tool === 'disaster_quake' && isClick) sim.triggerQuake(wx, wy);
      else if (tool === 'disaster_tsunami' && isClick) sim.triggerTsunami(wx, wy, r + 4);
      else if (tool === 'disaster_volcano' && isClick) sim.triggerVolcano(wx, wy);
      else if (tool === 'disaster_meteor' && isClick) sim.triggerMeteor(wx, wy, false);
      else if (tool === 'disaster_nuke' && isClick) sim.triggerMeteor(wx, wy, true);
      else if (tool === 'disaster_tornado' && isClick) sim.triggerTornado(wx, wy);
      else if (tool === 'blessing_rain') sim.triggerBlessing(wx, wy, r + 2);
      else if (tool === 'blessing_fertile') sim.triggerFertileBloom(wx, wy, r + 2);
      else if (tool === 'blessing_cleanse') sim.triggerCleanse(wx, wy, r + 3);
      else if (tool === 'blessing_cure') sim.triggerCure(wx, wy, r + 5);
      else if (tool === 'blessing_food' && isClick) sim.dropFoodSupply(wx, wy);
      else if (tool === 'blessing_gold' && isClick) sim.triggerGoldenAge(wx, wy);
      else if (tool === 'blessing_era' && isClick) sim.boostEra(wx, wy);
      else if (tool === 'blessing_wonder' && isClick) sim.buildMegastructureAt(wx, wy);
      else if (tool === 'diplo_war' && isClick) {
        const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
        const kId = tile?.ownerKingdomId ?? -1;
        if (kId < 0) return;
        if (warFirstKingdomId === null) {
          setWarFirstKingdomId(kId);
          sound.click();
        } else if (warFirstKingdomId !== kId) {
          sim.declareWar(warFirstKingdomId, kId, 'Divine Command');
          setWarFirstKingdomId(null);
        } else {
          setWarFirstKingdomId(null);
        }
      } else if (tool === 'diplo_ally' && isClick) {
        const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
        const kId = tile?.ownerKingdomId ?? -1;
        if (kId < 0) return;
        if (allyFirstKingdomId === null) {
          setAllyFirstKingdomId(kId);
          sound.click();
        } else if (allyFirstKingdomId !== kId) {
          sim.forgeAlliance(allyFirstKingdomId, kId);
          setAllyFirstKingdomId(null);
        } else {
          setAllyFirstKingdomId(null);
        }
      } else if (tool === 'diplo_annex' && isClick) {
        const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
        const kId = tile?.ownerKingdomId ?? -1;
        if (kId < 0) return;
        if (annexFirstKingdomId === null) {
          setAnnexFirstKingdomId(kId);
          sound.click();
        } else if (annexFirstKingdomId !== kId) {
          sim.annexKingdom(annexFirstKingdomId, kId);
          setAnnexFirstKingdomId(null);
        } else {
          setAnnexFirstKingdomId(null);
        }
      } else if (tool === 'diplo_peace' && isClick) {
        const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
        const kId = tile?.ownerKingdomId ?? -1;
        if (kId >= 0) sim.makePeace(kId);
      } else if (tool === 'diplo_rebel' && isClick) {
        const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
        const kId = tile?.ownerKingdomId ?? -1;
        if (kId >= 0) sim.sparkRebellion(kId);
      } else if (tool === 'diplo_tax' && isClick) {
        const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
        const kId = tile?.ownerKingdomId ?? -1;
        if (kId >= 0) {
          sim.cycleTaxPolicy(kId);
          sound.click();
        }
      } else if (tool === 'diplo_propaganda' && isClick) {
        const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
        const kId = tile?.ownerKingdomId ?? -1;
        if (kId >= 0) sim.triggerPropaganda(kId);
      } else if (tool === 'diplo_tech' && isClick) {
        const tile = sim.getTile(Math.floor(wx), Math.floor(wy));
        const kId = tile?.ownerKingdomId ?? -1;
        if (kId >= 0) sim.boostTechAt(kId);
      }
    },
    [warFirstKingdomId, allyFirstKingdomId, annexFirstKingdomId]
  );

  // Main animation & simulation loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let uiAccum = 0;
    let mmAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      const sim = simRef.current!;
      const canvas = canvasRef.current;

      // Keyboard smooth panning
      const keys = keysRef.current;
      const panSpd = (26 / camRef.current.zoom) * dt;
      if (keys.has('w') || keys.has('arrowup')) camRef.current.y -= panSpd;
      if (keys.has('s') || keys.has('arrowdown')) camRef.current.y += panSpd;
      if (keys.has('a') || keys.has('arrowleft')) camRef.current.x -= panSpd;
      if (keys.has('d') || keys.has('arrowright')) camRef.current.x += panSpd;
      clampCamera();

      // Step simulation at selected speed (multi-substep at 4x/8x/16x for stability!)
      if (!pausedRef.current) {
        const mult = speedRef.current;
        const steps = mult >= 16 ? 8 : mult >= 8 ? 4 : mult >= 4 ? 2 : 1;
        const subDt = (dt * mult) / steps;
        for (let i = 0; i < steps; i++) sim.step(subDt);
      }

      // Follow mode
      if (followRef.current && selRef.current?.type === 'citizen') {
        const p = sim.citizens.find((c) => c.id === selRef.current?.id);
        if (p) {
          camRef.current.x += (p.x - camRef.current.x) * Math.min(1, dt * 6);
          camRef.current.y += (p.y - camRef.current.y) * Math.min(1, dt * 6);
        }
      } else if (followRef.current && selRef.current?.type === 'animal') {
        const a = sim.animals.find((an) => an.id === selRef.current?.id);
        if (a) {
          camRef.current.x += (a.x - camRef.current.x) * Math.min(1, dt * 6);
          camRef.current.y += (a.y - camRef.current.y) * Math.min(1, dt * 6);
        }
      } else if (followRef.current && selRef.current?.type === 'warUnit') {
        const u = sim.warUnits.find((wu) => wu.id === selRef.current?.id);
        if (u) {
          camRef.current.x += (u.x - camRef.current.x) * Math.min(1, dt * 6);
          camRef.current.y += (u.y - camRef.current.y) * Math.min(1, dt * 6);
        }
      }

      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const targetW = Math.round(rect.width * dpr);
        const targetH = Math.round(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderWorld(
            ctx,
            sim,
            camRef.current,
            rect.width,
            rect.height,
            overlayRef.current,
            selRef.current,
            toolRef.current === 'pan' || toolRef.current === 'inspect' || toolRef.current === 'view_follow'
              ? null
              : hoverTileRef.current,
            toolRef.current.startsWith('terrain_') ||
              toolRef.current === 'view_erase' ||
              toolRef.current === 'spawn_tree' ||
              toolRef.current === 'spawn_berries' ||
              toolRef.current === 'spawn_ore' ||
              toolRef.current === 'disaster_fire' ||
              toolRef.current === 'disaster_smog' ||
              toolRef.current === 'blessing_rain' ||
              toolRef.current === 'blessing_fertile' ||
              toolRef.current === 'blessing_cleanse' ||
              toolRef.current === 'blessing_cure'
              ? brushRef.current
              : 0.7,
            labelsRef.current
          );
        }

        // Update minimap at ~8Hz for ultra low CPU usage
        mmAccum += dt;
        if (mmAccum >= 0.12 && minimapRef.current) {
          mmAccum = 0;
          const mctx = minimapRef.current.getContext('2d');
          if (mctx) renderMinimap(mctx, sim, camRef.current, rect.width, rect.height, MM_W, MM_H);
        }
      }

      uiAccum += dt;
      if (uiAccum >= 0.25) {
        uiAccum = 0;
        setStats(sim.getStats());
        forceTick((t) => t + 1);
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [clampCamera]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (e.code === 'Space' && started) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (k === 'escape') {
        setWarFirstKingdomId(null);
        setAllyFirstKingdomId(null);
        setAnnexFirstKingdomId(null);
        setMenuOpen(false);
        setNewsOpen(false);
      } else if (started && k === 'n') {
        setNewsOpen((v) => {
          const next = !v;
          if (next && simRef.current) simRef.current.unreadNews = 0;
          return next;
        });
      } else if (started && k === 'm') {
        setMenuOpen((v) => !v);
      } else if (started && ['1', '2', '3', '4', '5', '6'].includes(k)) {
        const speeds = [0.5, 1, 2, 4, 8, 16];
        setPaused(false);
        setSpeed(speeds[Number(k) - 1]);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [started]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!started) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const isPanBtn = e.button === 1 || e.button === 2 || activeTool === 'pan';
    draggingRef.current = {
      active: true,
      mode: isPanBtn ? 'pan' : 'paint',
      lastX: e.clientX,
      lastY: e.clientY,
      paintAccum: 0,
    };
    if (!isPanBtn) {
      const pt = screenToWorld(e.clientX, e.clientY);
      applyTool(pt.x, pt.y, true);
      setFollowing(false);
    } else {
      setFollowing(false);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = screenToWorld(e.clientX, e.clientY);
    hoverTileRef.current = { tx: pt.tx, ty: pt.ty };

    if (!draggingRef.current.active) return;
    if (draggingRef.current.mode === 'pan') {
      const scale = TILE_PX * camRef.current.zoom;
      const dx = e.clientX - draggingRef.current.lastX;
      const dy = e.clientY - draggingRef.current.lastY;
      camRef.current.x -= dx / scale;
      camRef.current.y -= dy / scale;
      clampCamera();
      draggingRef.current.lastX = e.clientX;
      draggingRef.current.lastY = e.clientY;
    } else {
      const t = toolRef.current;
      const continuous =
        t.startsWith('terrain_') ||
        t === 'view_erase' ||
        t === 'spawn_tree' ||
        t === 'spawn_berries' ||
        t === 'spawn_ore' ||
        t === 'disaster_fire' ||
        t === 'disaster_smog' ||
        t === 'blessing_rain' ||
        t === 'blessing_fertile' ||
        t === 'blessing_cleanse' ||
        t === 'blessing_cure' ||
        t.startsWith('spawn_human') ||
        t.startsWith('spawn_elf') ||
        t.startsWith('spawn_orc') ||
        t.startsWith('spawn_dwarf') ||
        t === 'spawn_deer' ||
        t === 'spawn_sheep' ||
        t === 'spawn_boar' ||
        t === 'spawn_wolf' ||
        t === 'spawn_bear';
      if (continuous) {
        draggingRef.current.paintAccum += Math.hypot(
          e.clientX - draggingRef.current.lastX,
          e.clientY - draggingRef.current.lastY
        );
        if (draggingRef.current.paintAccum > 14) {
          draggingRef.current.paintAccum = 0;
          draggingRef.current.lastX = e.clientX;
          draggingRef.current.lastY = e.clientY;
          applyTool(pt.x, pt.y, false);
        }
      }
    }
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!started) return;
    const before = screenToWorld(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    camRef.current.zoom *= factor;
    clampCamera();
    const after = screenToWorld(e.clientX, e.clientY);
    camRef.current.x += before.x - after.x;
    camRef.current.y += before.y - after.y;
    clampCamera();
  };

  const handleMinimapPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const mm = minimapRef.current;
    if (!mm) return;
    const rect = mm.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    jumpTo(nx * WORLD_W, ny * WORLD_H);
    setFollowing(false);
  };

  const generateNewWorld = (spawnAll: boolean, targetPreset: WorldPreset = preset) => {
    const newSeed = Math.floor(Math.random() * 999999);
    simRef.current?.reset(targetPreset, newSeed, spawnAll);
    setSelection(null);
    setFollowing(false);
    setWarFirstKingdomId(null);
    setAllyFirstKingdomId(null);
    setAnnexFirstKingdomId(null);
    const firstCity = simRef.current?.cities[0];
    if (firstCity) {
      camRef.current = { x: firstCity.x, y: firstCity.y, zoom: 1.25 };
    } else {
      camRef.current = { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 0.4 };
    }
    setStats(simRef.current!.getStats());
    sound.click();
  };

  const handleStart = (spawnAll: boolean) => {
    sound.click();
    if (!spawnAll) {
      generateNewWorld(false, preset);
    } else if (simRef.current?.preset !== preset) {
      generateNewWorld(true, preset);
    } else {
      const firstCity = simRef.current?.cities[0];
      if (firstCity) camRef.current = { x: firstCity.x, y: firstCity.y, zoom: 1.3 };
    }
    setStarted(true);
  };

  const handleSaveSeed = () => {
    try {
      const sim = simRef.current!;
      localStorage.setItem('boundless_seed', JSON.stringify({ seed: sim.seed, preset: sim.preset, year: sim.year }));
      setSavedNotice(`Saved seed #${sim.seed}`);
      setTimeout(() => setSavedNotice(null), 2400);
    } catch {
      setSavedNotice('Storage unavailable');
    }
  };

  const warFirstKingdomName =
    warFirstKingdomId !== null
      ? simRef.current?.kingdoms.find((k) => k.id === warFirstKingdomId)?.name ?? null
      : null;
  const allyFirstKingdomName =
    allyFirstKingdomId !== null
      ? simRef.current?.kingdoms.find((k) => k.id === allyFirstKingdomId)?.name ?? null
      : null;
  const annexFirstKingdomName =
    annexFirstKingdomId !== null
      ? simRef.current?.kingdoms.find((k) => k.id === annexFirstKingdomId)?.name ?? null
      : null;

  const openNews = () => {
    if (simRef.current) simRef.current.unreadNews = 0;
    setNewsOpen(true);
    sound.click();
  };

  const cursorClass =
    activeTool === 'pan'
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'inspect'
        ? 'cursor-pointer'
        : 'cursor-crosshair';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0e1422]">
      {/* Full-Viewport Live Pixel World Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          hoverTileRef.current = null;
          draggingRef.current.active = false;
        }}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full h-full block pixel-canvas touch-none ${started ? cursorClass : ''}`}
      />

      {!started ? (
        <TitleOverlay
          preset={preset}
          onPresetChange={(p) => {
            setPreset(p);
            simRef.current?.reset(p, Math.floor(Math.random() * 999999), true);
          }}
          onStart={handleStart}
        />
      ) : (
        <>
          <HudBar
            stats={stats}
            speed={speed}
            paused={paused}
            overlay={overlay}
            showLabels={showLabels}
            muted={muted}
            unreadNews={simRef.current?.unreadNews ?? 0}
            onTogglePause={() => {
              setPaused((p) => !p);
              sound.click();
            }}
            onSpeedChange={(s) => {
              setPaused(false);
              setSpeed(s);
              sound.click();
            }}
            onOverlayChange={(o) => {
              setOverlay(o);
              sound.click();
            }}
            onToggleLabels={() => setShowLabels((v) => !v)}
            onToggleMute={() => {
              sound.muted = !sound.muted;
              setMuted(sound.muted);
            }}
            onOpenNews={openNews}
            onOpenWorldMenu={() => setMenuOpen(true)}
          />

          <InspectorPanel
            sim={simRef.current!}
            selection={selection}
            following={following}
            onToggleFollow={() => setFollowing((f) => !f)}
            onClose={() => {
              setSelection(null);
              setFollowing(false);
            }}
            onBoostEra={(x, y) => simRef.current?.boostEra(x, y)}
            onMakePeace={(kId) => simRef.current?.makePeace(kId)}
            onSparkRebellion={(kId) => simRef.current?.sparkRebellion(kId)}
            onCycleTax={(kId) => {
              simRef.current?.cycleTaxPolicy(kId);
              sound.click();
              forceTick((t) => t + 1);
            }}
            onOpenNews={openNews}
            onJumpTo={(x, y) => jumpTo(x, y, Math.max(camRef.current.zoom, 1.4))}
            onSelect={setSelection}
          />

          <ChroniclePanel
            events={simRef.current!.events}
            open={logOpen}
            onToggle={() => setLogOpen((o) => !o)}
            onJumpTo={(x, y) => jumpTo(x, y, Math.max(camRef.current.zoom, 1.3))}
          />

          {/* Interactive Pixel Minimap + Quick Zoom */}
          <div className="hidden lg:flex flex-col items-end gap-1.5 fixed bottom-2.5 right-2.5 z-20">
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  camRef.current.zoom *= 1.3;
                  clampCamera();
                  sound.click();
                }}
                title="Zoom In"
                className="gba-btn px-2 py-1 text-[11px] font-mono text-[#e6edf7] cursor-pointer"
              >
                +
              </button>
              <button
                onClick={() => {
                  camRef.current.zoom *= 0.76;
                  clampCamera();
                  sound.click();
                }}
                title="Zoom Out"
                className="gba-btn px-2 py-1 text-[11px] font-mono text-[#e6edf7] cursor-pointer"
              >
                −
              </button>
              <button
                onClick={() => {
                  camRef.current = { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 0.28 };
                  clampCamera();
                  sound.click();
                }}
                title="Full World View"
                className="gba-btn px-2 py-1 text-[10px] font-mono text-[#e6edf7] cursor-pointer"
              >
                All
              </button>
            </div>
            <div className="gba-panel p-1.5">
              <canvas
                ref={minimapRef}
                width={MM_W}
                height={MM_H}
                onPointerDown={(e) => {
                  minimapDragRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  handleMinimapPointer(e);
                }}
                onPointerMove={(e) => {
                  if (minimapDragRef.current) handleMinimapPointer(e);
                }}
                onPointerUp={() => {
                  minimapDragRef.current = false;
                }}
                className="block pixel-canvas cursor-crosshair border border-[#2c3c60]"
              />
            </div>
          </div>

          <ToolDock
            category={category}
            activeTool={activeTool}
            brushRadius={brushRadius}
            warFirstKingdom={warFirstKingdomName}
            allyFirstKingdom={allyFirstKingdomName}
            annexFirstKingdom={annexFirstKingdomName}
            onCategoryChange={(cat) => {
              setCategory(cat);
              if (cat === 'view') setActiveTool('inspect');
              else if (cat === 'spawn') setActiveTool('spawn_human');
              else if (cat === 'terrain') setActiveTool('terrain_plains');
              else if (cat === 'disaster') setActiveTool('blessing_rain');
              else if (cat === 'diplomacy') setActiveTool('diplo_war');
              setWarFirstKingdomId(null);
              setAllyFirstKingdomId(null);
              setAnnexFirstKingdomId(null);
              sound.click();
            }}
            onSelectTool={(t) => {
              const sim = simRef.current;
              if (t === 'view_war_cam' && sim) {
                const war = sim.wars[0];
                const unit = sim.warUnits[0];
                if (war) {
                  jumpTo(war.frontX, war.frontY, Math.max(camRef.current.zoom, 1.15));
                } else if (unit) {
                  jumpTo(unit.x, unit.y, Math.max(camRef.current.zoom, 1.25));
                }
                setFollowing(false);
                sound.click();
                return;
              }
              if (t === 'diplo_worldpeace' && sim) {
                sim.makeWorldPeace();
                forceTick((v) => v + 1);
                return;
              }
              if (t === 'diplo_worldwar' && sim) {
                sim.sparkWorldWar();
                forceTick((v) => v + 1);
                return;
              }
              setActiveTool(t);
              setWarFirstKingdomId(null);
              setAllyFirstKingdomId(null);
              setAnnexFirstKingdomId(null);
              sound.click();
            }}
            onBrushChange={setBrushRadius}
          />

          <NewsModal
            open={newsOpen}
            articles={simRef.current!.news}
            highestEra={stats.highestEra}
            year={stats.year}
            onClose={() => setNewsOpen(false)}
            onJumpTo={(x, y) => jumpTo(x, y, Math.max(camRef.current.zoom, 1.35))}
          />

          <WorldModal
            open={menuOpen}
            sim={simRef.current!}
            preset={preset}
            stats={stats}
            onClose={() => setMenuOpen(false)}
            onPresetChange={setPreset}
            onGenerate={(all) => generateNewWorld(all, preset)}
            onSaveLocal={handleSaveSeed}
            onJumpTo={(x, y) => jumpTo(x, y, Math.max(camRef.current.zoom, 1.3))}
            savedNotice={savedNotice}
          />
        </>
      )}
    </div>
  );
}
