import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { parseCatalogParams } from '@/lib/catalog/params';
import { looseningHint } from './EmptyResults';

const t = (key: string) => (en.catalog.empty as Record<string, string>)[key]!;
const hint = (query: string) => looseningHint(parseCatalogParams(new URLSearchParams(query)), t);

describe('looseningHint (what to loosen when nothing was found)', () => {
  it('says it as one sentence: the lead, then each thing to loosen', () => {
    expect(hint('q=drill')).toBe('Try loosening the search: use a shorter or more general word');
    expect(hint('q=drill&price_max=5&city=riga')).toBe(
      'Try loosening the search: widen the price range, try another city or any city, use a shorter or more general word',
    );
  });

  it('says nothing when there is nothing to loosen (no dangling colon)', () => {
    expect(hint('')).toBeNull();
  });
});
