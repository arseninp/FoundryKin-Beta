/* Selection and model resources are independent of the edited PNG. */
import {own, dictionary} from '../shared/guards.mjs';
import {createCatalogAccess} from '../catalog/lookup.mjs';
import {leafPreviewSelection, withFruitStemSelection, withBuddingAmethystSelection} from './variants.mjs';
import {withPreparedPreview} from './runtime.mjs';
function azaleaBindings(record) {
 if(record.model!=='azalea')return null;
 const bindings=own(record,'bindings')?record.bindings:{top:record.faces?.up,side:record.faces?.north,plant:record.faces?.east};
 if(!dictionary(bindings)||Object.keys(bindings).length!==3||!['top','side','plant'].every(role=>Array.isArray(bindings[role])&&bindings[role].length===1))throw new Error('Missing or ambiguous azalea parts');
 return bindings;
}
function pottedAzaleaBindings(record) {
 const shared=record.dependencies;
 if(!dictionary(shared)||!['pot','soil'].every(role=>Array.isArray(shared[role])&&shared[role].length===1))throw new Error('Missing potted azalea dependencies');
 const faces=dictionary(record.faces)?record.faces:{},parts={top:faces.down,side:faces.south,plant:faces.west};
 if(!['top','side','plant'].every(role=>Array.isArray(parts[role])&&parts[role].length===1))throw new Error('Missing or ambiguous potted azalea parts');
 return {pot:shared.pot,soil:shared.soil,...parts};
}
function doorBindings(record) {
 if(record.model!=='door')return null;
 const bindings=own(record,'bindings')?record.bindings:{lower:record.faces?.down,upper:record.faces?.north};
 if(!dictionary(bindings)||Object.keys(bindings).length!==2||!['lower','upper'].every(role=>Array.isArray(bindings[role])&&bindings[role].length===1))throw new Error('Missing or ambiguous door halves');
 return bindings;
}
function pumpkinBindings(record) {
 if(record.model!=='pumpkin')return null;
 const names={pumpkin:'pumpkin_side',carved_pumpkin:'pumpkin_face_off',lit_pumpkin:'pumpkin_face_on'};
 if(!own(names,record.id))throw new Error('Unknown pumpkin variant');
 const found=record.faces.south.filter(path=>path.split('/').pop()===names[record.id]);
 if(found.length!==1)throw new Error('Missing or ambiguous pumpkin resource');
 return {...record.faces,south:found};
}
const CUBE_FACES=['up','down','north','south','east','west'];
const HIVE_STATE=['honey',[false,true],['south']];
const BULB_STATE=['mode',['off','lit','powered','lit_powered'],CUBE_FACES];
const MUSHROOM_VARIANTS=Array.from({length:16},(_,index)=>index);
const CUBE_STATES={
 bee_nest:HIVE_STATE,beehive:HIVE_STATE,
 observer:['powered',['off','on'],CUBE_FACES],
 crafter:['mode',['idle','triggered','crafting'],CUBE_FACES],
 structure_block:['mode',['default','data','save','load','corner','export'],CUBE_FACES],
 chiseled_bookshelf:['occupied',[false,true],['north']],
 creaking_heart:['mode',['inactive','dormant','active'],CUBE_FACES],
 suspicious_sand:['brushing',[0,1,2,3],CUBE_FACES],
 suspicious_gravel:['brushing',[0,1,2,3],CUBE_FACES],
 brown_mushroom_block:['variant',MUSHROOM_VARIANTS,CUBE_FACES,14],
 red_mushroom_block:['variant',MUSHROOM_VARIANTS,CUBE_FACES,14],
 mushroom_stem:['variant',MUSHROOM_VARIANTS,['up','down'],10],
 frosted_ice:['stage',[0,1,2,3],CUBE_FACES],
 respawn_anchor:['charges',[0,1,2,3,4],CUBE_FACES],
 ...Object.fromEntries(['','exposed_','weathered_','oxidized_'].flatMap(prefix=>{
  const id=prefix+'copper_bulb';return [[id,BULB_STATE],['waxed_'+id,BULB_STATE]];
 }))
};
function cubeStateBindings(record,state) {
 if(record.model!=='cube'||!own(CUBE_STATES,record.id))return null;
 const [parameter,values,varied,initial=values[0]]=CUBE_STATES[record.id],value=state[parameter]===undefined?initial:state[parameter],index=values.indexOf(value);
 if(index<0)throw new Error('Invalid cube preview state: '+parameter);
 const bindings={};
 for(const face of CUBE_FACES) {
  const paths=record.variants?.[face],count=varied.includes(face)?values.length:1;
  if(!Array.isArray(paths)||paths.length!==count||Array.from(paths).some(path=>typeof path!=='string'||!record.paths.includes(path)))throw new Error('Missing or invalid cube variants: '+face);
  bindings[face]=[paths[count===1?0:index]];
 }
 state[parameter]=value;return bindings;
}
/* Dispenser and dropper: Mojang lists the vertical front on the east face. Facing the side shows one horizontal front on the south face; facing up puts the vertical front on top and the top texture on the other faces. */
function facingBindings(record,state) {
 if(record.model!=='cube'||!['dispenser','dropper'].includes(record.id))return null;
 const facing=state.facing===undefined?'side':state.facing;
 if(!['side','up'].includes(facing))throw new Error('Invalid facing preview state');
 const faces=dictionary(record.faces)?record.faces:{};
 const single=face=>{
  const paths=faces[face];
  if(!Array.isArray(paths)||paths.length!==1||typeof paths[0]!=='string'||!record.paths.includes(paths[0]))throw new Error('Missing or ambiguous '+record.id+' face: '+face);
  return [paths[0]];
 };
 const top=single('up'),bottom=single('down'),side=single('west'),front=single('south'),vertical=single('east');
 if(vertical[0].split('/').pop()!==record.id+'_front_vertical')throw new Error('Unexpected '+record.id+' vertical front');
 state.facing=facing;
 return facing==='up'?{up:vertical,down:top,north:top,south:top,east:top,west:top}:{up:top,down:bottom,north:side,south:front,east:side,west:side};
}
function candleBindings(record,state) {
 if(record.model!=='candle')return null;
 if(state.lit===undefined)state.lit=false;
 if(typeof state.lit!=='boolean')throw new Error('Invalid candle preview state');
 const name=record.id+(state.lit?'_lit':'');
 return Object.fromEntries(Object.entries(record.faces).map(([face,paths])=>{
  const found=paths.filter(path=>path.split('/').pop()===name);
  if(found.length!==1)throw new Error('Missing or ambiguous candle resource: '+name);
  return [face,found];
 }));
}
function cakeBindings(record) {
 if(record.model!=='cake')return null;
 const names={up:'cake_top',down:'cake_bottom',north:'cake_side',south:'cake_side',east:'cake_side',west:'cake_side'};
 return Object.fromEntries(Object.entries(names).map(([face,name])=>{
  const paths=record.faces?.[face];
  if(!Array.isArray(paths))throw new Error('Missing cake face: '+face);
  const found=[...new Set(paths.filter(path=>typeof path==='string'&&path.split('/').pop()===name))];
  if(found.length!==1)throw new Error('Missing or ambiguous whole cake resource: '+face);
  return [face,found];
 }));
}
function decoratedPotBindings(record,state) {
 if(record.model!=='decorated_pot')return null;
 const faces=['north','south','east','west'],selection=own(state,'patterns')?state.patterns:{};
 if(!dictionary(selection)||Object.keys(selection).some(face=>!faces.includes(face)))throw new Error('Invalid decorated pot side selection');
 if(!own(record,'potteryPatterns')) {
  if(Object.keys(selection).length)throw new Error('Missing decorated pot pattern sources');
  return null;
 }
 const patterns=record.potteryPatterns,bindings=record.bindings;
 if(!dictionary(patterns)||!own(patterns,'brick')||!dictionary(bindings)||!Array.isArray(record.paths))throw new Error('Missing decorated pot pattern sources');
 for(const role of ['base','side'])if(!Array.isArray(bindings[role])||bindings[role].length!==1||typeof bindings[role][0]!=='string'||!record.paths.includes(bindings[role][0]))throw new Error('Invalid decorated pot binding: '+role);
 if(patterns.brick!==bindings.side[0]||Object.values(patterns).some(path=>typeof path!=='string'||!record.paths.includes(path)))throw new Error('Invalid decorated pot pattern resources');
 const result={base:[...bindings.base]},normalized={};
 for(const face of faces) {
  const pattern=own(selection,face)?selection[face]:'brick';
  if(typeof pattern!=='string'||!own(patterns,pattern))throw new Error('Invalid decorated pot pattern: '+face);
  result[face]=[patterns[pattern]];normalized[face]=pattern;
 }
 state.patterns=normalized;
 return result;
}
function conduitBindings(record,state) {
 if(record.model!=='conduit')return null;
 if(record.id!=='conduit')throw new Error('Unknown conduit object');
 state.active??=false;state.eye_open??=false;state.wind??='horizontal';
 if(typeof state.active!=='boolean'||typeof state.eye_open!=='boolean'||!['horizontal','vertical'].includes(state.wind))throw new Error('Invalid conduit preview state');
 if(!own(record,'conduitParts')) {
  if(state.active)throw new Error('Missing active conduit resources');
  return null;
 }
 const parts=record.conduitParts;
 if(!dictionary(parts)||!Array.isArray(record.paths))throw new Error('Invalid conduit resources');
 for(const role of ['base','cage','eye_closed','eye_open','wind_horizontal','wind_vertical'])if(!own(parts,role)||typeof parts[role]!=='string'||!record.paths.includes(parts[role]))throw new Error('Missing or unowned conduit resource: '+role);
 const up=record.bindings?.up;
 if(!Array.isArray(up)||up.length!==1||up[0]!==parts.base)throw new Error('Invalid conduit base binding');
 if(!state.active)return {up:[parts.base]};
 return {cage:[parts.cage],eye:[state.eye_open?parts.eye_open:parts.eye_closed],wind:[parts['wind_'+state.wind]]};
}
function chestBindings(record,state) {
 if(record.model!=='chest')return null;
 state.double??=false;state.open??=false;
 if(typeof state.double!=='boolean'||typeof state.open!=='boolean')throw new Error('Invalid chest preview state');
 if(state.double&&record.id==='ender_chest')throw new Error('Ender chest has no double form');
 const role=state.double?'double_sheet':'sheet',paths=record.bindings?.[role];
 if(!Array.isArray(record.paths)||!Array.isArray(paths)||paths.length!==1||typeof paths[0]!=='string'||!record.paths.includes(paths[0]))throw new Error('Missing or unowned chest binding: '+role);
 return {[role]:[paths[0]]};
}
function mossBindings(record) {
 if(record.model!=='pale_moss_carpet')return null;
 const find=name=>{
  const found=record.paths.filter(path=>path.split('/').pop()===name);
  if(found.length!==1)throw new Error('Missing or ambiguous pale moss resource: '+name);
  return [found[0]];
 };
 return {...record.faces,side_base:find('pale_moss_carpet_side_base'),side_tip:find('pale_moss_carpet_side_tip')};
}
function pistonBindings(record) {
 if(record.model!=='piston')return null;
 const faces=dictionary(record.faces)?record.faces:{},carried=dictionary(record.carried)?record.carried:{},shared=dictionary(record.dependencies)?record.dependencies:{};
 const parts={head:carried.up,inner:faces.up,bottom:faces.down,side:faces.north,head_back:shared.head_back};
 for(const [role,paths] of Object.entries(parts))if(!Array.isArray(paths)||paths.length!==1)throw new Error('Missing or ambiguous piston '+role);
 return parts;
}
function deviceBindings(record) {
 if(record.model!=='repeater'&&record.model!=='comparator')return null;
 const name=record.model,faces=dictionary(record.faces)?record.faces:{},shared=dictionary(record.dependencies)?record.dependencies:{};
 const find=(suffix,optional)=>{
  const found=record.paths.filter(path=>path.split('/').pop()===name+suffix);
  if(found.length>1||(!found.length&&!optional))throw new Error('Missing or ambiguous '+name+' resource: '+name+suffix);
  return found.length?[found[0]]:null;
 };
 if(!Array.isArray(faces.down)||faces.down.length!==1)throw new Error('Missing or ambiguous '+name+' floor');
 const parts={floor:faces.down,top_off:find('_off'),top_on:find('_on'),torch_on:shared.torch_on,torch_off:shared.torch_off};
 for(const role of ['torch_on','torch_off'])if(!Array.isArray(parts[role])||parts[role].length!==1)throw new Error('Missing '+name+' dependency: '+role);
 const subtract=name==='comparator'?find('_subtract_on',true):null;
 if(subtract)parts.top_subtract=subtract;
 return parts;
}
function stageCount(record) {
 if(record.model==='stage_cross') {
  const bindings=record.bindings,count=dictionary(bindings)?Object.keys(bindings).filter(role=>/^stage_\d+$/.test(role)).length:0;
  if(!count||!Array.from({length:count},(_,index)=>own(bindings,'stage_'+index)).every(Boolean))throw new Error('Missing or non-contiguous staged cross bindings');
  return count;
 }
 return (record.model==='crop'||record.model==='turtle_egg')&&dictionary(record.variants)&&Array.isArray(record.variants.up)?record.variants.up.length:0;
}
function stageBindings(record,state) {
 if(record.model!=='crop'&&record.model!=='turtle_egg')return null;
 const total=stageCount(record);
 if(!total)throw new Error('Missing '+record.model+' stages');
 state.stage??=0;
 if(!Number.isInteger(state.stage)||state.stage<0||state.stage>=total)throw new Error('Invalid '+record.model+' stage');
 return {stage:[record.variants.up[state.stage]]};
}
function frameBindings(record) {
 if(record.model!=='end_portal_frame')return null;
 const eye=dictionary(record.carried)&&Array.isArray(record.carried.up)&&record.carried.up.length===1?{eye:record.carried.up}:{};
 return {...record.faces,...eye};
}
function hookBindings(record) {
 if(record.model!=='tripwire_hook')return null;
 const faces=dictionary(record.faces)?record.faces:{},parts={wood:faces.down,hook:faces.up,string:faces.south};
 for(const [role,paths] of Object.entries(parts))if(!Array.isArray(paths)||paths.length!==1)throw new Error('Missing or ambiguous tripwire hook '+role);
 return parts;
}
function segmentedBindings(record) {
 let names;
 if (record.model==='pale_hanging_moss') names={middle:'pale_hanging_moss_middle',tip:'pale_hanging_moss_tip'};
 else if (record.model==='sulfur_spike') {
  names=Object.fromEntries(['down','up'].flatMap(direction=>['base','middle','frustum','tip','tip_merge'].map(part=>[direction+'_'+part,'sulfur_spike_'+direction+'_'+part])));
 } else return null;
 return Object.fromEntries(Object.entries(names).map(([role,name])=>{
  const found=record.paths.filter(path=>path.split('/').pop()===name);
  if(found.length!==1)throw new Error('Missing or ambiguous model resource: '+name);
  return [role,[found[0]]];
 }));
}
export function createPreviewResolver(catalog, registry, Three) {
 const access = createCatalogAccess(catalog);
 if (!registry || typeof registry.get !== 'function' || typeof registry.build !== 'function') throw new Error('Invalid preview registry');
 return withPreparedPreview(catalog,registry,Three,withBuddingAmethystSelection(catalog,withFruitStemSelection(catalog,function resolve(request) {
  if (!dictionary(request)) throw new Error('Invalid preview request');
  const kind=request.kind??'block', initial=access.describe(request.id,kind,request.form);
  if (!initial) throw new Error('Unknown preview object: '+request.id);
  const state=request.state??{}, choices=request.faceChoices??{};
  if (!dictionary(state)||!dictionary(choices)) throw new Error('Invalid preview parameters');
  const route=kind==='block'&&own(catalog.stateRoutes??{},initial.id)?catalog.stateRoutes[initial.id]:null;
  const group=route?catalog.stateGroups[route.card]:null;
  let selected=initial;
  if (group && own(state,group.parameter)) {
   const value=state[group.parameter];
   if (typeof value!=='string'||!own(group.variants,value)) throw new Error('Invalid preview state: '+group.parameter);
   selected=access.describe(group.variants[value],kind);
  }
  const record=kind==='block'?catalog.records[selected.id]:catalog.items[selected.id];
  const forms=kind==='block'&&own(catalog.families,selected.card)?catalog.families[selected.card]:null;
  const members=forms?Object.values(forms):[selected.id];
  const available=[...new Set(forms?members.flatMap(id=>catalog.stateGroups?.[id]?.paths??catalog.records[id].paths):group?group.paths:record.paths)];
  /* An item card with a model and bindings opens in the Model view and edits its model sheet first; a plain item stays an Icon. */
  const modelled=kind==='item'&&own(record,'model')&&typeof record.model==='string'&&!!record.model&&dictionary(record.bindings);
  const view=request.view??(kind==='item'&&!modelled?'sprite':'model');
  const slot=request.slot??(kind==='block'&&view!=='sprite'?record.bindings?.sheet?.[0]:undefined)??(modelled&&view==='model'?Object.values(record.bindings)[0]?.[0]:undefined)??record.paths[0];
  if (typeof slot!=='string'||!available.includes(slot)) throw new Error('Texture is outside the selected object');
  if (view!=='model'&&view!=='sprite') throw new Error('Invalid preview view');
  if (kind==='item'&&view==='model'&&(!own(record,'model')||typeof record.model!=='string'||!record.model||!dictionary(record.bindings))) throw new Error('Item model view is not assigned');
  if (kind==='block'&&view==='sprite') {
   const iconIds=forms?members.flatMap(id=>Object.values(catalog.stateGroups?.[id]?.variants??{native:id})):group?Object.values(group.variants):[selected.id];
   const iconPaths=iconIds.flatMap(id=>catalog.records[id].icons??[]);
   if (!iconPaths.includes(slot)) throw new Error('Resource has no declared icon role');
  }
  const base=view==='sprite'?'sprite':record.model, previewState={...selected.state,...state};
  if (base==='fire') {
   if (previewState.variant===undefined) previewState.variant='primary';
   if (!['primary','alternate'].includes(previewState.variant)) throw new Error('Invalid fire preview variant');
  }
  if (base==='shulker_box') {
   previewState.open??=false;
   if (typeof previewState.open!=='boolean') throw new Error('Invalid shulker box preview state');
  }
  if (base==='water'||base==='lava') {
   previewState.level??=0;
   if (!Number.isInteger(previewState.level)||previewState.level<0||previewState.level>7) throw new Error('Invalid liquid preview level');
  }
  if (base==='azalea') {
   previewState.potted??=false;
   if (typeof previewState.potted!=='boolean') throw new Error('Invalid azalea preview state');
  }
  if (base==='piston') {
   previewState.extended??=false;
   if (typeof previewState.extended!=='boolean') throw new Error('Invalid piston preview state');
  }
  if (base==='repeater') {
   previewState.delay??=1;
   if (!Number.isInteger(previewState.delay)||previewState.delay<1||previewState.delay>4) throw new Error('Invalid repeater preview state');
  }
  if (base==='comparator') {
   previewState.subtract??=false;
   if (typeof previewState.subtract!=='boolean') throw new Error('Invalid comparator preview state');
  }
  if (base==='end_portal_frame') {
   previewState.eye??=false;
   if (typeof previewState.eye!=='boolean') throw new Error('Invalid end portal frame preview state');
  }
  if (base==='tripwire_hook') {
   previewState.attached??=false;
   if (typeof previewState.attached!=='boolean') throw new Error('Invalid tripwire hook preview state');
  }
  const model=base==='azalea'&&previewState.potted?'potted_azalea':base, descriptor=registry.get(model);
  const faceMap={}, shared=dictionary(record.dependencies)?record.dependencies:{};
  if (view==='model') {
   const leaf=leafPreviewSelection(record,previewState);
   if(leaf)Object.assign(previewState,leaf.state);
   const bindings=leaf?.bindings??(model==='potted_azalea'?pottedAzaleaBindings(record):azaleaBindings(record))??doorBindings(record)??pumpkinBindings(record)??facingBindings(record,previewState)??cubeStateBindings(record,previewState)??candleBindings(record,previewState)??cakeBindings(record)??decoratedPotBindings(record,previewState)??conduitBindings(record,previewState)??chestBindings(record,previewState)??mossBindings(record)??pistonBindings(record)??deviceBindings(record)??stageBindings(record,previewState)??frameBindings(record)??hookBindings(record)??segmentedBindings(record)??(own(record,'bindings')?record.bindings:record.faces);
   if (!dictionary(bindings)||!Object.keys(bindings).length) throw new Error('Missing model bindings');
   for (const face of Object.keys(choices)) if (!own(bindings,face)) throw new Error('Unknown face choice: '+face);
   for (const [face,paths] of Object.entries(bindings)) {
    if (!/^[a-z][a-z0-9_]*$/.test(face)||!Array.isArray(paths)||!paths.length) throw new Error('Invalid model binding: '+face);
    const declared=own(shared,face)&&Array.isArray(shared[face])?shared[face]:[];
    if(paths.some(path=>typeof path!=='string'||!(record.paths.includes(path)||declared.includes(path))))throw new Error('Binding resource is outside the selected record: '+face);
    const path=own(choices,face)?choices[face]:paths.length===1?paths[0]:null;
    if (typeof path!=='string'||!paths.includes(path)) throw new Error('Explicit face variant required: '+face+' [source='+request.id+', record='+selected.id+', model='+model+']');
    faceMap[face]=path;
   }
  }
  if (model==='sulfur_spike') {
   previewState.direction??='down';previewState.merged??=false;
   if (!['down','up'].includes(previewState.direction)||typeof previewState.merged!=='boolean') throw new Error('Invalid sulfur preview state');
  }
  const buildFaces={...faceMap},buildState={...previewState},sharedPaths=[...new Set(Object.values(faceMap).filter(path=>!record.paths.includes(path)))];
  return {object:selected,forms:forms?{...forms}:null,model,slot,paths:available,shared:sharedPaths,stages:stageCount(record),faceMap:{...faceMap},bindings:{...faceMap},state:{...previewState},scale:descriptor.scale,mode:descriptor.mode,
   build(environment) {
    if (!dictionary(environment)) throw new Error('Invalid preview environment');
    return registry.build(model,{...environment,cur:selected.id,slot,faceMap:{...buildFaces},bindings:{...buildFaces},state:{...buildState}});
   }
  };
 },Three),Three));
}
