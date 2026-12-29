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
