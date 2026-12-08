import type { PublicProfile } from '@yoyo/shared';
import { getLocale, getTranslations } from 'next-intl/server';
import { answerSpeed, initials } from '@/components/item/OwnerCard';
import { ProfileSocial } from '@/components/people/ProfileSocial';
import { ShareButton } from '@/components/catalog/ShareButton';
import { Sheet } from '@/components/ui/Sheet';
import { ProfileAbout } from './ProfileAbout';
import { displayFit } from '@/lib/display-fit';
import { sinceLabel } from '@/lib/month-label';

function Mark({ children, strong = false }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <li
      className={`rounded-pill inline-flex min-h-8 items-center gap-1.5 border px-3 text-sm font-semibold ${strong ? 'border-accent bg-accent-soft' : 'border-ink/15'}`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`size-3.5 ${strong ? 'text-accent' : 'text-ink/60'}`}
      >
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {children}
    </li>
  );
}

/**
 * Who the person is (owner, 2026-11-29: "the profile looks unthought", then "too much empty space"): one card,
 * the left column of the profile on a computer (it stays in view beside the items) and the top on a phone.
 * On its centre axis, in the order a person reads someone: their mark and name; where and since when; what is
 * confirmed; their own few words; what has happened (deals, rating, followers, reviews, two to a line) and the
 * actions (ProfileSocial). One place for each fact, nothing the header holds.
 */
export async function ProfileHero({ user }: { user: PublicProfile['user'] }) {
  const t = await getTranslations('item.owner');
  const tp = await getTranslations('profile.hero');
  const locale = await getLocale();
  const since = sinceLabel(user.memberSince, locale);
  const answers = answerSpeed(user.responseMinutes);
  const marks = [
    user.identityVerified && (
      <Mark key="identity" strong>
        {t('identityVerified')}
      </Mark>
    ),
    user.emailVerified && <Mark key="email">{t('emailVerified')}</Mark>,
    user.phoneVerified && <Mark key="phone">{t('phoneVerified')}</Mark>,
    answers && <Mark key="answers">{t(`answers.${answers}`)}</Mark>,
  ].filter(Boolean);
  return (
    <Sheet
      aria-labelledby="profile-name"
      className="@container relative flex flex-col items-center gap-5 px-5 py-8 text-center sm:px-6"
      data-profile-hero=""
    >
      {/* Sharing the profile is a corner of its card, so the actions under it stay one row. */}
      <div className="absolute top-3 right-3">
        <ShareButton title={user.name} withoutQuery />
      </div>
      <span
        aria-hidden="true"
        className="font-display bg-accent text-accent-fg grid size-24 shrink-0 place-items-center rounded-full text-4xl font-black"
      >
        {initials(user.name)}
      </span>
      <div className="flex w-full flex-col items-center gap-2">
        <h1
          id="profile-name"
          lang={locale}
          style={displayFit(user.name, { min: '1.75rem', max: 'var(--text-display-l)' })}
          className="font-display text-display-fit w-full leading-[0.9] font-black [overflow-wrap:anywhere] uppercase"
        >
          {user.name}
        </h1>
        <p className="text-ink/70 text-base">
          {user.city ? `${user.city} · ${tp('memberSince', { since })}` : tp('memberSince', { since })}
        </p>
      </div>
      {marks.length > 0 && <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">{marks}</ul>}
      <ProfileAbout userId={user.id} about={user.about} />
      <ProfileSocial
        userId={user.id}
        name={user.name}
        followers={user.followers ?? 0}
        following={user.following ?? 0}
        reviews={user.reviewCount}
        deals={user.completedDeals}
        rating={user.rating}
      />
    </Sheet>
  );
}
