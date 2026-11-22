import { Controller, Get } from '@nestjs/common';
import { drizzleDb } from '@repo/db';
import { sql } from 'drizzle-orm';

@Controller()
export class HealthController {
  @Get('health')
  health() {
    return { ok: true };
  }

  @Get('health/ready')
  async ready() {
    await drizzleDb.execute(sql`SELECT 1`);
    return { ok: true, db: true };
  }
}
