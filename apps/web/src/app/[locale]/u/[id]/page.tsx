import { ReportButton } from '@/components/reports/ReportButton';
import type { Locale } from '@yoyo/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ProfileTabs } from '@/components/profile/ProfileTabs';
import { ProfileHero } from '@/components/profile/ProfileHero';
import { loadProfile } from '@/lib/catalog/server-api';
import { profileSeo, seoMetadata } from '@/lib/seo';
import { EmailReminder, FirstSteps } from '@/components/onboarding/FirstSteps';

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = (await params) as { locale: Locale; id: string };
  const loaded = await loadProfile(id);
  if (!loaded.ok) return {};
  const t = await getTranslations({ locale, namespace: 'profile' });
  const { user, listings } = loaded.data;
  return {
    title: `${t('title', { name: user.name })} · Yoyo`,
    description: t('description', { name: user.name, count: listings.length }),
    // Under every language the canonical is the English address, and there are no hreflang variants
    // (the proxy drops next-intl's Link header): the page is the same person in any language.
    ...seoMetadata(profileSeo(user.id, listings.length)),
  };
}

/** Someone's public page `/u/{id}`: who they are as everyone may see it, and their items. */
export default async function ProfilePage({ params }: Props) {
  const { locale, id } = (await params) as { locale: Locale; id: string };
  setRequestLocale(locale);
  const loaded = await loadProfile(id);
  if (!loaded.ok) {
    if (loaded.status === 404) notFound();
    throw new Error(`The profile could not be loaded (${loaded.status})`);
  }
  const { user, listings } = loaded.data;

  // Two columns on a computer (owner, 2026-11-29: "too much empty space" in the profile too): the person's card
  // on the left, staying in view, and what they have on the right; one column on a phone, the card first.
  return (
    <main className="page page-y">
      <div className="grid items-start gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-10 xl:gap-12">
        <aside className="flex flex-col gap-3 lg:sticky lg:top-24">
          <ProfileHero user={user} />
          <ReportButton target="USER" id={user.id} ownerId={user.id} className="self-center" />
        </aside>
        <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
          <FirstSteps tone="quiet" forUserId={user.id} />
          <EmailReminder forUserId={user.id} />
          <ProfileTabs listings={listings} name={user.name} userId={user.id} reviewCount={user.reviewCount} />
        </div>
      </div>
    </main>
  );
}
