import { z } from 'zod';

export const authSchema = z.object({
  BETTER_AUTH_SECRET_USER: z.string().min(32, {
    message: 'BETTER_AUTH_SECRET_USER must be at least 32 characters',
  }),
  BETTER_AUTH_SECRET_ADMIN: z.string().min(32, {
    message: 'BETTER_AUTH_SECRET_ADMIN must be at least 32 characters',
  }),
  BETTER_AUTH_URL: z.string().url().default('http://localhost:4000'),
  ADMIN_PORTAL_ORIGIN: z.string().url().default('http://localhost:3001'),
});

export type AuthEnv = z.infer<typeof authSchema>;

export const databaseSchema = z.object({
  DATABASE_URL: z.string().min(1),
});

export function parseEnvOrThrow<T extends z.ZodTypeAny>(schema: T, label: string): z.infer<T> {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`[${label}] invalid env: ${msg}`);
  }
  return parsed.data;
}
