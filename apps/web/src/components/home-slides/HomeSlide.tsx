import type { ReactNode } from 'react';

/**
 * One slide of the home (owner, 2026-11-29: "each block a full screen"): at least the screen's height,
 * its content on the centre axis both ways, no snapping (the owner turned snapping down on 2026-11-13).
 * The first slide gives the floating header its room; on a phone every slide keeps clear of the tab bar.
 * `night` turns the slide over (the flat night of a `moment`).
 */
export function HomeSlide({
  id,
  labelledBy,
  tone = 'paper',
  first = false,
  children,
}: {
  id: string;
  labelledBy: string;
  tone?: 'paper' | 'night';
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      data-home-slide={id}
      className={`flex flex-col ${first ? 'min-h-[calc(100svh-72px)] lg:min-h-[calc(100svh-84px)]' : 'border-ink/10 min-h-svh border-t'} ${tone === 'night' ? 'moment' : ''}`}
    >
      <div className="page flex flex-1 flex-col items-center justify-center gap-10 pt-14 pb-28 text-center sm:gap-12 sm:pt-20 lg:pb-20">
        {children}
      </div>
    </section>
  );
}
