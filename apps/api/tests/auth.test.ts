import express from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { errorHandler } from '../src/middleware/error-handler.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import {
  MAX_FAILURES_PER_IP,
  MAX_FAILURES_PER_USERNAME,
} from '../src/middleware/login-rate-limit.js';
import { createAuthRepository } from '../src/modules/auth/auth.repository.js';
import { createAuthService } from '../src/modules/auth/auth.service.js';
import {
  createTestPrisma,
  createTestServer,
  createTestUser,
  PASSWORD,
  resetDatabase,
} from './helpers.js';

const prisma = createTestPrisma();
let app: Express;

beforeEach(async () => {
  await resetDatabase(prisma);
  await createTestUser(prisma, 'asha');
  // A new app for each test also starts with empty rate limits.
  ({ app } = createTestServer(prisma));
});
afterAll(() => prisma.$disconnect());

const login = (agent: ReturnType<typeof request.agent>, username = 'asha', password = PASSWORD) =>
  agent.post('/api/v1/auth/login').send({ username, password });
const me = (agent: ReturnType<typeof request.agent>) => agent.get('/api/v1/auth/me');

describe('login', () => {
  it('returns the user and a protected cookie, but never the password hash or raw token', async () => {
    const res = await login(request.agent(app), ' ASHA ');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: {
        user: {
          id: expect.any(String) as string,
          username: 'asha',
          name: 'asha',
          role: 'USER',
          timezone: 'UTC',
        },
      },
    });

    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    const token = /event_portal_session=([^;]+)/.exec(cookie)?.[1];
    const session = await prisma.session.findFirstOrThrow();
    expect(session.tokenHash).not.toBe(token);
  });

  it('gives the same answer for a wrong password and an unknown username', async () => {
    const wrongPassword = await login(request.agent(app), 'asha', 'nope');
    const unknownUser = await login(request.agent(app), 'nobody', 'nope');
    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body).toEqual(wrongPassword.body);
  });

  it('reports each missing field', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ username: '  ' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        fields: { username: ['Enter your username'], password: ['Enter your password'] },
      },
    });
  });

  it('refuses requests sent from another website', async () => {
    const attempt = (origin: string) =>
      request(app)
        .post('/api/v1/auth/login')
        .set('Origin', origin)
        .send({ username: 'asha', password: PASSWORD });
    expect((await attempt('https://evil.example')).status).toBe(403);
    expect((await attempt('null')).status).toBe(403);
    expect((await attempt('http://localhost:5173')).status).toBe(200);
  });
});

describe('single login', () => {
  it('logs out the first browser when a second one logs in, and vice versa', async () => {
    const safari = request.agent(app);
    const chrome = request.agent(app);

    await login(safari);
    await login(chrome);
    const replaced = await me(safari);
    expect(replaced.status).toBe(401);
    expect(replaced.body).toMatchObject({
      error: {
        code: 'SESSION_REPLACED',
        details: { replacedAt: expect.any(String) as string },
      },
    });
    expect((await me(chrome)).status).toBe(200);

    await login(safari);
    expect((await me(safari)).status).toBe(200);
    expect((await me(chrome)).body).toMatchObject({ error: { code: 'SESSION_REPLACED' } });
  });

  it('leaves exactly one active session after simultaneous logins', async () => {
    const browsers = Array.from({ length: 5 }, () => request.agent(app));
    const results = await Promise.all(browsers.map((browser) => login(browser)));
    expect(results.map((res) => res.status)).toEqual([200, 200, 200, 200, 200]);
    expect(await prisma.session.count({ where: { revokedAt: null } })).toBe(1);

    const checks = await Promise.all(browsers.map((browser) => me(browser)));
    expect(checks.filter((res) => res.status === 200)).toHaveLength(1);
  });

  it('does not affect other users', async () => {
    await createTestUser(prisma, 'ben');
    const asha = request.agent(app);
    await login(asha);
    await login(request.agent(app), 'ben');
    expect((await me(asha)).status).toBe(200);
  });

  it('does not treat logging in again from the same browser as another browser', async () => {
    const browser = request.agent(app);
    await login(browser);
    await login(browser);
    expect((await me(browser)).status).toBe(200);
    expect(await prisma.session.count({ where: { revokedReason: 'REPLACED' } })).toBe(0);
  });
});

describe('sessions', () => {
  it('requires a login', async () => {
    const res = await me(request.agent(app));
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('rejects an expired session', async () => {
    const browser = request.agent(app);
    await login(browser);
    await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await me(browser)).status).toBe(401);
  });

  it('ends the session on the server when logging out', async () => {
    const browser = request.agent(app);
    const cookie = String((await login(browser)).headers['set-cookie']).split(';')[0] ?? '';
    expect((await browser.post('/api/v1/auth/logout')).status).toBe(204);

    // A copy of the old cookie no longer works either.
    expect((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).status).toBe(401);
    expect((await browser.post('/api/v1/auth/logout')).status).toBe(204);
  });
});

describe('login rate limit', () => {
  it('blocks a username after too many failures, even with the right password', async () => {
    const agent = request.agent(app);
    for (let i = 0; i < MAX_FAILURES_PER_USERNAME; i++) {
      expect((await login(agent, 'asha', 'nope')).status).toBe(401);
    }
    const blocked = await login(agent);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    expect(blocked.body).toMatchObject({ error: { code: 'TOO_MANY_ATTEMPTS' } });

    await createTestUser(prisma, 'ben');
    expect((await login(agent, 'ben')).status).toBe(200);
  });

  it('blocks an address that tries many usernames', async () => {
    const agent = request.agent(app);
    for (let i = 0; i < MAX_FAILURES_PER_IP; i++) await login(agent, `user${i}`, 'nope');
    expect((await login(agent)).status).toBe(429);
  });

  it('tells visitors behind trusted proxies apart, and ignores addresses they make up', async () => {
    const { app: online } = createTestServer(prisma, { TRUSTED_PROXIES: 3 });
    // As on Render: the first proxy adds the visitor's address, and the next ones add each other.
    // Anything before those came from the visitor.
    const proxies = '192.0.2.1, 10.0.0.1';
    const attempt = (address: string, username: string, password?: string) =>
      login(
        request.agent(online).set('X-Forwarded-For', `${address}, ${proxies}`),
        username,
        password,
      );
    for (let i = 0; i < MAX_FAILURES_PER_IP; i++) {
      await attempt(`198.51.100.${i}, 203.0.113.1`, `user${i}`, 'nope');
    }
    expect((await attempt('198.51.100.99, 203.0.113.1', 'asha')).status).toBe(429);
    expect((await attempt('203.0.113.2', 'asha')).status).toBe(200);
  });

  it('does not count successful logins', async () => {
    const agent = request.agent(app);
    for (let i = 0; i <= MAX_FAILURES_PER_USERNAME; i++) {
      expect((await login(agent)).status).toBe(200);
    }
  });
});

describe('roles', () => {
  it('lets only admins through', async () => {
    await createTestUser(prisma, 'boss', 'ADMIN');
    const authService = createAuthService(createAuthRepository(prisma), {
      replaced: () => undefined,
      ended: () => undefined,
    });
    const guarded = express()
      .get('/', requireAuth(authService), requireRole('ADMIN'), (_req, res) => {
        res.json('ok');
      })
      .use(errorHandler);

    const statusFor = async (username: string) => {
      const cookie = String((await login(request.agent(app), username)).headers['set-cookie']);
      return (
        await request(guarded)
          .get('/')
          .set('Cookie', cookie.split(';')[0] ?? '')
      ).status;
    };
    expect(await statusFor('asha')).toBe(403);
    expect(await statusFor('boss')).toBe(200);
    expect((await request(guarded).get('/')).status).toBe(401);
  });
});
