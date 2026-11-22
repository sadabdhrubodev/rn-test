# AGENTS.md — packages/db (Drizzle + Postgres)

## Stack

Drizzle ORM 1.0 RC + `pg` driver. Single shared schema source for the repo.

## Layout

- `src/schema/app-user.schema.ts`, `app-admin.schema.ts` — identity tables.
- `src/schema/auth/` — Better Auth tables per instance
  (`app_user_session/account`, `app_admin_session/account`).
- `src/db.ts` — `pool` + `relations` (`defineRelations(schema)`) +
  `drizzleDb`. Drizzle 1.0 API: `drizzle({ client: pool, relations })`.
- `drizzle.config.ts` — schema `./src/schema/index.ts`, out `./migrations/`.
- `src/migrate.ts`, `src/seeders/seed-admin.ts`, `src/scripts/` (see below).

## Rules (Drizzle 1.0 RC specifics)

- Tables must be wrapped with `defineRelations(schema)` before passing to
  `drizzle()` — raw tables no longer satisfy the schema type.
- Session/account timestamp columns use Drizzle default Date mode with
  `withTimezone: true` — never `mode: 'string'`, or Better Auth expiry
  comparisons break.
- Better Auth validates its core tables at runtime (`SCHEMA_MISMATCH` fails
  every request): user tables need `emailVerified` + `image`; session and
  account tables must exist per instance. Verification tables are dropped —
  see `packages/auth/AGENTS.md` for how that stays valid.
- Identity inserts use `crypto.randomUUID()` ids; emails get a
  lower-cased unique index.

## Scripts (`bun run --cwd packages/db <script>`)

- `db:generate` / `db:migrate` / `db:push` — drizzle-kit (kits reads
  `drizzle.config.ts`; needs `DATABASE_URL` exported or in `.env`).
- `db:create` — creates the DB from `DATABASE_URL` (any port/host).
- `db:clean [--yes]` — drops `public` + `drizzle` schemas (fresh migrate after).
- `db:backup [label]` / `db:restore [file] [--yes]` — plain-SQL dumps in
  repo-root `.backups/` (gitignored).
- `db:reset` — clean + migrate + seed admin. `db:seed:admin` — first
  super-admin (`SEED_ADMIN_EMAIL/PASSWORD/NAME`).

## Env (no .env in this package — ever)

- `src/load-env.ts` is imported first by every entry point
  (`drizzle.config.ts`, `migrate.ts`, `scripts/*`, `seeders/*`). Resolution:
  `process.env` → `packages/db/.env` (optional local override, never
  committed) → `apps/api/.env` (canonical).
- Root `db:*` scripts are plain proxies (`bun run --cwd packages/db ...`);
  env loading happens in-code, never via shell flags.

## Verify

- `bunx tsc --noEmit -p tsconfig.json`
- `bunx drizzle-kit check`
