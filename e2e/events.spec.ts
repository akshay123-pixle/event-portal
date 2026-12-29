import { expect, test } from '@playwright/test';
import { addEvent, logIn, photo, publishIn, unique } from './helpers.js';

test('login explains what is wrong', async ({ page }) => {
  await page.goto('/mine');
  await expect(page).toHaveURL('/login');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Enter your username')).toBeVisible();
  await expect(page.getByText('Enter your password')).toBeVisible();
});

test('an event is added, waits, and can be deleted by its owner', async ({ page, browser }) => {
  const title = unique('Evening market');
  await logIn(page, 'priya');
  await expect(page.getByText('Priya Sharma').filter({ visible: true })).toBeVisible();
  await page.getByRole('link', { name: 'Add event' }).click();
  await expect(page.getByLabel('Preview')).toContainText('Pick a date and time');
  await expect(page.getByText('Pick a date and time on your own clock')).toBeVisible();

  await test.step('missing fields are pointed out', async () => {
    await page.getByRole('button', { name: 'Schedule event' }).click();
    await expect(page.getByText('Add at least one photo')).toBeVisible();
    await expect(page.getByLabel('Photos', { exact: true })).toBeFocused();
    await expect(page.getByText('Choose when the event goes live')).toBeVisible();
  });

  await test.step('photos are checked and can be reordered', async () => {
    const input = page.getByLabel('Photos', { exact: true });
    await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.of(1) });
    await expect(page.getByText('notes.txt is not a JPEG, PNG or WebP photo.')).toBeVisible();
    await input.setInputFiles([photo('anvil'), photo('bread-market')]);
    const chosen = page.getByRole('list', { name: 'Chosen photos' }).getByRole('img');
    await expect(chosen).toHaveCount(2);
    await page.getByRole('button', { name: 'Move photo 2 earlier' }).click();
    await expect(chosen.first()).toHaveAccessibleName('bread-market.webp');
  });

  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Description').fill('Stalls until late.');
  await page.getByLabel('Category').selectOption({ label: 'Culture > Food > Markets' });
  await page.getByLabel('Date and time in Kolkata').fill('2036-01-02T10:00');
  await expect(page.getByText('04:30')).toBeVisible(); // the same moment in UTC
  await expect(page.getByLabel('Preview').getByText(title)).toBeVisible();
  await page.getByRole('button', { name: 'Schedule event' }).click();

  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByText('Goes live in')).toBeVisible();
  const url = page.url();

  await test.step('nobody else can see it yet', async () => {
    const other = await (await browser.newContext()).newPage();
    await logIn(other, 'james');
    await expect(other.getByText(title)).toBeHidden();
    await other.goto(url);
    await expect(other.getByText('This event is not available')).toBeVisible();
  });

  await page.getByRole('button', { name: 'Next photo' }).click();
  await expect(page.getByRole('img', { name: `${title}, photo 2 of 2` })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('img', { name: `${title}, photo 1 of 2` })).toBeVisible();

  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete event' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My events' })).toBeVisible();
  await expect(page).toHaveURL('/mine');
  await expect(page.getByText(title)).toBeHidden();
});

test('an event goes live by itself when its countdown ends', async ({ page }) => {
  const title = unique('Lantern walk');
  await logIn(page, 'james');
  await publishIn(await addEvent(page, title), 8);
  await page.goto('/mine');
  const row = page.getByRole('listitem').filter({ hasText: title });
  await expect(row.getByRole('timer')).toBeVisible();
  await expect(row.getByText('Live now')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('link', { name: 'Events', exact: true }).click();
  await expect(page.getByRole('link', { name: title })).toBeVisible();
});

test('every page opens at the top', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 });
  await logIn(page, 'priya');
  const top = async (path: string, name: string) => {
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeAttached();
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.evaluate(() => window.scrollTo(0, 9999));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  };
  await top('/', 'Events');
  await page.getByRole('link', { name: 'My events' }).click();
  await top('/mine', 'My events');
  await page.getByRole('link', { name: 'Add event' }).click();
  await top('/events/new', 'Add event');
  // An address that is typed in also starts at the top.
  await page.goto('/');
  await top('/', 'Events');
  await page.goto('/events/new');
  await top('/events/new', 'Add event');
});

test('times follow the time zone the user chooses', async ({ page }) => {
  const title = unique('Tide tables');
  await logIn(page, 'james');
  await page.goto(`/events/${await addEvent(page, title)}`);

  await test.step('the device zone is offered, never forced', async () => {
    const offer = page.getByRole('complementary', { name: 'Time zone' });
    await expect(offer).toContainText('This device is on Kolkata time');
    await offer.getByRole('button', { name: 'Keep London' }).click();
    await expect(offer).toBeHidden();
    await expect(page.locator('article time')).toContainText('London');
  });

  const choose = async (search: string, city: RegExp) => {
    await page.getByRole('button', { name: /Change time zone/ }).click();
    await page.getByLabel('Find a city').fill(search);
    await page.getByRole('dialog').getByRole('button', { name: city }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  };
  await choose('tokyo', /Tokyo/);
  await expect(page.locator('article time')).toContainText('Tokyo GMT+9');
  await choose('london', /London/);
  await expect(page.locator('article time')).toContainText('London');
});
