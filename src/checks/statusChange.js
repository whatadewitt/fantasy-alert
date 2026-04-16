import { getPreviousStatus, savePlayerStatus } from '../state/statusLog.js';

const HEALTHY = '';

export function checkStatusChanges({ team, date, roster }) {
  const alerts = [];
  for (const p of roster.players) {
    const curr = p.status || HEALTHY;
    const prev = getPreviousStatus(team.teamKey, p.playerId);
    savePlayerStatus(team.teamKey, p.playerId, curr);
    if (prev === null) continue;            // first time seen
    if (prev === curr) continue;            // no change
    if (curr === HEALTHY) continue;         // back to healthy — skip to reduce noise

    alerts.push({
      key: `${team.teamKey}:status:${p.playerId}:${curr}:${date}`,
      kind: 'status',
      title: `${team.teamName}: ${p.name} → ${curr}`,
      body: `${p.name} status changed from ${prev || 'healthy'} to ${curr}${p.statusFull ? ` (${p.statusFull})` : ''}.`,
      priority: 4,
    });
  }
  return alerts;
}
