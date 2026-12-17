/* tests/builder/cutout.test.mjs - a cutout model (worn armor) draws every pixel with alpha above 0 solid and never blends. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createModelRegistry, createModelLibrary} from '../../builder/registry.mjs';
import {createModelMaterials} from '../../builder/core.mjs';
import {createThreeMock} from '../helpers/three-mock.mjs';
const SHEET = 'textures/models/armor/leather_1';
function three() {
  const Three = createThreeMock();
  Three.MeshBasicMaterial = class {constructor(options) {Object.assign(this, options);this.isMeshBasicMaterial = true;}dispose() {}};
  Three.MeshLambertMaterial = class {constructor(options) {Object.assign(this, options);this.isMeshLambertMaterial = true;}dispose() {}};
  return Three;
}
const texture = semi => ({isTexture: true, userData: {semi}});
test('the armor model declares a cutout, the elytra does not', () => {
  const library = createModelLibrary(three());
  assert.equal(library.get('armor').cutout, true);
  assert.equal(library.get('armor_elytra').cutout, undefined);
  assert.equal(library.get('cube').cutout, undefined);
});
test('a cutout descriptor must be a boolean', () => {
  assert.throws(() => createModelRegistry().register([{id: 'odd', build() {}, cutout: 'yes'}]), /Invalid model cutout policy/);
  assert.equal(createModelRegistry().register([{id: 'fine', build() {}, cutout: false}]), undefined);
});
test('a cutout sheet is solid with an alpha test that drops only alpha 0, whether or not it has partly transparent pixels', () => {
  const Three = three();
  for (const semi of [true, false]) {
    const materials = createModelMaterials(Three, {mode: 'volume', cutout: true}, {outer: SHEET}, {[SHEET]: texture(semi)});
    const material = materials.mats[SHEET];
    assert.equal(material.transparent, false);
    assert.equal(material.depthWrite, true);
    assert.ok(material.alphaTest > 0 && material.alphaTest < 1 / 255);
    materials.dispose();
  }
});
test('updating a cutout material from a changed texture keeps the cutout policy', () => {
  const Three = three(), materials = createModelMaterials(Three, {mode: 'volume', cutout: true}, {outer: SHEET}, {[SHEET]: texture(false)});
  materials.update({[SHEET]: texture(true)});
  assert.equal(materials.mats[SHEET].transparent, false);
  assert.equal(materials.mats[SHEET].depthWrite, true);
  materials.dispose();
});
test('without a cutout a sheet with partly transparent pixels is still blended', () => {
  const Three = three(), materials = createModelMaterials(Three, {mode: 'volume'}, {outer: SHEET}, {[SHEET]: texture(true)});
  assert.equal(materials.mats[SHEET].transparent, true);
  assert.equal(materials.mats[SHEET].alphaTest, 0);
  assert.equal(materials.mats[SHEET].depthWrite, false);
  materials.dispose();
  assert.throws(() => createModelMaterials(Three, {mode: 'volume', cutout: 1}, {outer: SHEET}, {[SHEET]: texture(true)}), /Invalid model cutout policy/);
});
