/* tests/catalog/leather-note.test.mjs - the leather armor card shows a note in the Model view, no other card does. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {appendResourceUsage} from '../../editor/session.mjs';
class Element {
  constructor(tag, doc) {this.tagName = tag;this.ownerDocument = doc;this.children = [];this.className = '';this.dataset = {};this.textContent = '';}
  appendChild(child) {this.children.push(child);return child;}
}
const doc = {createElement: tag => new Element(tag, doc)};
const runtime = {catalog: {cards: [], records: {}, resources: {}}, access: {describe: () => null}};
const select = (id, model, mode) => ({plan: {slot: 'textures/models/armor/leather_1', object: {id}, model, mode}, borrowed: []});
const notes = (id, model, mode, language) => {
  const host = new Element('div', doc);
  appendResourceUsage(host, runtime, select(id, model, mode), language);
  return host.children;
};
test('the leather armor card shows one burgundy note in the Model view, in both languages', () => {
  for (const language of ['en', 'ru']) {
    const rows = notes('leather_armor', 'armor', 'volume', language);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].dataset.leatherNote, '');
    assert.equal(rows[0].dataset.status, 'danger');
    assert.ok(rows[0].className.split(' ').includes('fkNote'));
    assert.ok(rows[0].textContent.includes('leather_1') && rows[0].textContent.includes('leather_2') && rows[0].textContent.includes('cloth_1'));
  }
});
test('the Icon view of the leather armor card and other armor cards show no note', () => {
  assert.equal(notes('leather_armor', 'sprite', 'sprite', 'en').length, 0);
  assert.equal(notes('iron_armor', 'armor', 'volume', 'en').length, 0);
});
