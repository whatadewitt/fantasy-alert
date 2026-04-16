#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = resolve(__dirname, '..');
const TEMPLATE = join(PROJECT_DIR, 'launchd/com.whatadewitt.fantasyalert.plist');
const LABEL = 'com.whatadewitt.fantasyalert';
const TARGET = join(homedir(), 'Library/LaunchAgents', `${LABEL}.plist`);
const LOG_DIR = join(homedir(), 'Library/Logs/fantasy-alert');

if (process.platform !== 'darwin') {
  console.error('install-launchd only supports macOS.');
  process.exit(1);
}

function findNodeBin() {
  try {
    return execSync('command -v node', { encoding: 'utf8' }).trim();
  } catch {
    return process.execPath;
  }
}

function main() {
  if (!existsSync(TEMPLATE)) {
    console.error(`template missing: ${TEMPLATE}`);
    process.exit(1);
  }
  mkdirSync(LOG_DIR, { recursive: true });
  mkdirSync(dirname(TARGET), { recursive: true });

  const nodeBin = findNodeBin();
  const rendered = readFileSync(TEMPLATE, 'utf8')
    .replaceAll('__NODE_BIN__', nodeBin)
    .replaceAll('__PROJECT_DIR__', PROJECT_DIR)
    .replaceAll('__LOG_DIR__', LOG_DIR);

  writeFileSync(TARGET, rendered);
  console.log(`Wrote ${TARGET}`);
  console.log(`  node: ${nodeBin}`);
  console.log(`  logs: ${LOG_DIR}`);

  const uid = process.getuid();
  try {
    execSync(`launchctl bootout gui/${uid}/${LABEL}`, { stdio: 'ignore' });
  } catch { /* not loaded yet */ }

  try {
    execSync(`launchctl bootstrap gui/${uid} "${TARGET}"`, { stdio: 'inherit' });
    console.log(`Loaded launchd agent ${LABEL}.`);
    console.log(`Kick a run: launchctl kickstart -k gui/${uid}/${LABEL}`);
  } catch (err) {
    console.error('launchctl bootstrap failed:', err.message);
    process.exit(1);
  }
}

main();
