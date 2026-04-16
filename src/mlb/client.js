import { log } from '../util/logger.js';

const BASE = 'https://statsapi.mlb.com/api/v1';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function backoffMs(attempt) {
  return Math.min(500 * 2 ** attempt, 8000);
}

export async function mlbFetch(pathAndQuery) {
  const url = `${BASE}${pathAndQuery}`;
  const maxRetries = 3;
  let attempt = 0;
  let lastErr;
  while (attempt <= maxRetries) {
    try {
      const res = await fetch(url);
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`MLB ${res.status}`);
        log.warn('mlb transient error', { url, status: res.status, attempt });
      } else if (!res.ok) {
        throw new Error(`MLB ${res.status} ${res.statusText}`);
      } else {
        return await res.json();
      }
    } catch (err) {
      lastErr = err;
      log.warn('mlb fetch failed', { url, error: err.message, attempt });
    }
    if (attempt === maxRetries) break;
    await sleep(backoffMs(attempt));
    attempt++;
  }
  throw lastErr;
}
