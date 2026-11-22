import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { adminAuth } from '@repo/auth';
import { appAdmin, drizzleDb } from '@repo/db';
import { eq } from 'drizzle-orm';
import type { Request } from 'express';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const session = await adminAuth.api.getSession({
      headers: req.headers as unknown as Headers,
    });
    if (!session?.user) throw new UnauthorizedException();

    const rows = await drizzleDb
      .select()
      .from(appAdmin)
      .where(eq(appAdmin.id, session.user.id))
      .limit(1);
    const admin = rows[0];
    if (!admin) throw new UnauthorizedException();
    if (admin.status !== 'ENABLED') throw new ForbiddenException('Admin account disabled');

    req.adminUser = { id: admin.id, email: admin.email, isSuperAdmin: admin.isSuperAdmin };
    return true;
  }
}
