import { allProbablePitcherIds } from '../mlb/schedule.js';
import { resolveMlbId } from '../mapping/chadwick.js';

const PITCHER_SLOTS = new Set(['SP', 'P']);

export function checkSpUnslotted({ team, date, roster, schedule }) {
  const probableIds = allProbablePitcherIds(schedule);
  const alerts = [];
  for (const p of roster.players) {
    if (!p.isStartingPitcher) continue;
    if (PITCHER_SLOTS.has(p.selectedPosition)) continue;

    const mlbId = resolveMlbId({ yahooId: p.playerId, name: p.name });
    const isProbable = mlbId && probableIds.has(mlbId);
    if (!isProbable) continue;

    alerts.push({
      key: `${team.teamKey}:sp_unslotted:${p.playerId}:${date}`,
      kind: 'spUnslotted',
      title: `${team.teamName}: ${p.name} probable today, not started`,
      body: `${p.name} is MLB's probable pitcher today but is in slot ${p.selectedPosition || 'BN'}. Move to SP.`,
      priority: 5,
    });
  }
  return alerts;
}
