/* tests/builder/armor.test.mjs - the worn armor set model and the elytra model. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createThreeMock, meshesOf} from '../helpers/three-mock.mjs';
import {createArmorModels} from '../../builder/armor.mjs';
const OUTER = 'textures/models/armor/iron_1', INNER = 'textures/models/armor/iron_2', WINGS = 'textures/models/armor/elytra';
function build(id, state = {}, bindings = {outer: OUTER, inner: INNER}) {
  const Three = createThreeMock(), model = createArmorModels(Three).find(entry => entry.id === id), group = new Three.Group(), mats = {[OUTER]: {}, [INNER]: {}, [WINGS]: {}};
  model.build({cur: id, bindings, state, mats, group});
  return {Three, meshes: meshesOf(group), mats};
}
const ONLY = piece => Object.fromEntries(['helmet', 'chestplate', 'leggings', 'boots'].map(name => [name, name === piece]));
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' is not ' + expected);
}
test('the armor set and the elytra are registered as volume models', () => {
  const models = createArmorModels(createThreeMock());
  assert.deepEqual(models.map(model => model.id), ['armor', 'armor_elytra']);
  assert.ok(models.every(model => model.mode === 'volume' && model.scale > 0 && typeof model.build === 'function'));
});
test('a full set draws ten cubes, the outer layer on helmet, chestplate and boots and the inner layer on the leggings', () => {
  const {meshes, mats} = build('armor');
  assert.equal(meshes.length, 10);
  assert.equal(meshes.filter(mesh => mesh.material === mats[OUTER]).length, 7);
  assert.equal(meshes.filter(mesh => mesh.material === mats[INNER]).length, 3);
});
test('a piece switched off leaves its cubes out, and with every piece off the whole set is drawn', () => {
  assert.equal(build('armor', {chestplate: false}).meshes.length, 7);
  assert.equal(build('armor', {helmet: false, leggings: false}).meshes.length, 5);
  assert.equal(build('armor', {helmet: false, chestplate: false, leggings: false, boots: false}).meshes.length, 10);
  assert.equal(build('armor', ONLY('helmet')).meshes.length, 2);
});
test('without an inner sheet the leggings are left out', () => {
  assert.equal(build('armor', {}, {outer: OUTER}).meshes.length, 7);
});
test('inflation grows each cube around its Mojang box', () => {
  const helmet = build('armor', ONLY('helmet')).meshes;
  helmet[0].geometry.size.forEach(value => near(value, 10 / 16));
  helmet[1].geometry.size.forEach(value => near(value, 11 / 16));
  near(helmet[0].position.y, 12 / 16);
  const chest = build('armor', ONLY('chestplate')).meshes;
  [10.02, 14.02, 6.02].forEach((value, index) => near(chest[0].geometry.size[index], value / 16));
  [6, 14, 6].forEach((value, index) => near(chest[1].geometry.size[index], value / 16));
  near(chest[1].position.x, -6 / 16);near(chest[2].position.x, 6 / 16);
  const legs = build('armor', ONLY('leggings')).meshes;
  [9, 13, 5].forEach((value, index) => near(legs[0].geometry.size[index], value / 16));
  [4.98, 12.98, 4.98].forEach((value, index) => near(legs[1].geometry.size[index], value / 16));
});
test('every UV stays inside the 64x32 sheet and the left limb is mirrored', () => {
  for (const {meshes} of [build('armor'), build('armor_elytra', {}, {armor: WINGS})]) {
    for (const mesh of meshes) for (const [u, v] of mesh.geometry.rows) {
      assert.ok(u >= -1e-9 && u <= 1 + 1e-9 && v >= -1e-9 && v <= 1 + 1e-9, 'UV ' + u + ',' + v);
    }
  }
  const chest = build('armor', ONLY('chestplate')).meshes;
  assert.notDeepEqual(chest[1].geometry.rows, chest[2].geometry.rows);
});
test('the materials of the drawn layers are double-sided, the others are untouched', () => {
  const full = build('armor');
  assert.equal(full.mats[OUTER].side, full.Three.DoubleSide);
  assert.equal(full.mats[INNER].side, full.Three.DoubleSide);
  const helmet = build('armor', ONLY('helmet'));
  assert.equal(helmet.mats[OUTER].side, helmet.Three.DoubleSide);
  assert.equal(helmet.mats[INNER].side, undefined);
});
test('the elytra is two uninflated 10x20x2 wings side by side, the right one mirrored, drawn on both sides', () => {
  const {meshes: [left, right], mats, Three} = build('armor_elytra', {}, {armor: WINGS});
  for (const wing of [left, right]) [10, 20, 2].forEach((value, index) => near(wing.geometry.size[index], value / 16));
  near(left.position.x, -5 / 16);near(right.position.x, 5 / 16);
  near(left.position.y, -6 / 16);near(right.position.y, -6 / 16);
  near(left.position.z, 1 / 16);near(right.position.z, 1 / 16);
  assert.notDeepEqual(left.geometry.rows, right.geometry.rows);
  assert.equal(mats[WINGS].side, Three.DoubleSide);
});
test('a missing sheet binding is an error and leaves no mesh behind', () => {
  const Three = createThreeMock(), [set, elytra] = createArmorModels(Three), group = new Three.Group();
  assert.throws(() => set.build({cur: 'armor', bindings: {}, state: {}, mats: {}, group}), /Missing armor binding: outer/);
  assert.throws(() => elytra.build({cur: 'armor_elytra', bindings: {}, mats: {}, group}), /Missing armor binding: armor/);
  assert.equal(group.children.length, 0);
});
