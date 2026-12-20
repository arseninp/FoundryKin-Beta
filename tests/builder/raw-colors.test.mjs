/* tests/builder/raw-colors.test.mjs - the true colour under a pixel with a small alpha is put back into the model texture. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createModelTextures, rememberRawColors} from '../../builder/core.mjs';
class DataTexture {
  constructor(data, width, height) {this.image = {data, width, height};this.isTexture = true;this.userData = {};}
  dispose() {}
}
const Three = {DataTexture, RGBAFormat: 1, NearestFilter: 2};
const canvas = (w, h, rgba) => ({width: w, height: h, getContext: () => ({getImageData: () => ({data: new Uint8ClampedArray(rgba)})})});
const upload = (path, w, h, rgba) => createModelTextures(Three, [path], {[path]: canvas(w, h, rgba)}).textures[path];
const decoded = (w, h, rgba) => ({width: w, height: h, data: new Uint8ClampedArray(rgba)});
test('the colour under alpha 1 comes from the remembered TGA pixels, other pixels keep the canvas colour', () => {
  const path = 'textures/models/armor/raw_a';
  rememberRawColors(path, decoded(2, 1, [120, 80, 40, 1, 9, 9, 9, 255]));
  const texture = upload(path, 2, 1, [0, 255, 0, 1, 10, 20, 30, 255]);
  assert.deepEqual([...texture.image.data], [120, 80, 40, 1, 10, 20, 30, 255]);
  assert.equal(texture.userData.semi, true);
});
test('a pixel whose alpha differs from the remembered one keeps the canvas colour', () => {
  const path = 'textures/models/armor/raw_b';
  rememberRawColors(path, decoded(2, 1, [120, 80, 40, 1, 9, 9, 9, 255]));
  assert.deepEqual([...upload(path, 2, 1, [0, 255, 0, 2, 10, 20, 30, 255]).image.data], [0, 255, 0, 2, 10, 20, 30, 255]);
});
test('a canvas of another size and a path never remembered keep the canvas colour', () => {
  const path = 'textures/models/armor/raw_c';
  rememberRawColors(path, decoded(2, 1, [120, 80, 40, 1, 9, 9, 9, 255]));
  assert.deepEqual([...upload(path, 1, 1, [0, 255, 0, 1]).image.data], [0, 255, 0, 1]);
  assert.deepEqual([...upload('textures/models/armor/raw_never', 1, 1, [0, 255, 0, 1]).image.data], [0, 255, 0, 1]);
});
test('remembered rows follow the canvas rows when the texture is flipped', () => {
  const path = 'textures/models/armor/raw_d';
  rememberRawColors(path, decoded(1, 2, [1, 2, 3, 1, 7, 7, 7, 255]));
  assert.deepEqual([...upload(path, 1, 2, [0, 0, 0, 1, 7, 7, 7, 255]).image.data], [7, 7, 7, 255, 1, 2, 3, 1]);
});
test('malformed remembered pixels are ignored', () => {
  const path = 'textures/models/armor/raw_e';
  rememberRawColors(path, {width: 2, height: 1, data: new Uint8ClampedArray(3)});
  rememberRawColors('not-a-path', decoded(1, 1, [1, 2, 3, 1]));
  assert.deepEqual([...upload(path, 1, 1, [0, 255, 0, 1]).image.data], [0, 255, 0, 1]);
});
test('a leather sheet is uploaded solid: alpha 255 everywhere, the TGA colour under alpha 0 and 1', () => {
  const path = 'textures/models/armor/leather_7';
  rememberRawColors(path, decoded(3, 1, [50, 60, 70, 0, 120, 80, 40, 1, 9, 9, 9, 255]));
  const texture = upload(path, 3, 1, [0, 0, 0, 0, 0, 255, 0, 1, 10, 20, 30, 255]);
  assert.deepEqual([...texture.image.data], [50, 60, 70, 255, 120, 80, 40, 255, 10, 20, 30, 255]);
  assert.equal(texture.userData.semi, false);
});
test('a leather sheet without a remembered colour shows the canvas colour, solid', () => {
  assert.deepEqual([...upload('textures/models/armor/leather_8', 1, 1, [0, 0, 0, 0]).image.data], [0, 0, 0, 255]);
});
test('another armor sheet keeps its alpha 0', () => {
  const path = 'textures/models/armor/iron_1';
  rememberRawColors(path, decoded(1, 1, [50, 60, 70, 0]));
  assert.deepEqual([...upload(path, 1, 1, [0, 0, 0, 0]).image.data], [0, 0, 0, 0]);
});
