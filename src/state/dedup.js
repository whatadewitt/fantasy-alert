import db from './db.js';
import { isoNow } from '../util/time.js';

const stmts = {
  has: db.prepare('SELECT 1 FROM alerts WHERE key = ?'),
  insert: db.prepare(
    'INSERT OR IGNORE INTO alerts (key, team_key, kind, title, body, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ),
  recent: db.prepare(
    'SELECT key, team_key, kind, title, body, created_at FROM alerts ORDER BY created_at DESC LIMIT ?'
  ),
  recentForTeam: db.prepare(
    'SELECT key, team_key, kind, title, body, created_at FROM alerts WHERE team_key = ? ORDER BY created_at DESC LIMIT ?'
  ),
};

export function hasSent(key) {
  return !!stmts.has.get(key);
}

export function markSent({ key, teamKey, kind, title, body }) {
  const info = stmts.insert.run(key, teamKey, kind, title, body, isoNow());
  return info.changes > 0;
}

export function recentAlerts(limit = 50) {
  return stmts.recent.all(limit);
}

export function recentAlertsForTeam(teamKey, limit = 20) {
  return stmts.recentForTeam.all(teamKey, limit);
}
