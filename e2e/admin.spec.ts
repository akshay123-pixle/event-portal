import { expect, test } from '@playwright/test';
import { addEvent, logIn, publishIn, unique } from './helpers.js';

test('events are filtered, trashed, restored and deleted for good', async ({ page }) => {
  const live = unique('Live event');
  const waiting = unique('Waiting event');
  await logIn(page, 'admin');
  await addEvent(page, live);
  await publishIn(await addEvent(page, waiting), 600);

  await page.goto('/admin/events');
  const row = (title: string) => page.getByRole('row').filter({ hasText: title });
  const filter = (name: string) => page.getByRole('button', { name, exact: true }).click();

  await expect(row(live)).toContainText('@admin');
  await expect(row(live)).toContainText('1 photo');
  await filter('Published');
  await expect(row(live)).toBeVisible();
  await expect(row(waiting)).toBeHidden();
  await filter('Not published');
  await expect(row(waiting)).toBeVisible();
  await expect(row(live)).toBeHidden();
  await page.reload(); // the filter is part of the address
  await expect(row(live)).toBeHidden();

  await filter('Published');
  await page.getByRole('button', { name: `Delete ${live}` }).click();
  await page.getByRole('button', { name: 'Keep event' }).click();
  await expect(row(live)).toBeVisible();
  await page.getByRole('button', { name: `Delete ${live}` }).click();
  await page.getByRole('button', { name: 'Move to trash' }).click();
  await expect(row(live)).toBeHidden();

  await filter('Trash');
  await page.getByRole('button', { name: `Restore ${live}` }).click();
  await expect(row(live)).toBeHidden();

  await filter('All');
  await page.getByRole('button', { name: `Delete ${live}` }).click();
  await page.getByLabel('Delete permanently').check();
  const confirm = page.getByRole('button', { name: 'Delete permanently' });
  await expect(confirm).toBeDisabled();
  await page.getByLabel('I understand this cannot be undone').check();
  await confirm.click();
  await expect(row(live)).toBeHidden();
  await filter('Trash');
  await expect(page.getByRole('heading', { name: 'Events' })).toBeVisible();
  await expect(row(live)).toBeHidden();
});

test('search works together with the filter, the address and the back button', async ({ page }) => {
  const word = unique('Regatta').replace(' ', '');
  await logIn(page, 'admin');
  await addEvent(page, `${word} live`);
  await publishIn(await addEvent(page, `${word} waiting`), 600);
  await page.goto('/admin/events');
  const rows = page.getByRole('row').filter({ has: page.getByRole('rowheader') });
  const search = page.getByLabel('Search by title or username');

  await search.fill(word.toLowerCase());
  await expect(rows).toHaveCount(2);
  await page.getByRole('button', { name: 'Not published', exact: true }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText(`${word} waiting`);
  await page.reload();
  await expect(search).toHaveValue(word.toLowerCase());
  await expect(rows).toHaveCount(1);

  await search.fill('nobody-has-this-name');
  await expect(page.getByText('Nothing found for')).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue(word.toLowerCase());
  await expect(rows).toHaveCount(2);

  await search.fill('james');
  await expect(rows.first()).toContainText('@james');
  await expect(rows.filter({ hasNotText: '@james' })).toHaveCount(0);
});

test('only an admin can preview an event of someone else that is waiting', async ({
  page,
  browser,
}) => {
  const title = unique('Secret supper');
  const owner = await (await browser.newContext()).newPage();
  await logIn(owner, 'priya');
  const id = await addEvent(owner, title);
  await publishIn(id, 3600);

  await logIn(page, 'admin');
  await page.goto('/admin/events');
  await page.getByRole('link', { name: title }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByText('Admin preview')).toBeVisible();
  await page.getByRole('link', { name: 'Back to admin' }).click();
  await expect(page).toHaveURL('/admin/events');

  const other = await (await browser.newContext()).newPage();
  await logIn(other, 'james');
  await other.goto(`/events/${id}`);
  await expect(other.getByText('This event is not available')).toBeVisible();
  await other.goto(`/admin/events/${id}`);
  await expect(other).toHaveURL('/');
  for (const path of ['events', 'admin/events']) {
    expect((await other.request.get(`/api/v1/${path}/${id}`)).ok()).toBe(false);
  }
});

test('categories can be added inside any other category', async ({ page }) => {
  const parent = unique('Sport');
  await logIn(page, 'admin');
  await page.goto('/admin/categories');

  await page.getByLabel('New top-level category').fill(parent);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const tree = page.getByRole('region', { name: 'All categories' });

  let inside = parent;
  for (const name of ['Water', 'Rowing', 'Eights']) {
    const branch = tree.getByRole('listitem').filter({ hasText: parent });
    await branch
      .getByRole('button', { name: `Add a category inside ${inside}`, exact: true })
      .click();
    await page.getByLabel(`New category in ${inside}`).fill(name);
    await page.keyboard.press('Enter');
    await expect(branch.getByText(name, { exact: true }).last()).toBeVisible();
    if (name === 'Water') {
      await page.getByLabel(`New category in ${inside}`).fill('water');
      await page.keyboard.press('Enter');
      await expect(page.getByText('A category with this name already exists here')).toBeVisible();
    }
    await page.keyboard.press('Escape');
    inside = name;
  }
  await page.goto('/events/new');
  await expect(page.getByLabel('Category')).toContainText(`${parent} > Water > Rowing > Eights`);
});

test('the admin pages are closed to other users', async ({ page }) => {
  await logIn(page, 'james');
  await expect(page.getByRole('link', { name: 'Admin' })).toBeHidden();
  await page.goto('/admin/events');
  await expect(page).toHaveURL('/');
});
