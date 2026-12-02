/* Every browser-facing reference must resolve to a tracked file; read-only, no network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {posix} from 'node:path';
const tracked = new Set(execFileSync('git', ['ls-files', '-z'], {encoding: 'utf8'}).split('\0').filter(Boolean));
const scanned = [...tracked].filter(name => /\.(?:js|mjs|html)$/.test(name) && !name.startsWith('scripts/') && !name.startsWith('tests/') && !name.startsWith('docs/'));
const text = new Map(scanned.map(name => [name, readFileSync(name, 'utf8')]));
const relative = spec => /^(?:\.{1,2}\/|\/(?!\/))/.test(spec);
function target(from, spec) {
  const path = spec.split(/[?#]/)[0];
  return path.startsWith('/') ? posix.normalize(path.slice(1)) : posix.normalize(posix.join(posix.dirname(from), path));
}
function moduleSpecifiers(source) {
  const found = [];
  for (const pattern of [/\bfrom\s*['"]([^'"\n]+)['"]/g, /\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g, /(?:^|[;\s])import\s*['"]([^'"\n]+)['"]/g])
    for (const match of source.matchAll(pattern)) if (relative(match[1])) found.push(match[1]);
  return found;
}
function htmlReferences(source) {
  const found = [];
  for (const match of source.matchAll(/\b(?:src|href)="([^"]+)"/g)) if (!/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(match[1])) found.push(match[1]);
  return found;
}
function importMaps(source) {
  return [...source.matchAll(/<script\s+type="importmap"\s*>([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]).imports ?? {});
}
test('module specifiers in browser sources resolve to tracked files', () => {
  const missing = [];
  for (const [name, source] of text) for (const spec of moduleSpecifiers(source)) {
    const path = target(name, spec);
    if (path.startsWith('..') || !tracked.has(path)) missing.push(name + ' -> ' + spec);
  }
  assert.deepEqual(missing, []);
});
test('stylesheet, script and link references in html resolve to tracked files', () => {
  const missing = [];
  for (const [name, source] of text) if (name.endsWith('.html')) for (const spec of htmlReferences(source)) {
    const path = target(name, spec);
    if (path.startsWith('..') || !tracked.has(path)) missing.push(name + ' -> ' + spec);
  }
  assert.deepEqual(missing, []);
});
test('import maps point at tracked files and versioned keys match real specifiers', () => {
  const problems = [];
  for (const [name, source] of text) if (name.endsWith('.html')) for (const imports of importMaps(source)) for (const [key, value] of Object.entries(imports)) {
    const from = target(name, key), to = target(name, value);
    if (!tracked.has(to)) problems.push(name + ': missing target ' + value);
    if (from !== to) problems.push(name + ': key and target differ: ' + key + ' -> ' + value);
    if (key.includes('?') && ![...text].some(([other, body]) => other !== name && body.includes(key))) problems.push(name + ': no source imports versioned key ' + key);
  }
  assert.deepEqual(problems, []);
});
