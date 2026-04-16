import { readFileSync, existsSync } from 'node:fs';
import { PATHS } from '../config.js';
import { log } from '../util/logger.js';

let byYahoo = null;
let byMlb = null;
let byNameTeam = null;

function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else cur += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ',') { out.push(cur); cur = ''; }
      else cur += c;
    }
  }
  out.push(cur);
  return out;
}

function normalizeName(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function loadMapping() {
  if (byYahoo) return;
  byYahoo = new Map();
  byMlb = new Map();
  byNameTeam = new Map();

  if (!existsSync(PATHS.chadwick)) {
    log.warn('chadwick file missing — run `npm run refresh-chadwick`');
    return;
  }

  const text = readFileSync(PATHS.chadwick, 'utf8');
  const lines = text.split(/\r?\n/);
  if (lines.length < 2) return;

  const header = splitCsvLine(lines[0]);
  const idx = {
    yahoo: header.indexOf('key_yahoo'),
    mlb: header.indexOf('key_mlbam'),
    first: header.indexOf('name_first'),
    last: header.indexOf('name_last'),
    playedLast: header.indexOf('mlb_played_last'),
  };

  let loaded = 0;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const cells = splitCsvLine(line);
    const yahoo = cells[idx.yahoo];
    const mlb = cells[idx.mlb];
    if (!mlb) continue;
    const row = {
      yahoo: yahoo || null,
      mlb: Number(mlb),
      first: cells[idx.first] || '',
      last: cells[idx.last] || '',
      playedLast: idx.playedLast >= 0 ? Number(cells[idx.playedLast]) || 0 : 0,
    };
    if (row.yahoo) byYahoo.set(String(row.yahoo), row);
    byMlb.set(row.mlb, row);
    const nameKey = normalizeName(`${row.first} ${row.last}`);
    if (nameKey) {
      if (!byNameTeam.has(nameKey)) byNameTeam.set(nameKey, []);
      byNameTeam.get(nameKey).push(row);
    }
    loaded++;
  }
  log.info('chadwick loaded', { rows: loaded, yahooMatched: byYahoo.size });
}

export function mlbIdForYahoo(yahooId) {
  loadMapping();
  const row = byYahoo.get(String(yahooId));
  return row ? row.mlb : null;
}

export function yahooIdForMlb(mlbId) {
  loadMapping();
  const row = byMlb.get(Number(mlbId));
  return row?.yahoo || null;
}

export function mlbIdByName(fullName) {
  loadMapping();
  const key = normalizeName(fullName);
  const rows = byNameTeam.get(key);
  if (!rows || rows.length === 0) return null;
  // prefer most recently active player
  rows.sort((a, b) => b.playedLast - a.playedLast);
  return rows[0].mlb;
}

export function resolveMlbId({ yahooId, name }) {
  const byId = mlbIdForYahoo(yahooId);
  if (byId) return byId;
  if (name) return mlbIdByName(name);
  return null;
}
