import {
  Activity,
  Axe,
  BookOpen,
  Castle,
  Cherry,
  CloudFog,
  CloudRain,
  Coins,
  Compass,
  Construction,
  Crosshair,
  Crown,
  Droplets,
  Eraser,
  Flag,
  Flame,
  FlaskConical,
  Globe,
  Hand,
  Handshake,
  HeartPulse,
  Megaphone,
  Minus,
  Mountain,
  MountainSnow,
  Package,
  Percent,
  Plane,
  Radar,
  Radiation,
  Rocket,
  Route,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Skull,
  Sparkles,
  Sprout,
  Swords,
  Trees,
  Users,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { ToolCategory, ToolId } from '../game/types';

interface ToolDockProps {
  category: ToolCategory;
  activeTool: ToolId;
  brushRadius: number;
  warFirstKingdom: string | null;
  allyFirstKingdom: string | null;
  annexFirstKingdom: string | null;
  onCategoryChange: (cat: ToolCategory) => void;
  onSelectTool: (tool: ToolId) => void;
  onBrushChange: (r: number) => void;
}

const CATEGORIES: { id: ToolCategory; label: string }[] = [
  { id: 'view', label: 'View' },
  { id: 'spawn', label: 'Spawn' },
  { id: 'terrain', label: 'Terrain' },
  { id: 'disaster', label: 'Powers' },
  { id: 'diplomacy', label: 'Politics' },
];

interface ToolBtn {
  id: ToolId;
  label: string;
  swatch?: string;
  icon?: React.ReactNode;
}

const TOOLS: Record<ToolCategory, ToolBtn[]> = {
  view: [
    { id: 'inspect', label: 'Inspect', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'pan', label: 'Drag Map', icon: <Hand className="w-3.5 h-3.5" /> },
    { id: 'view_follow', label: 'Follow', icon: <Crosshair className="w-3.5 h-3.5 text-[#7cd8ff]" /> },
    { id: 'view_erase', label: 'Eraser', icon: <Eraser className="w-3.5 h-3.5 text-[#fca5a5]" /> },
    { id: 'view_war_cam', label: 'Find War', icon: <Radar className="w-3.5 h-3.5 text-[#ff7b7b]" /> },
  ],
  spawn: [
    { id: 'spawn_human', label: 'Human', swatch: '#4ea8ff' },
    { id: 'spawn_elf', label: 'Elf', swatch: '#38d39f' },
    { id: 'spawn_orc', label: 'Orc', swatch: '#ff5d5d' },
    { id: 'spawn_dwarf', label: 'Dwarf', swatch: '#f5b041' },
    { id: 'spawn_hero', label: 'Hero', icon: <Crown className="w-3.5 h-3.5 text-[#f7d154]" /> },
    { id: 'spawn_general', label: 'General', icon: <Shield className="w-3.5 h-3.5 text-[#fbbf24]" /> },
    { id: 'spawn_super', label: 'War Unit', icon: <Plane className="w-3.5 h-3.5 text-[#7cd8ff]" /> },
    { id: 'spawn_megasuper', label: 'Super Unit', icon: <Rocket className="w-3.5 h-3.5 text-[#c084fc]" /> },
    { id: 'spawn_prophet', label: 'Prophet', icon: <BookOpen className="w-3.5 h-3.5 text-[#fde68a]" /> },
    { id: 'spawn_caravan', label: 'Merchant', icon: <ShoppingBag className="w-3.5 h-3.5 text-[#fbbf24]" /> },
    { id: 'spawn_failure', label: 'Failure', icon: <Skull className="w-3.5 h-3.5 text-[#ff6b6b]" /> },
    { id: 'spawn_deer', label: 'Deer', swatch: '#b07b48' },
    { id: 'spawn_sheep', label: 'Sheep', swatch: '#f4f4ee' },
    { id: 'spawn_boar', label: 'Boar', swatch: '#6d4c3d' },
    { id: 'spawn_wolf', label: 'Wolf', swatch: '#7c8899' },
    { id: 'spawn_bear', label: 'Bear', swatch: '#4f3524' },
    { id: 'spawn_tree', label: 'Forest', icon: <Trees className="w-3.5 h-3.5 text-[#62c95f]" /> },
    { id: 'spawn_berries', label: 'Berries', icon: <Cherry className="w-3.5 h-3.5 text-[#fb7185]" /> },
    { id: 'spawn_ore', label: 'Ore', icon: <Mountain className="w-3.5 h-3.5 text-[#f5c742]" /> },
  ],
  terrain: [
    { id: 'terrain_deep', label: 'Deep Sea', swatch: '#184a82' },
    { id: 'terrain_shallow', label: 'Water', swatch: '#2b82b8' },
    { id: 'terrain_sand', label: 'Sand', swatch: '#e6cf8b' },
    { id: 'terrain_plains', label: 'Plains', swatch: '#5ab04d' },
    { id: 'terrain_forest', label: 'Woods', swatch: '#3f8c44' },
    { id: 'terrain_hills', label: 'Hills', swatch: '#8a9650' },
    { id: 'terrain_mountain', label: 'Peak', swatch: '#787e8f' },
    { id: 'terrain_snow', label: 'Snow', swatch: '#e4edf5' },
    { id: 'terrain_desert', label: 'Desert', swatch: '#d9a659' },
    { id: 'terrain_swamp', label: 'Swamp', swatch: '#486b57' },
    { id: 'terrain_wasteland', label: 'Ash', swatch: '#544845' },
    { id: 'terrain_road', label: 'Road', icon: <Route className="w-3.5 h-3.5 text-[#d6c29b]" /> },
    { id: 'terrain_bridge', label: 'Bridge', icon: <Construction className="w-3.5 h-3.5 text-[#c89a64]" /> },
    { id: 'terrain_clear', label: 'Clear Trees', icon: <Axe className="w-3.5 h-3.5 text-[#cbd5e1]" /> },
    { id: 'terrain_flatten', label: 'Flatten', icon: <Minus className="w-3.5 h-3.5 text-[#86efac]" /> },
  ],
  disaster: [
    { id: 'blessing_rain', label: 'Bless', icon: <CloudRain className="w-3.5 h-3.5 text-[#7ce8ff]" /> },
    { id: 'blessing_fertile', label: 'Fertile', icon: <Sprout className="w-3.5 h-3.5 text-[#4ade80]" /> },
    { id: 'blessing_cleanse', label: 'Cleanse', icon: <Droplets className="w-3.5 h-3.5 text-[#67e8f9]" /> },
    { id: 'blessing_cure', label: 'Cure', icon: <HeartPulse className="w-3.5 h-3.5 text-[#64f0a8]" /> },
    { id: 'blessing_food', label: 'Supply Drop', icon: <Package className="w-3.5 h-3.5 text-[#84e058]" /> },
    { id: 'blessing_gold', label: 'Gold Boom', icon: <Coins className="w-3.5 h-3.5 text-[#f7d154]" /> },
    { id: 'blessing_era', label: 'Age Up', icon: <Sparkles className="w-3.5 h-3.5 text-[#f7d154]" /> },
    { id: 'blessing_wonder', label: 'Wonder', icon: <Castle className="w-3.5 h-3.5 text-[#c084fc]" /> },
    { id: 'disaster_fire', label: 'Fire', icon: <Flame className="w-3.5 h-3.5 text-[#ff8833]" /> },
    { id: 'disaster_lightning', label: 'Bolt', icon: <Zap className="w-3.5 h-3.5 text-[#ffe066]" /> },
    { id: 'disaster_plague', label: 'Plague', icon: <Activity className="w-3.5 h-3.5 text-[#84e058]" /> },
    { id: 'disaster_smog', label: 'Smog', icon: <CloudFog className="w-3.5 h-3.5 text-[#94a3b8]" /> },
    { id: 'disaster_tornado', label: 'Tornado', icon: <Wind className="w-3.5 h-3.5 text-[#a5b4fc]" /> },
    { id: 'disaster_tsunami', label: 'Tsunami', icon: <Waves className="w-3.5 h-3.5 text-[#38bdf8]" /> },
    { id: 'disaster_volcano', label: 'Volcano', icon: <MountainSnow className="w-3.5 h-3.5 text-[#ff6a2b]" /> },
    { id: 'disaster_quake', label: 'Quake', swatch: '#c4a47c' },
    { id: 'disaster_meteor', label: 'Meteor', swatch: '#ff6a2b' },
    { id: 'disaster_nuke', label: 'Nuke', swatch: '#ff4ecd' },
  ],
  diplomacy: [
    { id: 'diplo_war', label: 'Force War', icon: <Swords className="w-3.5 h-3.5 text-[#ff5d5d]" /> },
    { id: 'diplo_peace', label: 'Make Peace', icon: <Handshake className="w-3.5 h-3.5 text-[#5ce0a8]" /> },
    { id: 'diplo_ally', label: 'Alliance', icon: <ShieldCheck className="w-3.5 h-3.5 text-[#60a5fa]" /> },
    { id: 'diplo_annex', label: 'Annex', icon: <Flag className="w-3.5 h-3.5 text-[#f59e0b]" /> },
    { id: 'diplo_rebel', label: 'Rebellion', icon: <Users className="w-3.5 h-3.5 text-[#ff9f43]" /> },
    { id: 'diplo_tax', label: 'Tax Cycle', icon: <Percent className="w-3.5 h-3.5 text-[#fde047]" /> },
    { id: 'diplo_propaganda', label: 'Propaganda', icon: <Megaphone className="w-3.5 h-3.5 text-[#f472b6]" /> },
    { id: 'diplo_tech', label: 'Boost Tech', icon: <FlaskConical className="w-3.5 h-3.5 text-[#38bdf8]" /> },
    { id: 'diplo_worldpeace', label: 'World Peace', icon: <Globe className="w-3.5 h-3.5 text-[#5ce0a8]" /> },
    { id: 'diplo_worldwar', label: 'World War', icon: <Radiation className="w-3.5 h-3.5 text-[#ff5d5d]" /> },
  ],
};

export function ToolDock({
  category,
  activeTool,
  brushRadius,
  warFirstKingdom,
  allyFirstKingdom,
  annexFirstKingdom,
  onCategoryChange,
  onSelectTool,
  onBrushChange,
}: ToolDockProps) {
  const showBrush =
    activeTool.startsWith('terrain_') ||
    activeTool === 'view_erase' ||
    activeTool === 'spawn_tree' ||
    activeTool === 'spawn_berries' ||
    activeTool === 'spawn_ore' ||
    activeTool === 'disaster_fire' ||
    activeTool === 'disaster_smog' ||
    activeTool === 'blessing_rain' ||
    activeTool === 'blessing_fertile' ||
    activeTool === 'blessing_cleanse' ||
    activeTool === 'blessing_cure';

  return (
    <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 max-w-[96vw]">
      {activeTool === 'diplo_war' && warFirstKingdom && (
        <div className="gba-panel-gold px-3 py-1 text-[11px] font-medium text-[#ffe599] whitespace-nowrap">
          War Target: Click enemy kingdom to fight {warFirstKingdom}
        </div>
      )}
      {activeTool === 'diplo_ally' && allyFirstKingdom && (
        <div className="gba-panel-gold px-3 py-1 text-[11px] font-medium text-[#93c5fd] whitespace-nowrap">
          Alliance Pact: Click partner kingdom to ally with {allyFirstKingdom}
        </div>
      )}
      {activeTool === 'diplo_annex' && annexFirstKingdom && (
        <div className="gba-panel-gold px-3 py-1 text-[11px] font-medium text-[#fcd34d] whitespace-nowrap">
          Annex Target: Click kingdom to absorb into {annexFirstKingdom}
        </div>
      )}

      <div className="gba-panel px-2.5 py-2 flex flex-col gap-1.5 max-w-full">
        {/* Category Tabs */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onCategoryChange(cat.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold tracking-wide cursor-pointer whitespace-nowrap ${
                  category === cat.id ? 'gba-btn-active' : 'gba-btn text-[#cbd5e1]'
                }`}
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {showBrush && (
            <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-[#c5d0e3] pl-2 border-l border-[#33466b]">
              <span>Size</span>
              {[1, 2, 3, 5].map((r) => (
                <button
                  key={r}
                  onClick={() => onBrushChange(r)}
                  className={`w-6 h-6 text-[11px] cursor-pointer ${
                    brushRadius === r ? 'gba-btn-active' : 'gba-btn text-[#cbd5e1]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tools Row */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin pb-0.5">
          {TOOLS[category].map((tool) => {
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                onClick={() => onSelectTool(tool.id)}
                className={`px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'gba-btn-active' : 'gba-btn text-[#e6edf7]'
                }`}
              >
                {tool.icon}
                {tool.swatch && (
                  <span
                    className="w-3 h-3 border border-black/40 shrink-0"
                    style={{ backgroundColor: tool.swatch }}
                  />
                )}
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
