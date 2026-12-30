import { useState } from 'react';
import { MapPin, Trophy, X } from 'lucide-react';
import { WorldSimulation } from '../game/simulation';
import { ERAS, RACES, WorldPreset, WorldStats } from '../game/types';

interface WorldModalProps {
  open: boolean;
  sim: WorldSimulation;
  preset: WorldPreset;
  stats: WorldStats;
  onClose: () => void;
  onPresetChange: (preset: WorldPreset) => void;
  onGenerate: (spawnAll: boolean) => void;
  onSaveLocal: () => void;
  onJumpTo: (x: number, y: number) => void;
  savedNotice: string | null;
}

const PRESETS: { id: WorldPreset; label: string }[] = [
  { id: 'continents', label: 'Continents' },
  { id: 'twin_realms', label: 'Twin Realms' },
  { id: 'pangaea', label: 'Pangaea' },
  { id: 'archipelago', label: 'Archipelago' },
];

type SortKey = 'pop' | 'era' | 'treasury';

export function WorldModal({
  open,
  sim,
  preset,
  stats,
  onClose,
  onPresetChange,
  onGenerate,
  onSaveLocal,
  onJumpTo,
  savedNotice,
}: WorldModalProps) {
  const [tab, setTab] = useState<'overview' | 'empires'>('overview');
  const [sortBy, setSortBy] = useState<SortKey>('pop');

  if (!open) return null;

  const rankings = sim.kingdoms
    .filter((k) => k.alive)
    .map((k) => {
      const kCities = sim.cities.filter((c) => c.kingdomId === k.id);
      const pop = Math.round(kCities.reduce((sum, c) => sum + c.popTotal, 0));
      const capital = kCities.find((c) => c.id === k.capitalCityId) ?? kCities[0] ?? null;
      const rel = sim.getReligion(k.religionId);
      return { k, pop, cityCount: kCities.length, capital, rel };
    })
    .sort((a, b) => {
      if (sortBy === 'era') return b.k.era - a.k.era || b.pop - a.pop;
      if (sortBy === 'treasury') return b.k.treasury - a.k.treasury || b.pop - a.pop;
      return b.pop - a.pop;
    });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090e1a]/65 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`gba-panel-gold w-full p-5 flex flex-col max-h-[85vh] ${tab === 'empires' ? 'max-w-2xl' : 'max-w-md'}`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-[#f4f1e6]" style={{ fontFamily: 'var(--font-pixel)' }}>
            World Menu
          </h2>
          <button onClick={onClose} className="gba-btn p-1.5 text-[#cbd5e1] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 mb-4 pb-3 border-b border-[#2d3e63]">
          <button
            onClick={() => setTab('overview')}
            className={`px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap ${
              tab === 'overview' ? 'gba-btn-active font-bold' : 'gba-btn text-[#cbd5e1]'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setTab('empires')}
            className={`px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              tab === 'empires' ? 'gba-btn-active font-bold' : 'gba-btn text-[#cbd5e1]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Empires ({rankings.length})
          </button>
        </div>

        {tab === 'overview' ? (
          <>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono tabular-nums mb-4 border-b border-[#2d3e63] pb-4">
              <Stat label="Year" value={String(stats.year)} />
              <Stat label="Population" value={stats.population.toLocaleString()} />
              <Stat label="Active Agents" value={String(stats.trackedAgents)} />
              <Stat label="Wildlife" value={String(stats.animals)} />
              <Stat label="Sick Citizens" value={String(stats.sickCount)} />
              <Stat label="Living Trees" value={String(stats.forests)} />
              <Stat label="Old Age Deaths" value={String(stats.deathsByOldAge)} />
              <Stat label="Disease Deaths" value={String(stats.deathsByDisease)} />
              <Stat label="War Deaths" value={String(stats.deathsByWar)} />
              <Stat label="Disaster Deaths" value={String(stats.deathsByDisaster)} />
            </div>

            <div className="mb-4">
              <div className="text-xs text-[#9aa8c4] mb-2">Generate New World</div>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => onPresetChange(p.id)}
                    className={`py-2 px-3 text-xs cursor-pointer whitespace-nowrap ${
                      preset === p.id ? 'gba-btn-active' : 'gba-btn text-[#d8e0ef]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onGenerate(true);
                    onClose();
                  }}
                  className="gba-btn-active flex-1 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  New 4-Race World
                </button>
                <button
                  onClick={() => {
                    onGenerate(false);
                    onClose();
                  }}
                  className="gba-btn flex-1 py-2 text-xs text-[#e6edf7] cursor-pointer whitespace-nowrap"
                >
                  New Blank Map
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 mb-3">
            <div className="flex items-center justify-between gap-2 mb-2.5 text-[11px]">
              <span className="text-[#9aa8c4]">Click any empire to jump to its capital.</span>
              <div className="flex items-center gap-1">
                {(['pop', 'era', 'treasury'] as SortKey[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => setSortBy(key)}
                    className={`px-2 py-0.5 text-[10px] font-mono cursor-pointer uppercase ${
                      sortBy === key ? 'gba-btn-active font-bold' : 'gba-btn text-[#cbd5e1]'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin space-y-1.5 pr-1">
              {rankings.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#8e9eba]">
                  No living empires yet. Spawn a race to begin history.
                </div>
              ) : (
                rankings.map(({ k, pop, cityCount, capital, rel }, idx) => (
                  <button
                    key={k.id}
                    onClick={() => {
                      if (capital) {
                        onJumpTo(capital.x, capital.y);
                        onClose();
                      }
                    }}
                    className="w-full text-left bg-[#141f35] hover:bg-[#1c2b4a] border border-[#2d3f66] hover:border-[#e5b84b]/70 transition-colors p-2.5 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono tabular-nums text-[#8e9eba] w-5 shrink-0">
                        #{idx + 1}
                      </span>
                      <span
                        className="w-3 h-3 border border-white/30 shrink-0"
                        style={{ backgroundColor: k.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f4f1e6] truncate">
                          {k.name}
                        </div>
                        <div className="text-[10px] text-[#9aa8c4] truncate">
                          {RACES[k.race].name} · {cityCount} {cityCount === 1 ? 'city' : 'cities'} ·{' '}
                          {rel ? `${rel.symbol} ${rel.name}` : 'Unformed'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-[11px]">
                      <div className="text-right hidden sm:block">
                        <div style={{ color: ERAS[k.era].accentColor }}>{ERAS[k.era].shortName}</div>
                        <div className="text-[10px] text-[#8e9eba]">
                          {k.economy} · Tax {k.taxPolicy}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[#f4f1e6]">{pop.toLocaleString()} pop</div>
                        <div className="text-[10px] text-[#f5c742]">{Math.round(k.treasury)}g</div>
                      </div>
                      <MapPin className="w-3.5 h-3.5 text-[#e5b84b] shrink-0" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#2d3e63]">
          <button onClick={onSaveLocal} className="gba-btn px-4 py-2 text-xs text-[#e6edf7] cursor-pointer">
            Bookmark Seed
          </button>
          {savedNotice && <span className="text-[11px] text-[#5ce0a8]">{savedNotice}</span>}
          <button onClick={onClose} className="gba-btn px-4 py-2 text-xs text-[#e6edf7] cursor-pointer ml-auto">
            Resume
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-[#8e9eba]">{label}</span>
      <span className="text-[#f4f1e6]">{value}</span>
    </div>
  );
}
