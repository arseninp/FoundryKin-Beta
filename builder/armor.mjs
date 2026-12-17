/* builder/armor.mjs — the worn armor set on the player body, and the elytra. Sources: armor. Map: docs/index.md */
/* Cubes, UVs and inflation from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d resource_pack/models/mobs.json (geometry.humanoid.armor1 for layer 1, armor2 for layer 2; the same cubes are in player_armor.json). The elytra is geometry.elytra of the same file: two wings of 10x20x2 at UV 22,0 with no inflation, the right wing mirrored. The model armor draws the pieces helmet, chestplate, leggings and boots; state.<piece> false leaves a piece out, and when every piece is false the whole set is drawn. Layer outer (role outer) dresses helmet, chestplate and boots, layer inner (role inner) the leggings; without an inner sheet the leggings are left out. The sheet is 64x32 while prism divides both axes by one size, so every V is doubled, as the cube skulls do. Both sides of every face are drawn (the material is made double-sided here, for these two models only). Static pose: no animation (the wings stand unfolded and unrotated), no baby sheet, no enchant glint, no dye. */
import {composeShape, readState, requireRoles, requireShapeThree, sheetRects} from './core.mjs';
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
/* Piece to its sheet layer and the bones it keeps with their inflation in pixels. */
const PIECES = Object.freeze({
  helmet: {layer: 'outer', parts: [['head', 1], ['hat', 1.5]]},
  chestplate: {layer: 'outer', parts: [['body', 1.01], ['rightArm', 1], ['leftArm', 1]]},
  leggings: {layer: 'inner', parts: [['body', 0.5], ['rightLeg', 0.49], ['leftLeg', 0.49]]},
  boots: {layer: 'outer', parts: [['rightLeg', 1], ['leftLeg', 1]]}
});
const ORDER = Object.freeze(['helmet', 'chestplate', 'leggings', 'boots']);
const WINGS = Object.freeze([['leftWing', 0], ['rightWing', 0]]);
function sheetUv(w, h, d, u, v, mirror) {
  let rects = sheetRects(w, h, d, u, v);
  if (mirror) {
    const reflected = {...rects, east: rects.west, west: rects.east};
    rects = Object.fromEntries(Object.entries(reflected).map(([face, r]) => [face, [r[2], r[1], r[0], r[3]]]));
  }
  return Object.fromEntries(Object.entries(rects).map(([face, r]) => [face, [r[0], r[1] * 2, r[2], r[3] * 2]]));
}
function draw(p, parts, sheet) {
  for (const [name, inflate] of parts) {
    const [origin, size, uv, mirror = false] = CUBES[name], [w, h, d] = size;
    p.prism((w + 2 * inflate) / 16, (h + 2 * inflate) / 16, (d + 2 * inflate) / 16, (origin[0] + w / 2) / 16, (origin[1] + h / 2 - 16) / 16, (origin[2] + d / 2) / 16, sheet, sheetUv(w, h, d, uv[0], uv[1], mirror), 64);
  }
}
function bothSides(Three, E, paths) {
  for (const path of new Set(paths)) {E.mats[path].side = Three.DoubleSide;E.mats[path].needsUpdate = true;}
}
function createArmorModels(Three) {
  requireShapeThree(Three, 'Armor');
  return [
    {id: 'armor', scale: 1, mode: 'volume', build(E) {
      const bindings = requireRoles(E, ['outer'], 'armor'), state = readState(E, 'armor');
      const available = ORDER.filter(piece => PIECES[piece].layer === 'outer' || (typeof bindings.inner === 'string' && bindings.inner !== ''));
      const chosen = available.filter(piece => state[piece] !== false), shown = chosen.length ? chosen : available;
      composeShape(Three, E, p => {
        for (const piece of shown) draw(p, PIECES[piece].parts, bindings[PIECES[piece].layer]);
      });
      bothSides(Three, E, shown.map(piece => bindings[PIECES[piece].layer]));
    }},
    {id: 'armor_elytra', scale: 0.8, mode: 'volume', build(E) {
      const sheet = requireRoles(E, ['armor'], 'armor').armor;
      composeShape(Three, E, p => draw(p, WINGS, sheet));
      bothSides(Three, E, [sheet]);
    }}
  ];
}
export {createArmorModels};
