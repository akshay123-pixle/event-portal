import { z } from 'zod';
import { text } from '../../lib/schema.js';

export const createCategorySchema = z.object({
  name: text('Enter a category name').max(100, 'Use 100 characters or fewer'),
  parentId: z.uuid('Choose a valid parent category').nullish(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
