import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { CountryPicker } from './CountryPicker';

const refresh = vi.fn();
vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

beforeEach(() => {
  refresh.mockClear();
  document.cookie = 'yoyo-country=; max-age=0; path=/';
});

describe('CountryPicker (owner, 2026-11-29: chosen the same way as the language)', () => {
  it('opens a small menu under the pill: the Baltic states by name, the current one checked and in focus; a pick is kept in a cookie', async () => {
    const user = userEvent.setup();
    renderWithIntl(<CountryPicker country="LV" />);
    const button = screen.getByRole('button', { name: /^Country: Latvia\s*LV$/ });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByRole('dialog')).toBeNull();
    const menu = screen.getByRole('menu', { name: 'Your country' });
    const items = within(menu).getAllByRole('menuitemradio');
    expect(items).toHaveLength(3);
    const latvia = within(menu).getByRole('menuitemradio', { name: /Latvia/ });
    expect(latvia).toHaveAttribute('aria-checked', 'true');
    expect(latvia).toHaveFocus();
    await user.click(within(menu).getByRole('menuitemradio', { name: /Lithuania/ }));
    expect(document.cookie).toContain('yoyo-country=LT');
    expect(refresh).toHaveBeenCalled();
    expect(menu).not.toBeVisible();
    expect(button).toHaveFocus();
  });

  it('moves through the countries with the arrows and closes with Escape, the focus back on the pill', async () => {
    const user = userEvent.setup();
    renderWithIntl(<CountryPicker country="LV" />);
    const button = screen.getByRole('button', { name: /^Country: Latvia/ });
    button.focus();
    await user.keyboard('{ArrowDown}');
    const menu = screen.getByRole('menu', { name: 'Your country' });
    const items = within(menu).getAllByRole('menuitemradio');
    expect(items[0]).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(items[1]).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(menu).not.toBeVisible();
    expect(button).toHaveFocus();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('picking the country already chosen only closes the menu', async () => {
    const user = userEvent.setup();
    renderWithIntl(<CountryPicker country="LV" />);
    await user.click(screen.getByRole('button', { name: /^Country: Latvia/ }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Your country' })).getByRole('menuitemradio', {
        name: /Latvia/,
      }),
    );
    expect(refresh).not.toHaveBeenCalled();
  });
});
