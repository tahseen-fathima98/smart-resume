import fs from 'fs'
import path from 'path'
import type { Database } from 'sql.js'

const DB_DIR = path.join(process.cwd(), '.data')
const DB_PATH = path.join(DB_DIR, 'resumes.sqlite')

// Next.js bundles every route separately (and re-evaluates modules on hot reload), so a
// plain module-level variable would give each route its own copy of the database. Each copy
// would then overwrite the file with its own stale snapshot and silently drop saved data.
// Keeping the instance on globalThis guarantees a single database per server process.
const globalForDb = globalThis as typeof globalThis & { __resumeDb?: Promise<Database> }

async function openDatabase(): Promise<Database> {
  // sql.js's UMD build breaks when webpack bundles it into the route module graph, so it is
  // loaded through an opaque runtime require and left external.
  // eslint-disable-next-line @typescript-eslint/no-var-requires, no-eval
  const initSqlJs = eval('require')('sql.js')
  const SQL = await initSqlJs({
    locateFile: (file: string) => path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file)
  })

  fs.mkdirSync(DB_DIR, { recursive: true })
  const db: Database = fs.existsSync(DB_PATH) ? new SQL.Database(fs.readFileSync(DB_PATH)) : new SQL.Database()

  db.run(`
    CREATE TABLE IF NOT EXISTS resumes (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      data TEXT NOT NULL,
      share_id TEXT UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_resumes_session ON resumes(session_id);
  `)

  return db
}

export function getDb(): Promise<Database> {
  if (!globalForDb.__resumeDb) {
    globalForDb.__resumeDb = openDatabase().catch(error => {
      globalForDb.__resumeDb = undefined
      throw error
    })
  }
  return globalForDb.__resumeDb
}

/** Writes the database to disk atomically, so a crash mid-write can never corrupt it. */
export function persistDb(db: Database): void {
  const tempPath = `${DB_PATH}.tmp`
  fs.mkdirSync(DB_DIR, { recursive: true })
  fs.writeFileSync(tempPath, Buffer.from(db.export()))
  fs.renameSync(tempPath, DB_PATH)
}
