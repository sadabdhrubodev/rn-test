# AGENTS.md — packages/logger

Shared pino logger (`@repo/logger`) for Node/Bun services.

## Rules

- Import `logger` from `@repo/logger`, never create ad-hoc pino instances or
  use `console.log` in services.
- Dev output is pretty-printed (`pino-pretty` transport); production
  (`NODE_ENV=production`) logs structured JSON to stdout. `LOG_LEVEL`
  overrides the level.
- NestJS integration lives in the app (`apps/api/src/lib/nest-logger.ts`),
  not here — this package stays framework-free.

## Verify

- `bunx tsc --noEmit -p tsconfig.json`
