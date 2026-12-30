import { Coins, Crosshair, Handshake, Newspaper, Shield, Sparkles, Swords, Trash2, Users, Wrench, X } from 'lucide-react';
import { WorldSimulation } from '../game/simulation';
import { ERAS, EraId, RACES, SelectionTarget } from '../game/types';

interface InspectorPanelProps {
  sim: WorldSimulation;
  selection: SelectionTarget;
  following: boolean;
  onToggleFollow: () => void;
  onClose: () => void;
  onBoostEra: (x: number, y: number) => void;
  onMakePeace: (kingdomId: number) => void;
  onSparkRebellion: (kingdomId: number) => void;
  onCycleTax: (kingdomId: number) => void;
  onOpenNews: () => void;
  onJumpTo: (x: number, y: number) => void;
  onSelect: (target: SelectionTarget) => void;
}

export function InspectorPanel({
  sim,
  selection,
  following,
  onToggleFollow,
  onClose,
  onBoostEra,
  onMakePeace,
  onSparkRebellion,
  onCycleTax,
  onOpenNews,
  onJumpTo,
  onSelect,
}: InspectorPanelProps) {
  if (!selection) return null;

  if (selection.type === 'citizen') {
    const p = sim.citizens.find((c) => c.id === selection.id);
    if (!p) return null;
    const k = sim.kingdoms.find((kk) => kk.id === p.kingdomId);
    const city = sim.cities.find((c) => c.id === p.cityId);
    const rel = sim.getReligion(p.religionId);
    return (
      <aside className="fixed top-16 right-2.5 z-30 w-72 gba-panel p-3.5 text-xs">
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div>
            <div className="text-[10px] font-mono text-[#e5b84b] mb-0.5">
              {RACES[p.race].name} · {p.special !== 'none' ? p.special.toUpperCase() : p.profession}
            </div>
            <h3 className="text-sm font-bold text-[#f4f1e6]" style={{ fontFamily: 'var(--font-pixel)' }}>
              {p.name}
            </h3>
            {p.title && <div className="text-[11px] text-[#f7d154]">The {p.title}</div>}
          </div>
          <button onClick={onClose} className="gba-btn p-1 text-[#cbd5e1] cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1.5 font-mono tabular-nums text-[11px] border-t border-[#2d3e63] pt-2.5">
          <Row label="Age" value={`${p.age} / ${p.maxAge} yrs`} />
          <Row label="Health" value={`${Math.round(p.hp)} / ${Math.round(p.maxHp)}`} />
          <Row label="Hunger" value={`${Math.round(p.hunger)}%`} />
          <Row label="Morale" value={`${Math.round(p.morale)}%`} />
          <Row label="Trait" value={p.trait} />
          <Row label="Action" value={p.state} />
          <Row label="Kills" value={String(p.kills)} />
          {p.sick && <Row label="Illness" value={p.sick} valueClass="text-[#84e058]" />}
          {rel && <Row label="Faith" value={`${rel.symbol} ${rel.name}`} valueClass="text-[#d5a6ff]" />}
          {city && (
            <div className="flex justify-between items-center">
              <span className="text-[#8e9eba]">Home</span>
              <button
                onClick={() => onSelect({ type: 'city', id: city.id })}
                className="text-[#e5b84b] hover:underline cursor-pointer"
              >
                {city.name}
              </button>
            </div>
          )}
          {k && <Row label="Nation" value={k.name} />}
        </div>

        <div className="flex gap-2 mt-3 pt-2.5 border-t border-[#2d3e63]">
          <button
            onClick={onToggleFollow}
            className={`flex-1 py-1.5 text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
              following ? 'gba-btn-active' : 'gba-btn text-[#e6edf7]'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            {following ? 'Following' : 'Follow'}
          </button>
          <button
            onClick={() => onJumpTo(p.x, p.y)}
            className="flex-1 py-1.5 gba-btn text-[11px] text-[#e6edf7] cursor-pointer"
          >
            Center
          </button>
        </div>
      </aside>
    );
  }

  if (selection.type === 'animal') {
    const a = sim.animals.find((o) => o.id === selection.id);
    if (!a) return null;
    return (
      <aside className="fixed top-16 right-2.5 z-30 w-64 gba-panel p-3.5 text-xs">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <div className="text-[10px] font-mono text-[#9aa8c4]">Wildlife</div>
            <h3 className="text-sm font-bold text-[#f4f1e6] capitalize" style={{ fontFamily: 'var(--font-pixel)' }}>
              {a.species}
            </h3>
          </div>
          <button onClick={onClose} className="gba-btn p-1 text-[#cbd5e1] cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="space-y-1.5 font-mono tabular-nums text-[11px] border-t border-[#2d3e63] pt-2">
          <Row label="Health" value={`${Math.round(a.hp)} / ${a.maxHp}`} />
          <Row label="Age" value={`${a.age} / ${a.maxAge} yrs`} />
          <Row label="State" value={a.state} />
        </div>
      </aside>
    );
  }

  if (selection.type === 'warUnit') {
    const u = sim.warUnits.find((o) => o.id === selection.id);
    if (!u) return null;
    const k = sim.kingdoms.find((kk) => kk.id === u.kingdomId);
    const home = u.homeCityId !== null ? sim.cities.find((c) => c.id === u.homeCityId) : null;
    const era = ERAS[u.era];
    const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
    const styleLabel =
      u.race === 'orc'
        ? 'Scrap-Cobbled'
        : u.race === 'elf'
          ? 'Arcane-Forged'
          : u.race === 'dwarf'
            ? 'Brass-Vault'
            : 'Standard Steel';
    const depotLabel =
      u.era === 5
        ? 'Orbital Mothership Bay'
        : u.era === 4
          ? 'Armored Airfield Hangar'
          : u.era === 3
            ? 'Airship Hangar'
            : u.era === 2
              ? 'Grand Siege Yard'
              : u.era === 1
                ? 'Chariot Foundry'
                : 'Mammoth Pen';
    return (
      <aside className="fixed top-16 right-2.5 z-30 w-76 gba-panel p-3.5 text-xs">
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="min-w-0">
            <div className="text-[10px] font-mono flex items-center gap-1.5 mb-0.5">
              <span
                className="px-1.5 py-0.5 font-bold uppercase text-[9px] border border-black/40"
                style={{
                  backgroundColor: u.isSuper ? '#e5b84b' : '#3b82f6',
                  color: u.isSuper ? '#101624' : '#f8fafc',
                }}
              >
                {u.isSuper ? 'Super Unit' : 'War Device'}
              </span>
              <span className="text-[#9aa8c4] truncate">{era.shortName}</span>
            </div>
            <h3 className="text-sm font-bold text-[#f4f1e6] truncate" style={{ fontFamily: 'var(--font-pixel)' }}>
              {u.name}
            </h3>
            <div className="text-[11px] text-[#c5d0e3]">
              {RACES[u.race].name} · {styleLabel} · {u.isAir ? 'Airborne' : 'Ground'}
            </div>
          </div>
          <button onClick={onClose} className="gba-btn p-1 text-[#cbd5e1] cursor-pointer shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hull Integrity / HP Bar */}
        <div className="mb-3 border-t border-[#2d3e63] pt-2.5">
          <div className="flex justify-between text-[11px] font-mono mb-1 tabular-nums">
            <span className="text-[#9aa8c4]">Integrity</span>
            <span className={hpPct > 50 ? 'text-[#5ce0a8]' : hpPct > 25 ? 'text-[#f7d154]' : 'text-[#ff5d5d]'}>
              {Math.round(u.hp)} / {Math.round(u.maxHp)}
            </span>
          </div>
          <div className="h-2.5 bg-[#0f1626] border border-[#34466b]">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${hpPct}%`,
                backgroundColor: hpPct > 50 ? '#5ce0a8' : hpPct > 25 ? '#f5b041' : '#ff5d5d',
              }}
            />
          </div>
        </div>

        <div className="space-y-1.5 font-mono tabular-nums text-[11px]">
          <Row label="Damage" value={String(u.damage)} valueClass="text-[#ff9f43]" />
          <Row label="Armor" value={String(u.armor)} valueClass="text-[#93c5fd]" />
          <Row label="Range / Spd" value={`${u.range.toFixed(1)} · ${u.speed.toFixed(1)}`} />
          <Row label="Kills" value={String(u.kills)} valueClass="text-[#ff7070]" />
          <Row label="Status" value={u.status.toUpperCase()} valueClass="text-[#f7d154]" />
          {k && (
            <div className="flex justify-between items-center">
              <span className="text-[#8e9eba]">Faction</span>
              <button
                onClick={() => onSelect({ type: 'kingdom', id: k.id })}
                className="hover:underline cursor-pointer truncate max-w-[150px]"
                style={{ color: k.color }}
              >
                {k.name}
              </button>
            </div>
          )}
          {home && (
            <div className="flex justify-between items-center">
              <span className="text-[#8e9eba]">Storage</span>
              <button
                onClick={() => {
                  onSelect({ type: 'city', id: home.id });
                  if (u.depotPos) onJumpTo(u.depotPos.tx, u.depotPos.ty);
                }}
                className="text-[#e5b84b] hover:underline cursor-pointer truncate max-w-[160px]"
              >
                {home.name} {home.hasDepot ? `(${depotLabel.split(' ')[0]})` : ''}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t border-[#2d3e63]">
          <button
            onClick={onToggleFollow}
            className={`flex-1 py-1.5 px-2 text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
              following ? 'gba-btn-active' : 'gba-btn text-[#e6edf7]'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            {following ? 'Following' : 'Follow'}
          </button>
          <button
            onClick={() => onJumpTo(u.x, u.y)}
            className="flex-1 py-1.5 px-2 gba-btn text-[11px] text-[#e6edf7] cursor-pointer"
          >
            Center
          </button>
          <button
            onClick={() => sim.repairWarUnit(u.id)}
            className="flex-1 py-1.5 px-2 gba-btn text-[11px] text-[#64f0a8] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Wrench className="w-3 h-3" /> Repair
          </button>
          <button
            onClick={() => {
              sim.destroyWarUnit(u.id);
              onClose();
            }}
            className="flex-1 py-1.5 px-2 gba-btn text-[11px] text-[#ff7b7b] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /> Scrap
          </button>
        </div>
      </aside>
    );
  }

  const city =
    selection.type === 'city'
      ? sim.cities.find((c) => c.id === selection.id)
      : sim.cities.find((c) => c.kingdomId === selection.id);
  const k = city
    ? sim.kingdoms.find((kk) => kk.id === city.kingdomId)
    : selection.type === 'kingdom'
      ? sim.kingdoms.find((kk) => kk.id === selection.id)
      : undefined;

  if (!city || !k) return null;
  const era = ERAS[k.era];
  const nextEra = k.era < 5 ? ERAS[(k.era + 1) as EraId] : null;
  const techPct = nextEra
    ? Math.max(0, Math.min(100, ((k.techProgress - era.techRequired) / (nextEra.techRequired - era.techRequired)) * 100))
    : 100;
  const rel = sim.getReligion(city.religionId);
  const activeWars = sim.wars.filter((w) => w.attackerId === k.id || w.defenderId === k.id);
  const topDeaths = Object.entries(city.deathsByCause)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <aside className="fixed top-16 right-2.5 z-30 w-80 max-h-[72vh] overflow-y-auto scrollbar-thin gba-panel p-3.5 text-xs">
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <div className="text-[10px] font-mono flex items-center gap-1.5 mb-0.5" style={{ color: k.color }}>
            <span className="w-2.5 h-2.5 inline-block border border-white/30" style={{ backgroundColor: k.color }} />
            <span className="truncate">{k.name}</span>
          </div>
          <h3 className="text-sm font-bold text-[#f4f1e6] truncate" style={{ fontFamily: 'var(--font-pixel)' }}>
            {city.name}
          </h3>
          <div className="text-[11px] text-[#9aa8c4]">
            {RACES[city.race].name} · {era.cityLabel[city.tier]} · {k.government}
          </div>
        </div>
        <button onClick={onClose} className="gba-btn p-1 text-[#cbd5e1] cursor-pointer shrink-0">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Era Progress Bar */}
      <div className="mb-3 border-t border-[#2d3e63] pt-2.5">
        <div className="flex justify-between text-[11px] font-mono mb-1">
          <span style={{ color: era.accentColor }}>{era.name}</span>
          <span className="text-[#9aa8c4]">
            {nextEra ? `${Math.round(techPct)}% → ${nextEra.shortName}` : 'Peak Era'}
          </span>
        </div>
        <div className="h-2 bg-[#0f1626] border border-[#34466b]">
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${techPct}%`, backgroundColor: era.accentColor }}
          />
        </div>
      </div>

      {/* Core City Stats */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono tabular-nums text-[11px] mb-3">
        <Row label="Pop" value={Math.round(city.popTotal).toLocaleString()} />
        <Row label="Lifespan" value={`~${era.baseLifespan + RACES[k.race].lifespanBonus}y`} />
        <Row label="Food" value={String(Math.round(city.food))} />
        <Row label="Wood" value={String(Math.round(city.wood))} />
        <Row label="Ore" value={String(Math.round(city.ore))} />
        <Row label="Gold" value={String(Math.round(city.gold))} />
        <Row label="Happy" value={`${Math.round(city.happiness)}%`} />
        <Row label="Health" value={`${Math.round(city.healthIndex)}%`} />
        <Row label="Smog" value={`${Math.round(city.pollution)}%`} valueClass={city.pollution > 45 ? 'text-[#ff9f43]' : ''} />
        <Row label="Fear" value={city.dominantFear} valueClass="text-[#ffb86c]" />
      </div>

      {city.outbreak && (
        <div className="mb-2.5 px-2.5 py-1.5 bg-[#203321] border border-[#61b346] text-[11px] text-[#aef093]">
          Outbreak: {city.outbreak}
        </div>
      )}

      {/* Politics, Economy, Religion, Heroes & Failures */}
      <div className="space-y-1 font-mono text-[11px] border-t border-[#2d3e63] pt-2.5 mb-2.5">
        <Row label="Ruler" value={`${k.leaderName} (${k.leaderTrait})`} />
        <Row label="Stability" value={`${Math.round(k.stability)}%`} />
        <Row
          label="Economy"
          value={`${k.economy} · ${Math.round(k.treasury)}g`}
          valueClass={
            k.economy === 'Golden' || k.economy === 'Boom'
              ? 'text-[#f7d154]'
              : k.economy === 'Recession'
                ? 'text-[#ff7b7b]'
                : 'text-[#e8eef8]'
          }
        />
        <Row label="Tax / Trade" value={`${k.taxPolicy} · +${Math.round(k.tradeIncome)}g/yr`} />
        {k.allies.length > 0 && (
          <Row
            label="Allies"
            value={k.allies
              .map((id) => sim.kingdoms.find((kk) => kk.id === id)?.name)
              .filter(Boolean)
              .join(', ')}
            valueClass="text-[#60a5fa]"
          />
        )}
        {k.generalName && <Row label="General" value={`${k.generalName} (${k.generalTrait})`} />}
        <Row label="Doctrine" value={k.doctrine} />
        <Row label="Heroes" value={`${k.heroCount} · Failures ${k.failureCount}`} />
        {rel ? (
          <Row label="Faith" value={`${rel.symbol} ${rel.name} (${rel.doctrineLabel})`} valueClass="text-[#d5a6ff]" />
        ) : (
          <Row label="Faith" value="Unformed" valueClass="text-[#8e9eba]" />
        )}
      </div>

      {/* Megastructure Wonder Status */}
      {(() => {
        const mega = sim.megastructures.find((m) => m.cityId === city.id);
        if (!mega) return null;
        return (
          <div className="mb-2.5 px-2.5 py-1.5 bg-[#1b243d] border border-[#e5b84b]/60 text-[11px] font-mono">
            <div className="text-[#f7d154] font-semibold truncate">{mega.name}</div>
            <div className="text-[#c5d0e3] text-[10px] tabular-nums">
              Walls {Math.round(mega.wallHp)} / {mega.maxWallHp} · {mega.turretTiles.length} Towers
            </div>
          </div>
        );
      })()}

      {/* Military Depot, Barracks & Stationed War Units */}
      {(() => {
        const stationed = sim.warUnits.filter((u) => u.kingdomId === k.id && (u.homeCityId === city.id || sim.warUnits.length <= 8));
        const depotTitle =
          k.era === 5 ? 'Orbital Bay' : k.era === 4 ? 'Airfield Hangar' : k.era === 3 ? 'Airship Hangar' : k.era === 2 ? 'Siege Yard' : k.era === 1 ? 'Chariot Foundry' : 'Mammoth Pen';
        return (
          <div className="border-t border-[#2d3e63] pt-2 mb-2.5 space-y-1">
            <div className="text-[10px] font-mono text-[#7cd8ff] flex items-center justify-between">
              <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> Military</span>
              <span className="text-[#c5d0e3] tabular-nums">
                Barracks {city.barracksCount ?? 0}{k.era >= 4 ? ` · AA ${city.aaCount ?? 0}` : ''} · {city.hasDepot ? depotTitle : 'No Depot'}
              </span>
            </div>
            {city.hasDepot && city.depotPos && (
              <button
                onClick={() => onJumpTo(city.depotPos!.tx, city.depotPos!.ty)}
                className="w-full text-left px-2 py-1 gba-btn text-[10px] font-mono text-[#f7d154] cursor-pointer"
              >
                Jump to {depotTitle}
              </button>
            )}
            {stationed.slice(0, 4).map((u) => (
              <button
                key={u.id}
                onClick={() => {
                  onSelect({ type: 'warUnit', id: u.id });
                  onJumpTo(u.x, u.y);
                }}
                className="w-full flex items-center justify-between px-2 py-1 bg-[#141f35] border border-[#3a4f78] hover:border-[#f7d154] text-[10px] font-mono cursor-pointer"
              >
                <span className={u.isSuper ? 'text-[#f7d154] font-semibold truncate' : 'text-[#e8eef8] truncate'}>
                  {u.isSuper ? '★ ' : ''}{u.name}
                </span>
                <span className="text-[#9aa8c4] tabular-nums shrink-0 ml-2">
                  {Math.round((u.hp / u.maxHp) * 100)}% · {u.kills}k
                </span>
              </button>
            ))}
          </div>
        );
      })()}

      {/* Active Wars & Organized Armies */}
      {activeWars.length > 0 && (
        <div className="border-t border-[#2d3e63] pt-2.5 mb-2.5 space-y-1.5">
          <div className="text-[10px] font-mono text-[#ff7070] flex items-center gap-1">
            <Swords className="w-3 h-3" /> Active Conflicts
          </div>
          {sim.armies
            .filter((ar) => ar.kingdomId === k.id)
            .map((ar) => (
              <div key={ar.id} className="bg-[#18243c] border border-[#456091] px-2 py-1 text-[10px] font-mono tabular-nums">
                <div className="flex justify-between text-[#f4f1e6]">
                  <span className="truncate font-semibold">{ar.name}</span>
                  <span className="text-[#f7d154] uppercase">{ar.formation}</span>
                </div>
                <div className="text-[#9aa8c4]">
                  {ar.state} · {ar.memberIds.length} troops · Morale {Math.round(ar.morale)}%
                </div>
              </div>
            ))}
          {activeWars.map((w) => {
            const enemyId = w.attackerId === k.id ? w.defenderId : w.attackerId;
            const enemy = sim.kingdoms.find((kk) => kk.id === enemyId);
            const tactic = w.attackerId === k.id ? w.attackerTactic : w.defenderTactic;
            return (
              <div key={w.id} className="bg-[#231926] border border-[#6e343c] px-2 py-1.5 text-[11px]">
                <div className="font-semibold text-[#f4f1e6]">vs {enemy?.name ?? 'Unknown'}</div>
                <div className="text-[#c8b3c2] text-[10px]">
                  {w.casusBelli} · Tactic: {tactic}
                </div>
                <div className="text-[10px] font-mono text-[#ffb3b3] tabular-nums">
                  Casualties: {w.attackerKills + w.defenderKills}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mortality Breakdown */}
      {topDeaths.length > 0 && (
        <div className="border-t border-[#2d3e63] pt-2 mb-3">
          <div className="text-[10px] font-mono text-[#9aa8c4] mb-1">Top Causes of Death</div>
          <div className="space-y-0.5 text-[11px] font-mono tabular-nums">
            {topDeaths.map(([cause, count]) => (
              <Row key={cause} label={cause} value={String(count)} />
            ))}
          </div>
        </div>
      )}

      {/* Quick God Actions */}
      <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-[#2d3e63]">
        <button
          onClick={() => onBoostEra(city.x, city.y)}
          className="flex-1 py-1.5 px-2 gba-btn text-[11px] text-[#f7d154] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3 h-3" /> Age Up
        </button>
        <button
          onClick={() => onCycleTax(k.id)}
          className="flex-1 py-1.5 px-2 gba-btn text-[11px] text-[#ffd166] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Coins className="w-3 h-3" /> Tax: {k.taxPolicy}
        </button>
        <button
          onClick={onOpenNews}
          className="flex-1 py-1.5 px-2 gba-btn text-[11px] text-[#93c5fd] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Newspaper className="w-3 h-3" /> News
        </button>
        {activeWars.length > 0 && (
          <button
            onClick={() => onMakePeace(k.id)}
            className="flex-1 py-1.5 px-2 gba-btn text-[11px] text-[#5ce0a8] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Handshake className="w-3 h-3" /> Peace
          </button>
        )}
        <button
          onClick={() => onSparkRebellion(k.id)}
          className="flex-1 py-1.5 px-2 gba-btn text-[11px] text-[#ff9f43] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Users className="w-3 h-3" /> Rebel
        </button>
      </div>
    </aside>
  );
}

function Row({ label, value, valueClass = 'text-[#e8eef8]' }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex justify-between items-center gap-2">
      <span className="text-[#8e9eba] shrink-0">{label}</span>
      <span className={`text-right truncate ${valueClass}`}>{value}</span>
    </div>
  );
}
