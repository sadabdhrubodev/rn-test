import 'dotenv/config';
import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());
  app.use(
    cors({
      origin: [process.env.ADMIN_PORTAL_ORIGIN ?? 'http://localhost:3001'],
      credentials: true,
    }),
  );

  const authLimiter = rateLimit({ windowMs: 60_000, limit: 30 });
  app.use('/auth/login', authLimiter);
  app.use('/auth/signup', authLimiter);
  app.use('/admin/auth/login', authLimiter);

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`api listening on :${port}`);
}

bootstrap();
