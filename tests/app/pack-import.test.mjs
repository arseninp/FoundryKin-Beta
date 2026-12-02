import test from 'node:test';
import assert from 'node:assert/strict';
import {createPackImport} from '../../app/packs-storage.mjs';
const PNG=Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),Buffer.from([0,0,0,13,0x49,0x48,0x44,0x52])]).toString('base64');
const JPEG=Buffer.from([0xff,0xd8,0xff,0xe0,0,0,0,0,0,0,0,0]).toString('base64');
const MANIFEST=JSON.stringify({header:{name:'Demo',uuid:'11111111-1111-4111-8111-111111111111',version:[1,2,3]},modules:[]});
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
test('valid PNG archive imports with normalized paths and one commit',async()=>{
 const {ok,state}=await run({'manifest.json':MANIFEST,'textures/blocks/stone.png':PNG,'textures/items/Apple.PNG':PNG});
 assert.equal(ok,true);assert.equal(state.commits.length,1);
 const pack=state.commits[0].packs[0];
 assert.deepEqual(pack.textures.map(texture=>texture.path),['blocks/stone','items/Apple']);
 assert.equal(pack.version,'1.2.3');assert.equal(state.said.at(-1)[0],'msg.imported');
});
test('unsafe texture paths reject the whole import without writing',async()=>{
 for(const name of ['textures/../evil.png','textures/a//b.png','textures/./a.png','textures/a\\b.png','textures/.png']){
  const {ok,state}=await run({'manifest.json':MANIFEST,[name]:PNG});
  assert.equal(ok,false,name);assert.equal(state.commits.length,0,name);
  assert.equal(state.said.at(-1)[0],'msg.archive_unreadable',name);assert.match(state.said.at(-1)[1].detail,/Unsafe texture path/,name);
 }
});
test('paths that differ only by case are rejected as duplicates',async()=>{
 const {ok,state}=await run({'manifest.json':MANIFEST,'textures/blocks/Stone.png':PNG,'textures/blocks/stone.png':PNG});
 assert.equal(ok,false);assert.equal(state.commits.length,0);assert.match(state.said.at(-1)[1].detail,/Duplicate texture path/);
});
test('files named .png without a PNG signature are rejected, including empty files',async()=>{
 for(const data of [JPEG,'']){
  const {ok,state}=await run({'manifest.json':MANIFEST,'textures/blocks/bad.png':data});
  assert.equal(ok,false);assert.equal(state.commits.length,0);assert.match(state.said.at(-1)[1].detail,/Not a PNG file/);
 }
});
test('archive under a folder prefix keeps paths relative to its textures folder',async()=>{
 const {ok,state}=await run({'pack/manifest.json':MANIFEST,'pack/textures/blocks/dirt.png':PNG});
 assert.equal(ok,true);assert.deepEqual(state.commits[0].packs[0].textures.map(texture=>texture.path),['blocks/dirt']);
});
