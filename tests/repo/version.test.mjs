/* One version for every cache-busting query in the html pages; read-only, no network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const version = /window\.FK_V\s*=\s*'([^']+)'/.exec(readFileSync('shared/version.js', 'utf8'))?.[1];
const pages = ['app.html', 'index.html'];
test('shared/version.js defines a plain dotted version', () => {
  assert.match(version ?? '', /^\d+\.\d+\.\d+$/);
});
test('every ?v= in the html pages equals the one app version', () => {
  const problems = [];
  for (const page of pages) {
    let source = readFileSync(page, 'utf8');
    for (const map of source.matchAll(/<script\s+type="importmap"\s*>([\s\S]*?)<\/script>/g))
      for (const key of Object.keys(JSON.parse(map[1]).imports ?? {})) if (key.includes('?v=')) source = source.split('"' + key + '"').join('""');
    for (const match of source.matchAll(/\?v=([^"'&\s<>]+)/g)) if (match[1] !== version) problems.push(page + ': ?v=' + match[1]);
    assert.ok(source.includes('shared/version.js?v=' + version), page + ' must load shared/version.js');
  }
  assert.deepEqual(problems, []);
});
