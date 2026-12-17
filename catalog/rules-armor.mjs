/* catalog/rules-armor.mjs — which model sheet a worn-armor item card owns. Map: docs/index.md */
/* A card named <material>_<piece> also owns the sheet textures/models/armor/<sheet>_<layer>. Layer 1 dresses the helmet, chestplate and boots, layer 2 the leggings (geometry.player.armor1 and armor2 in Mojang resource_pack/models/entity/player_armor.json). The elytra card owns textures/models/armor/elytra (geometry.elytra in resource_pack/models/mobs.json). Leather wears leather_N: the pinned attachables leather_*.json name textures/models/armor/leather_1 as the worn texture (a TGA in the source pack); cloth_N is not referenced by them. The game tints leather with the item colour; the preview shows the file as it is. A card that owns such a sheet is also listed under the models section of the Find filter, named after the folder textures/models. */
import {own} from '../shared/guards.mjs';
export const MODELS_CATEGORY = 'models';
const SHEETS = {chainmail: 'chain', iron: 'iron', golden: 'gold', diamond: 'diamond', netherite: 'netherite', copper: 'copper', leather: 'leather'};
const PIECES = {helmet: ['armor_helmet', 1], chestplate: ['armor_chestplate', 1], boots: ['armor_boots', 1], leggings: ['armor_leggings', 2]};
const DIRECTORY = 'textures/models/armor/';
export function armorModel(id) {
  if (id === 'turtle_helmet') return {model: 'armor_helmet', path: DIRECTORY + 'turtle_1'};
  if (id === 'elytra') return {model: 'armor_elytra', path: DIRECTORY + 'elytra'};
  const match = /^([a-z]+)_(helmet|chestplate|leggings|boots)$/.exec(id);
  if (!match || !own(SHEETS, match[1])) return null;
  const [model, layer] = PIECES[match[2]];
  return {model, path: DIRECTORY + SHEETS[match[1]] + '_' + layer};
}
