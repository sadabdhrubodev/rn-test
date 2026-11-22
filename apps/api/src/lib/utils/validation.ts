import type { ZodError } from 'zod';

/** Flatten a Zod validation failure into a single client-readable message. */
export function getZodError(error: ZodError): string {
  return error.issues.map((i) => i.message).join('; ');
}
