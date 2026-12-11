/* catalog/rules-identity.mjs — forms, icons, duplicates, dependencies. Sources: forms, icons, duplicates, dependencies. Map: docs/index.md */
import {own, dictionary} from '../shared/guards.mjs';
import {resourceVariants} from './lookup.mjs';
import {pitcherPodResources, chorusPlantResources, buddingAmethystResources} from './rules-parts.mjs';
import {BED_COLORS} from './rules-sources.mjs';

/* ── forms (was catalog/rules/forms.mjs) ── */
/* Approved editor forms preserve distinct source records, models and owned resources. */
const APPROVED_FORMS=Object.freeze({
 cauldron:Object.freeze({lava:'lava_cauldron'}),
 bamboo:Object.freeze({shoot:'bamboo_sapling'}),
 torchflower:Object.freeze({crop:'torchflower_crop'}),
 cave_vines:Object.freeze({body:'cave_vines_body_with_berries',head:'cave_vines_head_with_berries'}),
 standing_banner:Object.freeze({wall:'wall_banner'}),
 pumpkin:Object.freeze({stem:'pumpkin_stem'}),
 melon_block:Object.freeze({stem:'melon_stem'})
});
const PRESENTATIONS=Object.freeze(Object.fromEntries([
 ['skeleton','skull','skeleton_skull','skull'],
 ['wither_skeleton','skull','wither_skeleton_skull','skull'],
 ['creeper','head','creeper_head','skull'],
 ['zombie','head','zombie_head','skull'],
 ['piglin','head','piglin_head','skull'],
 ['ender_dragon','head','dragon_head','skull'],
 ['player','head','player_head','skull'],
 ...['','exposed_','weathered_','oxidized_'].map(prefix=>[prefix+'copper_golem','statue',prefix+'copper_golem_statue','copper_golem_statue'])
].map(([card,form,id,model])=>[card,Object.freeze({form,id,model})])));
/* Merge caller-declared forms into computed family rules; one form may never point at two records. */
function mergeExplicitForms(result,explicit,label) {
 for(const [base,forms] of Object.entries(explicit)) {
  if(!dictionary(forms))throw new Error('Invalid family forms: '+base);
  const merged=Object.assign(Object.create(null),result[base]);
  for(const [form,id] of Object.entries(forms)) {
   if(own(merged,form)&&merged[form]!==id)throw new Error('Conflicting '+label+': '+base+':'+form);
   merged[form]=id;
  }
  result[base]=merged;
 }
}
function familyDefault(records,base,forms) {
 if(!dictionary(records)||typeof base!=='string'||!dictionary(forms))throw new Error('Invalid family default input');
 if(own(records,base))return 'native';
 const spec=own(PRESENTATIONS,base)?PRESENTATIONS[base]:null;
 if(!spec||Object.keys(forms).length!==1||!own(forms,spec.form)||forms[spec.form]!==spec.id||!own(records,spec.id)||records[spec.id]?.model!==spec.model)throw new Error('Invalid family base: '+base);
 return spec.form;
}
function familyRules(records,explicit={}) {
 if(!dictionary(records)||!dictionary(explicit))throw new Error('Invalid family rule input');
 const result=Object.create(null);
 for(const [base,forms] of Object.entries(APPROVED_FORMS)) {
  if(own(records,base)&&Object.values(forms).every(id=>own(records,id)))result[base]={...forms};
 }
 const signs=new Map();
 for(const [id,record] of Object.entries(records)) {
  const source=record?.source;
  if(record?.model!=='sign'||!dictionary(source)||source.kind!=='block-entity'||source.template!=='sign'||!['standing','wall'].includes(source.placement))continue;
  if(typeof source.wood!=='string'||!/^[a-z][a-z0-9_]*$/.test(source.wood))throw new Error('Invalid sign family source: '+id);
  const placements=signs.get(source.wood)??Object.create(null);
  if(own(placements,source.placement))throw new Error('Ambiguous sign family source: '+source.wood+':'+source.placement);
  placements[source.placement]=id;signs.set(source.wood,placements);
 }
 for(const placements of signs.values())if(placements.standing&&placements.wall)result[placements.standing]={wall:placements.wall};
 for(const [base,spec] of Object.entries(PRESENTATIONS)) {
  if(!own(records,spec.id))continue;
  if(records[spec.id]?.model!==spec.model)throw new Error('Presentation model mismatch: '+spec.id);
  result[base]={[spec.form]:spec.id};
 }
 mergeExplicitForms(result,explicit,'family form');
 return result;
}

/* ── icons (was catalog/rules/icons.mjs) ── */
/* Block-to-item links are data policy, never responsibilities of model builders. */
const ICON_LINKS = {
  brewing_stand: 'brewing_stand', cake: 'cake', campfire: 'campfire', soul_campfire: 'soul_campfire', cauldron: 'cauldron', flower_pot: 'flower_pot', hopper: 'hopper', lever: 'lever',
  frame: 'item_frame', glow_frame: 'glow_item_frame', iron_chain: 'chain', reeds: 'reeds', kelp: 'kelp', nether_wart: 'nether_wart', hanging_roots: 'hanging_roots', nether_sprouts: 'nether_sprouts',
  redstone_wire: 'redstone_dust', trip_wire: 'string', unpowered_repeater: 'repeater', powered_repeater: 'repeater', unpowered_comparator: 'comparator', powered_comparator: 'comparator',
  pitcher_plant: 'pitcher_pod', torchflower_crop: 'torchflower_seeds', wheat: 'seeds_wheat', beetroot: 'seeds_beetroot', carrots: 'carrot', potatoes: 'potato', pumpkin_stem: 'seeds_pumpkin', melon_stem: 'seeds_melon',
  sweet_berry_bush: 'sweet_berries', cave_vines: 'glow_berries', standing_sign: 'sign', wall_sign: 'sign',
  /* Cocoa beans are the legacy dye:3 item. The index of a dye_powder entry is its dye data value, so 3 is cocoa beans (brown dye is 17, the _new brown). */
  cocoa: {item: 'dye_powder', variant: 3},
  /* These items have a PNG in textures/items but no item_texture.json entry; see ITEM_FILE_ICONS. */
  bamboo: 'bamboo', firefly_bush: 'firefly_bush', mangrove_propagule: 'mangrove_propagule', pink_petals: 'pink_petals', sea_pickle: 'sea_pickle', sniffer_egg: 'sniffer_egg', turtle_egg: 'turtle_egg', wildflowers: 'wildflowers'
};
/* Item icons that exist only as files: the pinned pack has the PNG but item_texture.json has no key for it. The key is the item id used by ICON_LINKS. */
const ITEM_FILE_ICONS = Object.freeze({
  bamboo: 'textures/items/bamboo', firefly_bush: 'textures/items/firefly_bush', mangrove_propagule: 'textures/items/mangrove_propagule', pink_petals: 'textures/items/pink_petals', sea_pickle: 'textures/items/sea_pickle', sniffer_egg: 'textures/items/sniffer_egg', turtle_egg: 'textures/items/turtle_egg', wildflowers: 'textures/items/wildflowers'
});
/* A file icon joins the item atlas only when its PNG is in the inventory, so a block linked to a missing file still fails with a missing-link error. */
function withFileIcons(atlas, existing) {
  if (!dictionary(atlas) || !Array.isArray(existing)) throw new Error('Invalid file icon input');
  const files = new Set(existing), result = {...atlas};
  for (const [key, path] of Object.entries(ITEM_FILE_ICONS)) {
    if (own(atlas, key)) throw new Error('Item atlas already defines file icon: ' + key);
    if (files.has(path)) result[key] = {textures: path};
  }
  return result;
}
const SIGN_ICON_KEYS = {oak: 'sign', darkoak: 'sign_darkoak', dark_oak: 'sign_darkoak', crimson: 'crimson_sign_item', warped: 'warped_sign_item', mangrove: 'mangrove_sign', bamboo: 'bamboo_sign', cherry: 'cherry_sign', pale_oak: 'pale_oak_sign', poplar: 'poplar_sign'};
function blockIconLinks(blocks, atlas) {
  const result = [];
  for (const id of Object.keys(blocks).sort()) {
    if (/^(waxed_|infested_)/.test(id)) continue;
    let reference = own(ICON_LINKS, id) ? ICON_LINKS[id] : null;
    if (!reference && /_door$/.test(id)) reference = id;
    if (!reference && /_hanging_sign$/.test(id)) {
      const wood = id.replace(/_hanging_sign$/, '');
      reference = 'sign_' + (wood === 'dark_oak' ? 'darkoak' : wood) + '_hanging';
    }
    if (!reference && /_(standing|wall)_sign$/.test(id)) {
      const wood = id.replace(/_(standing|wall)_sign$/, '');
      reference = own(SIGN_ICON_KEYS, wood) ? SIGN_ICON_KEYS[wood] : 'sign_' + wood;
    }
    if (!reference && id.endsWith('_bed')) {
      const color = BED_COLORS.indexOf(id.slice(0, -4));
      if (color >= 0) reference = {item: 'bed', variant: color};
    }
    if (!reference) continue;
    const key = typeof reference === 'string' ? reference : reference.item;
    if (!own(atlas, key)) throw new Error('Missing item-atlas link: ' + id + ' -> ' + key);
    result.push([id, [reference]]);
  }
  return Object.fromEntries(result);
}
/* Read-only UI labels. A carried sprite is only ever the hand-held icon of a block, never a model face. It is labelled "icon" when every carried face is the same single image and that image is not also a world texture of the block. It is not promoted to record.icons or model bindings. */
function carriedIcon(record,path){
 const carried=Object.values(record.carried??{});
 if(!carried.length||!carried.every(paths=>Array.isArray(paths)&&paths.length===1&&paths[0]===path))return false;
 return !Object.values(record.faces??{}).some(paths=>Array.isArray(paths)&&paths.includes(path));
}
function labelledIcon(record,path){
 if(!record.paths.includes(path))return false;
 return (Array.isArray(record.icons)&&record.icons.includes(path))||carriedIcon(record,path);
}
function iconLabelsForSet(records,paths){
 if(!Array.isArray(records)||!Array.isArray(paths)||paths.some(path=>typeof path!=='string'))throw new Error('Invalid icon label set');
 const available=new Set(paths),icons=new Set();
 for(const record of records){
  if(!record||!Array.isArray(record.paths))throw new Error('Invalid icon label record');
  for(const path of record.paths)if(available.has(path)&&labelledIcon(record,path))icons.add(path);
 }
 const mixed=icons.size>0&&records.some(record=>record.model!=='sprite'&&Object.values(record.bindings??record.faces??{}).some(paths=>Array.isArray(paths)&&paths.some(path=>available.has(path)&&!icons.has(path))));
 return mixed?icons:new Set();
}

/* ── duplicates (was catalog/rules/duplicates.mjs) ── */
/* Approved editor-equivalent classes, not arbitrary shared-texture deduplication. */
const CANDLE_CAKE_PATTERN = /^(?:(?:white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|cyan|purple|blue|brown|green|red|black)_)?candle_cake$/;
function duplicateRules(blocks, explicit = {}) {
  const rules = new Map();
  for (const id of Object.keys(blocks).sort()) {
    let target, reason;
    if (id.startsWith('waxed_')) {
      target = id.slice(6);
      if (target === 'copper') target = 'copper_block';
      reason = 'waxed variant shares the ordinary editor resources';
    } else if (id.startsWith('infested_')) {
      target = id.slice(9);
      reason = 'infested variant shares the ordinary editor resources';
    } else if (/^(?:dead_)?(?:tube|brain|bubble|fire|horn)_coral_wall_fan$/.test(id)) {
      target = id.replace('_coral_wall_fan', '_coral_fan');
      reason = 'approved wall coral fan duplicate of the ordinary editor fan';
    } else if (CANDLE_CAKE_PATTERN.test(id)) {
      target = 'cake';
      reason = 'approved candle cake duplicate of the ordinary editor cake';
    } else continue;
    if (!own(blocks, target)) throw new Error('Missing ordinary counterpart: ' + id + ' -> ' + target);
    rules.set(id, {target, reason});
  }
  for (const [id, rule] of Object.entries(explicit)) {
    if (!rule || typeof rule.target !== 'string' || typeof rule.reason !== 'string' || !rule.reason.trim() || !own(blocks, id) || !own(blocks, rule.target)) throw new Error('Invalid explicit duplicate rule: ' + id);
    if (rules.has(id) && rules.get(id).target !== rule.target) throw new Error('Conflicting duplicate rule: ' + id);
    rules.set(id, {target: rule.target, reason: rule.reason});
  }
  const result = Object.fromEntries(rules);
  for (const id of rules.keys()) {
    let target = id;
    const seen = new Set();
    while (own(result, target)) {
      if (seen.has(target)) throw new Error('Duplicate rule cycle: ' + id);
      seen.add(target);target = result[target].target;
    }
    result[id] = {...result[id], target};
  }
  return result;
}

/* ── dependencies (was catalog/rules/dependencies.mjs) ── */
/* Shared resources a model may bind without owning them. Source objects keep ownership and editing. */
const DEPENDENCY_ROLE = /^[a-z][a-z0-9_]*$/;
const TORCHES = Object.freeze({torch_on: 'textures/blocks/redstone_torch_on', torch_off: 'textures/blocks/redstone_torch_off'});
const DEPENDENCY_BY_MODEL = Object.freeze({
  azalea: Object.freeze({pot: 'textures/blocks/flower_pot', soil: 'textures/blocks/dirt'}),
  piston: Object.freeze({head_back: 'textures/blocks/piston_top_normal'}),
  chorus_flower: chorusPlantResources,
  repeater: TORCHES,
  comparator: TORCHES,
  pitcher: pitcherPodResources
});
function declaredDependencies(assignments) {
  if (!dictionary(assignments)) throw new Error('Invalid model assignments');
  const result = {};
  for (const [id, assignment] of Object.entries(assignments)) {
    if (!dictionary(assignment)) continue;
    if (id === 'budding_amethyst' && assignment.model === 'cube') result[id] = {...buddingAmethystResources};
    else if (own(DEPENDENCY_BY_MODEL, assignment.model)) result[id] = {...DEPENDENCY_BY_MODEL[assignment.model]};
  }
  return result;
}
function attachDependencies(records, dependencies, inventory) {
  if (!dictionary(records) || !dictionary(dependencies) || !dictionary(inventory)) throw new Error('Invalid dependency input');
  const result = {...records};
  for (const [id, roles] of Object.entries(dependencies)) {
    if (!own(records, id)) throw new Error('Dependency owner is missing: ' + id);
    if (!dictionary(roles) || !Object.keys(roles).length) throw new Error('Invalid dependencies: ' + id);
    const declared = {};
    for (const [role, value] of Object.entries(roles)) {
      if (!DEPENDENCY_ROLE.test(role)) throw new Error('Invalid dependency role: ' + id + ':' + role);
      const paths = resourceVariants(value);
      if (paths.length !== 1) throw new Error('Ambiguous dependency: ' + id + ':' + role);
      if (!own(inventory, paths[0])) throw new Error('Missing dependency resource: ' + paths[0]);
      declared[role] = [paths[0]];
    }
    result[id] = {...records[id], dependencies: declared};
  }
  return result;
}

export {familyDefault, familyRules, mergeExplicitForms, blockIconLinks, withFileIcons, iconLabelsForSet, CANDLE_CAKE_PATTERN, duplicateRules, declaredDependencies, attachDependencies};
