import type { ReactNode } from 'react';
import { displayFit } from '@/lib/display-fit';

/**
 * The head of every working page, the same everywhere (DESIGN.md "Page"; owner, 2026-11-26: "one style,
 * one grid"; 2026-11-29: "centre the whole design"). By default it is composed on the page's centre axis:
 *
 *                      crumbs                     where the page sits (catalog, item)
 *                      [media]                    the thing's picture (a deal, a booking)
 *                  TITLE (count)
 *                      meta                       badges and facts of the thing
 *                      intro                      one line on what the page is
 *                    [actions]
 *   children ───────────────────────────────      what works on the whole page (chips, a notice)
 *
 * `align="start"` keeps the older head on the left edge with the actions on the right, for a page whose
 * work runs down a narrow column. The title shrinks only so far that its longest word fits the column (a
 * long Latvian or Russian word on a 320px phone), never above the page step.
 */
export function PageHeader({
  title,
  count,
  intro,
  action,
  crumbs,
  media,
  meta,
  children,
  titleLang,
  align = 'center',
}: {
  title: string;
  count?: ReactNode;
  intro?: ReactNode;
  action?: ReactNode;
  crumbs?: ReactNode;
  media?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
  /** The language of the title when it is people's own text (an item's title). */
  titleLang?: string;
  /** `center` (default): on the page's axis. `start`: on the left edge, actions on the right. */
  align?: 'center' | 'start';
}) {
  const heading = (centred: boolean) => (
    <h1
      className={`font-display flex flex-wrap items-baseline gap-x-4 gap-y-2 leading-[0.88] font-black uppercase ${centred ? 'justify-center' : ''}`}
    >
      <span
        lang={titleLang}
        style={displayFit(title, { min: '1.75rem', max: 'var(--text-display-l)' })}
        className="text-display-fit min-w-0 [overflow-wrap:anywhere]"
      >
        {title}
      </span>
      {/* Only what is there is counted (owner, 2026-11-26): no "0" beside an empty page's title. */}
      {count !== undefined && count !== null && count !== 0 && (
        <span className="border-ink/20 rounded-pill inline-flex min-h-9 -translate-y-1 items-center border px-3 font-sans text-base font-bold tracking-normal normal-case tabular-nums">
          {count}
        </span>
      )}
    </h1>
  );

  if (align === 'center') {
    return (
      <header data-align="center" className="flex flex-col items-center gap-5 text-center">
        {crumbs && <div className="flex max-w-full justify-center [&_ol]:justify-center">{crumbs}</div>}
        {media && <div className="shrink-0">{media}</div>}
        <div className="@container flex w-full min-w-0 flex-col items-center gap-3">
          {heading(true)}
          {meta && (
            <div className="flex max-w-full flex-wrap justify-center [&>*]:justify-center">{meta}</div>
          )}
          {intro && <p className="text-ink/75 max-w-read text-base leading-relaxed">{intro}</p>}
        </div>
        {action && <div className="flex flex-wrap items-center justify-center gap-2.5">{action}</div>}
        {children && <div className="flex w-full min-w-0 flex-col gap-5 text-left">{children}</div>}
      </header>
    );
  }

  return (
    <header data-align="start" className="flex flex-col gap-5">
      {crumbs}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-5 sm:flex-row sm:items-center">
          {media && <div className="shrink-0">{media}</div>}
          <div className="@container flex min-w-0 flex-1 flex-col gap-3">
            {heading(false)}
            {meta}
            {intro && <p className="text-ink/75 max-w-read text-base leading-relaxed">{intro}</p>}
          </div>
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{action}</div>}
      </div>
      {children}
    </header>
  );
}
