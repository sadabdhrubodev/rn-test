import { z } from 'zod';

// Admin portal env — client-exposable values only, always NEXT_PUBLIC_ prefixed.
// Server secrets (DB URL, auth secrets) live in apps/api/.env, never here.
const adminEnvSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url(),
});

function parse(): z.infer<typeof adminEnvSchema> {
  // Read each key explicitly. Next.js statically inlines NEXT_PUBLIC_*
  // per key at build time, but the whole process.env object does not exist
  // in client components — safeParse(process.env) would always fail there.
  const parsed = adminEnvSchema.safeParse({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  });
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`[admin env] invalid: ${msg}`);
  }
  return parsed.data;
}

export const ENV = parse();
