import type { Request, Response } from 'express';
import { pageMeta, type Page } from '../../lib/schema.js';
import { currentAuth } from '../../middleware/auth.js';
import { readId, validate } from '../../middleware/validate.js';
import {
  createEventSchema,
  deleteEventSchema,
  listAdminEventsSchema,
  listEventsSchema,
  listOwnEventsSchema,
} from './event.schema.js';
import type { EventService } from './event.service.js';

/** The server's time is included so countdowns do not depend on the browser's clock. */
function sendPage(
  res: Response,
  page: Page,
  { events, total, now }: { events: unknown[]; total: number; now: Date },
) {
  res.json({ data: events, meta: { ...pageMeta(page, total), serverTime: now.toISOString() } });
}

export function createEventController(eventService: EventService) {
  return {
    list: async (req: Request, res: Response) => {
      const page = validate(listEventsSchema, req.query);
      sendPage(res, page, await eventService.listPublished(currentAuth(req).user, page));
    },

    listOwn: async (req: Request, res: Response) => {
      const { status, ...page } = validate(listOwnEventsSchema, req.query);
      sendPage(res, page, await eventService.listOwn(currentAuth(req).user, page, status));
    },

    listForAdmin: async (req: Request, res: Response) => {
      const { status, q, ...page } = validate(listAdminEventsSchema, req.query);
      sendPage(res, page, await eventService.listForAdmin(currentAuth(req).user, page, status, q));
    },

    getForAdmin: async (req: Request, res: Response) => {
      const { event, now } = await eventService.getForAdmin(
        readId(req.params),
        currentAuth(req).user,
      );
      res.json({ data: event, meta: { serverTime: now.toISOString() } });
    },

    get: async (req: Request, res: Response) => {
      const { event, now } = await eventService.get(readId(req.params), currentAuth(req).user);
      res.json({ data: event, meta: { serverTime: now.toISOString() } });
    },

    create: async (req: Request, res: Response) => {
      const input = validate(createEventSchema, {
        ...(req.body as Record<string, unknown> | undefined),
        photos: req.files ?? [],
      });
      const event = await eventService.create(input, currentAuth(req).user);
      res.status(201).json({ data: event });
    },

    deleteOwn: async (req: Request, res: Response) => {
      await eventService.deleteOwn(readId(req.params), currentAuth(req).user);
      res.status(204).end();
    },

    deleteAsAdmin: async (req: Request, res: Response) => {
      const id = readId(req.params);
      const { mode } = validate(deleteEventSchema, req.query);
      if (mode === 'permanent') await eventService.deletePermanently(id);
      else await eventService.deleteTemporarily(id, currentAuth(req).user);
      res.status(204).end();
    },

    restore: async (req: Request, res: Response) => {
      const event = await eventService.restore(readId(req.params), currentAuth(req).user);
      res.json({ data: event });
    },
  };
}

export type EventController = ReturnType<typeof createEventController>;
