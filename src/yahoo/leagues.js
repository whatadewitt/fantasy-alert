import { yf, markAuthError } from './client.js';

function extractLeagues(resp) {
  const names = new Map();
  for (const game of resp?.games || []) {
    for (const l of game.leagues || []) {
      if (l?.league_key) names.set(l.league_key, l.name || l.league_key);
    }
  }
  return names;
}

function extractTeams(resp, leagueNames) {
  const out = [];
  for (const game of resp?.games || []) {
    for (const t of game.teams || []) {
      if (!t?.team_key) continue;
      const leagueKey = t.team_key.split('.t.')[0];
      out.push({
        teamKey: t.team_key,
        teamName: t.name || t.team_key,
        leagueKey,
        leagueName: leagueNames.get(leagueKey) || leagueKey,
      });
    }
  }
  return out;
}

export async function listMyMlbTeams() {
  const fantasy = yf();
  try {
    const [leaguesResp, teamsResp] = await Promise.all([
      fantasy.user.game_leagues('mlb'),
      fantasy.user.game_teams('mlb'),
    ]);
    const leagueNames = extractLeagues(leaguesResp);
    return extractTeams(teamsResp, leagueNames);
  } catch (err) {
    if (/401|token|unauthorized/i.test(err?.message || '')) {
      markAuthError(err);
    }
    throw err;
  }
}
