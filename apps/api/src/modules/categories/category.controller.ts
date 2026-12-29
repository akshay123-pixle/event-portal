import type { Request, Response } from 'express';
import type { CreateCategoryInput } from './category.schema.js';
import type { CategoryService } from './category.service.js';

export function createCategoryController(categoryService: CategoryService) {
  return {
    list: async (_req: Request, res: Response) => {
      res.json({ data: (await categoryService.loadTree()).roots });
    },
    create: async (req: Request, res: Response) => {
      const category = await categoryService.create(req.body as CreateCategoryInput);
      res.status(201).json({ data: category });
    },
  };
}
