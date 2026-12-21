// Base tables match the original schema so existing databases are left as they are.
const SCHEMA_STATEMENTS = [
  "PRAGMA foreign_keys = ON",
  [
    "CREATE TABLE IF NOT EXISTS users (",
    "id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "username TEXT NOT NULL UNIQUE COLLATE NOCASE,",
    "display_name TEXT NOT NULL,",
    "password_hash TEXT NOT NULL,",
    "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP",
    ")"
  ].join(" "),
  [
    "CREATE TABLE IF NOT EXISTS sessions (",
    "id TEXT PRIMARY KEY,",
    "user_id INTEGER NOT NULL,",
    "expires_at TEXT NOT NULL,",
    "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,",
    "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE",
    ")"
  ].join(" "),
  [
    "CREATE TABLE IF NOT EXISTS movie_feedback (",
    "id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "user_id INTEGER NOT NULL,",
    "tmdb_id TEXT,",
    "title TEXT NOT NULL,",
    "normalized_title TEXT NOT NULL,",
    "year TEXT,",
    "poster_url TEXT,",
    "tmdb_url TEXT,",
    "status TEXT NOT NULL CHECK (status IN ('liked', 'disliked', 'watched', 'want_to_watch')),",
    "source TEXT NOT NULL DEFAULT 'manual',",
    "note TEXT,",
    "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,",
    "updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,",
    "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE",
    ")"
  ].join(" "),
  [
    "CREATE TABLE IF NOT EXISTS hidden_movies (",
    "user_id INTEGER NOT NULL,",
    "tmdb_id INTEGER NOT NULL,",
    "title TEXT NOT NULL DEFAULT '',",
    "year TEXT NOT NULL DEFAULT '',",
    "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,",
    "PRIMARY KEY (user_id, tmdb_id),",
    "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE",
    ")"
  ].join(" "),
  [
    "CREATE TABLE IF NOT EXISTS oauth_identities (",
    "provider TEXT NOT NULL,",
    "subject TEXT NOT NULL,",
    "user_id INTEGER NOT NULL,",
    "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,",
    "PRIMARY KEY (provider, subject),",
    "UNIQUE (provider, user_id),",
    "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE",
    ")"
  ].join(" "),
  [
    "CREATE TABLE IF NOT EXISTS recovery_codes (",
    "user_id INTEGER NOT NULL,",
    "code_hash TEXT NOT NULL,",
    "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,",
    "PRIMARY KEY (user_id, code_hash),",
    "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE",
    ")"
  ].join(" "),
  "CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id)",
  "CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at)",
  "CREATE INDEX IF NOT EXISTS movie_feedback_user_status_idx ON movie_feedback(user_id, status)",
  "CREATE INDEX IF NOT EXISTS movie_feedback_user_tmdb_idx ON movie_feedback(user_id, tmdb_id)",
  "CREATE INDEX IF NOT EXISTS movie_feedback_user_title_idx ON movie_feedback(user_id, normalized_title, year)"
];

// Creates missing tables and columns; running it again changes nothing.
async function initializeSchema(db) {
  await db.batch(SCHEMA_STATEMENTS, "write");
  await addColumn(
    db,
    "movie_feedback",
    "rating",
    "INTEGER CHECK (rating IS NULL OR rating BETWEEN 1 AND 5)"
  );
  await addColumn(db, "sessions", "google_confirmed_at", "TEXT");
  await addColumn(db, "sessions", "merge_user_id", "INTEGER");
  await addColumn(db, "sessions", "merge_requested_at", "TEXT");
}

// Adds a column that an older database does not have yet.
async function addColumn(db, table, column, definition) {
  if (await hasColumn(db, table, column)) {
    return;
  }

  try {
    await db.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  } catch (error) {
    // Another server process may have added the column between the check and the change.
    if (!(await hasColumn(db, table, column))) {
      throw error;
    }
  }
}

// Checks whether a table already has a column.
async function hasColumn(db, table, column) {
  const result = await db.execute({
    sql: "SELECT 1 FROM pragma_table_info(?) WHERE name = ?",
    args: [table, column]
  });
  return result.rows.length > 0;
}

module.exports = { initializeSchema };
