import { DEFAULT_BOOKING_SETTINGS } from '@yoyo/domain';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

/**
 * What every rental keeps, under a category's results and on an item page (SEO audit 2026-11-16: thin
 * pages; the rules also answer the first question of someone renting from a stranger).
 */
export async function RentalRules({ name, id = 'rental-rules' }: { name: string; id?: string }) {
  const t = await getTranslations('categoryIntro.about');
  return (
    <section
      aria-labelledby={id}
      className="border-ink/15 flex flex-col items-center gap-8 border-t pt-10 text-center sm:pt-14"
    >
      <h2 id={id} className="type-section max-w-[24ch]">
        {t('title', { name })}
      </h2>
      <ul className="m-0 grid w-full max-w-5xl list-none gap-x-10 gap-y-4 p-0 text-left sm:grid-cols-2">
        {(['a', 'b', 'c', 'd'] as const).map((k) => (
          <li key={k} className="flex gap-3 text-base leading-relaxed">
            <span aria-hidden="true" className="bg-ink mt-[0.6em] size-1.5 flex-none rounded-full" />
            {t(`points.${k}`, { hours: DEFAULT_BOOKING_SETTINGS.inspectionHours })}
          </li>
        ))}
      </ul>
      <Link href="/what-is-yoyo" className="text-base font-bold underline decoration-1 underline-offset-4">
        {t('more')}
      </Link>
    </section>
  );
}
