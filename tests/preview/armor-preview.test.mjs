/* tests/preview/armor-preview.test.mjs - an armor card has a Model view and an Icon view; the resolver keeps the Icon as the item default. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileCatalog} from '../../catalog/build.mjs';
import {createModelLibrary} from '../../builder/registry.mjs';
import {createPreviewResolver} from '../../preview/resolver.mjs';
import {createPreviewControls} from '../../preview/controls-core.mjs';
import {TEXT} from '../../preview/labels-ui.mjs';
import {createThreeMock, meshesOf} from '../helpers/three-mock.mjs';
const ICON = 'textures/items/iron_helmet', SHEET = 'textures/models/armor/iron_1';
function setup() {
  const existing = {};
  for (const path of ['textures/blocks/stone', 'textures/items/stone_icon', 'textures/items/apple', ICON, SHEET]) existing[path] = 1;
  const catalog = compileCatalog({
    blocks: {stone: {textures: 'stone'}},
    terrain: {stone: {textures: 'textures/blocks/stone'}},
    existing,
    models: {stone: {model: 'cube'}},
    items: {stone_icon: {textures: 'textures/items/stone_icon'}},
    icons: {stone: ['stone_icon']},
    inventory: {apple: 'textures/items/apple', iron_helmet: ICON}
  });
  const Three = createThreeMock(), registry = createModelLibrary(Three);
  return {catalog, Three, resolve: createPreviewResolver(catalog, registry, Three), controls: createPreviewControls(TEXT)};
}
const MODEL = {id: 'iron_helmet', kind: 'item', view: 'model', slot: SHEET};
test('an armor card resolves in the Model view on its model sheet when asked', () => {
  const {resolve, Three} = setup(), plan = resolve(MODEL);
  assert.equal(plan.object.kind, 'item');
  assert.equal(plan.model, 'armor_helmet');
  assert.equal(plan.mode, 'volume');
  assert.equal(plan.slot, SHEET);
  assert.deepEqual(plan.paths, [ICON, SHEET]);
  assert.deepEqual(plan.bindings, {armor: SHEET});
  const group = new Three.Group();
  plan.build({group, mats: {[SHEET]: {}}});
  assert.equal(meshesOf(group).length, 2);
});
test('without a view the resolver keeps an item card as an Icon on its icon', () => {
  const {resolve} = setup(), plan = resolve({id: 'iron_helmet', kind: 'item'});
  assert.equal(plan.model, 'sprite');
  assert.equal(plan.slot, ICON);
});
test('the Icon view of an armor card is the flat sprite on the icon', () => {
  const {resolve} = setup(), plan = resolve({id: 'iron_helmet', kind: 'item', view: 'sprite'});
  assert.equal(plan.model, 'sprite');
  assert.equal(plan.mode, 'sprite');
  assert.equal(plan.slot, ICON);
});
test('a plain item card offers no display menu', () => {
  const {resolve, controls, catalog} = setup(), plan = resolve({id: 'apple', kind: 'item'});
  assert.equal(plan.model, 'sprite');
  assert.equal(plan.slot, 'textures/items/apple');
  assert.equal(controls.previewMenuSpec(catalog, plan).schema, null);
});
test('an armor card offers Model and Icon in the display menu', () => {
  const {resolve, controls, catalog} = setup();
  const model = controls.previewMenuSpec(catalog, resolve(MODEL));
  assert.deepEqual(model.schema, [{key: 'view', label: ['Display', 'Вид'], values: [{value: 'model', label: ['Model', 'Модель']}, {value: 'sprite', label: ['Icon', 'Иконка']}]}]);
  assert.equal(model.state.view, 'model');
  const icon = controls.previewMenuSpec(catalog, resolve({id: 'iron_helmet', kind: 'item', view: 'sprite'}));
  assert.deepEqual(icon.schema.map(field => field.key), ['view']);
  assert.deepEqual(icon.state, {view: 'sprite'});
});
test('a block card keeps its Block label', () => {
  const {resolve, controls, catalog} = setup(), plan = resolve({id: 'stone'});
  const menu = controls.previewMenuSpec(catalog, plan);
  assert.deepEqual(menu.schema[0].values[0].label, ['Block', 'Блок']);
});
