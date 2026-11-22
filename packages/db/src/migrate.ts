import './load-env';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { drizzleDb, pool } from './db';

async function main() {
  await migrate(drizzleDb, { migrationsFolder: './migrations' });
  await pool.end();
  console.log('migrations applied');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
