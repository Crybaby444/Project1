'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useSession } from '@/lib/session/SessionProvider';

/**
 * A few words about the person, in the profile's head on the centre axis (owner, 2026-11-26: one style for
 * every block; a separate huge "About" heading over one short line read as a mistake). Your own profile
 * without them asks for them, with a link to where they are written.
 */
export function ProfileAbout({ userId, about }: { userId: string; about: string | null }) {
  const t = useTranslations('profile');
  const { user } = useSession();
  if (about) {
    return (
      <p className="text-ink/85 max-w-[60ch] text-base leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line">
        {about}
      </p>
    );
  }
  if (user?.id !== userId) return null;
  return (
    <Link
      href="/settings"
      className="text-ink/70 hover:text-ink text-sm font-semibold underline decoration-1 underline-offset-4"
    >
      {t('addAbout')}
    </Link>
  );
}
