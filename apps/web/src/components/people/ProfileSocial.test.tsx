import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import { fakeApi, meRoute, testUser } from '@/test/fake-api';
import { renderWithSession } from '@/test/render';
import { ProfileSocial } from './ProfileSocial';

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  usePathname: () => '/u/me-1',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const figures = () => document.querySelector('[data-profile-figures]') as HTMLElement | null;

describe('ProfileSocial (the figures and the actions of a profile)', () => {
  it('on your own profile, leads to editing it and repeats none of the places the header and the account menu hold', async () => {
    const me = testUser({ id: 'me-1' });
    renderWithSession(
      <ProfileSocial
        userId="me-1"
        name="Me"
        followers={0}
        following={0}
        reviews={0}
        deals={0}
        rating={null}
      />,
      { client: fakeApi(meRoute(me)).client },
    );
    expect(await screen.findByRole('link', { name: en.profile.edit })).toHaveAttribute('href', '/settings');
    for (const href of ['/bookings', '/wallet', '/messages', '/notifications'])
      expect(document.querySelector(`a[href="${href}"]`)).toBeNull();
  });

  it('counts only what has happened, and the rating is one of the figures', () => {
    renderWithSession(
      <ProfileSocial
        userId="u-2"
        name="Jānis"
        followers={0}
        following={0}
        reviews={2}
        deals={3}
        rating={4.8}
      />,
      {
        client: fakeApi(meRoute(null)).client,
        hasSession: false,
      },
    );
    const row = figures()!;
    expect(within(row).getByText('3')).toBeInTheDocument();
    expect(within(row).getByText(/4\.8/)).toBeInTheDocument();
    expect(within(row).getByText(en.profile.hero.rating)).toBeInTheDocument();
    expect(row.textContent).not.toMatch(/follow/i);
  });

  it('shows no row of zeros for someone new', () => {
    renderWithSession(
      <ProfileSocial
        userId="u-3"
        name="Ilze"
        followers={0}
        following={0}
        reviews={0}
        deals={0}
        rating={null}
      />,
      {
        client: fakeApi(meRoute(null)).client,
        hasSession: false,
      },
    );
    expect(figures()).toBeNull();
  });

  it('keeps an odd last figure on the centre axis on a phone (two to a line)', () => {
    renderWithSession(
      <ProfileSocial
        userId="u-4"
        name="Jānis"
        followers={0}
        following={0}
        reviews={2}
        deals={3}
        rating={4.8}
      />,
      {
        client: fakeApi(meRoute(null)).client,
        hasSession: false,
      },
    );
    const row = figures()!;
    expect(row).toHaveClass('flex', 'flex-wrap', 'justify-center');
    for (const item of row.querySelectorAll('li')) {
      expect(item).toHaveClass('w-1/2');
      // Two to a line at every width: the figures sit in the profile's narrow card on a computer too.
      expect(item.className).not.toMatch(/sm:w-auto/);
    }
  });
});
