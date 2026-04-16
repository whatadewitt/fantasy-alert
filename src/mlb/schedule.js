import { mlbFetch } from './client.js';

function makeSide(g, side) {
  const t = g.teams?.[side] || {};
  return {
    teamId: t.team?.id ?? null,
    teamAbbr: t.team?.abbreviation || null,
    teamName: t.team?.name || null,
    probablePitcher: t.probablePitcher
      ? { id: t.probablePitcher.id, name: t.probablePitcher.fullName }
      : null,
    lineup: (g.lineups?.[`${side}Players`] || []).map((p) => ({
      id: p.id,
      name: p.fullName,
    })),
  };
}

function normalizeGame(g) {
  return {
    gamePk: g.gamePk,
    gameDate: g.gameDate,
    status: g.status?.abstractGameState || null,
    detailedStatus: g.status?.detailedState || null,
    away: makeSide(g, 'away'),
    home: makeSide(g, 'home'),
  };
}

export async function getSchedule(dateIso) {
  const path = `/schedule?sportId=1&date=${dateIso}&hydrate=lineups,probablePitcher,team`;
  const data = await mlbFetch(path);
  const dates = data?.dates || [];
  const games = dates.length ? (dates[0].games || []).map(normalizeGame) : [];
  return { date: dateIso, games };
}

export function findGameForTeam(schedule, teamAbbr) {
  if (!teamAbbr) return null;
  for (const g of schedule.games) {
    if (g.away.teamAbbr === teamAbbr || g.home.teamAbbr === teamAbbr) return g;
  }
  return null;
}

export function sideForTeam(game, teamAbbr) {
  if (!game || !teamAbbr) return null;
  if (game.away.teamAbbr === teamAbbr) return game.away;
  if (game.home.teamAbbr === teamAbbr) return game.home;
  return null;
}

export function isLineupPostedForTeam(schedule, teamAbbr) {
  const g = findGameForTeam(schedule, teamAbbr);
  if (!g) return false;
  const s = sideForTeam(g, teamAbbr);
  return !!s && s.lineup.length > 0;
}

export function lineupIdsForTeam(schedule, teamAbbr) {
  const g = findGameForTeam(schedule, teamAbbr);
  if (!g) return new Set();
  const s = sideForTeam(g, teamAbbr);
  return new Set((s?.lineup || []).map((p) => p.id));
}

export function probablePitcherForTeam(schedule, teamAbbr) {
  const g = findGameForTeam(schedule, teamAbbr);
  if (!g) return null;
  const s = sideForTeam(g, teamAbbr);
  return s?.probablePitcher || null;
}

export function allProbablePitcherIds(schedule) {
  const ids = new Set();
  for (const g of schedule.games) {
    if (g.away.probablePitcher) ids.add(g.away.probablePitcher.id);
    if (g.home.probablePitcher) ids.add(g.home.probablePitcher.id);
  }
  return ids;
}
