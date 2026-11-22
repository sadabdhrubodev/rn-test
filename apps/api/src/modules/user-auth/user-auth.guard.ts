import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { userAuth } from '@repo/auth';
import { appUser, drizzleDb } from '@repo/db';
import { eq } from 'drizzle-orm';
import type { Request } from 'express';

@Injectable()
export class UserAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const session = await userAuth.api.getSession({
      headers: req.headers as unknown as Headers,
    });
    if (!session?.user) throw new UnauthorizedException();

    const rows = await drizzleDb
      .select()
      .from(appUser)
      .where(eq(appUser.id, session.user.id))
      .limit(1);
    const user = rows[0];
    if (!user) throw new UnauthorizedException();
    if (user.isBanned) throw new ForbiddenException('Account banned');

    req.appUser = { id: user.id, email: user.email };
    return true;
  }
}
