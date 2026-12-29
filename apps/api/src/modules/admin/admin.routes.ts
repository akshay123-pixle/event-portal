import { Router } from 'express';
import { requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import type { createCategoryController } from '../categories/category.controller.js';
import { createCategorySchema } from '../categories/category.schema.js';
import type { EventController } from '../events/event.controller.js';

export function adminRoutes(
  events: EventController,
  categories: ReturnType<typeof createCategoryController>,
): Router {
  const router = Router();
  router.use(requireRole('ADMIN'));

  router.get('/events', events.listForAdmin);
  router.get('/events/:id', events.getForAdmin);
  router.delete('/events/:id', events.deleteAsAdmin);
  router.post('/events/:id/restore', events.restore);
  router.post('/categories', validateBody(createCategorySchema), categories.create);

  return router;
}
