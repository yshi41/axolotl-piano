-- Piano Pond save service tables, in the D1 database it shares with Spelling Worlds and Math Worlds.
-- The Worker creates them itself on its first request (SCHEMA in src/index.js, the same three statements), so this
-- file is for reference and for setting a database up by hand:
--   npx wrangler d1 execute spelling-worlds-saves --remote --file=schema.sql

-- one row per player: the merged save, and how many times it has changed
CREATE TABLE IF NOT EXISTS pp_saves (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL);

-- every stored save, for recovery; the Worker keeps the last 300 per player
CREATE TABLE IF NOT EXISTS pp_history (n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, rev INTEGER NOT NULL, data TEXT NOT NULL, at TEXT NOT NULL);

CREATE INDEX IF NOT EXISTS pp_history_id ON pp_history (id, n);
