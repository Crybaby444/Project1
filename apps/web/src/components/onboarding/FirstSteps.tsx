'use client';

import { useNow, useTranslations } from 'next-intl';
import { RetryAfterNotice } from '@/components/auth/RetryAfterNotice';
import { useResendVerification } from '@/components/auth/use-resend-verification';
import { Button } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import { Sheet } from '@/components/ui/Sheet';
import { useDealsSummary } from '@/lib/deals/queries';
import { useMyListings } from '@/lib/listings/queries';
import { useSession } from '@/lib/session/SessionProvider';

/** How long a new account sees its first steps: its first month (the month it rents without a fee). */
const FIRST_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

type Step = { key: 'account' | 'email' | 'identity' | 'about' | 'first'; done: boolean; href?: string };

/**
 * A new account's first steps (owner, 2026-11-26: make using Yoyo as positive as possible): what is done and
 * what is left to rent and lend safely, each with its way there, and the first month without a service fee.
 * Shown to the signed-in person only, on their own profile, in their first month, until every step is done;
 * then it is gone (owner, 2026-11-28: not on the home). Confirming the email is asked here, with "send again"
 * on its step, instead of a strip under the header on every page.
 */
export function FirstSteps({ tone = 'night', forUserId }: { tone?: 'night' | 'quiet'; forUserId?: string }) {
  const t = useTranslations('firstSteps');
  const { user, status } = useSession();
  const signedIn = status === 'authenticated' && !!user && user.role !== 'ADMIN';
  const listings = useMyListings(signedIn ? 'ALL' : null);
  const deals = useDealsSummary(signedIn);
  const now = useNow({ updateInterval: 60 * 60 * 1000 });
  if (!signedIn || !user) return null;
  // On a profile: only on one's own.
  if (forUserId && forUserId !== user.id) return null;
  if (now.getTime() - new Date(user.createdAt).getTime() > FIRST_MONTH_MS) return null;
  if (listings.isPending || deals.isPending) return null;

  const hasFirst =
    (listings.data?.length ?? 0) > 0 ||
    (deals.data ? deals.data.renter.open + deals.data.owner.open > 0 : false);
  // The account itself counts: a new person starts at 1 of 5, already on the way, not at nothing.
  const steps: Step[] = [
    { key: 'account', done: true },
    { key: 'email', done: user.emailVerified },
    { key: 'identity', done: user.identityVerified, href: '/verify-identity' },
    { key: 'about', done: Boolean(user.about?.trim() && user.city), href: '/settings' },
    { key: 'first', done: hasFirst, href: '/c' },
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;

  return (
    <Sheet
      tone={tone}
      aria-labelledby="first-steps"
      className="flex w-full flex-col gap-5"
      data-first-steps=""
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex flex-wrap items-baseline justify-center gap-x-4 gap-y-2">
          <h2 id="first-steps" className="type-block">
            {t('title')}
          </h2>
          <span className="border-ink/25 rounded-pill inline-flex min-h-8 -translate-y-1 items-center border px-3 text-sm font-bold tabular-nums">
            <span aria-hidden="true">
              {done} / {steps.length}
            </span>
            <span className="sr-only">{t('progress', { done, total: steps.length })}</span>
          </span>
        </div>
        {/* How far, at a glance: one flat segment per step, the done ones in the blue. */}
        <span data-progress="" aria-hidden="true" className="grid w-full max-w-sm grid-cols-5 gap-1.5">
          {steps.map((step) => (
            <span
              key={step.key}
              data-done={step.done ? '' : undefined}
              className={`h-1.5 rounded-full ${step.done ? 'bg-accent' : 'bg-ink/10'}`}
            />
          ))}
        </span>
      </div>
      <ol className="border-ink/10 divide-ink/10 m-0 flex list-none flex-col divide-y border-y p-0">
        {steps.map((step) => (
          <li key={step.key} data-step={step.key} data-done={step.done || undefined}>
            <StepRow
              step={step}
              label={t(`steps.${step.key}.title`)}
              hint={step.done ? t('done') : t(`steps.${step.key}.hint`)}
              action={step.key === 'email' && !step.done ? <ResendButton /> : undefined}
            />
          </li>
        ))}
      </ol>
      <p className="text-ink/80 flex items-center justify-center gap-2 text-center text-sm leading-relaxed">
        <span aria-hidden="true" className="bg-accent size-2 shrink-0 rounded-full" />
        {t('welcome')}
      </p>
    </Sheet>
  );
}

/** "Send again" for the confirmation email, on its step; a countdown when asked too often. */
function ResendButton() {
  const t = useTranslations('banner.verifyEmail');
  const { resend, busy, retryInSeconds } = useResendVerification();
  return (
    <span className="flex shrink-0 flex-col items-end gap-1">
      <Button
        variant="ghost"
        size="md"
        onClick={resend}
        loading={busy}
        disabled={retryInSeconds > 0}
        className="min-h-9 px-3.5 text-xs"
      >
        {t('resend')}
      </Button>
      <RetryAfterNotice seconds={retryInSeconds} inline />
    </span>
  );
}

/**
 * After the first month the steps are gone, but an unconfirmed email is still asked for on one's own
 * profile: one quiet row with "send again" (it used to be a strip under the header on every page).
 */
export function EmailReminder({ forUserId }: { forUserId: string }) {
  const t = useTranslations('banner.verifyEmail');
  const { user, status } = useSession();
  const now = useNow({ updateInterval: 60 * 60 * 1000 });
  if (
    status !== 'authenticated' ||
    !user ||
    user.id !== forUserId ||
    user.emailVerified ||
    user.role === 'ADMIN'
  )
    return null;
  // In the first month the first steps ask for it (with the same button).
  if (now.getTime() - new Date(user.createdAt).getTime() <= FIRST_MONTH_MS) return null;
  return (
    <Sheet
      pad="sm"
      aria-label={t('title')}
      className="flex w-full flex-wrap items-center justify-between gap-3"
      data-email-reminder=""
    >
      <p className="m-0 font-bold">{t('title')}</p>
      <ResendButton />
    </Sheet>
  );
}

function StepRow({
  step,
  label,
  hint,
  action,
}: {
  step: Step;
  label: string;
  hint: string;
  action?: React.ReactNode;
}) {
  const body = (
    <>
      <span
        aria-hidden="true"
        className={`grid size-7 shrink-0 place-items-center rounded-full border ${step.done ? 'bg-accent text-accent-fg border-accent' : 'border-ink/35'}`}
      >
        {step.done && (
          <svg
            viewBox="0 0 24 24"
            className="size-4 fill-none stroke-current [stroke-width:2.5] [stroke-linecap:round] [stroke-linejoin:round]"
          >
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`font-bold ${step.done ? 'text-ink/60 line-through decoration-1' : ''}`}>
          {label}
        </span>
        <span className="text-ink/70 text-sm">{hint}</span>
      </span>
    </>
  );
  const row = 'flex min-h-16 items-center gap-3 py-3';
  return step.done || !step.href ? (
    <div className={`${row} ${action ? 'flex-wrap' : ''}`}>
      {body}
      {action}
    </div>
  ) : (
    <Link href={step.href} className={`${row} group hover:text-ink transition-colors`}>
      {body}
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="text-ink/45 ease-yoyo size-5 shrink-0 fill-none stroke-current [stroke-width:1.75] transition-transform duration-200 [stroke-linecap:round] [stroke-linejoin:round] group-hover:translate-x-0.5"
      >
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
  );
}
