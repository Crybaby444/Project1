import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import dealsEn from '../../../messages/deals/en.json';
import { fakeApi, meRoute, testUser } from '@/test/fake-api';
import { renderWithSession } from '@/test/render';
import { SiteHeader } from './SiteHeader';

let pathname = '/';
vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  usePathname: () => pathname,
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const banner = () => screen.getByRole('banner');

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
    expect(await within(banner()).findByRole('link', { name: en.header.signIn })).toHaveAttribute(
      'href',
      '/login',
    );
    expect(within(banner()).getByRole('link', { name: en.header.signUp })).toHaveAttribute(
      'href',
      '/register',
    );
    expect(within(banner()).queryByRole('button', { name: new RegExp(`^${en.header.account}`) })).toBeNull();
  });

  it('shows a signed-in user their initials, lending and messages', async () => {
    const { client } = fakeApi(meRoute(testUser({ name: 'Anna Bērziņa' })));
    renderWithSession(<SiteHeader />, { client });
    const avatar = await within(banner()).findByRole('button', { name: new RegExp(`^${en.header.account}`) });
    expect(avatar).toHaveTextContent('AB');
    expect(within(banner()).getByRole('link', { name: en.header.lendItem })).toHaveAttribute(
      'href',
      '/listings/new',
    );
    expect(within(banner()).getByRole('link', { name: en.header.messages })).toHaveAttribute(
      'href',
      '/messages',
    );
  });

  it('keeps the language one compact menu', async () => {
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    const languages = within(banner()).getAllByRole('button', {
      name: new RegExp(`^${en.language.label}: English,\\s*en$`),
    });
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
    expect(within(nav).getByRole('link', { name: en.nav.whatIsYoyo })).toHaveAttribute(
      'href',
      '/what-is-yoyo',
    );
  });

  it('has one search button, in the same place on every page, the home too (owner, 2026-11-29: no search that comes and goes)', async () => {
    for (const at of ['/', '/c']) {
      pathname = at;
      const { client } = fakeApi(meRoute(null));
      const { unmount } = renderWithSession(<SiteHeader />, { client });
      expect(within(banner()).getByRole('button', { name: en.nav.search })).toBeInTheDocument();
      expect(within(banner()).queryByRole('combobox')).toBeNull();
      unmount();
    }
  });

  it('stretches the search out inside the bar, not under it: the links and the preferences step aside, Escape folds it back', async () => {
    const user = userEvent.setup();
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    const capsule = banner().querySelector('[data-header-capsule]') as HTMLElement;
    await user.click(within(banner()).getByRole('button', { name: en.nav.search }));
    expect(screen.queryByRole('dialog', { name: en.nav.search })).toBeNull();
    const box = within(capsule).getByRole('combobox', { name: en.nav.search });
    expect(box).toHaveFocus();
    expect(within(banner()).queryByRole('navigation', { name: en.nav.main })).toBeNull();
    expect(capsule.querySelector('[data-preferences]')).toBeNull();
    await user.keyboard('{Escape}');
    expect(within(capsule).queryByRole('combobox')).toBeNull();
    expect(within(banner()).getByRole('navigation', { name: en.nav.main })).toBeInTheDocument();
    expect(within(banner()).getByRole('button', { name: en.nav.search })).toHaveFocus();
  });

  it('folds the search back with its own close button', async () => {
    const user = userEvent.setup();
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    await user.click(within(banner()).getByRole('button', { name: en.nav.search }));
    await user.click(within(banner()).getByRole('button', { name: en.nav.closeSearch }));
    expect(within(banner()).queryByRole('combobox')).toBeNull();
    expect(within(banner()).getByRole('button', { name: en.nav.search })).toHaveFocus();
  });

  it('folds the search back after searching, on the results page too, and when the click lands elsewhere', async () => {
    pathname = '/search';
    const user = userEvent.setup();
    const { client } = fakeApi(meRoute(null));
    renderWithSession(
      <>
        <p>Elsewhere</p>
        <SiteHeader />
      </>,
      { client },
    );
    await user.click(within(banner()).getByRole('button', { name: en.nav.search }));
    await user.type(within(banner()).getByRole('combobox', { name: en.nav.search }), 'tent{Enter}');
    expect(within(banner()).queryByRole('combobox')).toBeNull();
    await user.click(within(banner()).getByRole('button', { name: en.nav.search }));
    await user.click(screen.getByText('Elsewhere'));
    expect(within(banner()).queryByRole('combobox')).toBeNull();
  });

  it('opens the search with the slash key, but not while typing in a field', async () => {
    const user = userEvent.setup();
    const { client } = fakeApi(meRoute(null));
    renderWithSession(
      <>
        <input aria-label="Other field" />
        <SiteHeader />
      </>,
      { client },
    );
    await user.click(screen.getByLabelText('Other field'));
    await user.keyboard('/');
    expect(within(banner()).queryByRole('combobox')).toBeNull();
    (document.activeElement as HTMLElement).blur();
    await user.keyboard('/');
    expect(within(banner()).getByRole('combobox', { name: en.nav.search })).toHaveFocus();
  });

  it('on the results page, opens the search with what was searched', async () => {
    pathname = '/search';
    window.history.replaceState(null, '', '/search?q=drill');
    try {
      const user = userEvent.setup();
      const { client } = fakeApi(meRoute(null));
      renderWithSession(<SiteHeader />, { client });
      await user.click(within(banner()).getByRole('button', { name: en.nav.search }));
      const box = within(banner()).getByRole('combobox', { name: en.nav.search }) as HTMLInputElement;
      expect(box).toHaveValue('drill');
      // The words are selected, so typing replaces them (like an address bar); the bar has one ×, the one that folds it.
      expect([box.selectionStart, box.selectionEnd]).toEqual([0, 5]);
      expect(within(banner()).queryByRole('button', { name: en.catalog.search.clear })).toBeNull();
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });

  it('keeps the theme, the country and the language together in one group', async () => {
    const { client } = fakeApi(meRoute(null));
    renderWithSession(<SiteHeader />, { client });
    const group = banner().querySelector('[data-preferences]') as HTMLElement;
    expect(within(group).getByRole('button', { name: en.theme.toggle })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: /Latvia/ })).toBeInTheDocument();
    expect(
      within(group).getByRole('button', { name: new RegExp(`^${en.language.label}: English`) }),
    ).toBeInTheDocument();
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
    expect(within(bar).getByRole('link', { name: en.header.lendItem })).toHaveAttribute(
      'href',
      '/listings/new',
    );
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
    expect(within(sheet).getByRole('link', { name: dealsEn.dealsMenu.myDeals })).toHaveAttribute(
      'href',
      '/bookings',
    );
    expect(within(sheet).getByRole('link', { name: dealsEn.dealsMenu.wallet })).toHaveAttribute(
      'href',
      '/wallet',
    );
    expect(within(sheet).getByRole('link', { name: en.header.settings })).toHaveAttribute(
      'href',
      '/settings',
    );
    const languages = within(sheet).getByRole('navigation', { name: en.language.label });
    expect(within(languages).getAllByRole('link')).toHaveLength(3);
    expect(within(sheet).getByRole('button', { name: en.header.signOut })).toBeInTheDocument();
  });

  it('lets a visitor sign in from the You tab', async () => {
    const { client } = fakeApi(meRoute(null));
    const { container } = renderWithSession(<SiteHeader />, { client });
    const bar = container.querySelector('[data-tab-bar]') as HTMLElement;
    expect(await within(bar).findByRole('link', { name: en.header.signIn })).toHaveAttribute(
      'href',
      '/login',
    );
  });
});
