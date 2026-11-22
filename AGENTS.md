# AGENTS.md — Sadab Dhrubo Monorepo (root)

Project rules for every agent working in this repo. Per-app/package details
live next to the code — read that file before touching that area:

- `apps/api/AGENTS.md` — NestJS backend (auth only for now)
- `apps/admin/AGENTS.md` — Next.js admin panel
- `apps/mobile/AGENTS.md` — Expo app
- `packages/db/AGENTS.md` — Drizzle + Postgres
- `packages/auth/AGENTS.md` — dual Better Auth instances
- `packages/validation-schema/AGENTS.md` — Zod schemas
- `packages/ui/AGENTS.md`, `packages/utils/AGENTS.md` — scaffold stubs

## Language

- User writes Banglish (Roman letters). Respond in Banglish, Roman letters
  A-Z/a-z only. NEVER output Bengali script anywhere: chat, code, files,
  commits, terminal output.

## Monorepo map

- `apps/mobile` — Expo SDK 53, Expo Router (drawer + stack)
- `apps/api` — NestJS + Better Auth + Drizzle, port 4000
- `apps/admin` — Next.js App Router, port 3001
- `packages/db` (`@repo/db`), `packages/auth` (`@repo/auth`),
  `packages/validation-schema` (`@repo/validation-schema`),
  `packages/logger` (`@repo/logger`),
  `packages/ui` (`@repo/ui`), `packages/utils` (`@repo/utils`)
- Bun workspaces + Turborepo. Package manager is `bun`, lockfile `bun.lock`.

## Dependency versions (mandatory)

- Every version lives in root `package.json` `catalog`. Workspaces reference
  it with `"catalog:"`. Never pin a different version per package.
- To add/update a dep: edit root catalog, `bun install`, typecheck.
- Mobile pins are frozen (react 19.0.0, expo ~53, TS ~5.8.3) — do not bump
  them unless the user asks.

## Version bump policy (mobile APK only)

- The in-app updater only prompts when published `version.json` has a higher
  `versionCode` than installed. Same code = silent.
- Every change that alters APK output MUST bump `apps/mobile/app.json`:
  `expo.version` patch (minor for big features) + `expo.android.versionCode` +1.
- Applies to: screens, components, splash, icons, assets, app.json, config
  plugins, native deps, updater logic, metro config.
- Does NOT apply to: docs, backend/admin/packages changes, CI tweaks.
- Verify: `adb shell dumpsys package com.example.helowrldApp | grep versionCode`.
- CI generates `version.json` from app.json (rolling `latest` release).

## Auth architecture (current state)

- Two identities, separate tables, one Postgres DB:
  user (`app_user*`) for mobile, admin (`app_admin*`) for the panel.
- Backend validates passwords (bcrypt) then mints a Better Auth session via
  `internalAdapter`. Mobile uses `Authorization: Bearer`, panel uses cookies.
- No email/OTP verification flows. No FCM push yet.
- Scope discipline: implement only what the user asked. Extra features
  (change-password, invites, devices, schedules, 2FA) stay out until asked.

## Code conventions

- Lint/format: Biome (`bun run lint`, fix with `bun run format`).
  Pre-commit hook runs `typecheck + lint` and blocks on failure.
- After writing code, every file you touched must be lint- and
  format-error-free: run `bunx biome check <touched files>` and fix all
  findings before finishing. Do not leave known lint/format errors behind.
- Shared helpers go in the app's global utils dir; module-specific helpers
  stay inside the module. No duplicated logic across modules.
- Typecheck must pass: `bunx turbo run typecheck` (8 workspaces).

## Env & secrets

- `.env` files per app (`apps/api/.env`, `apps/admin/.env`,
  `packages/db/.env`). Real values never committed (gitignored);
  `.env.example` files stay tracked.
- Admin panel exposes only `NEXT_PUBLIC_` vars (see `apps/admin/lib/env.ts`).

## Forbidden without explicit user approval

- Commit, amend, push, PRs. Force-push ever.
- Version bumps outside the mobile policy. Mobile dep upgrades.
