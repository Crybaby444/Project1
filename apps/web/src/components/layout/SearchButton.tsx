'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { SearchBox } from '@/components/catalog/SearchBox';
import { usePathname } from '@/i18n/navigation';

/** A key press that is typing into something: the slash belongs to the field then, not to the search. */
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  Boolean(target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));

/** What was searched, on the results page (useSearchParams would need a Suspense boundary in the layout). */
const searchedWords = (pathname: string) =>
  pathname === '/search' ? (new URLSearchParams(window.location.search).get('q') ?? '') : '';

/**
 * The header's search (owner, 2026-11-29): one button in the same place on every page that, pressed, stretches
 * out into the field inside the bar itself ("not opening below — stretching in the navigation"); the links and
 * the preferences step aside while it is open (SiteHeader). The suggestions of categories, items and people fall
 * under the field. The slash key and Ctrl/⌘ K open it too (and, when it is open, go back to it); Escape and its
 * close button fold it back into the button with the focus on it; a search, a click elsewhere or a page change
 * fold it back too. On the results page the field holds what was searched.
 */
export function SearchButton({ open, onOpenChange }: { open: boolean; onOpenChange(open: boolean): void }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const [returns, setReturns] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const expand = () => {
    setQuery(searchedWords(pathname));
    onOpenChange(true);
  };
  const fold = (refocus: boolean) => {
    onOpenChange(false);
    if (refocus) setReturns((n) => n + 1);
  };

  // A page change folds it back.
  useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const slash =
        event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !typing(event.target);
      const command = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey);
      if (!slash && !command) return;
      event.preventDefault();
      const field = box.current?.querySelector('input');
      if (field) {
        field.focus();
        return;
      }
      setQuery(searchedWords(pathname));
      onOpenChange(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [pathname, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    // The words (on the results page) selected, so typing replaces them, as in an address bar.
    const field = box.current?.querySelector('input');
    field?.focus();
    field?.select();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      onOpenChange(false);
      setReturns((n) => n + 1);
    };
    const onDown = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) onOpenChange(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    if (returns > 0) button.current?.focus();
  }, [returns]);

  if (open) {
    return (
      <div
        ref={box}
        data-header-search=""
        className="animate-search-open flex min-w-0 flex-1 items-center gap-2 [--search-from:6rem] motion-reduce:animate-none lg:[--search-from:8rem]"
      >
        <SearchBox
          key={`bar-${query}`}
          compact
          initialQuery={query}
          label={t('search')}
          onGo={() => fold(false)}
          className="min-w-0 flex-1"
        />
        <button
          type="button"
          aria-label={t('closeSearch')}
          onClick={() => fold(true)}
          className="border-ink/15 hover:border-ink/50 bg-surface rounded-pill ease-yoyo grid size-10 shrink-0 place-items-center border transition-[transform,border-color] duration-150 active:scale-[0.94]"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
            <path
              d="m7 7 10 10M17 7 7 17"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <button
      ref={button}
      type="button"
      aria-label={t('search')}
      onClick={expand}
      data-search-button=""
      className="border-ink/15 hover:border-ink/50 bg-surface rounded-pill ease-yoyo inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 border text-sm font-semibold transition-[transform,background-color,border-color] duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96] lg:px-4"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] shrink-0">
        <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span aria-hidden="true" className="max-lg:hidden">
        {t('searchShort')}
      </span>
      <kbd
        aria-hidden="true"
        className="border-ink/20 text-ink/60 rounded-tile hidden h-5 min-w-5 items-center justify-center border px-1 font-sans text-xs font-bold xl:inline-flex"
      >
        /
      </kbd>
    </button>
  );
}
