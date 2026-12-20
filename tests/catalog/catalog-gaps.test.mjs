import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot} from '../../scripts/build-catalog-candidate.mjs';
const commit = '46ba6ea985fb5a92d79a9419198f10dda14c199d';
const ACTIVE = ['stone', 'grass_block', 'iron_chain', 'sea_lantern', 'trip_wire'];
const TERRAIN = {texture_data: {white: {textures: 'textures/blocks/white'}}};
const PATHS = ['resource_pack/textures/blocks/white.png'];
const registry = ids => ({data_items: ids.map(id => ({name: 'minecraft:' + id}))});
function definitions() {
  return {stone: {textures: 'white'}, grass: {textures: 'white'}, chain: {textures: 'white'}, seaLantern: {textures: 'white'}, tripWire: {textures: 'white'}};
}
test('a registry id with no definition and no rule stops the build and is named', () => {
  assert.throws(() => snapshot(definitions(), registry([...ACTIVE, 'new_block']), TERRAIN, PATHS, commit), /GAP_RULES: new_block/);
});
test('a registry id whose definition has no textures and no rule stops the build', () => {
  const defs = {...definitions(), fresh: {sound: 'grass'}};
  assert.throws(() => snapshot(defs, registry([...ACTIVE, 'fresh']), TERRAIN, PATHS, commit), /GAP_RULES: fresh/);
});
test('known gaps are counted by reason and only pending ones are listed', () => {
  const defs = {...definitions(), air: {}, straw_bed: {sound: 'straw_bed'}};
  const ids = [...ACTIVE, 'air', 'straw_bed', 'element_5', 'light_block_3', 'hard_light_gray_stained_glass_pane'];
  const data = snapshot(defs, registry(ids), TERRAIN, PATHS, commit);
  const by = Object.fromEntries(data.report.gaps.map(row => [row.reason, row]));
  assert.deepEqual(by['education-edition'], {reason: 'education-edition', count: 2});
  assert.deepEqual(by['engine-internal'], {reason: 'engine-internal', count: 2});
  assert.deepEqual(by.pending, {reason: 'pending', count: 1, ids: ['straw_bed']});
  assert.equal(data.blocks.straw_bed, undefined);
});
test('a build with no gaps reports every reason with a zero count', () => {
  const data = snapshot(definitions(), registry(ACTIVE), TERRAIN, PATHS, commit);
  assert.deepEqual(data.report.gaps.map(row => row.count), [0, 0, 0]);
  assert.deepEqual(data.report.gaps[2].ids, []);
});
