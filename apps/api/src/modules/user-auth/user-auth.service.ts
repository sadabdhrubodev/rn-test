import { HttpException, Injectable } from '@nestjs/common';
import { clearUserSession, createUserSession, newId } from '@repo/auth';
import { appUser, drizzleDb, type SelectAppUser } from '@repo/db';
import { eq, sql } from 'drizzle-orm';
import type { Request, Response } from 'express';

import { hashPassword, verifyPassword, withoutPassword } from '../../lib/utils';

export type PublicAppUser = Omit<SelectAppUser, 'password'>;

@Injectable()
export class UserAuthService {
  async signup(
    data: { name: string; email: string; password: string },
    req: Request,
    res: Response,
  ) {
    const email = data.email.trim().toLowerCase();
    const existing = await drizzleDb
      .select({ id: appUser.id })
      .from(appUser)
      .where(sql`lower(${appUser.email}) = ${email}`)
      .limit(1);
    if (existing.length > 0) {
      throw new HttpException('Email already registered', 409);
    }

    const passwordHash = await hashPassword(data.password);
    const id = newId();
    await drizzleDb.insert(appUser).values({
      id,
      name: data.name.trim(),
      email,
      password: passwordHash,
    });

    const rows = await drizzleDb.select().from(appUser).where(eq(appUser.id, id)).limit(1);
    const user = rows[0];
    const { token } = await createUserSession({ userId: id, req, res });
    return { user: withoutPassword(user), token };
  }

  async login(data: { email: string; password: string }, req: Request, res: Response) {
    const email = data.email.trim().toLowerCase();
    const rows = await drizzleDb
      .select()
      .from(appUser)
      .where(sql`lower(${appUser.email}) = ${email}`)
      .limit(1);
    const user = rows[0];

    const ok = await verifyPassword(data.password, user?.password, 'user');
    if (!user?.password || !ok) {
      throw new HttpException('Invalid credentials', 401);
    }
    if (user.isBanned) {
      throw new HttpException('Account banned', 403);
    }

    const { token } = await createUserSession({ userId: user.id, req, res });
    return { user: withoutPassword(user), token };
  }

  async me(userId: string) {
    const rows = await drizzleDb.select().from(appUser).where(eq(appUser.id, userId)).limit(1);
    const user = rows[0];
    if (!user) throw new HttpException('User not found', 401);
    if (user.isBanned) throw new HttpException('Account banned', 403);
    return { user: withoutPassword(user) };
  }

  async logout(req: Request, res: Response) {
    await clearUserSession({ req, res });
    return { ok: true };
  }
}
