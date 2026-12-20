/* tests/catalog/tga-note.test.mjs - a card that shows a TGA file gets a bronze note first; the leather armor card keeps only its own note. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {appendResourceUsage} from '../../editor/session.mjs';
import {rememberRawColors, isTgaSheet} from '../../builder/core.mjs';
class Element {
  constructor(tag, doc) {this.tagName = tag;this.ownerDocument = doc;this.children = [];this.className = '';this.dataset = {};this.textContent = '';}
  appendChild(child) {this.children.push(child);return child;}
}
const doc = {createElement: tag => new Element(tag, doc)};
const runtime = {catalog: {cards: [], records: {}, resources: {}}, access: {describe: () => null}};
const TGA = 'textures/blocks/tga_note_leaves', PNG = 'textures/blocks/tga_note_stone';
rememberRawColors(TGA, {width: 1, height: 1, data: new Uint8ClampedArray([1, 2, 3, 255])});
const notes = (id, required, language, model = 'cube', mode = 'volume') => {
  const host = new Element('div', doc);
  appendResourceUsage(host, runtime, {plan: {slot: required[0], object: {id}, model, mode}, required, borrowed: []}, language);
  return host.children;
};
test('only a vanilla file read as TGA is a TGA sheet', () => {
  assert.equal(isTgaSheet(TGA), true);
  assert.equal(isTgaSheet(PNG), false);
  assert.equal(isTgaSheet(undefined), false);
});
test('a card that shows a TGA file gets one bronze note, in both languages', () => {
  for (const language of ['en', 'ru']) {
    const rows = notes('oak_leaves', [PNG, TGA], language);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].dataset.tgaNote, '');
    assert.equal(rows[0].dataset.status, 'warning');
    assert.ok(rows[0].className.split(' ').includes('fkNote'));
    assert.ok(rows[0].textContent.includes('TGA'));
  }
});
test('a card with PNG files only gets no TGA note', () => {
  assert.equal(notes('stone', [PNG], 'en').length, 0);
});
test('the leather armor card keeps only its burgundy note even when its sheet is a TGA', () => {
  const rows = notes('leather_armor', [TGA], 'en', 'armor', 'volume');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].dataset.leatherNote, '');
  assert.equal(rows[0].dataset.status, 'danger');
});
