import { isLocale, type Locale } from '@yoyo/shared';

/** A moment as ISO 8601 for a response, or null when there is none. */
export const iso = (date: Date | null | undefined): string | null => date?.toISOString() ?? null;

/**
 * A calendar day for people: "March 2, 2027", "2 марта 2027 г.", and "02.03.2027." in Latvian, whose
 * long dates come in the nominative ("2. marts") and read wrong inside a sentence.
 */
export function formatDay(day: string, locale: string): string {
  const known: Locale = isLocale(locale) ? locale : 'en';
  const style: Intl.DateTimeFormatOptions =
    known === 'lv' ? { day: '2-digit', month: '2-digit', year: 'numeric' } : { dateStyle: 'long' };
  return new Intl.DateTimeFormat(known, { ...style, timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));
}

/**
 * The same day inside a sentence of an email. Russian loses its year mark: «30 ноября 2026 г.» ends with a
 * period that doubled the sentence's own («…по 30 ноября 2026 г.. Yoyo хранит…»). The contract keeps the
 * full form (`formatDay`).
 */
export function formatDayInText(day: string, locale: string): string {
  return formatDay(day, locale).replace(/\s*г\.$/u, '');
}
