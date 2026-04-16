import { isActiveSlot } from '../yahoo/roster.js';
import { findGameForTeam, sideForTeam, isLineupPostedForTeam } from '../mlb/schedule.js';
import { resolveMlbId } from '../mapping/chadwick.js';

export function checkNotInLineup({ team, date, roster, schedule }) {
  const alerts = [];
  for (const p of roster.players) {
    if (!isActiveSlot(p.selectedPosition)) continue;
    if (p.isPitcher && !p.eligiblePositions.some((x) => ['1B','2B','3B','SS','OF','C','DH','Util'].includes(x))) {
      continue; // pure pitchers aren't in batting orders
    }
    if (!p.team) continue;
    if (!isLineupPostedForTeam(schedule, p.team)) continue;

    const game = findGameForTeam(schedule, p.team);
    const side = sideForTeam(game, p.team);
    const lineupIds = new Set(side.lineup.map((x) => x.id));
    const mlbId = resolveMlbId({ yahooId: p.playerId, name: p.name });
    const inLineupById = mlbId && lineupIds.has(mlbId);
    const inLineupByName = !inLineupById && side.lineup.some((x) => sameName(x.name, p.name));
    if (inLineupById || inLineupByName) continue;

    alerts.push({
      key: `${team.teamKey}:benched:${p.playerId}:${date}`,
      kind: 'benched',
      title: `${team.teamName}: ${p.name} not in MLB lineup`,
      body: `${p.name} (${p.team}, slot ${p.selectedPosition}) is not in today's posted lineup. Consider swapping.`,
      priority: 4,
    });
  }
  return alerts;
}

function sameName(a, b) {
  return norm(a) === norm(b);
}
function norm(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
