import YahooFantasy from 'yahoo-fantasy';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { env, PATHS, redirectUri } from '../config.js';
import { log } from '../util/logger.js';

let instance = null;
let healthy = false;
let lastAuthError = null;

function persistTokens(tokens) {
  writeFileSync(PATHS.tokens, JSON.stringify(tokens, null, 2));
}

function readTokens() {
  if (!existsSync(PATHS.tokens)) return null;
  try {
    return JSON.parse(readFileSync(PATHS.tokens, 'utf8'));
  } catch {
    return null;
  }
}

export function yf() {
  if (instance) return instance;

  instance = new YahooFantasy(
    env.yahooClientId,
    env.yahooClientSecret,
    async (tokens) => {
      persistTokens(tokens);
      healthy = true;
      lastAuthError = null;
      log.info('yahoo tokens persisted');
    },
    redirectUri()
  );

  const saved = readTokens();
  if (saved?.access_token) instance.setUserToken(saved.access_token);
  if (saved?.refresh_token) {
    instance.setRefreshToken(saved.refresh_token);
    healthy = true;
  }

  return instance;
}

export function hasTokens() {
  return !!readTokens()?.refresh_token;
}

export function clearTokens() {
  if (existsSync(PATHS.tokens)) unlinkSync(PATHS.tokens);
  instance = null;
  healthy = false;
  lastAuthError = null;
}

export function buildAuthorizeUrl(state) {
  const params = new URLSearchParams({
    client_id: env.yahooClientId,
    redirect_uri: redirectUri(),
    response_type: 'code',
  });
  if (state) params.set('state', state);
  return `https://api.login.yahoo.com/oauth2/request_auth?${params}`;
}

export function completeAuth(request) {
  return new Promise((resolve, reject) => {
    yf().authCallback(request, (err, data) => {
      if (err) {
        markAuthError(err);
        return reject(err);
      }
      healthy = true;
      lastAuthError = null;
      resolve(data);
    });
  });
}

export function markAuthError(err) {
  healthy = false;
  lastAuthError = err?.message || String(err);
  log.error('yahoo auth error', { error: lastAuthError });
}

export function authStatus() {
  return { healthy, hasTokens: hasTokens(), lastError: lastAuthError };
}
