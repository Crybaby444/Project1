'use client';

import { COUNTRY_CODES, countryName, type Country } from '@yoyo/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { useState, useTransition } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { saveCountry } from '@/lib/country/country';

/**
 * The country the catalog shows (owner: the Baltic states since 2026-11-19, one country at a time; nobody in Riga
 * rents from Paris). A small pill with the code; a dialog with every country by its name in the page's
 * language. The choice is kept in a cookie and the page is drawn again in that country.
 */
export function CountryPicker({ country, grouped = false }: { country: Country; /** Inside the header's group of preferences: no outline of its own from lg. */ grouped?: boolean }) {
  const t = useTranslations('country');
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const named = COUNTRY_CODES.map((code) => ({ code, name: countryName(code, locale) })).sort((a, b) => a.name.localeCompare(b.name, locale));

  function choose(code: Country) {
    saveCountry(code);
    setOpen(false);
    start(() => router.refresh());
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-busy={pending || undefined}
        data-country-picker=""
        className={`border-ink/15 hover:border-ink/50 bg-surface rounded-pill inline-flex h-10 items-center gap-1.5 border px-3 text-sm font-bold transition-colors ${grouped ? 'lg:hover:bg-ink/[0.06] lg:h-9 lg:border-transparent lg:bg-transparent' : ''}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </svg>
        {/* The name read out holds the visible code too (WCAG 2.5.3, label in name). */}
        <span className="sr-only">{t('button', { name: countryName(country, locale) })} </span>
        {country}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('title')} wide>
        <p className="text-ink/75 mb-5 text-base leading-relaxed">{t('lead')}</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {named.map(({ code, name }) => (
            <li key={code}>
              <button
                type="button"
                onClick={() => choose(code)}
                aria-pressed={code === country}
                className={`rounded-media flex min-h-12 w-full items-center gap-2 border px-3 text-left text-base font-semibold transition-colors ${
                  code === country ? 'bg-ink text-canvas border-ink' : 'border-ink/15 hover:border-ink'
                }`}
              >
                <span className="text-xs font-bold opacity-60 tabular-nums">{code}</span>
                <span className="flex-1">{name}</span>
                {code === country && (
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2.5]">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
