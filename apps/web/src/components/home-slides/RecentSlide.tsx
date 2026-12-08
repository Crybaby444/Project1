'use client';

import type { CatalogItem } from '@yoyo/shared';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { useRecentlyViewed } from '@/lib/catalog/use-recently-viewed';
import { CardRow } from '@/components/catalog/CardRow';
import { HomeSlide } from './HomeSlide';

/** One row of cards: four on a computer, two lines of two on a phone. */
const SHOWN = 4;

/**
 * The home's second slide (owner, 2026-11-29: "what was recently viewed"). The things this browser opened,
 * newest first, to come back to; on a first visit, before anything was opened, what was just added, so the
 * slide is never empty. The recently viewed live here and nowhere else on the site.
 */
export function RecentSlide({ fresh }: { fresh: CatalogItem[] }) {
  const tr = useTranslations('catalog.recent');
  const tf = useTranslations('market.fresh');
  const { items: viewed, forget } = useRecentlyViewed();
  const mine = viewed.length > 0;
  const items = (mine ? viewed : fresh).slice(0, SHOWN);
  if (items.length === 0) return null;

  return (
    <HomeSlide id="recent" labelledBy="home-recent">
      {/* Keyed by what it shows: the switch to this browser's own row after loading fades in, it does not jump. */}
      <div
        key={mine ? 'viewed' : 'fresh'}
        className="animate-step-in flex w-full flex-col items-center gap-10 [--step-from:12px] sm:gap-12"
      >
        <h2 id="home-recent" className="type-hero [overflow-wrap:anywhere]">
          {mine ? tr('title') : tf('title')}
        </h2>
        <CardRow items={items} shape="square" />
        {mine ? (
          <button
            type="button"
            onClick={forget}
            className="text-ink/75 hover:text-ink inline-flex min-h-10 items-center px-2 text-sm font-bold underline decoration-1 underline-offset-4 transition-colors"
          >
            {tr('clear')}
          </button>
        ) : (
          <Button href="/search?sort=new" variant="ghost">
            {tf('all')}
          </Button>
        )}
      </div>
    </HomeSlide>
  );
}
