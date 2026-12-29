import { z } from 'zod';
import { isTimeZone } from '../../lib/time.js';

export const timezoneSchema = z.object({
  timezone: z
    .string('Choose a time zone')
    .max(64, 'Choose a valid time zone')
    .refine(isTimeZone, 'Choose a valid time zone, such as Asia/Kolkata'),
});
