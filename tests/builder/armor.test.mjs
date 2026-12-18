/* tests/builder/armor.test.mjs - the worn armor set model and the elytra model. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createThreeMock, meshesOf} from '../helpers/three-mock.mjs';
import {createArmorModels} from '../../builder/armor.mjs';
const OUTER = 'textures/models/armor/iron_1', INNER = 'textures/models/armor/iron_2', WINGS = 'textures/models/armor/elytra';
function build(id, state = {}, bindings = {outer: OUTER, inner: INNER}) {
  const Three = createThreeMock(), model = createArmorModels(Three).find(entry => entry.id === id), group = new Three.Group(), mats = {[OUTER]: {}, [INNER]: {}, [WINGS]: {}};
  model.build({cur: id, bindings, state, mats, group});
  return {Three, group, meshes: meshesOf(group), mats};
}
const ONLY = piece => Object.fromEntries(['helmet', 'chestplate', 'leggings', 'boots'].map(name => [name, name === piece]));
const turned = group => group.children.filter(child => Array.isArray(child.children) && child.children.length && child.rotation.x !== 0);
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
  [4.96, 12.96, 4.96].forEach((value, index) => near(legs[1].geometry.size[index], value / 16));
  [4.98, 12.98, 4.98].forEach((value, index) => near(legs[2].geometry.size[index], value / 16));
});
test('the two legs never have a face in the plane of a face of the other leg, and the left one is the larger', () => {
  for (const piece of ['leggings', 'boots']) {
    const [right, left] = build('armor', ONLY(piece)).meshes.slice(piece === 'leggings' ? 1 : 0);
    assert.ok(right.position.x < 0 && left.position.x > 0, piece);
    [0, 1, 2].forEach(axis => assert.ok(left.geometry.size[axis] > right.geometry.size[axis], piece + ' axis ' + axis));
  }
  const [right, left] = build('armor', ONLY('boots')).meshes;
  [6, 14, 6].forEach((value, index) => near(right.geometry.size[index], value / 16));
  [6.02, 14.02, 6.02].forEach((value, index) => near(left.geometry.size[index], value / 16));
});
test('every UV stays inside the 64x32 sheet and the left limb is mirrored', () => {
  for (const {meshes} of [build('armor'), build('armor', {pose: 'running'}), build('armor_elytra', {}, {armor: WINGS})]) {
    for (const mesh of meshes) for (const [u, v] of mesh.geometry.rows) {
      assert.ok(u >= -1e-9 && u <= 1 + 1e-9 && v >= -1e-9 && v <= 1 + 1e-9, 'UV ' + u + ',' + v);
    }
  }
  const chest = build('armor', ONLY('chestplate')).meshes;
  assert.notDeepEqual(chest[1].geometry.rows, chest[2].geometry.rows);
});
test('every mesh gets its own render order in draw order, so the overlapping legs keep one winner', () => {
  const {meshes} = build('armor');
  const orders = meshes.map(mesh => mesh.renderOrder);
  assert.ok(orders.every(order => Number.isInteger(order)));
  assert.equal(new Set(orders).size, orders.length);
  const [right, left] = build('armor', ONLY('boots')).meshes;
  assert.ok(right.position.x < 0 && left.position.x > 0);
  assert.ok(right.renderOrder < left.renderOrder);
});
test('the armor is one-sided by default, as in the game, and two-sided when back faces are switched on', () => {
  const plain = build('armor');
  assert.equal(plain.mats[OUTER].side, undefined);
  assert.equal(plain.mats[INNER].side, undefined);
  assert.equal(build('armor', {backfaces: false}).mats[OUTER].side, undefined);
  const full = build('armor', {backfaces: true});
  assert.equal(full.mats[OUTER].side, full.Three.DoubleSide);
  assert.equal(full.mats[INNER].side, full.Three.DoubleSide);
  const helmet = build('armor', {...ONLY('helmet'), backfaces: true});
  assert.equal(helmet.mats[OUTER].side, helmet.Three.DoubleSide);
  assert.equal(helmet.mats[INNER].side, undefined);
});
test('a back faces value that is not a boolean is an error and leaves no mesh behind', () => {
  const Three = createThreeMock(), [set] = createArmorModels(Three), group = new Three.Group();
  for (const backfaces of ['yes', 1, null, {}]) assert.throws(() => set.build({cur: 'armor', bindings: {outer: OUTER, inner: INNER}, state: {backfaces}, mats: {[OUTER]: {}, [INNER]: {}}, group}), /Invalid armor back faces/);
  assert.equal(group.children.length, 0);
});
test('standing turns no bone, running turns the arms and legs about their pivots in opposite senses', () => {
  assert.equal(turned(build('armor').group).length, 0);
  assert.equal(turned(build('armor', {pose: 'standing'}).group).length, 0);
  const stride = 40 * Math.PI / 180;
  const running = build('armor', {pose: 'running'});
  assert.equal(running.meshes.length, 10);
  const angles = turned(running.group).map(group => group.rotation.x).sort((a, b) => a - b);
  [-1.4 * stride, -1.4 * stride, -stride, stride, 1.4 * stride, 1.4 * stride].forEach((value, index) => near(angles[index], value));
  const boots = turned(build('armor', {...ONLY('boots'), pose: 'running'}).group);
  assert.equal(boots.length, 2);
  near(boots[0].rotation.x, 1.4 * stride);near(boots[1].rotation.x, -1.4 * stride);
  near(boots[0].position.x, (6.1 - 8) / 16);near(boots[1].position.x, (9.9 - 8) / 16);
  near(boots[0].position.y, (4 - 8) / 16);
  assert.equal(turned(build('armor', {...ONLY('helmet'), pose: 'running'}).group).length, 0);
});
test('an unknown pose is an error and leaves no mesh behind', () => {
  const Three = createThreeMock(), [set] = createArmorModels(Three), group = new Three.Group();
  for (const pose of ['walking', 1, null, {}]) assert.throws(() => set.build({cur: 'armor', bindings: {outer: OUTER, inner: INNER}, state: {pose}, mats: {[OUTER]: {}, [INNER]: {}}, group}), /Invalid armor pose/);
  assert.equal(group.children.length, 0);
});
test('the elytra is two uninflated 10x20x2 wings side by side, the right one mirrored, drawn on both sides', () => {
  const {meshes: [left, right], mats, Three} = build('armor_elytra', {}, {armor: WINGS});
  for (const wing of [left, right]) [10, 20, 2].forEach((value, index) => near(wing.geometry.size[index], value / 16));
  near(left.position.x, -5 / 16);near(right.position.x, 5 / 16);
  near(left.position.y, -6 / 16);near(right.position.y, -6 / 16);
  near(left.position.z, 1 / 16);near(right.position.z, 1 / 16);
  assert.notDeepEqual(left.geometry.rows, right.geometry.rows);
  assert.equal(mats[WINGS].side, Three.DoubleSide);
  assert.ok(left.renderOrder < right.renderOrder);
});
test('a missing sheet binding is an error and leaves no mesh behind', () => {
  const Three = createThreeMock(), [set, elytra] = createArmorModels(Three), group = new Three.Group();
  assert.throws(() => set.build({cur: 'armor', bindings: {}, state: {}, mats: {}, group}), /Missing armor binding: outer/);
  assert.throws(() => elytra.build({cur: 'armor_elytra', bindings: {}, mats: {}, group}), /Missing armor binding: armor/);
  assert.equal(group.children.length, 0);
});
