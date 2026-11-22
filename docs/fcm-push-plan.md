# Firebase (FCM) Push + Scheduled Notification — End-to-End Plan

Status: planned, not implemented yet.
Ei doc agent/model diye execute korar jonno likha. Prottek phase e
**files, steps, acceptance check, verify command** ache. Phase er order
mene chalo; ekta phase pass na hole porer ta shuru koro na.

Ager doc `express-push-plan.md` ar `mobile-push-setup-plan.md` Expo Push
Service based — ekhon vul. Ei doc ei duitar jaygay.

---

## 0. Agent er jonno guardrails (ekhon porho)

Ei rules gulo CLAUDE.md theke + ei project er context:

1. **Commit / push / PR korbe na**, user explicitly na bolle.
2. **Version bump:** jei change APK output e prabhab fele
   (`apps/mobile/**`, `app.json`, config plugin, native dep, CI jeta APK
   change kore), `apps/mobile/app.json` e:
   - `expo.version` patch/minor bump (ekhon `1.0.9`; Phase 1 e minor → `1.1.0`).
   - `expo.android.versionCode` **+1 only** (ekhon `10` → Phase 1 e `11`).
   - Kokhono kom ba same na.
3. **Dependency version root `package.json` `catalog` e.** Workspace
   package e `"catalog:"` reference. Ekta package er version alada
   kore bosabe na.
4. **Backend (`apps/api`) er dependency o catalog e** (root catalog).
5. **Secret kokhono repo te commit korbe na:**
   `google-services.json`, Firebase service account JSON, `.env`.
6. **Language:** code English, comment shorter English/Banglish ok.
   Doc Banglish (existing style).
7. **Verify commands** har phase e run korbe; output na dekhe "done"
   bolbe na. Fail hole report korbe, skip korbe na.
8. Expo Go te test hobe na — Firebase native module er jonno **dev build /
   release APK** lagbe.

---

## 1. Context (repo er current state)

| Ki              | Ekhon                                                               | Notes                                    |
| --------------- | ------------------------------------------------------------------- | ---------------------------------------- |
| App package     | `com.example.helowrldApp`                                           | `apps/mobile/app.json`                   |
| App version     | `expo.version` `1.0.9`, `versionCode` `10`                          | bump follow korte hobe                   |
| App entry       | `package.json` `"main": "expo-router/entry"`                        | Phase 1 e change hobe                    |
| Expo SDK        | `~53.0.0`, RN `0.79.6`, New Arch on                                 | Firebase version compat check korte hobe |
| Notification    | `expo-notifications ~0.31.5` (catalog)                              | local notification ache                  |
| Android channel | `sadab-dhrubo-default` (`app/(drawer)/notifications.tsx`)           | FCM payload e ei channelId               |
| Permission      | `POST_NOTIFICATIONS` `app.json` e ache                              |                                          |
| Plugins         | `expo-router`, `expo-notifications`, `./plugins/withArm64Only`, ... |                                          |
| CI              | `.github/workflows/build-apk.yml`                                   | Google secret step ekhono nei            |
| Backend         | **nai** (`apps/api` exist kore na)                                  | Phase 2 e create                         |
| Auth            | **nai** (`docs/auth-plan.md` ache, implement hoy nai)               | userId source — Open question Q1         |
| Monorepo        | Bun workspaces + Turborepo                                          | `turbo run typecheck`                    |

---

## 2. Decisions (locked unless noted)

- Push: **FCM only**. Expo Push Service, expo.dev projectId, `expo-server-sdk` — **kichu lagbe na.**
- Mobile SDK: `@react-native-firebase/app` + `@react-native-firebase/messaging`.
- Local notification: `expo-notifications` (existing).
- Backend: **NestJS + Drizzle + PostgreSQL** in `apps/api` (monorepo). Default assumption; user ekhono confirm kore nai (Q2).
- Schedule: backend nijei cron + DB table (Firebase schedule kore na).
- Scale ekhon: ~2,000 msg/din. Single instance. Multi-instance safe claim ache (future-proof).
- Secrets: `google-services.json` → GitHub secret `GOOGLE_SERVICES_JSON` (base64). Service account JSON → backend env `FIREBASE_SERVICE_ACCOUNT` (JSON string).

---

## 3. Architecture

```
┌──────────── Mobile (Android dev/release build) ───────────────┐
│ index.js                                                       │
│   setBackgroundMessageHandler  (app killed/background)         │
│   import 'expo-router/entry'                                   │
│                                                                │
│ lib/push.ts                                                    │
│   requestPermission → getToken() → POST /devices               │
│   onTokenRefresh → POST /devices                               │
│   logout → DELETE /devices/:token                              │
│   onMessage (foreground) → expo-notifications local show       │
└───────────────────────────┬────────────────────────────────────┘
                            │ HTTPS (user auth — Q1)
┌───────────────────────────▼────────────────────────────────────┐
│ Backend apps/api (NestJS)                                       │
│                                                                 │
│  Devices        POST /devices, DELETE /devices/:token           │
│  Admin (ApiKey) POST /notify  (instant)                         │
│                 POST /schedules  (bulk create)                  │
│                 GET  /schedules  (monitor)                      │
│                                                                 │
│  PushService.sendToUser / sendToTopic                           │
│    → firebase-admin → FCM HTTP v1                               │
│                                                                 │
│  ScheduleWorker (cron EVERY_MINUTE)                             │
│    claim due rows (FOR UPDATE SKIP LOCKED)                      │
│    → PushService → status sent/failed/retry                     │
└───────────────────────────┬────────────────────────────────────┘
                            ▼
                    FCM (Google) → Android device
```

---

## 4. Data model (Drizzle / Postgres)

```sql
-- devices
id            uuid pk default gen_random_uuid()
user_id       text not null
token         text not null unique
platform      text not null default 'android'
created_at    timestamptz not null default now()
updated_at    timestamptz not null default now()
index: devices(user_id)

-- scheduled_notifications
id            uuid pk default gen_random_uuid()
user_id       text not null          -- or topic (nullable) — Q3
title         text not null
body          text not null
data          jsonb                  -- nullable, string values only
send_at       timestamptz not null   -- UTC store
status        text not null default 'pending'
              -- 'pending' | 'sending' | 'sent' | 'failed'
attempts      int not null default 0
locked_at     timestamptz
last_error    text
sent_at       timestamptz
created_at    timestamptz not null default now()
index: scheduled_notifications(status, send_at)
```

---

## 5. Phases

### Phase 0 — Firebase + secrets (manual, user kore)

**Steps**

1. Firebase console → notun project (`sadab-dhrubo` ba similar).
2. Android app add: package `com.example.helowrldApp`, nickname optional.
3. `google-services.json` download.
4. Project settings → Service accounts → "Generate new private key" → JSON download.
5. GitHub repo → Settings → Secrets:
   - `GOOGLE_SERVICES_JSON` = `base64 -i google-services.json` output.
6. Local e: `apps/mobile/google-services.json` rakho (gitignore e thakbe).
7. Backend env er jonno service account JSON (`FIREBASE_SERVICE_ACCOUNT`) local `.env` e.

**Acceptance**

- `apps/mobile/google-services.json` ache, `git status` e dekhay na (ignored).
- Service account JSON `.env` e, commit hoy na.

**Verify**

```bash
cd apps/mobile && node -e "const j=require('./google-services.json'); console.log(j.project_info.project_id)"
git check-ignore -v apps/mobile/google-services.json
```

---

### Phase 1 — Mobile FCM token + receive

**Files**

| Path                              | Change                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `package.json` (root)             | `catalog` e `@react-native-firebase/app`, `@react-native-firebase/messaging` add (version: RN 0.79 compatible; `bunx expo install` ba RNFB compat table diye pick) |
| `apps/mobile/package.json`        | dependencies e `"catalog:"` ; `"main": "index.js"`                                                                                                                 |
| `apps/mobile/index.js`            | **notun** — background handler + expo-router entry                                                                                                                 |
| `apps/mobile/app.json`            | `plugins` e `"@react-native-firebase/app"`; `expo.version` `1.1.0`; `versionCode` `11`                                                                             |
| `apps/mobile/lib/push.ts`         | **notun** — token, register, refresh, foreground                                                                                                                   |
| `apps/mobile/lib/session.ts`      | **notun** — `getUserId()` (Q1 er uttor ashle auth theke; ekhon anonymous UUID fallback)                                                                            |
| `apps/mobile/app/_layout.tsx`     | login/app start e `registerPush()` call; `splashDone` er pore (update prompt er moto)                                                                              |
| `.github/workflows/build-apk.yml` | prebuild er age `google-services.json` write step (below)                                                                                                          |
| `apps/mobile/.gitignore`          | `google-services.json` add                                                                                                                                         |

**Code skeletons**

`apps/mobile/index.js`

```js
import messaging from '@react-native-firebase/messaging';

// App killed/background e data/notification message ashle ekhane call hobe.
// notification payload hole Android nijei tray e dekhay; ekhane shudhu log/analytics.
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  console.log('[fcm][bg]', remoteMessage.messageId);
});

import 'expo-router/entry';
```

`apps/mobile/lib/push.ts`

```ts
import messaging from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { API_URL } from './config';

const CHANNEL = 'sadab-dhrubo-default';

export async function registerPush(userId: string): Promise<string | null> {
  if (Platform.OS !== 'android') return null;
  // POST_NOTIFICATIONS ekhane expo-notifications diye already ask hoy (Android 13+)
  const status = await messaging().hasPermission();
  if (status === messaging.AuthorizationStatus.NOT_DETERMINED) {
    await messaging().requestPermission();
  }
  const token = await messaging().getToken();
  await postDevice(userId, token);
  return token;
}

export function listenPushLifecycle(userId: string) {
  const unsubRefresh = messaging().onTokenRefresh((t) => postDevice(userId, t));
  const unsubFg = messaging().onMessage(async (msg) => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: msg.notification?.title ?? 'Notification',
        body: msg.notification?.body ?? '',
        data: msg.data ?? {},
      },
      trigger: null,
    });
  });
  return () => {
    unsubRefresh();
    unsubFg();
  };
}

async function postDevice(userId: string, token: string) {
  const res = await fetch(`${API_URL}/devices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' /* + Authorization (Q1) */ },
    body: JSON.stringify({ userId, token, platform: 'android' }),
  });
  if (!res.ok) throw new Error(`register device failed: ${res.status}`);
}
```
`CHANNEL` upore define kora ache — notification channel `notifications.tsx` e
already create hoy; ei constant ta FCM payload e backend theke use hobe.

`apps/mobile/app.json` (relevant part)

```json
"version": "1.1.0",
"android": { "versionCode": 11, "googleServicesFile": "./google-services.json", ... },
"plugins": [ ..., "@react-native-firebase/app", ... ]
```

CI step (`build-apk.yml`, prebuild er age):

```yaml
- name: Write google-services.json
  env:
    GOOGLE_SERVICES_JSON: ${{ secrets.GOOGLE_SERVICES_JSON }}
  run: echo "$GOOGLE_SERVICES_JSON" | base64 -d > apps/mobile/google-services.json
```

**Native risk check (must do)**
`expo-notifications` ar `@react-native-firebase/messaging` dui-tai FCM service declare korte pare. Prebuild er por check:

```bash
cd apps/mobile && bun run prebuild:android
grep -rn "FirebaseMessagingService" android/app/src/main/AndroidManifest.xml
# merged manifest (after assembleRelease):
grep -rn "FirebaseMessagingService" android/app/build/intermediates/merged_manifests/ 2>/dev/null
```
Duplicate `onMessage` (ek push double notification) hole: `expo-notifications` plugin remove kore dekho, ba local notification code ke foreground-only rakho.

**Acceptance**

- `bun install --frozen-lockfile` pass (lockfile update kore commit korbo na — user bolbe).
- `turbo run typecheck` pass.
- Release APK build pass (`bun run build:apk:release` in `apps/mobile`).
- Device e app open → log e FCM token print hoy.
- Firebase console → Cloud Messaging → "Send test message" token diye → notification ase (app killed/bg/fg).
- `versionCode` verify:
  `adb -s emulator-5554 shell dumpsys package com.example.helowrldApp | grep versionCode` → `11`.

**Note:** FCM token emulator e kaj korte pare (Google Play image), kintu real device e test nirapod. Real device recommended.

---

### Phase 2 — Backend `apps/api` (NestJS)

**Create**

```
apps/api/
  package.json           name "api", deps "catalog:"
  nest-cli.json
  tsconfig.json
  drizzle.config.ts
  .env.example          (no real secret)
  src/
    main.ts
    app.module.ts
    config/env.ts         zod/class-validator: DATABASE_URL, FIREBASE_SERVICE_ACCOUNT, ADMIN_API_KEY, PORT
    db/
      schema.ts           devices, scheduled_notifications (section 4)
      index.ts            drizzle client
    firebase/
      firebase.module.ts  admin.initializeApp ekbar, provider 'FIREBASE_ADMIN'
    common/
      api-key.guard.ts    header x-admin-key === ADMIN_API_KEY (timing-safe compare)
    devices/
      devices.module.ts
      devices.controller.ts   POST /devices, DELETE /devices/:token
      devices.service.ts      upsert, delete, tokensByUser, deleteTokens
      dto/register-device.dto.ts
    push/
      push.module.ts
      push.service.ts     sendToUser, sendToTopic, dead-token cleanup
      push.controller.ts  POST /notify (ApiKeyGuard)
    schedules/
      schedules.module.ts
      schedules.controller.ts  POST /schedules (bulk), GET /schedules (ApiKeyGuard)
      schedules.service.ts
      schedule.worker.ts  @Cron(EVERY_MINUTE)
  test/
    push.service.spec.ts
    devices.e2e-spec.ts
```

**Root changes**

- Root `package.json` `catalog`: `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/schedule`, `firebase-admin`, `drizzle-orm`, `drizzle-kit`, `pg`, `class-validator`, `class-transformer`, `reflect-metadata`, `rxjs`, `@nestjs/cli`, `@nestjs/testing`, `typescript` (existing). Versions: install time e current stable pick, catalog e pin.
- `turbo.json`: `api#start` persistent no-cache, `api#typecheck`.
- Root `package.json` scripts: optional `"api": "turbo run start --filter=api"`.

**Endpoints**

| Method | Path                                | Auth                                       | Body                                                | Response             |
| ------ | ----------------------------------- | ------------------------------------------ | --------------------------------------------------- | -------------------- |
| POST   | `/devices`                          | user auth (Q1); ekhon anonymous+rate limit | `{userId, token, platform}`                         | 201 `{id}`           |
| DELETE | `/devices/:token`                   | user auth                                  | —                                                   | 204                  |
| POST   | `/notify`                           | ApiKeyGuard                                | `{userId?, topic?, title, body, data?}`             | 200 `{sent, failed}` |
| POST   | `/schedules`                        | ApiKeyGuard                                | `[{userId, title, body, data?, sendAt}]` (max 1000) | 201 `{inserted}`     |
| GET    | `/schedules?status=&userId=&limit=` | ApiKeyGuard                                | —                                                   | 200 list             |

**Important rules**

- Mobile app e API key rakhbe na (APK decompile hoy). Admin endpoint sudhu server-to-server.
- `sendAt` validation: must be ISO with timezone; future or within 5 min past.
- `data` values string only (FCM requirement) — validator e check.

**PushService (core)**

```ts
// apps/api/src/push/push.service.ts (outline)
const DEAD = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

async sendToUser(userId, p) {
  const tokens = await this.devices.tokensByUser(userId);
  if (!tokens.length) return { sent: 0, failed: 0, skipped: 'no-devices' };
  const res = await this.fb.messaging().sendEachForMulticast({
    tokens,                                  // chunk 500
    notification: { title: p.title, body: p.body },
    data: p.data ?? {},
    android: { priority: 'high', notification: { channelId: 'sadab-dhrubo-default' } },
  });
  const dead = tokens.filter((_, i) => DEAD.has(res.responses[i].error?.code ?? ''));
  if (dead.length) await this.devices.deleteTokens(dead);
  return { sent: res.successCount, failed: res.failureCount };
}
```
Chunk: 500 er beshi user device hole loop kore chunk.

**ScheduleWorker (core)**

```ts
@Cron(CronExpression.EVERY_MINUTE)
async tick() {
  // 1. stale 'sending' (locked > 10 min) → 'pending', attempts++
  // 2. claim:
  //   UPDATE scheduled_notifications SET status='sending', locked_at=now()
  //   WHERE id IN (SELECT id FROM scheduled_notifications
  //                WHERE status='pending' AND send_at <= now()
  //                ORDER BY send_at LIMIT 50 FOR UPDATE SKIP LOCKED)
  //   RETURNING *
  // 3. each row: push.sendToUser → status 'sent' (sent_at)
  //    error: attempts+1; attempts<3 → 'pending' with send_at = now()+ attempts*5min; else 'failed'
}
```
Worker er guard: `process.env.WORKER_ENABLED !== 'false'` — multi-instance e ekta instance e off rakha jabe.

**Migration**

```bash
cd apps/api && bunx drizzle-kit generate && bunx drizzle-kit migrate
```

**Acceptance**

- `turbo run typecheck` (api included) pass.
- `bun run --filter api start` → `GET /health` ba log "Nest application successfully started".
- `curl -X POST localhost:PORT/devices -H 'content-type: application/json' -d '{"userId":"u1","token":"fake","platform":"android"}'` → 201.
- Unit: PushService dead-token cleanup (mock firebase).
- E2E: `/schedules` bulk insert → worker tick (test e fake clock ba short send_at) → status change.
- Auth: `POST /notify` without `x-admin-key` → 401.

---

### Phase 3 — Integration (app ↔ backend)

**Steps**

1. `apps/mobile/lib/config.ts`: `API_URL` (dev: `http://<LAN_IP>:PORT`, prod: deployed URL). Env based.
2. Android emulator: `10.0.2.2` = host machine. Real device: same Wi-Fi LAN IP. Cleartext HTTP dev only — release e HTTPS.
3. App start → `registerPush(userId)` → backend e device row insert.
4. Logout → `DELETE /devices/:token`.
5. Token refresh → `onTokenRefresh` → POST.

**Acceptance**

- DB te `devices` row ase, token match.
- `POST /notify {userId}` → real phone e notification (killed, background, foreground — foreground e local banner).
- Dead token (app uninstall korar por) → `POST /notify` → `devices` theke row delete.

**Verify**

```bash
curl -X POST $API/notify -H "x-admin-key: $ADMIN_API_KEY" -H 'content-type: application/json' \
  -d '{"userId":"<id>","title":"Test","body":"Hello"}'
adb -s emulator-5554 logcat | grep -i "FATAL EXCEPTION\|fcm"
```

---

### Phase 4 — Scheduling

**Steps**

1. `POST /schedules` bulk insert (admin). Generator script optional: `apps/api/scripts/generate-daily.ts` — 20 user × 100 slot, random spread (5–15 min gap), `sendAt` UTC.
2. Worker enable, `WORKER_ENABLED=true`.
3. Timezone: user-facing time `Asia/Dhaka` (+06:00). DB te UTC.

**Acceptance**

- Test row (`sendAt = now + 2 min`) → 2–3 min e status `sent`, `sent_at` set.
- Duplicate worker (2 process) simulate → same row ek bar e send hoy (SKIP LOCKED check).
- Failed row → attempts increase, 3 bar por `failed`.
- Stale `sending` (kill process mid-tick) → next tick e `pending` e fire.

**Verify**

```sql
SELECT status, count(*) FROM scheduled_notifications GROUP BY status;
SELECT id, status, attempts, last_error FROM scheduled_notifications WHERE status='failed';
```

---

### Phase 5 — Testing (order)

1. Unit: `push.service.spec.ts`, `schedules.service.spec.ts`.
2. E2E API: devices, notify, schedules (test DB).
3. Manual real device: token → device row → notify → schedule.
4. Foreground / background / killed matrix (3 x check).
5. MIUI/Xiaomi: Settings > Apps > Sadab Dhrubo > Battery saver "No restrictions" + Autostart on.
6. Opt-out flow test (Q4 yes hole).

---

### Phase 6 — Release

1. Version: Phase 1 e `1.1.0`/`11`. Backend-only change hole APK bump lagbe na (CLAUDE.md), tobe app e push feature → bump already.
2. `cd apps/mobile && bun run build:apk:release`.
3. Install: `adb -s emulator-5554 install -r apps/mobile/android/app/build/outputs/apk/release/app-release.apk`.
4. Launch → logcat `FATAL EXCEPTION` check.
5. `adb shell dumpsys package com.example.helowrldApp | grep versionCode` → `11`.
6. Backend deploy: env set (`DATABASE_URL`, `FIREBASE_SERVICE_ACCOUNT`, `ADMIN_API_KEY`, `WORKER_ENABLED`). Migration run. HTTPS.
7. Docs update: ei doc status → "implemented" + old docs delete/mark superseded (user approval).

---

## 6. Changed files summary (checklist for agent)

**Mobile (`apps/mobile`)**

- [ ] `index.js` (new)
- [ ] `package.json` (main, deps)
- [ ] `app.json` (version, versionCode, plugins, googleServicesFile)
- [ ] `lib/push.ts` (new)
- [ ] `lib/session.ts` (new)
- [ ] `lib/config.ts` (new)
- [ ] `app/_layout.tsx` (register on start)
- [ ] `.gitignore` (google-services.json)

**Root**

- [ ] `package.json` catalog (firebase, nest, drizzle, pg, cron, validators)
- [ ] `turbo.json` (api tasks)
- [ ] `.github/workflows/build-apk.yml` (google-services write step)

**Backend (`apps/api`)**

- [ ] all files in section 5 Phase 2

**Docs**

- [ ] this file status update
- [ ] old docs superseded/delete (user approval)

---

## 7. Risks

| Risk                                              | Mitigation                                                |
| ------------------------------------------------- | --------------------------------------------------------- |
| Duplicate FCM service (expo-notifications + RNFB) | Phase 1 manifest check; plugin remove                     |
| Secret leak (service account, google-services)    | Gitignore, GitHub secret, rotate on leak                  |
| API key in mobile → abuse                         | Mobile e API key na; device routes user-auth / rate-limit |
| Double send (multi-instance)                      | `FOR UPDATE SKIP LOCKED`, `WORKER_ENABLED` flag           |
| Stuck `sending` rows                              | locked_at stale recovery                                  |
| Ekdin 100 push spam, Play policy                  | Opt-out (Q4), spread send times                           |
| Expo Go te test hoy na                            | Dev build/release APK only                                |
| MIUI background kill                              | Battery settings note; FCM high priority                  |
| Emulator FCM token unreliable                     | Real device test                                          |
| Time zone bug                                     | UTC store, Dhaka display                                  |

---

## 8. Open questions (agent er age uttor lagbe)

1. **Q1 — User identity:** Auth (`docs/auth-plan.md`) ki ekhon implement hobe? Na hole device ke anonymous id diye track korbe, ar `/devices` public endpoint e rate limit lagbe.
2. **Q2 — Backend location & DB:** `apps/api` monorepo e na alada repo? DB Postgres ki? ORM Drizzle ki? (Default: monorepo, Postgres, Drizzle.)
3. **Q3 — Target:** notification sob `userId` based ki, `topic` (sob user) o lagbe ki?
4. **Q4 — Opt-out:** user notification band korte parbe kina (setting toggle)?
5. **Q5 — Timezone:** schedule `Asia/Dhaka` dhore banabo?
6. **Q6 — Hosting:** backend kothay deploy (Railway, Render, VPS, Fly)? Ei phase e lagbe Phase 6.

---

## 9. Agent handoff prompt (copy-paste)

> Read `docs/fcm-push-plan.md`. Follow CLAUDE.md. Start with Phase 0 (ask user to
> confirm Q1–Q6 first if not answered). Do phases in order. Commit na korbe.
> After each phase run the listed verify commands and report the actual output.
> Bump version per section 0 only when APK output changes. Stop and ask if a
> manual step (Firebase console, GitHub secret) is required.
