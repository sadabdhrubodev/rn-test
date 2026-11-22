import { randomUUID } from 'node:crypto';
import { makeSignature } from 'better-auth/crypto';

import { isLocal } from '../env';

import { userAuth } from './auth';

export const USER_SESSION_COOKIE = 'sd-user.session_token';

type RequestLike = {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
  cookies?: Record<string, string>;
};

type ResponseLike = {
  cookie(name: string, value: string, options?: Record<string, unknown>): unknown;
  clearCookie(name: string, options?: Record<string, unknown>): unknown;
};

async function signSessionCookieValue(token: string): Promise<string> {
  const ctx = await userAuth.$context;
  const signature = await makeSignature(token, ctx.secret);
  return `${token}.${signature}`;
}

// After the NestJS controller validates the password, call this to mint a BA
// session. Returns the raw token too so mobile can store it in SecureStore
// and send `Authorization: Bearer <token>` (bearer plugin).
export async function createUserSession(opts: {
  userId: string;
  req: RequestLike;
  res: ResponseLike;
}) {
  const ctx = await userAuth.$context;
  const session = await ctx.internalAdapter.createSession(opts.userId, opts.req as never);

  const cookieValue = await signSessionCookieValue(session.token);
  const local = isLocal();
  opts.res.cookie(USER_SESSION_COOKIE, cookieValue, {
    httpOnly: true,
    secure: !local,
    sameSite: local ? 'lax' : 'none',
    expires: new Date(session.expiresAt),
    path: '/',
  });

  return { token: session.token, expiresAt: session.expiresAt };
}

export async function clearUserSession(opts: { req: RequestLike; res: ResponseLike }) {
  const cookieValue = opts.req.cookies?.[USER_SESSION_COOKIE];
  if (cookieValue) {
    const token = cookieValue.includes('.')
      ? cookieValue.slice(0, cookieValue.lastIndexOf('.'))
      : cookieValue;
    const ctx = await userAuth.$context;
    await ctx.internalAdapter.deleteSession(token);
  }
  opts.res.clearCookie(USER_SESSION_COOKIE, { path: '/' });
}

export function newId(): string {
  return randomUUID();
}
