'use client';

import { useEffect, useState } from 'react';

/** Marks the home's own search box (the first slide), so the header's box can step aside for it. */
export const HERO_SEARCH_ATTR = 'data-hero-search';

/**
 * Whether the home's search box is on screen (owner, 2026-11-29: nothing repeated — one search box in
 * view at a time). While `active` (on the home) it starts as true, so the server and the first paint
 * show no second box; then it follows the hero box in and out of view. No hero box on the page, or not
 * on the home: false.
 */
export function useHeroSearchInView(active: boolean): boolean {
  const [inView, setInView] = useState(active);
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- follows the page: off the home there is no hero box */
    if (!active) {
      setInView(false);
      return;
    }
    setInView(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    let observer: IntersectionObserver | null = null;
    const watch = (hero: Element) => {
      observer = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? false), { rootMargin: '-72px 0px 0px 0px' });
      observer.observe(hero);
    };
    const found = document.querySelector(`[${HERO_SEARCH_ATTR}]`);
    if (found) {
      watch(found);
      return () => observer?.disconnect();
    }
    // The page may arrive a moment after the header (a client navigation to the home): wait for it a little.
    const mutations = new MutationObserver(() => {
      const hero = document.querySelector(`[${HERO_SEARCH_ATTR}]`);
      if (!hero) return;
      mutations.disconnect();
      watch(hero);
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    const giveUp = window.setTimeout(() => {
      mutations.disconnect();
      if (!document.querySelector(`[${HERO_SEARCH_ATTR}]`)) setInView(false);
    }, 2000);
    return () => {
      window.clearTimeout(giveUp);
      mutations.disconnect();
      observer?.disconnect();
    };
  }, [active]);
  return active && inView;
}
