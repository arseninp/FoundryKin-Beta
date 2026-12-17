/* catalog/build.mjs — compile, identity, items, load. Sources: identity, items, compile, load. Map: docs/index.md */
import {own, dictionary} from '../shared/guards.mjs';
import {resourceSignature, resourceVariants, normalizeBlock, powerRules, compileStateGroups} from './lookup.mjs';
import {bedSourcePlan, normalizeBedSource, attachSignSource, attachChestSource, attachShulkerSource, attachBannerSource, attachCopperGolemSource, attachSkullSource, attachDecoratedPotSource, attachConduitSource, attachBellSource} from './rules-sources.mjs';
import {blockIconLinks, duplicateRules, familyRules, familyDefault, attachDependencies} from './rules-identity.mjs';
import {ITEM_ALIASES} from './rules-inventory.mjs';
import {armorMember, armorSheets, elytraSheet, ARMOR_PIECES, MODELS_CATEGORY} from './rules-armor.mjs';
import {KINDS} from './kinds.mjs';

/* ── identity (was catalog/identity.mjs) ── */
/* Compile approved duplicate relationships; never merge by one shared PNG. */
function compileAliases(records, requested) {
  const aliases = {}, decisions = [];
  for (const id of Object.keys(requested).sort()) {
    const rule = requested[id];
    if (!rule || typeof rule.target !== 'string' || typeof rule.reason !== 'string' || !rule.reason.trim()) throw new Error('Invalid alias rule: ' + id);
    if (id === rule.target) throw new Error('Self alias: ' + id);
    if (!Object.hasOwn(records, id) || !Object.hasOwn(records, rule.target)) throw new Error('Missing alias endpoint: ' + id);
    aliases[id] = rule.target;
  }
  function canonical(id) {
    const visited = new Set();
    while (Object.hasOwn(aliases, id)) {
      if (visited.has(id)) throw new Error('Alias cycle: ' + id);
      visited.add(id); id = aliases[id];
    }
    return id;
  }
  for (const id of Object.keys(aliases)) {
    const target = canonical(id);
    if (resourceSignature(records[id]) !== resourceSignature(records[target])) throw new Error('Alias would lose model, state or resource: ' + id);
    aliases[id] = target;
    decisions.push({id, target, reason: requested[id].reason});
  }
  return {aliases, visible: Object.keys(records).filter(id => !Object.hasOwn(aliases, id)).sort(), decisions};
}

/* ── items (was catalog/items.mjs) ── */
/* Item variants share the same index-preserving parser as block resources. */
function indexItems(atlas, inventory) {
  return Object.fromEntries(Object.keys(atlas).sort().map(id => {
    const alternatives = resourceVariants(atlas[id].textures);
    const paths = [...new Set(alternatives)];
    if (!paths.length) throw new Error('Empty item resource: ' + id);
    for (const path of paths) if (!own(inventory, path)) throw new Error('Missing item resource: ' + path);
    return [id, {id, kind: 'sprite', paths, variants: alternatives}];
  }));
}
function resolveIcons(items, references) {
  if (!Array.isArray(references)) throw new Error('Icon references must be an array');
  const paths = references.flatMap(reference => {
    const key = typeof reference === 'string' ? reference : reference?.item;
    if (typeof key !== 'string' || !own(items, key)) throw new Error('Unknown item icon: ' + key);
    if (typeof reference === 'string') return items[key].paths;
    if (!reference || Array.isArray(reference) || !Object.hasOwn(reference, 'variant') || Object.keys(reference).some(k => k !== 'item' && k !== 'variant')) throw new Error('Invalid item variant reference');
    const index = reference.variant;
    if (!Number.isInteger(index) || index < 0 || index >= items[key].variants.length) throw new Error('Invalid item variant: ' + key);
    return [items[key].variants[index]];
  });
  return [...new Set(paths)];
}
/* Each inventory entry is an item card kept in items, unless a block already shows its file as an icon: then the item name opens that block (routes). Block ids are never reused. Worn armor is one card per material (rules-armor.mjs): the four piece names become item aliases of it (worn), the card lists the piece sprites first, then its sheets, keeps the sprites as its icons and binds the outer sheet (and the inner one when it exists) for the model view, outer first (binding values are arrays of paths, as in block records). The elytra card owns its own sheet. A piece whose outer sheet is missing from the inventory stays a plain sprite card. */
function compileInventory(table, records, items, aliases, existing) {
  const icons = new Map(), kinds = {}, routes = {}, worn = {}, sets = new Map();
  for (const id of Object.keys(records).sort()) for (const path of records[id].icons ?? []) {
    if (!icons.has(path)) icons.set(path, []);
    icons.get(path).push(id);
  }
  for (const id of Object.keys(table).sort()) {
    const path = table[id];
    if (!/^[a-z0-9_]+$/.test(id) || typeof path !== 'string' || !own(existing, path)) throw new Error('Invalid inventory entry: ' + id);
    if (own(records, id) || own(aliases, id)) throw new Error('Inventory id is a block id: ' + id);
    if (icons.has(path)) {routes[id] = icons.get(path)[0];continue;}
    const member = armorMember(id);
    if (member && own(existing, armorSheets(member.sheet).outer)) {
      if (own(items, id) && (items[id].paths.length !== 1 || items[id].paths[0] !== path)) throw new Error('Inventory id is an item atlas key with another file: ' + id);
      if (!sets.has(member.set)) sets.set(member.set, {member, pieces: {}});
      sets.get(member.set).pieces[member.piece] = {id, path};
      continue;
    }
    if (own(items, id)) {
      if (items[id].paths.length !== 1 || items[id].paths[0] !== path) throw new Error('Inventory id is an item atlas key with another file: ' + id);
    } else items[id] = {id, kind: 'sprite', paths: [path], variants: [path]};
    kinds[id] = 'item';
    const wings = elytraSheet(id);
    if (wings && own(existing, wings)) items[id] = {...items[id], paths: [path, wings], icons: [path], model: 'armor_elytra', bindings: {armor: [wings]}};
  }
  for (const [setId, {member, pieces}] of [...sets].sort(([a], [b]) => a.localeCompare(b))) {
    const {outer, inner} = armorSheets(member.sheet), layered = member.layers === 2 && own(existing, inner);
    const order = ARMOR_PIECES.filter(piece => own(pieces, piece)), sprites = order.map(piece => pieces[piece].path);
    const keeps = own(pieces, 'helmet') && pieces.helmet.id === setId;
    if (own(records, setId) || own(aliases, setId) || own(kinds, setId) || own(routes, setId) || (own(items, setId) && !keeps)) throw new Error('Armor card id is taken: ' + setId);
    const paths = [...sprites, outer, ...(layered ? [inner] : [])];
    for (const piece of order) if (pieces[piece].id !== setId) {
      delete items[pieces[piece].id];
      worn[pieces[piece].id] = setId;
    }
    items[setId] = {id: setId, kind: 'sprite', paths, variants: [...paths], icons: [...sprites], model: 'armor', bindings: {outer: [outer], ...(layered ? {inner: [inner]} : {})}};
    kinds[setId] = 'item';
  }
  return {kinds, routes, worn};
}

/* ── compile (was catalog/compile.mjs) ── */
/* Pure catalog assembly. No DOM, network, storage, or model registration side effects. */
/* One source attachment per model name; models without source rules keep the plain record. */
const SOURCE_ATTACHERS = {sign: attachSignSource, chest: attachChestSource, shulker_box: attachShulkerSource, banner: attachBannerSource, copper_golem_statue: attachCopperGolemSource, skull: attachSkullSource, decorated_pot: attachDecoratedPotSource, conduit: attachConduitSource, bell: attachBellSource};
function requireObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid ' + label);
  return value;
}
function compileCatalog(input) {
  const terrain = requireObject(input.terrain, 'terrain atlas');
  const inventory = requireObject(input.existing, 'resource inventory');
  const bedSources = bedSourcePlan(requireObject(input.blocks, 'blocks'), requireObject(input.models, 'model assignments'), inventory, requireObject(input.aliases ?? {}, 'duplicate rules'));
  const {blocks, models} = bedSources;
  const atlas = requireObject(input.items ?? {}, 'item atlas');
  const explicitLinks = requireObject(input.icons ?? {}, 'icon links');
  const defaults = input.items === undefined ? {} : blockIconLinks(blocks, atlas);
  const links = Object.fromEntries([...Object.entries(defaults), ...Object.entries(explicitLinks)]);
  const rules = duplicateRules(blocks, bedSources.aliases);
  const items = indexItems(atlas, inventory);
  for (const id of Object.keys(links)) if (!own(blocks, id)) throw new Error('Icon owner is missing: ' + id);
  const built = Object.fromEntries(Object.keys(blocks).sort().map(id => {
    const assignment = models[id];
    if (!own(models, id) || !assignment || typeof assignment.model !== 'string' || !assignment.model.trim()) throw new Error('Missing model assignment: ' + id);
    const iconOwner = own(rules, id) ? rules[id].target : id;
    const references = links[id] ?? links[iconOwner] ?? [];
    const icons = resolveIcons(items, references);
    const record = own(bedSources.sources, id) ? normalizeBedSource(id, bedSources.sources[id], blocks[id], assignment, icons, inventory) : normalizeBlock(id, blocks[id], terrain, {model: assignment.model, states: assignment.states, icons, existing: inventory});
    const attach = own(SOURCE_ATTACHERS, assignment.model) ? SOURCE_ATTACHERS[assignment.model] : null;
    return [id, attach ? attach(record, blocks[id], inventory) : record];
  }));
  const records = attachDependencies(built, requireObject(input.dependencies ?? {}, 'model dependencies'), inventory);
  const plannedFamilies = familyRules(records, requireObject(input.families ?? {}, 'family rules')), equivalentDoubles = [];
  for (const [base, forms] of Object.entries(plannedFamilies)) {
    const source = forms.double_slab;
    if (typeof source !== 'string' || !own(records, base) || !own(records, source)) continue;
    if (records[base].model === 'cube' && records[source].model === 'cube' && resourceSignature(records[base]) === resourceSignature(records[source])) {
      equivalentDoubles.push({base, source});
      if (!own(rules, source)) rules[source] = {target: base, reason: 'double slab is editor-equivalent to the material block'};
    }
  }
  const identity = compileAliases(records, rules);
  for (const {base, source} of equivalentDoubles) {
    if ((identity.aliases[source] ?? source) === (identity.aliases[base] ?? base)) delete plannedFamilies[base].double_slab;
  }
  const stateRecords = Object.fromEntries(identity.visible.map(id => [id, records[id]]));
  const states = compileStateGroups(stateRecords, powerRules(stateRecords));
  const families = Object.create(null), familyDefaults = Object.create(null), owners = new Map();
  const canonical = id => {
    const target = own(identity.aliases, id) ? identity.aliases[id] : id;
    return own(states.routes, target) ? states.routes[target].card : target;
  };
  for (const [sourceBase, forms] of Object.entries(plannedFamilies)) {
    requireObject(forms, 'family forms');
    const initial = familyDefault(records, sourceBase, forms), native = own(records, sourceBase);
    const base = native ? canonical(sourceBase) : sourceBase;
    const entries = families[base] ?? (native ? {native: base} : {});
    if (own(forms, 'native')) throw new Error('Reserved family form: native');
    for (const [form, sourceId] of Object.entries(forms)) {
      if (!/^[a-z][a-z0-9_]*$/.test(form) || !own(records, sourceId)) throw new Error('Invalid family variant: ' + sourceId);
      const id = canonical(sourceId);
      if (id === base) throw new Error('Family variant equals base: ' + id);
      if (own(entries, form)) {
        if (entries[form] !== id) throw new Error('Conflicting family form: ' + base + ':' + form);
        continue;
      }
      if (owners.has(id)) throw new Error('Variant belongs to multiple forms: ' + id);
      owners.set(id, base);entries[form] = id;
    }
    if (!own(entries, initial)) throw new Error('Missing family default: ' + base);
    if (own(familyDefaults, base) && familyDefaults[base] !== initial) throw new Error('Conflicting family default: ' + base);
    families[base] = entries;familyDefaults[base] = initial;
  }
  for (const base of Object.keys(families)) if (owners.has(base)) throw new Error('Nested family base: ' + base);
  for (const {base: sourceBase} of equivalentDoubles) {
    const base = canonical(sourceBase), entries = families[base];
    if (entries && Object.keys(entries).length === 1 && entries.native === base) {delete families[base];delete familyDefaults[base];}
  }
  const cards = [...states.cards.filter(id => !owners.has(id)), ...Object.keys(families).filter(base => !own(records, base))].sort();
  const sprites = compileInventory(requireObject(input.inventory ?? {}, 'item inventory'), records, items, identity.aliases, inventory);
  const itemAliases = {...sprites.routes, ...sprites.worn};
  for (const [id, target] of Object.entries(ITEM_ALIASES)) {
    if (!own(sprites.kinds, target)) continue;
    if (own(sprites.kinds, id) || own(records, id) || own(identity.aliases, id) || own(itemAliases, id)) throw new Error('Item alias is taken: ' + id);
    itemAliases[id] = target;
  }
  const spriteCards = Object.keys(sprites.kinds), allCards = [...cards, ...spriteCards].sort();
  /* A block card that an item name opens is also listed under the items category. */
  const alsoCategories = {};
  for (const target of Object.values(itemAliases)) {
    if (!own(records, target)) continue;
    const base = canonical(target), card = owners.has(base) ? owners.get(base) : base;
    if (!allCards.includes(card)) throw new Error('Item name opens a block without a card: ' + target);
    alsoCategories[card] = [KINDS.item.category];
  }
  /* An item card with a model sheet (worn armor, the elytra) is also listed under the models section, named after the folder textures/models; its id and its items category stay. */
  for (const id of spriteCards) if (own(items[id], 'model')) alsoCategories[id] = [MODELS_CATEGORY];
  const resources = new Map();
  function add(path, owner) {
    if (!resources.has(path)) resources.set(path, []);
    resources.get(path).push(owner);
  }
  for (const [id, record] of Object.entries(records)) for (const path of record.paths) add(path, {kind: 'block', id});
  for (const [id, item] of Object.entries(items)) for (const path of item.paths) add(path, {kind: 'item', id});
  const represented = new Set(cards.filter(id => own(records, id)));
  Object.values(families).forEach(forms => Object.values(forms).forEach(id => represented.add(id)));
  for (const [id, route] of Object.entries(states.routes)) {
    if (!represented.has(route.card)) throw new Error('State card is inaccessible: ' + id);
    represented.add(id);
  }
  for (const [id, target] of Object.entries(identity.aliases)) {
    if (!represented.has(target)) throw new Error('Alias target is inaccessible: ' + id);
    represented.add(id);
  }
  if (represented.size !== Object.keys(records).length) throw new Error('Unreachable catalog record');
  const itemTables = spriteCards.length || Object.keys(itemAliases).length ? {kinds: sprites.kinds, itemAliases, alsoCategories} : {};
  return {schema: 1, records, items, cards: allCards, category: Object.fromEntries(allCards.map(id => [id, own(sprites.kinds, id) ? KINDS.item.category : KINDS.block.category])), families, familyDefaults, aliases: identity.aliases, decisions: identity.decisions, stateGroups: states.groups, stateRoutes: states.routes, resources: Object.fromEntries([...resources].sort(([a], [b]) => a.localeCompare(b))), ...itemTables};
}

/* ── load (was catalog/load.mjs) ── */
/* Pure loading helpers shared by the audit tool and the future catalog build. No network, DOM or storage access. */
function parseLooseJson(text) {
  const clean = String(text).replace(/^\uFEFF/, '');
  try { return JSON.parse(clean); } catch {}
  const stripped = clean.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (all, quoted) => quoted ?? ' ').replace(/("(?:\\.|[^"\\])*")|,(\s*[}\]])/g, (all, quoted, close) => quoted ?? close);
  return JSON.parse(stripped);
}
/* Only these auxiliary definitions are admitted as catalog block sources. */
function admitAuxiliaryBlocks(blocks, auxiliary = {}) {
  if (!dictionary(blocks) || !dictionary(auxiliary)) throw new Error('Invalid auxiliary block sources');
  const admitted = {...blocks};
  for (const [id, definition] of Object.entries(auxiliary)) {
    if (!['end_gateway', 'lava_cauldron'].includes(id)) throw new Error('Unassigned auxiliary block source: ' + id);
    if (!dictionary(definition)) throw new Error('Invalid auxiliary block definition: ' + id);
    if (own(blocks, id)) throw new Error('Conflicting auxiliary block source: ' + id);
    admitted[id] = structuredClone(definition);
  }
  return admitted;
}
/* Pinned chunks contain blocks, terrain/items texture_data, existing, auxiliary and optionally inventory sections. */
function assembleChunks(manifest, parts) {
  if (!dictionary(manifest) || manifest.schema !== 1 || !dictionary(manifest.counts) || !Array.isArray(parts)) throw new Error('Unsupported catalog manifest');
  const data = {blocks: {}, terrain: {texture_data: {}}, existing: {}, auxiliary: {}, source: manifest.source};
  const hasItems = own(manifest.counts, 'items'), hasInventory = own(manifest.counts, 'inventory');
  if (hasItems) {
    if (!Number.isSafeInteger(manifest.counts.items) || manifest.counts.items < 0) throw new Error('Invalid item atlas count');
    data.items = {texture_data: {}};
  }
  if (hasInventory) {
    if (!Number.isSafeInteger(manifest.counts.inventory) || manifest.counts.inventory < 0) throw new Error('Invalid item inventory count');
    data.inventory = {};
  }
  for (const part of parts) {
    const section = String(part.name).split('-')[0];
    if (section === 'items' && !hasItems) throw new Error('Item atlas count is missing');
    if (section === 'inventory' && !hasInventory) throw new Error('Item inventory count is missing');
    const target = section === 'terrain' || section === 'items' ? data[section].texture_data : own(data, section) && section !== 'source' ? data[section] : null;
    if (!target) continue;
    if (!dictionary(part.value)) throw new Error('Invalid catalog section: ' + part.name);
    for (const [key, value] of Object.entries(part.value)) {
      if (own(target, key)) throw new Error('Duplicate catalog key: ' + key);
      target[key] = value;
    }
  }
  const counts = {blocks: Object.keys(data.blocks).length, terrain: Object.keys(data.terrain.texture_data).length, existing: Object.keys(data.existing).length};
  if (hasItems) counts.items = Object.keys(data.items.texture_data).length;
  if (hasInventory) counts.inventory = Object.keys(data.inventory).length;
  for (const name of Object.keys(counts)) if (counts[name] !== manifest.counts[name]) throw new Error('Catalog count mismatch: ' + name);
  data.blocks = admitAuxiliaryBlocks(data.blocks, data.auxiliary);
  return data;
}
/* Unpacked Mojang files: blocks.json, terrain_texture.json and optionally flipbook_textures.json. */
function fromRawFiles({blocks, terrain, flipbook}) {
  if (!dictionary(blocks) || !dictionary(terrain) || !dictionary(terrain.texture_data)) throw new Error('Invalid raw resource files');
  const entries = Object.fromEntries(Object.entries(blocks).filter(([, value]) => dictionary(value)));
  return {blocks: entries, terrain, existing: null, flipbook: Array.isArray(flipbook) ? flipbook : []};
}

export {compileAliases, indexItems, resolveIcons, compileCatalog, parseLooseJson, admitAuxiliaryBlocks, assembleChunks, fromRawFiles};
