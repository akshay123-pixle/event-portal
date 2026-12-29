import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { type Browser, dataOf, loginAs } from './api-helpers.js';
import { createTestPrisma, createTestServer, createTestUser, resetDatabase } from './helpers.js';

const prisma = createTestPrisma();
let app: Express;
let admin: Browser;

beforeEach(async () => {
  await resetDatabase(prisma);
  await createTestUser(prisma, 'boss', 'ADMIN');
  await createTestUser(prisma, 'asha');
  ({ app } = createTestServer(prisma));
  admin = await loginAs(app, 'boss');
});
afterAll(() => prisma.$disconnect());

const add = (name: unknown, parentId?: unknown) =>
  admin.post('/api/v1/admin/categories').send({ name, parentId });

describe('categories', () => {
  it('nests categories inside any other category', async () => {
    let parentId: string | undefined;
    const names = Array.from({ length: 8 }, (_, level) => `Level ${level}`);
    for (const name of names) {
      const res = await add(name, parentId).expect(201);
      parentId = dataOf<{ id: string }>(res).id;
    }

    const user = await loginAs(app, 'asha');
    interface Node {
      path: string[];
      children: Node[];
    }
    let [node] = dataOf<Node[]>(await user.get('/api/v1/categories').expect(200));
    while (node?.children[0]) node = node.children[0];
    expect(node?.path).toEqual(names);
  });

  it('refuses the same name in the same place, ignoring capitals and outer spaces', async () => {
    const id = dataOf<{ id: string }>(await add('Music')).id;
    const duplicate = await add('  music ');
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toMatchObject({ error: { fields: { name: [expect.any(String)] } } });
    await add('Music', id).expect(201);
  });

  it('validates the name and parent', async () => {
    await add('   ').expect(400);
    await add('x'.repeat(101)).expect(400);
    await add('bad\0name').expect(400);
    await add('Lost', '0199c0de-0000-7000-8000-000000000000').expect(400);
    await add('Lost', 'not-an-id').expect(400);
  });

  it('lets only admins add categories', async () => {
    const user = await loginAs(app, 'asha');
    await user.post('/api/v1/admin/categories').send({ name: 'Mine' }).expect(403);
    await request(app).post('/api/v1/admin/categories').send({ name: 'Mine' }).expect(401);
    await request(app).get('/api/v1/categories').expect(401);
  });
});
