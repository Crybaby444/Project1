'use client';

import { LOCALES, type Locale } from '@yoyo/shared';
import { useLocale, useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';
import { shouldAnimateLanguageChange, switchLanguage } from '@/components/ui/switch-language';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { useRememberLocale } from '@/lib/locale/use-locale-choice';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * The three languages as a row of links, each written in its own language, with the same animated switch
 * as the header's menu. Used where a menu button has no room: the account sheet of a phone (owner,
 * 2026-11-29: one place for the language at each width). After a switch the focus returns to the current
 * language, where the person was.
 */
export function LanguageLinks({ label, className = '' }: { label: string; className?: string }) {
  const t = useTranslations('language');
  const current = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const remember = useRememberLocale();

  function onClick(event: MouseEvent<HTMLAnchorElement>, locale: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (locale === current) return;
    event.preventDefault();
    remember(locale as Locale);
    void switchLanguage({
      locale,
      navigate: () => router.push(pathname, { locale, scroll: false }),
      animate: shouldAnimateLanguageChange(
        prefersReducedMotion(),
        typeof document.startViewTransition === 'function',
      ),
      afterSwitch: () => {
        if (document.activeElement && document.activeElement !== document.body) return;
        document.querySelector<HTMLElement>('[data-language-link="current"]')?.focus({ preventScroll: true });
      },
    });
  }

  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-wrap gap-1">
        {LOCALES.map((locale) => {
          const active = locale === current;
          return (
            <li key={locale}>
              <Link
                href={pathname}
                locale={locale}
                prefetch={false}
                hrefLang={locale}
                lang={locale}
                aria-current={active ? 'true' : undefined}
                data-language-link={active ? 'current' : undefined}
                onClick={(event) => onClick(event, locale)}
                className={`rounded-pill inline-flex min-h-10 items-center border px-4 text-sm font-bold transition-colors duration-200 ${
                  active
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-ink/15 text-ink/75 hover:text-ink hover:border-ink/40'
                }`}
              >
                {t(locale)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
