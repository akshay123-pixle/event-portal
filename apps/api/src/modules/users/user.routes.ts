import { Router } from 'express';
import { currentAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import type { UserRepository } from './user.repository.js';
import { timezoneSchema } from './user.schema.js';

// Changing the time zone has no rules beyond validation, so it needs no service.
export function userRoutes(userRepository: UserRepository): Router {
  const router = Router();

  router.patch('/me/timezone', async (req, res) => {
    const { timezone } = validate(timezoneSchema, req.body);
    const user = await userRepository.updateTimezone(currentAuth(req).user.id, timezone);
    res.json({ data: { user } });
  });

  return router;
}
