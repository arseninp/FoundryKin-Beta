/* tests/editor/armor-icon.test.mjs - the Icon view of an armor card draws its icon and edits the texture the request names. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileCatalog} from '../../catalog/build.mjs';
import {createCatalogAccess} from '../../catalog/lookup.mjs';
import {createModelLibrary} from '../../builder/registry.mjs';
import {createPreviewResolver} from '../../preview/resolver.mjs';
import {compiledSelection} from '../../editor/session.mjs';
import {createThreeMock} from '../helpers/three-mock.mjs';
const ICON = 'textures/items/iron_helmet', OUTER = 'textures/models/armor/iron_1', INNER = 'textures/models/armor/iron_2';
function runtime() {
  const existing = {};
  for (const path of ['textures/blocks/stone', 'textures/items/stone_icon', ICON, OUTER, INNER]) existing[path] = 1;
  const catalog = compileCatalog({
    blocks: {stone: {textures: 'stone'}},
    terrain: {stone: {textures: 'textures/blocks/stone'}},
    existing,
    models: {stone: {model: 'cube'}},
    items: {stone_icon: {textures: 'textures/items/stone_icon'}},
    icons: {stone: ['stone_icon']},
    inventory: {iron_helmet: ICON}
  });
  const Three = createThreeMock();
  return {catalog, access: createCatalogAccess(catalog), resolve: createPreviewResolver(catalog, createModelLibrary(Three), Three)};
}
test('an armor card opens in the Model view on its outer sheet, from the card or from a piece name', () => {
  for (const id of ['iron_armor', 'iron_helmet']) {
    const selection = compiledSelection(runtime(), {id});
    assert.equal(selection.plan.object.id, 'iron_armor');
    assert.equal(selection.plan.model, 'armor');
    assert.equal(selection.plan.slot, OUTER);
    assert.deepEqual([...selection.required].sort(), [INNER, OUTER].sort());
    assert.deepEqual([...selection.owned], [ICON, INNER, OUTER].sort());
  }
});
test('the Icon view draws the icon while the edited texture stays the requested one', () => {
  const selection = compiledSelection(runtime(), {id: 'iron_armor', view: 'sprite', slot: OUTER});
  assert.equal(selection.plan.model, 'sprite');
  assert.equal(selection.plan.slot, OUTER);
  assert.deepEqual([...selection.plan.modelResourcePaths], [ICON]);
  assert.deepEqual([...selection.required].sort(), [ICON, OUTER].sort());
  assert.deepEqual([...selection.borrowed], []);
});
test('the Icon view on the icon itself edits the icon', () => {
  const selection = compiledSelection(runtime(), {id: 'iron_armor', view: 'sprite', slot: ICON});
  assert.equal(selection.plan.model, 'sprite');
  assert.equal(selection.plan.slot, ICON);
});
