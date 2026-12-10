import test from 'node:test';
import assert from 'node:assert/strict';
import {blockIconLinks, withFileIcons} from '../../catalog/rules-identity.mjs';
const P='textures/items/';
const atlas={cake:{textures:P+'cake'}};
test('a file icon joins the item atlas only when its PNG exists, and the input is untouched',()=>{
 const before=JSON.stringify(atlas),out=withFileIcons(atlas,[P+'sea_pickle',P+'cake']);
 assert.deepEqual(out.sea_pickle,{textures:P+'sea_pickle'});assert.equal(Object.hasOwn(out,'turtle_egg'),false);assert.equal(out.cake,atlas.cake);
 assert.equal(JSON.stringify(atlas),before);assert.equal(Object.hasOwn(atlas,'sea_pickle'),false);
});
test('blocks without an item_texture.json key link to their file icon',()=>{
 const files=['firefly_bush','mangrove_propagule','pink_petals','sea_pickle','sniffer_egg','turtle_egg','wildflowers'].map(key=>P+key);
 const links=blockIconLinks(Object.fromEntries(files.map(path=>[path.slice(P.length),{}])),withFileIcons(atlas,files));
 for(const path of files)assert.deepEqual(links[path.slice(P.length)],[path.slice(P.length)]);
});
test('a linked block whose file is missing still fails loudly',()=>{
 assert.throws(()=>blockIconLinks({sea_pickle:{}},withFileIcons(atlas,[])),/Missing item-atlas link: sea_pickle -> sea_pickle/);
});
test('an atlas that already owns the key is not overridden, and bad input fails',()=>{
 assert.throws(()=>withFileIcons({sea_pickle:{textures:P+'x'}},[]),/already defines file icon: sea_pickle/);
 assert.throws(()=>withFileIcons(null,[]),/Invalid file icon input/);
});
test('cocoa beans take the dye_powder entry whose index is the legacy dye:3 value',()=>{
 const dye=['black','red','green','brown'].map(color=>P+'dye_powder_'+color);
 assert.deepEqual(blockIconLinks({cocoa:{}},{dye_powder:{textures:dye}}),{cocoa:[{item:'dye_powder',variant:3}]});
 assert.equal(dye[3],P+'dye_powder_brown');
});
