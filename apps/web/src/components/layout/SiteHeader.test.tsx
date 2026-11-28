import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import dealsEn from '../../../messages/deals/en.json';
import { fakeApi, meRoute, testUser } from '@/test/fake-api';
import { intersect } from '@/test/intersection-observer';
import { renderWithSession } from '@/test/render';
import { SiteHeader } from './SiteHeader';

let pathname = '/';
vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  usePathname: () => pathname,
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const banner = () => screen.getByRole('banner');
const searchCell = () => banner().querySelector('[data-search-cell]') as HTMLElement;

beforeEach(() => {
  pathname = '/';
});

describe('SiteHeader (the floating capsule and the phone tab bar)', () => {
  it('links the mark to the home page', async () => {
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    expect(within(banner()).getByRole('link', { name: en.nav.homeLabel })).toHaveAttribute('href', '/');
  });

  it('offers a visitor to sign in or sign up', async () => {
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    expect(await within(banner()).findByRole('link', { name: en.header.signIn })).toHaveAttribute('href', '/login');
    expect(within(banner()).getByRole('link', { name: en.header.signUp })).toHaveAttribute('href', '/register');
    expect(within(banner()).queryByRole('button', { name: new RegExp(`^${en.header.account}`) })).toBeNull();
  });

  it('shows a signed-in user their initials, lending and messages', async () => {
    const { client } = fakeApi(meRoute(testUser({ name: 'Anna Bērziņa' })));
    renderWithSession(<SiteHeader />, { client });
    const avatar = await within(banner()).findByRole('button', { name: new RegExp(`^${en.header.account}`) });
    expect(avatar).toHaveTextContent('AB');
    expect(within(banner()).getByRole('link', { name: en.header.lendItem })).toHaveAttribute('href', '/listings/new');
    expect(within(banner()).getByRole('link', { name: en.header.messages })).toHaveAttribute('href', '/messages');
  });

  it('keeps the language one compact menu', async () => {
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    const languages = within(banner()).getAllByRole('button', { name: new RegExp(`^${en.language.label}: English,\\s*en$`) });
    expect(languages.length).toBeGreaterThan(0);
    expect(languages[0]).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('takes Catalog to its one page (no menu of categories in the bar); What is Yoyo is a link', async () => {
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    const nav = within(banner()).getByRole('navigation', { name: en.nav.main });
    expect(within(nav).getByRole('link', { name: en.nav.catalog })).toHaveAttribute('href', '/c');
    expect(within(nav).queryByRole('button', { name: en.nav.catalog })).toBeNull();
    expect(within(nav).queryByRole('link', { name: 'Tools' })).toBeNull();
    expect(within(nav).getByRole('link', { name: en.nav.whatIsYoyo })).toHaveAttribute('href', '/what-is-yoyo');
  });

  it('on the home, steps its search aside while the hero\'s search box is on screen', async () => {
    const { client } = fakeApi(meRoute(null));
    const hero = document.createElement('form');
    hero.setAttribute('data-hero-search', '');
    document.body.append(hero);
    try {
      renderWithSession(<SiteHeader />, { client });
      expect(searchCell()).toHaveAttribute('data-hidden');
      expect(searchCell()).toHaveAttribute('inert');
      act(() => intersect(hero, false));
      expect(searchCell()).not.toHaveAttribute('data-hidden');
      expect(searchCell()).not.toHaveAttribute('inert');
      act(() => intersect(hero, true));
      expect(searchCell()).toHaveAttribute('data-hidden');
    } finally {
      hero.remove();
    }
  });

  it('keeps its search on every other page', async () => {
    pathname = '/c';
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    expect(searchCell()).not.toHaveAttribute('data-hidden');
    expect(within(searchCell()).getAllByRole('combobox').length).toBeGreaterThan(0);
  });

  it('keeps the account menu for computers: on a phone the account is the You tab', async () => {
    const { client } = fakeApi(meRoute(testUser()));
    renderWithSession(<SiteHeader />, { client });
    const avatar = await within(banner()).findByRole('button', { name: new RegExp(`^${en.header.account}`) });
    expect(avatar.closest('[data-account-menu]')).toHaveClass('max-lg:hidden');
  });

  it('gives phones a tab bar: home, catalog, lend, messages, you', async () => {
    const { client } = fakeApi(meRoute(testUser()));
    const { container } = renderWithSession(<SiteHeader />, { client });
    await within(banner()).findByRole('button', { name: new RegExp(`^${en.header.account}`) });
    const bar = container.querySelector('[data-tab-bar]') as HTMLElement;
    expect(within(bar).getByRole('link', { name: en.nav.home })).toHaveAttribute('href', '/');
    expect(within(bar).getByRole('link', { name: en.nav.catalog })).toHaveAttribute('href', '/c');
    expect(within(bar).getByRole('link', { name: en.header.lendItem })).toHaveAttribute('href', '/listings/new');
    expect(within(bar).getByRole('link', { name: en.header.messages })).toHaveAttribute('href', '/messages');
    expect(within(bar).getByRole('button', { name: en.nav.you })).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('opens the account from the You tab as a sheet: profile, deals, wallet, settings, language, sign out', async () => {
    const user = userEvent.setup();
    const { client } = fakeApi(meRoute(testUser()));
    const { container } = renderWithSession(<SiteHeader />, { client });
    const bar = container.querySelector('[data-tab-bar]') as HTMLElement;
    await user.click(await within(bar).findByRole('button', { name: en.nav.you }));
    const sheet = screen.getByRole('dialog', { name: en.header.account });
    expect(within(sheet).getByRole('link', { name: en.mySpace.menu })).toHaveAttribute('href', '/u/user-1');
    expect(within(sheet).getByRole('link', { name: dealsEn.dealsMenu.myDeals })).toHaveAttribute('href', '/bookings');
    expect(within(sheet).getByRole('link', { name: dealsEn.dealsMenu.wallet })).toHaveAttribute('href', '/wallet');
    expect(within(sheet).getByRole('link', { name: en.header.settings })).toHaveAttribute('href', '/settings');
    const languages = within(sheet).getByRole('navigation', { name: en.language.label });
    expect(within(languages).getAllByRole('link')).toHaveLength(3);
    expect(within(sheet).getByRole('button', { name: en.header.signOut })).toBeInTheDocument();
  });

  it('lets a visitor sign in from the You tab', async () => {
    const { client } = fakeApi(meRoute(null));
    const { container } = renderWithSession(<SiteHeader />, { client });
    const bar = container.querySelector('[data-tab-bar]') as HTMLElement;
    expect(await within(bar).findByRole('link', { name: en.header.signIn })).toHaveAttribute('href', '/login');
  });
});
