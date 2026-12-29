import { z } from 'zod';
import { text } from '../../lib/schema.js';

export const loginSchema = z.object({
  username: text('Enter your username').toLowerCase().max(50),
  password: z.string('Enter your password').min(1, 'Enter your password').max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;
