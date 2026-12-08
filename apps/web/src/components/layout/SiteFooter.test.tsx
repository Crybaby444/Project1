import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import siteLv from '../../../messages/site/lv.json';
import lv from '../../../messages/lv.json';
import { fakeApi, meRoute } from '@/test/fake-api';
import { renderWithSession } from '@/test/render';
import { SiteFooter } from './SiteFooter';

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  usePathname: () => '/terms',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams(),
}));

function renderFooter() {
  const { client } = fakeApi(meRoute(null));
  return renderWithSession(<SiteFooter />, { client, locale: 'lv', hasSession: false });
}

describe('SiteFooter', () => {
  it('links every service and legal page in the page language, on the centre axis', () => {
    renderFooter();
    const nav = screen.getByRole('navigation', { name: siteLv.footer.pagesLabel });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      [siteLv.footer.links.whatIsYoyo, '/lv/what-is-yoyo'],
      [siteLv.footer.links.faq, '/lv/faq'],
      [siteLv.footer.links.terms, '/lv/terms'],
      [siteLv.footer.links.privacy, '/lv/privacy'],
      [siteLv.footer.links.cookies, '/lv/cookies'],
    ]);
    // A computer has What is Yoyo in the header; a phone has it only here (one place at each width).
    expect(links[0]!.closest('li')).toHaveClass('lg:hidden');
    expect(screen.getByRole('contentinfo').querySelector('[data-footer-body]')).toHaveClass('text-center');
  });

  it('gives the contact address as an email link', () => {
    renderFooter();
    expect(screen.getAllByRole('link', { name: 'support@yoyo.rent' })[0]).toHaveAttribute(
      'href',
      'mailto:support@yoyo.rent',
    );
  });

  it('repeats nothing the header has: no languages; the theme only where the header has none (a phone)', () => {
    renderFooter();
    expect(screen.queryByRole('navigation', { name: siteLv.footer.languageLabel })).toBeNull();
    expect(screen.queryByRole('link', { name: 'English' })).toBeNull();
    expect(
      screen.getByRole('radiogroup', { name: lv.theme.label }).closest('[data-theme-control]'),
    ).toHaveClass('lg:hidden');
  });

  it('is the page footer landmark', () => {
    renderFooter();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('signs off with the wordmark as decoration only, and no tagline or column headings (v16)', () => {
    renderFooter();
    const footer = screen.getByRole('contentinfo');
    const mark = footer.querySelector('[data-footer-wordmark]');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveTextContent('YOYO');
    expect(within(footer).queryByText(siteLv.footer.tagline)).toBeNull();
    expect(footer.querySelectorAll('h2')).toHaveLength(0);
  });

  it('keeps the documents row centred: no empty item when the cookie settings are off', () => {
    renderFooter();
    const nav = screen.getByRole('navigation', { name: siteLv.footer.pagesLabel });
    const rows = nav.querySelectorAll('ul');
    for (const item of rows[1]!.querySelectorAll('li')) expect(item.textContent?.trim()).not.toBe('');
  });
});
