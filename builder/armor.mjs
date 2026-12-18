/* builder/armor.mjs — the worn armor set on the player body, and the elytra. Sources: armor. Map: docs/index.md */
/* Cubes, UVs and inflation from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d resource_pack/models/mobs.json (geometry.humanoid.armor1 for layer 1, armor2 for layer 2; the same cubes are in player_armor.json). The pieces are the game's own bone resets: helmet keeps head and hat, chestplate body and both arms, leggings (armor2) body and both legs, boots (armor1) both legs. The elytra is geometry.elytra of the same file: two wings of 10x20x2 at UV 22,0 with no inflation, the right wing mirrored. The model armor draws the pieces helmet, chestplate, leggings and boots; state.<piece> false leaves a piece out, and when every piece is false the whole set is drawn. Layer outer (role outer) dresses helmet, chestplate and boots, layer inner (role inner) the leggings; without an inner sheet the leggings are left out. The sheet is 64x32 while prism divides both axes by one size, so every V is doubled, as the cube skulls do. The worn armor is one-sided in the game, so by default only the front side of a face is drawn and a gap of the sheet (alpha 0) shows nothing of the far side; state.backfaces true draws both sides (the material is made double-sided), for a look from inside. The elytra is always two-sided. The model armor is a cutout (descriptor cutout): the alpha channel of a worn-armor sheet is a dye mask, not a visibility value (Microsoft Learn, converting texture packs: areas coloured by dyes are an alpha mask with grey pixels, for example leather armor), so every pixel with alpha above 0 is drawn solid and only alpha 0 is dropped. Measured on the pinned leather_1 and leather_2 (alpha report of 0.9.200): they hold only the alpha values 0, 1 and 255; the pixels with alpha 1 are the undyed parts of the leather and show in the game, and their colour is restored from the decoded TGA (rememberRawColors in builder/core.mjs), because a canvas keeps only 0 or 255 per channel under alpha 1. The face opening of a helmet is alpha 0 and stays open. The leather dye itself is not applied: the sheet is shown untinted. The two legs are 4 px boxes at x -3.9 and -0.1, inflated by 1 px (boots) or 0.49 px (leggings), so they overlap by 2.2 px (boots) and their front, back and bottom faces would coincide there; the game draws the bones in file order and the left leg wins, without flicker. Here the left leg is inflated a hair more than the right one (boots 1.01 against 1, leggings 0.49 against 0.48; the file has 1 and 1 and 0.49 and 0.49), so no face of one leg lies in the plane of a face of the other and the left leg wins everywhere. Coplanar faces of different meshes flickered in the preview even with a fixed renderOrder, because their depths differ in the last bits. Every mesh also gets a renderOrder in draw order. The models face -Z, so editor/view.js turns their first view by 180 degrees (FRONT_VIEW_MODELS). state.pose is standing or running. Running turns the bones about their pivots (rightArm -5,22,0; leftArm 5,22,0; rightLeg -1.9,12,0; leftLeg 1.9,12,0) with the ratio of animation.humanoid.move.v1.0 in resource_pack/animations/skeleton.animations.v1.0.json: arms plus or minus t, legs minus or plus 1.4 t (a positive turn puts the foot forward, toward -Z). The file does not give t (it comes from variable.tcos0); 40 degrees is an estimate of a stride. No animation, no baby sheet, no enchant glint, no dye. */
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
/* Piece to its sheet layer and the bones it keeps with their inflation in pixels, in the order they are drawn. */
const PIECES = Object.freeze({
  helmet: {layer: 'outer', parts: [['head', 1], ['hat', 1.5]]},
  chestplate: {layer: 'outer', parts: [['body', 1.01], ['rightArm', 1], ['leftArm', 1]]},
  leggings: {layer: 'inner', parts: [['body', 0.5], ['rightLeg', 0.48], ['leftLeg', 0.49]]},
  boots: {layer: 'outer', parts: [['rightLeg', 1], ['leftLeg', 1.01]]}
});
const ORDER = Object.freeze(['helmet', 'chestplate', 'leggings', 'boots']);
const WINGS = Object.freeze([['leftWing', 0], ['rightWing', 0]]);
const STRIDE = 40 * Math.PI / 180;
const POSES = Object.freeze({
  standing: Object.freeze({}),
  running: Object.freeze({rightArm: -STRIDE, leftArm: STRIDE, rightLeg: 1.4 * STRIDE, leftLeg: -1.4 * STRIDE})
});
/* Pivots of the turned bones in the block coordinates the shape painter uses: pixel x + 8, pixel height - 8, pixel z + 8. */
const PIVOTS = Object.freeze({rightArm: [3, 14, 8], leftArm: [13, 14, 8], rightLeg: [6.1, 4, 8], leftLeg: [9.9, 4, 8]});
function sheetUv(w, h, d, u, v, mirror) {
  let rects = sheetRects(w, h, d, u, v);
  if (mirror) {
    const reflected = {...rects, east: rects.west, west: rects.east};
    rects = Object.fromEntries(Object.entries(reflected).map(([face, r]) => [face, [r[2], r[1], r[0], r[3]]]));
  }
  return Object.fromEntries(Object.entries(rects).map(([face, r]) => [face, [r[0], r[1] * 2, r[2], r[3] * 2]]));
}
function cube(p, name, inflate, sheet) {
  const [origin, size, uv, mirror = false] = CUBES[name], [w, h, d] = size;
  p.prism((w + 2 * inflate) / 16, (h + 2 * inflate) / 16, (d + 2 * inflate) / 16, (origin[0] + w / 2) / 16, (origin[1] + h / 2 - 16) / 16, (origin[2] + d / 2) / 16, sheet, sheetUv(w, h, d, uv[0], uv[1], mirror), 64);
}
function draw(p, parts, sheet, angles = {}) {
  for (const [name, inflate] of parts) {
    if (angles[name]) p.tilted(PIVOTS[name], angles[name], inner => cube(inner, name, inflate, sheet));
    else cube(p, name, inflate, sheet);
  }
}
function bothSides(Three, E, paths) {
  for (const path of new Set(paths)) {E.mats[path].side = Three.DoubleSide;E.mats[path].needsUpdate = true;}
}
function inDrawOrder(node, next) {
  for (const child of node.children ?? []) {
    if (child.geometry) child.renderOrder = next.count++;
    inDrawOrder(child, next);
  }
}
function createArmorModels(Three) {
  requireShapeThree(Three, 'Armor');
  return [
    {id: 'armor', scale: 1, mode: 'volume', cutout: true, build(E) {
      const bindings = requireRoles(E, ['outer'], 'armor'), state = readState(E, 'armor');
      const pose = state.pose === undefined ? 'standing' : state.pose;
      if (typeof pose !== 'string' || !Object.hasOwn(POSES, pose)) throw new Error('Invalid armor pose');
      const backfaces = state.backfaces === undefined ? false : state.backfaces;
      if (typeof backfaces !== 'boolean') throw new Error('Invalid armor back faces');
      const available = ORDER.filter(piece => PIECES[piece].layer === 'outer' || (typeof bindings.inner === 'string' && bindings.inner !== ''));
      const chosen = available.filter(piece => state[piece] !== false), shown = chosen.length ? chosen : available;
      composeShape(Three, E, p => {
        for (const piece of shown) draw(p, PIECES[piece].parts, bindings[PIECES[piece].layer], POSES[pose]);
      });
      if (backfaces) bothSides(Three, E, shown.map(piece => bindings[PIECES[piece].layer]));
      inDrawOrder(E.group, {count: 0});
    }},
    {id: 'armor_elytra', scale: 0.8, mode: 'volume', build(E) {
      const sheet = requireRoles(E, ['armor'], 'armor').armor;
      composeShape(Three, E, p => draw(p, WINGS, sheet));
      bothSides(Three, E, [sheet]);
      inDrawOrder(E.group, {count: 0});
    }}
  ];
}
export {createArmorModels};
