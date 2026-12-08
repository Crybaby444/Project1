'use client';

import { useEffect, useState } from 'react';

/** Whether a date picker shows two months side by side: `enabled` and the screen is at least 768 px wide. */
export function useTwoMonths(enabled = true): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const query = window.matchMedia?.('(min-width: 768px)');
    if (!query) return;
    const update = () => setWide(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, [enabled]);
  return enabled && wide;
}
