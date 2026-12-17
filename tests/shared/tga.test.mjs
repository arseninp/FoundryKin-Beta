/* tests/shared/tga.test.mjs - the 32-bit TGA encoder reads back through the strict decoder. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeTga, encodeTga} from '../../shared/tga.mjs';
const view=file=>file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
test('encodeTga writes a 32-bit top-left TGA 2.0 that decodeTga reads back exactly', () => {
  const rgba=new Uint8ClampedArray([1,2,3,255, 4,5,6,0, 7,8,9,128, 250,251,252,10, 11,12,13,14, 15,16,17,18]);
  const file=encodeTga(3,2,rgba);
  assert.equal(file.length,18+3*2*4+26);
  assert.equal(file[1],0);assert.equal(file[2],2);assert.equal(file[16],32);assert.equal(file[17],40);
  assert.equal(Buffer.from(file.subarray(file.length-18)).toString('latin1'),'TRUEVISION-XFILE.\u0000');
  const decoded=decodeTga(view(file));
  assert.equal(decoded.width,3);assert.equal(decoded.height,2);
  assert.deepEqual([...decoded.data],[...rgba]);
});
test('encodeTga rejects sizes and buffers that do not match', () => {
  assert.throws(() => encodeTga(2,2,new Uint8ClampedArray(4)),/Invalid TGA image/);
  assert.throws(() => encodeTga(0,1,new Uint8ClampedArray(0)),/Invalid TGA image/);
  assert.throws(() => encodeTga(1.5,1,new Uint8ClampedArray(6)),/Invalid TGA image/);
  assert.throws(() => encodeTga(1,1,null),/Invalid TGA image/);
});
