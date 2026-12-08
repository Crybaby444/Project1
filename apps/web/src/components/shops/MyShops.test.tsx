import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import { fakeApi, meRoute, testUser } from '@/test/fake-api';
import { renderWithSession } from '@/test/render';
import { MyShops } from './MyShops';

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  usePathname: () => '/u/user-1',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const t = en.shops;
const me = testUser();
const routes = {
  ...meRoute(me),
  'GET /api/v1/me/listings': { status: 200, body: { items: [] } },
  'GET /api/v1/categories': { status: 200, body: { items: [] } },
};
const shop = {
  id: 'shop-1',
  name: 'Workshop',
  about: 'Tools for a weekend',
  category: null,
  categoryId: null,
  itemCount: 2,
  covers: ['/a.jpg', '/b.jpg'],
  listingIds: ['l1', 'l2'],
};

describe('MyShops on the profile (owner, 2026-11-29: "make it more attractive")', () => {
  it('with no shops, is one block that says what a shop is and offers to make one — no loose line of text', async () => {
    const api = fakeApi({ ...routes, 'GET /api/v1/me/shops': { status: 200, body: { items: [] } } });
    renderWithSession(<MyShops embedded />, { client: api.client });
    const block = (await screen.findByRole('heading', { name: t.noShops })).closest(
      '[data-empty-state]',
    ) as HTMLElement;
    expect(within(block).getByText(t.mineIntro)).toBeInTheDocument();
    expect(within(block).getByRole('button', { name: t.create })).toBeInTheDocument();
    expect(screen.getAllByText(t.mineIntro)).toHaveLength(1);
  });

  it('with shops, shows each as a card — its photos, name and count, and Edit — and a tile to make another', async () => {
    const user = userEvent.setup();
    const api = fakeApi({ ...routes, 'GET /api/v1/me/shops': { status: 200, body: { items: [shop] } } });
    renderWithSession(<MyShops embedded />, { client: api.client });
    const card = (await screen.findByRole('link', { name: /Workshop/ })).closest(
      '[data-my-shop]',
    ) as HTMLElement;
    expect(card.querySelectorAll('img')).toHaveLength(2);
    expect(within(card).getByText('2 items')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: t.edit })).toBeInTheDocument();
    expect(screen.queryByText(t.mineIntro)).toBeNull();
    await user.click(screen.getByRole('button', { name: t.create }));
    expect(screen.getByRole('dialog', { name: t.create })).toBeInTheDocument();
  });

  it('shows a shop that has no items yet with its mark, not three empty boxes', async () => {
    const api = fakeApi({
      ...routes,
      'GET /api/v1/me/shops': {
        status: 200,
        body: { items: [{ ...shop, covers: [], itemCount: 0, listingIds: [] }] },
      },
    });
    renderWithSession(<MyShops embedded />, { client: api.client });
    const card = (await screen.findByRole('link', { name: /Workshop/ })).closest(
      '[data-my-shop]',
    ) as HTMLElement;
    expect(card.querySelector('[data-shop-covers="empty"] svg')).not.toBeNull();
  });
});
