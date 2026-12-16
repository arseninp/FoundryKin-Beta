/* tests/repo/docs.test.mjs - the live docs name only tracked files, so they cannot describe files that are gone. Read-only, no network. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const tracked = new Set(execFileSync('git', ['ls-files', '-z'], {encoding: 'utf8'}).split('\0').filter(Boolean));
const PATH = /\b(?:app|builder|catalog|data|docs|editor|preview|scripts|shared|tests)\/[\w.-]+(?:\/[\w.-]+)*\.(?:js|mjs|css|json|md|html|yml)\b/g;
test('docs/index.md and docs/open.md name only tracked files', () => {
  for (const doc of ['docs/index.md', 'docs/open.md']) {
    assert.ok(tracked.has(doc), doc + ' must exist');
    const named = new Set(readFileSync(doc, 'utf8').match(PATH) ?? []);
    const missing = [...named].filter(path => !tracked.has(path));
    assert.deepEqual(missing, [], doc + ' names files that are not tracked');
  }
});
