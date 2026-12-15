import React, { useMemo } from 'react';
import type { EmpireCard } from '../types/card';

/** Compact cinematic banner: slow marquee of wonder artwork behind a gilded title and key counts. */
export const HeroBanner: React.FC<{ cards: EmpireCard[] }> = ({ cards }) => {
  const { strip, stats } = useMemo(() => {
    const wonders = cards.filter((c) => c.category === '奇觀' && c.art_file);
    const ageRow = cards.filter((c) => ['時代I', '時代II', '時代III'].includes(c.category)).length;
    const civs = cards.filter((c) => c.category === '文明').length;
    const cityStates = cards.filter((c) => c.category === '城邦').length;
    return {
      strip: [...wonders, ...wonders],
      stats: [
        { n: cards.length, label: '張卡牌' },
        { n: ageRow, label: '張時代牌列' },
        { n: civs, label: '個文明' },
        { n: wonders.length, label: '座奇觀' },
        { n: cityStates, label: '個城邦' },
      ],
    };
  }, [cards]);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-amber-900/40 bg-slate-950 shadow-[0_10px_40px_-14px_rgba(15,23,42,0.7)]">
      {/* Wonder art marquee */}
      <div className="absolute inset-x-0 bottom-0 opacity-55" aria-hidden="true">
        <div className="animate-marquee flex w-max gap-1">
          {strip.map((c, i) => (
            <img
              key={`${c.id}-${i}`}
              src={`./cards_art/${c.art_file}`}
              alt=""
              loading="lazy"
              className="h-[124px] w-[520px] shrink-0 object-cover object-bottom"
            />
          ))}
        </div>
      </div>

      {/* Atmospheric overlays */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-slate-950/25" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-slate-950/50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />

      {/* Content */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="hidden shrink-0 rounded-2xl border border-amber-300/60 bg-[#f6ebd3]/95 px-3.5 py-2 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.65)] sm:block">
            <img
              src="./empire_logo.png"
              alt="EMPIRE Official Logo"
              className="h-14 w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.35em] text-amber-300/90">
              ENGINE · DECK BUILDING · 4X
            </p>
            <h2 className="font-display mt-1 text-3xl font-black tracking-wide sm:text-4xl">
              <span className="gold-text">帝國 EMPIRE</span>
            </h2>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-300">
              建設產出引擎、擴張內政與軍工牌庫、築起奇觀，或以軍勢觸發中途完結。
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-amber-400/25 bg-white/5 px-3 py-1.5 text-center backdrop-blur-sm"
            >
              <div className="font-display text-xl leading-tight font-black">
                <span className="gold-text">{s.n}</span>
              </div>
              <div className="text-[10px] font-semibold tracking-wide text-slate-300">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
