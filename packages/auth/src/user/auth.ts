import { appUser, appUserAccount, appUserSession, drizzleDb } from '@repo/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer } from 'better-auth/plugins';

import { getAuthEnv, isLocal } from '../env';
import { secondaryStorage } from '../secondary-storage';

const env = getAuthEnv();
const local = isLocal();

// User identity (mobile app). Same hybrid pattern as admin, plus the bearer
// plugin so Expo can use `Authorization: Bearer <token>` from SecureStore.
export const userAuth = betterAuth({
  secret: env.BETTER_AUTH_SECRET_USER,

  secondaryStorage,

  database: drizzleAdapter(drizzleDb, {
    provider: 'pg',
    schema: {
      app_user: appUser,
      app_user_session: appUserSession,
      app_user_account: appUserAccount,
    },
  }),

  emailAndPassword: { enabled: false },

  user: {
    modelName: 'app_user',
  },

  account: {
    modelName: 'app_user_account',
  },

  session: {
    modelName: 'app_user_session',
    expiresIn: 60 * 60 * 24 * 365 * 100,
    disableSessionRefresh: true,
    // Postgres stays the source of truth; secondaryStorage is cache only.
    storeSessionInDatabase: true,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  // No verification flows (email/OTP) — secondaryStorage makes BA skip
  // the verification table entirely.

  plugins: [bearer()],

  trustedOrigins: [env.ADMIN_PORTAL_ORIGIN],

  advanced: {
    cookiePrefix: 'sd-user',
    useSecureCookies: false,
    defaultCookieAttributes: {
      sameSite: local ? 'lax' : 'none',
      secure: !local,
      path: '/',
    },
  },
});

export type UserAuth = typeof userAuth;
export type UserSession = UserAuth['$Infer']['Session'];
