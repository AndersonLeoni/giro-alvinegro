import { z } from 'zod';
import { validationError } from './errors.js';

export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  throw validationError(result.error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  })));
}

export const paginationSchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
