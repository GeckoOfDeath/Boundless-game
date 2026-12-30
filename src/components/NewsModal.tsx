import { useMemo, useState } from 'react';
import { Feather, MapPin, Newspaper, X } from 'lucide-react';
import { getPublicationName } from '../game/newsGen';
import { EraId, NewsArticle, NewsCategory, RACES } from '../game/types';

interface NewsModalProps {
  open: boolean;
  articles: NewsArticle[];
  highestEra: EraId;
  year: number;
  onClose: () => void;
  onJumpTo: (x: number, y: number) => void;
}

type FilterId = 'all' | NewsCategory;

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'opinion', label: 'Opinion' },
  { id: 'politics', label: 'Politics' },
  { id: 'religion', label: 'Faith' },
  { id: 'economy', label: 'Economy' },
  { id: 'war', label: 'War' },
  { id: 'disaster', label: 'Disasters' },
  { id: 'era', label: 'Eras' },
];

const CATEGORY_META: Record<NewsCategory, { label: string; color: string }> = {
  politics: { label: 'POLITICS', color: '#60a5fa' },
  religion: { label: 'FAITH', color: '#c084fc' },
  economy: { label: 'ECONOMY', color: '#f5c742' },
  opinion: { label: 'OPINION', color: '#f472b6' },
  war: { label: 'WAR', color: '#ff6b6b' },
  disaster: { label: 'DISASTER', color: '#fb923c' },
  era: { label: 'PROGRESS', color: '#34d399' },
};

export function NewsModal({ open, articles, highestEra, year, onClose, onJumpTo }: NewsModalProps) {
  const [filter, setFilter] = useState<FilterId>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return articles;
    return articles.filter((a) => a.category === filter);
  }, [articles, filter]);

  if (!open) return null;

  const masthead = getPublicationName(highestEra, 'World');
  const lead = filtered[0] ?? null;
  const rest = filtered.slice(1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b15]/75 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="gba-panel-gold w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden">
        {/* Masthead */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-[#3a4f78] bg-[#131d33] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#e5b84b] mb-0.5">
              <Newspaper className="w-3.5 h-3.5 shrink-0" />
              <span>Year {year} Edition</span>
              <span className="text-[#5e729c]">·</span>
              <span className="text-[#9aa8c4]">{articles.length} Dispatches</span>
            </div>
            <h2
              className="text-base sm:text-lg font-bold text-[#f4f1e6] tracking-wide truncate"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {masthead}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close News"
            className="gba-btn p-1.5 text-[#cbd5e1] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-4 sm:px-5 py-2 border-b border-[#2b3b5c] bg-[#10182b] flex items-center gap-1.5 overflow-x-auto scrollbar-thin">
          {FILTERS.map((f) => {
            const count =
              f.id === 'all' ? articles.length : articles.filter((a) => a.category === f.id).length;
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-2.5 py-1 text-[11px] cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active ? 'gba-btn-active font-semibold' : 'gba-btn text-[#cbd5e1]'
                }`}
              >
                <span>{f.label}</span>
                {count > 0 && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-[#201604]/80' : 'text-[#7c8fae]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Articles Feed */}
        <div className="flex-1 overflow-y-auto scrollbar-thin p-4 sm:p-5 space-y-4 bg-[#0f1626]">
          {!lead ? (
            <div className="py-12 text-center text-sm text-[#8e9eba]">
              No stories published in this section yet. Let time pass to see dispatches roll in.
            </div>
          ) : (
            <>
              {/* Lead / Featured Story */}
              <article
                className="bg-[#18233c] border border-[#3c507a] p-4 sm:p-5 relative"
                style={{ borderLeftWidth: '4px', borderLeftColor: CATEGORY_META[lead.category].color }}
              >
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <div className="flex items-center gap-2 text-[10px] font-mono tracking-wider">
                    <span style={{ color: CATEGORY_META[lead.category].color }} className="font-bold">
                      {CATEGORY_META[lead.category].label}
                    </span>
                    {lead.isBreaking && (
                      <>
                        <span className="text-[#5e729c]">·</span>
                        <span className="text-[#ff6b6b] font-bold">BREAKING</span>
                      </>
                    )}
                    <span className="text-[#5e729c]">·</span>
                    <span className="text-[#9aa8c4]">{lead.publication}</span>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-[#8e9eba]">
                    Yr {lead.year}
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-bold text-[#f7f4eb] leading-snug mb-2">
                  {lead.headline}
                </h3>
                <p className="text-sm text-[#cfd8ea] leading-relaxed mb-3.5">{lead.body}</p>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#2d3f66] flex-wrap">
                  <div className="flex items-center gap-2 text-xs text-[#b8c4db]">
                    <Feather className="w-3.5 h-3.5 shrink-0" style={{ color: RACES[lead.authorRace].color }} />
                    <span>
                      By <strong className="text-[#f4f1e6] font-semibold">{lead.author}</strong>,{' '}
                      {lead.authorRole}
                    </span>
                    <span className="text-[#5e729c]">·</span>
                    <span style={{ color: RACES[lead.authorRace].color }}>
                      {RACES[lead.authorRace].name}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      onJumpTo(lead.x, lead.y);
                      onClose();
                    }}
                    className="gba-btn px-2.5 py-1 text-[11px] text-[#e5b84b] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <MapPin className="w-3 h-3" /> Jump to Scene
                  </button>
                </div>
              </article>

              {/* Secondary Dispatches */}
              {rest.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {rest.map((article) => {
                    const meta = CATEGORY_META[article.category];
                    const raceDef = RACES[article.authorRace];
                    return (
                      <article
                        key={article.id}
                        className="bg-[#141e33] border border-[#2d3f66] hover:border-[#4b6599] transition-colors p-3.5 flex flex-col justify-between gap-2.5"
                        style={{ borderLeftWidth: '3px', borderLeftColor: meta.color }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono mb-1.5">
                            <span className="font-bold tracking-wider truncate" style={{ color: meta.color }}>
                              {meta.label}
                              {article.isBreaking ? ' · BREAKING' : ''}
                            </span>
                            <span className="text-[#8e9eba] tabular-nums shrink-0">
                              Yr {article.year}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-[#f4f1e6] leading-snug mb-1.5">
                            {article.headline}
                          </h4>
                          <p className="text-xs text-[#bcc7dc] leading-relaxed">{article.body}</p>
                        </div>

                        <div className="pt-2 border-t border-[#253554] flex items-end justify-between gap-2">
                          <div className="text-[11px] text-[#9aa8c4] leading-tight min-w-0">
                            <div className="truncate">
                              By <span className="text-[#e6edf7] font-medium">{article.author}</span>
                            </div>
                            <div className="truncate text-[10px]">
                              {article.authorRole} ·{' '}
                              <span style={{ color: raceDef.color }}>{raceDef.name}</span> ·{' '}
                              <span className="text-[#7c8fae]">{article.publication}</span>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              onJumpTo(article.x, article.y);
                              onClose();
                            }}
                            title="Jump to Scene"
                            className="gba-btn px-2 py-1 text-[10px] text-[#e5b84b] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <MapPin className="w-3 h-3" /> Go
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
