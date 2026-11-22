import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import { sql } from 'drizzle-orm';
import { boolean, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

// Mobile app user. Better Auth user.modelName = 'app_user' maps here.
export const appUser = pgTable(
  'app_user',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    // BA core columns (validated by the adapter even with emailAndPassword off).
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    password: text('password'),
    isBanned: boolean('is_banned').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('app_user_email_lower_uidx').on(sql`lower(${t.email})`)],
);

export type SelectAppUser = InferSelectModel<typeof appUser>;
export type InsertAppUser = InferInsertModel<typeof appUser>;
