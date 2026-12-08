import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LEDGER_KINDS, type LedgerKind } from '@yoyo/shared';
import { AdminMoney } from '@/components/admin/panel/AdminMoney';
import { first, pageOf } from '@/lib/search-params';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin' });
  return { title: `${t('money.title')} · Yoyo`, robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  return (
    <AdminMoney
      kind={
        LEDGER_KINDS.includes(first(query['kind']) as LedgerKind)
          ? (first(query['kind']) as LedgerKind)
          : undefined
      }
      page={pageOf(query['page'])}
    />
  );
}
