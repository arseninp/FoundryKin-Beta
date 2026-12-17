/* catalog/rules-armor.mjs — which worn-armor card an item name belongs to and which sheets that card owns. Map: docs/index.md */
/* One card per armor material, named after its sheet file: iron_armor owns textures/models/armor/iron_1 (layer 1: helmet, chestplate, boots) and iron_2 (layer 2: leggings) and stands for the four item names <material>_helmet, _chestplate, _leggings and _boots, which open it (catalog.itemAliases). Cubes, UVs and inflation of both layers: geometry.humanoid.armor1 and armor2 in Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d resource_pack/models/mobs.json, the same cubes as geometry.player.armor1 and armor2 in player_armor.json; the attachables name the sheets. Leather wears leather_N (the attachables leather_*.json name textures/models/armor/leather_1; cloth_N is not referenced); the game tints leather with the item colour, the preview shows the file as it is. The turtle helmet has one sheet (turtle_1) and keeps its own card. The elytra card owns textures/models/armor/elytra (geometry.elytra in mobs.json). A card that owns such a sheet is also listed under the models section of the Find filter, named after the folder textures/models. */
import {own} from '../shared/guards.mjs';
export const MODELS_CATEGORY = 'models';
export const ARMOR_PIECES = Object.freeze(['helmet', 'chestplate', 'leggings', 'boots']);
const SHEETS = {chainmail: 'chain', iron: 'iron', golden: 'gold', diamond: 'diamond', netherite: 'netherite', copper: 'copper', leather: 'leather'};
const DIRECTORY = 'textures/models/armor/';
export function armorSheets(sheet) {
  return {outer: DIRECTORY + sheet + '_1', inner: DIRECTORY + sheet + '_2'};
}
export function armorMember(id) {
  if (id === 'turtle_helmet') return {set: 'turtle_helmet', piece: 'helmet', sheet: 'turtle', layers: 1};
  const match = /^([a-z]+)_(helmet|chestplate|leggings|boots)$/.exec(id);
  if (!match || !own(SHEETS, match[1])) return null;
  return {set: SHEETS[match[1]] + '_armor', piece: match[2], sheet: SHEETS[match[1]], layers: 2};
}
export function elytraSheet(id) {
  return id === 'elytra' ? DIRECTORY + 'elytra' : null;
}
