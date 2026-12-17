/* catalog/lookup.mjs — access, resources, states. Sources: access, resources, states. Map: docs/index.md */
import {own, dictionary} from '../shared/guards.mjs';
import {modelPartBindings} from './rules-parts.mjs';

/* ── access (was catalog/access.mjs) ── */
/* Queries retain the source object, family form and explicit preview state. An id takes its kind from catalog.kinds (item cards) and catalog.itemAliases (item names that open an item card or a block); every other id is a block. */
function createCatalogAccess(catalog) {
  if (!catalog || catalog.schema !== 1 || !['records', 'items', 'aliases', 'families', 'resources'].every(key => dictionary(catalog[key]))) throw new Error('Invalid compiled catalog');
  const routes = catalog.stateRoutes ?? {}, groups = catalog.stateGroups ?? {}, defaults = catalog.familyDefaults ?? {};
  if (!dictionary(routes) || !dictionary(groups) || !dictionary(defaults)) throw new Error('Invalid state or family tables');
  const kinds = catalog.kinds ?? {}, itemAliases = catalog.itemAliases ?? {};
  if (!dictionary(kinds) || !dictionary(itemAliases)) throw new Error('Invalid item card tables');
  for (const [id, kind] of Object.entries(kinds)) if (kind !== 'item' || !own(catalog.items, id) || own(catalog.records, id)) throw new Error('Invalid card kind: ' + id);
  for (const [id, target] of Object.entries(itemAliases)) if (typeof target !== 'string' || !(own(kinds, target) || own(catalog.records, target)) || own(kinds, id) || own(catalog.records, id) || own(catalog.aliases, id)) throw new Error('Invalid item alias: ' + id);
  for (const base of Object.keys(defaults)) if (!own(catalog.families, base)) throw new Error('Unknown family default: ' + base);
  const family = new Map();
  for (const [base, forms] of Object.entries(catalog.families)) {
    const initial = own(defaults, base) ? defaults[base] : 'native';
    if (!dictionary(forms) || typeof initial !== 'string' || !own(forms, initial) || (own(catalog.records, base) && forms.native !== base)) throw new Error('Invalid family: ' + base);
    for (const [form, id] of Object.entries(forms)) {
      if (!/^[a-z][a-z0-9_]*$/.test(form) || typeof id !== 'string' || !own(catalog.records, id) || family.has(id)) throw new Error('Invalid family member: ' + id);
      family.set(id, {card: base, form});
    }
  }
  function canonical(id) {
    if (typeof id !== 'string') return null;
    const seen = new Set();
    while (own(catalog.aliases, id)) {
      if (seen.has(id)) throw new Error('Alias cycle: ' + id);
      seen.add(id);id = catalog.aliases[id];
      if (typeof id !== 'string') throw new Error('Invalid alias target');
    }
    return own(catalog.records, id) ? id : null;
  }
  for (const id of Object.keys(catalog.aliases)) if (!canonical(id)) throw new Error('Missing alias target: ' + id);
  for (const [id, route] of Object.entries(routes)) {
    if (!dictionary(route) || !own(catalog.records, id) || typeof route.card !== 'string' || !own(catalog.records, route.card) || !dictionary(route.state) || !own(groups, route.card)) throw new Error('Invalid state route: ' + id);
    const group = groups[route.card];
    if (!dictionary(group) || typeof group.parameter !== 'string' || !dictionary(group.variants) || !own(route.state, group.parameter) || Object.keys(route.state).length !== 1 || !own(group.variants, route.state[group.parameter]) || group.variants[route.state[group.parameter]] !== id) throw new Error('State route disagrees with group: ' + id);
  }
  for (const [card, group] of Object.entries(groups)) {
    if (!dictionary(group) || !dictionary(group.variants) || !own(group.variants, group.default) || !Object.values(group.variants).includes(card)) throw new Error('Invalid state group: ' + card);
    for (const id of Object.values(group.variants)) if (!own(routes, id) || routes[id].card !== card) throw new Error('Missing state route: ' + id);
  }
  function kindOf(id) {
    if (typeof id !== 'string') return 'block';
    if (own(kinds, id)) return 'item';
    return own(itemAliases, id) && own(kinds, itemAliases[id]) ? 'item' : 'block';
  }
  function describe(id, kind, form) {
    if (kind === undefined) kind = kindOf(id);
    if (kind !== 'block' && kind !== 'item') throw new Error('Invalid catalog category');
    if (form !== undefined && (kind !== 'block' || typeof form !== 'string' || !/^[a-z][a-z0-9_]*$/.test(form))) throw new Error('Invalid family form selection');
    if (kind === 'item') {
      const target = typeof id === 'string' && !own(catalog.items, id) && own(itemAliases, id) ? itemAliases[id] : id;
      return typeof target === 'string' && own(catalog.items, target) ? {kind, id: target, card: target, form: null} : null;
    }
    if (typeof id === 'string' && own(itemAliases, id)) id = itemAliases[id];
    let target = canonical(id);
    if (!target && typeof id === 'string' && own(catalog.families, id)) {
      const initial = own(defaults, id) ? defaults[id] : 'native';
      target = canonical(catalog.families[id][initial]);
    }
    if (!target) return null;
    let route = own(routes, target) ? routes[target] : null;
    let member = route ? route.card : target, owner = family.get(member);
    if (form !== undefined) {
      const forms = owner ? catalog.families[owner.card] : null;
      if (!forms || !own(forms, form)) throw new Error('Unavailable family form: ' + form);
      if (owner.form !== form) {
        target = canonical(forms[form]);
        route = own(routes, target) ? routes[target] : null;
        member = route ? route.card : target;owner = family.get(member);
      }
    }
    const result = {kind, id: target, card: owner?.card ?? member, form: owner?.form ?? 'native'};
    if (route) result.state = {...route.state};
    return result;
  }
  function locate(path, options = {}) {
    const kind = options.kind ?? 'block';
    if (kind !== 'block' && kind !== 'item') throw new Error('Invalid catalog category');
    if (typeof path !== 'string' || !path.startsWith('textures/')) throw new Error('Expected full catalog resource path');
    const rows = own(catalog.resources, path) ? catalog.resources[path] : [];
    if (!Array.isArray(rows)) throw new Error('Invalid reverse resource index');
    const found = new Map();
    for (const row of rows) {
      if (row.kind !== kind) continue;
      const object = describe(row.id, kind);
      if (!object) throw new Error('Resource owner is missing: ' + row.id);
      const record = kind === 'block' ? catalog.records[object.id] : catalog.items[object.id];
      if (!Array.isArray(record.paths) || !record.paths.includes(path)) throw new Error('Resource index disagrees with owner: ' + row.id);
      found.set(object.id, object);
    }
    const candidates = [...found.values()].sort((a, b) => a.id.localeCompare(b.id));
    const preferred = options.preferredId === undefined ? null : describe(options.preferredId, kind);
    if (preferred) {
      const exact = found.get(preferred.id);
      if (exact) return {status: 'found', object: exact};
      const relatives = candidates.filter(row => row.card === preferred.card);
      if (relatives.length === 1) return {status: 'found', object: relatives[0]};
      return {status: relatives.length ? 'ambiguous' : 'mismatch', candidates: relatives.length ? relatives : candidates};
    }
    if (candidates.length === 1) return {status: 'found', object: candidates[0]};
    return {status: candidates.length ? 'ambiguous' : 'missing', candidates};
  }
  return Object.freeze({describe, locate, kindOf});
}

/* ── resources (was catalog/resources.mjs) ── */
/* Unique resource paths and indexed variants are separate contracts. */
const FACE_NAMES = ['up', 'down', 'north', 'south', 'east', 'west'];
/* Explicit texture-set declarations from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d.
   resource_pack/textures/blocks/polished_cinnabar.texture_set.json; no suffix inference or PBR rendering. */
const TEXTURE_SETS = Object.freeze({
  'textures/blocks/polished_cinnabar': Object.freeze({metalness_emissive_roughness_subsurface: 'textures/blocks/polished_cinnabar_mers'})
});
function attachMaterialMaps(record) {
  const colors = [...new Set([...Object.values(record.faces).flat(), ...Object.values(record.carried ?? {}).flat()])];
  const textureSets = {}, paths = new Set(record.paths);
  for (const color of colors) {
    if (!own(TEXTURE_SETS, color)) continue;
    const maps = {...TEXTURE_SETS[color]};
    textureSets[color] = maps;
    for (const path of Object.values(maps)) for (const resource of resourcePaths(path)) paths.add(resource);
  }
  return Object.keys(textureSets).length ? {...record, textureSets, paths: [...paths].sort()} : record;
}
/* Engine-effect roles are not cube faces. Keep raw fallback definitions as provenance only. */
function withDeclaredBindings(record,definition,bindings) {
 if(!bindings)return record;
 const bound={...record,bindings};
 if(record.id!=='bubble_column'||record.model!=='sprite')return bound;
 const parts=['up','down','north','south'];
 const paths=[...new Set([...Object.values(bindings).flat(),...record.icons,...Object.values(record.carried??{}).flat()])].sort();
 return {...bound,faces:Object.fromEntries(parts.map(face=>[face,[...record.faces[face]]])),variants:Object.fromEntries(parts.map(face=>[face,[...record.variants[face]]])),paths,source:{kind:'engine-effect',template:'bubble_column',definition:structuredClone(definition)}};
}
const DOORS = Object.freeze({wooden_door: 'wood', spruce_door: 'spruce', birch_door: 'birch', jungle_door: 'jungle', acacia_door: 'acacia', dark_oak_door: 'dark_oak', iron_door: 'iron'});
/* Pinned lit furnace records place their front on east; editor state pairs share a south-facing front. */
const LIT_FRONTS = Object.freeze({
  lit_furnace: ['furnace_front_on', 'furnace_side'],
  lit_blast_furnace: ['blast_furnace_front_on', 'blast_furnace_side'],
  lit_smoker: ['smoker_front_on', 'smoker_side']
});
function resourceVariants(value) {
  if (typeof value === 'string') {
    if (!/^textures\/[A-Za-z0-9_./-]+$/.test(value) || value.split('/').some(p => p === '..' || p === '.' || !p)) throw new Error('Invalid resource path: ' + value);
    return [value];
  }
  if (Array.isArray(value)) return value.flatMap(resourceVariants);
  if (value && typeof value === 'object' && own(value, 'path')) return resourceVariants(value.path);
  throw new Error('Unsupported texture resource');
}
function resourcePaths(value) {
  return [...new Set(resourceVariants(value))];
}
function resolveTexture(key, atlas) {
  if (typeof key !== 'string' || !own(atlas, key)) throw new Error('Unresolved texture key: ' + key);
  return resourcePaths(atlas[key].textures);
}
function blockTexture(id, key, atlas) {
  if (typeof key !== 'string' || !own(atlas, key)) throw new Error('Unresolved texture key: ' + key);
  const paths = resourceVariants(atlas[key].textures);
  if (key !== 'door_lower' && key !== 'door_upper') return paths;
  if (!own(DOORS, id)) throw new Error('Unassigned shared door atlas: ' + id);
  const half = key === 'door_lower' ? 'lower' : 'upper';
  const path = 'textures/blocks/door_' + DOORS[id] + '_' + half;
  if (!paths.includes(path)) throw new Error('Missing assigned door texture: ' + id + ': ' + path);
  return [path];
}
function resolveFaces(value, atlas, id) {
  if (typeof value === 'string') return Object.fromEntries(FACE_NAMES.map(face => [face, blockTexture(id, value, atlas)]));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid block texture definition');
  const front = own(LIT_FRONTS, id) ? LIT_FRONTS[id] : null;
  const swapFront = front && value.east === front[0] && value.south === front[1];
  return Object.fromEntries(FACE_NAMES.map(face => {
    const sourceFace = swapFront && face === 'south' ? 'east' : swapFront && face === 'east' ? 'south' : face;
    const key = value[sourceFace] ?? value.side;
    if (key === undefined) throw new Error('Missing block face: ' + face);
    return [face, blockTexture(id, key, atlas)];
  }));
}
function uniqueFaces(value) {
  return Object.fromEntries(Object.entries(value).map(([face, paths]) => [face, [...new Set(paths)]]));
}
/* A hand-held image counts as an icon when every carried face is the same single image, it is not also a world texture of the block, and no model part is bound to it. Banners and engine-effect sprites keep their own declared icons. */
function carriedSprite(record, bindings) {
  if (record.model === 'sprite' || record.model === 'banner' || !record.carried) return null;
  const faces = Object.values(record.carried);
  if (!faces.length || faces.some(paths => paths.length !== 1 || paths[0] !== faces[0][0])) return null;
  const path = faces[0][0];
  if (Object.values(record.faces).some(paths => paths.includes(path))) return null;
  if (bindings && Object.values(bindings).some(paths => Array.isArray(paths) && paths.includes(path))) return null;
  return path;
}
function normalizeBlock(id, definition, atlas, options = {}) {
  if (typeof id !== 'string' || !/^[a-z0-9_]+$/.test(id)) throw new Error('Invalid block id');
  const variants = resolveFaces(definition.textures, atlas, id);
  const carriedVariants = definition.carried_textures === undefined ? null : resolveFaces(definition.carried_textures, atlas, id);
  const modelFaces = uniqueFaces(variants), carriedFaces = carriedVariants === null ? null : uniqueFaces(carriedVariants);
  const icons = [...new Set((options.icons ?? []).flatMap(resourcePaths))].sort();
  /* Tall plants bind only their two halves. Their side faces point at the sunflower's shared atlas entry, so they stay in faces as provenance but are not owned (or editable) resources. */
  const owned = options.model === 'flower' ? {up: modelFaces.up, down: modelFaces.down} : modelFaces;
  const paths = [...new Set([...Object.values(owned).flat(), ...Object.values(carriedFaces ?? {}).flat(), ...icons])].sort();
  const record = attachMaterialMaps({id, model: options.model ?? null, states: options.states ?? null, faces: modelFaces, carried: carriedFaces, variants, carriedVariants, icons, paths});
  if (options.existing) for (const path of record.paths) if (!own(options.existing, path)) throw new Error('Missing resource file: ' + path);
  const bindings = modelPartBindings(record);
  const sprite = carriedSprite(record, bindings);
  const finished = sprite && !record.icons.includes(sprite) ? {...record, icons: [...record.icons, sprite].sort()} : record;
  return withDeclaredBindings(finished,definition,bindings);
}
function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])]));
  return value;
}
function resourceSignature(record) {
  if (!record.model) throw new Error('Model identity is required for deduplication');
  return JSON.stringify(ordered({model: record.model, states: record.states, faces: record.faces, carried: record.carried, variants: record.variants, carriedVariants: record.carriedVariants, icons: record.icons, bindings: record.bindings, textureSets: record.textureSets}));
}

/* ── states (was catalog/states.mjs) ── */
/* State groups preserve distinct records and every resource. Prefixes alone never authorize a merge. */
const STATE_KEY = /^[a-z][a-z0-9_]*$/;
const POWER_GROUPS = Object.freeze([
 ['furnace', 'lit_furnace'], ['blast_furnace', 'lit_blast_furnace'],
 ['smoker', 'lit_smoker'], ['redstone_lamp', 'lit_redstone_lamp'],
 ['unlit_redstone_torch', 'redstone_torch'],
 ['unpowered_repeater', 'powered_repeater'], ['unpowered_comparator', 'powered_comparator']
].map(pair => Object.freeze(pair)));
function powerRules(records) {
 const rules=POWER_GROUPS.filter(pair => pair.every(id => own(records, id))).map(([off, on]) => ({
  card: off === 'unlit_redstone_torch' ? on : off,
  parameter: 'powered', default: 'off', variants: {off, on}
 }));
 for(const rule of [
  {card:'pumpkin',parameter:'variant',default:'plain',variants:{plain:'pumpkin',carved:'carved_pumpkin',lit:'lit_pumpkin'}},
  {card:'anvil',parameter:'damage',default:'undamaged',variants:{undamaged:'anvil',chipped:'chipped_anvil',damaged:'damaged_anvil'}},
  {card:'amethyst_cluster',parameter:'growth',default:'cluster',variants:{small:'small_amethyst_bud',medium:'medium_amethyst_bud',large:'large_amethyst_bud',cluster:'amethyst_cluster'}},
  {card:'pitcher_plant',parameter:'variant',default:'grown',variants:{crop:'pitcher_crop',grown:'pitcher_plant'}},
  {card:'daylight_detector',parameter:'mode',default:'day',variants:{day:'daylight_detector',inverted:'daylight_detector_inverted'}},
  {card:'closed_eyeblossom',parameter:'bloom',default:'closed',variants:{closed:'closed_eyeblossom',open:'open_eyeblossom'},models:{closed:'cross',open:'emissive_cross'}}
 ])if(Object.values(rule.variants).every(id=>own(records,id)))rules.push(rule);
 return rules;
}
function compileStateGroups(records, rules) {
 if (!Array.isArray(rules)) throw new Error('State rules must be an array');
 const groups = Object.create(null), routes = Object.create(null), claimed = new Set();
 for (const rule of rules) {
  if (!rule || typeof rule.card !== 'string' || typeof rule.parameter !== 'string' || !STATE_KEY.test(rule.parameter) || !rule.variants || Array.isArray(rule.variants)) throw new Error('Invalid state rule');
  const entries = Object.entries(rule.variants);
  if (entries.length < 2 || !own(rule.variants, rule.default)) throw new Error('Invalid state default');
  if (own(groups, rule.card) || !entries.some(([, id]) => id === rule.card)) throw new Error('Invalid state card: ' + rule.card);
  const first = records[rule.card];
  if (!first || typeof first.model !== 'string' || !first.model) throw new Error('Missing state model: ' + rule.card);
  const explicit = own(rule, 'models'), models = Object.create(null);
  if (explicit) {
   if (!rule.models || typeof rule.models !== 'object' || Array.isArray(rule.models) || Object.keys(rule.models).length !== entries.length || entries.some(([value]) => !own(rule.models, value) || typeof rule.models[value] !== 'string' || !rule.models[value].trim())) throw new Error('Invalid state model contract: ' + rule.card);
  }
  const paths = new Set(), variants = Object.create(null);
  for (const [value, id] of entries) {
   if (!STATE_KEY.test(value) || typeof id !== 'string' || !own(records, id) || claimed.has(id)) throw new Error('Invalid or repeated state member: ' + id);
   const record = records[id], expected = explicit ? rule.models[value] : first.model;
   if (record.model !== expected) throw new Error('State model mismatch: ' + id);
   if (!Array.isArray(record.paths) || !record.paths.length || record.paths.some(p => typeof p !== 'string')) throw new Error('Invalid state resources: ' + id);
   claimed.add(id);record.paths.forEach(path => paths.add(path));
   variants[value] = id;routes[id] = {card: rule.card, state: {[rule.parameter]: value}};
   if (explicit) models[value] = expected;
  }
  groups[rule.card] = {parameter: rule.parameter, default: rule.default, variants, paths: [...paths].sort(), ...(explicit ? {models} : {})};
 }
 return {groups, routes, cards: Object.keys(records).filter(id => !claimed.has(id) || own(groups, id)).sort()};
}

export {createCatalogAccess, resourceVariants, resourcePaths, resolveTexture, normalizeBlock, resourceSignature, POWER_GROUPS, powerRules, compileStateGroups};
