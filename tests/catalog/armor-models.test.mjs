/* tests/catalog/armor-models.test.mjs - worn-armor item cards, the leather cards and the elytra card own their model sheet. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileCatalog} from '../../catalog/build.mjs';
import {armorModel} from '../../catalog/rules-armor.mjs';
const ICON = 'textures/items/iron_helmet', SHEET = 'textures/models/armor/iron_1', SHEET2 = 'textures/models/armor/iron_2';
function input(inventory, sheets) {
  const existing = {};
  for (const path of ['textures/blocks/stone', 'textures/items/stone_icon', 'textures/items/apple', ICON, 'textures/items/iron_chestplate', 'textures/items/iron_leggings', ...sheets]) existing[path] = 1;
  return {
    blocks: {stone: {textures: 'stone'}},
    terrain: {stone: {textures: 'textures/blocks/stone'}},
    existing,
    models: {stone: {model: 'cube'}},
    items: {stone_icon: {textures: 'textures/items/stone_icon'}},
    icons: {stone: ['stone_icon']},
    inventory
  };
}
test('the rule table names the layer and the model of each piece', () => {
  assert.deepEqual(armorModel('iron_helmet'), {model: 'armor_helmet', path: SHEET});
  assert.deepEqual(armorModel('iron_chestplate'), {model: 'armor_chestplate', path: SHEET});
  assert.deepEqual(armorModel('iron_boots'), {model: 'armor_boots', path: SHEET});
  assert.deepEqual(armorModel('iron_leggings'), {model: 'armor_leggings', path: SHEET2});
  assert.deepEqual(armorModel('golden_boots'), {model: 'armor_boots', path: 'textures/models/armor/gold_1'});
  assert.deepEqual(armorModel('chainmail_leggings'), {model: 'armor_leggings', path: 'textures/models/armor/chain_2'});
  assert.deepEqual(armorModel('turtle_helmet'), {model: 'armor_helmet', path: 'textures/models/armor/turtle_1'});
  assert.deepEqual(armorModel('elytra'), {model: 'armor_elytra', path: 'textures/models/armor/elytra'});
  assert.deepEqual(armorModel('leather_helmet'), {model: 'armor_helmet', path: 'textures/models/armor/leather_1'});
  assert.deepEqual(armorModel('leather_leggings'), {model: 'armor_leggings', path: 'textures/models/armor/leather_2'});
});
test('items that are not worn armor have no sheet', () => {
  for (const id of ['apple', 'iron_pickaxe', 'broken_elytra', 'helmet', 'leather', 'leather_horse_armor']) assert.equal(armorModel(id), null);
});
test('an armor card lists its sprite first, then its sheet, and keeps the sprite as its icon', () => {
  const catalog = compileCatalog(input({apple: 'textures/items/apple', iron_chestplate: 'textures/items/iron_chestplate', iron_helmet: ICON, iron_leggings: 'textures/items/iron_leggings'}, [SHEET, SHEET2]));
  const helmet = catalog.items.iron_helmet;
  assert.deepEqual(helmet.paths, [ICON, SHEET]);
  assert.deepEqual(helmet.icons, [ICON]);
  assert.equal(helmet.model, 'armor_helmet');
  assert.deepEqual(helmet.bindings, {armor: [SHEET]});
  assert.deepEqual(catalog.items.iron_leggings.paths, ['textures/items/iron_leggings', SHEET2]);
  assert.deepEqual(catalog.items.iron_leggings.bindings, {armor: [SHEET2]});
  assert.equal(catalog.kinds.iron_helmet, 'item');
  assert.equal(catalog.category.iron_helmet, 'items');
  assert.deepEqual(catalog.resources[SHEET].map(owner => owner.id).sort(), ['iron_chestplate', 'iron_helmet']);
  assert.equal('model' in catalog.items.apple, false);
});
test('a card with a model sheet is also listed under the equipment filter, a plain item is not', () => {
  const catalog = compileCatalog(input({apple: 'textures/items/apple', iron_helmet: ICON, iron_chestplate: 'textures/items/iron_chestplate'}, [SHEET]));
  assert.deepEqual(catalog.alsoCategories.iron_helmet, ['equipment']);
  assert.deepEqual(catalog.alsoCategories.iron_chestplate, ['equipment']);
  assert.equal('apple' in catalog.alsoCategories, false);
  assert.equal(catalog.category.iron_helmet, 'items');
  assert.deepEqual(catalog.cards.filter(id => id.endsWith('_helmet')), ['iron_helmet']);
});
test('the elytra card lists its sprite first, then the elytra sheet', () => {
  const sprite = 'textures/items/elytra', sheet = 'textures/models/armor/elytra';
  const catalog = compileCatalog(input({elytra: sprite}, [sprite, sheet]));
  assert.deepEqual(catalog.items.elytra.paths, [sprite, sheet]);
  assert.deepEqual(catalog.items.elytra.icons, [sprite]);
  assert.equal(catalog.items.elytra.model, 'armor_elytra');
  assert.deepEqual(catalog.items.elytra.bindings, {armor: [sheet]});
  assert.deepEqual(catalog.alsoCategories.elytra, ['equipment']);
});
test('a leather card owns the leather sheet of the worn armor', () => {
  const sprite = 'textures/items/leather_helmet', sheet = 'textures/models/armor/leather_1';
  const catalog = compileCatalog(input({leather_helmet: sprite}, [sprite, sheet]));
  assert.deepEqual(catalog.items.leather_helmet.paths, [sprite, sheet]);
  assert.deepEqual(catalog.items.leather_helmet.icons, [sprite]);
  assert.equal(catalog.items.leather_helmet.model, 'armor_helmet');
  assert.deepEqual(catalog.items.leather_helmet.bindings, {armor: [sheet]});
});
test('a card whose sheet is not in the inventory stays a plain sprite', () => {
  const catalog = compileCatalog(input({iron_helmet: ICON}, []));
  assert.deepEqual(catalog.items.iron_helmet.paths, [ICON]);
  assert.equal('model' in catalog.items.iron_helmet, false);
  assert.equal('bindings' in catalog.items.iron_helmet, false);
  assert.equal('iron_helmet' in (catalog.alsoCategories ?? {}), false);
});
