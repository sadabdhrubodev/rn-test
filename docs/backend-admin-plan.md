# Backend + Admin Plan — NestJS + Better Auth (dual table) + Next.js Admin

Status: planned, not implemented yet.
Ei doc `docs/auth-plan.md` ke supersede kore (okhane Better Auth bad bola chilo).
`docs/fcm-push-plan.md` er FCM part same thakbe, sudhu auth part ei doc diye replace hobe.
Implementation pattern source: `/Users/sadabdhrubo/Workspace/rm/rm-app` (hybrid Better Auth).

Agent/model diye execute korar jonno likha. Phase order mene chalo, ekta phase pass na hole porer ta shuru koro na.

---

## 0. Guardrails (age porho)

1. **Commit / push / PR korbe na**, user explicitly na bolle.
2. **Version bump:** sudhu APK output change korle `apps/mobile/app.json` e bump
   (`expo.version` patch/minor, `expo.android.versionCode` +1 only).
   Backend (`apps/api`) / admin (`apps/admin`) / `packages/*` change e APK bump lagbe na.
3. **Dependency version root `package.json` `catalog` e.** Workspace package e `"catalog:"` reference. Ek package er version alada kore bosabe na.
4. **Secret kokhono repo te commit korbe na:** `.env`, `*.pem`, service keys.
5. **Language:** code English, comment short English/Banglish ok. Doc Banglish (existing style).
6. **Verify commands** har phase e run korbe, output na dekhe "done" bolbe na.
7. Mobile test e **dev build / release APK** lagbe (Expo Go na) — auth step e `expo-secure-store` native.

---

## 1. Context (repo er current state)

| Ki              | Ekhon                                                  | Notes                                                |
| --------------- | ------------------------------------------------------ | ---------------------------------------------------- |
| App package     | `com.example.helowrldApp`                              | `apps/mobile/app.json`                               |
| App version     | `expo.version` `1.0.9`, `versionCode` `10`             | auth change (secure-store) asle bump lagbe           |
| Monorepo        | Bun workspaces + Turborepo, `apps/*` + `packages/*`    | `turbo run typecheck`                                |
| Backend         | **nai** (`apps/api` exist kore na)                     | ei plan e NestJS e create hobe                       |
| Admin web       | **nai** (`apps/admin` exist kore na)                   | ei plan e Next.js e create hobe                      |
| Shared packages | `packages/ui`, `packages/utils` scaffold only          | app import kore na, break korbe na                   |
| Auth docs       | `docs/auth-plan.md` (custom token, Better Auth bad)    | **superseded by this doc**                           |
| Push doc        | `docs/fcm-push-plan.md` (NestJS + custom ApiKey dhore) | auth part ei doc diye replace, FCM part same         |
| Reference impl  | `/Users/sadabdhrubo/Workspace/rm/rm-app`               | Express + dual BA hybrid, ekhane NestJS e adapt hobe |

---

## 2. Decisions (locked unless noted)

- Backend: `apps/api` monorepo te, **NestJS + platform-express + Drizzle ORM + PostgreSQL** (`postgres.js` driver na, `pg` + `drizzle-orm/node-postgres` — rm-app `packages/db/src/db.ts` follow).
- Auth lib: **Better Auth**, hand-rolled opaque token na.
- Dual identity, alada table (requirement):
  - `userAuth` -> mobile user -> `app_user`, `app_user_session`, `app_user_verification`
  - `adminAuth` -> Next.js admin -> `app_admin`, `app_admin_session`, `app_admin_verification`
  - Same Postgres DB, table name diye isolation. Alada DB/schema na.
- rm-app hybrid pattern follow:
  - `emailAndPassword: { enabled: false }` — BA public sign-in endpoint expose hobe na.
  - Existing custom controller password check korbe (bcryptjs), tarpor `createAppUserSession` / `createAppAdminSession` (`internalAdapter.createSession` + signed cookie) diye session banabe.
  - Middleware/guard prottek request e BA session + DB re-read korbe (status/verified gate), session-embedded flag trust korbe na.
- Mobile deviation (rm-app e mobile nai, tai notun):
  - Admin web cookie-only (rm-app same).
  - Mobile `expo-secure-store` + `Authorization: Bearer <token>` — tai `userAuth` instance e sudhu `bearer()` plugin on thakbe. `adminAuth` e bearer thakbe na.
- Session: lifetime (~100 year `expiresIn`, `disableSessionRefresh: true`), `cookieCache maxAge 5 min`, logout/revoke e invalid. Expiry/refresh logic nai.
- Validation: Zod DTO (`validation-schema` pattern), Nest guard + service. oRPC ekhon na.
- Shared code: `packages/db` (`@repo/db`), `packages/auth` (`@repo/auth`), `packages/validation-schema` (`@repo/validation-schema`) — rm-app er 3 package trim kore follow.
- Admin signup open na — invite-only (rm-app admin same). User self-signup open.
- Env parse: Zod `parseEnvOrThrow` pattern (rm-app `packages/validation-schema/src/env.schema.ts` + `packages/auth/src/env.ts` lazy Proxy).

### rm-app -> hello-world mapping

| rm-app                                                         | hello-world                                                | Notes                                                               |
| -------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------- |
| `packages/db/src/schema/partner-user/partner-user.schema.ts`   | `packages/db/src/schema/app-user.schema.ts` (`app_user`)   | partner/partnerId lagbe na, simple user                             |
| `packages/db/src/schema/admin-user.schema.ts`                  | `packages/db/src/schema/app-admin.schema.ts` (`app_admin`) | role simplify, `isSuperAdmin` rakho                                 |
| `packages/db/src/schema/auth/partner-session                   | verification.schema.ts`                                    | `app_user_session`, `app_user_verification`                         | Date-mode `timestamp(..., {withTimezone:true})` must (rm-app lesson) |
| `packages/db/src/schema/auth/admin-session                     | verification.schema.ts`                                    | `app_admin_session`, `app_admin_verification`                       | same                                                                 |
| `packages/db/src/db.ts` (pg Pool + UTC + timeout GUC)          | same file copy, DB name alada                              | `timezone=UTC`, pool max, timeouts                                  |
| `packages/auth/src/partner/auth.ts`                            | `packages/auth/src/user/auth.ts` (`userAuth`)              | `modelName: app_user`, `cookiePrefix: sd-user`, + `bearer()` plugin |
| `packages/auth/src/admin/auth.ts`                              | `packages/auth/src/admin/auth.ts` (`adminAuth`)            | `modelName: app_admin`, `cookiePrefix: sd-admin`, bearer nai        |
| `packages/auth/src/partner/session.ts`                         | `packages/auth/src/user/session.ts`                        | `SD_USER_SESSION_COOKIE`, same HMAC sign logic                      |
| `packages/auth/src/admin/session.ts`                           | `packages/auth/src/admin/session.ts`                       | `SD_ADMIN_SESSION_COOKIE`, same                                     |
| `packages/auth/src/secondary-storage.ts` (redis)               | **Phase 1 e bad** — direct DB                              | Redis pore lagle add, ekhon scope cut                               |
| `apps/api/.../partner-auth.controller/service/middleware`      | NestJS `UserAuthController/Service/Guard`                  | Express middleware -> Nest Guard + `req.appUser`                    |
| `apps/api/.../admin-auth.*`                                    | NestJS `AdminAuthController/Service/Guard`                 | same, + invite-only                                                 |
| `apps/admin-portal/src/api-endpoints/fetchers/auth.fetcher.ts` | `apps/admin/lib/api.ts` fetchers                           | axios -> fetch, endpoint prefix `/admin/auth/*` same shape          |

---

## 3. Architecture

```
apps/mobile (Expo SDK 53)
  expo-secure-store (Bearer token)
  -> POST /auth/signup|login {email,password} -> {user, token}
  -> GET /auth/me (Authorization: Bearer)
  -> POST /devices (Bearer, userAuth guard)

apps/api (NestJS :4000)
  UserAuthController  POST /auth/signup|login|logout, GET /auth/me
  AdminAuthController POST /admin/auth/login|logout|invite-accept, GET /admin/auth/me
  UserAuthGuard  -> userAuth.api.getSession(headers) + app_user DB re-read
  AdminAuthGuard -> adminAuth.api.getSession(headers) + app_admin DB re-read
  DevicesModule / PushModule / SchedulesModule (fcm-plan reuse, guard new)

apps/admin (Next.js :3001)
  cookie session (adminAuth), fetchers -> apps/api /admin/*
  pages: (auth)/login, (dashboard)/users, devices, schedules, notify

PostgreSQL (single DB sadab_dhrubo_dev)
  app_user* (3) + app_admin* (3) + devices + scheduled_notifications
```

Cookie names:

- User: `sd-user.session_token`, prefix `sd-user`
- Admin: `sd-admin.session_token`, prefix `sd-admin`

Local: `sameSite lax, secure false, domain undefined`. Prod: `sameSite none, secure true, domain env`.

---

## 4. Data model (Drizzle / Postgres)

```sql
-- app_user
id            text pk (cuid2)
name          text not null
email         text not null unique (lower idx, deletedAt null scope na — simple unique)
password      text                -- bcrypt hash, invite flow nai bole signup e set hoy
verified_at   timestamptz         -- Phase 1 e null allowed, gate optional (Q1)
is_banned     boolean default false
created_at / updated_at timestamptz default now()

-- app_user_session (BA, Date mode must)
id text pk, token text unique, user_id -> app_user.id cascade
expires_at timestamptz, ip_address, user_agent, created_at, updated_at

-- app_user_verification (invite/reset/otp future)
id text pk, identifier text, value text, expires_at timestamptz, created_at, updated_at

-- app_admin (same shape, role add)
id text pk, name, email unique, password (invite accept er por set),
is_super_admin boolean default false, status text default 'ENABLED',
verified_at timestamptz, created_at, updated_at

-- app_admin_session / app_admin_verification (same as user, app_admin FK)

-- devices (fcm-plan reuse, user_id -> app_user.id)
id uuid pk, user_id text not null, token text unique, platform default 'android', created_at

-- scheduled_notifications (fcm-plan reuse, unchanged)
```

Timestamp rule (rm-app lesson): session/verification `expiresAt/createdAt/updatedAt` Drizzle default Date mode + `withTimezone: true` use korbe. `mode: string` na — BA `session.expiresAt < new Date()` compare kore, string asle sob session expired dekhabe.

---

## 5. Monorepo layout (change summary)

```
packages/db/
  package.json (@repo/db, deps: drizzle-orm, pg)
  drizzle.config.ts (schema ./src/schema, out ./drizzle)
  src/db.ts (pool + drizzleDb, UTC GUC)
  src/schema/app-user.schema.ts
  src/schema/app-admin.schema.ts
  src/schema/auth/app-user-session.schema.ts
  src/schema/auth/app-user-verification.schema.ts
  src/schema/auth/app-admin-session.schema.ts
  src/schema/auth/app-admin-verification.schema.ts
  src/schema/app/devices.schema.ts
  src/schema/app/scheduled-notifications.schema.ts
  src/schema/index.ts (re-export)
  src/seeders/manage-super-admin.ts (first admin seed)

packages/validation-schema/
  src/env.schema.ts (databaseSchema, authSchema, portalOriginsSchema)
  src/auth.dto.ts (signup/login/invite zod)

packages/auth/
  src/user/auth.ts (userAuth + bearer plugin)
  src/user/session.ts (create/clear/revokeAll)
  src/admin/auth.ts (adminAuth)
  src/admin/session.ts
  src/admin/invitation.ts (token via internalAdapter verification)
  src/env.ts (lazy ENV proxy)

apps/api/ (NestJS)
  src/main.ts (cookie-parser, cors credentials, global prefix nai — route e full path)
  src/app.module.ts (DbModule + AuthModule + Devices + Push + Schedules + Health)
  src/db/db.module.ts (drizzleDb provider, pool close on shutdown)
  src/auth/user-auth.controller.ts + service + guard + dto
  src/auth/admin-auth.controller.ts + service + guard + dto
  src/devices/*, src/push/* (firebase-admin), src/schedules/*
  drizzle.config.ts -> packages/db point kore (single source)

apps/admin/ (Next.js App Router)
  app/(auth)/login/page.tsx
  app/(dashboard)/users|devices|schedules|notify/page.tsx
  lib/api.ts (cookie forward fetch, baseURL env)
  lib/auth.ts (me check, login/logout hooks)

apps/mobile/
  lib/auth.ts (SecureStore + signup/login/me/logout, Bearer attach)
  lib/api.ts (authedFetch wrapper, 401 -> token clear + /login)
  app/(drawer)/login.tsx, signup.tsx (hidden routes)
```

`turbo.json`: `api#start`, `admin#dev` persistent no-cache; `typecheck`, `build`, `db:*` tasks add.
Root scripts: `dev:api`, `dev:admin`, `db:push`, `db:generate`, `db:seed:admin`.

---

## 6. Phases

### Phase 0 — Workspace setup

**Steps**

1. Root `package.json` `catalog` e add: `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `reflect-metadata`, `rxjs`, `better-auth`, `drizzle-orm`, `drizzle-kit`, `pg`, `@types/pg`, `bcryptjs`, `cookie-parser`, `@types/cookie-parser`, `zod`, `tsx`. Then `bun install`.
2. `packages/db`, `packages/validation-schema`, `packages/auth` scaffold (`@repo/*`, `tsconfig` strict).
3. `apps/api` scaffold NestJS (express adapter), port `4000`, `cookie-parser` + CORS `credentials: true`, `origin: [ADMIN_URL, ...]`.
4. `apps/admin` scaffold Next.js App Router, port `3001`, Tailwind existing style e.
5. `turbo.json` + root scripts update.
6. Local PG DB `sadab_dhrubo_dev` create, `DATABASE_URL` `.env` e.

**Acceptance**

- `bun install --frozen-lockfile` pass.
- `turbo run typecheck` pass (empty scaffold).

**Verify**

```bash
bun install
turbo run typecheck
psql "$DATABASE_URL" -c "select 1"
```

---

### Phase 1 — DB + dual Better Auth instances

**Files**

- `packages/db/src/schema/*` (section 5 list), `packages/db/src/db.ts`, `drizzle.config.ts`
- `packages/auth/src/user/auth.ts`, `packages/auth/src/admin/auth.ts`
- `packages/auth/src/user/session.ts`, `packages/auth/src/admin/session.ts`, `packages/auth/src/env.ts`

**Code skeleton (rm-app copy, rename only)**

`packages/auth/src/user/auth.ts`

```ts
import { drizzleDb, appUser, appUserSession, appUserVerification } from '@repo/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer } from 'better-auth/plugins';
import { getAuthEnv, isLocal } from '../env';

const env = getAuthEnv();

export const userAuth = betterAuth({
  secret: env.BETTER_AUTH_SECRET_USER,
  database: drizzleAdapter(drizzleDb, {
    provider: 'pg',
    schema: {
      // keys MUST be modelName, not BA logical name (rm-app lesson)
      app_user: appUser,
      app_user_session: appUserSession,
      app_user_verification: appUserVerification,
    },
  }),
  emailAndPassword: { enabled: false },
  user: { modelName: 'app_user', fields: { name: 'name' } },
  session: {
    modelName: 'app_user_session',
    expiresIn: 60 * 60 * 24 * 365 * 100,
    disableSessionRefresh: true,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  verification: { modelName: 'app_user_verification' },
  plugins: [bearer()],
  trustedOrigins: env.USER_APP_ORIGIN ? [env.USER_APP_ORIGIN] : [],
  advanced: {
    cookiePrefix: 'sd-user',
    useSecureCookies: false,
    defaultCookieAttributes: {
      sameSite: isLocal() ? 'lax' : 'none',
      secure: !isLocal(),
      path: '/',
    },
  },
});
```

`adminAuth` same, `modelName: app_admin*`, `cookiePrefix: sd-admin`, `plugins: []` (bearer nai), `trustedOrigins: [ADMIN_PORTAL_ORIGIN]`.

Session helper (`packages/auth/src/user/session.ts`) — rm-app `partner/session.ts` same logic, name change:

```ts
// login success er por call: internalAdapter.createSession + signed cookie + token return
// mobile Bearer er jonno raw token JSON e return korbe, cookie o set korbe (web debug easy)
```

**Steps**

1. Schema likho, `drizzle-kit generate` -> SQL review (8 auth table + app tables).
2. `drizzle-kit migrate` local e.
3. `userAuth.$context` / `adminAuth.$context` boot smoke (token sign test).

**Acceptance**

- 8 table migrate hoy, `drizzle-kit check` pass.
- Session timestamp column type `timestamptz`, app code e Date object ase (string na).

**Verify**

```bash
bun run db:generate && bun run db:migrate
psql "$DATABASE_URL" -c "\dt app_*"
bunx tsc --noEmit -p packages/auth/tsconfig.json
```

---

### Phase 2 — Backend NestJS wiring (custom controller + guard)

rm-app Express route/middleware -> Nest controller/guard e map hobe. BA HTTP handler expose korbe na.

**Files**

- `apps/api/src/auth/user-auth.controller.ts`, `user-auth.service.ts`, `user-auth.guard.ts`, `dto.ts`
- `apps/api/src/auth/admin-auth.controller.ts`, `admin-auth.service.ts`, `admin-auth.guard.ts`, `dto.ts`
- `apps/api/src/db/db.module.ts`, `src/health.controller.ts`

Routes:

| Method | Path                            | Guard                                        | Body                                            | Response                      |
| ------ | ------------------------------- | -------------------------------------------- | ----------------------------------------------- | ----------------------------- |
| POST   | `/auth/signup`                  | none (rate-limit)                            | `{name, email, password}`                       | `{user, token}` + cookie      |
| POST   | `/auth/login`                   | none (rate-limit)                            | `{email, password}`                             | `{user, token}` + cookie      |
| GET    | `/auth/me`                      | UserAuthGuard                                | —                                               | `{user}` (password/otp strip) |
| POST   | `/auth/logout`                  | UserAuthGuard                                | —                                               | `{ok:true}`                   |
| POST   | `/auth/change-password`         | UserAuthGuard                                | `{currentPassword, newPassword}` + revokeOthers | `{ok:true}`                   |
| POST   | `/admin/auth/login`             | none (rate-limit, unknown email -> same 401) | `{email, password}`                             | `{user}` + cookie             |
| GET    | `/admin/auth/me`                | AdminAuthGuard                               | —                                               | `{user}`                      |
| POST   | `/admin/auth/logout`            | AdminAuthGuard                               | —                                               | `{ok:true}`                   |
| GET    | `/admin/auth/invitation?token=` | none                                         | —                                               | `{email, name}`               |
| POST   | `/admin/auth/accept-invitation` | none                                         | `{token, password}`                             | `{ok:true}`                   |

**Important rules (rm-app theke)**

- Login e unknown email vs wrong password same `401 Invalid credentials` (admin enumeration block). Dummy bcrypt compare use koro.
- `verifiedAt` null hole `403 NOT_VERIFIED`, `status DISABLED` / `is_banned` hole `403`. Check order: password age, tarpor status.
- Guard e BA `getSession({headers})` + DB re-read prottek request e (cookieCache 5 min trust korbe na).
- `req.appUser` / `req.adminUser` shape: `{id, email, ...}` + permission pore.
- Password response e kokhono pathabe na (`toPublic` omit list).
- Rate-limit login/signup/otp (express-rate-limit, per-process note soho).

**Acceptance**

- curl signup -> login -> me 200 -> logout -> me 401 (user + admin dui side).
- Wrong password / unknown email dui-tai 401 same message.
- User cookie diye `/admin/auth/me` -> 401 (cross-instance leak nai).

**Verify**

```bash
curl -c jar -X POST localhost:4000/auth/signup -H 'content-type: application/json' -d '{"name":"T1","email":"t1@x.com","password":"secret123"}'
curl -b jar localhost:4000/auth/me
curl -X POST localhost:4000/admin/auth/login -H 'content-type: application/json' -d '{"email":"no@x.com","password":"x"}' -w "%{http_code}\n"
```

---

### Phase 3 — Mobile user-auth (`apps/mobile`)

**Files**

- `lib/auth.ts` (SecureStore token get/set/delete + signup/login/me/logout + `AuthContext`)
- `lib/api.ts` (`API_BASE_URL` + `authedFetch`: SecureStore token -> `Authorization: Bearer`, 401 -> clear + caller ke janay)
- `app/(drawer)/login.tsx`, `signup.tsx` (hidden drawer routes)
- `app/_layout.tsx` guard (splash -> token + me background e, `splashDone` er por redirect)
- Profile screen: email + Logout

**Steps**

1. `expo-secure-store` add (catalog + `bunx expo install` compat). Eta native — APK bump lagbe (Phase 6 e).
2. Auth flow `docs/auth-plan.md` Phase 2 same, sudhu transport: custom REST `/auth/*` + Bearer (oRPC na).
3. `POST /devices` ekhon Bearer guard diye, body theke `userId` na — server session theke `user.id` nebe (spoof block, fcm-plan theke change).
4. Logout: server session delete + phone token delete + `DELETE /devices/:token` (best-effort).

**Acceptance**

- Dev build e signup/login/logout/restart persist.
- Backend session delete -> app 401 -> login screen.
- `devices` row te `user_id` session user er sathe mile.

---

### Phase 4 — Next.js admin (`apps/admin`)

**Files**

- `lib/api.ts` (server fetch, cookie forward, `ADMIN_API_URL` env)
- `app/(auth)/login/page.tsx`, `app/(dashboard)/users|devices|schedules|notify/page.tsx`
- `api-endpoints/fetchers/auth.fetcher.ts` (rm-app shape copy, endpoint `/admin/auth/*`)

**Steps**

1. Login/logout/me cookie flow (axios na, `fetch` + `credentials: include`).
2. Users list (admin guard + pagination), devices by user, schedules CRUD, notify form.
3. Admin invite create (superadmin only) + accept page.
4. CORS + `trustedOrigins` + cookie domain env set.

**Acceptance**

- Browser login -> dashboard list -> notify test -> mobile e push ase.
- Non-superadmin invite create -> 403.

---

### Phase 5 — FCM tie-in (fcm-plan reuse, auth replace)

- `POST /devices`, `DELETE /devices/:token`: `UserAuthGuard`.
- `POST /notify`, `POST /schedules`, `GET /schedules`: `AdminAuthGuard` (fcm-plan er `x-admin-key` bad).
- Worker same (`FOR UPDATE SKIP LOCKED`, `WORKER_ENABLED` flag, retry `attempts*5min` max 3).
- `devices.user_id -> app_user.id` FK.

---

### Phase 6 — Testing (order)

1. Unit: auth service (dummy hash timing, toPublic strip), push dead-token cleanup.
2. E2E API (test DB): user signup->me->logout, admin invite->accept->login, devices, notify 401/403 matrix, schedules tick.
3. Manual: real device token -> notify -> schedule; fg/bg/killed matrix; MIUI notes.
4. Session revoke matrix: logout single, revokeOthers, revokeAll, password change.

### Phase 7 — Release

1. Mobile: `expo-secure-store` native bole `expo.version` + `versionCode` +1 (CLAUDE.md policy).
2. `bun run build:apk:release` + `adb install -r` + logcat + dumpsys check.
3. Backend deploy env: `DATABASE_URL`, `BETTER_AUTH_SECRET_USER`, `BETTER_AUTH_SECRET_ADMIN`, `ADMIN_PORTAL_ORIGIN`, `USER_APP_ORIGIN`, `WORKER_ENABLED`. Migration run. HTTPS.
4. Seed: `db:manage:super-admin` diye first admin.
5. Docs: ei file status `implemented`, `auth-plan.md` -> `superseded`, `fcm-push-plan.md` auth note update (user approval niye).

---

## 7. Env list

```
DATABASE_URL=
BETTER_AUTH_SECRET_USER= (min 32)
BETTER_AUTH_SECRET_ADMIN= (min 32, alada value)
BETTER_AUTH_URL=http://localhost:4000
ADMIN_PORTAL_ORIGIN=http://localhost:3001
USER_APP_ORIGIN= (mobile deep-link/domain, thakle)
ADMIN_COOKIE_DOMAIN= / PARTNER er moto pore (prod)
PORT=4000
WORKER_ENABLED=true
FIREBASE_SERVICE_ACCOUNT= (fcm Phase 6 e)
```

`.env.example` e key name sudhu, value na.

---

## 8. Risks

| Risk                             | Mitigation                                                   |
| -------------------------------- | ------------------------------------------------------------ |
| Cookie prefix clash (2 instance) | `sd-user` vs `sd-admin` must, test cross-me 401              |
| Session timestamp string mode    | Date mode + withTimezone, rm-app bug note follow             |
| BA ESM vs Nest CJS               | Better Auth stable v1 e thako, beta na                       |
| Mobile cookie persist na         | Bearer plugin sudhu user instance e, SecureStore e raw token |
| Admin enumeration                | Dummy hash + same 401                                        |
| Cookie cache 5 min stale role    | Guard e DB re-read prottek request                           |
| Rate-limit per-process N x       | OTP/attempt column authoritative lockout (rm-app same)       |
| Secret leak                      | Env only, repo te na                                         |

---

## 9. Open questions

1. Q1 — User email verification mandatory hobe, naki Phase 1 e optional (`verifiedAt` gate off)?
2. Q2 — Admin role granularity (`superadmin/support/viewer`) ekhon lagbe, naki single admin + `isSuperAdmin` enough?
3. Q3 — User password reset OTP email diye (Brevo/Resend) ekhon scope e, naki pore?
4. Q4 — 2FA (email OTP) ekhon lagbe (rm-app e ache) na cut?
5. Q5 — Hosting: API + Admin ek VPS e na alada, DB managed (Neon/Supabase) na self-host?
6. Q6 — Timezone/schedule `Asia/Dhaka` display (fcm-plan Q5 same)?

---

## 10. Handoff prompt (copy-paste)

> Read `docs/backend-admin-plan.md`. Follow CLAUDE.md. Start Phase 0, then order. Commit korbe na. Har phase er verify command run kore actual output report koro. Q1–Q6 answer na thakle age ask koro. rm-app reference path use koro, blind copy na — rename + NestJS adapt.
