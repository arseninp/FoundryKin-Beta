/* catalog/policy.mjs — model policy, material families. Sources: models, model-policy, material-families. Map: docs/index.md */
import {CANDLE_CAKE_PATTERN} from './rules-identity.mjs';

/* ── models (was catalog/rules/models.mjs) ── */
const {SPECIAL_MODELS, SPECIAL_PATTERNS} = (() => {
/* Explicit model assignments for special objects. Add new models here; unlisted objects stay unresolved rather than becoming cubes. */
const SPECIAL_MODELS = Object.freeze({
  allow: 'cube', deny: 'cube', border_block: 'cube', barrier: 'cube', structure_void: 'cube',
  slime: 'slime', honey_block: 'honey_block',
  farmland: 'farmland', snow_layer: 'snow_layer', bed: 'bed',
  chest: 'chest', trapped_chest: 'chest', ender_chest: 'chest',
  bell: 'bell',
  standing_banner: 'banner', wall_banner: 'banner',
  skeleton_skull: 'skull', wither_skeleton_skull: 'skull', creeper_head: 'skull', zombie_head: 'skull', piglin_head: 'skull', dragon_head: 'skull', player_head: 'skull',
  bee_nest: 'cube', beehive: 'cube',
  crafter: 'cube', suspicious_sand: 'cube', suspicious_gravel: 'cube',
  fence_gate: 'gate',
  composter: 'composter', scaffolding: 'scaffolding',
  red_mushroom_block: 'cube',
  mob_spawner: 'cage', trial_spawner: 'cage', vault: 'cage',
  chorus_plant: 'chorus_plant', chorus_flower: 'chorus_flower',
  ladder: 'ladder', lectern: 'lectern', lever: 'lever',
  hopper: 'hopper', grindstone: 'grindstone', frame: 'frame', glow_frame: 'frame',
  cauldron: 'cauldron', lava_cauldron: 'cauldron', cocoa: 'cocoa', daylight_detector: 'daylight', daylight_detector_inverted: 'daylight',
  flower_pot: 'flower_pot', decorated_pot: 'decorated_pot', conduit: 'conduit',
  fire: 'fire', soul_fire: 'fire',
  bubble_column: 'sprite',
  water: 'water', flowing_water: 'water', lava: 'lava', flowing_lava: 'lava',
  big_dripleaf: 'big_dripleaf', small_dripleaf_block: 'small_dripleaf',
  sculk_sensor: 'sculk_sensor', calibrated_sculk_sensor: 'sculk_sensor', sculk_shrieker: 'sculk_shrieker', sculk_catalyst: 'sculk_catalyst', cactus: 'cactus',
  pointed_dripstone: 'pointed_dripstone', dried_ghast: 'dried_ghast', barrel: 'barrel',
  lilac: 'flower', rose_bush: 'flower', peony: 'flower',
  tall_grass: 'flower', large_fern: 'flower',
  nether_wart: 'stage_cross', torchflower_crop: 'stage_cross', sweet_berry_bush: 'stage_cross',
  bush: 'cross', cactus_flower: 'cross', closed_eyeblossom: 'cross',
  open_eyeblossom: 'emissive_cross', firefly_bush: 'emissive_cross',
  crimson_roots: 'cross', warped_roots: 'cross',
  sunflower: 'sunflower',
  spore_blossom: 'spore_blossom',
  pink_petals: 'flowerbed', wildflowers: 'flowerbed',
  golden_dandelion: 'cross', torchflower: 'cross', poplar_sapling: 'cross', deadbush: 'cross',
  short_dry_grass: 'cross', tall_dry_grass: 'cross', crimson_fungus: 'cross', warped_fungus: 'cross',
  fern: 'cross', short_grass: 'cross', reeds: 'cross', nether_sprouts: 'cross', hanging_roots: 'cross', web: 'cross',
  tube_coral: 'cross', brain_coral: 'cross', bubble_coral: 'cross', fire_coral: 'cross', horn_coral: 'cross',
  dead_tube_coral: 'cross', dead_brain_coral: 'cross', dead_bubble_coral: 'cross', dead_fire_coral: 'cross', dead_horn_coral: 'cross',
  iron_bars: 'bars', end_rod: 'end_rod', heavy_core: 'heavy_core',
  grass_path: 'grass_path', enchanting_table: 'enchanting_table', stonecutter_block: 'stonecutter', sea_pickle: 'sea_pickle',
  wheat: 'crop', carrots: 'crop', potatoes: 'crop', beetroot: 'crop', turtle_egg: 'turtle_egg',
  pumpkin_stem: 'stem', melon_stem: 'stem',
  sniffer_egg: 'sniffer_egg', dragon_egg: 'dragon_egg',
  pitcher_crop: 'pitcher', pitcher_plant: 'pitcher',
  redstone_wire: 'redstone_wire',
  rail: 'track', golden_rail: 'track', detector_rail: 'track', activator_rail: 'track',
  seagrass: 'seagrass', kelp: 'kelp',
  mangrove_propagule: 'mangrove_propagule',
  weeping_vines: 'vines', twisting_vines: 'vines',
  cave_vines: 'cave_vines', cave_vines_body_with_berries: 'cave_vines_part', cave_vines_head_with_berries: 'cave_vines_part',
  portal: 'portal', end_portal_frame: 'end_portal_frame', trip_wire: 'tripwire', tripwire_hook: 'tripwire_hook'
});
const SPECIAL_PATTERNS = Object.freeze([
  [CANDLE_CAKE_PATTERN, 'cake'],
  [/^(?:dead_)?(?:tube|brain|bubble|fire|horn)_coral_(?:wall_)?fan$/, 'cross'],
  [/_shelf$/, 'shelf'],
  [/^(?:undyed|white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|silver|cyan|purple|blue|brown|green|red|black)_shulker_box$/, 'shulker_box'],
  [/^(?:waxed_)?(?:(?:exposed|weathered|oxidized)_)?copper_golem_statue$/, 'copper_golem_statue'],
  [/^(?:waxed_)?(?:(?:exposed|weathered|oxidized)_)?copper_chest$/, 'chest'],
  [/^(?:waxed_)?(?:(?:exposed|weathered|oxidized)_)?copper_bars$/, 'bars'],
  [/^(?:waxed_)?(?:(?:exposed|weathered|oxidized)_)?lightning_rod$/, 'lightning_rod']
].map(pair => Object.freeze(pair)));
return {SPECIAL_MODELS, SPECIAL_PATTERNS};
})();

/* ── model-policy (was catalog/model-policy.mjs) ── */
const {planModelAssignments} = (() => {
/* Explicit presentation policy. Unknown objects never receive a fallback cube. */
const own = (o,k) => Object.hasOwn(o,k);
const dictionary = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const CUBES = new Set([
 'stone','cobblestone','bedrock','dirt','sand','gravel','glass','obsidian','netherrack','end_stone','clay','ice','packed_ice','blue_ice','magma',
 'furnace','lit_furnace','blast_furnace','lit_blast_furnace','smoker','lit_smoker','redstone_lamp','lit_redstone_lamp','sea_lantern',
 'amethyst_block','ancient_debris','andesite','azalea_leaves_flowered','bamboo_block','bamboo_mosaic','basalt','blackstone','bone_block','bookshelf','brick_block',
 'brown_mushroom_block','budding_amethyst','calcite','cartography_table','chain_command_block','chiseled_bookshelf','chiseled_cinnabar','chiseled_deepslate',
 'chiseled_nether_bricks','chiseled_polished_blackstone','chiseled_quartz_block','chiseled_red_sandstone','chiseled_resin_bricks','chiseled_sandstone',
 'chiseled_stone_bricks','chiseled_sulfur','chiseled_tuff','chiseled_tuff_bricks','cinnabar','cinnabar_bricks','coal_block','coarse_dirt','cobbled_deepslate',
 'command_block','cracked_deepslate_bricks','cracked_deepslate_tiles','cracked_nether_bricks','cracked_polished_blackstone_bricks','cracked_stone_bricks',
 'crafting_table','creaking_heart','crimson_nylium','crying_obsidian','cut_red_sandstone','cut_sandstone','dark_prismarine','deepslate','deepslate_bricks','deepslate_tiles',
 'diamond_block','diorite','dirt_with_roots','dispenser','dried_kelp_block','dripstone_block','dropper','emerald_block','end_bricks','fletching_table','frosted_ice',
 'gilded_blackstone','glowstone','gold_block','granite','grass_block','hardened_clay','hay_block','honeycomb_block','iron_block','jigsaw','jukebox','lapis_block',
 'lodestone','loom','mangrove_roots','melon_block','mob_spawner','moss_block','mossy_cobblestone','mossy_stone_bricks','mud','mud_bricks','muddy_mangrove_roots',
 'mushroom_stem','mycelium','nether_brick','nether_wart_block','netherite_block','noteblock','observer','ochre_froglight','packed_mud','pale_moss_block',
 'pearlescent_froglight','podzol','polished_andesite','polished_basalt','polished_blackstone','polished_blackstone_bricks','polished_cinnabar','polished_deepslate',
 'polished_diorite','polished_granite','polished_sulfur','polished_tuff','potent_sulfur','powder_snow','prismarine','prismarine_bricks','purpur_block','purpur_pillar',
 'quartz_block','quartz_bricks','quartz_pillar','raw_copper_block','raw_gold_block','raw_iron_block','red_nether_brick','red_sand','red_sandstone','redstone_block',
 'reinforced_deepslate','repeating_command_block','resin_block','resin_bricks','respawn_anchor','sandstone','sculk','shroomlight','slime','smithing_table',
 'smooth_basalt','smooth_quartz','smooth_red_sandstone','smooth_sandstone','smooth_stone','snow','soul_sand','soul_soil','sponge','stone_bricks','structure_block',
 'stripped_bamboo_block','sulfur','sulfur_bricks','target','tinted_glass','tnt','tuff','tuff_bricks','verdant_froglight','warped_nylium','warped_wart_block','wet_sponge'
]);
const CROSS = new Set(['bamboo_sapling','oak_sapling','spruce_sapling','birch_sapling','jungle_sapling','acacia_sapling','dark_oak_sapling','cherry_sapling','pale_oak_sapling','dandelion','poppy','blue_orchid','allium','azure_bluet','red_tulip','orange_tulip','white_tulip','pink_tulip','oxeye_daisy','cornflower','lily_of_the_valley','wither_rose','brown_mushroom','red_mushroom']);
const EXACT = {
 brewing_stand:'brewing',beacon:'beacon',anvil:'anvil',chipped_anvil:'anvil',damaged_anvil:'anvil',
 pale_hanging_moss:'pale_hanging_moss',sulfur_spike:'sulfur_spike',bamboo:'bamboo',azalea:'azalea',flowering_azalea:'azalea',
 bamboo_fence:'bamboo_fence',bamboo_fence_gate:'bamboo_gate',pale_moss_carpet:'pale_moss_carpet',
 redstone_torch:'redstone_torch',unlit_redstone_torch:'redstone_torch',piston:'piston',sticky_piston:'piston',
 unpowered_repeater:'repeater',powered_repeater:'repeater',unpowered_comparator:'comparator',powered_comparator:'comparator',
 campfire:'campfire',soul_campfire:'campfire',torch:'torch',soul_torch:'torch',copper_torch:'torch',
 pumpkin:'pumpkin',carved_pumpkin:'pumpkin',lit_pumpkin:'pumpkin',amethyst_cluster:'amethyst',small_amethyst_bud:'amethyst',medium_amethyst_bud:'amethyst',large_amethyst_bud:'amethyst',
 vine:'decal',glow_lichen:'decal',sculk_vein:'decal',resin_clump:'decal',waterlily:'rail',leaf_litter:'rail',frog_spawn:'rail',
 end_portal:'sprite',end_gateway:'sprite',cake:'cake',trapdoor:'trapdoor'
};
function classify(id) {
 if (own(EXACT,id)) return {model:EXACT[id],reason:'explicit-model'};
 if (own(SPECIAL_MODELS,id)) return {model:SPECIAL_MODELS[id],reason:'special-model'};
 for (const [pattern,model] of SPECIAL_PATTERNS) if (pattern.test(id)) return {model,reason:'special-pattern'};
 if (CUBES.has(id)) return {model:'cube',reason:'explicit-cube'};
 if (CROSS.has(id)) return {model:'cross',reason:'explicit-cross'};
 if (/(^|_)lantern$/.test(id)) return {model:'lantern',reason:'lantern-family'};
 if (/(^|_)chain$/.test(id)) return {model:'chain',reason:'chain-family'};
 if (/_door$/.test(id)) return {model:'door',reason:'door-family'};
 if (/(^|_)candle$/.test(id)) return {model:'candle',reason:'candle-family'};
 if (/^(?:.+_)?(?:standing|wall|hanging)_sign$/.test(id)) return {model:'sign',reason:'sign-family'};
 if (/_bed$/.test(id)) return {model:'bed',reason:'bed-family'};
 if (/(^|_)double_/.test(id)&&/_slab$/.test(id)) return {model:'cube',reason:'double-slab'};
 const form=/_(slab|stairs|wall|fence_gate|fence|button|pressure_plate|pane|carpet|trapdoor)$/.exec(id);
 if(form) return {model:({fence_gate:'gate',pressure_plate:'plate'})[form[1]]??form[1],reason:'form-suffix'};
 if(/_(planks|wool|concrete|terracotta|ore|log|wood|leaves|stained_glass|concrete_powder)$/.test(id)) return {model:'cube',reason:'material-class'};
 if(/^(?:stripped_)?(?:crimson|warped)_(?:stem|hyphae)$/.test(id)) return {model:'cube',reason:'nether-wood-material'};
 if(/^(?:dead_)?(?:tube|brain|bubble|fire|horn)_coral_block$/.test(id)) return {model:'cube',reason:'coral-solid-material'};
 if(/^(?:(?:exposed|weathered|oxidized)_)?(?:copper|copper_block|cut_copper|chiseled_copper|copper_grate|copper_bulb)$/.test(id)) return {model:'cube',reason:'copper-solid-material'};
 return null;
}
function planModelAssignments(blocks, overrides={}) {
 if(!dictionary(blocks)||!dictionary(overrides))throw new Error('Invalid model policy input');
 for(const id of Object.keys(overrides))if(!own(blocks,id))throw new Error('Unknown model override owner: '+id);
 const assignments=Object.create(null),decisions=[],unresolved=[];
 for(const id of Object.keys(blocks).sort()) {
  const base=id.replace(/^waxed_/,'').replace(/^infested_/,'');
  const rule=classify(id)??(base!==id?classify(base==='copper'?'copper_block':base):null);
  if(own(overrides,id)) {
   const value=overrides[id];
   if(!dictionary(value)||typeof value.model!=='string'||!/^[a-z][a-z0-9_-]*$/.test(value.model))throw new Error('Invalid model override: '+id);
   assignments[id]=structuredClone(value);decisions.push({id,model:value.model,reason:'explicit-override'});
  } else if(rule) {assignments[id]={model:rule.model};decisions.push({id,...rule});}
  else unresolved.push(id);
 }
 return {assignments,decisions,unresolved};
}
return {planModelAssignments};
})();

/* ── material-families (was catalog/rules/material-families.mjs) ── */
const {compileFamilies, materialFamilyRules} = (() => {
/* Shared source-family policy for production compilation and build-time reports. */
const FORM= /_(slab|stairs|wall|fence_gate|fence|button|pressure_plate|pane|carpet)$/;
const DOUBLE= /(^|_)double_/;
const SHAPE={slab:'slab',stairs:'stairs',wall:'wall',fence_gate:'gate',fence:'fence',button:'button',pressure_plate:'plate',pane:'pane',carpet:'carpet'};
const own=(o,k)=>Object.hasOwn(o,k);
const LEGACY_FORMS=Object.freeze({
 fence_gate:Object.freeze({base:'oak_planks',form:'gate'}),
 wooden_button:Object.freeze({base:'oak_planks',form:'button'}),
 wooden_pressure_plate:Object.freeze({base:'oak_planks',form:'plate'}),
 normal_stone_slab:Object.freeze({base:'stone',form:'slab'}),
 normal_stone_stairs:Object.freeze({base:'stone',form:'stairs'})
});
function derived(id){return FORM.test(id)||/^double_/.test(id)||/_double_/.test(id)}
function formOf(id){
 const double=/_slab$/.test(id)&&DOUBLE.test(id),source=double?id.replace(DOUBLE,'$1'):id,match=FORM.exec(source);
 return match?{pre:source.slice(0,match.index),form:double?'double_slab':SHAPE[match[1]],single:double?source:null}:null;
}
function keys(entry){const t=entry.textures;if(typeof t==='string')return [t];if(!t||typeof t!=='object'||Array.isArray(t))throw new Error('Invalid block textures');return [...new Set(Object.values(t).filter(x=>typeof x==='string'))]}
function paths(value,out){
 if(typeof value==='string')out.add(value);
 else if(Array.isArray(value))value.forEach(v=>paths(v,out));
 else if(value&&typeof value==='object'&&typeof value.path==='string')out.add(value.path);
}
function material(entry,terrain){
 const out=new Set();
 for(const key of keys(entry)){
  if(!terrain)out.add('key:'+key);
  else if(own(terrain.texture_data,key))paths(terrain.texture_data[key].textures,out);
 }
 return out;
}
function compileFamilies(blocks,terrain=null){
 if(!blocks||typeof blocks!=='object'||Array.isArray(blocks)||!Object.keys(blocks).length)throw new Error('Nonempty block definitions required');
 if(terrain&&(!terrain.texture_data||typeof terrain.texture_data!=='object'))throw new Error('Invalid terrain atlas');
 const ids=Object.keys(blocks).sort(),links={},report={grouped:[],ambiguous:[],standalone:[]},materials={};
 for(const id of ids){if(!blocks[id]||!blocks[id].textures)throw new Error('Missing resource definition: '+id);materials[id]=material(blocks[id],terrain)}
 const shared=(id,base)=>[...materials[id]].some(p=>materials[base].has(p));
 /* Resolve ordinary forms first so double slabs can reuse their material parent. */
 for(const doubles of [false,true])for(const id of ids){
  const legacy=own(LEGACY_FORMS,id)?LEGACY_FORMS[id]:null;
  const match=legacy?{form:legacy.form,single:null}:formOf(id);if(!match||Boolean(match.single)!==doubles)continue;
  const {pre,form,single}=match;
  const candidates=legacy?[legacy.base].filter(x=>own(blocks,x)&&!derived(x)):single&&links[single]?[links[single].base]:[...new Set([pre,pre+'_block',pre+'_planks',pre+'_wool',pre+'_concrete',pre+'s',pre+'_bricks',pre+'_brick'])].filter(x=>x!==id&&own(blocks,x)&&!derived(x));
  const eligible=candidates.filter(x=>shared(id,x));
  if(!eligible.length&&single&&own(blocks,single)&&!links[single]&&shared(id,single))eligible.push(single);
  if(eligible.length===1){links[id]={base:eligible[0],form};report.grouped.push({id,...links[id]})}
  else if(eligible.length>1)report.ambiguous.push({id,candidates:eligible});
  else report.standalone.push({id,candidates,reason:candidates.length?'no-shared-primary-texture':'no-material-parent'});
 }
 const families={},owner={};
 for(const id of ids){
  const link=links[id],base=link?link.base:id;
  if(!own(families,base))families[base]={id:base,variants:[]};
  families[base].variants.push({id,form:link?link.form:'native',resource:structuredClone(blocks[id])});owner[id]=base;
 }
 for(const family of Object.values(families))family.variants.sort((a,b)=>(a.id===family.id?-1:b.id===family.id?1:a.id.localeCompare(b.id)));
 const cards=Object.keys(families).sort();
 if(Object.values(families).reduce((n,f)=>n+f.variants.length,0)!==ids.length)throw new Error('Variant accounting mismatch');
 return {schema:1,cards,families,owner,report};
}
function materialFamilyRules(blocks,terrain,explicit={}) {
 const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
 if(!dictionary(blocks)||!dictionary(explicit))throw new Error('Invalid material family input');
 const result=Object.create(null);
 if(Object.keys(blocks).length)for(const [base,family] of Object.entries(compileFamilies(blocks,terrain).families)) {
  const forms=Object.create(null);
  for(const variant of family.variants)if(variant.form!=='native') {
   if(own(forms,variant.form)&&forms[variant.form]!==variant.id)throw new Error('Conflicting material family form: '+base+':'+variant.form);
   forms[variant.form]=variant.id;
  }
  if(Object.keys(forms).length)result[base]=forms;
 }
 for(const [base,forms] of Object.entries(explicit)) {
  if(!dictionary(forms))throw new Error('Invalid family forms: '+base);
  const merged=Object.assign(Object.create(null),result[base]);
  for(const [form,id] of Object.entries(forms)) {
   if(own(merged,form)&&merged[form]!==id)throw new Error('Conflicting material family form: '+base+':'+form);
   merged[form]=id;
  }
  result[base]=merged;
 }
 return result;
}
return {compileFamilies, materialFamilyRules};
})();

export {SPECIAL_MODELS, SPECIAL_PATTERNS, planModelAssignments, compileFamilies, materialFamilyRules};
