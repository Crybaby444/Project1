import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, meRoute, testUser } from '@/test/fake-api';
import { stubMatchMedia } from '@/test/match-media';
import { renderWithSession } from '@/test/render';
import { AccountSheet } from './AccountSheet';

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  usePathname: () => '/c',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

afterEach(() => stubMatchMedia(false));

describe('AccountSheet', () => {
  it('closes itself when the screen grows to a computer’s width, where the header’s menu takes over', () => {
    let wide = false;
    const listeners = new Set<() => void>();
    window.matchMedia = (query: string) =>
      ({
        get matches() {
          return query.includes('min-width: 1024px') ? wide : false;
        },
        media: query,
        addEventListener: (_: string, fn: () => void) => listeners.add(fn),
        removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
      }) as unknown as MediaQueryList;
    const onClose = vi.fn();
    const user = testUser();
    renderWithSession(<AccountSheet user={user} open onClose={onClose} />, {
      client: fakeApi(meRoute(user)).client,
    });
    expect(onClose).not.toHaveBeenCalled();
    act(() => {
      wide = true; // a tablet turned to landscape
      for (const fn of listeners) fn();
    });
    expect(onClose).toHaveBeenCalled();
  });
});
