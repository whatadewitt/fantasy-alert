import { listMyMlbTeams } from '../../yahoo/leagues.js';
import { hasTokens } from '../../yahoo/client.js';

export function registerLeagueRoutes(app) {
  app.get('/api/leagues', async (req, reply) => {
    if (!hasTokens()) {
      return reply.code(401).send({ error: 'not authenticated' });
    }
    try {
      return await listMyMlbTeams();
    } catch (err) {
      return reply.code(502).send({ error: err.message });
    }
  });
}
