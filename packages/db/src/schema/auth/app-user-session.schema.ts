import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

import { appUser } from '../app-user.schema';

// Better Auth session table for the user instance.
// Timestamps MUST use Drizzle default Date mode (not mode:'string'):
// BA compares session.expiresAt < new Date() directly.
export const appUserSession = pgTable('app_user_session', {
  id: text('id').primaryKey(),
  token: text('token').notNull().unique(),
  userId: text('user_id')
    .notNull()
    .references(() => appUser.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type SelectAppUserSession = InferSelectModel<typeof appUserSession>;
export type InsertAppUserSession = InferInsertModel<typeof appUserSession>;
