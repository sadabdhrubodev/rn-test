import pino from 'pino';

// Shared pino logger for Node/Bun services (apps/api for now).
//
// Dev: pretty, colorized output via the pino-pretty transport (worker thread).
// Production: plain structured JSON to stdout — no transport worker, and
// pino-pretty is a devDependency so it is dropped from production installs.
// NODE_ENV=production is set on the deployed container.
const isProduction = process.env.NODE_ENV === 'production';

export const logger = pino(
  isProduction
    ? { level: process.env.LOG_LEVEL ?? 'info' }
    : {
        level: process.env.LOG_LEVEL ?? 'debug',
        transport: {
          target: 'pino-pretty',
          options: { colorize: true },
        },
      },
);

export type Logger = typeof logger;
