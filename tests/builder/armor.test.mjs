/* tests/builder/armor.test.mjs - worn-armor and elytra model builders. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createThreeMock, meshesOf} from '../helpers/three-mock.mjs';
import {createArmorModels} from '../../builder/armor.mjs';
const SHEET = 'textures/models/armor/iron_1';
function build(id, bindings = {armor: SHEET}) {
  const Three = createThreeMock(), model = createArmorModels(Three).find(entry => entry.id === id), group = new Three.Group(), material = {};
  model.build({cur: id, bindings, mats: {[SHEET]: material}, group});
  return {meshes: meshesOf(group), material};
}
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' is not ' + expected);
}
test('four armor pieces and the elytra are registered as volume models', () => {
  const models = createArmorModels(createThreeMock());
  assert.deepEqual(models.map(model => model.id), ['armor_helmet', 'armor_chestplate', 'armor_leggings', 'armor_boots', 'armor_elytra']);
  assert.ok(models.every(model => model.mode === 'volume' && model.scale > 0 && typeof model.build === 'function'));
});
test('each piece builds only the bones its geometry keeps, on the one sheet', () => {
  for (const [id, count] of [['armor_helmet', 2], ['armor_chestplate', 3], ['armor_leggings', 3], ['armor_boots', 2], ['armor_elytra', 2]]) {
    const {meshes, material} = build(id);
    assert.equal(meshes.length, count, id);
    assert.ok(meshes.every(mesh => mesh.material === material), id);
  }
});
test('inflation grows each cube around its Mojang box', () => {
  const helmet = build('armor_helmet').meshes;
  helmet[0].geometry.size.forEach(value => near(value, 10 / 16));
  helmet[1].geometry.size.forEach(value => near(value, 11 / 16));
  near(helmet[0].position.y, 12 / 16);
  const chest = build('armor_chestplate').meshes;
  [10.02, 14.02, 6.02].forEach((value, index) => near(chest[0].geometry.size[index], value / 16));
  [6, 14, 6].forEach((value, index) => near(chest[1].geometry.size[index], value / 16));
  near(chest[1].position.x, -6 / 16);near(chest[2].position.x, 6 / 16);
  const legs = build('armor_leggings').meshes;
  [9, 13, 5].forEach((value, index) => near(legs[0].geometry.size[index], value / 16));
  [4.98, 12.98, 4.98].forEach((value, index) => near(legs[1].geometry.size[index], value / 16));
});
test('every UV stays inside the 64x32 sheet and the left limb is mirrored', () => {
  for (const id of ['armor_helmet', 'armor_chestplate', 'armor_leggings', 'armor_boots', 'armor_elytra']) {
    for (const mesh of build(id).meshes) for (const [u, v] of mesh.geometry.rows) {
      assert.ok(u >= -1e-9 && u <= 1 + 1e-9 && v >= -1e-9 && v <= 1 + 1e-9, id + ' UV ' + u + ',' + v);
    }
  }
  const chest = build('armor_chestplate').meshes;
  assert.notDeepEqual(chest[1].geometry.rows, chest[2].geometry.rows);
});
test('the elytra is two uninflated 10x20x2 wings side by side, the right one mirrored', () => {
  const [left, right] = build('armor_elytra').meshes;
  for (const wing of [left, right]) [10, 20, 2].forEach((value, index) => near(wing.geometry.size[index], value / 16));
  near(left.position.x, -5 / 16);near(right.position.x, 5 / 16);
  near(left.position.y, -6 / 16);near(right.position.y, -6 / 16);
  near(left.position.z, 1 / 16);near(right.position.z, 1 / 16);
  assert.notDeepEqual(left.geometry.rows, right.geometry.rows);
});
test('a missing sheet binding is an error and leaves no mesh behind', () => {
  const Three = createThreeMock(), model = createArmorModels(Three).find(entry => entry.id === 'armor_helmet'), group = new Three.Group();
  assert.throws(() => model.build({cur: 'armor_helmet', bindings: {}, mats: {}, group}), /Missing armor binding: armor/);
  assert.equal(group.children.length, 0);
});
