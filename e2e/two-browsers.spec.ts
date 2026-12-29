import { type BrowserType, chromium, expect, type Page, test, webkit } from '@playwright/test';
import { fillLogin, logIn } from './helpers.js';

const message = 'You have been logged out because your account was logged in from another browser';

/** WebKit is the engine inside Safari. */
const directions: [string, BrowserType, string, BrowserType][] = [
  ['Safari', webkit, 'Chrome', chromium],
  ['Chrome', chromium, 'Safari', webkit],
];

for (const [firstName, firstType, secondName, secondType] of directions) {
  test(`logging in on ${secondName} logs ${firstName} out at once`, async ({ baseURL }) => {
    const [first, second] = await Promise.all([firstType.launch(), secondType.launch()]);
    try {
      const open = async (browser: typeof first): Promise<Page> =>
        (await browser.newContext({ baseURL: baseURL ?? '' })).newPage();
      const [oldPage, newPage] = await Promise.all([open(first), open(second)]);

      const connected = oldPage.waitForEvent('websocket', (socket) =>
        socket.url().includes('/socket.io/'),
      );
      await logIn(oldPage, 'priya');
      await connected;
      await logIn(newPage, 'priya');

      // Nothing touches the old page: the message has to arrive by itself.
      await expect(oldPage.getByRole('heading', { name: message })).toBeVisible({ timeout: 3000 });
      await expect(newPage.getByRole('button', { name: 'Log out' })).toBeVisible();

      // The message is still there after a reload, and logging in again swaps the two around.
      await oldPage.reload();
      await expect(oldPage.getByRole('heading', { name: message })).toBeVisible();
      await oldPage.getByRole('button', { name: 'Log in here instead' }).click();
      await fillLogin(oldPage, 'priya');
      await expect(newPage.getByRole('heading', { name: message })).toBeVisible({ timeout: 3000 });
    } finally {
      await Promise.all([first.close(), second.close()]);
    }
  });
}

test('a browser that missed the message gets it on its next request', async ({ baseURL }) => {
  const browser = await chromium.launch();
  try {
    const old = await browser.newContext({ baseURL: baseURL ?? '' });
    // Without this connection the message cannot arrive by itself.
    await old.route('**/socket.io/**', (route) => route.abort());
    const oldPage = await old.newPage();
    await logIn(oldPage, 'james');

    const newPage = await (await browser.newContext({ baseURL: baseURL ?? '' })).newPage();
    await logIn(newPage, 'james');
    await oldPage.getByRole('link', { name: 'My events' }).click();
    await expect(oldPage.getByRole('heading', { name: message })).toBeVisible();
  } finally {
    await browser.close();
  }
});

test('a page that is still updating while it is logged out does not break', async ({ page }) => {
  // React Query announces changes with a zero timeout. Making it late leaves time for the page's
  // clocks to tick after the login is gone but before the page has been told.
  await page.addInitScript(() => {
    const original = window.setTimeout.bind(window);
    const delayed = (run: () => void, ms?: number) => original(run, ms || 1500);
    window.setTimeout = delayed as typeof window.setTimeout;
  });
  await page.goto('/login');
  await fillLogin(page, 'priya');
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  // Leave time for the page to load its events and connect.
  await page.waitForTimeout(4000);

  const browser = await chromium.launch();
  try {
    const other = await browser.newContext({ baseURL: test.info().project.use.baseURL ?? '' });
    await logIn(await other.newPage(), 'priya');
    await expect(page.getByRole('heading', { name: message })).toBeVisible();
  } finally {
    await browser.close();
  }
});
