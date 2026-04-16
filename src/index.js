import { startServer } from './web/server.js';
import { startScheduler } from './scheduler/index.js';
import { log } from './util/logger.js';
import { env } from './config.js';

async function main() {
  if (!env.yahooClientId || !env.yahooClientSecret) {
    log.warn('YAHOO_CLIENT_ID or YAHOO_CLIENT_SECRET missing — OAuth will fail until set');
  }
  await startServer();
  startScheduler();
  log.info('fantasy-alert running', {
    url: `http://${env.host}:${env.port}`,
    dryRun: env.dryRun,
  });
}

main().catch((err) => {
  log.error('boot failed', { error: err.message, stack: err.stack });
  process.exit(1);
});
