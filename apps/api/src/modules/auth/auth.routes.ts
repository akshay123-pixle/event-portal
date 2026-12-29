import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { limitByIp, limitByUsername } from '../../middleware/login-rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import { createAuthController } from './auth.controller.js';
import { loginSchema } from './auth.schema.js';
import type { AuthService } from './auth.service.js';

export function authRoutes(authService: AuthService, cookieSecure: boolean): Router {
  const router = Router();
  const controller = createAuthController(authService, cookieSecure);

  router.post(
    '/login',
    limitByIp(),
    validateBody(loginSchema),
    limitByUsername(),
    controller.login,
  );
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth(authService), controller.me);

  return router;
}
