import { env } from '../config.js';
import { log } from '../util/logger.js';

export async function sendNtfy({ topic, title, message, priority, tags }) {
  const url = `${env.ntfyBaseUrl}/${topic}`;
  const headers = { 'Content-Type': 'text/plain; charset=utf-8' };
  if (title) headers.Title = title;
  if (priority) headers.Priority = String(priority);
  if (tags?.length) headers.Tags = tags.join(',');

  if (env.dryRun) {
    log.info('ntfy (dry run)', { topic, title, message });
    return { ok: true, dryRun: true };
  }

  const res = await fetch(url, { method: 'POST', headers, body: message });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    log.error('ntfy post failed', { topic, status: res.status, body: text });
    throw new Error(`ntfy ${res.status}`);
  }
  return { ok: true };
}
