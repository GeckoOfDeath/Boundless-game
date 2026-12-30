import {
  FastForward,
  Globe2,
  Layers,
  Newspaper,
  Pause,
  Play,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ERAS, MapOverlay, WorldStats } from '../game/types';

interface HudBarProps {
  stats: WorldStats;
  speed: number;
  paused: boolean;
  overlay: MapOverlay;
  showLabels: boolean;
  muted: boolean;
  unreadNews: number;
  onTogglePause: () => void;
  onSpeedChange: (speed: number) => void;
  onOverlayChange: (overlay: MapOverlay) => void;
  onToggleLabels: () => void;
  onToggleMute: () => void;
  onOpenNews: () => void;
  onOpenWorldMenu: () => void;
}

const SPEEDS = [0.5, 1, 2, 4, 8, 16];
const OVERLAYS: { id: MapOverlay; label: string }[] = [
  { id: 'none', label: 'Map' },
  { id: 'borders', label: 'Borders' },
  { id: 'trade', label: 'Trade' },
  { id: 'religion', label: 'Faith' },
  { id: 'era', label: 'Era' },
  { id: 'health', label: 'Health' },
  { id: 'tactics', label: 'Wars' },
];

export function HudBar({
  stats,
  speed,
  paused,
  overlay,
  showLabels,
  muted,
  unreadNews,
  onTogglePause,
  onSpeedChange,
  onOverlayChange,
  onToggleLabels,
  onToggleMute,
  onOpenNews,
  onOpenWorldMenu,
}: HudBarProps) {
  const nextOverlay = () => {
    const idx = OVERLAYS.findIndex((o) => o.id === overlay);
    onOverlayChange(OVERLAYS[(idx + 1) % OVERLAYS.length].id);
  };
  const currentOverlayLabel = OVERLAYS.find((o) => o.id === overlay)?.label ?? 'Map';

  return (
    <header className="fixed top-2.5 left-2.5 right-2.5 z-30 flex items-center justify-between gap-3 pointer-events-none">
      {/* Left: Brand & Live World Summary */}
      <div className="gba-panel px-3.5 py-2 flex items-center gap-4 pointer-events-auto min-w-0">
        <span
          className="text-sm font-bold text-[#e5b84b] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          Boundless
        </span>
        <div className="hidden md:flex items-center gap-2.5 text-xs font-mono tabular-nums text-[#cfd8ea] whitespace-nowrap overflow-hidden">
          <span className="text-[#f4f1e6] font-semibold">Yr {stats.year}</span>
          <span className="text-[#5e729c]">·</span>
          <span>{stats.season}</span>
          <span className="text-[#5e729c]">·</span>
          <span>Pop {stats.population.toLocaleString()}</span>
          <span className="text-[#5e729c]">·</span>
          <span>Cities {stats.cities}</span>
          <span className="text-[#5e729c]">·</span>
          <span className={stats.activeWars > 0 ? 'text-[#ff7070] font-semibold' : ''}>
            Wars {stats.activeWars}
          </span>
          <span className="text-[#5e729c]">·</span>
          <span>Trees {stats.forests}</span>
          <span className="text-[#5e729c]">·</span>
          <span style={{ color: ERAS[stats.highestEra].accentColor }}>
            {ERAS[stats.highestEra].shortName}
          </span>
        </div>
      </div>

      {/* Right: Speed & View Controls */}
      <div className="gba-panel px-2.5 py-1.5 flex items-center gap-1.5 pointer-events-auto shrink-0">
        <button
          onClick={onTogglePause}
          title={paused ? 'Resume (Space)' : 'Pause (Space)'}
          className={`px-2 py-1.5 text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap ${
            paused ? 'gba-btn-active' : 'gba-btn text-[#e6edf7]'
          }`}
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>

        <div className="hidden sm:flex items-center gap-1">
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              className={`px-2 py-1 text-[11px] font-mono tabular-nums cursor-pointer whitespace-nowrap ${
                !paused && speed === s ? 'gba-btn-active' : 'gba-btn text-[#cfd8ea]'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <button
          onClick={() => onSpeedChange(speed >= 8 ? 1 : speed >= 4 ? 8 : speed * 2)}
          className="sm:hidden px-2 py-1.5 text-[11px] font-mono gba-btn text-[#e6edf7] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          title="Cycle Speed"
        >
          <FastForward className="w-3 h-3" />
          {speed}x
        </button>

        <div className="w-px h-5 bg-[#33466b] mx-1" />

        <button
          onClick={nextOverlay}
          title="Cycle Map Overlay"
          className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            overlay !== 'none' ? 'gba-btn-active' : 'gba-btn text-[#e6edf7]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{currentOverlayLabel}</span>
        </button>

        <button
          onClick={onToggleLabels}
          title="Toggle City Labels"
          className={`px-2 py-1.5 text-xs cursor-pointer ${
            showLabels ? 'gba-btn-active' : 'gba-btn text-[#94a3b8]'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onToggleMute}
          title={muted ? 'Unmute Audio' : 'Mute Audio'}
          className="px-2 py-1.5 gba-btn text-[#e6edf7] cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-[#ff7b7b]" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={onOpenNews}
          title="World News & Opinion (N)"
          className="relative px-2.5 py-1.5 gba-btn text-[#e6edf7] flex items-center gap-1.5 text-xs cursor-pointer whitespace-nowrap"
        >
          <Newspaper className="w-3.5 h-3.5 text-[#f7d154]" />
          <span className="hidden lg:inline">News</span>
          {unreadNews > 0 && (
            <span className="ml-0.5 px-1 py-0.2 bg-[#e84a5f] text-white text-[9px] font-mono font-bold tabular-nums leading-tight border border-[#ffd6dc]/40">
              {unreadNews > 9 ? '9+' : unreadNews}
            </span>
          )}
        </button>

        <button
          onClick={onOpenWorldMenu}
          title="World Menu & Rankings (M)"
          className="px-2.5 py-1.5 gba-btn text-[#e6edf7] flex items-center gap-1.5 text-xs cursor-pointer whitespace-nowrap"
        >
          <Globe2 className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">World</span>
        </button>
      </div>
    </header>
  );
}
