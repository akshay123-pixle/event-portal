import { z } from 'zod';
import { pagination, text } from '../../lib/schema.js';

export const createEventSchema = z
  .object({
    title: text('Enter a title').max(150, 'Use 150 characters or fewer'),
    description: text('Enter a description').max(5000, 'Use 5000 characters or fewer'),
    categoryId: z.uuid('Choose a category'),
    /** Date and time on the user's own clock, such as 2027-01-02T10:00. */
    publishAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Enter a valid date and time')
      .optional(),
    publishNow: z.stringbool('Must be true or false').default(false),
    photos: z.array(z.custom<Express.Multer.File>()).min(1, 'Add at least one photo'),
  })
  .refine((event) => event.publishNow !== Boolean(event.publishAt), {
    path: ['publishAt'],
    error: 'Choose either a publish time or "Publish now"',
    // Also run when other fields are wrong, so every problem is reported at once.
    when: () => true,
  });

export const listEventsSchema = z.object(pagination);

export const listOwnEventsSchema = z.object({
  ...pagination,
  status: z.enum(['published', 'unpublished']).optional(),
});

export const listAdminEventsSchema = z.object({
  ...pagination,
  status: z.enum(['published', 'unpublished', 'deleted']).optional(),
  /** Matches part of an event's title or of its creator's username. */
  q: z
    .string()
    .trim()
    .max(150, 'Use 150 characters or fewer')
    .refine((value) => !value.includes('\0'), 'Contains a character that is not allowed')
    .optional(),
});

export const deleteEventSchema = z.object({
  mode: z.enum(['temporary', 'permanent'], 'Choose "temporary" or "permanent"'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type EventStatus = NonNullable<z.infer<typeof listAdminEventsSchema>['status']>;
