import { hasTokens, authStatus } from '../../yahoo/client.js';
import { listMyMlbTeams } from '../../yahoo/leagues.js';
import { loadMonitored, env } from '../../config.js';
import { renderPage } from '../render.js';
import { latestTickByTeam } from '../../state/statusLog.js';
import { recentAlerts } from '../../state/dedup.js';

const FLASH = {
  authed:      { type: 'ok',  message: 'Signed in to Yahoo.' },
  authfailed:  { type: 'err', message: 'Yahoo sign-in failed. Try again.' },
  signedout:   { type: 'ok',  message: 'Signed out. Tokens removed.' },
  saved:       { type: 'ok',  message: 'Monitored teams updated.' },
};

export function registerPageRoutes(app) {
  app.get('/', async (req, reply) => {
    const flash = FLASH[req.query?.flash];
    const authed = hasTokens();

    let teams = [];
    let authError = null;

    if (authed) {
      const monitored = loadMonitored().monitored;
      const monitoredByKey = new Map(monitored.map((m) => [m.teamKey, m]));
      try {
        const all = await listMyMlbTeams();
        teams = all.map((t) => {
          const existing = monitoredByKey.get(t.teamKey);
          return {
            ...t,
            monitored: !!existing,
            ntfyTopic: existing?.ntfyTopic || '',
          };
        });
      } catch (err) {
        authError = err.message;
      }
    }

    const html = renderPage('home', {
      title: 'Fantasy Alert',
      authed,
      authError: authError || authStatus().lastError,
      teams,
      defaultTopic: env.defaultNtfyTopic,
      flash,
    });
    reply.type('text/html').send(html);
  });

  app.get('/status', async (req, reply) => {
    const monitored = loadMonitored().monitored;
    const latest = latestTickByTeam();
    const teams = monitored.map((m) => ({
      ...m,
      lastTick: latest.get(m.teamKey) || null,
    }));
    const alerts = recentAlerts(25);
    const html = renderPage('status', {
      title: 'Status — Fantasy Alert',
      teams,
      alerts,
      authed: hasTokens(),
      dryRun: env.dryRun,
    });
    reply.type('text/html').send(html);
  });
}
