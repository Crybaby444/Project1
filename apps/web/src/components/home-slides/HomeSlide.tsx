import type { ReactNode } from 'react';

/**
 * One slide of the home (owner, 2026-11-29: "each block a full screen", and later the same day "too much
 * empty space"): at least the screen's height, its content on the centre axis both ways and sized from the
 * screen's height too, so it fills the slide instead of floating in it; no snapping (turned down 2026-11-13).
 * The first slide gives the floating header its room; on a phone every slide keeps clear of the tab bar.
 * `night` turns the slide over (the flat ground of a `moment`: cream in the light theme, night in the dark).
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
      <div className="page flex flex-1 flex-col items-center justify-center gap-[clamp(1.75rem,4.5vh,3.5rem)] pt-10 pb-28 text-center sm:pt-12 lg:py-12">
        {children}
      </div>
    </section>
  );
}
