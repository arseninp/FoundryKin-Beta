/* preview/controls-core.mjs — pure schemas and labels for the shared state picker; no DOM, storage or model building. Map: docs/index.md */
import {own, dictionary} from '../shared/guards.mjs';
import {leafControlState,leafPreviewField,leafPreviewLabel,signControlState,signPreviewField,signPreviewLabel} from './variants.mjs';
import {cauldronField,cauldronFormLabels,cauldronFormState,pitcherControlState,pitcherFields,bool, numbers, INDEXED_CUBE_FIELDS, indexedCubeControlState, indexedCubeLabel, CANDLE_LABELS, candleControlLit, CHORUS_FIELDS, CHORUS_LABELS, chorusControlState, isHivePlan, hiveControlHoney, MUSHROOM_DEFAULTS, isMushroomPlan, mushroomControlVariant, snowControlLayers, farmlandControlWet, cocoaControlStage, caveVineControlState, FIELDS, MODEL_FIELDS, MECHANISM_LABELS, trackFields, OTHER_MODELS, OTHER_LABELS, MOSS_LABELS, mossControlState, POT_FACES, POT_LABELS} from './controls-families.mjs';
import {bannerControlSpec,bannerControlState} from './banner.mjs';
export function createPreviewControls(TEXT) {
 if(!dictionary(TEXT)||!dictionary(TEXT.en)||!dictionary(TEXT.ru))throw new Error('Invalid preview control labels');
function previewFields(catalog,plan) {
 if(plan.model==='candle')candleControlLit(plan.state);
 const indexedCube=indexedCubeControlState(plan,plan.state);
 if(isMushroomPlan(plan))mushroomControlVariant(plan,plan.state);
 if(isHivePlan(plan))hiveControlHoney(plan.state);
 if(plan.model==='snow_layer')snowControlLayers(plan.state);
 if(plan.model==='farmland')farmlandControlWet(plan.state);
 if(plan.model==='cocoa')cocoaControlStage(plan.state);
 if(own(CHORUS_FIELDS,plan.model))chorusControlState(plan,plan.state);
 if(plan.model==='pale_moss_carpet')mossControlState(plan.state);
 if(plan.model==='cave_vines'||plan.model==='cave_vines_part')caveVineControlState(plan,plan.state);
 const route=catalog.stateRoutes?.[plan.object.id],group=route?catalog.stateGroups?.[route.card]:null;
 const fields=[...(FIELDS[plan.object.card]??[]),...(MODEL_FIELDS[plan.model]??[]),...trackFields(plan)].filter(([key])=>!(plan.model==='chest'&&plan.object.id==='ender_chest'&&key==='double'));
 if(plan.model==='cauldron')fields.push(cauldronField(plan));
 if(plan.model==='cage'){const count={mob_spawner:1,trial_spawner:12,vault:8}[plan.object.id];if(!count)throw new Error('Unknown cage control object');fields.push(['variant',numbers(count),0]);}
 if(indexedCube)fields.push(INDEXED_CUBE_FIELDS[plan.object.id]);
 const leafField=leafPreviewField(plan);if(leafField)fields.push(leafField);
 const signField=signPreviewField(plan);if(signField)fields.push(signField);
 if(isMushroomPlan(plan))fields.push(['variant',numbers(16),MUSHROOM_DEFAULTS[plan.object.id]]);
 if(isHivePlan(plan))fields.push(['honey',bool,false]);
 if(plan.model==='pitcher')fields.push(...pitcherFields(plan));
 if(plan.model==='stage_cross'||plan.model==='crop') {
  if(!Number.isInteger(plan.stages)||plan.stages<1)throw new Error('Invalid '+plan.model+' control stages');
  const stage=plan.state?.stage??0;
  if(!Number.isInteger(stage)||stage<0||stage>=plan.stages)throw new Error('Invalid '+plan.model+' control stage');
  fields.push(['stage',numbers(plan.stages),0]);
 }
 if(!group||plan.model==='pitcher')return fields.map(([key,options,fallback])=>[key,options.map(option=>[...option]),fallback]);
 return [[group.parameter,Object.keys(group.variants).map(value=>[value,value]),group.default],...fields.filter(([key])=>key!==group.parameter).map(([key,options,fallback])=>[key,options.map(option=>[...option]),fallback])];
}
function previewControlSpec(catalog,plan) {
 const farmlandLabels={wet:['Moisture','Влажность'],wet_off:['Dry','Сухая'],wet_on:['Moist','Увлажнённая']};
 const azaleaLabels={potted:['Pot','Горшок'],potted_off:['Without pot','Без горшка'],potted_on:['Potted','В горшке']};
 const vineLabels={berries:['Glow berries','Светящиеся ягоды'],berries_off:['Without berries','Без ягод'],berries_on:['With berries','С ягодами']};
 const pitcherLabels={stage:['Growth stage','Стадия роста'],pod:['Pod','Стручок'],pod_on:['With pod','Со стручком'],pod_off:['Without pod','Без стручка']};
 const fields=previewFields(catalog,plan),label=(key,fallback=key)=>['en','ru'].map((lang,index)=>TEXT[lang][plan.model+'_'+key]??MECHANISM_LABELS[plan.model+'_'+key]?.[index]??(OTHER_MODELS.includes(plan.model)?OTHER_LABELS[key]?.[index]:undefined)??(plan.model==='candle'?CANDLE_LABELS[key]?.[index]:undefined)??indexedCubeLabel(plan,key)?.[index]??leafPreviewLabel(plan,key)?.[index]??signPreviewLabel(plan,key)?.[index]??(plan.model==='snow_layer'&&key==='layers'?['Layers','Слои'][index]:plan.model==='farmland'&&own(farmlandLabels,key)?farmlandLabels[key][index]:own(CHORUS_FIELDS,plan.model)&&own(CHORUS_LABELS,key)?CHORUS_LABELS[key][index]:(plan.model==='cave_vines'||plan.model==='cave_vines_part')&&own(vineLabels,key)?vineLabels[key][index]:plan.model==='pitcher'&&own(pitcherLabels,key)?pitcherLabels[key][index]:(plan.model==='azalea'||plan.model==='potted_azalea')&&own(azaleaLabels,key)?azaleaLabels[key][index]:(plan.model==='stage_cross'||plan.model==='crop'||plan.model==='cocoa')&&key==='stage'?['Growth stage','Стадия роста'][index]:TEXT[lang][key]??TEXT[lang][fallback]??fallback));
 const schema=fields.map(([key,options])=>({key,label:label(key),values:options.map(([name,value])=>({value,label:label(key+'_'+name,name)}))}));
 const state=Object.fromEntries(fields.map(([key,,fallback])=>[key,plan.state[key]??fallback]));
 if(isMushroomPlan(plan))schema.find(field=>field.key==='variant').label=['en','ru'].map((lang,index)=>TEXT[lang][plan.object.id+'_variant']??['Variant','Вариант'][index]);
 if(isHivePlan(plan)) {
  const item=schema.find(field=>field.key==='honey');
  item.label=['en','ru'].map((lang,index)=>TEXT[lang][plan.object.id+'_honey']??['Honey','Мёд'][index]);
  for(const option of item.values) {
   const name=option.value?'on':'off',labels=option.value?['With honey','С мёдом']:['Without honey','Без мёда'];
   option.label=['en','ru'].map((lang,index)=>TEXT[lang][plan.object.id+'_honey_'+name]??labels[index]);
  }
 }
 if(plan.model==='pale_moss_carpet') {
  for(const item of schema) {
   item.label=['en','ru'].map((lang,index)=>TEXT[lang][plan.model+'_'+item.key]??MOSS_LABELS[item.key][index]);
   for(const option of item.values) {
    const name=typeof option.value==='boolean'?(option.value?'on':'off'):option.value;
    const labels={off:['Lower','Нижняя'],on:['Upper','Верхняя'],none:['None','Нет'],short:['Short','Короткий'],tall:['Tall','Высокий']}[name];
    option.label=['en','ru'].map((lang,index)=>TEXT[lang][plan.model+'_'+item.key+'_'+name]??labels[index]);
   }
  }
 }
 if(plan.forms) {
  if(!dictionary(plan.forms)||!own(plan.forms,plan.object.form)||schema.some(item=>item.key==='form'))throw new Error('Invalid preview form controls');
  schema.unshift({key:'form',label:label('form'),values:Object.keys(plan.forms).map(value=>({value,label:label('form_'+value,value)}))});
  state.form=plan.object.form;
 }
 cauldronFormLabels(plan,schema);
 bannerControlSpec(catalog,plan,schema,state);
 if(plan.model==='decorated_pot') {
  const record=catalog.records?.[plan.object.id],patterns=record?.potteryPatterns,selected=plan.state.patterns??{};
  if(!dictionary(patterns)||!own(patterns,'brick')||!dictionary(selected)||!Array.isArray(record.paths)||Object.values(patterns).some(path=>typeof path!=='string'||!record.paths.includes(path)))throw new Error('Invalid decorated pot controls');
  for(const face of POT_FACES) {
   const key='pattern_'+face,value=selected[face]??'brick';
   if(typeof value!=='string'||!own(patterns,value))throw new Error('Invalid decorated pot control value: '+face);
   schema.push({key,label:[TEXT.en[face]+' side',TEXT.ru[face]+' — узор'],values:Object.keys(patterns).map(value=>({value,label:[...(POT_LABELS[value]??[value,value])]}))});
   state[key]=value;
  }
 }
 return {schema:schema.length?schema:null,state};
}
/* The display menu (block, icon or carried) is offered only for cards that declare icons or a carried view. It is added here, outside previewControlSpec, so model schemas stay unchanged. */
function iconPaths(catalog,plan) {
 const record=catalog.records?.[plan.object.id];
 if(!record||record.model==='sprite')return [];
 const route=catalog.stateRoutes?.[plan.object.id],group=route?catalog.stateGroups?.[route.card]:null;
 const ids=plan.forms?Object.values(plan.forms).flatMap(id=>Object.values(catalog.stateGroups?.[id]?.variants??{native:id})):group?Object.values(group.variants):[plan.object.id];
 return ids.flatMap(id=>catalog.records?.[id]?.icons??[]);
}
/* In the icon view the menu holds only the view choice: form and model state belong to the block view and are offered again when it is chosen. The carried view keeps the block menu; the view is always chosen by hand. */
function previewMenuSpec(catalog,plan) {
 const base=previewControlSpec(catalog,plan),icons=iconPaths(catalog,plan).length>0,carried=plan.carried===true;
 if(!icons&&!carried)return base;
 const values=[{value:'model',label:['Block','Блок']}];
 if(icons)values.push({value:'sprite',label:['Icon','Иконка']});
 if(carried)values.push({value:'carried',label:['Carried','Carried']});
 const view={key:'view',label:['Display','Вид'],values};
 if(plan.mode==='sprite')return {schema:[view],state:{view:'sprite'}};
 const schema=base.schema?[...base.schema]:[];
 schema.splice(schema[0]?.key==='form'?1:0,0,view);
 return {schema,state:{...base.state,view:plan.view==='carried'?'carried':'model'}};
}
/* Translate flat picker fields into the resolver's model state; PNG, form and view stay separate. The icon view offers no form field, so the current form is kept. */
function previewControlSelection(plan,values) {
 if(!dictionary(values))throw new Error('Invalid preview control values');
 const {form:picked,texture,view,...chosen}=values,form=picked===undefined&&plan.forms?plan.object.form:picked,state={...plan.state,...chosen};
 cauldronFormState(plan,form,state);
 bannerControlState(plan,state);
 if(plan.model==='candle')state.lit=candleControlLit(state);
 const indexedCube=indexedCubeControlState(plan,state);if(indexedCube)Object.assign(state,indexedCube);
 const leafState=leafControlState(plan,state);if(leafState)Object.assign(state,leafState);
 const signState=signControlState(plan,state);if(signState)Object.assign(state,signState);
 if(isMushroomPlan(plan))state.variant=mushroomControlVariant(plan,state);
 if(isHivePlan(plan))state.honey=hiveControlHoney(state);
 if(plan.model==='snow_layer')state.layers=snowControlLayers(state);
 if(plan.model==='farmland')state.wet=farmlandControlWet(state);
 if(plan.model==='cocoa')state.stage=cocoaControlStage(state);
 if(own(CHORUS_FIELDS,plan.model))Object.assign(state,chorusControlState(plan,state));
 if(plan.model==='cave_vines'||plan.model==='cave_vines_part')Object.assign(state,caveVineControlState(plan,state));
 if(plan.model==='pitcher')Object.assign(state,pitcherControlState(plan,state));
 if(plan.model==='pale_moss_carpet')Object.assign(state,mossControlState(state));
 if(plan.model==='decorated_pot') {
  const patterns={};
  for(const face of POT_FACES) {
   const key='pattern_'+face;
   if(!own(chosen,key)||typeof chosen[key]!=='string')throw new Error('Missing decorated pot control: '+face);
   patterns[face]=chosen[key];delete state[key];
  }
  state.patterns=patterns;
 }
 return view===undefined?{form,slot:texture,state}:{form,slot:texture,state,view};
}
/* Texture selection belongs to the view, not to model state. */
function previewTextureField(plan) {
 if(!Array.isArray(plan.paths)||!plan.paths.length||plan.paths.some(path=>typeof path!=='string')||!plan.paths.includes(plan.slot))throw new Error('Invalid preview texture controls');
 return {key:'texture',label:[TEXT.en.texture,TEXT.ru.texture],values:plan.paths.map(path=>({value:path,label:[path,path]}))};
}
 return Object.freeze({previewFields,previewControlSpec,previewMenuSpec,previewControlSelection,previewTextureField});
}
