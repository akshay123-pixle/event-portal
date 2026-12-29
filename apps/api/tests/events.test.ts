import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import type { Express } from 'express';
import { DateTime } from 'luxon';
import request from 'supertest';
import sharp from 'sharp';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createDatabaseStorage } from '../src/storage/database-storage.js';
import { createLocalStorage } from '../src/storage/local-storage.js';
import {
  addEvent,
  type Browser,
  dataOf,
  type EventBody,
  insertEvent,
  loginAs,
  makePhoto,
  titlesOf,
} from './api-helpers.js';
import {
  createTestPrisma,
  createTestServer,
  createTestUser,
  resetDatabase,
  uploadDir,
} from './helpers.js';

const prisma = createTestPrisma();
const photo = await makePhoto();
const HOUR = 3_600_000;

let app: Express;
let priya: Browser; // in India
let james: Browser; // in London
let admin: Browser;
let priyaId: string;
let categoryId: string;

beforeEach(async () => {
  await resetDatabase(prisma);
  rmSync(uploadDir, { recursive: true, force: true });
  ({ id: priyaId } = await createTestUser(prisma, 'priya', 'USER', 'Asia/Kolkata'));
  await createTestUser(prisma, 'james', 'USER', 'Europe/London');
  await createTestUser(prisma, 'boss', 'ADMIN', 'Asia/Kolkata');
  const parent = await prisma.category.create({ data: { name: 'Arts' } });
  ({ id: categoryId } = await prisma.category.create({
    data: { name: 'Music', parentId: parent.id },
  }));
  ({ app } = createTestServer(prisma));
  [priya, james, admin] = await Promise.all([
    loginAs(app, 'priya'),
    loginAs(app, 'james'),
    loginAs(app, 'boss'),
  ]);
});
afterAll(async () => {
  rmSync(uploadDir, { recursive: true, force: true });
  await prisma.$disconnect();
});

const form = (changes: Record<string, string | undefined> = {}) => ({
  title: 'Jazz night',
  description: 'Live music by the river',
  categoryId,
  publishNow: 'true',
  ...changes,
});
const localTime = (zone: string, offsetMs: number) =>
  DateTime.now().setZone(zone).plus(offsetMs).toFormat("yyyy-MM-dd'T'HH:mm");
const scheduled = (publishAt: string) => form({ publishNow: undefined, publishAt });
const insert = (title: string, offsetMs: number) =>
  insertEvent(prisma, {
    title,
    createdById: priyaId,
    categoryId,
    publishAt: new Date(Date.now() + offsetMs),
  });
const savedFiles = () => (existsSync(uploadDir) ? readdirSync(uploadDir) : []);
const fieldsOf = (res: { body: unknown }) =>
  Object.keys((res.body as { error: { fields: object } }).error.fields).sort();

describe('adding an event', () => {
  it('saves the event with its photos in order and serves them', async () => {
    const res = await addEvent(priya, form(), [photo, await makePhoto('png', 50)]).expect(201);
    const event = dataOf<EventBody>(res);
    expect(event).toMatchObject({ status: 'published', category: { path: ['Arts', 'Music'] } });
    expect(event.media.map((item) => item.width)).toEqual([40, 50]);

    const file = await request(app)
      .get(event.media[0]?.url ?? '')
      .expect(200);
    expect(file.headers['content-type']).toBe('image/webp');
    expect(titlesOf(await james.get('/api/v1/events'))).toEqual(['Jazz night']);
  });

  it('reads the publish time on the clock of the user who adds it', async () => {
    const local = localTime('Asia/Kolkata', 24 * HOUR);
    const event = dataOf<EventBody>(await addEvent(priya, scheduled(local), [photo]).expect(201));
    expect(event.status).toBe('unpublished');
    expect(event.publishAt.local).toBe(`${local}:00`);
    expect(event.publishAt.utc).toBe(
      DateTime.fromISO(local, { zone: 'Asia/Kolkata' }).toUTC().toISO(),
    );
  });

  it('reports every invalid field at once and saves nothing', async () => {
    const res = await addEvent(
      priya,
      { title: ' ', categoryId: 'x', publishNow: 'true', publishAt: '2027-01-01T10:00' },
      [],
    );
    expect(res.status).toBe(400);
    expect(fieldsOf(res)).toEqual(['categoryId', 'description', 'photos', 'publishAt', 'title']);
    expect(await prisma.event.count()).toBe(0);
  });

  it.each([
    ['in the past', () => localTime('Asia/Kolkata', -HOUR)],
    ['not a real date', () => '2027-02-30T10:00'],
    ['missing', () => undefined],
  ])('refuses a publish time that is %s', async (_name, publishAt) => {
    const res = await addEvent(priya, form({ publishNow: undefined, publishAt: publishAt() }), [
      photo,
    ]);
    expect(res.status).toBe(400);
    expect(fieldsOf(res)).toEqual(['publishAt']);
  });

  it('refuses a category that does not exist', async () => {
    const missing = form({ categoryId: '0199c0de-0000-7000-8000-000000000000' });
    expect(fieldsOf(await addEvent(priya, missing, [photo]).expect(400))).toEqual(['categoryId']);
  });

  it('checks what a file contains, not what it is called', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
    for (const bad of [Buffer.from('<script>alert(1)</script>'), svg, await makePhoto('gif')]) {
      const res = await addEvent(priya, form(), [photo, [bad, 'photo.jpg']]);
      expect(res.status).toBe(400);
      expect(fieldsOf(res)).toEqual(['photos']);
    }
    expect(savedFiles()).toEqual([]);
  });

  it('limits the number and size of photos', async () => {
    await addEvent(priya, form(), Array<Buffer>(10).fill(photo)).expect(201);
    expect(fieldsOf(await addEvent(priya, form(), Array<Buffer>(11).fill(photo)))).toEqual([
      'photos',
    ]);
    const tooBig = Buffer.concat([photo, Buffer.alloc(5 * 1024 * 1024)]);
    expect(fieldsOf(await addEvent(priya, form(), [tooBig]))).toEqual(['photos']);
  });

  it('removes hidden data and shrinks very large photos', async () => {
    const large = await sharp({
      create: { width: 3000, height: 1500, channels: 3, background: '#36c' },
    })
      .withExif({ IFD0: { Copyright: 'private' } })
      .jpeg()
      .toBuffer();
    await addEvent(priya, form(), [large]).expect(201);
    const [name = ''] = savedFiles();
    const saved = await sharp(readFileSync(path.join(uploadDir, name))).metadata();
    expect(saved).toMatchObject({ width: 2000, height: 1000, format: 'webp' });
    expect(saved.exif).toBeUndefined();
  });

  it('removes photos already saved when something fails afterwards', async () => {
    const local = createLocalStorage(uploadDir);
    let saves = 0;
    const { app: failing } = createTestServer(prisma, {
      storage: {
        ...local,
        save: (key, content) =>
          ++saves === 2 ? Promise.reject(new Error('disk full')) : local.save(key, content),
      },
    });
    const browser = await loginAs(failing, 'priya');
    await addEvent(browser, form(), [photo, photo]).expect(500);
    expect(saves).toBe(2);
    expect(savedFiles()).toEqual([]);
    expect(await prisma.event.count()).toBe(0);
  });

  it('can keep photos in the database instead of a folder', async () => {
    const { app: online } = createTestServer(prisma, { storage: createDatabaseStorage(prisma) });
    const browser = await loginAs(online, 'boss');
    const event = dataOf<EventBody>(await addEvent(browser, form(), [photo, photo]).expect(201));
    const url = event.media[0]?.url ?? '';
    expect(savedFiles()).toEqual([]);
    expect(await prisma.storedFile.count()).toBe(2);

    const res = await request(online).get(url).expect(200).expect('Content-Type', 'image/webp');
    expect(res.headers['cache-control']).toContain('immutable');
    expect((await sharp(res.body as Buffer).metadata()).format).toBe('webp');
    await request(online).get('/uploads/nope.webp').expect(404);

    await browser.delete(`/api/v1/admin/events/${event.id}?mode=permanent`).expect(204);
    expect(await prisma.storedFile.count()).toBe(0);
    await request(online).get(url).expect(404);
  });
});

describe('publishing', () => {
  it('shows an event to others only once its publish time has passed', async () => {
    const { id } = await insert('Soon', 1500);
    expect(titlesOf(await james.get('/api/v1/events'))).toEqual([]);
    await james.get(`/api/v1/events/${id}`).expect(404);

    await wait(1600);
    expect(titlesOf(await james.get('/api/v1/events'))).toEqual(['Soon']);
    await james.get(`/api/v1/events/${id}`).expect(200);
  });

  it('lets the owner see their own waiting events', async () => {
    const { id } = await insert('Waiting', HOUR);
    await insert('Live', -HOUR);
    await insert('Later', 2 * HOUR);
    await priya.get(`/api/v1/events/${id}`).expect(200);
    expect(titlesOf(await priya.get('/api/v1/events'))).toEqual(['Live']);
    expect(titlesOf(await priya.get('/api/v1/events/mine'))).toEqual(['Later', 'Waiting', 'Live']);
    // The next one to go live comes first.
    expect(titlesOf(await priya.get('/api/v1/events/mine?status=unpublished'))).toEqual([
      'Waiting',
      'Later',
    ]);
    expect(titlesOf(await james.get('/api/v1/events/mine'))).toEqual([]);
  });

  it('shows the same moment on each user’s own clock', async () => {
    const event = await insert('Shared', -HOUR);
    await prisma.event.update({
      where: { id: event.id },
      data: { publishAt: new Date('2026-07-01T20:00:00Z') },
    });
    const seenBy = async (browser: Browser) =>
      dataOf<EventBody>(await browser.get(`/api/v1/events/${event.id}`)).publishAt.local;
    expect(await seenBy(priya)).toBe('2026-07-02T01:30:00');
    expect(await seenBy(james)).toBe('2026-07-01T21:00:00');

    await james.patch('/api/v1/users/me/timezone').send({ timezone: 'Asia/Tokyo' }).expect(200);
    expect(await seenBy(james)).toBe('2026-07-02T05:00:00');
    await james.patch('/api/v1/users/me/timezone').send({ timezone: 'Mars/Base' }).expect(400);
  });

  it('splits lists into pages without repeating events', async () => {
    const sameMoment = new Date(Date.now() - HOUR);
    for (let i = 0; i < 5; i++) {
      await insertEvent(prisma, {
        title: `Event ${i}`,
        createdById: priyaId,
        categoryId,
        publishAt: sameMoment,
      });
    }
    const pages = await Promise.all(
      [1, 2, 3].map((page) => james.get(`/api/v1/events?limit=2&page=${page}`)),
    );
    expect(new Set(pages.flatMap(titlesOf)).size).toBe(5);
    expect(pages[0]?.body).toMatchObject({
      meta: { page: 1, total: 5, totalPages: 3, serverTime: expect.any(String) as string },
    });
    await james.get('/api/v1/events?limit=1000').expect(400);
  });
});

describe('deleting', () => {
  it('lets users delete only their own events, and only temporarily', async () => {
    const live = await insert('Live', -HOUR);
    const waiting = await insert('Waiting', HOUR);
    await james.delete(`/api/v1/events/${live.id}`).expect(403);
    await james.delete(`/api/v1/events/${waiting.id}`).expect(404);

    await priya.delete(`/api/v1/events/${live.id}`).expect(204);
    await priya.get(`/api/v1/events/${live.id}`).expect(404);
    expect(titlesOf(await james.get('/api/v1/events'))).toEqual([]);
    expect(await prisma.event.count()).toBe(2);
  });

  it('lets an admin delete temporarily and restore', async () => {
    const { id } = await insert('Live', -HOUR);
    await admin.delete(`/api/v1/admin/events/${id}?mode=temporary`).expect(204);
    expect(titlesOf(await james.get('/api/v1/events'))).toEqual([]);

    const trash = await admin.get('/api/v1/admin/events?status=deleted').expect(200);
    expect(dataOf<object[]>(trash)).toMatchObject([
      { title: 'Live', deletedBy: { username: 'boss' }, deletedAt: { timezone: 'Asia/Kolkata' } },
    ]);

    await admin.post(`/api/v1/admin/events/${id}/restore`).expect(200);
    expect(titlesOf(await james.get('/api/v1/events'))).toEqual(['Live']);
  });

  it('permanently removes the event, its media and its files', async () => {
    const event = dataOf<EventBody>(await addEvent(priya, form(), [photo, photo]).expect(201));
    expect(savedFiles()).toHaveLength(2);
    await admin.delete(`/api/v1/admin/events/${event.id}?mode=permanent`).expect(204);
    expect(savedFiles()).toEqual([]);
    expect(await prisma.eventMedia.count()).toBe(0);
    await admin.delete(`/api/v1/admin/events/${event.id}?mode=permanent`).expect(404);
    await admin.post(`/api/v1/admin/events/${event.id}/restore`).expect(404);
  });

  it('never guesses which kind of delete was meant', async () => {
    const { id } = await insert('Live', -HOUR);
    await admin.delete(`/api/v1/admin/events/${id}`).expect(400);
    await admin.delete(`/api/v1/admin/events/${id}?mode=all`).expect(400);
    expect(await prisma.event.count({ where: { deletedAt: null } })).toBe(1);
  });
});

describe('admin event list', () => {
  it('filters every event and includes user and media info', async () => {
    await addEvent(priya, form({ title: 'Live' }), [photo]).expect(201);
    await insert('Waiting', HOUR);
    const list = (query = '') => admin.get(`/api/v1/admin/events${query}`).expect(200);

    expect(titlesOf(await list())).toEqual(['Waiting', 'Live']);
    expect(titlesOf(await list('?status=unpublished'))).toEqual(['Waiting']);
    const published = await list('?status=published');
    expect(dataOf<object[]>(published)).toMatchObject([
      {
        title: 'Live',
        createdBy: { username: 'priya', name: 'priya' },
        media: [{ mimeType: 'image/webp', sizeBytes: expect.any(Number) as number }],
      },
    ]);
  });

  it('searches titles and usernames, together with the status and the pages', async () => {
    const { id: jamesId } = await prisma.user.findUniqueOrThrow({ where: { username: 'james' } });
    await insert('Jazz night', -HOUR);
    await insert('Jazz brunch', HOUR);
    await insert('100% wool', -2 * HOUR);
    await insertEvent(prisma, {
      title: 'Poetry',
      createdById: jamesId,
      categoryId,
      publishAt: new Date(Date.now() - 3 * HOUR),
    });
    const search = (query: string) => admin.get(`/api/v1/admin/events?${query}`).expect(200);

    expect(titlesOf(await search('q=JAZZ'))).toEqual(['Jazz brunch', 'Jazz night']);
    expect(titlesOf(await search('q=jazz&status=published'))).toEqual(['Jazz night']);
    expect(titlesOf(await search('q=%20james%20'))).toEqual(['Poetry']);
    expect(titlesOf(await search('q='))).toHaveLength(4);
    // These would match everything if they reached the database as wildcards.
    expect(titlesOf(await search('q=%25'))).toEqual(['100% wool']);
    expect(titlesOf(await search('q=_'))).toEqual([]);

    const second = await search('q=priya&limit=2&page=2');
    expect(titlesOf(second)).toEqual(['100% wool']);
    expect(second.body).toMatchObject({ meta: { total: 3, totalPages: 2 } });
  });

  it('lets only an admin preview an event of someone else that is waiting', async () => {
    const { id } = await insert('Waiting', HOUR);
    const preview = await admin.get(`/api/v1/admin/events/${id}`).expect(200);
    expect(dataOf<object>(preview)).toMatchObject({ title: 'Waiting', status: 'unpublished' });
    await admin.get('/api/v1/admin/events/0199c0de-0000-7000-8000-000000000000').expect(404);

    await james.get(`/api/v1/admin/events/${id}`).expect(403);
    await james.get(`/api/v1/events/${id}`).expect(404);
    await request(app).get(`/api/v1/admin/events/${id}`).expect(401);
  });

  it('is closed to everyone else', async () => {
    const { id } = await insert('Live', -HOUR);
    await priya.get('/api/v1/admin/events').expect(403);
    await priya.delete(`/api/v1/admin/events/${id}?mode=permanent`).expect(403);
    await priya.post(`/api/v1/admin/events/${id}/restore`).expect(403);
    await request(app).get('/api/v1/events').expect(401);
    await addEvent(request.agent(app), form(), [photo]).expect(401);
  });
});
