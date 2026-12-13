import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreviewControls} from '../../preview/controls-core.mjs';
const controls=createPreviewControls({en:{},ru:{}});
const catalog={records:{grass_block:{model:'cube'}}};
function plan(extra){return {model:'cube',object:{id:'grass_block',card:'grass_block'},state:{},paths:['textures/blocks/grass_top'],slot:'textures/blocks/grass_top',forms:null,mode:'model',...extra};}
test('the carried choice is offered only when the plan declares it, and only by hand',()=>{
 const none=controls.previewMenuSpec(catalog,plan({}));
 assert.ok(!(none.schema??[]).some(field=>field.key==='view'));
 const offered=controls.previewMenuSpec(catalog,plan({carried:true,view:'model'}));
 const view=offered.schema.find(field=>field.key==='view');
 assert.deepEqual(view.values.map(item=>item.value),['model','carried']);
 assert.equal(offered.state.view,'model');
 assert.equal(controls.previewMenuSpec(catalog,plan({carried:true,view:'carried'})).state.view,'carried');
});
