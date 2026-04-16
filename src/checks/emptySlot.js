import { activeSlotCounts } from '../yahoo/leagueSettings.js';

export function checkEmptySlots({ team, date, roster, slots }) {
  const expected = activeSlotCounts(slots);
  const actual = new Map();
  for (const p of roster.players) {
    const pos = p.selectedPosition;
    if (!pos || !expected.has(pos)) continue;
    actual.set(pos, (actual.get(pos) || 0) + 1);
  }
  const alerts = [];
  for (const [pos, need] of expected) {
    const have = actual.get(pos) || 0;
    if (have < need) {
      const missing = need - have;
      alerts.push({
        key: `${team.teamKey}:empty:${pos}:${date}`,
        kind: 'emptySlot',
        title: `${team.teamName}: empty ${pos} slot`,
        body: `${missing} ${pos} slot${missing > 1 ? 's' : ''} empty for ${date}. Fill in before first pitch.`,
        priority: 4,
      });
    }
  }
  return alerts;
}
