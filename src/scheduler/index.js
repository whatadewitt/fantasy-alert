import cron from 'node-cron';
import { loadMonitored } from '../config.js';
import { runTick } from './runTick.js';
import { log } from '../util/logger.js';
import { TZ } from '../util/time.js';

async function runForAll(mode) {
  const { monitored } = loadMonitored();
  if (monitored.length === 0) {
    log.info('scheduled tick: no monitored teams');
    return;
  }
  log.info('scheduled tick', { mode, teams: monitored.length });
  for (const team of monitored) {
    try {
      await runTick(team, { mode });
    } catch {
      // runTick already logged and recorded
    }
  }
}

export function startScheduler() {
  const tz = { timezone: TZ };

  // Morning pass: empty slots, status, probables
  cron.schedule('0 10 * * *', () => runForAll('earlyPass'), tz);

  // Mid-day: status + probables every 30 min, 11:00–14:30 ET
  cron.schedule('*/30 11-14 * * *', () => runForAll('earlyPass'), tz);

  // Afternoon/evening: lineups every 15 min, 15:00–22:45 ET
  cron.schedule('*/15 15-22 * * *', () => runForAll('lineupsPass'), tz);

  log.info('scheduler started', { tz: TZ });
}
