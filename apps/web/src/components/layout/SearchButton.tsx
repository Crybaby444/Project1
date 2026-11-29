'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { SearchBox } from '@/components/catalog/SearchBox';
import { usePathname } from '@/i18n/navigation';

/** A key press that is typing into something: the slash belongs to the field then, not to the search. */
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && Boolean(target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));

/**
 * The header's search (owner, 2026-11-29: "the search is there, then it isn't — remove it or make it a
 * button"): one button in the same place on every page, the home too. It opens the search under the bar —
 * a box with suggestions of categories, items and people — and so do the slash key and Ctrl/⌘ K. On the
 * results page the box holds what was searched, to change the words. Escape or a click outside closes it, and
 * a page change does too.
 */
export function SearchButton() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [returns, setReturns] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    // The address after a page change (useSearchParams would need a Suspense boundary in the layout).
    /* eslint-disable react-hooks/set-state-in-effect -- follows the address after each navigation */
    setQuery(pathname === '/search' ? (new URLSearchParams(window.location.search).get('q') ?? '') : '');
    setOpen(false);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const slash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !typing(event.target);
      const command = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey);
      if (!slash && !command) return;
      event.preventDefault();
      if (pathname === '/search') setQuery(new URLSearchParams(window.location.search).get('q') ?? '');
      setOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector('input')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      setReturns((n) => n + 1);
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  useEffect(() => {
    if (returns > 0) button.current?.focus();
  }, [returns]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={t('search')}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (!open && pathname === '/search') setQuery(new URLSearchParams(window.location.search).get('q') ?? '');
          setOpen((v) => !v);
        }}
        data-search-button=""
        className={`rounded-pill ease-yoyo inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 border text-sm font-semibold transition-[transform,background-color,border-color] duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96] lg:px-4 ${
          open ? 'border-ink bg-mist' : 'border-ink/15 hover:border-ink/50 bg-surface'
        }`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] shrink-0">
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span aria-hidden="true" className="max-lg:hidden">
          {t('searchShort')}
        </span>
        <kbd aria-hidden="true" className="border-ink/20 text-ink/60 rounded-tile hidden h-5 min-w-5 items-center justify-center border px-1 font-sans text-xs font-bold xl:inline-flex">
          /
        </kbd>
      </button>
      {open && (
        <div
          ref={panel}
          id={panelId}
          role="dialog"
          aria-label={t('search')}
          className="border-ink/15 bg-canvas rounded-float animate-pop-in shadow-pop absolute inset-x-0 top-[calc(100%+8px)] z-40 border p-3 sm:p-4"
        >
          <SearchBox key={`panel-${query}`} initialQuery={query} label={t('search')} className="mx-auto max-w-3xl" />
        </div>
      )}
    </>
  );
}
