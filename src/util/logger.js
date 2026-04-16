import { isoNow } from './time.js';

function emit(level, msg, fields) {
  const line = { t: isoNow(), level, msg, ...(fields || {}) };
  const out = level === 'error' || level === 'warn' ? process.stderr : process.stdout;
  out.write(JSON.stringify(line) + '\n');
}

export const log = {
  info: (msg, fields) => emit('info', msg, fields),
  warn: (msg, fields) => emit('warn', msg, fields),
  error: (msg, fields) => emit('error', msg, fields),
  debug: (msg, fields) => {
    if (process.env.DEBUG) emit('debug', msg, fields);
  },
};
