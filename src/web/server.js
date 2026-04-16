import Fastify from 'fastify';
import formbody from '@fastify/formbody';
import { env } from '../config.js';
import { log } from '../util/logger.js';
import { renderPage } from './render.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerPageRoutes } from './routes/pages.js';
import { registerLeagueRoutes } from './routes/leagues.js';
import { registerMonitoredRoutes } from './routes/monitored.js';
import { registerStatusRoutes } from './routes/status.js';

export async function buildServer() {
  const app = Fastify({ logger: false });
  await app.register(formbody);

  app.setErrorHandler((err, req, reply) => {
    log.error('web error', { path: req.url, error: err.message });
    reply.code(500).type('text/html').send(
      renderPage('error', { title: 'Error', message: err.message })
    );
  });

  registerAuthRoutes(app);
  registerPageRoutes(app);
  registerLeagueRoutes(app);
  registerMonitoredRoutes(app);
  registerStatusRoutes(app);

  return app;
}

export async function startServer() {
  const app = await buildServer();
  await app.listen({ host: env.host, port: env.port });
  log.info('web server listening', { url: `http://${env.host}:${env.port}` });
  return app;
}
