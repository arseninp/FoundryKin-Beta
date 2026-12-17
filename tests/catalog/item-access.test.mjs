/* tests/catalog/item-access.test.mjs - item cards, item aliases and the kind of an id in catalog access. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogAccess} from '../../catalog/lookup.mjs';
function fixture(extra = {}) {
  return {
    schema: 1,
    records: {stone: {id: 'stone', paths: ['textures/blocks/stone']}},
    items: {apple: {id: 'apple', kind: 'sprite', paths: ['textures/items/apple'], variants: ['textures/items/apple']}},
    aliases: {},
    families: {},
    resources: {'textures/items/apple': [{kind: 'item', id: 'apple'}], 'textures/blocks/stone': [{kind: 'block', id: 'stone'}]},
    kinds: {apple: 'item'},
    itemAliases: {eaten_apple: 'apple', stone_item: 'stone'},
    ...extra
  };
}
test('an id takes its kind from the kinds table', () => {
  const access = createCatalogAccess(fixture());
  assert.deepEqual(access.describe('apple'), {kind: 'item', id: 'apple', card: 'apple', form: null});
  assert.equal(access.describe('stone').kind, 'block');
  assert.equal(access.kindOf('apple'), 'item');
  assert.equal(access.kindOf('stone'), 'block');
  assert.equal(access.kindOf('unknown'), 'block');
});
test('an item alias opens an item card or a block', () => {
  const access = createCatalogAccess(fixture());
  assert.equal(access.describe('eaten_apple').id, 'apple');
  assert.equal(access.kindOf('eaten_apple'), 'item');
  assert.deepEqual(access.describe('stone_item'), {kind: 'block', id: 'stone', card: 'stone', form: 'native'});
  assert.equal(access.kindOf('stone_item'), 'block');
});
test('an item file is found as an item, not as a block', () => {
  const access = createCatalogAccess(fixture());
  assert.equal(access.locate('textures/items/apple', {kind: 'item'}).object.id, 'apple');
  assert.equal(access.locate('textures/items/apple').status, 'missing');
});
test('a catalog without kind tables treats every id as a block', () => {
  const access = createCatalogAccess(fixture({kinds: undefined, itemAliases: undefined}));
  assert.equal(access.describe('apple'), null);
  assert.equal(access.describe('apple', 'item').id, 'apple');
  assert.equal(access.describe('stone').kind, 'block');
});
test('broken kind tables are rejected', () => {
  assert.throws(() => createCatalogAccess(fixture({kinds: {stone: 'item'}})), /Invalid card kind: stone/);
  assert.throws(() => createCatalogAccess(fixture({kinds: {ghost: 'item'}})), /Invalid card kind: ghost/);
  assert.throws(() => createCatalogAccess(fixture({itemAliases: {x: 'ghost'}})), /Invalid item alias: x/);
  assert.throws(() => createCatalogAccess(fixture({itemAliases: {apple: 'stone'}})), /Invalid item alias: apple/);
});
