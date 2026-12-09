/* Text sizes come from the four tokens --fk-t1..t4 in shared/styles.css. Stylesheets hold no pixel font sizes, so a new element cannot get a size of its own. Read-only, no network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const files = ['shared/styles.css', 'app/app.css', 'editor/editor.css'];
const allowed = ['.fkSplashMark'];
const size = /^(?:inherit|var\(--fk-t[1-4]-size\))$/;
function rules(name) {
  const css = readFileSync(name, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(match => ({selector: match[1].trim(), body: match[2]}));
}
test('the four text tokens are defined with a pixel size', () => {
  const css = readFileSync('shared/styles.css', 'utf8');
  for (const n of [1, 2, 3, 4]) assert.match(css, new RegExp('--fk-t' + n + '-size:\\d+px'), '--fk-t' + n + '-size');
});
test('stylesheets use only the text tokens for font sizes', () => {
  for (const name of files) {
    for (const {selector, body} of rules(name)) {
      if (allowed.some(item => selector.includes(item))) continue;
      for (const [, value] of body.matchAll(/(?:^|;)\s*font-size\s*:\s*([^;]+)/g)) {
        assert.match(value.trim(), size, name + ': ' + selector + ' has font-size ' + value.trim() + '; use var(--fk-t1-size)..var(--fk-t4-size)');
      }
      for (const [, value] of body.matchAll(/(?:^|;)\s*font\s*:\s*([^;]+)/g)) {
        assert.ok(value.trim() === 'inherit' || /var\(--fk-t[1-4]-size\)/.test(value), name + ': ' + selector + ' has font ' + value.trim() + '; use a text token');
      }
    }
  }
});
