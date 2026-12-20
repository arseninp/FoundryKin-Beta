import test from 'node:test';
import assert from 'node:assert/strict';
import {createPackImport, exportEntries, normalizePackData} from '../../app/packs-storage.mjs';
const PNG=Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),Buffer.from([0,0,0,13,0x49,0x48,0x44,0x52])]).toString('base64');
const MANIFEST=JSON.stringify({header:{name:'Demo',uuid:'11111111-1111-4111-8111-111111111111',version:[1,2,3]},modules:[]});
const b64=text=>Buffer.from(text).toString('base64');
function fakeZip(entries){
 return {loadAsync:async()=>({
  files:Object.fromEntries(Object.keys(entries).map(name=>[name,{dir:false}])),
  file:name=>name in entries?{async:async type=>type==='string'?entries[name]:entries[name]}:null
 })};
}
function setup(entries){
 const state={commits:[],said:[]},root={active:null,packs:[]};
 const importer=createPackImport({getData:()=>root,getZip:()=>fakeZip(entries),uuid:()=>'generated',current:()=>true,
  commitData:async next=>{state.commits.push(next);return true;},say:(key,params)=>state.said.push([key,params])});
 return {state,importer};
}
const run=async entries=>{const ctx=setup(entries);const ok=await ctx.importer.importFile({name:'demo.mcpack'});return {...ctx,ok};};
test('files other than textures, manifest and icon are kept byte for byte, TGA outside textures included',async()=>{
 const json=b64('{}'),lang=b64('k=v'),tga=b64('not decoded');
 const {ok,state}=await run({'manifest.json':MANIFEST,'pack_icon.png':PNG,'textures/blocks/stone.png':PNG,'textures/texture_set.json':json,'texts/en_US.lang':lang,'ui/panel.tga':tga,'credits.txt':''});
 assert.equal(ok,true);
 const pack=state.commits[0].packs[0];
 assert.deepEqual(pack.textures.map(texture=>texture.path),['blocks/stone']);
 assert.deepEqual(pack.files,[{name:'textures/texture_set.json',bytes:json},{name:'texts/en_US.lang',bytes:lang},{name:'ui/panel.tga',bytes:tga},{name:'credits.txt',bytes:''}]);
 assert.equal(state.said.at(-1)[0],'msg.imported');
});
test('sounds and archive junk are not kept',async()=>{
 const json=b64('{}'),lang=b64('k=v');
 const {ok,state}=await run({'manifest.json':MANIFEST,'sounds/sound_definitions.json':json,'sounds/mob/cow.ogg':json,'sounds.json':json,'music/a.fsb':json,'__MACOSX/._manifest.json':json,'.DS_Store':json,'textures/.DS_Store':json,'texts/en_US.lang':lang});
 assert.equal(ok,true);
 assert.deepEqual(state.commits[0].packs[0].files,[{name:'texts/en_US.lang',bytes:lang}]);
});
test('a pack with no other files has no files field',async()=>{
 const {ok,state}=await run({'manifest.json':MANIFEST,'textures/blocks/stone.png':PNG});
 assert.equal(ok,true);assert.equal('files' in state.commits[0].packs[0],false);
});
test('names are relative to the folder of the manifest and files outside it are ignored',async()=>{
 const lang=b64('k=v');
 const {ok,state}=await run({'pack/manifest.json':MANIFEST,'pack/textures/blocks/dirt.png':PNG,'pack/texts/en_US.lang':lang,'other/x.json':b64('{}')});
 assert.equal(ok,true);assert.deepEqual(state.commits[0].packs[0].files,[{name:'texts/en_US.lang',bytes:lang}]);
});
test('an unsafe file path rejects the whole import without writing',async()=>{
 for(const name of ['texts/../evil.json','texts//a.json','texts/./a.json','texts/a\\b.json']){
  const {ok,state}=await run({'manifest.json':MANIFEST,[name]:b64('{}')});
  assert.equal(ok,false,name);assert.equal(state.commits.length,0,name);
  assert.equal(state.said.at(-1)[0],'msg.archive_unreadable',name);assert.match(state.said.at(-1)[1].detail,/Unsafe file path/,name);
 }
});
test('other files count in the import limit',async()=>{
 const {ok,state}=await run({'manifest.json':MANIFEST,'data/big.json':'A'.repeat(4000001)});
 assert.equal(ok,false);assert.equal(state.commits.length,0);assert.equal(state.said.at(-1)[0],'msg.too_big');
});
test('the export writes the other files after the textures, unchanged',async()=>{
 const lang=b64('k=v');
 const pack={textures:[{path:'blocks/stone',data:'data:image/png;base64,'+PNG}],files:[{name:'texts/en_US.lang',bytes:lang}]};
 assert.deepEqual(await exportEntries(pack),[{name:'textures/blocks/stone.png',base64:PNG},{name:'texts/en_US.lang',base64:lang}]);
 assert.deepEqual(await exportEntries({textures:pack.textures}),[{name:'textures/blocks/stone.png',base64:PNG}]);
});
test('the saved record rejects a malformed files field',()=>{
 const record=files=>({active:null,packs:[{id:'a',name:'A',textures:[],files}]});
 for(const bad of [[{name:'../x',bytes:''}],[{name:'textures/a.png',bytes:''}],[{name:'manifest.json',bytes:''}],[{name:'a',bytes:1}],'x',[null]]){
  assert.throws(()=>normalizePackData(record(bad)),/Invalid saved pack data/);
 }
 assert.doesNotThrow(()=>normalizePackData(record([{name:'texts/en_US.lang',bytes:''}])));
});
