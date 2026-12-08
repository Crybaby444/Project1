'use client';

import type { ShopSummary } from '@yoyo/shared';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useUserShops } from '@/lib/shops/queries';
import type { ReactNode } from 'react';

/** A shop front, drawn in the site's line icons: an awning over a door. */
export const SHOP_ICON = (
  <>
    <path d="M4 9.5 5.5 4.5h13L20 9.5" />
    <path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
    <path d="M5.5 11.5v8h13v-8M10 19.5v-4.5h4v4.5" />
  </>
);

/**
 * The top of a shop's card: up to three photos of its items side by side; a shop with no items yet shows its
 * mark on a quiet field instead of three empty boxes (owner, 2026-11-29: no empty-looking blocks).
 */
export function ShopCovers({ covers }: { covers: string[] }) {
  if (covers.length === 0) {
    return (
      <div data-shop-covers="empty" className="bg-mist grid aspect-[3/2] place-items-center">
        <span
          aria-hidden="true"
          className="bg-accent-soft text-accent grid size-14 place-items-center rounded-full"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-7 fill-none stroke-current [stroke-width:1.6] [stroke-linecap:round] [stroke-linejoin:round]"
          >
            {SHOP_ICON}
          </svg>
        </span>
      </div>
    );
  }
  return (
    <div data-shop-covers="" className="bg-mist grid aspect-[3/2] grid-cols-3 gap-0.5">
      {[0, 1, 2].map((i) =>
        covers[i] ? (
          // eslint-disable-next-line @next/next/no-img-element -- small thumbnails from the photo store
          <img
            key={i}
            src={covers[i]}
            alt=""
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span key={i} className="bg-ink/[0.05]" />
        ),
      )}
    </div>
  );
}

/** A shop as a card: up to three item photos, the name and how many items. */
function ShopCard({ shop }: { shop: ShopSummary }) {
  const t = useTranslations('shops');
  return (
    <Link
      href={`/shops/${shop.id}`}
      className="group sheet border-ink/15 rounded-media flex flex-col overflow-hidden border"
      data-shop={shop.id}
    >
      <ShopCovers covers={shop.covers} />
      <div className="flex flex-col gap-1 p-4">
        <span className="font-display text-3xl leading-none font-black [overflow-wrap:anywhere] uppercase">
          {shop.name}
        </span>
        <span className="text-ink/70 text-sm font-semibold">{t('itemCount', { count: shop.itemCount })}</span>
        {shop.about && <span className="text-ink/80 line-clamp-2 text-sm">{shop.about}</span>}
      </div>
    </Link>
  );
}

/** A person's shops on their profile. */
export function ShopsGrid({ userId, empty }: { userId: string; empty: ReactNode }) {
  const shops = useUserShops(userId);
  if (shops.isPending) return <div aria-busy="true" className="bg-mist rounded-media h-48" />;
  if (!shops.data || shops.data.length === 0) return <>{empty}</>;
  return (
    <ul className="grid-tiles">
      {shops.data.map((s) => (
        <li key={s.id}>
          <ShopCard shop={s} />
        </li>
      ))}
    </ul>
  );
}
