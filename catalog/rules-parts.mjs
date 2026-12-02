/* catalog/rules-parts.mjs — part bindings and shared constants. Sources: shared, pitcher-parts, utility-parts, aquatic-parts, parts. Map: docs/index.md */

/* ── shared (was catalog/rules/shared.mjs) ── */
const {pitcherPodResources, chorusPlantResources, buddingAmethystResources} = (() => {
/* Shared model resources. Ownership remains with the source objects. */
const pitcherPodResources=Object.freeze({pod_top:'textures/blocks/pitcher_crop_top',pod_bottom:'textures/blocks/pitcher_crop_bottom',pod_side:'textures/blocks/pitcher_crop_side'});
const chorusPlantResources=Object.freeze({stem:'textures/blocks/chorus_plant'});
const buddingAmethystResources=Object.freeze({crystal_small:'textures/blocks/small_amethyst_bud',crystal_medium:'textures/blocks/medium_amethyst_bud',crystal_large:'textures/blocks/large_amethyst_bud',crystal_cluster:'textures/blocks/amethyst_cluster'});
return {pitcherPodResources, chorusPlantResources, buddingAmethystResources};
})();

/* ── pitcher-parts (was catalog/rules/pitcher-parts.mjs) ── */
const {pitcherBindings} = (() => {
function pitcherBindings(record) {
 if(!['pitcher_crop','pitcher_plant'].includes(record.id))throw new Error('Unknown pitcher object: '+record.id);
 const faces=record.faces??{},single=(paths,label)=>{
  if(!Array.isArray(paths)||paths.length!==1)throw new Error('Missing or ambiguous pitcher '+label);return paths;
 };
 const bindings={};
 if(record.id==='pitcher_plant') {
  for(const [role,path] of Object.entries(pitcherPodResources))bindings[role]=[path];
  bindings.lower_4=single(faces.down,'lower part');bindings.upper_4=single(faces.up,'upper part');
 } else {
  bindings.pod_top=single(faces.up,'pod top');bindings.pod_bottom=single(faces.down,'pod bottom');bindings.pod_side=single(faces.north,'pod side');
  const lower=record.variants?.south,upper=record.variants?.east;
  if(!Array.isArray(lower)||lower.length!==4||!Array.isArray(upper)||upper.length!==2)throw new Error('Incomplete pitcher growth sequence');
  for(let i=0;i<4;i++)bindings['lower_'+(i+1)]=[lower[i]];
  for(let i=0;i<2;i++)bindings['upper_'+(i+3)]=[upper[i]];
 }
 return bindings;
}
return {pitcherBindings};
})();

/* ── utility-parts (was catalog/rules/utility-parts.mjs) ── */
const {utilityBindings} = (() => {
/* Named resources for utility models, independent of edited slots. */
const FIXED_PRIMITIVES=Object.freeze({
 mycelium:['cube',{up:'mycelium_top',down:'dirt',side:'mycelium_side'},2],
 wooden_button:['button','planks_oak',6],wooden_pressure_plate:['plate','planks_oak',6],
 stone_button:['button','stone',7],stone_pressure_plate:['plate','stone',7],
 normal_stone_stairs:['stairs','stone',7],stone_brick_stairs:['stairs','stonebrick',4],
 prismarine_stairs:['stairs','prismarine_rough',3],
 sandstone_stairs:['stairs',{up:'sandstone_top',down:'sandstone_bottom',side:'sandstone_normal'},4],
 red_sandstone_stairs:['stairs',{up:'red_sandstone_top',down:'red_sandstone_bottom',side:'red_sandstone_normal'},4]
});
function utilityBindings(record) {
 const single=(paths,label)=>{
  if(!Array.isArray(paths)||paths.length!==1||typeof paths[0]!=='string'||!record.paths.includes(paths[0]))throw new Error('Missing or ambiguous '+label);
  return [...paths];
 };
 const named=(paths,name)=>single([...new Set(paths??[])].filter(path=>typeof path==='string'&&path.split('/').pop()===name),name);
 if(Object.hasOwn(FIXED_PRIMITIVES,record.id)) {
  const [model,name,count]=FIXED_PRIMITIVES[record.id];
  if(record.model!==model)return null;
  const bindings={};
  for(const face of ['up','down','north','south','east','west']) {
   const paths=record.variants?.[face];
   if(!Array.isArray(paths)||paths.length!==count)throw new Error('Incomplete indexed primitive resources: '+record.id+': '+face);
   bindings[face]=named(paths,typeof name==='string'?name:(name[face]??name.side));
  }
  return bindings;
 }
 if(record.model==='emissive_cross') {
  const specs={open_eyeblossom:['eyeblossom_stem_blooming','eyeblossom_eyes_blooming'],firefly_bush:['firefly_bush','firefly_bush_firefly']};
  const names=Object.hasOwn(specs,record.id)?specs[record.id]:null;
  if(!names)throw new Error('Unknown emissive plant object');
  const paths=record.variants?.up;
  if(!Array.isArray(paths)||paths.length!==2)throw new Error('Incomplete emissive plant resources');
  const plant=single([paths[0]],'emissive plant body'),glow=single([paths[1]],'emissive plant glow');
  if(plant[0].split('/').pop()!==names[0]||glow[0].split('/').pop()!==names[1])throw new Error('Unexpected emissive plant texture order');
  return {plant,glow};
 }
 if(record.model==='mangrove_propagule') {
  if(record.id!=='mangrove_propagule')throw new Error('Unknown mangrove propagule object');
  const paths=record.variants?.up;
  if(!Array.isArray(paths)||paths.length!==2)throw new Error('Incomplete mangrove propagule resources');
  return {ground:single([paths[0]],'ground propagule'),hanging:single([paths[1]],'hanging propagule')};
 }
 if(record.model==='chorus_flower') {
  if(record.id!=='chorus_flower')throw new Error('Unknown chorus flower object');
  const paths=record.variants?.up;
  if(!Array.isArray(paths)||paths.length!==2)throw new Error('Incomplete chorus flower resources');
  return {live:single([paths[0]],'chorus flower live'),dead:single([paths[1]],'chorus flower dead'),stem:[chorusPlantResources.stem]};
 }
 if(record.model==='cage') {
  const counts={mob_spawner:1,trial_spawner:12,vault:8},count=Object.hasOwn(counts,record.id)?counts[record.id]:0;
  if(!count)throw new Error('Unknown cage object');
  const bindings={};
  for(const face of ['up','down','north','south','east','west']) {
   const paths=record.variants?.[face];
   if(!Array.isArray(paths)||paths.length!==count)throw new Error('Incomplete cage variants: '+face);
   for(let variant=0;variant<count;variant++)bindings['variant_'+variant+'_'+face]=single([paths[variant]],'cage '+face+' variant '+variant);
  }
  return bindings;
 }
 if(record.model==='composter') {
  if(record.id!=='composter')throw new Error('Unknown composter object');
  const top=record.variants?.up,f=record.faces??{};
  if(!Array.isArray(top)||top.length!==3)throw new Error('Incomplete composter resources');
  return {rim:single([top[0]],'composter rim'),compost:single([top[1]],'composter compost'),ready:single([top[2]],'composter ready'),bottom:single(f.down,'composter bottom'),side:single(f.north,'composter side')};
 }
 if(record.model==='grass_path') {
  if(record.id!=='grass_path')throw new Error('Unknown grass path object');
  const f=record.faces??{};
  return Object.fromEntries(['up','down','north','south','east','west'].map(face=>[face,face==='down'?named(f[face],'dirt'):single(f[face],'grass path '+face)]));
 }
 if(record.model==='farmland') {
  if(record.id!=='farmland')throw new Error('Unknown farmland object');
  const top=record.variants?.up,f=record.faces??{};
  if(!Array.isArray(top)||top.length!==2)throw new Error('Incomplete farmland top variants');
  return {wet:single([top[0]],'farmland wet top'),dry:single([top[1]],'farmland dry top'),bottom:single(f.down,'farmland bottom'),side:single(f.north,'farmland side')};
 }
 if(record.model==='barrel') {
  if(record.id!=='barrel')throw new Error('Unknown barrel object');
  const top=record.variants?.north,f=record.faces??{};
  if(!Array.isArray(top)||top.length!==2)throw new Error('Incomplete barrel top variants');
  return {top_closed:single([top[0]],'barrel closed top'),top_open:single([top[1]],'barrel open top'),bottom:single(f.south,'barrel bottom'),side:single(f.up,'barrel side')};
 }
 if(record.model==='dried_ghast') {
  if(record.id!=='dried_ghast')throw new Error('Unknown dried ghast object');
  const bindings={},faces=['up','down','north','south','east','west','tent'];
  for(const face of faces) {
   const paths=face==='tent'?record.carriedVariants?.up:record.variants?.[face];
   if(!Array.isArray(paths)||paths.length!==4)throw new Error('Incomplete dried ghast stages: '+face);
   for(let stage=0;stage<4;stage++)bindings['stage_'+stage+'_'+face]=single([paths[stage]],'dried ghast '+face+' stage '+stage);
  }
  return bindings;
 }
 if(record.model==='pointed_dripstone') {
  if(record.id!=='pointed_dripstone')throw new Error('Unknown pointed dripstone object');
  return Object.fromEntries(['down','up'].flatMap(direction=>['base','middle','frustum','tip','tip_merge'].map(part=>[direction+'_'+part,named(record.paths,'pointed_dripstone_'+direction+'_'+(part==='tip_merge'?'merge':part))])));
 }
 if(record.model==='sculk_sensor') {
  if(!['sculk_sensor','calibrated_sculk_sensor'].includes(record.id))throw new Error('Unknown sensor object');
  const f=record.faces??{},c=record.carried??{},parts={top:single(f.up,'sensor top'),bottom:single(f.down,'sensor bottom'),side:single(f.north,'sensor side'),tendril_off:named(c.up,'sculk_sensor_tendril_inactive'),tendril_on:named(c.north,'sculk_sensor_tendril_active')};
  if(record.id==='calibrated_sculk_sensor'){parts.input=single(f.south,'sensor input');parts.amethyst=named(c.south,'calibrated_sculk_sensor_amethyst');}
  return parts;
 }
 if(record.model==='sculk_shrieker') {
  if(record.id!=='sculk_shrieker')throw new Error('Unknown shrieker object');
  const f=record.faces??{},inner=record.carried?.up;
  return {top:single(f.up,'shrieker top'),bottom:single(f.down,'shrieker bottom'),side:single(f.north,'shrieker side'),inner:named(inner,'sculk_shrieker_inner_top'),inner_summon:named(inner,'sculk_shrieker_can_summon_inner_top')};
 }
 if(record.model==='sculk_catalyst') {
  if(record.id!=='sculk_catalyst')throw new Error('Unknown catalyst object');
  const f=record.faces??{};
  return {bottom:single(f.down,'catalyst bottom'),top:named(f.up,'sculk_catalyst_top'),top_bloom:named(f.up,'sculk_catalyst_top_bloom'),side:named(f.north,'sculk_catalyst_side'),side_bloom:named(f.north,'sculk_catalyst_side_bloom')};
 }
 if(record.model==='decorated_pot') {
  if(record.id!=='decorated_pot')throw new Error('Unknown decorated pot object');
  const paths=[...new Set(Object.values(record.faces??{}).flat())];
  const find=part=>single(paths.filter(path=>typeof path==='string'&&path.split('/').pop()==='decorated_pot_'+part),'decorated pot '+part);
  return {side:find('side'),base:find('base')};
 }
 if(record.model==='cauldron') {
  if(!['cauldron','lava_cauldron'].includes(record.id))throw new Error('Unknown cauldron object');
  const f=record.faces??{},liquid=record.id==='lava_cauldron'?{lava:f.east}:{water:f.east,colored_water:f.west};
  return Object.fromEntries(Object.entries({rim:f.up,bottom:f.down,wall:f.north,floor:f.south,...liquid}).map(([role,paths])=>[role,single(paths,'cauldron '+role)]));
 }
 if(record.model==='cocoa') {
  if(record.id!=='cocoa')throw new Error('Unknown cocoa object');
  const paths=record.variants?.up;
  if(!Array.isArray(paths)||paths.length!==3)throw new Error('Incomplete cocoa stages');
  return Object.fromEntries(paths.map((path,i)=>['stage_'+i,single([path],'cocoa stage '+i)]));
 }
 if(record.model==='daylight') {
  if(!['daylight_detector','daylight_detector_inverted'].includes(record.id))throw new Error('Unknown daylight object');
  const paths=record.variants?.up,f=record.faces??{};
  if(!Array.isArray(paths)||paths.length!==2)throw new Error('Incomplete daylight modes');
  return {day:single([paths[0]],'daylight day'),inverted:single([paths[1]],'daylight inverted'),bottom:single(f.down,'daylight bottom'),side:single(f.north,'daylight side')};
 }
 return null;
}
return {utilityBindings};
})();

/* ── aquatic-parts (was catalog/rules/aquatic-parts.mjs) ── */
const {aquaticBindings} = (() => {
/* Exact owned resource roles for the pinned aquatic definitions. */
const SPECS=Object.freeze({
 kelp:{body_a:['north','kelp_a'],body_b:['south','kelp_b'],body_c:['up','kelp_c'],body_d:['down','kelp_d'],head:['east','kelp_top'],head_bulb:['west','kelp_top_bulb']},
 seagrass:{short:['up','seagrass'],lower_a:['down','seagrass_doubletall_bottom_a'],upper_a:['north','seagrass_doubletall_top_a'],lower_b:['south','seagrass_doubletall_bottom_b'],upper_b:['west','seagrass_doubletall_top_b']}
});
function bubbleBindings(record) {
 if(record.id!=='bubble_column')throw new Error('Unknown bubble column object');
 const result={};
 for(const [part,face,count] of [['up_top','up',4],['down_top','down',4],['outer','north',8],['inner','south',2]]) {
  const paths=record.variants?.[face];
  if(!Array.isArray(paths)||paths.length!==count)throw new Error('Incomplete bubble column variants: '+part);
  for(let index=0;index<count;index++) {
   const suffix=String.fromCharCode(97+index),path=paths[index];
   if(typeof path!=='string'||path!=='textures/blocks/bubble_column_'+part+'_'+suffix||!record.paths.includes(path))throw new Error('Invalid or unowned bubble column resource: '+part+'_'+suffix);
   result[part+'_'+suffix]=[path];
  }
 }
 return result;
}
function aquaticBindings(record) {
 if(record.model==='bubble_column'||(record.model==='sprite'&&record.id==='bubble_column'))return bubbleBindings(record);
 if(!Object.hasOwn(SPECS,record.model))return null;
 if(record.id!==record.model)throw new Error('Unknown aquatic plant object');
 const result={};
 for(const [role,[face,name]] of Object.entries(SPECS[record.model])) {
  const paths=record.faces?.[face];
  if(!Array.isArray(paths)||paths.length!==1||typeof paths[0]!=='string'||!record.paths.includes(paths[0])||paths[0].split('/').pop()!==name)throw new Error('Missing or ambiguous aquatic plant role: '+role);
  result[role]=[paths[0]];
 }
 return result;
}
return {aquaticBindings};
})();

/* ── parts (was catalog/rules/parts.mjs) ── */
const {modelPartBindings} = (() => {
/* Named model parts are declared from owned resources, independently of edited slots. */
const FACE_STAGE_ORDER=Object.freeze({sweet_berry_bush:Object.freeze(['down','up','north','east'])});
function modelPartBindings(record) {
 const aquatic=aquaticBindings(record);if(aquatic)return aquatic;
 if(record.model==='stage_cross') {
  const order=Object.hasOwn(FACE_STAGE_ORDER,record.id)?FACE_STAGE_ORDER[record.id]:null;
  const paths=order?order.map(face=>{
   const rows=record.faces?.[face];
   if(!Array.isArray(rows)||rows.length!==1)throw new Error('Missing or ambiguous stage face: '+face);
   return rows[0];
  }):record.variants?.up;
  if(!Array.isArray(paths)||!paths.length||paths.some(path=>typeof path!=='string'||!record.paths.includes(path)))throw new Error('Missing or invalid staged cross sequence');
  return Object.fromEntries(paths.map((path,index)=>['stage_'+index,[path]]));
 }
 if(record.model==='flower') {
  const parts={up:record.faces?.up,down:record.faces?.down};
  for(const [role,paths] of Object.entries(parts))if(!Array.isArray(paths)||paths.length!==1||typeof paths[0]!=='string'||!record.paths.includes(paths[0]))throw new Error('Missing or ambiguous tall plant half: '+role);
  return {up:[...parts.up],down:[...parts.down]};
 }
 if(record.model==='stem') {
  if(!['pumpkin_stem','melon_stem'].includes(record.id))throw new Error('Unknown crop stem object');
  const paths=record.variants?.up;
  if(!Array.isArray(paths)||paths.length!==2||Array.from(paths).some(path=>typeof path!=='string'||!record.paths.includes(path)))throw new Error('Incomplete crop stem resources');
  return {stem:[paths[0]],upperstem:[paths[1]]};
 }
 if(record.model==='cave_vines'||record.model==='cave_vines_part') {
  const whole=record.id==='cave_vines',body=record.id==='cave_vines_body_with_berries',head=record.id==='cave_vines_head_with_berries';
  if((record.model==='cave_vines'&&!whole)||(record.model==='cave_vines_part'&&!body&&!head))throw new Error('Unknown cave vine object');
  const parts=whole?{body:'up',head:'down'}:{[body?'body':'head']:'up'},bindings={};
  for(const [part,face] of Object.entries(parts)) {
   const paths=record.variants?.[face];
   if(!Array.isArray(paths)||paths.length!==2||Array.from(paths).some(path=>typeof path!=='string'||!record.paths.includes(path)))throw new Error('Incomplete cave vine variants: '+part);
   bindings[part+'_plain']=[paths[0]];bindings[part+'_berries']=[paths[1]];
  }
  return bindings;
 }
 const utility=utilityBindings(record);if(utility)return utility;
 if(record.model==='lightning_rod') {
  const paths=record.variants?.up;
  if(!Array.isArray(paths)||paths.length!==2||paths.some(path=>typeof path!=='string'||!record.paths.includes(path)))throw new Error('Missing or invalid lightning rod variants');
  return {off:[paths[0]],on:[paths[1]]};
 }
 if(record.model==='pitcher')return pitcherBindings(record);
 if(record.model==='sniffer_egg') {
  if(record.id!=='sniffer_egg')throw new Error('Unknown sniffer egg object');
  const faces=['up','down','north','south','east','west'],variants=record.variants,count=variants?.up?.length;
  if(!Number.isInteger(count)||count<1)throw new Error('Missing sniffer egg stages');
  const bindings={};
  for(const face of faces) {
   const paths=variants[face];
   if(!Array.isArray(paths)||paths.length!==count)throw new Error('Mismatched sniffer egg stages: '+face);
   for(let stage=0;stage<count;stage++) {
    const path=paths[stage];
    if(typeof path!=='string'||!record.paths.includes(path))throw new Error('Invalid sniffer egg resource: '+face);
    bindings['stage_'+stage+'_'+face]=[path];
   }
  }
  return bindings;
 }
 if(record.model!=='flowerbed'&&record.model!=='sunflower')return null;
 const candidates=[...new Set(Object.values(record.faces??{}).flat())];
 if(record.model==='sunflower') {
  if(record.id!=='sunflower')throw new Error('Unknown sunflower object: '+record.id);
  const find=part=>{
   const paths=candidates.filter(path=>{const name=path.split('/').pop();return name==='sunflower_'+part||name==='double_plant_sunflower_'+part;});
   if(paths.length!==1)throw new Error('Missing or ambiguous sunflower part: '+part);return paths;
  };
  const up=record.faces?.up,down=record.faces?.down;
  if(!Array.isArray(up)||up.length!==1||!Array.isArray(down)||down.length!==1)throw new Error('Missing or ambiguous sunflower stem');
  return {up,down,front:find('front'),back:find('back')};
 }
 if(!['pink_petals','wildflowers'].includes(record.id))throw new Error('Unknown flowerbed object: '+record.id);
 const find=name=>{
  const paths=candidates.filter(path=>path.split('/').pop()===name);
  if(paths.length!==1)throw new Error('Missing or ambiguous flowerbed part: '+name);
  return paths;
 };
 return {flower:find(record.id),stem:find(record.id+'_stem')};
}
return {modelPartBindings};
})();

export {pitcherPodResources, chorusPlantResources, buddingAmethystResources, pitcherBindings, utilityBindings, aquaticBindings, modelPartBindings};
