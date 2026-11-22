import { Injectable } from '@nestjs/common';
import { appUser, drizzleDb } from '@repo/db';
import { count, desc } from 'drizzle-orm';

import { withoutPassword } from '../../lib/utils';

@Injectable()
export class UserManagementService {
  async list(page: number, limit: number) {
    const offset = (page - 1) * limit;
    const [rows, [{ total }]] = await Promise.all([
      drizzleDb.select().from(appUser).orderBy(desc(appUser.createdAt)).limit(limit).offset(offset),
      drizzleDb.select({ total: count() }).from(appUser),
    ]);
    return { users: rows.map((u) => withoutPassword(u)), total, page, limit };
  }
}
