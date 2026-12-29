import { Router } from 'express';
import { uploadPhotos } from '../../middleware/upload-photos.js';
import type { EventController } from './event.controller.js';

export function eventRoutes(controller: EventController): Router {
  const router = Router();

  router.get('/', controller.list);
  router.post('/', uploadPhotos, controller.create);
  router.get('/mine', controller.listOwn);
  router.get('/:id', controller.get);
  router.delete('/:id', controller.deleteOwn);

  return router;
}
