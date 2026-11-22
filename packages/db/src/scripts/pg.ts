import { spawn } from 'node:child_process';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';

export type DbConn = {
  user: string;
  password: string;
  host: string;
  port: string;
  database: string;
  url: string;
};

export function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set (packages/db/.env dekho)');
  return url;
}

/** Parse DATABASE_URL with the stdlib URL parser — no extra dep needed. */
export function parseConn(raw: string = requireDatabaseUrl()): DbConn {
  const u = new URL(raw);
  if (u.protocol !== 'postgres:' && u.protocol !== 'postgresql:') {
    throw new Error(`DATABASE_URL must be postgres://... (got ${u.protocol}//...)`);
  }
  const database = decodeURIComponent(u.pathname.replace(/^\//, ''));
  if (!/^[A-Za-z0-9_-]+$/.test(database)) {
    throw new Error(`Refusing unsafe database name: "${database}"`);
  }
  return {
    user: decodeURIComponent(u.username) || 'postgres',
    password: decodeURIComponent(u.password),
    host: u.hostname || 'localhost',
    port: u.port || '5432',
    database,
    url: raw,
  };
}

/** Same server, `postgres` maintenance DB — for CREATE DATABASE. */
export function adminUrl(conn: DbConn): string {
  const u = new URL(conn.url);
  u.pathname = '/postgres';
  return u.toString();
}

/** Repo-root `.backups/` (gitignored). */
export function repoBackupsDir(): string {
  return path.resolve(__dirname, '..', '..', '..', '..', '.backups');
}

export function hasYesFlag(argv: string[]): boolean {
  return argv.includes('--yes') || argv.includes('-y');
}

export async function confirm(message: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(`${message} [yes/no]: `)).trim().toLowerCase();
    return answer === 'yes' || answer === 'y';
  } finally {
    rl.close();
  }
}

export function run(cmd: string, args: string[]): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { env: process.env, stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', (code) => resolve(code ?? 1));
  });
}
