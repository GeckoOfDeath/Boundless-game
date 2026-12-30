import { WorldPreset } from '../game/types';

interface TitleOverlayProps {
  preset: WorldPreset;
  onPresetChange: (preset: WorldPreset) => void;
  onStart: (spawnAll: boolean) => void;
}

const PRESETS: { id: WorldPreset; label: string }[] = [
  { id: 'continents', label: 'Continents' },
  { id: 'twin_realms', label: 'Twin Realms' },
  { id: 'pangaea', label: 'Pangaea' },
  { id: 'archipelago', label: 'Archipelago' },
];

export function TitleOverlay({ preset, onPresetChange, onStart }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1220]/45 backdrop-blur-[2px] p-4">
      <div className="gba-panel-gold max-w-lg w-full p-7 text-center">
        <div className="text-[11px] font-mono tracking-widest text-[#e5b84b] mb-2">
          God Sandbox · Civilization Sim
        </div>
        <h1
          className="text-4xl sm:text-5xl font-bold text-[#f4f1e6] tracking-wide mb-3"
          style={{ fontFamily: 'var(--font-pixel)', textShadow: '0 4px 0 #0b101d' }}
        >
          Boundless
        </h1>
        <p className="text-sm text-[#c7d1e4] max-w-md mx-auto leading-relaxed mb-6">
          Watch Humans, Elves, Orcs, and Dwarves evolve from cave camps to neon cyberpunk
          arcologies with religions, politics, plagues, heroes, deforestation, and tactical warfare.
        </p>

        <div className="mb-5">
          <div className="text-xs text-[#9aa8c4] mb-2">World Shape</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => onPresetChange(p.id)}
                className={`px-3 py-2 text-xs font-medium whitespace-nowrap ${
                  preset === p.id ? 'gba-btn-active' : 'gba-btn text-[#d8e0ef]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => onStart(true)}
            className="gba-btn-active w-full sm:w-auto px-7 py-3 text-sm font-bold tracking-wide cursor-pointer whitespace-nowrap"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Enter World
          </button>
          <button
            onClick={() => onStart(false)}
            className="gba-btn w-full sm:w-auto px-5 py-3 text-xs font-medium text-[#e6edf7] cursor-pointer whitespace-nowrap"
          >
            Start Blank Map
          </button>
        </div>

        <div className="mt-5 text-[11px] text-[#94a3b8]">
          Drag or WASD to pan · Scroll to zoom · Space to pause
        </div>
      </div>
    </div>
  );
}
