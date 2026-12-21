import test from 'node:test';
import assert from 'node:assert/strict';
import {createPackImport, buildManifest, normalizePackData} from '../../app/packs-storage.mjs';
const PNG=Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),Buffer.from([0,0,0,13,0x49,0x48,0x44,0x52])]).toString('base64');
const RICH={format_version:2,header:{name:'Demo',description:'d',uuid:'11111111-1111-4111-8111-111111111111',version:[1,2,3],min_engine_version:[1,21,0],pack_scope:'world'},modules:[{type:'resources',uuid:'22222222-2222-4222-8222-222222222222',version:[1,2,3],description:'m'}],dependencies:[{uuid:'33333333-3333-4333-8333-333333333333',version:[1,0,0]}],capabilities:['pbr'],subpacks:[{folder_name:'hd',name:'HD',memory_tier:2}],metadata:{authors:['Ann','Bob'],url:'https://example.com'}};
function fakeZip(entries){
 return {loadAsync:async()=>({
  files:Object.fromEntries(Object.keys(entries).map(name=>[name,{dir:false}])),
  file:name=>name in entries?{async:async()=>entries[name]}:null
 })};
}
async function importPack(manifest){
 const state={commits:[],said:[]},root={active:null,packs:[]};
 const importer=createPackImport({getData:()=>root,getZip:()=>fakeZip({'manifest.json':JSON.stringify(manifest),'textures/blocks/stone.png':PNG}),uuid:()=>'generated',current:()=>true,
  commitData:async next=>{state.commits.push(next);return true;},say:(key,params)=>state.said.push([key,params])});
 assert.equal(await importer.importFile({name:'demo.mcpack'}),true);
 return state.commits[0].packs[0];
}
test('the import keeps the parsed manifest in the pack record',async()=>{
 const pack=await importPack(RICH);
 assert.deepEqual(pack.manifest,RICH);assert.equal(pack.author,'Ann');
});
test('the export manifest keeps capabilities, dependencies, subpacks, other header fields, other module fields and other metadata',async()=>{
 const pack=await importPack(RICH);
 const built=buildManifest(pack,'U1','U2');
 assert.deepEqual(built,{...RICH,header:{...RICH.header,uuid:'U1'},modules:[{...RICH.modules[0],uuid:'U2'}]});
});
test('the form fields and the first author are laid over the stored manifest',async()=>{
 const pack=await importPack(RICH);
 pack.name='New';pack.desc='x';pack.version='2.0.1';pack.game='1.21.50';pack.author='Cy';
 const built=buildManifest(pack,'U1','U2');
 assert.equal(built.header.name,'New');assert.equal(built.header.description,'x');
 assert.deepEqual(built.header.version,[2,0,1]);assert.deepEqual(built.modules[0].version,[2,0,1]);
 assert.deepEqual(built.header.min_engine_version,[1,21,50]);
 assert.deepEqual(built.metadata,{authors:['Cy','Bob'],url:'https://example.com'});
 assert.deepEqual(built.capabilities,['pbr']);
});
test('a cleared author removes only the first author, and an empty metadata disappears',async()=>{
 const pack=await importPack(RICH);pack.author='';
 assert.deepEqual(buildManifest(pack).metadata,{authors:['Bob'],url:'https://example.com'});
 const single=await importPack({header:{name:'S',uuid:'11111111-1111-4111-8111-111111111111',version:[1,0,0]},modules:[],metadata:{authors:['Ann']}});
 single.author='';
 assert.equal('metadata' in buildManifest(single),false);
});
test('building the manifest does not change the stored one',async()=>{
 const pack=await importPack(RICH),before=JSON.stringify(pack.manifest);
 pack.version='9.9.9';buildManifest(pack,'U1','U2');
 assert.equal(JSON.stringify(pack.manifest),before);
});
test('a pack with no stored manifest gets the plain manifest',()=>{
 const pack={id:'abc',name:'N',desc:'D',version:'1.0',game:'1.21.0',author:'',textures:[]};
 assert.deepEqual(buildManifest(pack),{format_version:2,header:{name:'N',description:'D',uuid:'abc',version:[1,0,0],min_engine_version:[1,21,0]},modules:[{type:'resources',uuid:'cba',version:[1,0,0]}]});
 pack.author='A';pack.mod='m';
 const built=buildManifest(pack,'U1','U2');
 assert.deepEqual(built.metadata,{authors:['A']});assert.equal(built.modules[0].uuid,'U2');
 assert.equal(buildManifest(pack).modules[0].uuid,'m');
});
test('the saved record rejects a manifest that is not an object',()=>{
 assert.throws(()=>normalizePackData({active:null,packs:[{id:'a',name:'A',textures:[],manifest:'x'}]}),/Invalid saved pack data/);
 assert.doesNotThrow(()=>normalizePackData({active:null,packs:[{id:'a',name:'A',textures:[],manifest:RICH}]}));
});
