import { loadMonitored, saveMonitored, env } from '../../config.js';
import { listMyMlbTeams } from '../../yahoo/leagues.js';
import { hasTokens } from '../../yahoo/client.js';
import { log } from '../../util/logger.js';

export function registerMonitoredRoutes(app) {
  app.get('/api/monitored', async () => loadMonitored());

  app.post('/api/monitored', async (req, reply) => {
    if (!hasTokens()) return reply.redirect('/?flash=authfailed');

    const body = req.body || {};
    const raw = body.monitor;
    const selectedKeys = new Set(
      Array.isArray(raw) ? raw : raw ? [raw] : []
    );

    let allTeams;
    try {
      allTeams = await listMyMlbTeams();
    } catch (err) {
      log.error('monitored save failed to fetch teams', { error: err.message });
      return reply.redirect('/?flash=authfailed');
    }

    const monitored = allTeams
      .filter((t) => selectedKeys.has(t.teamKey))
      .map((t) => {
        const override = (body[`topic__${t.teamKey}`] || '').trim();
        return {
          leagueKey: t.leagueKey,
          teamKey: t.teamKey,
          leagueName: t.leagueName,
          teamName: t.teamName,
          ntfyTopic: override || env.defaultNtfyTopic,
        };
      });

    saveMonitored(monitored);
    log.info('monitored teams saved', { count: monitored.length });
    reply.redirect('/?flash=saved');
  });
}
