import { drizzle } from 'drizzle-orm/better-sqlite3'
import Database from 'better-sqlite3'
import * as schema from './schema'

// Re-export drizzle utilities for consumers
import { eq, and, or, ne, gte, lte, like, inArray, notInArray, isNull, isNotNull, asc, desc, sql } from 'drizzle-orm'
export { eq, and, or, ne, gte, lte, like, inArray, notInArray, isNull, isNotNull, asc, desc, sql }

export * from './schema'

let _db: ReturnType<typeof drizzle<typeof schema>> | null = null

/** Resolve database path relative to this module */
function resolveDbPath(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL
  // Default: database lives in packages/db/data/lims.db relative to project root
  // import.meta.dirname = packages/db/src/
  const dir = import.meta.dirname
  if (dir) return dir.replace('/src', '/data/lims.db')
  return './data/lims.db'
}

/** Get or create the database connection (singleton) */
export function getDb(): ReturnType<typeof drizzle<typeof schema>> {
  if (_db) return _db
  const url = resolveDbPath()
  const sqlite = new Database(url)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  _db = drizzle({ client: sqlite, schema })
  return _db
}
