/* tests/app/pack-export.test.mjs - texture files of an exported pack, and the TGA source kept through saves. Map: docs/index.md */
import test from 'node:test';
import assert from 'node:assert/strict';
import {exportEntries, fingerprint, createEditorSave, normalizePackData} from '../../app/packs-storage.mjs';
import {decodeTga} from '../../shared/tga.mjs';
const PREVIEW='data:image/png;base64,AAAA';
function source(preview) {return {ext: 'tga', bytes: 'QUJD', fp: fingerprint(preview)};}
test('a PNG texture exports as PNG and an untouched TGA as its own bytes', async () => {
  const pack={textures:[{path:'blocks/stone',data:PREVIEW},{path:'models/armor/leather_1',data:PREVIEW,src:source(PREVIEW)}]};
  const entries=await exportEntries(pack,async () => {throw new Error('must not decode');});
  assert.deepEqual(entries,[{name:'textures/blocks/stone.png',base64:'AAAA'},{name:'textures/models/armor/leather_1.tga',base64:'QUJD'}]);
});
test('a TGA kept with an empty preview exports unchanged', async () => {
  const pack={textures:[{path:'a/b',data:'',src:{ext:'tga',bytes:'REVG',fp:fingerprint('')}}]};
  assert.deepEqual(await exportEntries(pack,async () => {throw new Error('must not decode');}),[{name:'textures/a/b.tga',base64:'REVG'}]);
});
test('an edited or replaced TGA is encoded again as TGA, never written as PNG', async () => {
  const edited='data:image/png;base64,BBBB';
  const pack={textures:[{path:'a/b',data:edited,src:source(PREVIEW)}]};
  const entries=await exportEntries(pack,async url => {
    assert.equal(url,edited);
    return {width:1,height:1,data:new Uint8ClampedArray([9,8,7,6])};
  });
  assert.equal(entries.length,1);assert.equal(entries[0].name,'textures/a/b.tga');
  const bytes=Buffer.from(entries[0].base64,'base64'),decoded=decodeTga(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  assert.equal(decoded.width,1);assert.equal(decoded.height,1);
  assert.deepEqual([...decoded.data],[9,8,7,6]);
});
test('an edited TGA that cannot be decoded fails the export instead of dropping the file', async () => {
  const pack={textures:[{path:'a/b',data:'',src:source(PREVIEW)}]};
  await assert.rejects(exportEntries(pack,async () => {throw new Error('Saved texture could not be decoded');}),/could not be decoded/);
});
test('an editor save of a TGA texture keeps its source, so the export stays TGA', async () => {
  const root={active:'p',packs:[{id:'p',name:'P',textures:[{path:'models/armor/leather_1',data:PREVIEW,src:source(PREVIEW)},{path:'blocks/stone',data:PREVIEW}]}]};
  const commits=[];
  const saver=createEditorSave({getData:() => root,current:() => true,say() {},changed() {},
    commitData:async next => {commits.push(next);return true;},
    editor:{captureSave:() => ({token:1,files:[{path:'textures/models/armor/leather_1.png',data:'data:image/png;base64,BBBB'},{path:'textures/blocks/stone.png',data:'data:image/png;base64,CCCC'}],object:null}),isSaveCurrent:() => true,markSaved:() => true}});
  assert.equal(await saver.save(),true);
  const textures=commits[0].packs[0].textures,leather=textures.find(texture => texture.path==='models/armor/leather_1'),stone=textures.find(texture => texture.path==='blocks/stone');
  assert.equal(leather.data,'data:image/png;base64,BBBB');
  assert.deepEqual(leather.src,source(PREVIEW));
  assert.equal(stone.data,'data:image/png;base64,CCCC');
  assert.equal('src' in stone,false);
});
test('saved data with a malformed src is rejected', () => {
  const make=src => ({active:null,packs:[{id:'p',name:'P',textures:[{path:'a',data:'',src}]}]});
  assert.doesNotThrow(() => normalizePackData(make({ext:'tga',bytes:'',fp:'0:0'})));
  for (const src of [{ext:'png',bytes:'',fp:''},{ext:'tga',bytes:1,fp:''},{ext:'tga',bytes:''},'x']) assert.throws(() => normalizePackData(make(src)),/Invalid saved pack data/);
});
