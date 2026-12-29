import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestPrisma, resetDatabase } from './helpers.js';

const prisma = createTestPrisma();

beforeEach(() => resetDatabase(prisma));
afterAll(() => prisma.$disconnect());

const createUser = (username = 'asha') =>
  prisma.user.create({ data: { username, name: 'Asha', passwordHash: 'x' } });

const sessionFor = (userId: string, token: string) => ({
  userId,
  tokenHash: token.padEnd(64, '0'),
  expiresAt: new Date(Date.now() + 60_000),
});

describe('database rules', () => {
  it('allows only one active session per user', async () => {
    const user = await createUser();
    const first = await prisma.session.create({ data: sessionFor(user.id, 'a') });
    await expect(prisma.session.create({ data: sessionFor(user.id, 'b') })).rejects.toMatchObject({
      code: 'P2002',
    });

    await prisma.session.update({
      where: { id: first.id },
      data: { revokedAt: new Date(), revokedReason: 'REPLACED' },
    });
    await expect(prisma.session.create({ data: sessionFor(user.id, 'b') })).resolves.toBeDefined();
  });

  it('requires a reason when a session is revoked', async () => {
    const user = await createUser();
    await expect(
      prisma.session.create({ data: { ...sessionFor(user.id, 'a'), revokedAt: new Date() } }),
    ).rejects.toThrow(/sessions_revoked_check/);
  });

  it('rejects usernames that are not lower case', async () => {
    await expect(createUser('Asha')).rejects.toThrow(/users_username_lowercase_check/);
  });

  it('rejects duplicate sibling categories at every level, ignoring case', async () => {
    const root = await prisma.category.create({ data: { name: 'Music' } });
    await expect(prisma.category.create({ data: { name: 'music' } })).rejects.toMatchObject({
      code: 'P2002',
    });

    // The same name is fine under a different parent.
    await prisma.category.create({ data: { name: 'Music', parentId: root.id } });
    await expect(
      prisma.category.create({ data: { name: 'MUSIC', parentId: root.id } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});
