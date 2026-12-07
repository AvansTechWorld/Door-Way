/** Parses every script and verifies the files that index.html and sw.js reference exist. */
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const files = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (name.endsWith('.js') || name.endsWith('.mjs')) files.push(full);
  }
}

for (const dir of ['src', 'config', 'tools']) {
  const full = join(root, dir);
  if (existsSync(full)) walk(full);
}
files.push(join(root, 'sw.js'));

let failures = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failures++;
    console.error(`FAIL ${relative(root, file)}\n${result.stderr.trim()}\n`);
  }
}

const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const block = sw.match(/const SHELL = \[([\s\S]*?)\];/);
const shell = block ? [...block[1].matchAll(/'([^']+)'/g)].map(match => match[1]) : [];
for (const path of shell) {
  if (path === './') continue;
  if (!existsSync(join(root, path))) {
    failures++;
    console.error(`FAIL sw.js caches a missing file: ${path}`);
  }
}

const html = readFileSync(join(root, 'index.html'), 'utf8');
for (const [, path] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (/^(https?:|data:|#|\/\/)/.test(path)) continue;
  if (!existsSync(join(root, path))) {
    failures++;
    console.error(`FAIL index.html references a missing file: ${path}`);
  }
}

if (failures) {
  console.error(`\n${failures} problem(s) found.`);
  process.exit(1);
}
console.log(`OK - ${files.length} scripts parsed; ${shell.length} cached assets and index.html references resolve.`);
