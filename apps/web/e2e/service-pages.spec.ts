import { expect, test } from '@playwright/test';
import en from '../messages/site/en.json' with { type: 'json' };
import lv from '../messages/site/lv.json' with { type: 'json' };
import ru from '../messages/site/ru.json' with { type: 'json' };
import { COOKIES_POLICY } from '../src/content/legal/cookies';
import { PRIVACY_POLICY } from '../src/content/legal/privacy';
import { TERMS } from '../src/content/legal/terms';

const LANGUAGES = [
  { locale: 'en', prefix: '', m: en },
  { locale: 'lv', prefix: '/lv', m: lv },
  { locale: 'ru', prefix: '/ru', m: ru },
] as const;

for (const { locale, prefix, m } of LANGUAGES) {
  test.describe(`service pages in ${locale}`, () => {
    test('how it works lives on What is Yoyo: the old address moves there, with both sides, the deposit rule and the real numbers', async ({
      page,
    }) => {
      const response = await page.goto(`${prefix}/how-it-works`);
      expect(response?.status()).toBe(200);
      await expect(page).toHaveURL(new RegExp(`${prefix}/what-is-yoyo$`));
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', { level: 2, name: m.howItWorks.rulesTitle })).toBeAttached();
      // The steps of both sides are in the Two sides section; the rules each once in the rules section.
      await expect(
        page
          .locator('[data-home="sides"]')
          .getByRole('heading', { level: 3, name: m.howItWorks.renter.steps.request.title }),
      ).toBeAttached();
      for (const heading of [
        m.howItWorks.deposit.heading,
        m.howItWorks.cancel.heading,
        m.howItWorks.reviews.heading,
      ]) {
        await expect(
          page.locator('[data-home="rules"]').getByRole('heading', { level: 3, name: heading, exact: true }),
        ).toBeAttached();
      }
      // The facts come from one place and are filled in, never left as {placeholders}.
      await expect(page.locator('main')).not.toContainText('{');
      await expect(page.locator('[data-home="sides"]')).toContainText('10%');
    });
  });

  test.describe(`FAQ in ${locale}`, () => {
    test('every question is on the page and in the FAQPage data, in this language', async ({ page }) => {
      await page.goto(`${prefix}/faq`);
      await expect(page.getByRole('heading', { level: 1, name: m.faq.title })).toBeVisible();
      const questions = Object.values(m.faq.groups).flatMap((group) => Object.values(group.items));
      await expect(page.locator('main details')).toHaveCount(questions.length);

      const data = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
      );
      expect(data['@type']).toBe('FAQPage');
      expect(data.mainEntity).toHaveLength(questions.length);
      expect(data.mainEntity.map((entry: { name: string }) => entry.name)).toEqual(
        questions.map((item) => item.q),
      );
      expect(data.mainEntity[0].acceptedAnswer.text).toBe(questions[0]!.a);
      expect(data.url).toBe(`https://yoyo.rent${prefix}/faq`);
    });
  });
}

test('a FAQ answer opens from the keyboard, and a link to a question opens it', async ({ page }) => {
  await page.goto('/faq#deposit');
  await expect(page.locator('details#deposit')).toHaveAttribute('open', '');
  await expect(page.getByText(en.faq.groups.money.items.deposit.a)).toBeVisible();

  const summary = page.locator('details#who > summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(en.faq.groups.renting.items.who.a)).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText(en.faq.groups.renting.items.who.a)).toBeHidden();
});

for (const { locale, prefix } of LANGUAGES) {
  for (const [path, doc] of [
    ['/terms', TERMS[locale]],
    ['/privacy', PRIVACY_POLICY[locale]],
    ['/cookies', COOKIES_POLICY[locale]],
  ] as const) {
    test(`${prefix}${path}: the whole document with its contents`, async ({ page }) => {
      const response = await page.goto(`${prefix}${path}`);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: doc.title })).toBeVisible();
      const contents = page.getByRole('navigation', {
        name: LANGUAGES.find((l) => l.locale === locale)!.m.legal.contents,
      });
      await expect(contents.getByRole('link')).toHaveCount(doc.sections.length);
      for (const section of doc.sections) {
        await expect(page.locator(`h2#${section.id}`)).toHaveText(section.heading);
      }
      await expect(page.locator('main')).not.toContainText('{operator}');
      // A section link moves to that section.
      const last = doc.sections.at(-1)!;
      await contents.getByRole('link', { name: last.heading }).click();
      await expect(page).toHaveURL(new RegExp(`#${last.id}$`));
      await expect(page.locator(`h2#${last.id}`)).toBeInViewport();
    });
  }
}
