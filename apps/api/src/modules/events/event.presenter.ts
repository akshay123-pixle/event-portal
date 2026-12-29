import { toLocalTime } from '../../lib/time.js';
import type { CategoryNode } from '../categories/category-tree.js';
import type { EventRow } from './event.repository.js';

export interface Viewer {
  timezone: string;
  now: Date;
  categories: Map<string, CategoryNode>;
}

/** What any user may see. */
export function presentEvent(event: EventRow, { timezone, now, categories }: Viewer) {
  const category = categories.get(event.categoryId);
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    category: { id: event.categoryId, name: category?.name, path: category?.path },
    status: event.publishAt <= now ? ('published' as const) : ('unpublished' as const),
    publishAt: toLocalTime(event.publishAt, timezone),
    createdBy: { id: event.createdBy.id, name: event.createdBy.name },
    media: event.media.map(({ id, url, width, height }) => ({ id, url, width, height })),
  };
}

/** Adds the user, media and deletion details that only admins see. */
export function presentAdminEvent(event: EventRow, viewer: Viewer) {
  return {
    ...presentEvent(event, viewer),
    createdBy: event.createdBy,
    createdAt: toLocalTime(event.createdAt, viewer.timezone),
    media: event.media,
    deletedAt: event.deletedAt && toLocalTime(event.deletedAt, viewer.timezone),
    deletedBy: event.deletedBy,
  };
}
