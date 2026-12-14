-- TableBook բազայի սխեման (SQLite)
-- Սերվերը այս ֆայլը կատարում է ամեն գործարկման ժամանակ․ IF NOT EXISTS-ը թույլ չի տալիս կրկնել

PRAGMA foreign_keys = ON;

-- Օգտատերերը
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name    TEXT    NOT NULL,
  last_name     TEXT    NOT NULL,
  phone         TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Ամրագրումները․ յուրաքանչյուրը պատկանում է մեկ օգտատիրոջ
CREATE TABLE IF NOT EXISTS bookings (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       TEXT    NOT NULL,
  time       TEXT    NOT NULL,
  guests     INTEGER NOT NULL CHECK (guests BETWEEN 1 AND 10),
  table_id   INTEGER,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
