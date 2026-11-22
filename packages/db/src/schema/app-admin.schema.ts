import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import { sql } from 'drizzle-orm';
import { boolean, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

// Admin portal user. Better Auth user.modelName = 'app_admin' maps here.
// Created via seed script (no public signup).
export const appAdmin = pgTable(
  'app_admin',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    // BA core columns (validated by the adapter even with emailAndPassword off).
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    password: text('password'),
    isSuperAdmin: boolean('is_super_admin').notNull().default(false),
    status: text('status').notNull().default('ENABLED'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('app_admin_email_lower_uidx').on(sql`lower(${t.email})`)],
);

export type SelectAppAdmin = InferSelectModel<typeof appAdmin>;
export type InsertAppAdmin = InferInsertModel<typeof appAdmin>;
