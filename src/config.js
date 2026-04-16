import 'dotenv/config';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const ROOT = resolve(__dirname, '..');
export const DATA_DIR = join(ROOT, 'data');
export const PATHS = {
  tokens: join(DATA_DIR, 'tokens.json'),
  config: join(DATA_DIR, 'config.json'),
  db: join(DATA_DIR, 'state.sqlite'),
  chadwick: join(DATA_DIR, 'chadwick-people.csv'),
};

mkdirSync(DATA_DIR, { recursive: true });

export const env = {
  yahooClientId: process.env.YAHOO_CLIENT_ID || '',
  yahooClientSecret: process.env.YAHOO_CLIENT_SECRET || '',
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 7878),
  defaultNtfyTopic: process.env.DEFAULT_NTFY_TOPIC || '',
  ntfyBaseUrl: (process.env.NTFY_BASE_URL || 'https://ntfy.sh').replace(/\/$/, ''),
  dryRun: process.env.DRY_RUN === '1',
};

export function redirectUri() {
  return `http://${env.host === '0.0.0.0' ? '127.0.0.1' : env.host}:${env.port}/auth/callback`;
}

export function loadMonitored() {
  if (!existsSync(PATHS.config)) return { monitored: [] };
  try {
    const raw = readFileSync(PATHS.config, 'utf8');
    const parsed = JSON.parse(raw);
    return { monitored: Array.isArray(parsed.monitored) ? parsed.monitored : [] };
  } catch {
    return { monitored: [] };
  }
}

export function saveMonitored(monitored) {
  writeFileSync(PATHS.config, JSON.stringify({ monitored }, null, 2));
}
