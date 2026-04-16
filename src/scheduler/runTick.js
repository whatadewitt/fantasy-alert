import { fetchRoster } from '../yahoo/roster.js';
import { getSchedule } from '../mlb/schedule.js';
import { getRosterSlots } from '../yahoo/leagueSettings.js';
import { checkEmptySlots } from '../checks/emptySlot.js';
import { checkNotInLineup } from '../checks/notInLineup.js';
import { checkStatusChanges } from '../checks/statusChange.js';
import { checkSpUnslotted } from '../checks/spUnslotted.js';
import { hasSent, markSent } from '../state/dedup.js';
import { recordTick } from '../state/statusLog.js';
import { sendNtfy } from '../notify/ntfy.js';
import { todayET } from '../util/time.js';
import { env } from '../config.js';
import { log } from '../util/logger.js';
import { authStatus, markAuthError } from '../yahoo/client.js';

function isAuthError(err) {
  return /401|unauthorized|token|refresh/i.test(err?.message || '');
}

async function maybeAlertAuthFailure(topic, err) {
  const date = todayET();
  const key = `global:auth-failure:${date}`;
  if (hasSent(key)) return;
  try {
    await sendNtfy({
      topic,
      title: 'Fantasy Alert: Yahoo auth failed',
      message: `Sign in again at http://${env.host}:${env.port}/ — last error: ${err.message}`,
      priority: 5,
      tags: ['warning'],
    });
    markSent({
      key,
      teamKey: 'global',
      kind: 'auth-failure',
      title: 'Yahoo auth failed',
      body: err.message,
    });
  } catch (e) {
    log.error('failed to send auth-failure alert', { error: e.message });
  }
}

export async function runTick(team, { mode = 'full' } = {}) {
  const date = todayET();
  try {
    const [roster, schedule, slots] = await Promise.all([
      fetchRoster(team.teamKey, date),
      getSchedule(date),
      getRosterSlots(team.leagueKey),
    ]);

    const alerts = [];
    if (mode === 'full' || mode === 'earlyPass') {
      alerts.push(...checkEmptySlots({ team, date, roster, slots }));
      alerts.push(...checkStatusChanges({ team, date, roster }));
      alerts.push(...checkSpUnslotted({ team, date, roster, schedule }));
    }
    if (mode === 'full' || mode === 'lineupsPass') {
      alerts.push(...checkNotInLineup({ team, date, roster, schedule }));
    }

    let sent = 0;
    let skipped = 0;
    for (const a of alerts) {
      if (hasSent(a.key)) { skipped++; continue; }
      try {
        await sendNtfy({
          topic: team.ntfyTopic || env.defaultNtfyTopic,
          title: a.title,
          message: a.body,
          priority: a.priority,
        });
        markSent({
          key: a.key,
          teamKey: team.teamKey,
          kind: a.kind,
          title: a.title,
          body: a.body,
        });
        sent++;
      } catch (err) {
        log.error('ntfy send failed', { key: a.key, error: err.message });
      }
    }

    const msg = `found ${alerts.length}, sent ${sent}, skipped ${skipped}`;
    recordTick(team.teamKey, 'ok', msg);
    log.info('tick complete', { team: team.teamKey, mode, msg });
    return { found: alerts.length, sent, skipped };
  } catch (err) {
    log.error('tick failed', { team: team.teamKey, error: err.message });
    recordTick(team.teamKey, 'error', err.message);
    if (isAuthError(err)) {
      markAuthError(err);
      await maybeAlertAuthFailure(team.ntfyTopic || env.defaultNtfyTopic, err);
    }
    throw err;
  }
}

export function isHealthy() {
  return authStatus().healthy;
}
