/* builder/armor.mjs — worn armor on the player body, and the elytra. Sources: armor. Map: docs/index.md */
/* Cubes, UVs and inflation from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d resource_pack/models/entity/player_armor.json (geometry.player.armor1 for layer 1, armor2 for layer 2). The elytra is geometry.elytra in resource_pack/models/mobs.json of the same commit: two wings of 10x20x2 at UV 22,0 with no inflation, the right wing mirrored. Each piece builds only the bones its geometry keeps. The sheet is 64x32 while prism divides both axes by one size, so every V is doubled, as the cube skulls do. Static pose: no animation (the wings stand unfolded and unrotated), no baby sheet, no enchant glint, no dye. */
import {composeShape, requireRoles, requireShapeThree, sheetRects} from './core.mjs';
/* Bone to [origin, size, uv, mirror]; Y is up, the front is -Z. */
const CUBES = Object.freeze({
  head: [[-4, 24, -4], [8, 8, 8], [0, 0]],
  hat: [[-4, 24, -4], [8, 8, 8], [32, 0]],
  body: [[-4, 12, -2], [8, 12, 4], [16, 16]],
  rightArm: [[-8, 12, -2], [4, 12, 4], [40, 16]],
  leftArm: [[4, 12, -2], [4, 12, 4], [40, 16], true],
  rightLeg: [[-3.9, 0, -2], [4, 12, 4], [0, 16]],
  leftLeg: [[-0.1, 0, -2], [4, 12, 4], [0, 16], true],
  leftWing: [[-10, 0, 0], [10, 20, 2], [22, 0]],
  rightWing: [[0, 0, 0], [10, 20, 2], [22, 0], true]
});
/* Piece to the bones it keeps with their inflation in pixels. */
const PIECES = Object.freeze({
  armor_helmet: {scale: 1.4, parts: [['head', 1], ['hat', 1.5]]},
  armor_chestplate: {scale: 1, parts: [['body', 1.01], ['rightArm', 1], ['leftArm', 1]]},
  armor_leggings: {scale: 1, parts: [['body', 0.5], ['rightLeg', 0.49], ['leftLeg', 0.49]]},
  armor_boots: {scale: 1.2, parts: [['rightLeg', 1], ['leftLeg', 1]]},
  armor_elytra: {scale: 0.8, parts: [['leftWing', 0], ['rightWing', 0]]}
});
function sheetUv(w, h, d, u, v, mirror) {
  let rects = sheetRects(w, h, d, u, v);
  if (mirror) {
    const reflected = {...rects, east: rects.west, west: rects.east};
    rects = Object.fromEntries(Object.entries(reflected).map(([face, r]) => [face, [r[2], r[1], r[0], r[3]]]));
  }
  return Object.fromEntries(Object.entries(rects).map(([face, r]) => [face, [r[0], r[1] * 2, r[2], r[3] * 2]]));
}
function createArmorModels(Three) {
  requireShapeThree(Three, 'Armor');
  return Object.entries(PIECES).map(([id, piece]) => ({id, scale: piece.scale, mode: 'volume', build(E) {
    const sheet = requireRoles(E, ['armor'], 'armor').armor;
    composeShape(Three, E, p => {
      for (const [name, inflate] of piece.parts) {
        const [origin, size, uv, mirror = false] = CUBES[name], [w, h, d] = size;
        p.prism((w + 2 * inflate) / 16, (h + 2 * inflate) / 16, (d + 2 * inflate) / 16, (origin[0] + w / 2) / 16, (origin[1] + h / 2 - 16) / 16, (origin[2] + d / 2) / 16, sheet, sheetUv(w, h, d, uv[0], uv[1], mirror), 64);
      }
    });
  }}));
}
export {createArmorModels};
