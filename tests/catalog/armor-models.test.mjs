/* tests/catalog/armor-models.test.mjs - one armor card per material, the turtle helmet and the elytra own their model sheets. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileCatalog} from '../../catalog/build.mjs';
import {armorMember, armorSheets, elytraSheet} from '../../catalog/rules-armor.mjs';
const ITEMS = 'textures/items/', ARMOR = 'textures/models/armor/';
const HELMET = ITEMS + 'iron_helmet', CHEST = ITEMS + 'iron_chestplate', LEGS = ITEMS + 'iron_leggings', BOOTS = ITEMS + 'iron_boots', OUTER = ARMOR + 'iron_1', INNER = ARMOR + 'iron_2';
function input(inventory, files, atlas = {}) {
  const existing = {};
  for (const path of ['textures/blocks/stone', ITEMS + 'stone_icon', ITEMS + 'apple', ...files]) existing[path] = 1;
  return {
    blocks: {stone: {textures: 'stone'}},
    terrain: {stone: {textures: 'textures/blocks/stone'}},
    existing,
    models: {stone: {model: 'cube'}},
    items: {stone_icon: {textures: ITEMS + 'stone_icon'}, ...atlas},
    icons: {stone: ['stone_icon']},
    inventory
  };
}
const IRON = {apple: ITEMS + 'apple', iron_boots: BOOTS, iron_chestplate: CHEST, iron_helmet: HELMET, iron_leggings: LEGS};
const IRON_FILES = [HELMET, CHEST, LEGS, BOOTS, OUTER, INNER];
test('the rule table names the card, the piece and the sheet of each armor item', () => {
  assert.deepEqual(armorMember('iron_helmet'), {set: 'iron_armor', piece: 'helmet', sheet: 'iron', layers: 2});
  assert.deepEqual(armorMember('iron_leggings'), {set: 'iron_armor', piece: 'leggings', sheet: 'iron', layers: 2});
  assert.deepEqual(armorMember('golden_boots'), {set: 'gold_armor', piece: 'boots', sheet: 'gold', layers: 2});
  assert.deepEqual(armorMember('chainmail_leggings'), {set: 'chain_armor', piece: 'leggings', sheet: 'chain', layers: 2});
  assert.deepEqual(armorMember('leather_helmet'), {set: 'leather_armor', piece: 'helmet', sheet: 'leather', layers: 2});
  assert.deepEqual(armorMember('turtle_helmet'), {set: 'turtle_helmet', piece: 'helmet', sheet: 'turtle', layers: 1});
  assert.deepEqual(armorSheets('iron'), {outer: OUTER, inner: INNER});
  assert.equal(elytraSheet('elytra'), ARMOR + 'elytra');
});
test('names that are not worn armor have no card rule', () => {
  for (const id of ['apple', 'iron_pickaxe', 'broken_elytra', 'helmet', 'leather', 'leather_horse_armor', 'elytra']) assert.equal(armorMember(id), null, id);
  assert.equal(elytraSheet('iron_helmet'), null);
});
test('the four pieces of a material are one card that owns the sprites and both sheets', () => {
  const catalog = compileCatalog(input(IRON, IRON_FILES));
  const card = catalog.items.iron_armor;
  assert.deepEqual(catalog.cards.filter(id => id.startsWith('iron_')), ['iron_armor']);
  assert.deepEqual(card.paths, [HELMET, CHEST, LEGS, BOOTS, OUTER, INNER]);
  assert.deepEqual(card.icons, [HELMET, CHEST, LEGS, BOOTS]);
  assert.equal(card.model, 'armor');
  assert.deepEqual(card.bindings, {outer: [OUTER], inner: [INNER]});
  assert.equal(Object.keys(card.bindings)[0], 'outer');
  assert.equal(catalog.kinds.iron_armor, 'item');
  assert.equal(catalog.category.iron_armor, 'items');
  assert.deepEqual(catalog.alsoCategories.iron_armor, ['models']);
  assert.equal('model' in catalog.items.apple, false);
  assert.equal('apple' in catalog.alsoCategories, false);
  assert.deepEqual(catalog.resources[OUTER], [{kind: 'item', id: 'iron_armor'}]);
  assert.deepEqual(catalog.resources[INNER], [{kind: 'item', id: 'iron_armor'}]);
});
test('the piece names open the card and are no cards or records of their own', () => {
  const catalog = compileCatalog(input(IRON, IRON_FILES, {iron_helmet: {textures: HELMET}}));
  for (const id of ['iron_helmet', 'iron_chestplate', 'iron_leggings', 'iron_boots']) {
    assert.equal(catalog.itemAliases[id], 'iron_armor', id);
    assert.equal(catalog.cards.includes(id), false, id);
    assert.equal(id in catalog.kinds, false, id);
    assert.equal(id in catalog.items, false, id);
  }
});
test('a card built from one piece still owns both sheets', () => {
  const catalog = compileCatalog(input({iron_helmet: HELMET}, [HELMET, OUTER, INNER]));
  assert.deepEqual(catalog.items.iron_armor.paths, [HELMET, OUTER, INNER]);
  assert.deepEqual(catalog.items.iron_armor.icons, [HELMET]);
  assert.equal(catalog.itemAliases.iron_helmet, 'iron_armor');
});
test('a material without an inner sheet binds only the outer sheet', () => {
  const catalog = compileCatalog(input({iron_helmet: HELMET}, [HELMET, OUTER]));
  assert.deepEqual(catalog.items.iron_armor.paths, [HELMET, OUTER]);
  assert.deepEqual(catalog.items.iron_armor.bindings, {outer: [OUTER]});
});
test('leather and chainmail follow their own sheet names', () => {
  const leather = compileCatalog(input({leather_helmet: ITEMS + 'leather_helmet'}, [ITEMS + 'leather_helmet', ARMOR + 'leather_1', ARMOR + 'leather_2']));
  assert.deepEqual(leather.items.leather_armor.bindings, {outer: [ARMOR + 'leather_1'], inner: [ARMOR + 'leather_2']});
  assert.equal(leather.itemAliases.leather_helmet, 'leather_armor');
  const chain = compileCatalog(input({chainmail_boots: ITEMS + 'chainmail_boots'}, [ITEMS + 'chainmail_boots', ARMOR + 'chain_1', ARMOR + 'chain_2']));
  assert.deepEqual(chain.items.chain_armor.bindings, {outer: [ARMOR + 'chain_1'], inner: [ARMOR + 'chain_2']});
  assert.equal(chain.itemAliases.chainmail_boots, 'chain_armor');
});
test('the turtle helmet keeps its own card on its one sheet', () => {
  const sprite = ITEMS + 'turtle_helmet', sheet = ARMOR + 'turtle_1';
  const catalog = compileCatalog(input({turtle_helmet: sprite}, [sprite, sheet]));
  assert.deepEqual(catalog.items.turtle_helmet.paths, [sprite, sheet]);
  assert.deepEqual(catalog.items.turtle_helmet.bindings, {outer: [sheet]});
  assert.equal(catalog.items.turtle_helmet.model, 'armor');
  assert.equal(catalog.cards.includes('turtle_helmet'), true);
  assert.equal('turtle_helmet' in (catalog.itemAliases ?? {}), false);
});
test('the elytra card lists its sprite first, then the elytra sheet', () => {
  const sprite = ITEMS + 'elytra', sheet = ARMOR + 'elytra';
  const catalog = compileCatalog(input({elytra: sprite}, [sprite, sheet]));
  assert.deepEqual(catalog.items.elytra.paths, [sprite, sheet]);
  assert.deepEqual(catalog.items.elytra.icons, [sprite]);
  assert.equal(catalog.items.elytra.model, 'armor_elytra');
  assert.deepEqual(catalog.items.elytra.bindings, {armor: [sheet]});
  assert.deepEqual(catalog.alsoCategories.elytra, ['models']);
});
test('pieces whose outer sheet is missing stay plain sprite cards', () => {
  const catalog = compileCatalog(input({iron_helmet: HELMET}, [HELMET]));
  assert.deepEqual(catalog.items.iron_helmet.paths, [HELMET]);
  assert.equal('model' in catalog.items.iron_helmet, false);
  assert.equal(catalog.cards.includes('iron_helmet'), true);
  assert.equal(catalog.cards.includes('iron_armor'), false);
  assert.equal('iron_helmet' in (catalog.alsoCategories ?? {}), false);
});
