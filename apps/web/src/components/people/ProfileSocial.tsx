'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { MessageOwnerButton } from '@/components/chat/MessageOwnerButton';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { usePeopleOf } from '@/lib/people/queries';
import { useSession } from '@/lib/session/SessionProvider';
import { FollowButton } from './FollowButton';
import { PersonCard } from './PersonCard';

type List = 'followers' | 'following';

type Figure = { key: string; value: string; label: string; onClick?: () => void };

/**
 * The profile's figures and actions, on the centre axis (owner, 2026-11-29: a thought-through profile with
 * nothing repeated). One row between hairlines with only what has happened — deals, the rating, followers
 * (opens the list), following (opens the list), reviews — and the actions under it: on someone else's
 * profile Follow and Write; on your own Edit profile (Share sits in the card's corner). Your deals, wallet, messages and
 * notifications are the header's and the account menu's, so they are not repeated here.
 */
export function ProfileSocial({
  userId,
  name,
  followers,
  following,
  reviews,
  deals,
  rating = null,
}: {
  userId: string;
  name: string;
  followers: number;
  following: number;
  reviews: number;
  deals: number;
  /** The average of the reviews, when there are any. */
  rating?: number | null;
}) {
  const t = useTranslations('people');
  const tp = useTranslations('profile');
  const format = useFormatter();
  const { user } = useSession();
  const mine = user?.id === userId;
  const [delta, setDelta] = useState(0);
  const [open, setOpen] = useState<List | null>(null);
  const people = usePeopleOf(userId, open);

  // Only what has happened is counted (owner, 2026-11-26): no row of zeros on a new person's profile.
  const figures: Figure[] = [
    deals > 0 && { key: 'deals', value: format.number(deals), label: tp('deals', { count: deals }) },
    rating !== null &&
      rating > 0 && {
        key: 'rating',
        value: `${format.number(rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}★`,
        label: tp('hero.rating'),
      },
    followers + delta > 0 && {
      key: 'followers',
      value: format.number(followers + delta),
      label: t('followers', { count: followers + delta }),
      onClick: () => setOpen('followers'),
    },
    following > 0 && {
      key: 'following',
      value: format.number(following),
      label: t('followingCount', { count: following }),
      onClick: () => setOpen('following'),
    },
    reviews > 0 && { key: 'reviews', value: format.number(reviews), label: t('reviews', { count: reviews }) },
  ].filter((f): f is Figure => Boolean(f));

  return (
    <div className="flex w-full flex-col items-center gap-6" data-profile-social="">
      {figures.length > 0 && (
        <ul
          data-profile-figures=""
          className="border-ink/10 m-0 flex w-full list-none flex-wrap justify-center gap-y-5 border-y p-0 py-5"
        >
          {figures.map((figure) => {
            const inner = (
              <>
                <span className="font-display block text-4xl leading-none font-black tabular-nums">
                  {figure.value}
                </span>
                <span className="text-ink/70 block text-sm font-semibold">{figure.label}</span>
              </>
            );
            return (
              <li key={figure.key} className="flex w-1/2 justify-center">
                {figure.onClick ? (
                  <button
                    type="button"
                    onClick={figure.onClick}
                    className="flex flex-col items-center gap-1.5 rounded-md transition-opacity hover:opacity-70"
                  >
                    {inner}
                  </button>
                ) : (
                  <span className="flex flex-col items-center gap-1.5">{inner}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {mine ? (
          <>
            <Button href="/settings" size="md">
              {tp('edit')}
            </Button>
          </>
        ) : (
          <>
            <FollowButton userId={userId} name={name} onChange={(on) => setDelta((d) => d + (on ? 1 : -1))} />
            <MessageOwnerButton ownerId={userId} label={t('write')} size="md" />
          </>
        )}
      </div>

      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open === 'followers' ? tp('followersOf', { name }) : tp('followingOf', { name })}
      >
        {people.isPending ? (
          <p className="text-ink/70">{tp('loading')}</p>
        ) : (people.data ?? []).length === 0 ? (
          <p className="text-ink/70">
            {open === 'followers' ? tp('noFollowers', { name }) : tp('noFollowing', { name })}
          </p>
        ) : (
          // A person's card is the list item itself; following a link to a profile closes the list.
          <ul
            className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto text-left"
            onClick={(event) => (event.target as HTMLElement).closest('a') && setOpen(null)}
          >
            {(people.data ?? []).map((person) => (
              <PersonCard key={person.id} person={person} />
            ))}
          </ul>
        )}
      </Dialog>
    </div>
  );
}
