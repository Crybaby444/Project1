'use client';

import type { PublicUser } from '@yoyo/shared';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { initials } from '@/components/item/OwnerCard';
import { LanguageLinks } from '@/components/ui/LanguageLinks';
import { useToast } from '@/components/ui/Toast';
import { Link, useRouter } from '@/i18n/navigation';
import { useSession } from '@/lib/session/SessionProvider';

const ROW = 'flex min-h-14 items-center justify-between gap-3 text-lg font-semibold';

/**
 * The account on a phone (owner, 2026-11-29: nothing repeated, everything in its place): the You tab opens
 * this sheet instead of a second account button in the slim header. The same places as the header's account
 * menu on a computer — your profile, your deals (with how many wait for you), the wallet, the settings — plus
 * the language, which a signed-in phone has nowhere else, and signing out.
 */
export function AccountSheet({
  user,
  open,
  onClose,
  waiting = 0,
}: {
  user: PublicUser;
  open: boolean;
  onClose(): void;
  waiting?: number;
}) {
  const t = useTranslations('header');
  const td = useTranslations('dealsMenu');
  const tm = useTranslations('mySpace');
  const tl = useTranslations('language');
  const { signOut } = useSession();
  const router = useRouter();
  const toast = useToast();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // A tablet turned to landscape reaches a computer's width, where the sheet is hidden and the header's menu
  // takes over: close it, or the page would stay behind a modal no one can see.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia('(min-width: 1024px)');
    const follow = () => {
      if (wide.matches) onClose();
    };
    follow();
    wide.addEventListener('change', follow);
    return () => wide.removeEventListener('change', follow);
  }, [open, onClose]);

  async function onSignOut() {
    onClose();
    await signOut();
    router.push('/');
    toast.show(t('signedOut'));
  }

  return (
    <dialog
      ref={dialog}
      aria-label={t('account')}
      onClose={onClose}
      onClick={(event) => {
        if (
          event.target === dialog.current ||
          (event.target as HTMLElement).closest('a[href]:not([hreflang])')
        )
          onClose();
      }}
      className="bg-canvas text-ink open:animate-sheet-up rounded-t-float m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-y-auto p-0 backdrop:bg-[color-mix(in_srgb,var(--night)_55%,transparent)] lg:hidden"
      data-account-sheet=""
    >
      <div className="flex flex-col gap-6 px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))]">
        <span aria-hidden="true" className="bg-ink/20 mx-auto h-1.5 w-12 rounded-full" />
        <div className="flex flex-col items-center gap-3 text-center">
          <span
            aria-hidden="true"
            className="bg-accent text-accent-fg font-display grid size-16 place-items-center rounded-full text-2xl font-black"
          >
            {initials(user.name)}
          </span>
          <span className="flex min-w-0 flex-col gap-1">
            <span className="type-block [overflow-wrap:anywhere]">{user.name}</span>
            <span className="text-ink/70 text-sm [overflow-wrap:anywhere]">{user.email}</span>
          </span>
        </div>
        <ul className="border-ink/10 divide-ink/10 divide-y border-y">
          <li>
            <Link href={`/u/${user.id}`} className={ROW}>
              {tm('menu')}
              <Arrow />
            </Link>
          </li>
          <li>
            <Link href="/bookings" className={ROW}>
              <span className="flex items-center gap-2">
                {td('myDeals')}
                {waiting > 0 && (
                  <span className="bg-accent text-accent-fg rounded-pill inline-flex min-h-6 min-w-6 items-center justify-center px-2 text-xs font-bold tabular-nums">
                    <span aria-hidden="true">{waiting}</span>
                    <span className="sr-only">{td('waiting', { count: waiting })}</span>
                  </span>
                )}
              </span>
              <Arrow />
            </Link>
          </li>
          <li>
            <Link href="/wallet" className={ROW}>
              {td('wallet')}
              <Arrow />
            </Link>
          </li>
          <li>
            <Link href="/settings" className={ROW}>
              {t('settings')}
              <Arrow />
            </Link>
          </li>
        </ul>
        <LanguageLinks label={tl('label')} className="flex justify-center" />
        <button
          type="button"
          onClick={onSignOut}
          className="text-ink/75 hover:text-ink mx-auto inline-flex min-h-11 items-center px-4 text-base font-bold underline decoration-1 underline-offset-4"
        >
          {t('signOut')}
        </button>
      </div>
    </dialog>
  );
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="text-ink/50 size-5 shrink-0 fill-none stroke-current [stroke-width:1.75] [stroke-linecap:round] [stroke-linejoin:round]"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
