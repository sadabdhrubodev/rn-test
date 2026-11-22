import { appAdmin, appAdminAccount, appAdminSession, drizzleDb } from '@repo/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

import { getAuthEnv, isLocal } from '../env';
import { secondaryStorage } from '../secondary-storage';

const env = getAuthEnv();
const local = isLocal();

// Admin identity. emailAndPassword disabled: custom NestJS controller
// validates passwords against app_admin.password (bcrypt), then the session
// helper mints a BA session via internalAdapter. BA never writes app_admin.
export const adminAuth = betterAuth({
  secret: env.BETTER_AUTH_SECRET_ADMIN,

  secondaryStorage,

  database: drizzleAdapter(drizzleDb, {
    provider: 'pg',
    // Schema keys MUST be the modelName, not the BA logical name.
    schema: {
      app_admin: appAdmin,
      app_admin_session: appAdminSession,
      app_admin_account: appAdminAccount,
    },
  }),

  emailAndPassword: { enabled: false },

  user: {
    modelName: 'app_admin',
    additionalFields: {
      isSuperAdmin: { type: 'boolean', required: true },
    },
  },

  account: {
    modelName: 'app_admin_account',
  },

  session: {
    modelName: 'app_admin_session',
    expiresIn: 60 * 60 * 24 * 365 * 100,
    disableSessionRefresh: true,
    // Postgres stays the source of truth; secondaryStorage is cache only.
    storeSessionInDatabase: true,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  // No verification flows (email/OTP) — secondaryStorage makes BA skip
  // the verification table entirely.

  trustedOrigins: [env.ADMIN_PORTAL_ORIGIN],

  advanced: {
    cookiePrefix: 'sd-admin',
    useSecureCookies: false,
    defaultCookieAttributes: {
      sameSite: local ? 'lax' : 'none',
      secure: !local,
      path: '/',
    },
  },
});

export type AdminAuth = typeof adminAuth;
export type AdminSession = AdminAuth['$Infer']['Session'];
