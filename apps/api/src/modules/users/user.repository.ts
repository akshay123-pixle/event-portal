import type { PrismaClient } from '../../lib/prisma.js';

export function createUserRepository(prisma: PrismaClient) {
  return {
    updateTimezone: (id: string, timezone: string) =>
      prisma.user.update({
        where: { id },
        data: { timezone },
        select: { id: true, username: true, name: true, role: true, timezone: true },
      }),
  };
}

export type UserRepository = ReturnType<typeof createUserRepository>;
