'use client';

import type { CatalogItem } from '@yoyo/shared';
import { useEffect } from 'react';
import { rememberViewed } from '@/lib/catalog/recently-viewed';

/** Put on an item page: remembers the item for the home's recently viewed slide (no markup). */
export function RememberViewed({ item }: { item: CatalogItem }) {
  useEffect(() => rememberViewed(item), [item]);
  return null;
}
