'use client';

import type { CatalogItem } from '@yoyo/shared';
import { useEffect, useState } from 'react';
import { forgetViewed, recallViewed, RECENT_EVENT, refreshViewed } from '@/lib/catalog/recently-viewed';
import { useApiClient } from '@/lib/session/SessionProvider';

/**
 * The items this browser opened, newest first (kept only in this browser). Empty on the server and the
 * first client render, so they agree; read after hydration, followed across tabs, and checked once
 * against the API so a removed item does not stay (2026-11-19).
 */
export function useRecentlyViewed(): { items: CatalogItem[]; forget: () => void } {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const client = useApiClient();

  useEffect(() => {
    const read = () => setItems(recallViewed());
    read();
    window.addEventListener(RECENT_EVENT, read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener(RECENT_EVENT, read);
      window.removeEventListener('storage', read);
    };
  }, []);

  // Once per page: ask which remembered items are still there, and how they look now.
  useEffect(() => {
    const ids = recallViewed().map((item) => item.id);
    if (ids.length === 0) return;
    let live = true;
    client
      .GET('/api/v1/catalog/items', { params: { query: { ids: ids.join(',') } } })
      .then(({ data }) => {
        if (live && data) setItems(refreshViewed(data.items));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [client]);

  return { items, forget: forgetViewed };
}
