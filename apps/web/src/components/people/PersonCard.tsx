'use client';

import type { PersonCard as Person } from '@yoyo/shared';
import { useTranslations } from 'next-intl';
import { initials } from '@/components/item/OwnerCard';
import { Link } from '@/i18n/navigation';
import { FollowButton } from './FollowButton';

/** A person in search results and follow lists: initials, name, city, items and followers, Follow. */
export function PersonCard({ person }: { person: Person }) {
  const t = useTranslations('people');
  return (
    <li
      className="sheet border-ink/15 rounded-media flex items-center gap-4 border p-4 sm:p-5"
      data-person={person.id}
    >
      <span
        aria-hidden="true"
        className="bg-accent-soft text-accent font-display grid size-14 shrink-0 place-items-center rounded-full text-2xl font-black"
      >
        {initials(person.name)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link href={`/u/${person.id}`} className="truncate font-bold underline-offset-4 hover:underline">
          {person.name}
        </Link>
        <span className="text-ink/70 truncate text-sm">
          {[
            person.username && person.name !== `@${person.username}` ? `@${person.username}` : null,
            person.city,
            t('itemsCount', { count: person.listingCount }),
            `${person.followers} ${t('followers', { count: person.followers })}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>
      <FollowButton userId={person.id} name={person.name} />
    </li>
  );
}
