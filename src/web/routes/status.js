import { loadMonitored } from '../../config.js';
import { latestTickByTeam } from '../../state/statusLog.js';
import { recentAlerts } from '../../state/dedup.js';
import { hasTokens, authStatus } from '../../yahoo/client.js';
import { runTick } from '../../scheduler/runTick.js';
import { log } from '../../util/logger.js';

export function registerStatusRoutes(app) {
  app.get('/api/status', async () => {
    const latest = latestTickByTeam();
    return {
      authed: hasTokens(),
      authStatus: authStatus(),
      monitored: loadMonitored().monitored,
      latest: Object.fromEntries(latest),
      alerts: recentAlerts(25),
    };
  });

  app.post('/api/tick', async (req, reply) => {
    const { teamKey } = req.body || {};
    const monitored = loadMonitored().monitored;
    const target = teamKey
      ? monitored.filter((m) => m.teamKey === teamKey)
      : monitored;
    if (target.length === 0) {
      return reply.code(404).send({ error: 'no monitored team matches' });
    }
    const results = [];
    for (const team of target) {
      try {
        const r = await runTick(team);
        results.push({ teamKey: team.teamKey, ok: true, ...r });
      } catch (err) {
        log.error('manual tick failed', { team: team.teamKey, error: err.message });
        results.push({ teamKey: team.teamKey, ok: false, error: err.message });
      }
    }
    reply.send({ results });
  });
}
