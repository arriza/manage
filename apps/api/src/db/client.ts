import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema.ts';

const apiRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Opens the database and applies pending migrations. */
export function createDb(file = process.env.PIXELOPS_DB ?? resolve(apiRoot, 'data/pixelops.db')) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: resolve(apiRoot, 'drizzle') });
  return db;
}

export type Db = ReturnType<typeof createDb>;
