/* Text sizes and weights come from the five variants --fk-t1, --fk-t2, --fk-t2b, --fk-t3 and --fk-t4 in shared/styles.css (each one size with its weight) and are set in one place, its typography section. Every other rule in every stylesheet inherits its size and weight, so a new element cannot get a size or weight of its own. Read-only, no network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const files = ['shared/styles.css', 'app/app.css', 'editor/editor.css'];
const allowed = ['.fkSplashMark'];
const variants = ['1', '2', '2b', '3', '4'];
const sizeToken = /^var\(--fk-t(1|2b|2|3|4)-size\)$/;
const weightToken = /^var\(--fk-t(1|2b|2|3|4)-weight\)$/;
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
function weights(body) { return [...body.matchAll(/(?:^|;)\s*font-weight\s*:\s*([^;]+)/g)].map(match => match[1].trim()); }
function shorthands(body) { return [...body.matchAll(/(?:^|;)\s*font\s*:\s*([^;]+)/g)].map(match => match[1].trim()); }
test('the five text variants are defined with a pixel size and a weight', () => {
  const css = readFileSync('shared/styles.css', 'utf8');
  for (const n of variants) {
    assert.match(css, new RegExp('--fk-t' + n + '-size:\\d+px'), '--fk-t' + n + '-size');
    assert.match(css, new RegExp('--fk-t' + n + '-weight:\\d+'), '--fk-t' + n + '-weight');
  }
});
test('the typography section sets every size and weight from one variant, once per role', () => {
  const {typography} = split(readFileSync('shared/styles.css', 'utf8'));
  const found = rules(typography);
  assert.equal(found.length, 6, 'typography holds the five role lists and the placeholder rule');
  for (const {selector, body} of found) {
    const size = sizes(body), weight = weights(body);
    assert.equal(size.length, 1, selector);
    assert.equal(weight.length, 1, selector);
    const s = size[0].match(sizeToken), w = weight[0].match(weightToken);
    assert.ok(s, selector + ': size is not a token');
    assert.ok(w, selector + ': weight is not a token');
    assert.equal(s[1], w[1], selector + ': size and weight must come from the same variant');
  }
  for (const n of variants) assert.ok(found.some(rule => rule.body.includes('--fk-t' + n + '-size:') || rule.body.includes('--fk-t' + n + '-size)')), 'role t' + n + ' has a list');
});
test('no other rule in any stylesheet sets a text size or weight', () => {
  for (const name of files) {
    for (const {selector, body} of rules(split(readFileSync(name, 'utf8')).rest)) {
      if (allowed.some(item => selector.includes(item))) continue;
      for (const value of sizes(body)) assert.equal(value, 'inherit', name + ': ' + selector + ' sets font-size ' + value + '; add the selector to a list in the typography section of shared/styles.css');
      for (const value of weights(body)) assert.equal(value, 'inherit', name + ': ' + selector + ' sets font-weight ' + value + '; add the selector to a list in the typography section of shared/styles.css');
      for (const value of shorthands(body)) assert.ok(value === 'inherit' || selector === 'body', name + ': ' + selector + ' sets font ' + value + '; set only font-family and line-height here');
    }
  }
});
