import { yf } from './client.js';

const cache = new Map(); // leagueKey -> { slots, fetchedAt }
const TTL_MS = 12 * 60 * 60 * 1000;

export async function getRosterSlots(leagueKey) {
  const hit = cache.get(leagueKey);
  if (hit && Date.now() - hit.fetchedAt < TTL_MS) return hit.slots;

  const resp = await yf().league.settings(leagueKey);
  const positions = resp?.settings?.roster_positions
    || resp?.roster_positions
    || [];
  const slots = positions.map((p) => ({
    position: p.position,
    count: Number(p.count || 0),
  })).filter((s) => s.position && s.count > 0);

  cache.set(leagueKey, { slots, fetchedAt: Date.now() });
  return slots;
}

const BENCH_LIKE = new Set(['BN', 'IL', 'IL10', 'IL15', 'IL60', 'NA', 'DL']);

export function activeSlotCounts(slots) {
  const map = new Map();
  for (const s of slots) {
    if (BENCH_LIKE.has(s.position)) continue;
    map.set(s.position, (map.get(s.position) || 0) + s.count);
  }
  return map;
}
