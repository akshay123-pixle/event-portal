import { z } from 'zod';

export const loginSchema = z.object({
  username: z
    .string('Enter your username')
    .trim()
    .toLowerCase()
    .min(1, 'Enter your username')
    .max(50),
  password: z.string('Enter your password').min(1, 'Enter your password').max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;
