/* Generate reviewable catalog inputs from a single checked-out Mojang commit. */
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { admitBlocks, parseJsonc } from './prepare-catalog-inputs.mjs';
import {blockIconLinks, withFileIcons} from '../catalog/rules-identity.mjs';
import {inventoryCards} from '../catalog/rules-inventory.mjs';
import {indexItems, resolveIcons} from '../catalog/build.mjs';
const COMMIT = '46ba6ea985fb5a92d79a9419198f10dda14c199d';
const LIMIT = 22000;
const POLICY = { exclude: { camera: 'outside-current-editor-scope' } };
const ALIASES = {
  grass_block: { from: 'grass', rationale: 'active registry id uses the legacy grass resource record' },
  iron_chain: { from: 'chain', rationale: 'active registry id uses the legacy chain resource record' },
  sea_lantern: { from: 'seaLantern', rationale: 'canonicalize legacy resource id casing' },
  trip_wire: { from: 'tripWire', rationale: 'canonicalize legacy resource id casing' }
};
const AUXILIARY = ['end_gateway', 'lava_cauldron'];
/* Registry ids that have no catalog entry on purpose: no textures in blocks.json or no resource definition at all. An id that no rule names stops the build. A rule marked pending is work that waits for the owner: the id stays listed in report.gaps until it gets a declaration and a model. */
const GAP_RULES = [
  {reason: 'education-edition', pattern: /^(?:element_(?:\d+|constructor)|hard_(?:[a-z_]+_stained_)?glass(?:_pane)?|colored_torch_(?:blue|green|purple|red)|chemical_heat|compound_creator|lab_table|material_reducer|underwater_tnt|underwater_torch)$/},
  {reason: 'engine-internal', pattern: /^(?:air|unknown|light_block_\d+|piston_arm_collision|sticky_piston_arm_collision)$/},
  {reason: 'pending', pattern: /^(?:red_shrub|shelf_mushroom|straw_bed)$/, pending: true}
];
function explainGaps(report) {
  const ids = [...report.withoutTextures, ...report.withoutResourceDefinition, ...report.invalidResourceDefinition].sort();
  const unexplained = [], groups = new Map();
  for (const id of ids) {
    const rule = GAP_RULES.find(row => row.pattern.test(id));
    if (!rule) { unexplained.push(id); continue; }
    if (!groups.has(rule.reason)) groups.set(rule.reason, []);
    groups.get(rule.reason).push(id);
  }
  if (unexplained.length) throw new Error('Registry ids without a catalog entry and without a rule in GAP_RULES: ' + unexplained.join(', '));
  return GAP_RULES.map(rule => ({reason: rule.reason, count: (groups.get(rule.reason) ?? []).length, ...(rule.pending ? {ids: groups.get(rule.reason) ?? []} : {})}));
}
function textureKeys(value, result) {
  if (typeof value === 'string') result.add(value);
  else if (Array.isArray(value)) value.forEach(v => textureKeys(v, result));
  else if (value && typeof value === 'object') Object.values(value).forEach(v => textureKeys(v, result));
}
function normalizeLegacyAliases(definitions, registry) {
  const active = new Set((registry.data_items || []).map(e => e && typeof e.name === 'string' ? e.name.replace(/^minecraft:/, '') : ''));
  const normalized = { ...definitions }, applied = [];
  for (const [target, mapping] of Object.entries(ALIASES)) {
    if (!active.has(target)) throw new Error('Alias target is absent from pinned registry: ' + target);
    if (Object.hasOwn(definitions, target)) { applied.push({ target, from: null, reason: 'native-resource-definition-present' }); continue; }
    const source = definitions[mapping.from];
    if (!source || !source.textures) throw new Error('Required legacy resource alias source is missing: ' + mapping.from);
    normalized[target] = structuredClone(source);
    applied.push({ target, from: mapping.from, rationale: mapping.rationale });
  }
  return { definitions: normalized, applied };
}
export function snapshot(definitions, registry, terrain, paths, commit, items, itemRegistry) {
  if (commit !== COMMIT) throw new Error('Unexpected Mojang source commit');
  if (!terrain || !terrain.texture_data) throw new Error('Missing terrain texture data');
  const aliases = normalizeLegacyAliases(definitions, registry);
  const admitted = admitBlocks(aliases.definitions, registry, POLICY, { commit });
  const gaps = explainGaps(admitted.report);
  const auxiliary = Object.fromEntries(AUXILIARY.filter(id => definitions[id]).map(id => [id, structuredClone(definitions[id])]));
  const keys = new Set();
  for (const entry of [...Object.values(admitted.blocks), ...Object.values(auxiliary)]) {
    textureKeys(entry.textures, keys);textureKeys(entry.carried_textures, keys);
  }
  const missingTerrainKeys = [...keys].filter(key => !Object.hasOwn(terrain.texture_data, key)).sort();
  const selectedTerrain = Object.fromEntries([...keys].sort().filter(key => Object.hasOwn(terrain.texture_data, key)).map(key => [key, terrain.texture_data[key]]));
  const existing = [...new Set(paths.filter(path => /^resource_pack\/textures\/.+\.(png|tga)$/.test(path)).map(path => path.slice(14, -4)))].sort();
  if (!existing.length) throw new Error('Empty resource file inventory');
  let selectedItems, inventory;
  if (items !== undefined) {
    if (!items || !items.texture_data || typeof items.texture_data !== 'object' || Array.isArray(items.texture_data)) throw new Error('Missing item texture data');
    const atlas = withFileIcons(items.texture_data, existing);
    const links = blockIconLinks({...admitted.blocks, ...auxiliary}, atlas);
    const itemKeys = new Set(Object.values(links).flat().map(reference => typeof reference === 'string' ? reference : reference.item));
    /* The single bed source expands into color records at compilation, not admission. */
    if (Object.hasOwn(admitted.blocks, 'bed')) itemKeys.add('bed');
    selectedItems = Object.fromEntries([...itemKeys].sort().map(key => {
      if (!Object.hasOwn(atlas, key)) throw new Error('Missing item-atlas entry: ' + key);
      return [key, structuredClone(atlas[key])];
    }));
    if (itemRegistry !== undefined) {
      /* Files that block cards show as icons; inventory entries on them are routed to those cards at compilation. */
      const index = indexItems(selectedItems, Object.fromEntries(existing.map(path => [path, 1])));
      const iconFiles = new Set(Object.values(links).flatMap(references => resolveIcons(index, references)));
      if (Object.hasOwn(admitted.blocks, 'bed')) for (const path of index.bed.paths) iconFiles.add(path);
      inventory = inventoryCards({items: itemRegistry, blocks: registry, atlas, iconFiles}).inventory;
      for (const path of Object.values(inventory)) if (!existing.includes(path)) throw new Error('Missing inventory resource: ' + path);
    }
  }
  return {
    source: admitted.source,
    blocks: admitted.blocks,
    terrain: selectedTerrain,
    ...(selectedItems === undefined ? {} : {items: selectedItems}),
    ...(inventory === undefined ? {} : {inventory}),
    existing,
    auxiliary,
    report: { ...admitted.report, gaps, legacyAliases: aliases.applied, missingTerrainKeys, auxiliaryResources: Object.keys(auxiliary), excludedByPolicy: POLICY.exclude }
  };
}
export function chunks(object, limit = LIMIT) {
  const result = [];let current = {};
  for (const [key, value] of Object.entries(object)) {
    const next = { ...current, [key]: value };
    if (Buffer.byteLength(JSON.stringify(next)) > limit && Object.keys(current).length) { result.push(current);current = { [key]: value }; }
    else current = next;
    if (Buffer.byteLength(JSON.stringify(current)) > limit) throw new Error('One catalog entry exceeds chunk size');
  }
  if (Object.keys(current).length) result.push(current);
  return result;
}
export async function writeCandidate(directory, data) {
  const documents = [];
  function add(name, value) {
    const text = JSON.stringify(value) + '\n';
    if (Buffer.byteLength(text) > 25000) throw new Error('Generated file exceeds 25000 bytes: ' + name);
    documents.push({ name, text, sha256: createHash('sha256').update(text).digest('hex') });
  }
  const sections = ['blocks', 'terrain', 'auxiliary', 'existing'];
  if (data.items !== undefined) sections.push('items');
  if (data.inventory !== undefined) sections.push('inventory');
  for (const section of sections) {
    const object = section === 'existing' ? Object.fromEntries(data.existing.map(path => [path, 1])) : data[section];
    chunks(object).forEach((chunk, i) => add(section + '-' + String(i).padStart(3, '0') + '.json', chunk));
  }
  add('report.json', data.report);
  const counts = { blocks: Object.keys(data.blocks).length, terrain: Object.keys(data.terrain).length, existing: data.existing.length };
  if (data.items !== undefined) counts.items = Object.keys(data.items).length;
  if (data.inventory !== undefined) counts.inventory = Object.keys(data.inventory).length;
  add('manifest.json', { schema: 1, candidate: true, source: data.source, counts, files: documents.map(({ name, sha256 }) => ({ name, sha256 })) });
  await rm(directory, { recursive: true, force: true });await mkdir(directory, { recursive: true });
  for (const document of documents) await writeFile(resolve(directory, document.name), document.text);
}
export async function main(args) {
  if (args.length !== 2) throw new Error('Usage: node scripts/build-catalog-candidate.mjs SOURCE_DIRECTORY OUTPUT_DIRECTORY');
  const [directory, output] = args;
  const commit = execFileSync('git', ['-C', directory, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const read = async path => parseJsonc(await readFile(resolve(directory, path), 'utf8'));
  const [definitions, registry, terrain, items, itemRegistry] = await Promise.all([read('resource_pack/blocks.json'), read('metadata/vanilladata_modules/mojang-blocks.json'), read('resource_pack/textures/terrain_texture.json'), read('resource_pack/textures/item_texture.json'), read('metadata/vanilladata_modules/mojang-items.json')]);
  const paths = execFileSync('git', ['-C', directory, 'ls-tree', '-r', '--name-only', 'HEAD'], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).trim().split('\n');
  await writeCandidate(resolve(output), snapshot(definitions, registry, terrain, paths, commit, items, itemRegistry));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).catch(error => { console.error(error.message);process.exitCode = 1; });
