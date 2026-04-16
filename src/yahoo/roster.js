import { yf, markAuthError } from './client.js';

const BENCH_SLOTS = new Set(['BN', 'IL', 'IL10', 'IL15', 'IL60', 'NA', 'DL']);

export function isActiveSlot(slot) {
  if (!slot) return false;
  return !BENCH_SLOTS.has(slot);
}

function normalizePlayer(p) {
  const eligible = Array.isArray(p.eligible_positions)
    ? p.eligible_positions
    : (p.eligible_positions?.position
        ? [].concat(p.eligible_positions.position)
        : []);

  return {
    playerId: String(p.player_id ?? ''),
    playerKey: p.player_key,
    name: p.name?.full || `${p.name?.first || ''} ${p.name?.last || ''}`.trim(),
    team: p.editorial_team_abbr || p.editorial_team_full_name || null,
    status: p.status || null,
    statusFull: p.status_full || null,
    selectedPosition: p.selected_position || null,
    eligiblePositions: eligible,
    isPitcher: eligible.includes('SP') || eligible.includes('RP') || eligible.includes('P'),
    isStartingPitcher: eligible.includes('SP'),
  };
}

export async function fetchRoster(teamKey, dateIso) {
  const fantasy = yf();
  try {
    const team = await fantasy.roster.players(teamKey, dateIso);
    const players = (team?.roster || team?.players || []).map(normalizePlayer);
    return {
      teamKey,
      teamName: team?.name || teamKey,
      date: dateIso,
      players,
    };
  } catch (err) {
    if (/401|token|unauthorized/i.test(err?.message || '')) {
      markAuthError(err);
    }
    throw err;
  }
}
