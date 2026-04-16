import { writeFileSync } from 'node:fs';
import { PATHS } from '../src/config.js';

const BASE = 'https://raw.githubusercontent.com/chadwickbureau/register/master/data';
const PARTS = '0123456789abcdef'.split('');

async function main() {
  console.log(`Downloading Chadwick register people-*.csv → ${PATHS.chadwick}`);
  const pieces = [];
  let header = null;

  for (const p of PARTS) {
    const url = `${BASE}/people-${p}.csv`;
    process.stdout.write(`  people-${p}.csv ... `);
    const res = await fetch(url);
    if (!res.ok) {
      console.log(`skip (${res.status})`);
      continue;
    }
    const text = await res.text();
    const lines = text.split(/\r?\n/);
    const firstLine = lines.shift();
    if (!header) {
      header = firstLine;
      pieces.push(header);
    }
    pieces.push(lines.join('\n'));
    console.log(`ok (${text.length} bytes)`);
  }

  if (!header) {
    console.error('no files downloaded — aborting');
    process.exit(1);
  }

  writeFileSync(PATHS.chadwick, pieces.join('\n'));
  console.log(`Wrote ${PATHS.chadwick}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
