import path from 'node:path';
import { config } from 'dotenv';

// Loads environment variables for db scripts and drizzle-kit.
//
// Resolution order:
//   1. process.env.DATABASE_URL (if already set — e.g. CI / docker)
//   2. packages/db/.env             (optional local override, not committed)
//   3. apps/api/.env                (the canonical app env)
//
// Each entry point (drizzle.config.ts, migrate.ts, scripts/*, seeders/*)
// imports this file as the very first thing it does.

if (!process.env.DATABASE_URL) {
  config({ path: path.join(__dirname, '..', '.env') });
}
if (!process.env.DATABASE_URL) {
  config({ path: path.join(__dirname, '..', '..', '..', 'apps', 'api', '.env') });
}
