import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import pg from 'pg';

const password = process.env.SEED_PASSWORD ?? 'Demo@12345';

export const photo = (name: string) =>
  fileURLToPath(new URL(`../apps/api/prisma/seed-photos/${name}.webp`, import.meta.url));

/** Tests may run many times against the same database, so names must not repeat. */
export const unique = (name: string) => `${name} ${crypto.randomUUID().slice(0, 8)}`;

export async function fillLogin(page: Page, username: string) {
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
}

export async function logIn(page: Page, username: string) {
  await page.goto('/login');
  await fillLogin(page, username);
}

/** Adds an event through the API with this page's login. Returns its id. */
export async function addEvent(page: Page, title: string, photos = ['anvil']): Promise<string> {
  const categories = (await (await page.request.get('/api/v1/categories')).json()) as {
    data: { id: string }[];
  };
  const form = new FormData();
  form.set('title', title);
  form.set('description', 'Added by a browser test.');
  form.set('categoryId', categories.data[0]?.id ?? '');
  form.set('publishNow', 'true');
  for (const name of photos) {
    form.append('photos', new File([await readFile(photo(name))], name, { type: 'image/webp' }));
  }
  const res = await page.request.post('/api/v1/events', { multipart: form });
  expect(res.status()).toBe(201);
  return ((await res.json()) as { data: { id: string } }).data.id;
}

/** Moves the publish time, because the form only offers whole minutes. */
export async function publishIn(id: string, seconds: number) {
  const client = new pg.Client(process.env.E2E_DATABASE_URL);
  await client.connect();
  await client.query(
    `UPDATE events SET publish_at = now() + make_interval(secs => $1) WHERE id = $2`,
    [seconds, id],
  );
  await client.end();
}

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map(({ id, nodes }) => ({ id, where: nodes.map((node) => node.target.join(' ')) })),
  ).toEqual([]);
}
