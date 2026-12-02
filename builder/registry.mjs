/* builder/registry.mjs — model registry and library. Sources: registry, library. Map: docs/index.md */
import {createPrimitiveModels, createPlanarModels} from './core.mjs';
import {createGelModels, createStrandModels, createAzaleaModels, createPottedAzaleaModels, createMossModels, createDripleafModels, createCaveVineModels, createAquaticModels, createLiquidModels} from './wild.mjs';
import {createLightModels, createRedstoneModels, createSpecialModels, createMechanismModels, createWireModels, createTrackModels} from './machines.mjs';
import {createFixtureModels, createFittingModels, createMetalModels, createWorkshopModels, createStructureModels} from './workshop.mjs';
import {createDoorModels, createBedModels, createSignModels, createChestModels, createShulkerBoxModels, createBannerModels, createBarrelModels} from './furniture.mjs';
import {createCopperGolemStatueModels, createSkullModels, createAmethystModels, createSculkModels, createDriedGhastModels} from './creatures.mjs';
import {createBambooModels, createPlantModels, createGrowthModels, createFlowerbedModels, createPitcherModels, createStemModels, createPropaguleModels} from './plants.mjs';
import {compileCatalog} from '../catalog/compile.mjs';
import {planModelAssignments} from '../catalog/model-policy.mjs';
import {declaredDependencies} from '../catalog/rules/dependencies.mjs';
import {materialFamilyRules} from '../catalog/rules/material-families.mjs';

/* ── registry (was models/registry.mjs) ── */
const {createModelRegistry} = (() => {
/* Explicit model registry. Invalid registrations never partially change the registry. */
const KEY = /^[a-z][a-z0-9_-]*$/;
const DEPTH_WRITING_VOLUMES = new Set(['skull','copper_golem_statue','bed','chest','shulker_box','door','sign','banner']);
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function validKey(value) {
  return typeof value === 'string' && KEY.test(value);
}
function describe(entry) {
  if (!isObject(entry) || !Object.hasOwn(entry, 'id') || !validKey(entry.id) || typeof entry.build !== 'function') throw new Error('Invalid model registration');
  const scale = entry.scale === undefined ? 1 : entry.scale;
  const mode = entry.mode === undefined ? 'volume' : entry.mode;
  if (typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0) throw new Error('Invalid model scale: ' + entry.id);
  if (mode !== 'volume' && mode !== 'sprite') throw new Error('Invalid model mode: ' + entry.id);
  const result={id:entry.id,build:entry.build,scale,mode};
  if(Object.hasOwn(entry,'depthWrite')) {
    if(typeof entry.depthWrite!=='boolean')throw new Error('Invalid model depth-write policy: '+entry.id);
    result.depthWrite=entry.depthWrite;
  }else if(mode==='volume'&&DEPTH_WRITING_VOLUMES.has(entry.id))result.depthWrite=true;
  if(Object.hasOwn(entry,'emissiveRoles')) {
    const roles=entry.emissiveRoles;
    if(!Array.isArray(roles)||!roles.length||new Set(roles).size!==roles.length||Array.from(roles).some(role=>typeof role!=='string'||!/^[a-z][a-z0-9_]*$/.test(role)))throw new Error('Invalid emissive roles: '+entry.id);
    result.emissiveRoles=Object.freeze([...roles]);
  }
  return Object.freeze(result);
}
function createModelRegistry() {
  const entries = new Map();
  let sealed = false;
  function register(batch) {
    if (sealed) throw new Error('Model registry is sealed');
    if (!Array.isArray(batch)) throw new Error('Model registrations must be an array');
    const pending = new Map();
    for (const candidate of batch) {
      const entry = describe(candidate);
      if (entries.has(entry.id) || pending.has(entry.id)) throw new Error('Duplicate model: ' + entry.id);
      pending.set(entry.id, entry);
    }
    for (const [id, entry] of pending) entries.set(id, entry);
  }
  function get(id) {
    if (!validKey(id) || !entries.has(id)) throw new Error('Unknown model key');
    return entries.get(id);
  }
  function build(id, environment) {
    const entry = get(id);
    if (!isObject(environment)) throw new Error('Missing model environment');
    return entry.build(environment);
  }
  function validate(records) {
    if (!isObject(records)) throw new Error('Invalid model assignments');
    for (const [id, record] of Object.entries(records)) {
      if (!isObject(record) || !Object.hasOwn(record, 'model') || !validKey(record.model)) throw new Error('Missing model for object: ' + id);
      get(record.model);
    }
  }
  return Object.freeze({register, get, build, validate,
    has: id => validKey(id) && entries.has(id),
    ids: () => [...entries.keys()].sort(),
    seal() { sealed = true; }
  });
}
return {createModelRegistry};
})();

/* ── library (was models/library.mjs) ── */
const {createModelLibrary, inspectModelCoverage, bindCatalogModels, compileModelCatalog} = (() => {
/* Model registration, coverage and the compiler admission boundary. */
const dictionary = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function createModelLibrary(Three) {
 const registry = createModelRegistry();
 registry.register([...createPrimitiveModels(Three), ...createGelModels(Three), ...createStrandModels(Three), ...createLightModels(Three), ...createPlanarModels(Three), ...createFixtureModels(Three), ...createDoorModels(Three), ...createBedModels(Three), ...createSignModels(Three), ...createChestModels(Three), ...createShulkerBoxModels(Three), ...createBannerModels(Three), ...createCopperGolemStatueModels(Three), ...createSkullModels(Three), ...createAmethystModels(Three), ...createAzaleaModels(Three), ...createPottedAzaleaModels(Three), ...createBambooModels(Three), ...createMossModels(Three), ...createRedstoneModels(Three), ...createFittingModels(Three), ...createPlantModels(Three), ...createSpecialModels(Three), ...createGrowthModels(Three), ...createMechanismModels(Three), ...createFlowerbedModels(Three), ...createPitcherModels(Three), ...createWireModels(Three), ...createTrackModels(Three), ...createMetalModels(Three), ...createWorkshopModels(Three), ...createDripleafModels(Three), ...createSculkModels(Three), ...createDriedGhastModels(Three), ...createBarrelModels(Three), ...createStructureModels(Three), ...createCaveVineModels(Three), ...createStemModels(Three), ...createAquaticModels(Three), ...createPropaguleModels(Three), ...createLiquidModels(Three)]);
 registry.seal();
 return registry;
}
function inspectModelCoverage(records, registry) {
 if (!dictionary(records) || !registry || typeof registry.has !== 'function') throw new Error('Invalid model coverage input');
 const assigned = new Map(), missing = new Map(), invalid = [];
 for (const id of Object.keys(records).sort()) {
  const record = records[id];
  if (!dictionary(record) || !Object.hasOwn(record, 'model') || typeof record.model !== 'string' || !/^[a-z][a-z0-9_-]*$/.test(record.model)) {invalid.push(id);continue;}
  const target = registry.has(record.model) ? assigned : missing;
  if (!target.has(record.model)) target.set(record.model, []);
  target.get(record.model).push(id);
 }
 const sorted = map => Object.fromEntries([...map].sort(([a],[b]) => a.localeCompare(b)));
 return {total: Object.keys(records).length, ready: missing.size === 0 && invalid.length === 0, assigned: sorted(assigned), missing: sorted(missing), invalid};
}
function bindCatalogModels(catalog, Three) {
 if (!catalog || catalog.schema !== 1 || !dictionary(catalog.records)) throw new Error('Invalid compiled catalog');
 const registry = createModelLibrary(Three), coverage = inspectModelCoverage(catalog.records, registry);
 if (!coverage.ready) {
  const details = Object.entries(coverage.missing).map(([model, ids]) => model + ': ' + ids.join(', '));
  if (coverage.invalid.length) details.push('invalid assignments: ' + coverage.invalid.join(', '));
  const error = new Error('Catalog model coverage incomplete; ' + details.join('; '));
  error.coverage = coverage;throw error;
 }
 registry.validate(catalog.records);
 return Object.freeze({registry, coverage});
}
function compileModelCatalog(input, Three) {
 if (!dictionary(input) || !dictionary(input.blocks)) throw new Error('Invalid catalog input');
 const registry = createModelLibrary(Three), plan = planModelAssignments(input.blocks, input.models ?? {});
 const known = inspectModelCoverage(plan.assignments, registry);
 const coverage = {...known, total: Object.keys(input.blocks).length, unresolved: plan.unresolved, ready: known.ready && plan.unresolved.length === 0};
 if (!coverage.ready) {
  const error = new Error('Model plan is incomplete: ' + plan.unresolved.length + ' unresolved objects, ' + Object.keys(known.missing).length + ' missing builders');
  error.coverage = coverage;throw error;
 }
 const unwrap = (atlas, label) => {
  if (!dictionary(atlas)) throw new Error('Invalid ' + label + ' atlas');
  if (!Object.hasOwn(atlas, 'texture_data')) return atlas;
  if (!dictionary(atlas.texture_data)) throw new Error('Invalid ' + label + ' texture_data');
  return atlas.texture_data;
 };
 const prepared = {...input, models: plan.assignments, dependencies: input.dependencies ?? declaredDependencies(plan.assignments), terrain: unwrap(input.terrain, 'terrain')};
 prepared.families = materialFamilyRules(input.blocks, {texture_data: prepared.terrain}, input.families ?? {});
 if (input.items !== undefined) prepared.items = unwrap(input.items, 'item');
 const catalog = compileCatalog(prepared);
 registry.validate(catalog.records);
 return Object.freeze({catalog, registry, coverage});
}
return {createModelLibrary, inspectModelCoverage, bindCatalogModels, compileModelCatalog};
})();

export {createModelRegistry, createModelLibrary, inspectModelCoverage, bindCatalogModels, compileModelCatalog};
