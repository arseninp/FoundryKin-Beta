/* A failed model build must surface its own error and still release every created geometry. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFruitStemPreview} from '../catalog/fruit-stem-preview.mjs';
import {withBuddingAmethystSelection} from '../catalog/budding-amethyst-selection.mjs';
import {buddingAmethystResources} from '../catalog/rules/shared.mjs';
class Vector{set(){}}
class Group{constructor(){this.children=[];this.position=new Vector();this.rotation=new Vector();}add(child){this.children.push(child);}}
const Three={Group};
const geometry=(name,log,fail)=>({dispose(){log.push(name);if(fail)throw new Error('dispose '+name);}});
function builder(log,fail) {
 return environment=>{
  environment.group.add({geometry:geometry('first',log,fail),children:[]});
  environment.group.add({geometry:geometry('second',log,false),children:[]});
  throw new Error('build failed');
 };
}
function bothFailures(error) {
 assert.ok(error instanceof AggregateError);
 const [build,cleanup]=error.errors;
 assert.equal(build.message,'build failed');
 assert.ok(cleanup instanceof AggregateError);
 assert.deepEqual(cleanup.errors.map(item=>item.message),['dispose first']);
 return true;
}
const fruit=build=>({object:{id:'pumpkin',kind:'block'},mode:'volume',model:'pumpkin',scale:1,build});
function amethyst(build) {
 const role='crystal_cluster',expected=buddingAmethystResources[role];
 assert.equal(typeof expected,'string');
 const catalog={records:{budding_amethyst:{dependencies:{[role]:[expected]}}}};
 const block={object:{id:'budding_amethyst'},model:'cube',mode:'volume',scale:1,shared:[],bindings:{up:'textures/blocks/budding_amethyst'},build(){}};
 const crystal={object:{id:'amethyst_cluster'},model:'amethyst',mode:'volume',scale:1,bindings:{all:expected},build};
 return withBuddingAmethystSelection(catalog,request=>request.id==='amethyst_cluster'?crystal:block,Three)({id:'budding_amethyst',state:{crystals:true}});
}
test('fruit composition reports both failures and releases every geometry',() => {
 const log=[];
 assert.throws(()=>createFruitStemPreview(Three,fruit(builder(log,true))).build({group:new Group()}),bothFailures);
 assert.deepEqual([...log].sort(),['first','second']);
});
test('fruit composition rethrows the original build error when cleanup succeeds',() => {
 const log=[];
 assert.throws(()=>createFruitStemPreview(Three,fruit(builder(log,false))).build({group:new Group()}),/^Error: build failed$/);
 assert.deepEqual([...log].sort(),['first','second']);
});
test('budding amethyst view reports both failures and releases every geometry',() => {
 const log=[];
 assert.throws(()=>amethyst(builder(log,true)).build({group:new Group()}),bothFailures);
 assert.deepEqual([...log].sort(),['first','second']);
});
test('budding amethyst view rethrows the original build error when cleanup succeeds',() => {
 const log=[];
 assert.throws(()=>amethyst(builder(log,false)).build({group:new Group()}),/^Error: build failed$/);
 assert.deepEqual([...log].sort(),['first','second']);
});
