import type { CatalogQuery, Locale } from '@yoyo/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Breadcrumbs } from '@/components/catalog/Breadcrumbs';
import { CategoryIndex } from '@/components/catalog/CategoryIndex';
import { coversByRoot } from '@/lib/catalog/categories';
import { loadCategories, loadCategoryOverview, loadSearch } from '@/lib/catalog/server-api';
import { PageHeader } from '@/components/ui/PageHeader';
import { localePath, seoMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: 'catalog' });
  return {
    title: `${t('allTitle')} · Yoyo`,
    description: t('allDescription'),
    ...seoMetadata({ canonical: localePath(locale, '/c'), robots: { index: true, follow: true } }),
  };
}

/**
 * The catalog (`/c`): the categories, and only them (owner, 2026-11-29: the catalog lives in one place — the
 * header links here, the home no longer lists it). The title carries how many things it holds. What is new
 * and what this browser viewed are the home's.
 */
export default async function CategoriesPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations('catalog');
  const [tree, overview] = await Promise.all([loadCategories(), loadCategoryOverview()]);
  const counts = overview?.counts;
  const total = counts ? Object.values(counts).reduce((sum, n) => sum + n, 0) : undefined;
  // Each category's own newest covers; an API one release behind gives none, so the newest page stands in.
  const newest = overview?.covers ? null : await loadSearch({ sort: 'new', page: 1 } as CatalogQuery);
  const covers = overview?.covers
    ? Object.fromEntries(
        Object.entries(overview.covers).map(([root, list]) => [root, list.map((cover) => cover.thumb)]),
      )
    : tree.ok && newest?.ok
      ? coversByRoot(tree.data, newest.data.items)
      : undefined;
  return (
    <main className="page page-y stack-page">
      <PageHeader
        title={t('allTitle')}
        count={total}
        crumbs={
          <Breadcrumbs
            items={[{ label: t('breadcrumbs.home'), href: '/' }, { label: t('breadcrumbs.catalog') }]}
            label={t('breadcrumbs.label')}
          />
        }
      />
      {!tree.ok ? (
        <p role="alert" className="text-center font-bold">
          {t('error.body')}
        </p>
      ) : (
        <CategoryIndex roots={tree.data} locale={locale} counts={counts} covers={covers} />
      )}
    </main>
  );
}
