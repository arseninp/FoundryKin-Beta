/* catalog/rules-sources.mjs — per-model source adapters. Sources: banner-sources, bed-sources, bell-sources, chest-sources, conduit-sources, copper-golem-sources, decorated-pot-sources, shulker-sources, sign-sources, skull-sources. Map: docs/index.md */
import {BED_COLORS} from './rules-identity.mjs';

/* ── banner-sources (was catalog/rules/banner-sources.mjs) ── */
const {BANNER_PATTERNS, attachBannerSource} = (() => {
/* Explicit banner resources from the pinned Bedrock inventory. Composition is a separate stage. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const DIR='textures/entity/banner/',BASE=DIR+'banner_base';
const BANNER_PATTERNS=Object.freeze(['square_bottom_left','square_bottom_right','square_top_left','square_top_right','stripe_bottom','stripe_top','stripe_left','stripe_right','stripe_center','stripe_middle','stripe_downright','stripe_downleft','small_stripes','cross','straight_cross','triangle_bottom','triangle_top','triangles_bottom','triangles_top','diagonal_left','diagonal_up_right','diagonal_up_left','diagonal_right','circle','rhombus','half_vertical','half_horizontal','half_vertical_right','half_horizontal_bottom','border','curly_border','gradient','gradient_up','bricks','globe','creeper','skull','flower','mojang','piglin','flow','guster']);
function attachBannerSource(record,definition,inventory) {
 if(!dictionary(record)||record.model!=='banner'||!['standing_banner','wall_banner'].includes(record.id)||!dictionary(definition)||!dictionary(inventory)||!Array.isArray(record.paths)||!Array.isArray(record.icons))throw new Error('Invalid banner source input');
 const patterns=Object.fromEntries(BANNER_PATTERNS.map(name=>[name,DIR+'banner_'+name]));
 const special={legacy:DIR+'banner',illager:DIR+'banner_illager',pattern_illager:DIR+'banner_pattern_illager'};
 const paths=[...new Set([BASE,...Object.values(patterns),...Object.values(special),...record.icons,...Object.values(record.carried??{}).flat()])].sort();
 for(const path of paths)if(typeof path!=='string'||!own(inventory,path))throw new Error('Missing banner source resource: '+path);
 if(own(record,'bindings')||own(record,'source'))throw new Error('Conflicting banner source bindings: '+record.id);
 // blocks.json uses planks as a fallback. The block entity owns its own sheet, including the pole.
 // Keep the original definition as provenance, not as editable model faces or reverse-index owners.
 const faces=Object.fromEntries(['up','down','north','south','east','west'].map(face=>[face,[BASE]]));
 return {...record,faces,variants:structuredClone(faces),paths,bindings:{sheet:[BASE]},source:{kind:'block-entity',template:'banner',placement:record.id==='wall_banner'?'wall':'standing',base:BASE,patterns,special,definition:structuredClone(definition)}};
}
return {BANNER_PATTERNS, attachBannerSource};
})();

/* ── bed-sources (was catalog/rules/bed-sources.mjs) ── */
const {bedSourcePlan, normalizeBedSource} = (() => {
/* Explicit bed source adapter. Entity sheets are owned resources, not shared dependencies or cube textures. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function bedSourcePlan(blocks,models,inventory,aliases) {
 if(![blocks,models,inventory,aliases].every(dictionary))throw new Error('Invalid bed source input');
 const expanded={...blocks},assignments={...models},rules={...aliases},sources=Object.create(null);
 const template=own(blocks,'bed')&&models.bed?.model==='bed';
 if(template) {
  for(const color of BED_COLORS) {
   const id=color+'_bed';
   if(own(blocks,id)&&models[id]?.model!=='bed')throw new Error('Conflicting bed source model: '+id);
   if(!own(blocks,id)){expanded[id]=blocks.bed;assignments[id]=structuredClone(models.bed);}
   sources[id]=color;
  }
  if(own(rules,'bed')&&rules.bed?.target!=='red_bed')throw new Error('Conflicting default bed source route');
  if(!own(rules,'bed'))rules.bed={target:'red_bed',reason:'default bed source uses the red bed presentation'};
  sources.bed='red';
 }
 for(const color of BED_COLORS) {
  const id=color+'_bed';
  if(own(blocks,id)&&models[id]?.model==='bed')sources[id]=color;
 }
 for(const color of Object.values(sources)) {
  const path='textures/entity/bed/'+(color==='light_gray'?'silver':color);
  if(!own(inventory,path))throw new Error('Missing bed source sheet: '+path);
 }
 return {blocks:expanded,models:assignments,aliases:rules,sources};
}
function normalizeBedSource(id,color,definition,assignment,icons,inventory) {
 if(!BED_COLORS.includes(color)||(id==='bed'?color!=='red':id!==color+'_bed')||assignment?.model!=='bed'||!dictionary(definition)||!Array.isArray(icons)||!dictionary(inventory))throw new Error('Invalid bed source record');
 const sheet='textures/entity/bed/'+(color==='light_gray'?'silver':color),ownedIcons=[...new Set(icons)].sort();
 const paths=[...new Set([sheet,...ownedIcons])].sort();
 for(const path of paths) {
  if(typeof path!=='string'||!/^textures\/[A-Za-z0-9_./-]+$/.test(path)||path.split('/').some(part=>!part||part==='.'||part==='..')||!own(inventory,path))throw new Error('Missing or invalid bed resource: '+path);
 }
 const faces=()=>Object.fromEntries(['up','down','north','south','east','west'].map(face=>[face,[sheet]]));
 return {id,model:'bed',states:assignment.states===undefined?null:structuredClone(assignment.states),faces:faces(),carried:null,variants:faces(),carriedVariants:null,icons:ownedIcons,paths,bindings:{sheet:[sheet]},source:{kind:'block-entity',template:'bed',color,definition:structuredClone(definition)}};
}
return {bedSourcePlan, normalizeBedSource};
})();

/* ── bell-sources (was catalog/rules/bell-sources.mjs) ── */
const {attachBellSource} = (() => {
/* Bell entity sheet and owned support resources; native PNGs, icons and carried paths remain intact. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function attachBellSource(record,definition,inventory) {
 if(!dictionary(record)||record.id!=='bell'||record.model!=='bell'||!Array.isArray(record.paths)||!dictionary(definition)||!dictionary(inventory))throw new Error('Invalid bell source input');
 if(own(record,'bindings'))throw new Error('Conflicting bell source bindings');
 const sheet='textures/entity/bell/bell',supports={beam:record.faces?.east,posts:record.faces?.west};
 if(!own(inventory,sheet))throw new Error('Missing bell source sheet: '+sheet);
 for(const [role,paths] of Object.entries(supports))if(!Array.isArray(paths)||paths.length!==1||typeof paths[0]!=='string'||!record.paths.includes(paths[0])||!own(inventory,paths[0]))throw new Error('Missing or unowned bell support: '+role);
 return {...record,paths:[...new Set([...record.paths,sheet])].sort(),bindings:{sheet:[sheet],beam:[supports.beam[0]],posts:[supports.posts[0]]},source:{kind:'block-entity',template:'bell',definition:structuredClone(definition)}};
}
return {attachBellSource};
})();

/* ── chest-sources (was catalog/rules/chest-sources.mjs) ── */
const {attachChestSource} = (() => {
/* Owned single/double chest sheets; source IDs, terrain resources and icons remain intact. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const SHEETS=Object.freeze({chest:'normal',trapped_chest:'trapped',ender_chest:'ender',...Object.fromEntries(['default','exposed','weathered','oxidized'].flatMap(stage=>{
 const id=(stage==='default'?'':stage+'_')+'copper_chest',sheet='copper_'+stage;
 return [[id,sheet],['waxed_'+id,sheet]];
}))});
function attachChestSource(record,definition,inventory) {
 if(!dictionary(record)||record.model!=='chest'||typeof record.id!=='string'||!dictionary(definition)||!dictionary(inventory)||!Array.isArray(record.paths))throw new Error('Invalid chest source input');
 if(!own(SHEETS,record.id))throw new Error('Unknown chest source ID: '+record.id);
 const name=SHEETS[record.id],sheet='textures/entity/chest/'+name,bindings={sheet:[sheet]};
 if(record.id!=='ender_chest')bindings.double_sheet=['textures/entity/chest/'+(name==='normal'?'double_normal':name+'_double')];
 const paths=Object.values(bindings).flat();
 for(const path of paths)if(!own(inventory,path))throw new Error('Missing chest source sheet: '+path);
 if(own(record,'bindings'))throw new Error('Conflicting chest source bindings: '+record.id);
 return {...record,paths:[...new Set([...record.paths,...paths])].sort(),bindings,source:{kind:'block-entity',template:'chest',variant:record.id,definition:structuredClone(definition)}};
}
return {attachChestSource};
})();

/* ── conduit-sources (was catalog/rules/conduit-sources.mjs) ── */
const {CONDUIT_RESOURCES, attachConduitSource} = (() => {
/* Conduit resources present in the pinned Bedrock inventory at
   Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d.
   The terrain atlas declares only the inactive base; active geometry is a separate step. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const CONDUIT_RESOURCES=Object.freeze({base:'textures/blocks/conduit_base',cage:'textures/blocks/conduit_cage',eye_closed:'textures/blocks/conduit_closed',eye_open:'textures/blocks/conduit_open',wind_horizontal:'textures/blocks/conduit_wind_horizontal',wind_vertical:'textures/blocks/conduit_wind_vertical'});
function attachConduitSource(record,definition,inventory) {
 if(!dictionary(record)||record.id!=='conduit'||record.model!=='conduit'||!dictionary(definition)||!dictionary(inventory)||!Array.isArray(record.paths)||record.paths.some(path=>typeof path!=='string'))throw new Error('Invalid conduit source input');
 if(own(record,'bindings')||own(record,'conduitParts')||own(record,'source'))throw new Error('Conflicting conduit source');
 const base=CONDUIT_RESOURCES.base,up=record.faces?.up;
 if(!Array.isArray(up)||up.length!==1||up[0]!==base||!record.paths.includes(base))throw new Error('Missing or ambiguous conduit base');
 for(const path of Object.values(CONDUIT_RESOURCES))if(!own(inventory,path))throw new Error('Missing conduit source texture: '+path);
 return {...record,paths:[...new Set([...record.paths,...Object.values(CONDUIT_RESOURCES)])].sort(),bindings:{up:[base]},conduitParts:{...CONDUIT_RESOURCES},source:{kind:'block-entity',template:'conduit',variant:record.id,definition:structuredClone(definition)}};
}
return {CONDUIT_RESOURCES, attachConduitSource};
})();

/* ── copper-golem-sources (was catalog/rules/copper-golem-sources.mjs) ── */
const {attachCopperGolemSource} = (() => {
/* Statue base sheets reuse pinned entity resources; no copied PNG or entity-only layers. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function attachCopperGolemSource(record,definition,inventory) {
 if(!dictionary(record)||record.model!=='copper_golem_statue'||typeof record.id!=='string'||!dictionary(definition)||!dictionary(inventory)||!Array.isArray(record.paths))throw new Error('Invalid copper golem statue source input');
 const match=/^(waxed_)?(?:(exposed|weathered|oxidized)_)?copper_golem_statue$/.exec(record.id);
 if(!match)throw new Error('Unknown copper golem statue source ID: '+record.id);
 const oxidation=match[2]??'unoxidized',sheet='textures/entity/copper_golem/copper_golem'+(oxidation==='unoxidized'?'':'_'+oxidation);
 if(!own(inventory,sheet))throw new Error('Missing copper golem statue source sheet: '+sheet);
 if(own(record,'bindings'))throw new Error('Conflicting copper golem statue source bindings: '+record.id);
 return {...record,paths:[...new Set([...record.paths,sheet])].sort(),bindings:{sheet:[sheet]},source:{kind:'block-entity',template:'copper_golem_statue',oxidation,waxed:Boolean(match[1]),definition:structuredClone(definition)}};
}
return {attachCopperGolemSource};
})();

/* ── decorated-pot-sources (was catalog/rules/decorated-pot-sources.mjs) ── */
const {DECORATED_POT_TEXTURES, attachDecoratedPotSource} = (() => {
/* Bedrock decorated pot textures from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d
   resource_pack/entity/decorated_pot.entity.json. Patterns are complete side textures, not sherd item icons. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const NAMES=Object.freeze(['angler','archer','arms_up','blade','brewer','burn','danger','explorer','friend','heart','heartbreak','howl','miner','mourner','plenty','prize','sheaf','shelter','skull','snort','flow','guster','scrape']);
const DECORATED_POT_TEXTURES=Object.freeze({brick:'textures/blocks/decorated_pot_side',...Object.fromEntries(NAMES.map(name=>[name+'_pottery_sherd','textures/blocks/'+name+'_pottery_pattern']))});
const BASE='textures/blocks/decorated_pot_base';
function attachDecoratedPotSource(record,definition,inventory) {
 if(!dictionary(record)||record.id!=='decorated_pot'||record.model!=='decorated_pot'||!dictionary(definition)||!dictionary(inventory)||!Array.isArray(record.paths)||record.paths.some(path=>typeof path!=='string'))throw new Error('Invalid decorated pot source input');
 if(own(record,'potteryPatterns')||own(record,'source'))throw new Error('Conflicting decorated pot source');
 const bindings=record.bindings;
 if(!dictionary(bindings)||Object.keys(bindings).length!==2||!Array.isArray(bindings.base)||bindings.base.length!==1||bindings.base[0]!==BASE||!Array.isArray(bindings.side)||bindings.side.length!==1||bindings.side[0]!==DECORATED_POT_TEXTURES.brick)throw new Error('Invalid decorated pot base bindings');
 for(const path of [BASE,DECORATED_POT_TEXTURES.brick])if(!record.paths.includes(path))throw new Error('Missing decorated pot owned resource: '+path);
 for(const path of [BASE,...Object.values(DECORATED_POT_TEXTURES)])if(!own(inventory,path))throw new Error('Missing decorated pot source texture: '+path);
 return {...record,paths:[...new Set([...record.paths,...Object.values(DECORATED_POT_TEXTURES)])].sort(),potteryPatterns:{...DECORATED_POT_TEXTURES},source:{kind:'block-entity',template:'decorated_pot',variant:record.id,definition:structuredClone(definition)}};
}
return {DECORATED_POT_TEXTURES, attachDecoratedPotSource};
})();

/* ── shulker-sources (was catalog/rules/shulker-sources.mjs) ── */
const {attachShulkerSource} = (() => {
/* Owned shulker-box sheets; native PNGs, source IDs and icons remain intact. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const COLORS=new Set(['undyed','white','orange','magenta','light_blue','yellow','lime','pink','gray','light_gray','silver','cyan','purple','blue','brown','green','red','black']);
function attachShulkerSource(record,definition,inventory) {
 if(!dictionary(record)||record.model!=='shulker_box'||typeof record.id!=='string'||!dictionary(definition)||!dictionary(inventory)||!Array.isArray(record.paths))throw new Error('Invalid shulker source input');
 const match=/^([a-z_]+)_shulker_box$/.exec(record.id),color=match?.[1];
 if(!COLORS.has(color))throw new Error('Unknown shulker source ID: '+record.id);
 const sheet='textures/entity/shulker/shulker_'+(color==='light_gray'?'silver':color);
 if(!own(inventory,sheet))throw new Error('Missing shulker source sheet: '+sheet);
 if(own(record,'bindings'))throw new Error('Conflicting shulker source bindings: '+record.id);
 return {...record,paths:[...new Set([...record.paths,sheet])].sort(),bindings:{sheet:[sheet]},source:{kind:'block-entity',template:'shulker_box',color,definition:structuredClone(definition)}};
}
return {attachShulkerSource};
})();

/* ── sign-sources (was catalog/rules/sign-sources.mjs) ── */
const {attachSignSource} = (() => {
/* Owned entity sheets for sign models; native terrain resources and source IDs stay intact. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const SHEETS=Object.freeze({oak:'sign',spruce:'sign_spruce',birch:'sign_birch',jungle:'sign_jungle',acacia:'sign_acacia',dark_oak:'sign_darkoak',crimson:'sign_crimson',warped:'sign_warped',mangrove:'mangrove_sign',cherry:'cherry_sign',bamboo:'bamboo_sign',pale_oak:'pale_oak_sign',poplar:'poplar_sign'});
function attachSignSource(record,definition,inventory) {
 if(!dictionary(record)||record.model!=='sign'||typeof record.id!=='string'||!dictionary(definition)||!dictionary(inventory)||!Array.isArray(record.paths))throw new Error('Invalid sign source input');
 const match=/^(?:(.+)_)?(standing|wall|hanging)_sign$/.exec(record.id);
 if(!match)throw new Error('Unknown sign source ID: '+record.id);
 const wood=(match[1]??'oak').replace(/^darkoak$/,'dark_oak'),placement=match[2];
 if(!own(SHEETS,wood))throw new Error('Unknown sign wood: '+wood);
 const sheet='textures/entity/'+(placement==='hanging'?wood+'_hanging_sign':SHEETS[wood]);
 if(!own(inventory,sheet))throw new Error('Missing sign source sheet: '+sheet);
 if(own(record,'bindings'))throw new Error('Conflicting sign source bindings: '+record.id);
 return {...record,paths:[...new Set([...record.paths,sheet])].sort(),bindings:{sheet:[sheet]},source:{kind:'block-entity',template:'sign',wood,placement,definition:structuredClone(definition)}};
}
return {attachSignSource};
})();

/* ── skull-sources (was catalog/rules/skull-sources.mjs) ── */
const {attachSkullSource} = (() => {
/* Heads edit their entity sheets and declared icons; raw block definitions remain provenance only. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const SHEETS=Object.freeze({skeleton_skull:'textures/entity/skeleton/skeleton',wither_skeleton_skull:'textures/entity/skeleton/wither_skeleton',creeper_head:'textures/entity/creeper/creeper',zombie_head:'textures/entity/zombie/zombie',piglin_head:'textures/entity/piglin/piglin',dragon_head:'textures/entity/dragon/dragon',player_head:'textures/entity/steve'});
function attachSkullSource(record,definition,inventory) {
 if(!dictionary(record)||record.model!=='skull'||typeof record.id!=='string'||!dictionary(definition)||!dictionary(inventory)||!Array.isArray(record.paths))throw new Error('Invalid skull source input');
 if(!own(SHEETS,record.id))throw new Error('Unknown skull source ID: '+record.id);
 const sheet=SHEETS[record.id];
 if(!own(inventory,sheet))throw new Error('Missing skull source sheet: '+sheet);
 if(own(record,'bindings'))throw new Error('Conflicting skull source bindings: '+record.id);
 return {...record,faces:{},variants:{},carried:null,carriedVariants:null,paths:[...new Set([sheet,...(record.icons??[])])].sort(),bindings:{sheet:[sheet]},source:{kind:'block-entity',template:'skull',variant:record.id,definition:structuredClone(definition)}};
}
return {attachSkullSource};
})();

export {BANNER_PATTERNS, attachBannerSource, bedSourcePlan, normalizeBedSource, attachBellSource, attachChestSource, CONDUIT_RESOURCES, attachConduitSource, attachCopperGolemSource, DECORATED_POT_TEXTURES, attachDecoratedPotSource, attachShulkerSource, attachSignSource, attachSkullSource};
