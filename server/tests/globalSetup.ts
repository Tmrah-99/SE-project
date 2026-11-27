import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const DB_FILE = path.resolve(__dirname, '../prisma/test.db');

/** Creates a fresh, empty SQLite database from the Prisma schema for the integration tests. */
export default function setup() {
  execSync('npx prisma db push --force-reset --skip-generate', {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore',
  });

  return () => {
    for (const f of [DB_FILE, `${DB_FILE}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
  };
}
