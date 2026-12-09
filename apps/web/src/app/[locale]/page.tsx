import type { CatalogQuery, Locale } from '@yoyo/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SearchBox } from '@/components/catalog/SearchBox';
import { HomeSlide } from '@/components/home-slides/HomeSlide';
import { RecentSlide } from '@/components/home-slides/RecentSlide';
import { StartSlide } from '@/components/home-slides/StartSlide';
import { LendCalculator } from '@/components/market/LendCalculator';
import { TrustRow } from '@/components/market/TrustRow';
import { LetterRise } from '@/components/motion/LetterRise';
import { JsonLd } from '@/components/seo/JsonLd';
import { loadSearch } from '@/lib/catalog/server-api';
import { displayFit } from '@/lib/display-fit';
import { pageMetadata } from '@/lib/seo';
import { CONTACT_EMAIL, SITE_URL } from '@/lib/site';

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'pages.home' });
  return pageMetadata({
    locale: locale as Locale,
    path: '/',
    title: t('title'),
    description: t('description'),
    brand: false,
  });
}

/** Who runs the site and how to search it, for search engines (schema.org). */
function structuredData(description: string) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Yoyo',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/icon.svg`,
      email: CONTACT_EMAIL,
      areaServed: ['LV', 'EE', 'LT'],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'Yoyo',
      url: `${SITE_URL}/`,
      description,
      inLanguage: ['en', 'lv', 'ru'],
      publisher: { '@id': `${SITE_URL}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/search?q={query}`,
        'query-input': 'required name=query',
      },
    },
  ];
}

/**
 * The home (owner, 2026-11-29): four slides, each a full screen, everything on the centre axis, nothing
 * that another page already holds.
 *
 *   1. the search — the promise, the big search box, the four guarantees at its foot;
 *   2. recently viewed — what this browser opened (what is new, before it opened anything);
 *   3. your things can earn — the calculator, on the flat moment slide;
 *   4. start — rent or lend, two large cards.
 *
 * The categories are the catalog page's (the header links to it), the questions are the FAQ page's.
 */
export default async function HomePage({ params }: Params) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [meta, t, ts] = await Promise.all([
    getTranslations('pages.home'),
    getTranslations('market'),
    getTranslations('catalog.search'),
  ]);
  const newest = await loadSearch({ sort: 'new', page: 1 } as CatalogQuery);
  const fresh = newest.ok ? newest.data.items : [];
  const lines = [t('hero.line1'), t('hero.line2')];

  return (
    <main className="flex flex-1 flex-col" data-market-home="">
      <JsonLd data={structuredData(meta('description'))} />

      <HomeSlide id="search" first labelledBy="home-title">
        {/* One group on the centre of the slide (no band of air between the search and the guarantees). */}
        <div className="@container flex w-full flex-col items-center gap-[clamp(2rem,5.5vh,4rem)]">
          <h1
            id="home-title"
            // As large as the page allows: its longest word always fits the line, on a 320px phone too.
            style={displayFit(lines.join(' '), { min: '2.5rem', max: 'min(13rem, 22vh)' })}
            className="font-display text-display-fit w-full leading-[0.92] font-black tracking-[-0.01em] uppercase"
          >
            {lines.map((line) => (
              <span key={line} className="block">
                <LetterRise text={line} stagger={18} />
              </span>
            ))}
          </h1>
          <div data-card-rise="" className="w-full max-w-4xl">
            <SearchBox size="hero" label={ts('label')} />
          </div>
          <div className="mt-[clamp(0.5rem,3vh,2.5rem)] w-full">
            <TrustRow />
          </div>
        </div>
      </HomeSlide>

      <RecentSlide fresh={fresh} />

      <LendCalculator />

      <StartSlide />
    </main>
  );
}
