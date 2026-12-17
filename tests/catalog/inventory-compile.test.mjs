/* tests/catalog/inventory-compile.test.mjs - the inventory section compiles into item cards. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileCatalog} from '../../catalog/build.mjs';
import {createCatalogAccess} from '../../catalog/lookup.mjs';
function input(inventory) {
  const existing = {};
  for (const path of ['textures/blocks/stone', 'textures/items/stone_icon', 'textures/items/apple', 'textures/items/apple_golden']) existing[path] = 1;
  return {
    blocks: {stone: {textures: 'stone'}},
    terrain: {stone: {textures: 'textures/blocks/stone'}},
    existing,
    models: {stone: {model: 'cube'}},
    items: {stone_icon: {textures: 'textures/items/stone_icon'}},
    icons: {stone: ['stone_icon']},
    ...(inventory ? {inventory} : {})
  };
}
test('inventory entries become item cards in the items category', () => {
  const catalog = compileCatalog(input({apple: 'textures/items/apple', golden_apple: 'textures/items/apple_golden'}));
  assert.deepEqual(catalog.cards, ['apple', 'golden_apple', 'stone']);
  assert.equal(catalog.category.apple, 'items');
  assert.equal(catalog.category.stone, 'blocks');
  assert.deepEqual(catalog.alsoCategories, {});
  assert.deepEqual(catalog.kinds, {apple: 'item', golden_apple: 'item'});
  assert.deepEqual(catalog.items.apple.paths, ['textures/items/apple']);
  assert.deepEqual(catalog.resources['textures/items/apple'], [{kind: 'item', id: 'apple'}]);
  assert.equal(createCatalogAccess(catalog).describe('apple').kind, 'item');
});
test('an item whose file a block shows as its icon opens that block and has no card', () => {
  const catalog = compileCatalog(input({stone_item: 'textures/items/stone_icon'}));
  assert.deepEqual(catalog.cards, ['stone']);
  assert.deepEqual(catalog.itemAliases, {stone_item: 'stone'});
  assert.deepEqual(catalog.kinds, {});
  const object = createCatalogAccess(catalog).describe('stone_item');
  assert.equal(object.kind, 'block');
  assert.equal(object.card, 'stone');
});
test('a block card that an item name opens is listed under the items category too', () => {
  const catalog = compileCatalog(input({stone_item: 'textures/items/stone_icon'}));
  assert.equal(catalog.category.stone, 'blocks');
  assert.deepEqual(catalog.alsoCategories, {stone: ['items']});
});
test('a second registry id for one file is an alias of the card', () => {
  const catalog = compileCatalog(input({golden_apple: 'textures/items/apple_golden'}));
  assert.equal(catalog.itemAliases.enchanted_golden_apple, 'golden_apple');
  assert.deepEqual(catalog.alsoCategories, {});
  assert.equal(createCatalogAccess(catalog).describe('enchanted_golden_apple').id, 'golden_apple');
});
test('without an inventory section nothing is added', () => {
  const catalog = compileCatalog(input());
  assert.deepEqual(catalog.cards, ['stone']);
  assert.equal('kinds' in catalog, false);
  assert.equal('itemAliases' in catalog, false);
  assert.equal('alsoCategories' in catalog, false);
});
test('an inventory entry that reuses a block id or names a missing file is an error', () => {
  assert.throws(() => compileCatalog(input({stone: 'textures/items/apple'})), /Inventory id is a block id: stone/);
  assert.throws(() => compileCatalog(input({pear: 'textures/items/pear'})), /Invalid inventory entry: pear/);
});
