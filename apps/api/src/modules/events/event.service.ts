import { randomUUID } from 'node:crypto';
import { AppError } from '../../lib/errors.js';
import type { Logger } from '../../lib/logger.js';
import type { Page } from '../../lib/schema.js';
import { localTimeToDate } from '../../lib/time.js';
import { invalidFields } from '../../middleware/validate.js';
import { processImage, type ProcessedImage } from '../../storage/image.js';
import type { Storage } from '../../storage/storage.js';
import type { PublicUser } from '../auth/auth.types.js';
import type { CategoryService } from '../categories/category.service.js';
import { presentAdminEvent, presentEvent, type Viewer } from './event.presenter.js';
import type { EventFilter, EventRepository, EventRow, NewEventMedia } from './event.repository.js';
import type { CreateEventInput, EventStatus } from './event.schema.js';

interface Dependencies {
  repository: EventRepository;
  categoryService: Pick<CategoryService, 'loadTree'>;
  storage: Storage;
  logger: Logger;
}

const notFound = () => new AppError(404, 'EVENT_NOT_FOUND', 'This event does not exist');

function readPublishTime({ publishAt }: CreateEventInput, timezone: string, now: Date): Date {
  if (!publishAt) return now;
  const result = localTimeToDate(publishAt, timezone);
  if (!result.ok) throw invalidFields({ publishAt: [result.reason] });
  if (result.date <= now) {
    throw invalidFields({ publishAt: ['Choose a time in the future, or use "Publish now"'] });
  }
  return result.date;
}

/** One at a time, so a large upload cannot use up the server's memory. */
async function readPhotos(files: Express.Multer.File[]): Promise<ProcessedImage[]> {
  const images: ProcessedImage[] = [];
  for (const [index, file] of files.entries()) {
    const image = await processImage(file.buffer);
    if (!image) {
      throw invalidFields({
        photos: [`Photo ${index + 1} is not a valid JPEG, PNG or WebP image`],
      });
    }
    images.push(image);
  }
  return images;
}

export function createEventService({ repository, categoryService, storage, logger }: Dependencies) {
  async function viewerFor(user: PublicUser, now: Date): Promise<Viewer> {
    const { byId } = await categoryService.loadTree();
    return { timezone: user.timezone, now, categories: byId };
  }

  /** A file that cannot be removed only wastes space, so it is logged and never fails a request. */
  async function removeFiles(keys: string[]): Promise<void> {
    const results = await Promise.allSettled(keys.map((key) => storage.remove(key)));
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        logger.error({ err: result.reason as unknown, key: keys[index] }, 'Could not remove file');
      }
    });
  }

  async function listPage<T>(
    user: PublicUser,
    filter: EventFilter,
    page: Page,
    present: (event: EventRow, viewer: Viewer) => T,
  ) {
    const now = new Date();
    const [{ events, total }, viewer] = await Promise.all([
      repository.findPage(filter, now, page),
      viewerFor(user, now),
    ]);
    return { events: events.map((event) => present(event, viewer)), total, now };
  }

  /** Other people's unpublished events look the same as events that do not exist. */
  async function findVisible(id: string, user: PublicUser, now: Date): Promise<EventRow> {
    const event = await repository.findById(id);
    const isOwner = event?.createdBy.id === user.id;
    if (!event || event.deletedAt || (event.publishAt > now && !isOwner)) throw notFound();
    return event;
  }

  return {
    async create(input: CreateEventInput, user: PublicUser) {
      const now = new Date();
      const publishAt = readPublishTime(input, user.timezone, now);
      const viewer = await viewerFor(user, now);
      if (!viewer.categories.has(input.categoryId)) {
        throw invalidFields({ categoryId: ['This category does not exist'] });
      }
      const images = await readPhotos(input.photos);

      const startedKeys: string[] = [];
      try {
        const media: NewEventMedia[] = [];
        for (const { content, ...image } of images) {
          const storageKey = `${randomUUID()}.webp`;
          startedKeys.push(storageKey);
          const url = await storage.save(storageKey, content);
          media.push({ ...image, storageKey, url, sizeBytes: content.length });
        }
        const { title, description, categoryId } = input;
        const event = await repository.create({
          title,
          description,
          categoryId,
          createdById: user.id,
          publishAt,
          media,
        });
        return presentEvent(event, viewer);
      } catch (err) {
        await removeFiles(startedKeys);
        throw err;
      }
    },

    listPublished: (user: PublicUser, page: Page) =>
      listPage(user, { status: 'published' }, page, presentEvent),

    listOwn: (user: PublicUser, page: Page, status?: EventStatus) =>
      listPage(user, { status, createdById: user.id }, page, presentEvent),

    listForAdmin: (admin: PublicUser, page: Page, status?: EventStatus, search?: string) =>
      listPage(admin, { status, search }, page, presentAdminEvent),

    /** Any event, whoever added it and whatever its status. */
    async getForAdmin(id: string, admin: PublicUser) {
      const now = new Date();
      const event = await repository.findById(id);
      if (!event) throw notFound();
      return { event: presentAdminEvent(event, await viewerFor(admin, now)), now };
    },

    async get(id: string, user: PublicUser) {
      const now = new Date();
      const event = await findVisible(id, user, now);
      return { event: presentEvent(event, await viewerFor(user, now)), now };
    },

    async deleteOwn(id: string, user: PublicUser): Promise<void> {
      const now = new Date();
      const event = await findVisible(id, user, now);
      if (event.createdBy.id !== user.id) {
        throw new AppError(403, 'FORBIDDEN', 'You can only delete your own events');
      }
      await repository.markDeleted(id, user.id, now);
    },

    async deleteTemporarily(id: string, admin: PublicUser): Promise<void> {
      if (!(await repository.findById(id))) throw notFound();
      await repository.markDeleted(id, admin.id, new Date());
    },

    async deletePermanently(id: string): Promise<void> {
      const files = await repository.deletePermanently(id);
      if (!files) throw notFound();
      await removeFiles(files);
    },

    async restore(id: string, admin: PublicUser) {
      await repository.restore(id);
      const event = await repository.findById(id);
      if (!event) throw notFound();
      return presentAdminEvent(event, await viewerFor(admin, new Date()));
    },
  };
}

export type EventService = ReturnType<typeof createEventService>;
