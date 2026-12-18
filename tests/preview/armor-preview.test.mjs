/* tests/preview/armor-preview.test.mjs - an armor card has a Model view with a switch per piece, a pose and back faces, and an Icon view; the resolver keeps the Icon as the item default. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileCatalog} from '../../catalog/build.mjs';
import {createModelLibrary} from '../../builder/registry.mjs';
import {createPreviewResolver} from '../../preview/resolver.mjs';
import {createPreviewControls} from '../../preview/controls-core.mjs';
import {TEXT} from '../../preview/labels-ui.mjs';
import {createThreeMock, meshesOf} from '../helpers/three-mock.mjs';
const HELMET = 'textures/items/iron_helmet', CHEST = 'textures/items/iron_chestplate', OUTER = 'textures/models/armor/iron_1', INNER = 'textures/models/armor/iron_2';
function setup() {
  const existing = {};
  for (const path of ['textures/blocks/stone', 'textures/items/stone_icon', 'textures/items/apple', HELMET, CHEST, OUTER, INNER]) existing[path] = 1;
  const catalog = compileCatalog({
    blocks: {stone: {textures: 'stone'}},
    terrain: {stone: {textures: 'textures/blocks/stone'}},
    existing,
    models: {stone: {model: 'cube'}},
    items: {stone_icon: {textures: 'textures/items/stone_icon'}},
    icons: {stone: ['stone_icon']},
    inventory: {apple: 'textures/items/apple', iron_chestplate: CHEST, iron_helmet: HELMET}
  });
  const Three = createThreeMock(), registry = createModelLibrary(Three);
  return {catalog, Three, resolve: createPreviewResolver(catalog, registry, Three), controls: createPreviewControls(TEXT)};
}
const MODEL = {id: 'iron_armor', kind: 'item', view: 'model', slot: OUTER};
function mats() {
  return {[OUTER]: {}, [INNER]: {}};
}
test('an armor card resolves in the Model view on its sheets when asked', () => {
  const {resolve, Three} = setup(), plan = resolve(MODEL);
  assert.equal(plan.object.kind, 'item');
  assert.equal(plan.object.id, 'iron_armor');
  assert.equal(plan.model, 'armor');
  assert.equal(plan.mode, 'volume');
  assert.equal(plan.slot, OUTER);
  assert.deepEqual(plan.paths, [HELMET, CHEST, OUTER, INNER]);
  assert.deepEqual(plan.bindings, {outer: OUTER, inner: INNER});
  const group = new Three.Group();
  plan.build({group, mats: mats()});
  assert.equal(meshesOf(group).length, 10);
});
test('a piece name opens the same card', () => {
  const {resolve} = setup(), plan = resolve({id: 'iron_helmet', kind: 'item', view: 'model', slot: OUTER});
  assert.equal(plan.object.id, 'iron_armor');
  assert.equal(plan.model, 'armor');
});
test('without a view the resolver keeps an item card as an Icon on its first icon', () => {
  const {resolve} = setup(), plan = resolve({id: 'iron_armor', kind: 'item'});
  assert.equal(plan.model, 'sprite');
  assert.equal(plan.slot, HELMET);
});
test('the Icon view of an armor card is the flat sprite on the icon', () => {
  const {resolve} = setup(), plan = resolve({id: 'iron_armor', kind: 'item', view: 'sprite', slot: CHEST});
  assert.equal(plan.model, 'sprite');
  assert.equal(plan.mode, 'sprite');
  assert.equal(plan.slot, CHEST);
});
test('a plain item card offers no display menu', () => {
  const {resolve, controls, catalog} = setup(), plan = resolve({id: 'apple', kind: 'item'});
  assert.equal(plan.model, 'sprite');
  assert.equal(plan.slot, 'textures/items/apple');
  assert.equal(controls.previewMenuSpec(catalog, plan).schema, null);
});
test('an armor card offers Display, one switch per piece, a pose and back faces', () => {
  const {resolve, controls, catalog} = setup();
  const model = controls.previewMenuSpec(catalog, resolve(MODEL));
  assert.deepEqual(model.schema.map(field => field.key), ['view', 'helmet', 'chestplate', 'leggings', 'boots', 'pose', 'backfaces']);
  assert.deepEqual(model.state, {helmet: true, chestplate: true, leggings: true, boots: true, pose: 'standing', backfaces: false, view: 'model'});
  const head = model.schema.find(field => field.key === 'helmet');
  assert.deepEqual(head.label, ['Head', 'Голова']);
  assert.deepEqual(head.values, [{value: false, label: ['None', 'Нет']}, {value: true, label: ['Helmet', 'Шлем']}]);
  assert.deepEqual(model.schema.find(field => field.key === 'boots').label, ['Feet', 'Ступни']);
  const pose = model.schema.find(field => field.key === 'pose');
  assert.deepEqual(pose.label, ['Pose', 'Поза']);
  assert.deepEqual(pose.values, [{value: 'standing', label: ['Standing', 'Стоя']}, {value: 'running', label: ['Running', 'Бег']}]);
  const back = model.schema.find(field => field.key === 'backfaces');
  assert.deepEqual(back.label, ['Back faces', 'Обратные грани']);
  assert.deepEqual(back.values, [{value: false, label: ['Hidden', 'Скрыты']}, {value: true, label: ['Shown', 'Видны']}]);
  const icon = controls.previewMenuSpec(catalog, resolve({id: 'iron_armor', kind: 'item', view: 'sprite'}));
  assert.deepEqual(icon.schema.map(field => field.key), ['view']);
  assert.deepEqual(icon.state, {view: 'sprite'});
});
test('switching a piece off in the menu removes its cubes from the model', () => {
  const {resolve, controls, Three} = setup(), plan = resolve(MODEL);
  const selection = controls.previewControlSelection(plan, {helmet: false, texture: OUTER, view: 'model'});
  const next = resolve({id: 'iron_armor', kind: 'item', ...selection});
  assert.equal(next.state.helmet, false);
  const group = new Three.Group();
  next.build({group, mats: mats()});
  assert.equal(meshesOf(group).length, 8);
});
test('choosing the running pose in the menu turns the limbs and keeps every cube', () => {
  const {resolve, controls, Three} = setup(), plan = resolve(MODEL);
  const selection = controls.previewControlSelection(plan, {pose: 'running', texture: OUTER, view: 'model'});
  const next = resolve({id: 'iron_armor', kind: 'item', ...selection});
  assert.equal(next.state.pose, 'running');
  const group = new Three.Group();
  next.build({group, mats: mats()});
  assert.equal(meshesOf(group).length, 10);
  assert.equal(group.children.filter(child => Array.isArray(child.children) && child.children.length && child.rotation.x !== 0).length, 6);
  assert.throws(() => resolve({id: 'iron_armor', kind: 'item', view: 'model', slot: OUTER, state: {pose: 'walking'}}).build({group: new Three.Group(), mats: mats()}), /Invalid armor pose/);
});
test('choosing back faces in the menu draws both sides of the sheets', () => {
  const {resolve, controls, Three} = setup(), plan = resolve(MODEL);
  const selection = controls.previewControlSelection(plan, {backfaces: true, texture: OUTER, view: 'model'});
  const next = resolve({id: 'iron_armor', kind: 'item', ...selection});
  assert.equal(next.state.backfaces, true);
  const sheets = mats();
  next.build({group: new Three.Group(), mats: sheets});
  assert.equal(sheets[OUTER].side, Three.DoubleSide);
  const plain = mats();
  plan.build({group: new Three.Group(), mats: plain});
  assert.equal(plain[OUTER].side, undefined);
});
test('a block card keeps its Block label', () => {
  const {resolve, controls, catalog} = setup(), plan = resolve({id: 'stone'});
  const menu = controls.previewMenuSpec(catalog, plan);
  assert.deepEqual(menu.schema[0].values[0].label, ['Block', 'Блок']);
});
