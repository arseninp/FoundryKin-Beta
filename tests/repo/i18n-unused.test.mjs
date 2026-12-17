/* Temporary: lists the keys of shared/i18n.js that no source uses, and keys that exist in one language only. Run once, remove what it lists, then delete this file (docs/open.md). A key built from a prefix ('shape.'+name) is counted as used by its prefix, so a key under such a prefix is never reported. Read-only, no network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
const skipDirs = new Set(['node_modules', '.git', 'tests', 'docs', 'archive']);
const exts = ['.js', '.mjs', '.html'];
function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) { if (!skipDirs.has(name)) walk(path, out); }
    else if (exts.some(ext => name.endsWith(ext)) && path.replace(/\\/g, '/') !== 'shared/i18n.js') out.push(path);
  }
  return out;
}
function keysOf(block) { return [...block.matchAll(/^\s*'([^']+)'\s*:/gm)].map(match => match[1]); }
const source = readFileSync('shared/i18n.js', 'utf8');
const en = keysOf(source.slice(source.indexOf('en:{'), source.indexOf('ru:{')));
const ru = keysOf(source.slice(source.indexOf('ru:{'), source.indexOf('var KEY=')));
const text = walk('.', []).map(path => readFileSync(path, 'utf8')).join('\n');
const prefixes = [...new Set([...text.matchAll(/['"]([a-z][\w.]*\.)['"]\s*\+/g)].map(match => match[1]))];
function used(key) {
  if (prefixes.some(prefix => key.startsWith(prefix))) return true;
  return new RegExp('(?<![\\w.])' + key.replace(/\./g, '\\.') + '(?!\\w)').test(text);
}
test('both languages have the same keys', () => {
  assert.deepEqual(en.filter(key => !ru.includes(key)), [], 'in en only');
  assert.deepEqual(ru.filter(key => !en.includes(key)), [], 'in ru only');
});
test('every key of the dictionary is used by a source', () => {
  const unused = en.filter(key => !used(key));
  assert.deepEqual(unused, [], 'unused keys (' + unused.length + ' of ' + en.length + '; prefixes counted as used: ' + prefixes.join(' ') + ')');
});
