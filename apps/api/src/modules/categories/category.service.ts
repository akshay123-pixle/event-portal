import { AppError } from '../../lib/errors.js';
import { isUniqueViolation } from '../../lib/prisma.js';
import { invalidFields } from '../../middleware/validate.js';
import { buildCategoryTree } from './category-tree.js';
import type { CategoryRepository } from './category.repository.js';
import type { CreateCategoryInput } from './category.schema.js';

export function createCategoryService(repository: CategoryRepository) {
  const loadTree = async () => buildCategoryTree(await repository.findAll());

  return {
    loadTree,

    async create({ name, parentId }: CreateCategoryInput) {
      const { byId } = await loadTree();
      const parent = parentId ? byId.get(parentId) : undefined;
      if (parentId && !parent) {
        throw invalidFields({ parentId: ['This parent category does not exist'] });
      }

      try {
        const created = await repository.create({ name, parentId: parentId ?? null });
        return { ...created, path: [...(parent?.path ?? []), created.name], children: [] };
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
        throw new AppError(409, 'CATEGORY_EXISTS', 'This category already exists here', {
          fields: { name: ['A category with this name already exists here'] },
        });
      }
    },
  };
}

export type CategoryService = ReturnType<typeof createCategoryService>;
