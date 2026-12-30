import { ChevronDown, ChevronUp, ScrollText } from 'lucide-react';
import { ChronicleEvent } from '../game/types';

interface ChroniclePanelProps {
  events: ChronicleEvent[];
  open: boolean;
  onToggle: () => void;
  onJumpTo: (x: number, y: number) => void;
}

export function ChroniclePanel({ events, open, onToggle, onJumpTo }: ChroniclePanelProps) {
  const latest = events[0];
  return (
    <div className="fixed bottom-24 sm:bottom-2.5 left-2.5 z-20 w-72 sm:w-80 pointer-events-auto">
      <button
        onClick={onToggle}
        className="w-full gba-panel px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <ScrollText className="w-3.5 h-3.5 text-[#e5b84b] shrink-0" />
          <span className="font-semibold text-[#f4f1e6] shrink-0" style={{ fontFamily: 'var(--font-pixel)' }}>
            Log
          </span>
          {!open && latest && (
            <span className="text-[11px] text-[#b4c0d6] truncate">
              Yr {latest.year}: {latest.title}
            </span>
          )}
        </div>
        {open ? <ChevronDown className="w-3.5 h-3.5 text-[#9aa8c4]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#9aa8c4]" />}
      </button>

      {open && (
        <div className="gba-panel mt-1 max-h-56 overflow-y-auto scrollbar-thin divide-y divide-[#253352]">
          {events.slice(0, 30).map((ev) => (
            <button
              key={ev.id}
              onClick={() => onJumpTo(ev.x, ev.y)}
              className="w-full text-left px-3 py-2 hover:bg-[#243252] transition-colors cursor-pointer block"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono mb-0.5">
                <span style={{ color: ev.color }} className="font-semibold truncate">
                  {ev.title}
                </span>
                <span className="text-[#8e9eba] shrink-0 tabular-nums">Yr {ev.year}</span>
              </div>
              <div className="text-[11px] text-[#c7d1e4] leading-snug">{ev.detail}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
