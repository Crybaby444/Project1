import { expect, test } from '@playwright/test';
import en from '../messages/en.json' with { type: 'json' };
import lv from '../messages/lv.json' with { type: 'json' };
import ru from '../messages/ru.json' with { type: 'json' };
import siteEn from '../messages/site/en.json' with { type: 'json' };
import siteLv from '../messages/site/lv.json' with { type: 'json' };
import siteRu from '../messages/site/ru.json' with { type: 'json' };
import { asOwnVisitor, registerByApi } from './support/accounts';

test.describe('home page in three languages', () => {
  test('English is served without a prefix', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1, name: en.market.hero.title })).toBeVisible();
  });

  test('Latvian is served at /lv', async ({ page }) => {
    await page.goto('/lv');
    await expect(page.locator('html')).toHaveAttribute('lang', 'lv');
    await expect(page.getByRole('heading', { level: 1, name: lv.market.hero.title })).toBeVisible();
  });

  test('Russian is served at /ru', async ({ page }) => {
    await page.goto('/ru');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.getByRole('heading', { level: 1, name: ru.market.hero.title })).toBeVisible();
  });

  test('the language switcher moves between locales', async ({ page }) => {
    await page.goto('/faq');
    const header = page.getByRole('banner');
    await header.getByRole('button', { name: /^Language: English/ }).click();
    await header.getByRole('menuitemradio', { name: 'Русский' }).click();
    await expect(page).toHaveURL(/\/ru\/faq$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await header.getByRole('button', { name: /^Язык: Русский/ }).click();
    await header.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('What is Yoyo opens with only the word and the yo-yo, in every language', async ({ page }) => {
    for (const [prefix, line] of [
      ['', siteEn.landing.hero.line],
      ['/lv', siteLv.landing.hero.line],
      ['/ru', siteRu.landing.hero.line],
    ] as const) {
      await page.goto(`${prefix}/what-is-yoyo`);
      await expect(page.getByRole('heading', { level: 1, name: 'Yoyo' })).toBeVisible();
      await expect(page.locator('[data-home="hero"]').getByText(line)).toHaveCount(0);
      await expect(page.locator('[data-home="hero"]').getByRole('link')).toHaveCount(0);
    }
  });
});

test.describe('unknown or wrong-case locale prefixes', () => {
  for (const bad of ['/de', '/xx/catalog']) {
    test(`${bad} answers a styled 404, not a crash or a stray page`, async ({ page }) => {
      const res = await page.goto(bad);
      expect(res?.status()).toBe(404);
      await expect(page.getByRole('heading', { name: en.notFound.title })).toBeVisible();
      await expect(page.getByRole('link', { name: en.notFound.back })).toBeVisible();
    });
  }

  test('/LV redirects to the canonical lowercase /lv instead of a stray page', async ({ page }) => {
    const res = await page.goto('/LV');
    expect(res?.status()).toBe(200);
    await expect(page).toHaveURL(/\/lv$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'lv');
    await expect(page.getByRole('heading', { level: 1, name: lv.market.hero.title })).toBeVisible();
  });
});

test.describe('site footer', () => {
  test('repeats no language list: on a phone a signed-in person finds the languages under You', async ({
    page,
    context,
  }) => {
    await asOwnVisitor(context);
    await registerByApi(page.request);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/terms');
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Latviešu' })).toHaveCount(0);
    await page.locator('[data-tab-bar]').getByRole('button', { name: en.nav.you }).click();
    const sheet = page.getByRole('dialog', { name: en.header.account });
    await sheet
      .getByRole('navigation', { name: en.language.label })
      .getByRole('link', { name: 'Latviešu' })
      .click();
    await expect(page).toHaveURL(/\/lv\/terms$/);
  });

  test('the footer theme choice switches the theme on a phone (a computer has it in the header)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/faq');
    const footer = page.getByRole('contentinfo');
    await footer.getByText(en.theme.dark, { exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await footer.getByText(en.theme.light, { exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});
