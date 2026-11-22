import { makeSignature } from 'better-auth/crypto';

import { isLocal } from '../env';

import { adminAuth } from './auth';

export const ADMIN_SESSION_COOKIE = 'sd-admin.session_token';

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
  const ctx = await adminAuth.$context;
  const signature = await makeSignature(token, ctx.secret);
  return `${token}.${signature}`;
}

export async function createAdminSession(opts: {
  userId: string;
  req: RequestLike;
  res: ResponseLike;
}) {
  const ctx = await adminAuth.$context;
  const session = await ctx.internalAdapter.createSession(opts.userId, opts.req as never);

  const cookieValue = await signSessionCookieValue(session.token);
  const local = isLocal();
  opts.res.cookie(ADMIN_SESSION_COOKIE, cookieValue, {
    httpOnly: true,
    secure: !local,
    sameSite: local ? 'lax' : 'none',
    expires: new Date(session.expiresAt),
    path: '/',
  });

  return { token: session.token, expiresAt: session.expiresAt };
}

export async function clearAdminSession(opts: { req: RequestLike; res: ResponseLike }) {
  const cookieValue = opts.req.cookies?.[ADMIN_SESSION_COOKIE];
  if (cookieValue) {
    const token = cookieValue.includes('.')
      ? cookieValue.slice(0, cookieValue.lastIndexOf('.'))
      : cookieValue;
    const ctx = await adminAuth.$context;
    await ctx.internalAdapter.deleteSession(token);
  }
  opts.res.clearCookie(ADMIN_SESSION_COOKIE, { path: '/' });
}
