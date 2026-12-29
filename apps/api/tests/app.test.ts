import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';
import { createPrismaClient } from '../src/lib/prisma.js';
import { createTestPrisma, createTestServer, webDir } from './helpers.js';

const prisma = createTestPrisma();
const { app } = createTestServer(prisma);

afterAll(() => prisma.$disconnect());

describe('app', () => {
  it('reports healthy when the database is reachable', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });

  it('returns 503 without leaking details when the database is down', async () => {
    const broken = createPrismaClient('postgresql://nobody:secret@127.0.0.1:1/none');
    const res = await request(createTestServer(broken).app).get('/api/v1/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is not reachable' },
    });
  });

  it('returns a JSON error for an unknown route', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'BAD_REQUEST' } });
  });
});

describe('web app', () => {
  mkdirSync(path.join(webDir, 'assets'));
  writeFileSync(path.join(webDir, 'index.html'), '<title>Event Portal</title>');
  writeFileSync(path.join(webDir, 'assets/app-1a2b.js'), 'start()');
  const { app: site } = createTestServer(prisma);

  it('answers every page address with the web app, never kept by the browser unchecked', async () => {
    for (const page of ['/', '/mine', '/admin/events', '/events/123']) {
      const res = await request(site).get(page).expect(200);
      expect(res.text).toContain('Event Portal');
      expect(res.headers['cache-control']).toBe('no-cache');
    }
  });

  it('lets browsers keep built files for good', async () => {
    const res = await request(site).get('/assets/app-1a2b.js').expect(200);
    expect(res.headers['cache-control']).toContain('immutable');
  });

  it('does not answer a missing API route, photo or script with a page', async () => {
    for (const address of ['/api/v1/nope', '/uploads/nope.webp', '/assets/nope.js']) {
      const res = await request(site).get(address).expect(404);
      expect(res.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
    }
  });

  it('allows photo previews and does not force HTTPS on a plain HTTP address', async () => {
    const res = await request(site).get('/');
    const policy = res.headers['content-security-policy'];
    expect(policy).toMatch(/img-src [^;]*blob:/);
    expect(policy).not.toContain('upgrade-insecure-requests');
  });
});

describe('loadEnv', () => {
  it('names the invalid variable but never prints its value', () => {
    const load = () => loadEnv({ DATABASE_URL: 'mysql://user:topsecret@host/db' });
    expect(load).toThrow(/DATABASE_URL/);
    expect(load).not.toThrow(/topsecret/);
  });
});
