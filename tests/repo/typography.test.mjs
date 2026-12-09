/* Text sizes come from the four tokens --fk-t1..t4 in shared/styles.css and are set in one place, its typography section. Every other rule in every stylesheet inherits its size, so a new element cannot get a size of its own. Read-only, no network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const files = ['shared/styles.css', 'app/app.css', 'editor/editor.css'];
const allowed = ['.fkSplashMark'];
const token = /^var\(--fk-t[1-4]-size\)$/;
const marker = /\/\* ===== section: ([^=]+?) ===== \*\//g;
function split(css) {
  const parts = [...css.matchAll(marker)], start = parts.findIndex(match => match[1] === 'typography');
  if (start < 0) return {typography: '', rest: css};
  const from = parts[start].index, to = start + 1 < parts.length ? parts[start + 1].index : css.length;
  return {typography: css.slice(from, to), rest: css.slice(0, from) + css.slice(to)};
}
function rules(css) {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(match => ({selector: match[1].trim(), body: match[2]}));
}
function sizes(body) { return [...body.matchAll(/(?:^|;)\s*font-size\s*:\s*([^;]+)/g)].map(match => match[1].trim()); }
function shorthands(body) { return [...body.matchAll(/(?:^|;)\s*font\s*:\s*([^;]+)/g)].map(match => match[1].trim()); }
test('the four text tokens are defined with a pixel size', () => {
  const css = readFileSync('shared/styles.css', 'utf8');
  for (const n of [1, 2, 3, 4]) assert.match(css, new RegExp('--fk-t' + n + '-size:\\d+px'), '--fk-t' + n + '-size');
});
test('the typography section sets every size from a token, once per role', () => {
  const {typography} = split(readFileSync('shared/styles.css', 'utf8'));
  const found = rules(typography);
  assert.equal(found.length, 5, 'typography holds the four size lists and the placeholder rule');
  for (const {selector, body} of found) {
    const values = sizes(body);
    assert.equal(values.length, 1, selector);
    assert.match(values[0], token, selector);
  }
  for (const n of [1, 2, 3, 4]) assert.ok(found.some(rule => rule.body.includes('--fk-t' + n + '-size')), 'role t' + n + ' has a list');
});
test('no other rule in any stylesheet sets a text size', () => {
  for (const name of files) {
    for (const {selector, body} of rules(split(readFileSync(name, 'utf8')).rest)) {
      if (allowed.some(item => selector.includes(item))) continue;
      for (const value of sizes(body)) assert.equal(value, 'inherit', name + ': ' + selector + ' sets font-size ' + value + '; add the selector to a list in the typography section of shared/styles.css');
      for (const value of shorthands(body)) assert.ok(value === 'inherit' || selector === 'body', name + ': ' + selector + ' sets font ' + value + '; set only font-family and line-height here');
    }
  }
});
