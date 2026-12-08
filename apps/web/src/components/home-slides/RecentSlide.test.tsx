import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import { recallViewed, rememberViewed } from '@/lib/catalog/recently-viewed';
import { catalogItem } from '@/test/catalog';
import { fakeApi, meRoute } from '@/test/fake-api';
import { renderWithSession } from '@/test/render';
import { RecentSlide } from './RecentSlide';

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  usePathname: () => '/',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

afterEach(() => localStorage.clear());

const fresh = ['Kayak', 'Projector', 'Ladder', 'Tent', 'Drill'].map((title, i) =>
  catalogItem({ id: `new-${i}`, title }),
);
const visitor = () => ({ client: fakeApi(meRoute(null)).client, hasSession: false });
const slide = () => document.querySelector('[data-home-slide="recent"]') as HTMLElement;

describe('RecentSlide (the home’s second slide)', () => {
  it('shows what is new when this browser has looked at nothing yet, four of it, with the way to all of it', () => {
    renderWithSession(<RecentSlide fresh={fresh} />, visitor());
    expect(screen.getByRole('heading', { level: 2, name: en.market.fresh.title })).toBeInTheDocument();
    const cards = within(slide()).getAllByRole('listitem');
    expect(cards).toHaveLength(4);
    expect(within(slide()).queryByRole('link', { name: /Drill/ })).toBeNull();
    expect(screen.getByRole('link', { name: en.market.fresh.all })).toHaveAttribute(
      'href',
      '/search?sort=new',
    );
    // Square photos: the row fills the screen instead of floating in it (owner, 2026-11-29: too much empty space).
    expect(slide().querySelector('article > div')).toHaveClass('aspect-square');
  });

  it('shows the things this browser looked at instead, newest first, up to four, and clears back to what is new', async () => {
    for (const title of ['Saw', 'Bike', 'Camera', 'Sup board', 'Speaker'])
      rememberViewed(catalogItem({ id: title, title }));
    renderWithSession(<RecentSlide fresh={fresh} />, visitor());
    expect(
      await screen.findByRole('heading', { level: 2, name: en.catalog.recent.title }),
    ).toBeInTheDocument();
    const titles = within(slide())
      .getAllByRole('listitem')
      .map((card) => card.textContent ?? '');
    expect(titles).toHaveLength(4);
    expect(titles[0]).toContain('Speaker');
    expect(titles.join(' ')).not.toContain('Saw');
    expect(screen.queryByRole('link', { name: en.market.fresh.all })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: en.catalog.recent.clear }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 2, name: en.market.fresh.title })).toBeInTheDocument(),
    );
    expect(recallViewed()).toEqual([]);
  });

  it('centres a short row instead of leaving it at the left edge', async () => {
    rememberViewed(catalogItem({ id: 'one', title: 'Tent' }));
    renderWithSession(<RecentSlide fresh={fresh} />, visitor());
    await screen.findByRole('heading', { level: 2, name: en.catalog.recent.title });
    expect(within(slide()).getByRole('list')).toHaveClass('justify-center');
  });

  it('drops remembered items that were removed since, and shows the others as they are now', async () => {
    rememberViewed(catalogItem({ id: 'gone', title: 'PlayStation 5 Pro' }));
    rememberViewed(catalogItem({ id: 'live', title: 'Tent', dailyCents: 1000 }));
    const api = fakeApi({
      ...meRoute(null),
      'GET /api/v1/catalog/items': {
        status: 200,
        body: { items: [catalogItem({ id: 'live', title: 'Tent for four', dailyCents: 1200 })] },
      },
    });
    renderWithSession(<RecentSlide fresh={fresh} />, { client: api.client, hasSession: false });
    expect(await screen.findByRole('link', { name: /Tent for four/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /PlayStation/ })).toBeNull();
    expect(api.calls.find((c) => c.path === '/api/v1/catalog/items')?.query).toBe('ids=live%2Cgone');
  });

  it('keeps what it remembers when the check cannot be made', async () => {
    rememberViewed(catalogItem({ id: 'a', title: 'Tent' }));
    const api = fakeApi({
      ...meRoute(null),
      'GET /api/v1/catalog/items': { status: 503, body: { error: { code: 'INTERNAL', message: 'x' } } },
    });
    renderWithSession(<RecentSlide fresh={fresh} />, { client: api.client, hasSession: false });
    expect(await screen.findByRole('link', { name: /Tent/ })).toBeInTheDocument();
  });
});
