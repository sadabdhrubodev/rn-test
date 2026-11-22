import '../load-env';
import { randomUUID } from 'node:crypto';
import { hash } from 'bcryptjs';
import { eq } from 'drizzle-orm';

import { drizzleDb, pool } from '../db';
import { appAdmin } from '../schema';

// Seeds the first super-admin. Invite flow creates the rest.
// Env: SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_ADMIN_NAME (optional).
async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'admin12345';
  const name = process.env.SEED_ADMIN_NAME ?? 'Super Admin';

  const existing = await drizzleDb.select().from(appAdmin).where(eq(appAdmin.email, email));
  if (existing.length > 0) {
    console.log(`admin already exists: ${email}`);
    await pool.end();
    return;
  }

  const passwordHash = await hash(password, 12);
  await drizzleDb.insert(appAdmin).values({
    id: randomUUID(),
    name,
    email,
    password: passwordHash,
    isSuperAdmin: true,
    status: 'ENABLED',
  });
  console.log(`seeded super-admin: ${email}`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
