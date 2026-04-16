import Database from 'better-sqlite3';
import { PATHS } from '../config.js';

const db = new Database(PATHS.db);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS alerts (
    key        TEXT PRIMARY KEY,
    team_key   TEXT NOT NULL,
    kind       TEXT NOT NULL,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_alerts_created ON alerts(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_alerts_team    ON alerts(team_key);

  CREATE TABLE IF NOT EXISTS tick_log (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    team_key   TEXT NOT NULL,
    result     TEXT NOT NULL,
    message    TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_tick_log_team_time ON tick_log(team_key, created_at DESC);

  CREATE TABLE IF NOT EXISTS player_status (
    team_key   TEXT NOT NULL,
    player_id  TEXT NOT NULL,
    status     TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (team_key, player_id)
  );
`);

export default db;
