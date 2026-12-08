import type { CatalogItem } from '@yoyo/shared';
import { ListingCard } from './ListingCard';

/**
 * Item cards on the centre axis: the page's card widths (two to a line on a phone, four from lg), and a
 * short last line sits in the middle instead of at the left edge (owner, 2026-11-29: centre the design).
 * The home's rows and the results use it.
 */
export function CardRow({
  items,
  eager = 0,
  days,
  dates,
  shape,
}: {
  items: CatalogItem[];
  /** The cards' photo: square where a row has to fill a screen. */
  shape?: 'wide' | 'square';
  /** How many first cards load at once. */
  eager?: number;
  /** The days a search asks for: each card also says what the rent comes to. */
  days?: number;
  dates?: { from: string; to: string };
}) {
  return (
    <ul className="m-0 flex w-full list-none flex-wrap justify-center gap-x-3 gap-y-8 p-0 text-left sm:gap-x-4">
      {items.map((item, index) => (
        <li
          key={item.id}
          className="w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)]"
        >
          <ListingCard item={item} eager={index < eager} days={days} dates={dates} shape={shape} />
        </li>
      ))}
    </ul>
  );
}
