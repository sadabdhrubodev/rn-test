import '../load-env';
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';

import { parseConn, repoBackupsDir } from './pg';

// Dump the current database to a plain-SQL file in repo-root `.backups/`.
// Uses --clean --if-exists so the dump replays onto a populated DB.
const PG_DUMP_ARGS = ['--no-owner', '--no-privileges', '--clean', '--if-exists', '--format=plain'];

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function main() {
  const conn = parseConn();
  const label = process.argv
    .slice(2)
    .filter((a) => !a.startsWith('-'))
    .join('-')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const dir = repoBackupsDir();
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  const outFile = path.join(
    dir,
    `${[conn.database, label, stamp()].filter(Boolean).join('-')}.sql`,
  );
  console.log(`Backing up "${conn.database}" -> ${path.relative(process.cwd(), outFile)}`);

  const fileStream = createWriteStream(outFile);
  const code: number = await new Promise((resolve, reject) => {
    const child = spawn('pg_dump', [...PG_DUMP_ARGS, '-d', conn.url], {
      env: process.env,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    child.stdout.pipe(fileStream);
    child.on('error', reject);
    fileStream.on('error', reject);
    child.on('close', (c) => fileStream.end(() => resolve(c ?? 1)));
  });

  if (code !== 0) {
    if (existsSync(outFile)) unlinkSync(outFile);
    throw new Error(`pg_dump exited with code ${code}`);
  }
  const { size } = statSync(outFile);
  console.log(`Backup written (${(size / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(`db:backup failed: ${err.message ?? err}`);
  process.exit(1);
});
