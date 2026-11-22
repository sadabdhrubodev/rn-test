# AGENTS.md — apps/mobile (Expo app)

## Stack

Expo SDK 53, Expo Router (drawer + stack), React 19.0.0, TypeScript ~5.8.3.
Package: `com.example.helowrldApp`.

## Rules

- Mobile dep versions are frozen (react, react-native, expo, TS). Do not
  bump without explicit approval — native builds break easily.
- Version bump policy (root AGENTS.md) is mandatory for any APK-output change:
  `expo.version` patch + `expo.android.versionCode` +1, then verify with
  `adb shell dumpsys package com.example.helowrldApp | grep versionCode`.
- Update UX contract: `UpdatePrompt` mounts only after splash done
  (`splashDone` in `app/_layout.tsx`); `checkForUpdate()` runs on launch and
  foreground, never throws; `app/update.tsx` is the manual update screen.
- Auth (when built): tokens in `expo-secure-store`, `Authorization: Bearer`
  header, 401 clears session and routes to login. Test on dev/release builds
  only — Expo Go has no native modules.
- Release: `bun run build:apk:release` in `apps/mobile/`, install on
  `emulator-5554`, check logcat for `FATAL EXCEPTION`.

## Verify

- `bunx tsc --noEmit` in `apps/mobile/`
- `bunx biome check` passes for touched files.
