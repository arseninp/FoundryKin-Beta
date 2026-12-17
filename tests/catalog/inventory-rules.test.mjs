/* tests/catalog/inventory-rules.test.mjs - which item atlas files become cards. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {inventoryCards} from '../../catalog/rules-inventory.mjs';
const registry = names => ({data_items: names.map(name => ({name: 'minecraft:' + name}))});
const atlas = names => Object.fromEntries(names.map(name => [name, {textures: 'textures/items/' + name}]));
function run({items, blocks = [], files, icons = []}) {
  return inventoryCards({items: registry(items), blocks: registry(blocks), atlas: atlas(files), iconFiles: new Set(icons.map(name => 'textures/items/' + name))});
}
test('an item gets a card named after its registry id', () => {
  const result = run({items: ['apple', 'golden_axe'], files: ['apple', 'gold_axe']});
  assert.deepEqual(result.inventory, {apple: 'textures/items/apple', golden_axe: 'textures/items/gold_axe'});
});
test('two registry ids with one file make one card and one alias', () => {
  const result = run({items: ['golden_apple', 'enchanted_golden_apple'], files: ['apple_golden']});
  assert.deepEqual(result.inventory, {golden_apple: 'textures/items/apple_golden'});
  assert.deepEqual(result.aliases, {enchanted_golden_apple: 'golden_apple'});
});
test('spawn eggs and bundle states are left out with a reason', () => {
  const result = run({items: ['cow_spawn_egg', 'apple'], files: ['apple', 'egg_cow', 'bundle_open_front']});
  assert.deepEqual(Object.keys(result.inventory), ['apple']);
  assert.ok(result.excluded.some(row => row.id === 'cow_spawn_egg'));
  assert.ok(result.excluded.some(row => row.id === 'egg_cow'));
  assert.ok(result.excluded.some(row => row.id === 'bundle_open_front'));
});
test('an item named like a block gets its own card only when a collision id is set', () => {
  const result = run({items: ['wheat', 'cake'], blocks: ['wheat', 'cake'], files: ['wheat', 'cake'], icons: ['cake']});
  assert.deepEqual(result.inventory, {wheat_item: 'textures/items/wheat'});
});
test('an item whose file a block shows stays in the table', () => {
  const result = run({items: ['oak_sign'], files: ['sign'], icons: ['sign']});
  assert.deepEqual(result.inventory, {oak_sign: 'textures/items/sign'});
  assert.deepEqual(result.shown, [{id: 'oak_sign', path: 'textures/items/sign'}]);
});
test('potion and arrow variants become cards named after the file', () => {
  const result = run({items: ['potion'], files: ['potion_bottle_drinkable', 'potion_bottle_heal', 'tipped_arrow_poison']});
  assert.deepEqual(Object.keys(result.inventory), ['potion', 'potion_bottle_heal', 'tipped_arrow_poison']);
});
test('a capital letter in a variant file name becomes snake_case in the card id', () => {
  const result = run({items: [], files: ['potion_bottle_damageBoost', 'potion_bottle_lingering_nightVision']});
  assert.deepEqual(Object.keys(result.inventory), ['potion_bottle_damage_boost', 'potion_bottle_lingering_night_vision']);
  assert.equal(result.inventory.potion_bottle_damage_boost, 'textures/items/potion_bottle_damageBoost');
});
test('a file nobody classified is an error', () => {
  assert.throws(() => run({items: ['apple'], files: ['apple', 'mystery']}), /Unclassified item file: textures\/items\/mystery/);
});
test('a registry entry without a file is an error', () => {
  assert.throws(() => run({items: ['apple', 'pear'], files: ['apple']}), /No item file for: pear/);
});
