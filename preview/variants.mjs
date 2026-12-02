/* preview/variants.mjs — leaf, sign, fruit-stem and budding-amethyst variants. Sources: leaf-preview, sign-preview, fruit-stem-preview, fruit-stem-selection, budding-amethyst-selection. Map: docs/index.md */
import {createCatalogAccess} from '../catalog/lookup.mjs';
import {buddingAmethystResources} from '../catalog/rules-parts.mjs';

/* ── leaf-preview (was catalog/leaf-preview.mjs) ── */
const {leafPreviewSelection, leafControlState, leafPreviewField, leafPreviewLabel} = (() => {
/* Explicit pinned leaf texture states. No biome tint, model building or source mutation. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const FACES=Object.freeze(['up','down','north','south','east','west']);
const TEXTURES=Object.freeze({
 oak_leaves:'leaves_oak',spruce_leaves:'leaves_spruce',birch_leaves:'leaves_birch',jungle_leaves:'leaves_jungle',
 acacia_leaves:'leaves_acacia',dark_oak_leaves:'leaves_big_oak',cherry_leaves:'cherry_leaves',
 pale_oak_leaves:'pale_oak_leaves',mangrove_leaves:'mangrove_leaves',
 azalea_leaves:'azalea_leaves',azalea_leaves_flowered:'azalea_leaves_flowers',
 orange_poplar_leaves:'orange_poplar_leaves',red_poplar_leaves:'red_poplar_leaves',yellow_poplar_leaves:'yellow_poplar_leaves'
});
const VALUES=Object.freeze(['cutout','opaque']);
const LABELS=Object.freeze({foliage:Object.freeze(['Leaf texture','Текстура листвы']),foliage_cutout:Object.freeze(['Cutout','С прозрачными участками']),foliage_opaque:Object.freeze(['Opaque','Непрозрачная'])});
const matches=plan=>plan?.model==='cube'&&own(TEXTURES,plan.object?.id);
function foliageState(state) {
 if(!dictionary(state))throw new Error('Invalid leaf preview state');
 const value=state.foliage===undefined?'cutout':state.foliage;
 if(!VALUES.includes(value))throw new Error('Invalid leaf preview state: foliage');
 return value;
}
function leafPreviewSelection(record,state={}) {
 if(record?.model!=='cube'||!own(TEXTURES,record.id))return null;
 const foliage=foliageState(state),index=VALUES.indexOf(foliage),stem='textures/blocks/'+TEXTURES[record.id];
 if(!Array.isArray(record.paths))throw new Error('Missing leaf source resources');
 const expected=[stem,stem+'_opaque'],bindings={};
 for(const face of FACES) {
  const paths=record.variants?.[face];
  if(!Array.isArray(paths)||paths.length!==2||Array.from(paths).some((path,i)=>path!==expected[i]||!record.paths.includes(path)))throw new Error('Missing or invalid leaf variants: '+face);
  bindings[face]=[paths[index]];
 }
 return {bindings,state:{...state,foliage}};
}
function leafControlState(plan,state) {
 return matches(plan)?{foliage:foliageState(state)}:null;
}
function leafPreviewField(plan) {
 if(!matches(plan))return null;
 foliageState(plan.state);
 return ['foliage',VALUES.map(value=>[value,value]),'cutout'];
}
function leafPreviewLabel(plan,key) {
 return matches(plan)&&own(LABELS,key)?[...LABELS[key]]:null;
}
return {leafPreviewSelection, leafControlState, leafPreviewField, leafPreviewLabel};
})();

/* ── sign-preview (was catalog/sign-preview.mjs) ── */
const {signControlState, signPreviewField, signPreviewLabel} = (() => {
/* Pure controls for existing hanging-sign placements; no geometry, catalog state or DOM. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const MOUNTINGS=Object.freeze(['ceiling','attached','wall']);
const LABELS=Object.freeze({mounting:['Mounting','Крепление'],mounting_ceiling:['Ceiling','Потолочное'],mounting_attached:['Attached','Закреплённое'],mounting_wall:['Wall bracket','Настенный кронштейн']});
const matches=plan=>plan?.model==='sign'&&typeof plan.object?.id==='string'&&/(^|_)hanging_sign$/.test(plan.object.id);
function signControlState(plan,state) {
 if(!matches(plan))return null;
 if(!dictionary(state))throw new Error('Invalid hanging sign control state');
 const mounting=state.mounting===undefined?'ceiling':state.mounting;
 if(!MOUNTINGS.includes(mounting))throw new Error('Invalid hanging sign control: mounting');
 return {mounting};
}
function signPreviewField(plan) {
 if(!matches(plan))return null;
 signControlState(plan,plan.state);
 return ['mounting',MOUNTINGS.map(value=>[value,value]),'ceiling'];
}
function signPreviewLabel(plan,key) {
 return matches(plan)&&own(LABELS,key)?[...LABELS[key]]:null;
}
return {signControlState, signPreviewField, signPreviewLabel};
})();

/* ── fruit-stem-preview (was catalog/fruit-stem-preview.mjs) ── */
const {createFruitStemPreview} = (() => {
/* Compose resolved fruit/stem previews without changing records, owned slots or builders. */
const FRUITS=Object.freeze({pumpkin:['pumpkin','pumpkin_stem'],carved_pumpkin:['pumpkin','pumpkin_stem'],lit_pumpkin:['pumpkin','pumpkin_stem'],melon_block:['cube','melon_stem']});
const OFFSETS=Object.freeze({west:[1,0,0],east:[-1,0,0],north:[0,0,1],south:[0,0,-1]});
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function validPreview(plan) {
 return dictionary(plan)&&dictionary(plan.object)&&plan.object.kind==='block'&&plan.mode==='volume'&&typeof plan.build==='function'&&Number.isFinite(plan.scale)&&plan.scale>0;
}
function disposeGeometry(group) {
 const geometries=new Set(),errors=[];
 function collect(node){if(node.geometry)geometries.add(node.geometry);for(const child of node.children??[])collect(child);}
 try{collect(group);}catch(error){errors.push(error);}
 for(const geometry of geometries)try{if(typeof geometry.dispose==='function')geometry.dispose();}catch(error){errors.push(error);}
 if(errors.length)throw new AggregateError(errors,'Fruit preview cleanup failed');
}
function createFruitStemPreview(Three,fruit,stem=null) {
 if(!Three||typeof Three.Group!=='function')throw new Error('Fruit composition requires Three.Group');
 if(!validPreview(fruit)||!Object.hasOwn(FRUITS,fruit.object.id))throw new Error('Invalid fruit preview');
 const [fruitModel,stemId]=FRUITS[fruit.object.id];
 if(fruit.model!==fruitModel)throw new Error('Invalid fruit model');
 let offset=null;
 if(stem!==null) {
  if(!validPreview(stem)||stem.object.id!==stemId||stem.model!=='stem')throw new Error('Mismatched fruit stem preview');
  if(!dictionary(stem.state)||stem.state.attached!==true||!Object.hasOwn(OFFSETS,stem.state.facing))throw new Error('Composition requires an attached directed stem');
  offset=[...OFFSETS[stem.state.facing]];
 }
 const buildFruit=fruit.build.bind(fruit),buildStem=stem===null?null:stem.build.bind(stem);
 return Object.freeze({mode:'volume',scale:stem===null?fruit.scale:Math.max(fruit.scale,1.4),
  build(environment) {
   if(!dictionary(environment)||!environment.group||typeof environment.group.add!=='function')throw new Error('Missing fruit composition environment');
   const root=new Three.Group(),fruitGroup=new Three.Group(),stemGroup=buildStem?new Three.Group():null;
   root.add(fruitGroup);if(stemGroup){stemGroup.position.set(...offset);root.add(stemGroup);}
   try {
    buildFruit({...environment,group:fruitGroup});
    if(buildStem)buildStem({...environment,group:stemGroup});
   } catch(error) {
    try{disposeGeometry(root);}catch(cleanupError){throw new AggregateError([error,cleanupError],'Fruit preview build and cleanup failed');}
    throw error;
   }
   environment.group.add(root);
  }
 });
}
return {createFruitStemPreview};
})();

/* ── fruit-stem-selection (was catalog/fruit-stem-selection.mjs) ── */
const {withFruitStemSelection} = (() => {
/* Family navigation and edited slots remain separate from the composed model view. */
const PAIRS=Object.freeze({pumpkin:'pumpkin_stem',melon_block:'melon_stem'});
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function withFruitStemSelection(catalog,resolve,Three) {
 const access=createCatalogAccess(catalog);
 return function(request) {
  if(!dictionary(request)||(request.kind??'block')!=='block'||(request.view??'model')!=='model')return resolve(request);
  const initial=access.describe(request.id,'block',request.form),family=initial?catalog.families[initial.card]:null;
  if(!initial||!Object.hasOwn(PAIRS,initial.card)||family?.stem!==PAIRS[initial.card])return resolve(request);
  const state=request.state??{},choices=request.faceChoices??{};
  if(!dictionary(state)||!dictionary(choices))throw new Error('Invalid preview parameters');
  const stemId=family.stem,fruitId=initial.form==='stem'?initial.card:initial.id;
  const withStem=state.stem===undefined?initial.form==='stem':state.stem;
  if(typeof withStem!=='boolean')throw new Error('Invalid fruit stem preview state');
  const paths=[...new Set([...(catalog.stateGroups?.[initial.card]?.paths??catalog.records[fruitId].paths),...catalog.records[stemId].paths])];
  const slot=request.slot??catalog.records[initial.id].paths[0];
  if(typeof slot!=='string'||!paths.includes(slot))throw new Error('Texture is outside the selected fruit family');
  const fruit=resolve({...request,id:fruitId,form:undefined,slot:undefined,state:{...state,stem:withStem}});
  let stem=null;
  if(withStem) {
   const stage=state.stage===undefined?7:state.stage,attached=state.attached===undefined?true:state.attached,facing=state.facing===undefined?'west':state.facing;
   if(!Number.isInteger(stage)||stage<0||stage>7)throw new Error('Invalid stem stage');
   if(attached!==true)throw new Error('Fruit view requires an attached stem');
   stem=resolve({id:stemId,state:{stage,attached,facing}});
  }
  const composed=stem?createFruitStemPreview(Three,fruit,stem):fruit;
  const resultState={...fruit.state,...(stem?stem.state:{}),stem:withStem};
  const object=initial.form==='stem'?initial:fruit.object;
  return {...fruit,object,forms:null,slot,paths,shared:[...new Set([...fruit.shared,...(stem?.shared??[])])],state:resultState,stages:stem?8:fruit.stages,scale:composed.scale,mode:composed.mode,
   parts:{fruit:{object:fruit.object,bindings:{...fruit.bindings}},...(stem?{stem:{object:stem.object,bindings:{...stem.bindings}}}:{})},
   build(environment){return composed.build(environment);}
  };
 };
}
return {withFruitStemSelection};
})();

/* ── budding-amethyst-selection (was catalog/budding-amethyst-selection.mjs) ── */
const {withBuddingAmethystSelection} = (() => {
/* Additional budding-amethyst view; source cards and owned edit slots stay unchanged. */
const STAGES=Object.freeze({small:'small_amethyst_bud',medium:'medium_amethyst_bud',large:'large_amethyst_bud',cluster:'amethyst_cluster'});
const PLACEMENTS=Object.freeze({up:[0,1,0,0,0],down:[0,-1,0,0,Math.PI],east:[1,0,0,0,-Math.PI/2],west:[-1,0,0,0,Math.PI/2],north:[0,0,-1,-Math.PI/2,0],south:[0,0,1,Math.PI/2,0]});
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function release(group) {
 const geometries=new Set(),errors=[];
 function visit(node){if(node.geometry)geometries.add(node.geometry);for(const child of node.children??[])visit(child);}
 try{visit(group);}catch(error){errors.push(error);}
 for(const geometry of geometries)try{if(typeof geometry.dispose==='function')geometry.dispose();}catch(error){errors.push(error);}
 if(errors.length)throw new AggregateError(errors,'Budding amethyst cleanup failed');
}
function withBuddingAmethystSelection(catalog,resolve,Three) {
 return function(request) {
  if(!dictionary(request)||(request.kind??'block')!=='block'||request.id!=='budding_amethyst'||(request.view??'model')!=='model')return resolve(request);
  const state=request.state??{};
  if(!dictionary(state))throw new Error('Invalid budding amethyst state');
  const crystals=state.crystals===undefined?false:state.crystals,growth=state.growth===undefined?'cluster':state.growth,face=state.face===undefined?'up':state.face;
  if(typeof crystals!=='boolean'||typeof growth!=='string'||!Object.hasOwn(STAGES,growth)||typeof face!=='string'||!Object.hasOwn(PLACEMENTS,face))throw new Error('Invalid budding amethyst view');
  const block=resolve({...request,state:{...state,crystals,growth,face}});
  if(block.object.id!=='budding_amethyst'||block.model!=='cube'||block.mode!=='volume')throw new Error('Invalid budding amethyst base');
  if(!crystals)return block;
  if(!Three||typeof Three.Group!=='function')throw new Error('Budding amethyst view requires Three.Group');
  const crystal=resolve({id:STAGES[growth]}),role='crystal_'+growth,declared=catalog.records.budding_amethyst.dependencies?.[role],expected=buddingAmethystResources[role];
  const paths=[...new Set(Object.values(crystal.bindings))];
  if(crystal.object.id!==STAGES[growth]||crystal.model!=='amethyst'||crystal.mode!=='volume'||!Array.isArray(declared)||declared.length!==1||declared[0]!==expected||paths.length!==1||paths[0]!==expected)throw new Error('Missing or mismatched budding amethyst dependency');
  const [x,y,z,rx,rz]=PLACEMENTS[face];
  return {...block,shared:[...new Set([...block.shared,expected])],scale:Math.max(block.scale,1.4),
   parts:{block:{object:block.object,bindings:{...block.bindings}},crystal:{object:crystal.object,bindings:{...crystal.bindings}}},
   build(environment) {
    if(!dictionary(environment)||!environment.group||typeof environment.group.add!=='function')throw new Error('Missing budding amethyst environment');
    const root=new Three.Group(),blockGroup=new Three.Group(),crystalGroup=new Three.Group();root.add(blockGroup);root.add(crystalGroup);
    crystalGroup.position.set(x,y,z);crystalGroup.rotation.set(rx,0,rz);
    try{block.build({...environment,group:blockGroup});crystal.build({...environment,group:crystalGroup});}catch(error){
     try{release(root);}catch(cleanupError){throw new AggregateError([error,cleanupError],'Budding amethyst build and cleanup failed');}
     throw error;
    }
    environment.group.add(root);
   }
  };
 };
}
return {withBuddingAmethystSelection};
})();

export {leafPreviewSelection, leafControlState, leafPreviewField, leafPreviewLabel, signControlState, signPreviewField, signPreviewLabel, createFruitStemPreview, withFruitStemSelection, withBuddingAmethystSelection};
