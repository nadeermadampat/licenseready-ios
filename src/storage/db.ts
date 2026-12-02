/**
 * The on-device SQLite database (expo-sqlite, bundled in Expo Go). Native only: the browser
 * preview uses the `.web.ts` twins of the storage modules instead.
 */
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const SCHEMA_VERSION = 2;
let dbPromise: Promise<SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLiteDatabase> {
  dbPromise ??= openAndMigrate().catch((error) => {
    dbPromise = null; // allow a retry on the next call
    throw error;
  });
  return dbPromise;
}

async function openAndMigrate(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync('licenseready.db');
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version < 1) {
    // Topic is not stored: it's derived from the bundled content, so topic renames are free.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question_id TEXT NOT NULL,
        correct INTEGER NOT NULL,
        mode TEXT NOT NULL,
        session_id TEXT NOT NULL,
        answered_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS attempts_question ON attempts (question_id);
      CREATE INDEX IF NOT EXISTS attempts_session ON attempts (session_id);
    `);
  }
  if (version < 2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS review (
        question_id TEXT PRIMARY KEY NOT NULL,
        box INTEGER NOT NULL,
        due_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS flags (
        question_id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS exams (
        id TEXT PRIMARY KEY NOT NULL,
        started_at INTEGER NOT NULL,
        finished_at INTEGER NOT NULL,
        correct INTEGER NOT NULL,
        total INTEGER NOT NULL,
        unanswered INTEGER NOT NULL,
        by_topic_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS kv (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
  }
  if (version < SCHEMA_VERSION) await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  return db;
}
