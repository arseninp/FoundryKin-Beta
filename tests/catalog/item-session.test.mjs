/* tests/catalog/item-session.test.mjs - the editor selection, reopen, info and search for item cards. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogAccess} from '../../catalog/lookup.mjs';
import {compiledFamilyPaths, compiledInfo, compiledReopen, compiledSearchIds, compiledSelection} from '../../editor/session.mjs';
function runtime(resolve) {
  const catalog = {
    schema: 1,
    records: {stone: {id: 'stone', paths: ['textures/blocks/stone']}},
    items: {apple: {id: 'apple', kind: 'sprite', paths: ['textures/items/apple'], variants: ['textures/items/apple']}},
    cards: ['apple', 'stone'],
    aliases: {},
    families: {},
    stateRoutes: {},
    stateGroups: {},
    resources: {'textures/items/apple': [{kind: 'item', id: 'apple'}], 'textures/blocks/stone': [{kind: 'block', id: 'stone'}]},
    kinds: {apple: 'item'},
    itemAliases: {eaten_apple: 'apple', stone_item: 'stone'}
  };
  return {catalog, access: createCatalogAccess(catalog), resolve};
}
test('an item card owns the files of its item record', () => {
  assert.deepEqual(compiledFamilyPaths(runtime(), 'apple'), ['textures/items/apple']);
  assert.deepEqual(compiledFamilyPaths(runtime(), 'stone'), ['textures/blocks/stone']);
});
test('an item card has its own info', () => {
  assert.deepEqual(compiledInfo(runtime(), 'apple'), {id: 'apple', files: ['textures/items/apple'], shared: [], forms: [], note: '', kind: 'shape'});
});
test('search finds an item card by its id and by an item alias', () => {
  const live = runtime();
  assert.deepEqual(compiledSearchIds(live, 'apple'), ['apple']);
  assert.deepEqual(compiledSearchIds(live, 'eaten'), ['apple']);
  assert.deepEqual(compiledSearchIds(live, 'stone_item'), ['stone']);
});
test('search finds a card by the name of a file it owns', () => {
  const live = runtime();
  live.catalog.resources['textures/items/dye_powder_black.png'] = [{kind: 'item', id: 'apple'}];
  assert.deepEqual(compiledSearchIds(live, 'dye_powder'), ['apple']);
  assert.deepEqual(compiledSearchIds(live, 'Dye Powder'), ['apple']);
  assert.deepEqual(compiledSearchIds(live, 'items/dye_powder'), ['apple']);
  assert.deepEqual(compiledSearchIds(live, 'blocks/sto'), ['stone']);
  assert.deepEqual(compiledSearchIds(live, 'dye_powder_white'), []);
  assert.deepEqual(compiledSearchIds(live, 'textures'), []);
});
test('a saved item file reopens its item card; a file nobody owns stays missing', () => {
  const live = runtime();
  assert.equal(compiledReopen(live, 'textures/items/apple').object.id, 'apple');
  assert.equal(compiledReopen(live, 'textures/items/apple', 'apple').object.id, 'apple');
  assert.equal(compiledReopen(live, 'textures/blocks/stone').object.id, 'stone');
  assert.equal(compiledReopen(live, 'textures/items/pear').status, 'missing');
});
test('selecting an item card asks the resolver for kind item and edits its file', () => {
  let seen = null;
  const live = runtime(request => {
    seen = request;
    return {object: {kind: 'item', id: 'apple', card: 'apple', form: null}, slot: 'textures/items/apple', paths: ['textures/items/apple'], modelResourcePaths: ['textures/items/apple'], mode: 'sprite'};
  });
  const selection = compiledSelection(live, {id: 'apple'});
  assert.equal(seen.kind, 'item');
  assert.equal(selection.sourceId, 'apple');
  assert.deepEqual([...selection.editable], ['textures/items/apple']);
  assert.equal(selection.resourceGroups, null);
});
test('selecting a block does not change its request', () => {
  let seen = null;
  const live = runtime(request => {
    seen = request;
    return {object: {kind: 'block', id: 'stone', card: 'stone', form: 'native'}, slot: 'textures/blocks/stone', paths: ['textures/blocks/stone'], modelResourcePaths: ['textures/blocks/stone'], mode: 'volume'};
  });
  compiledSelection(live, {id: 'stone'});
  assert.deepEqual(seen, {id: 'stone'});
});
