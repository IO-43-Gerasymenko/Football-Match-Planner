import Database from 'better-sqlite3';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = join(process.cwd(), 'data');
const databasePath = join(dataDir, 'football-planner.sqlite');
const schemaPath = join(process.cwd(), 'src/db/schema.sql');

mkdirSync(dataDir, { recursive: true });

export const db = new Database(databasePath);
db.pragma('foreign_keys = ON');

export function migrateDatabase() {
  const schema = readFileSync(schemaPath, 'utf8');
  db.exec(schema);
}
