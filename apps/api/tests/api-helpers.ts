import type { Express } from 'express';
import request from 'supertest';
import sharp from 'sharp';
import type { PrismaClient } from '../src/lib/prisma.js';
import { PASSWORD } from './helpers.js';

export type Browser = ReturnType<typeof request.agent>;

export async function loginAs(app: Express, username: string): Promise<Browser> {
  const browser = request.agent(app);
  await browser.post('/api/v1/auth/login').send({ username, password: PASSWORD }).expect(200);
  return browser;
}

export const makePhoto = (format: 'jpeg' | 'png' | 'webp' | 'gif' = 'jpeg', width = 40) =>
  sharp({ create: { width, height: 30, channels: 3, background: '#c33' } })
    .toFormat(format)
    .toBuffer();

export interface EventBody {
  id: string;
  title: string;
  status: string;
  publishAt: { utc: string; local: string; timezone: string };
  category: { path: string[] };
  media: { url: string; width: number; height: number }[];
}

export const dataOf = <T>(res: { body: unknown }) => (res.body as { data: T }).data;
export const titlesOf = (res: { body: unknown }) =>
  dataOf<EventBody[]>(res).map((event) => event.title);

/** Sends the add-event form. Fields given as undefined are left out. */
export function addEvent(
  browser: Browser,
  fields: Record<string, string | undefined>,
  photos: (Buffer | [Buffer, string])[],
) {
  let req = browser.post('/api/v1/events');
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined) req = req.field(name, value);
  }
  photos.forEach((photo, index) => {
    const [content, name] = Buffer.isBuffer(photo) ? [photo, `photo${index}.jpg`] : photo;
    req = req.attach('photos', content, name);
  });
  return req;
}

/** Creates an event directly, with any publish time. */
export function insertEvent(
  prisma: PrismaClient,
  event: { title: string; createdById: string; categoryId: string; publishAt: Date },
) {
  return prisma.event.create({ data: { ...event, description: 'About this event' } });
}
