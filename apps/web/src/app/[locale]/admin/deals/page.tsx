import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BOOKING_STATUSES, type BookingStatus } from '@yoyo/shared';
import { AdminDeals } from '@/components/admin/panel/AdminDeals';
import { first, pageOf } from '@/lib/search-params';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin' });
  return { title: `${t('deals.title')} · Yoyo`, robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  return (
    <AdminDeals
      view={{
        disputed: first(query['view']) === 'disputes',
        status: BOOKING_STATUSES.includes(first(query['status']) as BookingStatus)
          ? (first(query['status']) as BookingStatus)
          : undefined,
        page: pageOf(query['page']),
      }}
    />
  );
}
