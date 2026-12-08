import { getTranslations } from 'next-intl/server';

const ITEMS = ['contract', 'deposit', 'checked', 'reviews'] as const;

/** Each guarantee's own line icon (24-unit grid, round caps, one stroke weight). */
const ICON: Record<(typeof ITEMS)[number], React.ReactNode> = {
  contract: (
    <>
      <path d="M7 3.5h7l4 4v13H7z" />
      <path d="M14 3.5v4h4M10 12h5M10 15.5h5" />
    </>
  ),
  deposit: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5v3h3" />
    </>
  ),
  checked: (
    <>
      <path d="M12 3.5 5 6.5v5c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9v-5z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  reviews: <path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4-3.9-3.8 5.4-.8z" />,
};

/**
 * Four promises at the foot of the home's first slide, on the centre axis: what makes renting from a
 * stranger safe, and so what Yoyo is (owner, 2026-11-06: the home always says it). Each has its own small
 * icon in an ink disc, the title and one line; one row of four on a computer, two by two on a phone.
 */
export async function TrustRow() {
  const t = await getTranslations('market.trust');
  return (
    <ul
      aria-label={t('label')}
      className="m-0 mx-auto grid w-full max-w-6xl list-none grid-cols-2 gap-x-4 gap-y-6 p-0 lg:grid-cols-4 lg:gap-x-10"
      data-trust-row=""
    >
      {ITEMS.map((k) => (
        <li
          key={k}
          className="flex flex-col items-center gap-3 text-center text-sm leading-snug sm:text-base"
        >
          <span
            aria-hidden="true"
            className="bg-ink text-canvas grid size-10 flex-none place-items-center rounded-full sm:size-12"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5 fill-none stroke-current [stroke-width:1.75] [stroke-linecap:round] [stroke-linejoin:round] sm:size-6"
            >
              {ICON[k]}
            </svg>
          </span>
          <span className="flex flex-col gap-0.5">
            <b className="font-bold">{t(`${k}.title`)}</b>
            <span className="text-ink/70">{t(`${k}.body`)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
