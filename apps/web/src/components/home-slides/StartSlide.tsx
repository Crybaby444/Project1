import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { TransitionLink } from '@/components/motion/TransitionLink';
import { displayFit } from '@/lib/display-fit';
import { LIST_ITEM_HREF } from '@/lib/site';
import { HomeSlide } from './HomeSlide';

const ICON =
  'size-6 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.75]';

/**
 * One of the two ways in: a door across the page's width, the whole of it the link. Its word is set as large
 * as the door allows (and the screen's height), so the slide is filled by the choice itself. Under the pointer
 * it turns over: ink with cream on the paper, a step lighter in the dark theme (never cream, owner 2026-11-29);
 * the arrow of its button moves on.
 */
function Door({
  href,
  title,
  fit,
  body,
  cta,
  icon,
}: {
  href: string;
  title: string;
  /** The longer of the two words: both doors set their word at one size. */ fit: string;
  body: string;
  cta: string;
  icon: ReactNode;
}) {
  return (
    <TransitionLink
      href={href}
      className="group sheet border-ink/15 rounded-media @container flex min-h-[36svh] flex-col items-center justify-center gap-[clamp(1rem,2.6vh,1.75rem)] border px-6 py-8 text-center transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--turn-bg)] hover:text-[var(--turn-fg)] lg:min-h-[40svh]"
    >
      <span
        aria-hidden="true"
        className="bg-ink text-canvas grid size-14 place-items-center rounded-full transition-colors duration-300 group-hover:bg-[var(--turn-fg)] group-hover:text-[var(--turn-bg)]"
      >
        {icon}
      </span>
      <span
        style={displayFit(fit, { min: '3rem', max: 'min(11rem, 16vh)' })}
        className="font-display text-display-fit w-full leading-[0.85] font-black uppercase"
      >
        {title}
      </span>
      <span className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
        <span className="text-ink/70 max-w-[34ch] text-lg leading-snug transition-colors duration-300 group-hover:text-[color-mix(in_srgb,var(--turn-fg)_75%,transparent)] sm:text-xl">
          {body}
        </span>
        <span className="border-ink rounded-pill inline-flex min-h-12 shrink-0 items-center gap-2 border px-6 text-base font-bold tracking-[0.03em] uppercase transition-colors duration-300 group-hover:border-[var(--turn-fg)]">
          {cta}
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="ease-yoyo size-4 fill-none stroke-current [stroke-width:2] transition-transform duration-300 [stroke-linecap:round] [stroke-linejoin:round] group-hover:translate-x-1"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </span>
    </TransitionLink>
  );
}

/**
 * The home's last slide (owner, 2026-11-29: "a call to action: lend, rent"): the two ways into Yoyo as two
 * doors across the page, one above the other — rent (to the catalog) and lend (to the listing builder) —
 * that fill the screen between them. Nothing else on it.
 */
export async function StartSlide() {
  const t = await getTranslations('market.start');
  const fit = [t('rent.title'), t('lend.title')].reduce((a, b) => (b.length > a.length ? b : a));
  return (
    <HomeSlide id="start" labelledBy="home-start">
      <h2 id="home-start" className="sr-only">
        {t('label')}
      </h2>
      <div className="flex w-full flex-col gap-4 sm:gap-6">
        <Door
          href="/c"
          title={t('rent.title')}
          fit={fit}
          body={t('rent.body')}
          cta={t('rent.cta')}
          icon={
            <svg viewBox="0 0 24 24" className={ICON}>
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
          }
        />
        {LIST_ITEM_HREF && (
          <Door
            href={LIST_ITEM_HREF}
            title={t('lend.title')}
            fit={fit}
            body={t('lend.body')}
            cta={t('lend.cta')}
            icon={
              <svg viewBox="0 0 24 24" className={ICON}>
                <path d="M12 5v14M5 12h14" />
              </svg>
            }
          />
        )}
      </div>
    </HomeSlide>
  );
}
