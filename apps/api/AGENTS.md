# AGENTS.md — apps/api (NestJS backend)

## Stack

NestJS 12 + platform-express, Better Auth 1.7 (via `@repo/auth`), Drizzle 1.0 RC
(via `@repo/db`), Zod DTOs (via `@repo/validation-schema`). Port 4000.

## Layout

- `src/main.ts` — bootstrap: `dotenv/config` first, cookie-parser, CORS with
  `credentials: true`, rate limits on login/signup routes.
- `src/app.module.ts` — wires feature modules only, no logic.
- `src/modules/<feature>/` — one dir per feature (`user-auth`, `admin-auth`,
  `health`). Each holds its controller + service + guard. No cross-imports
  between feature dirs; shared code lives in `src/lib/utils/`.
- `src/lib/utils/` — global helpers only: `password.ts` (hash/verify with
  timing-equaliser dummy), `sanitize.ts` (`withoutPassword`), `validation.ts`
  (`getZodError`). Module-specific types (e.g. `PublicAppUser`) stay in the
  service file.
- `global.d.ts` — augments `Express.Request` with `appUser` / `adminUser`.

## Rules

- Controllers are thin: validate with Zod (`safeParseAsync`, 400 via
  `getZodError`), delegate to the service. Business logic lives in services.
- tsx does not emit decorator metadata, so constructor injection MUST use
  explicit `@Inject(ServiceClass)`.
- Guards throw `UnauthorizedException` (no session/row) or
  `ForbiddenException` (banned/disabled) — never return `false` (that yields
  a misleading 403 for unauthenticated callers).
- Guards re-read the DB row on every request (banned/disabled gate). Never
  trust session-embedded flags.
- Never return password hashes — always pass rows through `withoutPassword`.
- Login failure for unknown email and wrong password returns the same 401
  (anti-enumeration), using `verifyPassword` with per-scope dummy hash.
- `userId` for user-scoped actions comes from the session (`req.appUser`),
  never from the request body.

## Env

Loads `apps/api/.env`. Required: `PORT`, `DATABASE_URL`,
`BETTER_AUTH_SECRET_USER`, `BETTER_AUTH_SECRET_ADMIN` (32+ chars, different),
`BETTER_AUTH_URL`, `ADMIN_PORTAL_ORIGIN`.

## Verify

- `bunx tsc --noEmit -p tsconfig.json`
- Boot: `bun run dev`, then `GET /health/ready`, signup/login/me/logout flow.
