# AGENTS.md — packages/auth (dual Better Auth)

## Pattern

Two Better Auth instances, one Postgres DB, separate tables (hybrid pattern:
`emailAndPassword` disabled, app controllers validate passwords then mint
sessions via `internalAdapter.createSession`):

- `src/user/auth.ts` (`userAuth`) — mobile identity. Tables `app_user`,
  `app_user_session`, `app_user_account`. Cookie prefix `sd-user`, plus the
  `bearer()` plugin so Expo can use `Authorization: Bearer`.
- `src/admin/auth.ts` (`adminAuth`) — panel identity. Tables `app_admin`,
  `app_admin_session`, `app_admin_account`. Cookie prefix `sd-admin`, no
  bearer plugin.

## Rules

- `database` schema keys MUST be the `modelName` (`app_user`, not `user`),
  for user/session/account alike — mismatched keys break the adapter.
- `secondaryStorage` (`src/secondary-storage.ts`, in-memory, 1h TTL cap) is
  required: it makes Better Auth skip the verification table (no email/OTP
  flows in this app). Sessions still persist in Postgres via
  `session.storeSessionInDatabase: true`. Replace with Redis when going
  multi-instance.
- Session config: ~100y lifetime, `disableSessionRefresh: true`,
  `cookieCache` 5 min. Guards re-read the DB row every request anyway.
- `src/user/session.ts`, `src/admin/session.ts` — create/clear helpers sign
  the cookie value (HMAC) like the framework does; user helper also returns
  the raw token for SecureStore/Bearer use. Never delete sessions by userId
  through `deleteSessions` — it takes token arrays in this BA version.
- Cookie attributes: local `sameSite lax` + insecure; prod `sameSite none` +
  secure (see `isLocal()` in `src/env.ts`).

## Env

Reads `process.env` lazily (`src/env.ts` Proxy, throws on first use if
invalid): `BETTER_AUTH_SECRET_USER`, `BETTER_AUTH_SECRET_ADMIN` (32+ chars,
different), `BETTER_AUTH_URL`, `ADMIN_PORTAL_ORIGIN`. Set them in
`apps/api/.env` / `packages/db/.env` — never commit.

## Verify

- `bunx tsc --noEmit -p tsconfig.json`
