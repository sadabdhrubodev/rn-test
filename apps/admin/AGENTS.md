# AGENTS.md — apps/admin (Next.js admin panel)

## Stack

Next.js 16 App Router, React 19, plain fetch + Zod env validation. Port 3001.

## Layout

- `app/layout.tsx` — root layout. `app/login/page.tsx` — login form (client).
  `app/page.tsx` — dashboard: checks `me()` on mount, redirects to `/login`
  on 401, shows admin info + sign out.
- `lib/env.ts` — validates `process.env` with Zod at import. Client-safe
  vars only, always `NEXT_PUBLIC_` prefixed. Throws a clear message when
  missing. Server secrets (DB URL, auth secrets) never belong here.
- `lib/api.ts` — typed fetchers against `apps/api` (`ENV.NEXT_PUBLIC_API_URL`
  from `lib/env.ts`, never raw `process.env`). Always `credentials: 'include'`
  (cookie session). Throws `Error(message)` on non-2xx.

## Rules

- Auth is cookie session (adminAuth). No tokens in localStorage, no Bearer.
- Every new page under `app/` must handle 401 by redirecting to `/login`.
- New API calls go in `lib/api.ts` as typed functions, not inline fetch.
- Styling is inline for now; do not add UI deps without asking.

## Env

`apps/admin/.env`: `NEXT_PUBLIC_API_URL` (see `.env.example`).

## Verify

- `bunx tsc --noEmit -p tsconfig.json`
- `bun run dev`, open `/login`, sign in with a seeded admin, dashboard loads.
