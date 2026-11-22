import '../load-env';
import { Client } from 'pg';

import { adminUrl, parseConn } from './pg';

// Create the database from DATABASE_URL if it doesn't exist yet.
// Connects to the `postgres` maintenance DB on the same server.
async function main() {
  const conn = parseConn();
  const client = new Client({ connectionString: adminUrl(conn) });
  await client.connect();
  try {
    const found = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      conn.database,
    ]);
    if (found.rows.length > 0) {
      console.log(`Database "${conn.database}" already exists. Skipping.`);
      return;
    }
    await client.query(`CREATE DATABASE "${conn.database}"`);
    console.log(`Database "${conn.database}" created. Run db:migrate next.`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(`db:create failed: ${err.message ?? err}`);
  process.exit(1);
});
