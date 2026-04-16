import db from './db.js';
import { isoNow } from '../util/time.js';

const stmts = {
  insert: db.prepare(
    'INSERT INTO tick_log (team_key, result, message, created_at) VALUES (?, ?, ?, ?)'
  ),
  latest: db.prepare(
    `SELECT team_key, result, message, created_at FROM tick_log
     WHERE id IN (SELECT MAX(id) FROM tick_log GROUP BY team_key)`
  ),
  pruneOld: db.prepare(
    `DELETE FROM tick_log WHERE id NOT IN (
       SELECT id FROM tick_log ORDER BY id DESC LIMIT 500
     )`
  ),
  getPlayerStatus: db.prepare(
    'SELECT status FROM player_status WHERE team_key = ? AND player_id = ?'
  ),
  upsertPlayerStatus: db.prepare(
    `INSERT INTO player_status (team_key, player_id, status, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(team_key, player_id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at`
  ),
};

export function recordTick(teamKey, result, message) {
  stmts.insert.run(teamKey, result, message || null, isoNow());
  if (Math.random() < 0.01) stmts.pruneOld.run();
}

export function latestTickByTeam() {
  const rows = stmts.latest.all();
  const map = new Map();
  for (const r of rows) map.set(r.team_key, r);
  return map;
}

export function getPreviousStatus(teamKey, playerId) {
  const row = stmts.getPlayerStatus.get(teamKey, playerId);
  return row ? row.status : null;
}

export function savePlayerStatus(teamKey, playerId, status) {
  stmts.upsertPlayerStatus.run(teamKey, playerId, status, isoNow());
}
