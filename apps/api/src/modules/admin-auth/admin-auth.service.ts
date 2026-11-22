import { HttpException, Injectable } from '@nestjs/common';
import { clearAdminSession, createAdminSession } from '@repo/auth';
import { appAdmin, drizzleDb, type SelectAppAdmin } from '@repo/db';
import { eq, sql } from 'drizzle-orm';
import type { Request, Response } from 'express';

import { verifyPassword, withoutPassword } from '../../lib/utils';

export type PublicAppAdmin = Omit<SelectAppAdmin, 'password'>;

@Injectable()
export class AdminAuthService {
  async login(data: { email: string; password: string }, req: Request, res: Response) {
    const email = data.email.trim().toLowerCase();
    const rows = await drizzleDb
      .select()
      .from(appAdmin)
      .where(sql`lower(${appAdmin.email}) = ${email}`)
      .limit(1);
    const admin = rows[0];

    const ok = await verifyPassword(data.password, admin?.password, 'admin');
    if (!admin?.password || !ok) {
      // Same 401 for unknown email so admin addresses can't be enumerated.
      throw new HttpException('Invalid credentials', 401);
    }
    if (admin.status !== 'ENABLED') {
      throw new HttpException('Admin account disabled', 403);
    }

    await createAdminSession({ userId: admin.id, req, res });
    return { user: withoutPassword(admin) };
  }

  async me(adminId: string) {
    const rows = await drizzleDb.select().from(appAdmin).where(eq(appAdmin.id, adminId)).limit(1);
    const admin = rows[0];
    if (!admin) throw new HttpException('Admin not found', 401);
    if (admin.status !== 'ENABLED') throw new HttpException('Admin account disabled', 403);
    return { user: withoutPassword(admin) };
  }

  async logout(req: Request, res: Response) {
    await clearAdminSession({ req, res });
    return { ok: true };
  }
}
