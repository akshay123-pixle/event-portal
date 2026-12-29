import type { PrismaClient } from '../../lib/prisma.js';

const fields = { id: true, name: true, parentId: true } as const;

export function createCategoryRepository(prisma: PrismaClient) {
  return {
    findAll: () => prisma.category.findMany({ select: fields, orderBy: { name: 'asc' } }),
    create: (data: { name: string; parentId: string | null }) =>
      prisma.category.create({ data, select: fields }),
  };
}

export type CategoryRepository = ReturnType<typeof createCategoryRepository>;
export type CategoryRow = Awaited<ReturnType<CategoryRepository['findAll']>>[number];
