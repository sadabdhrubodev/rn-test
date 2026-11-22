import '../load-env';
import { Pool } from 'pg';

import { confirm, hasYesFlag, parseConn } from './pg';

// Drop everything (public + drizzle tracking schema) so the next
// `db:migrate` rebuilds from scratch. Destructive — prompts unless --yes.
async function main() {
  const conn = parseConn();
  const argv = process.argv.slice(2);

  if (process.env.NODE_ENV === 'production' && !hasYesFlag(argv)) {
    throw new Error('Refusing to clean a production database without --yes');
  }
  if (!hasYesFlag(argv)) {
    const ok = await confirm(`DROP all objects in database "${conn.database}"?`);
    if (!ok) {
      console.log('Aborted. No changes made.');
      return;
    }
  }

  const pool = new Pool({ connectionString: conn.url });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // `public` holds all app tables; `drizzle` holds __drizzle_migrations.
    // Both must go or migrate will skip everything on an empty DB.
    await client.query('DROP SCHEMA IF EXISTS public CASCADE');
    await client.query('DROP SCHEMA IF EXISTS drizzle CASCADE');
    await client.query('CREATE SCHEMA public');
    await client.query('GRANT ALL ON SCHEMA public TO CURRENT_USER');
    await client.query('GRANT ALL ON SCHEMA public TO public');
    await client.query('COMMIT');
    console.log(`Database "${conn.database}" cleaned.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(`db:clean failed: ${err.message ?? err}`);
  process.exit(1);
});
