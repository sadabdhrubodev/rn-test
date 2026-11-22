# AGENTS.md — packages/validation-schema

Shared Zod schemas (`@repo/validation-schema`), no runtime deps besides `zod`.

## Layout

- `src/env.schema.ts` — `authSchema` (both Better Auth secrets, portal
  origins), `databaseSchema`, `parseEnvOrThrow` (generic over `ZodTypeAny`,
  returns `z.infer` so `.default()` values type as required).
- `src/auth.dto.ts` — request shapes only: `signupSchema`, `loginSchema`.
  New endpoints add their DTO here, never inline Zod in controllers.

## Rules

- Transform (trim/lowercase email) inside the schema, not in services.
- `parseEnvOrThrow` is for process-level env (fail fast at boot), not for
  per-request validation.

## Verify

- `bunx tsc --noEmit -p tsconfig.json`
