import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import { catalogItem } from '@/test/catalog';
import { fakeApi, meRoute, testUser } from '@/test/fake-api';
import { renderWithSession } from '@/test/render';
import { ProfileTabs } from './ProfileTabs';

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  usePathname: () => '/search',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

describe('ProfileTabs', () => {
  it('shows the items, and the reviews placeholder; arrows move between the tabs; no empty shops tab for a visitor', async () => {
    const user = userEvent.setup();
    const api = fakeApi({
      ...meRoute(null),
      'GET /api/v1/users/owner-1/shops': { status: 200, body: { items: [] } },
      'GET /api/v1/users/owner-1/reviews': {
        status: 200,
        body: { items: [], total: 0, page: 1, pageSize: 10, average: 0 },
      },
    });
    renderWithSession(<ProfileTabs listings={[catalogItem()]} name="Jānis" userId="owner-1" />, {
      client: api.client,
      hasSession: false,
    });
    const items = screen.getByRole('tab', { name: /^Items\s*1$/ });
    expect(items).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('link', { name: 'Cordless drill' })).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole('tab', { name: new RegExp(`^${en.profile.shops}`) })).toBeNull(),
    );
    items.focus();
    await user.keyboard('{ArrowRight}');
    const reviews = screen.getByRole('tab', { name: new RegExp(`^${en.profile.reviews}`) });
    expect(reviews).toHaveFocus();
    expect(reviews).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText(en.profile.noReviewsTitle)).toBeVisible();
  });

  it('shows a visitor the shops tab when the person has shops, with how many', async () => {
    const api = fakeApi({
      ...meRoute(null),
      'GET /api/v1/users/owner-1/shops': {
        status: 200,
        body: {
          items: [{ id: 'shop-1', name: 'Garage', about: null, category: null, itemCount: 2, covers: [] }],
        },
      },
      'GET /api/v1/users/owner-1/reviews': {
        status: 200,
        body: { items: [], total: 0, page: 1, pageSize: 10, average: 0 },
      },
    });
    renderWithSession(<ProfileTabs listings={[catalogItem()]} name="Jānis" userId="owner-1" />, {
      client: api.client,
      hasSession: false,
    });
    expect(await screen.findByRole('tab', { name: new RegExp(`^${en.profile.shops}\\s*1$`) })).toBeVisible();
  });

  it('your own profile manages everything: drafts in Items, and ?tab= opens a tab (no separate dashboard, 2026-11-19)', async () => {
    const me = testUser({ id: 'me-1' });
    const draft = {
      id: 'l1',
      status: 'DRAFT',
      title: 'Bosch drill draft',
      categoryId: null,
      dailyCents: 800,
      cover: null,
      photoCount: 0,
      rejectionReason: null,
      submittedAt: null,
      publishedAt: null,
      updatedAt: '2026-11-04T10:00:00.000Z',
      version: 1,
      activity: { requests: 0, offers: 0, nextStart: null, earnedCents: 0 },
    };
    const api = fakeApi({
      ...meRoute(me),
      'GET /api/v1/me/listings': { status: 200, body: { items: [draft] } },
      'GET /api/v1/me/favorites': { status: 200, body: { items: [] } },
      'GET /api/v1/me/favorites/ids': { status: 200, body: { ids: [] } },
      'GET /api/v1/me/following': { status: 200, body: { items: [] } },
      'GET /api/v1/me/following/ids': { status: 200, body: { ids: [] } },
      'GET /api/v1/me/following/feed': { status: 200, body: { items: [], total: 0 } },
    });
    window.history.replaceState(null, '', '/u/me-1');
    const { unmount } = renderWithSession(<ProfileTabs listings={[]} name="Me" userId="me-1" />, {
      client: api.client,
    });
    expect(await screen.findByText('Bosch drill draft')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: new RegExp(`^${en.profile.myItems}`) })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    unmount();

    window.history.replaceState(null, '', '/u/me-1?tab=favorites');
    renderWithSession(<ProfileTabs listings={[]} name="Me" userId="me-1" />, { client: api.client });
    expect(
      await screen.findByRole('tab', { name: en.profile.favorites, selected: true }),
    ).toBeInTheDocument();
    window.history.replaceState(null, '', '/');
  });

  it('your own profile shows no zeros and no Following tab until you follow someone (owner, 2026-11-29)', async () => {
    const me = testUser({ id: 'me-1' });
    const routes = {
      ...meRoute(me),
      'GET /api/v1/me/listings': { status: 200, body: { items: [] } },
      'GET /api/v1/me/favorites': { status: 200, body: { items: [] } },
      'GET /api/v1/me/favorites/ids': { status: 200, body: { ids: [] } },
      'GET /api/v1/me/following/ids': { status: 200, body: { ids: [] } },
      'GET /api/v1/me/following/feed': { status: 200, body: { items: [], total: 0 } },
    };
    const none = fakeApi({ ...routes, 'GET /api/v1/me/following': { status: 200, body: { items: [] } } });
    const { unmount } = renderWithSession(<ProfileTabs listings={[]} name="Me" userId="me-1" />, {
      client: none.client,
    });
    const items = await screen.findByRole('tab', { name: en.profile.myItems });
    expect(items).toHaveTextContent(en.profile.myItems);
    await waitFor(() => expect(screen.getByRole('tablist').textContent).not.toMatch(/0/));
    expect(screen.queryByRole('tab', { name: new RegExp(`^${en.profile.following}`) })).toBeNull();
    unmount();

    const person = {
      id: 'p1',
      name: 'Dris Ozola',
      username: 'dris',
      city: 'Rīga',
      listingCount: 2,
      followers: 5,
      rating: null,
      reviewCount: 0,
    };
    const some = fakeApi({
      ...routes,
      'GET /api/v1/me/following': { status: 200, body: { items: [person] } },
    });
    renderWithSession(<ProfileTabs listings={[]} name="Me" userId="me-1" />, { client: some.client });
    expect(
      await screen.findByRole('tab', { name: new RegExp(`^${en.profile.following}\\s*1$`) }),
    ).toBeInTheDocument();
  });
});
