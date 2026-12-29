import type { Prisma } from '../../generated/prisma/client.js';
import type { PrismaClient } from '../../lib/prisma.js';
import type { Page } from '../../lib/schema.js';
import type { EventStatus } from './event.schema.js';

const person = { select: { id: true, username: true, name: true } } as const;

const fields = {
  id: true,
  title: true,
  description: true,
  categoryId: true,
  publishAt: true,
  createdAt: true,
  deletedAt: true,
  createdBy: person,
  deletedBy: person,
  media: {
    select: { id: true, url: true, mimeType: true, sizeBytes: true, width: true, height: true },
    orderBy: { position: 'asc' },
  },
} satisfies Prisma.EventSelect;

export type EventRow = Prisma.EventGetPayload<{ select: typeof fields }>;
export type NewEventMedia = Omit<Prisma.EventMediaCreateManyEventInput, 'id' | 'position'>;

export interface NewEvent {
  title: string;
  description: string;
  categoryId: string;
  createdById: string;
  publishAt: Date;
  media: NewEventMedia[];
}

export interface EventFilter {
  /** Without a status, every event that is not deleted matches. */
  status?: EventStatus | undefined;
  createdById?: string | undefined;
  /** Part of a title or of the creator's username, in any case. */
  search?: string | undefined;
}

/** So that "%" and "_" are searched for as they are, instead of matching anything. */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&');

function toWhere({ status, createdById, search }: EventFilter, now: Date): Prisma.EventWhereInput {
  const contains = search && { contains: escapeLike(search), mode: 'insensitive' as const };
  return {
    ...(createdById && { createdById }),
    deletedAt: status === 'deleted' ? { not: null } : null,
    ...(status === 'published' && { publishAt: { lte: now } }),
    ...(status === 'unpublished' && { publishAt: { gt: now } }),
    ...(contains && { OR: [{ title: contains }, { createdBy: { username: contains } }] }),
  };
}

export function createEventRepository(prisma: PrismaClient) {
  return {
    create: ({ media, ...event }: NewEvent): Promise<EventRow> =>
      prisma.event.create({
        data: {
          ...event,
          media: { createMany: { data: media.map((item, position) => ({ ...item, position })) } },
        },
        select: fields,
      }),

    async findPage(filter: EventFilter, now: Date, { page, limit }: Page) {
      const where = toWhere(filter, now);
      // Waiting events start with the next one to go live. Every other list starts with the newest.
      const order = filter.status === 'unpublished' ? 'asc' : 'desc';
      const [events, total] = await Promise.all([
        prisma.event.findMany({
          where,
          select: fields,
          orderBy: [{ publishAt: order }, { id: order }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.event.count({ where }),
      ]);
      return { events, total };
    },

    findById: (id: string): Promise<EventRow | null> =>
      prisma.event.findUnique({ where: { id }, select: fields }),

    /** Does nothing if the event is already deleted, so the first deletion stays on record. */
    async markDeleted(id: string, deletedById: string, now: Date): Promise<void> {
      await prisma.event.updateMany({
        where: { id, deletedAt: null },
        data: { deletedAt: now, deletedById },
      });
    },

    async restore(id: string): Promise<void> {
      await prisma.event.updateMany({
        where: { id },
        data: { deletedAt: null, deletedById: null },
      });
    },

    /** Removes the event and its media rows. Returns the files that are no longer needed. */
    async deletePermanently(id: string): Promise<string[] | undefined> {
      return prisma.$transaction(async (tx) => {
        const media = await tx.eventMedia.findMany({
          where: { eventId: id },
          select: { storageKey: true },
        });
        const { count } = await tx.event.deleteMany({ where: { id } });
        return count === 0 ? undefined : media.map((item) => item.storageKey);
      });
    },
  };
}

export type EventRepository = ReturnType<typeof createEventRepository>;
