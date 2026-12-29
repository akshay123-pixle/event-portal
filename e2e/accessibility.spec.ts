import { expect, test } from '@playwright/test';
import { addEvent, expectAccessible, logIn, publishIn, unique } from './helpers.js';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const colorScheme of ['light', 'dark'] as const) {
  test(`every page is accessible and fits a phone in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
    await expectAccessible(page);

    await logIn(page, 'admin');
    const live = await addEvent(page, unique('Open studio'), ['anvil', 'wood-oven']);
    // Names without a single space are the hardest to fit.
    const waiting = await addEvent(page, unique('W'.repeat(140)));
    await publishIn(waiting, 3600);
    await addEvent(page, unique('W'.repeat(140)));
    const longName = await page.request.post('/api/v1/admin/categories', {
      data: { name: unique('W'.repeat(90)) },
    });
    expect(longName.status()).toBe(201);

    for (const path of [
      '/',
      `/events/${live}`,
      `/events/${waiting}`,
      `/admin/events/${waiting}`,
      '/events/new',
      '/mine',
      '/admin/events',
      '/admin/categories',
      '/nothing-here',
    ]) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
        await page.waitForLoadState('networkidle');
        await expectAccessible(page);
        for (const width of [1024, 768, 360]) {
          await page.setViewportSize({ width, height: 740 });
          await expect
            .poll(
              () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
              { message: `${path} should not scroll sideways at ${width}px` },
            )
            .toBeLessThanOrEqual(0);
        }
        await page.setViewportSize({ width: 1280, height: 720 });
      });
    }
  });
}
