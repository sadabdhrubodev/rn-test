import { defineRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema';

function sessionOptions(): string {
  const opts = ['-c timezone=UTC'];
  return opts.join(' ');
}

const connectionString =
  process.env.DATABASE_URL ?? 'postgresql://localhost:54322/sadab_dhrubo_dev';

export const pool = new Pool({
  connectionString,
  max: 10,
  connectionTimeoutMillis: 5000,
  options: sessionOptions(),
});

// Drizzle 1.0: raw tables must be wrapped with defineRelations first.
export const relations = defineRelations(schema);

export const drizzleDb = drizzle({ client: pool, relations });

export type DrizzleDb = typeof drizzleDb;
