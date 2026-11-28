import { test } from '@playwright/test';
import { person } from '../support/deals';

const OUT = process.env['SHOTS']!;
test('own profile', async ({ browser }) => {
  const { context, page } = await person(browser, 'http://localhost:3200', 'Marta Ozola');
  for (const [w, h] of [[1440, 900], [390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/ru');
    await page.goto('/ru/settings');
    const me = await page.evaluate(async () => (await (await fetch('/api/v1/me')).json()).id ?? null).catch(() => null);
    await page.goto(me ? `/ru/u/${me}` : '/ru/dashboard');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/own-profile-${w}.png`, fullPage: true });
  }
  await context.close();
});
