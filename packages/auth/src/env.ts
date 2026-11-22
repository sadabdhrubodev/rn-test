import { authSchema, parseEnvOrThrow } from '@repo/validation-schema';
import { z } from 'zod';

const schema = authSchema.extend({
  NODE_ENV: z.enum(['local', 'development', 'qa', 'staging', 'production']).optional(),
});

type AuthSliceEnv = z.infer<typeof schema>;

function parse(): AuthSliceEnv {
  return parseEnvOrThrow(schema, '@repo/auth');
}

let cached: AuthSliceEnv | null = null;

function getEnv(): AuthSliceEnv {
  if (!cached) cached = parse();
  return cached;
}

export const ENV: AuthSliceEnv = new Proxy({} as AuthSliceEnv, {
  get(_t, prop: string) {
    return (getEnv() as unknown as Record<string, unknown>)[prop];
  },
});

export const getAuthEnv = getEnv;

export function isLocal() {
  return ENV.NODE_ENV === 'local' || !ENV.NODE_ENV;
}
