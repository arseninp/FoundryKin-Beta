import test from 'node:test';
import assert from 'node:assert/strict';
import {iconLabelsForSet} from '../../catalog/rules-identity.mjs';
const P='textures/blocks/';
function record(id,faces,carried,model='cross'){
 const world=Object.fromEntries(['up','down','north','south','east','west'].map(face=>[face,[faces[face]??faces.side]]));
 const hand=carried&&Object.fromEntries(Object.keys(world).map(face=>[face,[carried[face]??carried.side]]));
 const paths=[...new Set([...Object.values(world).flat(),...Object.values(hand??{}).flat()])].sort();
 return {id,model,faces:world,carried:hand,icons:[],paths};
}
test('a single carried image is labelled as the icon, whatever the plant or block',()=>{
 for(const [id,hand] of [['fern',P+'fern_carried'],['mangrove_propagule',P+'mangrove_propagule_item'],['lantern',P+'lantern_carried'],['bamboo_sapling','textures/items/bamboo']]) {
  const r=record(id,{side:P+id},{side:hand});
  assert.deepEqual([...iconLabelsForSet([r],r.paths)],[hand]);
 }
});
test('a carried image that is also a world texture is never relabelled',()=>{
 const coral=record('horn_coral_fan',{side:P+'horn_coral_fan'},{side:P+'horn_coral_fan'});
 assert.equal(iconLabelsForSet([coral],coral.paths).size,0);
});
test('split carried faces and records without carried images get no label',()=>{
 const grass=record('grass_block',{side:P+'grass_side',up:P+'grass_top',down:P+'dirt'},{side:P+'grass_carried',up:P+'grass_carried_top',down:P+'grass_carried_bottom'},'cube');
 assert.equal(iconLabelsForSet([grass],grass.paths).size,0);
 const plain=record('stone',{side:P+'stone'},null,'cube');
 assert.equal(iconLabelsForSet([plain],plain.paths).size,0);
});
test('only the paths of the selected set are labelled',()=>{
 const r=record('fern',{side:P+'fern'},{side:P+'fern_carried'});
 assert.equal(iconLabelsForSet([r],[P+'fern']).size,0);
 assert.deepEqual([...iconLabelsForSet([r],[P+'fern',P+'fern_carried'])],[P+'fern_carried']);
});
