import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { TransitionLink } from '@/components/motion/TransitionLink';
import { LIST_ITEM_HREF } from '@/lib/site';
import { HomeSlide } from './HomeSlide';

const ICON = 'size-6 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.75]';

/**
 * One of the two ways in: the whole card is the link. Under the pointer it turns over, ink for paper, the
 * one strong motion of the slide; the arrow of its button moves on.
 */
function Choice({ href, title, body, cta, icon }: { href: string; title: string; body: string; cta: string; icon: ReactNode }) {
  return (
    <TransitionLink
      href={href}
      className="group sheet border-ink/15 rounded-media hover:bg-ink hover:text-canvas flex min-h-[16rem] flex-col items-center justify-center gap-6 border px-6 py-10 text-center transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:min-h-[20rem] lg:min-h-[min(36rem,62svh)]"
    >
      <span aria-hidden="true" className="bg-ink text-canvas group-hover:bg-canvas group-hover:text-ink grid size-14 place-items-center rounded-full transition-colors duration-300">
        {icon}
      </span>
      <span className="flex flex-col items-center gap-3">
        <span className="type-hero [overflow-wrap:anywhere]">{title}</span>
        <span className="text-ink/70 group-hover:text-canvas/75 max-w-[34ch] text-base leading-relaxed transition-colors duration-300 sm:text-lg">{body}</span>
      </span>
      <span className="border-ink group-hover:border-canvas rounded-pill inline-flex min-h-12 items-center gap-2 border px-6 text-base font-bold tracking-[0.03em] uppercase transition-colors duration-300">
        {cta}
        <svg viewBox="0 0 24 24" aria-hidden="true" className="ease-yoyo size-4 fill-none stroke-current transition-transform duration-300 [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2] group-hover:translate-x-1">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </TransitionLink>
  );
}

/**
 * The home's last slide (owner, 2026-11-29: "a call to action: lend, rent"): the two ways into Yoyo side by
 * side, each a large card — rent (to the catalog) and lend (to the listing builder). Nothing else on it.
 */
export async function StartSlide() {
  const t = await getTranslations('market.start');
  return (
    <HomeSlide id="start" labelledBy="home-start">
      <h2 id="home-start" className="sr-only">
        {t('label')}
      </h2>
      <div className="grid w-full gap-4 sm:gap-6 lg:grid-cols-2">
        <Choice
          href="/c"
          title={t('rent.title')}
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
          <Choice
            href={LIST_ITEM_HREF}
            title={t('lend.title')}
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
