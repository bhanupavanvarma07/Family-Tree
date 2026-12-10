import React from 'react';

const GEN_TITLES = {
  1: { label: 'Generation I', subtitle: 'Great-Grandparents • Founders' },
  2: { label: 'Generation II', subtitle: 'Grandparents • Second Generation' },
  3: { label: 'Generation III', subtitle: 'Parents, Aunts & Uncles' },
  4: { label: 'Generation IV', subtitle: 'Children & Current Generation' },
};

export default function GenerationBands({ bands, direction, isVisible = true }) {
  if (!isVisible || !bands || bands.length === 0) return null;
  const isVertical = direction === 'vertical';

  return (
    <div
      style={{ zIndex: -1 }}
      className="absolute inset-0 pointer-events-none overflow-visible"
    >
      {bands.map((band, idx) => {
        const titleInfo = GEN_TITLES[band.generation] || {
          label: `Generation ${band.generation}`,
          subtitle: '',
        };
        const isEven = idx % 2 === 0;

        if (isVertical) {
          const top = band.paddingMin;
          const height = Math.max(120, band.paddingMax - band.paddingMin);
          const left = band.minX - 40;
          const width = Math.max(800, band.maxX - band.minX + 80);

          return (
            <div
              key={band.generation}
              style={{
                position: 'absolute',
                top: `${top}px`,
                left: `${left}px`,
                width: `${width}px`,
                height: `${height}px`,
              }}
              className={`rounded-3xl border transition-colors ${
                isEven
                  ? 'bg-slate-200/25 dark:bg-slate-800/20 border-slate-200/50 dark:border-slate-800/40'
                  : 'bg-indigo-50/20 dark:bg-indigo-950/20 border-indigo-100/40 dark:border-indigo-900/30'
              }`}
            >
              {/* Generation Label Tag */}
              <div className="absolute -top-3 left-6 flex items-center gap-2 bg-white/95 dark:bg-slate-900/95 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span>{titleInfo.label}</span>
                {titleInfo.subtitle && (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                    • {titleInfo.subtitle}
                  </span>
                )}
              </div>
            </div>
          );
        } else {
          // Horizontal layout (vertical columns)
          const left = band.paddingMin;
          const width = Math.max(280, band.paddingMax - band.paddingMin);
          const top = band.minY - 40;
          const height = Math.max(600, band.maxY - band.minY + 80);

          return (
            <div
              key={band.generation}
              style={{
                position: 'absolute',
                top: `${top}px`,
                left: `${left}px`,
                width: `${width}px`,
                height: `${height}px`,
              }}
              className={`rounded-3xl border transition-colors ${
                isEven
                  ? 'bg-slate-200/25 dark:bg-slate-800/20 border-slate-200/50 dark:border-slate-800/40'
                  : 'bg-indigo-50/20 dark:bg-indigo-950/20 border-indigo-100/40 dark:border-indigo-900/30'
              }`}
            >
              <div className="absolute top-4 left-4 flex flex-col gap-0.5 bg-white/95 dark:bg-slate-900/95 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                  <span>{titleInfo.label}</span>
                </div>
                {titleInfo.subtitle && (
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 font-normal">
                    {titleInfo.subtitle}
                  </span>
                )}
              </div>
            </div>
          );
        }
      })}
    </div>
  );
}
