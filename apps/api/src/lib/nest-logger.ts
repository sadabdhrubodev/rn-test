import type { LoggerService } from '@nestjs/common';

import { logger } from '@repo/logger';

/** NestJS LoggerService backed by the shared pino logger. */
export class PinoNestLogger implements LoggerService {
  constructor(private context = 'App') {}

  setContext(context: string) {
    this.context = context;
  }

  log(message: unknown, context?: string) {
    logger.info({ context: context ?? this.context }, String(message));
  }

  error(message: unknown, trace?: string, context?: string) {
    logger.error({ context: context ?? this.context, trace }, String(message));
  }

  warn(message: unknown, context?: string) {
    logger.warn({ context: context ?? this.context }, String(message));
  }

  debug(message: unknown, context?: string) {
    logger.debug({ context: context ?? this.context }, String(message));
  }

  verbose(message: unknown, context?: string) {
    logger.trace({ context: context ?? this.context }, String(message));
  }
}
