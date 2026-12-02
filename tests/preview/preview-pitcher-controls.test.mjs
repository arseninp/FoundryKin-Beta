import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreviewControls} from '../../preview/controls-core.mjs';
const controls=createPreviewControls({en:{texture:'Texture'},ru:{texture:'Текстура'}});
const plan=(id='pitcher_crop',state={})=>({model:'pitcher',object:{id,card:id,form:'native'},state,paths:['pod.png','leaf.png'],slot:'pod.png'});
const group={stateRoutes:{pitcher_crop:{card:'pitcher_plant'},pitcher_plant:{card:'pitcher_plant'}},stateGroups:{pitcher_plant:{parameter:'variant',variants:{crop:{},grown:{}},default:'grown'}}};
test('pitcher defaults, typed stages and bilingual labels follow each source',()=>{
 for(const id of ['pitcher_crop','pitcher_plant']) {
  const {schema,state}=controls.previewControlSpec({},plan(id)),plant=id==='pitcher_plant';
  assert.deepEqual(schema.map(item=>item.key),['pod','stage']);
  assert.deepEqual(schema[0].label,['Pod','Стручок']);
  assert.deepEqual(schema[0].values.map(item=>item.value),[true,false]);
  assert.deepEqual(schema[0].values.map(item=>item.label),[['With pod','Со стручком'],['Without pod','Без стручка']]);
  assert.deepEqual(schema[1].values.map(item=>item.value),plant?[4]:[0,1,2,3,4]);
  assert.deepEqual(schema[1].label,['Growth stage','Стадия роста']);
  assert.deepEqual(state,{pod:true,stage:plant?4:0});
 }
});
test('pitcher stages and pod are independent of PNG and preserve input',()=>{
 for(const id of ['pitcher_crop','pitcher_plant'])for(const stage of id==='pitcher_plant'?[4]:[0,1,2,3,4])for(const pod of [true,false]) {
  if(!pod&&stage!==4)continue;
  const p=plan(id,{stage,pod}),before=JSON.stringify(p),spec=controls.previewControlSpec({},p);
  assert.deepEqual(spec.schema[1].values.map(item=>item.value),pod&&id==='pitcher_crop'?[0,1,2,3,4]:[4]);
  for(const texture of p.paths) {
   const result=controls.previewControlSelection(p,{...spec.state,texture,form:'native'});
   assert.deepEqual(result.state,{stage,pod});assert.equal(result.slot,texture);assert.equal(result.form,'native');
  }
  assert.equal(JSON.stringify(p),before);
 }
});
test('pitcher controls reject invalid stages, pod types and source IDs',()=>{
 for(const id of ['pitcher_crop','pitcher_plant']) {
  for(const stage of [null,-1,5,1.5,'4',false,...(id==='pitcher_plant'?[0,1,2,3]:[])]) {
   assert.throws(()=>controls.previewControlSpec({},plan(id,{stage})),/Invalid pitcher/);
   assert.throws(()=>controls.previewControlSelection(plan(id),{stage}),/Invalid pitcher/);
  }
  for(const pod of [null,'true',0,1,[],{}]) {
   assert.throws(()=>controls.previewControlSpec({},plan(id,{pod})),/Invalid pitcher/);
   assert.throws(()=>controls.previewControlSelection(plan(id),{pod}),/Invalid pitcher/);
  }
 }
 assert.throws(()=>controls.previewFields({},plan('unknown')),/Invalid pitcher/);
 assert.throws(()=>controls.previewControlSelection(plan('unknown'),{}),/Invalid pitcher/);
});
test('without the pod only stage 4 exists: a stored stage is rejected in schemas and moved to 4 in selections',()=>{
 assert.throws(()=>controls.previewControlSpec({},plan('pitcher_crop',{stage:2,pod:false})),/Invalid pitcher/);
 assert.deepEqual(controls.previewControlSelection(plan('pitcher_crop',{stage:2}),{stage:2,pod:false}).state,{stage:4,pod:false});
 assert.deepEqual(controls.previewControlSelection(plan('pitcher_crop',{stage:4,pod:false}),{stage:4,pod:true}).state,{stage:4,pod:true});
});
test('with a state group the pitcher hides the crop/grown choice and derives it from the stage',()=>{
 const crop=plan('pitcher_crop',{variant:'crop'}),spec=controls.previewControlSpec(group,crop);
 assert.deepEqual(spec.schema.map(item=>item.key),['pod','stage']);
 assert.deepEqual(spec.schema[1].values.map(item=>item.value),[0,1,2,3,4]);
 for(const [stage,pod,variant] of [[0,true,'crop'],[3,true,'crop'],[4,true,'grown'],[4,false,'grown'],[2,false,'grown']])assert.deepEqual(controls.previewControlSelection(crop,{stage,pod,texture:'pod.png'}).state,{variant,stage:pod?stage:4,pod});
 const bare=controls.previewControlSpec(group,plan('pitcher_plant',{variant:'grown',stage:4,pod:false}));
 assert.deepEqual(bare.schema[1].values.map(item=>item.value),[4]);assert.deepEqual(bare.state,{pod:false,stage:4});
});
test('pitcher fields are isolated and moss, stages and azalea stay available',()=>{
 const first=controls.previewFields({},plan());first[1][1][0][1]=99;
 assert.equal(controls.previewFields({},plan())[1][1][0][1],0);
 for(const model of ['crop','stage_cross'])assert.equal(controls.previewFields({},{model,object:{id:'test',card:'test'},state:{},stages:4})[0][1].length,4);
 for(const model of ['azalea','potted_azalea'])assert.equal(controls.previewFields({},{model,object:{id:'azalea',card:'azalea'},state:{}})[0][0],'potted');
 assert.equal(controls.previewFields({},{model:'pale_moss_carpet',object:{id:'pale_moss_carpet',card:'pale_moss_carpet'},state:{}}).length,5);
 assert.deepEqual(controls.previewControlSelection(plan('pitcher_plant'),{texture:'leaf.png'}).state,{stage:4,pod:true});
});
