/* builder/armor.mjs — the worn armor set on the player body, and the elytra. Sources: armor. Map: docs/index.md */
/* Cubes, UVs and inflation from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d resource_pack/models/mobs.json (geometry.humanoid.armor1 for layer 1, armor2 for layer 2; the same cubes are in player_armor.json). The pieces are the game's own bone resets: helmet keeps head and hat, chestplate body and both arms, leggings (armor2) body and both legs, boots (armor1) both legs. The elytra is geometry.elytra of the same file: two wings of 10x20x2 at UV 22,0 with no inflation, the right wing mirrored. The model armor draws the pieces helmet, chestplate, leggings and boots; state.<piece> false leaves a piece out, and when every piece is false the whole set is drawn. Layer outer (role outer) dresses helmet, chestplate and boots, layer inner (role inner) the leggings; without an inner sheet the leggings are left out. The sheet is 64x32 while prism divides both axes by one size, so every V is doubled, as the cube skulls do. Both sides of every face are drawn (the material is made double-sided here, for these two models only). The model armor is a cutout (descriptor cutout): the alpha channel of a worn-armor sheet is a dye mask, not a visibility value (Microsoft Learn, converting texture packs: areas coloured by dyes are an alpha mask with grey pixels, for example leather armor; the undyed parts of leather sit in the same file at about 1 percent opacity and still show in the game), so every pixel with alpha above 0 is drawn solid and only alpha 0 is dropped; without this a leather sheet came out as a blended translucent texture with holes. A pixel with a very small alpha has a coarse colour, because the editor draws through a canvas that stores premultiplied colour. The leather dye itself is not applied: the sheet is shown untinted. The two legs are 4 px boxes at x -3.9 and -0.1, inflated by 1 px (boots) or 0.49 px (leggings), so they overlap by 2.2 px (boots) and their front, back and bottom faces would coincide there; the game draws the bones in file order and the left leg wins, without flicker. Here the left leg is inflated a hair more than the right one (boots 1.01 against 1, leggings 0.49 against 0.48; the file has 1 and 1 and 0.49 and 0.49), so no face of one leg lies in the plane of a face of the other and the left leg wins everywhere. Coplanar faces of different meshes flickered in the preview even with a fixed renderOrder, because their depths differ in the last bits. Every mesh also gets a renderOrder in draw order. The models face -Z, so editor/view.js turns their first view by 180 degrees (FRONT_VIEW_MODELS). state.pose is standing or running. Running turns the bones about their pivots (rightArm -5,22,0; leftArm 5,22,0; rightLeg -1.9,12,0; leftLeg 1.9,12,0) with the ratio of animation.humanoid.move.v1.0 in resource_pack/animations/skeleton.animations.v1.0.json: arms plus or minus t, legs minus or plus 1.4 t (a positive turn puts the foot forward, toward -Z). The file does not give t (it comes from variable.tcos0); 40 degrees is an estimate of a stride. No animation, no baby sheet, no enchant glint, no dye. TEMPORARY: showSheetReport prints the alpha counts of the drawn sheets over the page (0.9.200); remove it once the leather holes are explained. */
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
/* TEMPORARY diagnostic (0.9.200): counts of alpha 0 / partial / 255 in the texture the model holds, for the whole sheet and for every face of the five boxes. Reads only; does nothing outside a browser. */
const REPORT_BOXES = Object.freeze([['head', 0, 0, 8, 8, 8], ['hat', 32, 0, 8, 8, 8], ['body', 16, 16, 8, 12, 4], ['arm', 40, 16, 4, 12, 4], ['leg', 0, 16, 4, 12, 4]]);
function sheetReport(path, map) {
  const image = map && map.image, data = image && image.data;
  if (!data || !image.width || !image.height || data.length !== image.width * image.height * 4) return path + ': no pixel data';
  const w = image.width, h = image.height, kx = w / 64, ky = h / 32, partial = new Map();
  const count = (x0, y0, x1, y1) => {
    let zero = 0, part = 0, solid = 0;
    for (let y = Math.round(y0 * ky); y < Math.round(y1 * ky); y++) for (let x = Math.round(x0 * kx); x < Math.round(x1 * kx); x++) {
      const a = data[((h - 1 - y) * w + x) * 4 + 3];
      if (a === 0) zero++; else if (a === 255) solid++; else {part++;partial.set(a, (partial.get(a) || 0) + 1);}
    }
    return zero + '/' + part + '/' + solid;
  };
  const lines = [path.replace('textures/models/armor/', '') + ' ' + w + 'x' + h + ' all ' + count(0, 0, 64, 32)];
  for (const [name, u, v, bw, bh, d] of REPORT_BOXES) {
    lines.push(name + ' top ' + count(u + d, v, u + d + bw, v + d) + ' bottom ' + count(u + d + bw, v, u + d + 2 * bw, v + d) + ' front ' + count(u + d, v + d, u + d + bw, v + d + bh) + ' back ' + count(u + 2 * d + bw, v + d, u + 2 * d + 2 * bw, v + d + bh) + ' side ' + count(u, v + d, u + d, v + d + bh) + ' ' + count(u + d + bw, v + d, u + 2 * d + bw, v + d + bh));
  }
  const common = [...partial].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a, n]) => a + 'x' + n).join(' ');
  lines.push('partial alpha: ' + (common || 'none'));
  return lines.join('\n');
}
function showSheetReport(E, paths) {
  try {
    if (typeof document === 'undefined' || !document.body) return;
    const text = 'FK ' + (typeof window !== 'undefined' && window.FK_V) + ' alpha as zero/partial/solid\n' + [...new Set(paths)].map(path => sheetReport(path, E.mats[path] && E.mats[path].map)).join('\n');
    let node = document.getElementById('fkAlphaReport');
    if (!node) {
      node = document.createElement('pre');node.id = 'fkAlphaReport';
      node.style.cssText = 'position:fixed;left:0;right:0;top:0;margin:0;padding:6px;background:rgba(0,0,0,.88);color:#fff;font:10px/1.25 monospace;white-space:pre-wrap;z-index:99999';
      node.addEventListener('click', () => node.remove());
      document.body.appendChild(node);
    }
    node.textContent = text;
    clearTimeout(node.fkTimer);node.fkTimer = setTimeout(() => node.remove(), 120000);
  } catch (error) {
    /* a diagnostic never breaks the model */
  }
}
function createArmorModels(Three) {
  requireShapeThree(Three, 'Armor');
  return [
    {id: 'armor', scale: 1, mode: 'volume', cutout: true, build(E) {
      const bindings = requireRoles(E, ['outer'], 'armor'), state = readState(E, 'armor');
      const pose = state.pose === undefined ? 'standing' : state.pose;
      if (typeof pose !== 'string' || !Object.hasOwn(POSES, pose)) throw new Error('Invalid armor pose');
      const available = ORDER.filter(piece => PIECES[piece].layer === 'outer' || (typeof bindings.inner === 'string' && bindings.inner !== ''));
      const chosen = available.filter(piece => state[piece] !== false), shown = chosen.length ? chosen : available;
      composeShape(Three, E, p => {
        for (const piece of shown) draw(p, PIECES[piece].parts, bindings[PIECES[piece].layer], POSES[pose]);
      });
      bothSides(Three, E, shown.map(piece => bindings[PIECES[piece].layer]));
      inDrawOrder(E.group, {count: 0});
      showSheetReport(E, shown.map(piece => bindings[PIECES[piece].layer]));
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
