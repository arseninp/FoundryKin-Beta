/* catalog/rules-inventory.mjs — which item atlas files become Find cards. Map: docs/index.md */
/* Input: the item registry, the block registry and the item atlas of one pinned Mojang commit, plus the files that block cards already show as icons. Output: one entry per inventory item (id to file), card aliases, and a reason for every file left out. An entry whose file a block card shows as its icon stays in the table; compilation routes it to that block card instead of making a second card. Every atlas file is either used, shown by a block, or ignored with a stated reason; anything else is an error. */
import {own, dictionary} from '../shared/guards.mjs';
const COLORS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];
/* Registry id to file name, where the inventory name and the file name differ. */
const RENAMES = {
  golden_apple: 'apple_golden', enchanted_golden_apple: 'apple_golden', golden_carrot: 'carrot_golden', baked_potato: 'potato_baked', poisonous_potato: 'potato_poisonous',
  beetroot_seeds: 'seeds_beetroot', melon_seeds: 'seeds_melon', pumpkin_seeds: 'seeds_pumpkin', wheat_seeds: 'seeds_wheat', melon_slice: 'melon', glistering_melon_slice: 'melon_speckled',
  fermented_spider_eye: 'spider_eye_fermented', slime_ball: 'slimeball', popped_chorus_fruit: 'chorus_fruit_popped', nautilus_shell: 'nautilus', heart_of_the_sea: 'heartofthesea_closed',
  totem_of_undying: 'totem', turtle_scute: 'turtle_shell_piece', redstone: 'redstone_dust', sugar_cane: 'reeds', compass: 'compass_item', clock: 'clock_item', lodestone_compass: 'lodestonecompass_item',
  recovery_compass: 'recovery_compass_item', enchanted_book: 'book_enchanted', book: 'book_normal', writable_book: 'book_writable', empty_map: 'map_empty', filled_map: 'map_filled', fire_charge: 'fireball',
  firework_rocket: 'fireworks', firework_star: 'fireworks_charge', fishing_rod: 'fishing_rod_uncast', glass_bottle: 'potion_bottle_empty', potion: 'potion_bottle_drinkable', splash_potion: 'potion_bottle_splash',
  lingering_potion: 'potion_bottle_lingering', dragon_breath: 'dragons_breath', bow: 'bow_standby', crossbow: 'crossbow_standby', frame: 'item_frame', glow_frame: 'glow_item_frame',
  beef: 'beef_raw', porkchop: 'porkchop_raw', chicken: 'chicken_raw', mutton: 'mutton_raw', rabbit: 'rabbit_raw', cod: 'fish_raw', salmon: 'fish_salmon_raw', tropical_fish: 'fish_clownfish_raw', pufferfish: 'fish_pufferfish_raw',
  cooked_beef: 'beef_cooked', cooked_porkchop: 'porkchop_cooked', cooked_chicken: 'chicken_cooked', cooked_mutton: 'mutton_cooked', cooked_rabbit: 'rabbit_cooked', cooked_cod: 'fish_cooked', cooked_salmon: 'fish_salmon_cooked',
  bucket: 'bucket_empty', axolotl_bucket: 'bucket_axolotl', cod_bucket: 'bucket_cod', lava_bucket: 'bucket_lava', milk_bucket: 'bucket_milk', powder_snow_bucket: 'bucket_powder_snow', pufferfish_bucket: 'bucket_pufferfish',
  salmon_bucket: 'bucket_salmon', sulfur_cube_bucket: 'bucket_sulfur_cube', tadpole_bucket: 'bucket_tadpole', tropical_fish_bucket: 'bucket_tropical', water_bucket: 'bucket_water',
  chest_minecart: 'minecart_chest', command_block_minecart: 'minecart_command_block', hopper_minecart: 'minecart_hopper', tnt_minecart: 'minecart_tnt', minecart: 'minecart_normal',
  lapis_lazuli: 'dye_powder_blue', ink_sac: 'dye_powder_black', bone_meal: 'dye_powder_white', glow_ink_sac: 'dye_powder_glow', cocoa_beans: 'dye_powder_brown', light_gray_dye: 'dye_powder_silver',
  iron_door: 'door_iron', wooden_door: 'door_wood', dark_oak_door: 'door_dark_oak', oak_boat: 'boat_oak', dark_oak_boat: 'boat_darkoak', oak_sign: 'sign', dark_oak_sign: 'sign_darkoak',
  crimson_sign: 'sign_crimson', warped_sign: 'sign_warped'
};
for (const wood of ['spruce', 'birch', 'jungle', 'acacia']) Object.assign(RENAMES, {[wood + '_door']: 'door_' + wood, [wood + '_boat']: 'boat_' + wood, [wood + '_sign']: 'sign_' + wood});
for (const color of COLORS) {
  RENAMES[color + '_bundle'] = 'bundle_' + color;RENAMES[color + '_harness'] = 'harness_' + color;
  if (color !== 'light_gray') RENAMES[color + '_dye'] = 'dye_powder_' + color + (['black', 'brown', 'blue', 'white'].includes(color) ? '_new' : '');
}
/* An item that shares its id with a block and is not shown by that block gets another card id. */
const COLLISIONS = {wheat: 'wheat_item', beetroot: 'beetroot_item', straw_bed: 'straw_bed_item'};
/* Registry entries without an item texture of their own. */
const NO_ICON = {
  banner: 'The banner item has no item texture; its image comes from the banner block source.',
  shield: 'The shield image is an entity texture (waits for entities).'
};
/* Two registry ids with one file are one card. */
export const ITEM_ALIASES = {enchanted_golden_apple: 'golden_apple'};
/* Variants of one registry entry that the inventory lists separately get a card named after the file, in snake_case (damageBoost becomes damage_boost). */
const VARIANT_FILES = /^textures\/items\/(?:potion_bottle_|tipped_arrow_)[A-Za-z_]+$/;
/* Files that are not inventory entries, with the reason. Spawn eggs wait for the entity step. */
const IGNORED = [
  [/\/(?:egg_[a-z_]+|spawn_eggs\/spawn_egg_[a-z_]+)$/, 'entity: spawn egg (waits for entities)'],
  [/^textures\/entity\//, 'entity texture (waits for entities)'],
  [/\/bundle_(?:[a-z_]+_)?open_(?:front|back)$/, 'state of a bundle, not an inventory entry'],
  [/\/(?:bow|crossbow)_pulling_\d$/, 'state of a bow, not an inventory entry'],
  [/\/(?:crossbow_arrow|crossbow_firework|fishing_rod_cast|potion_overlay|wolf_armor_dyed|broken_elytra)$/, 'state or overlay, not an inventory entry'],
  [/\/empty_armor_slot_[a-z]+$/, 'interface slot image, not an item'],
  [/\/map_(?!empty$|filled$)[a-z_]+$/, 'map variant that is not in the inventory'],
  [/\/(?:camera|chalkboard_large|chalkboard_medium|chalkboard_small|book_portfolio|quiver|minecart_furnace|banner_pattern|book_written|tipped_arrow)$/, 'education, unused or not an inventory entry'],
  [/^textures\/blocks\//, 'block texture']
];
function files(atlas) {
  const result = new Set();
  (function walk(value) {
    if (typeof value === 'string') result.add(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (dictionary(value)) walk(value.textures ?? value.path);
  })(Object.values(atlas));
  return result;
}
export function inventoryCards({items, blocks, atlas, iconFiles}) {
  const names = registry => new Set(registry.data_items.map(entry => entry.name.replace(/^minecraft:/, '')));
  const itemIds = names(items), blockIds = names(blocks), all = files(atlas), byStem = new Map();
  for (const path of all) {
    const stem = path.split('/').pop();
    byStem.set(stem, [...(byStem.get(stem) ?? []), path]);
  }
  const claimed = new Set(), inventory = {}, aliases = {}, shown = [], excluded = [], missing = [], unclassified = [];
  function file(id) {
    const base = own(RENAMES, id) ? RENAMES[id] : id.startsWith('music_disc_') ? null : id.replace(/^golden_/, 'gold_').replace(/^wooden_/, 'wood_');
    const stems = base ? [base] : ['record_' + id.slice(11), id];
    for (const stem of stems) {
      const found = (byStem.get(stem) ?? []).filter(path => path.startsWith('textures/items/'));
      const exact = found.filter(path => path === 'textures/items/' + stem);
      if (exact.length === 1) return exact[0];
      if (found.length === 1) return found[0];
      if (found.length > 1) throw new Error('Ambiguous item file: ' + id);
    }
    return null;
  }
  for (const id of [...itemIds].sort()) {
    const collides = blockIds.has(id);
    if (collides && !own(COLLISIONS, id) && !own(RENAMES, id) && file(id) === null) continue;
    if (id.endsWith('_spawn_egg')) {excluded.push({id, reason: 'entity: spawn egg (waits for entities)'});continue;}
    if (own(NO_ICON, id)) {excluded.push({id, reason: NO_ICON[id]});continue;}
    const path = file(id);
    if (!path) {
      if (collides) continue;
      missing.push(id);continue;
    }
    if (collides && !own(COLLISIONS, id)) {claimed.add(path);continue;}
    claimed.add(path);
    if (iconFiles.has(path)) shown.push({id, path});
    if (own(ITEM_ALIASES, id)) {aliases[id] = ITEM_ALIASES[id];continue;}
    inventory[own(COLLISIONS, id) ? COLLISIONS[id] : id] = path;
  }
  for (const id of Object.keys(aliases)) if (!own(inventory, aliases[id])) throw new Error('Alias target is not a card: ' + id);
  for (const path of [...all].sort()) {
    if (claimed.has(path) || iconFiles.has(path)) continue;
    const stem = path.split('/').pop();
    const ignored = IGNORED.find(([pattern]) => pattern.test(path));
    if (ignored) {excluded.push({id: stem, reason: ignored[1]});continue;}
    if (VARIANT_FILES.test(path)) {
      const card = stem.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
      if (own(inventory, card)) throw new Error('Variant card id is taken: ' + card);
      inventory[card] = path;claimed.add(path);continue;
    }
    unclassified.push(path);
  }
  if (missing.length) throw new Error('No item file for: ' + missing.join(', '));
  if (unclassified.length) throw new Error('Unclassified item file: ' + unclassified.join(', '));
  const owners = new Map();
  for (const [id, path] of Object.entries(inventory)) owners.set(path, [...(owners.get(path) ?? []), id]);
  for (const [path, ids] of owners) if (ids.length > 1) throw new Error('One file for two cards: ' + path + ' ' + ids.join(','));
  for (const id of Object.keys(inventory)) if (blockIds.has(id)) throw new Error('Card id is a block id: ' + id);
  return {inventory: Object.fromEntries(Object.entries(inventory).sort(([a], [b]) => a.localeCompare(b))), aliases, shown, excluded};
}
