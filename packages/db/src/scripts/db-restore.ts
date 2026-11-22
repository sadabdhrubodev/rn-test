import '../load-env';
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

import { confirm, hasYesFlag, parseConn, repoBackupsDir } from './pg';

// Restore a `.backups/*.sql` dump into the current database. DESTRUCTIVE —
// the dump was created with --clean so it drops and recreates every object.
// Wrapped in one transaction with ON_ERROR_STOP so a failed restore rolls back.
//
// Usage: bun run db:restore [file] [--yes]   (no file = newest backup)
async function main() {
  const conn = parseConn();
  const argv = process.argv.slice(2);
  const dir = repoBackupsDir();

  if (!existsSync(dir)) {
    console.log('No .backups directory yet. Run db:backup first.');
    return;
  }
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .map((name) => ({ name, mtime: statSync(path.join(dir, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);

  if (files.length === 0) {
    console.log('No .sql backups found. Run db:backup first.');
    return;
  }

  const wanted = argv.find((a) => !a.startsWith('-'));
  const chosen = wanted ?? files[0].name;
  const filePath = path.join(dir, path.basename(chosen));
  if (!existsSync(filePath)) throw new Error(`Backup not found: ${filePath}`);

  if (!hasYesFlag(argv)) {
    const ok = await confirm(
      `OVERWRITE database "${conn.database}" with "${path.basename(filePath)}"?`,
    );
    if (!ok) {
      console.log('Aborted. No changes made.');
      return;
    }
  }

  console.log(`Restoring "${path.basename(filePath)}" into "${conn.database}"...`);
  const fileStream = createReadStream(filePath);
  const code: number = await new Promise((resolve, reject) => {
    const child = spawn('psql', ['-d', conn.url, '-v', 'ON_ERROR_STOP=1', '--single-transaction'], {
      env: process.env,
      stdio: ['pipe', 'inherit', 'inherit'],
    });
    fileStream.pipe(child.stdin);
    child.on('error', reject);
    fileStream.on('error', reject);
    child.on('close', (c) => resolve(c ?? 1));
  });

  if (code !== 0) throw new Error(`psql exited with code ${code}`);
  console.log(`Restored "${conn.database}".`);
}

main().catch((err) => {
  console.error(`db:restore failed: ${err.message ?? err}`);
  process.exit(1);
});
