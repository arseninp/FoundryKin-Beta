/* builder/machines.mjs — redstone, mechanisms, rails, lights, specials. Sources: redstone, mechanisms, tracks, wires, lights, specials. Map: docs/index.md */
import {composeShape, requireRoles} from './core.mjs';
import {createFireModels} from './wild.mjs';

/* ── redstone (was models/redstone.mjs) ── */
const {createRedstoneModels} = (() => {
/* Piston, redstone torch, repeater and comparator. Geometry is migrated from FKBlocksB and FKCuration (Java models as reference). */
const FULL = [0, 0, 16, 16];
/* Lit torch sprites keep the pixels that extend beyond the 2 px shaft, so a lit torch adds two crossing full-height planes. */
function torchPost(p, id, lit, x, z, height, base, bottom) {
 const cap = {up: [7, 6, 9, 8], down: [7, 13, 9, 15]}, F = {up: id};
 if (bottom) F.down = id;
 if (!lit) {
  const s = [7, 6, 9, 6 + height];
  Object.assign(F, {north: id, south: id, east: id, west: id});Object.assign(cap, {north: s, south: s, east: s, west: s});
  p.box([x - 1, base, z - 1], [x + 1, base + height, z + 1], F, cap);
  return;
 }
 p.box([x - 1, base, z - 1], [x + 1, base + height, z + 1], F, cap);
 const full = [0, 0, 16, 6 + height];
 p.box([x - 1, base, z - 8], [x + 1, base + height + 6, z + 8], {east: id, west: id}, {east: full, west: full});
 p.box([x - 8, base, z - 1], [x + 8, base + height + 6, z + 1], {north: id, south: id}, {north: full, south: full});
}
function createRedstoneModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Redstone models require Three');
 function piston(E) {
  const extended = E && E.state && E.state.extended !== undefined ? E.state.extended : false;
  if (typeof extended !== 'boolean') throw new Error('Invalid piston state');
  const f = requireRoles(E, extended ? ['head', 'inner', 'bottom', 'side', 'head_back'] : ['head', 'bottom', 'side'], 'piston'), s = f.side;
  composeShape(Three, E, p => {
   if (!extended) {
    p.box([0, 0, 0], [16, 16, 16], {up: f.head, down: f.bottom, north: s, south: s, east: s, west: s}, {up: FULL, down: FULL, north: FULL, south: FULL, east: FULL, west: FULL});
    return;
   }
   const body = [0, 4, 16, 16], plate = [0, 0, 16, 4], arm = [6, 0, 10, 4];
   p.box([0, 0, 0], [16, 12, 16], {up: f.inner, down: f.bottom, north: s, south: s, east: s, west: s}, {up: FULL, down: FULL, north: body, south: body, east: body, west: body});
   p.box([6, 12, 6], [10, 16, 10], {north: s, south: s, east: s, west: s}, {north: arm, south: arm, east: arm, west: arm});
   p.box([0, 16, 0], [16, 20, 16], {up: f.head, down: f.head_back, north: s, south: s, east: s, west: s}, {up: FULL, down: FULL, north: plate, south: plate, east: plate, west: plate});
  });
 }
 function torch(E) {
  const id = requireRoles(E, ['up'], 'redstone torch').up, lit = !(E && E.cur === 'unlit_redstone_torch');
  composeShape(Three, E, p => torchPost(p, id, lit, 8, 8, 10, 0, true));
 }
 function device(compare) {
  const label = compare ? 'comparator' : 'repeater';
  return function build(E) {
   const f = requireRoles(E, ['floor', 'top_off', 'top_on', 'torch_on', 'torch_off'], label), state = E.state || {};
   if (state.powered !== undefined && state.powered !== 'on' && state.powered !== 'off') throw new Error('Invalid power state');
   const powered = state.powered !== undefined ? state.powered === 'on' : /^powered_/.test(E.cur || '');
   const subtract = compare && state.subtract !== undefined ? state.subtract : false, delay = state.delay === undefined ? 1 : state.delay;
   if (typeof subtract !== 'boolean') throw new Error('Invalid comparator state');
   if (!compare && (!Number.isInteger(delay) || delay < 1 || delay > 4)) throw new Error('Invalid repeater delay');
   const top = compare && subtract && f.top_subtract ? f.top_subtract : powered ? f.top_on : f.top_off, edge = [0, 14, 16, 16], torchId = powered ? f.torch_on : f.torch_off;
   composeShape(Three, E, p => {
    p.box([0, 0, 0], [16, 2, 16], {up: top, down: f.floor, north: f.floor, south: f.floor, east: f.floor, west: f.floor}, {up: FULL, down: FULL, north: edge, south: edge, east: edge,west: edge});
    if (compare) {
     torchPost(p, torchId, powered, 5, 12, 5, 2, false);torchPost(p, torchId, powered, 11, 12, 5, 2, false);
     torchPost(p, subtract ? f.torch_on : f.torch_off, subtract, 8, 3, 3, 2, false);
    } else {
     torchPost(p, torchId, powered, 8, 5 + delay * 2, 5, 2, false);torchPost(p, torchId, powered, 8, 3, 5, 2, false);
    }
   });
  };
 }
 return [{id: 'piston', scale: 1.4, mode: 'volume', build: piston}, {id: 'redstone_torch', scale: 1, mode: 'volume', build: torch}, {id: 'repeater', scale: 1, mode: 'volume', build: device(false)}, {id: 'comparator', scale: 1, mode: 'volume', build: device(true)}];
}
return {createRedstoneModels};
})();

/* ── mechanisms (was models/mechanisms.mjs) ── */
const {createMechanismModels} = (() => {
/* Nether portal, end portal frame, tripwire and tripwire hook migrated from FKBlocksB (Java models as geometry reference). */
const Q = Math.PI / 2, FULL = [0, 0, 16, 16];
function createMechanismModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Mechanism models require Three');
 const flag = (E, key, label) => {
  const value = E && E.state && E.state[key] !== undefined ? E.state[key] : false;
  if (typeof value !== 'boolean') throw new Error('Invalid ' + label + ' state');
  return value;
 };
 const six = id => ({up: id, down: id, north: id, south: id, east: id, west: id});
 function portal(E) {
  const id = requireRoles(E, ['up'], 'portal').up;
  composeShape(Three, E, p => p.face(id, 1, 1, 0, 0, 0, 0, 0, null, true));
 }
 /* A 13 px body; the state With eye adds the eye on top. */
 function frame(E) {
  const eye = flag(E, 'eye', 'end portal frame'), f = requireRoles(E, eye ? ['up', 'down', 'north', 'south', 'east', 'west', 'eye'] : ['up', 'down', 'north', 'south', 'east', 'west'], 'end portal frame'), side = [0, 3, 16, 16];
  composeShape(Three, E, p => {
   p.box([0, 0, 0], [16, 13, 16], {up: f.up, down: f.down, north: f.north, south: f.south, east: f.east, west: f.west}, {up: FULL, down: FULL, north: side, south: side, east: side, west: side});
   if (eye) {const e = [4, 0, 12, 3];p.box([4, 13, 4], [12, 16, 12], {up: f.eye, north: f.eye, south: f.eye, east: f.eye, west: f.eye}, {up: [4, 4, 12, 12], north: e, south: e, east: e, west: e});}
  });
 }
 /* The string alone, a thin strip 1.5 px above the floor. */
 function wire(E) {
  const id = requireRoles(E, ['up'], 'tripwire').up;
  composeShape(Three, E, p => p.face(id, .5 / 16, 1, 0, (1.5 - 8) / 16, 0, -Q, 0, [0, 0, 16, 2, 90], true));
 }
 /* Hook (Java tripwire_hook models): bare hook, or with the string strip and the hook piece lying at 22.5 degrees. */
 function hook(E) {
  const attached = flag(E, 'attached', 'tripwire hook'), f = requireRoles(E, attached ? ['wood', 'hook', 'string'] : ['wood', 'hook'], 'tripwire hook'), W = f.wood, K = f.hook, S = f.string;
  composeShape(Three, E, p => {
   p.box([6, 1, 14], [10, 9, 16], six(W), {down: [6, 14, 10, 16], up: [6, 0, 10, 2], north: [6, 7, 10, 15], south: [6, 7, 10, 15], west: [0, 7, 2, 15], east: [14, 7, 16, 15]});
   const arm = {down: [7, 9, 9, 14], up: [7, 2, 9, 7], north: [7, 9, 9, 11], south: [7, 9, 9, 11], west: [2, 9, 7, 11], east: [9, 9, 14, 11]}, piece = {down: [5, 3, 11, 9], up: [5, 3, 11, 9], north: [5, 3, 11, 4], south: [5, 8, 11, 9], west: [5, 8, 11, 9], east: [5, 3, 11, 4]};
   if (!attached) {
    p.tilted([8, 6, 14], Math.PI / 4, q => q.box([7.4, 5.2, 10], [8.8, 6.8, 14], six(W), arm));
    p.tilted([8, 6, 5.2], -Math.PI / 4, q => q.box([6.2, 3.8, 7.9], [9.8, 4.6, 11.5], six(K), piece));
    return;
   }
   p.box([7.4, 5.2, 10], [8.8, 6.8, 14], six(W), arm);
   p.tilted([8, 4.2, 6.7], -Math.PI / 8, q => q.box([6.2, 4.2, 6.7], [9.8, 5, 10.3], six(K), piece));
   p.tilted([8, 0, 0], -Math.PI / 8, q => q.face(S, .5 / 16, 6.7 / 16, 0, (1.5 - 8) / 16, (3.35 - 8) / 16, -Q, 0, [0, 6, 16, 8, 90], true));
  });
 }
 return [{id: 'portal', scale: 1, mode: 'volume', build: portal}, {id: 'end_portal_frame', scale: 1, mode: 'volume', build: frame}, {id: 'tripwire', scale: 1, mode: 'volume', build: wire}, {id: 'tripwire_hook', scale: 1, mode: 'volume', build: hook}];
}
return {createMechanismModels};
})();

/* ── tracks (was models/tracks.mjs) ── */
const {createTrackModels} = (() => {
/* Four rail types reuse the accepted flat sheet. Curvature and power never depend on the edited PNG. */
const IDS=['rail','golden_rail','detector_rail','activator_rail'];
function createTrackModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Track models require Three');
 function build(E) {
  if(!E||!IDS.includes(E.cur))throw new Error('Unknown rail object');
  const state=E.state??{},plain=E.cur==='rail';
  let alternate;
  if(plain) {
   const curved=state.curved??false;
   if(typeof curved!=='boolean')throw new Error('Invalid rail curve state');
   if(state.powered!==undefined)throw new Error('Ordinary rail has no power state');
   alternate=curved;
  } else {
   const powered=state.powered??'off';
   if(powered!=='off'&&powered!=='on')throw new Error('Invalid rail power state');
   if(state.curved!==undefined&&state.curved!==false)throw new Error('Powered rail type has no curve state');
   alternate=powered==='on';
  }
  const f=requireRoles(E,['up','down'],'rail'),path=alternate?f.up:f.down;
  composeShape(Three,E,p=>p.face(path,1,1,0,0,0,-Math.PI/2,0,null,true));
 }
 return [{id:'track',scale:1,mode:'volume',build}];
}
return {createTrackModels};
})();

/* ── wires (was models/wires.mjs) ── */
const {createWireModels} = (() => {
/* Accepted FKCuration redstone wire sheet. Pattern is explicit, never selected by the edited PNG. */
function createWireModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Wire models require Three');
 function build(E) {
  const pattern=E?.state?.pattern??'cross';
  if(pattern!=='cross'&&pattern!=='line')throw new Error('Invalid redstone wire pattern');
  const f=requireRoles(E,['up','down'],'redstone wire'),path=pattern==='cross'?f.up:f.down;
  composeShape(Three,E,p=>p.face(path,1,1,0,0,0,-Math.PI/2,0,null,true));
 }
 return [{id:'redstone_wire',scale:1,mode:'volume',build}];
}
return {createWireModels};
})();

/* ── lights (was models/lights.mjs) ── */
const {createLightModels} = (() => {
/* Light geometry migrated from fk-lights.js. Catalog ownership and icon dispatch stay outside builders. */
function createLightModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Light models require Three');
 const Q=Math.PI/2;
 function face(E,id,w,h,x,y,z,rx,ry,r,dbl) {
  const mat=E.mats[id];if(!mat||mat===E.hiddenMat)throw new Error('Missing light material: '+id);
  if(dbl){mat.side=Three.DoubleSide;mat.needsUpdate=true;}
  const g=new Three.PlaneGeometry(w,h),uv=g.attributes.uv;r=r||[0,0,16,16];
  for(let i=0;i<uv.count;i++){
   const a=uv.getX(i),b=1-uv.getY(i);let s=a,t=b;
   if(r[4]===90){s=b;t=1-a;}else if(r[4]===180){s=1-a;t=1-b;}else if(r[4]===270){s=1-b;t=a;}
   uv.setXY(i,(r[0]+s*(r[2]-r[0]))/16,1-(r[1]+t*(r[3]-r[1]))/16);
  }
  const m=new Three.Mesh(g,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);E.group.add(m);
 }
 function box(E,lo,hi,F) {
  const w=(hi[0]-lo[0])/16,h=(hi[1]-lo[1])/16,d=(hi[2]-lo[2])/16,x=(lo[0]+hi[0]-16)/32,y=(lo[1]+hi[1]-16)/32,z=(lo[2]+hi[2]-16)/32;
  const p={north:[w,h,x,y,(lo[2]-8)/16,0,Math.PI],south:[w,h,x,y,(hi[2]-8)/16,0,0],east:[d,h,(hi[0]-8)/16,y,z,0,Q],west:[d,h,(lo[0]-8)/16,y,z,0,-Q],up:[w,d,x,(hi[1]-8)/16,z,-Q,0],down:[w,d,x,(lo[1]-8)/16,z,Q,0]};
  for(const [key,f] of Object.entries(F))face(E,f[0],...p[key],f.slice(1));
 }
 function six(id,side,top,bottom){const s=[id,...side];return {north:s,south:s,east:s,west:s,up:[id,...top],down:[id,...(bottom||top)]};}
 function lantern(E){
  const id=E.faceMap.up;
  box(E,[5,0,5],[11,7,11],six(id,[0,2,6,9],[0,9,6,15]));
  const cap=six(id,[1,0,5,2],[1,10,5,14]);delete cap.down;box(E,[6,7,6],[10,9,10],cap);
  face(E,id,3/16,2/16,0,2/16,0,0,Math.PI/4,[11,1,14,3],true);
  face(E,id,3/16,2/16,0,2/16,0,0,-Math.PI/4,[11,10,14,12],true);
 }
 function strip(E,id){
  const im=E.mats[id]?.map?.image;
  try{
   if(!im)return [0,0,3,16];
   const w=im.width,h=im.height,d=im.data||(im.getContext&&im.getContext('2d').getImageData(0,0,w,h).data);
   if(!d||!w||!h)return [0,0,3,16];
   let a=w,b=-1;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>0){a=Math.min(a,x);b=Math.max(b,x);}
   return b<a?[0,0,3,16]:[16*a/w,0,16*(b+1)/w,16];
  }catch{return [0,0,3,16];}
 }
 function chain(E){const f=E.faceMap;face(E,f.up,3/16,1,0,0,0,0,Math.PI/4,strip(E,f.up),true);face(E,f.north,3/16,1,0,0,0,0,-Math.PI/4,strip(E,f.north),true);}
 function torch(E){const id=E.faceMap.up;box(E,[7,0,7],[9,10,9],six(id,[7,6,9,16],[7,6,9,8],[7,13,9,15]));}
 function campfire(E){
  if(E.state?.lit!==undefined&&typeof E.state.lit!=='boolean')throw new Error('Campfire lit state must be boolean');
  const f=E.faceMap,off=E.state?.lit===false,L=f.down,T=off?L:f.north;
  const uv=(id,a,rot)=>[id,...a,...(rot?[rot]:[])];
  const end=uv(L,[0,4,4,8]),raw=uv(L,[0,0,16,4]),rawR=uv(L,[16,0,0,4]),long=uv(L,[0,0,16,4],90),top=uv(L,[0,0,16,4],180),lit=uv(T,[0,0,16,4]),litR=uv(T,[16,0,0,4]),under=uv(T,[0,4,16,8]);
  box(E,[1,0,0],[5,4,16],{north:end,south:end,east:uv(T,[0,1,16,5]),west:rawR,up:long,down:long});
  box(E,[11,0,0],[15,4,16],{north:end,south:end,east:raw,west:uv(T,[16,1,0,5]),up:long,down:long});
  box(E,[0,3,11],[16,7,15],{north:litR,south:lit,east:end,west:end,up:top,down:under});
  box(E,[0,3,1],[16,7,5],{north:lit,south:litR,east:end,west:end,up:top,down:under});
  box(E,[5,0,0],[11,1,16],{north:uv(L,[0,15,6,16]),south:uv(L,[10,15,16,16]),up:uv(T,[0,8,16,14],90),down:uv(L,[0,8,16,14],90)});
  if(!off){face(E,f.up,Math.SQRT2,1,0,1/16,0,0,Math.PI/4,[0,0,16,16],true);face(E,f.up,Math.SQRT2,1,0,1/16,0,0,-Math.PI/4,[0,0,16,16],true);}
 }
 return [{id:'lantern',scale:1,mode:'volume',build:lantern},{id:'chain',scale:1,mode:'volume',build:chain},{id:'torch',scale:1,mode:'volume',build:torch},{id:'campfire',scale:1,mode:'volume',emissiveRoles:['up'],build:campfire}];
}
return {createLightModels};
})();

/* ── specials (was models/specials.mjs) ── */
const {createSpecialModels} = (() => {
/* Dirt path, enchanting table, stonecutter and sea pickle migrated from FKCuration. Pots and conduit retain FKDetails geometry. */
const FULL = [0, 0, 16, 16], FACES = ['up', 'down', 'north', 'south', 'east', 'west'];
function createSpecialModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Special models require Three');
 /* A lowered block: the top keeps the full image, the sides show only the visible strip. */
 function lowered(label, height) {
  return function build(E) {
   const h = typeof height === 'function' ? height(E) : height;
   const f = requireRoles(E, FACES, label), cut = [0, 16 - h, 16, 16];
   composeShape(Three, E, p => p.box([0, 0, 0], [16, h, 16], {up: f.up, down: f.down, north: f.north, south: f.south, east: f.east, west: f.west}, {up: FULL, down: FULL, north: cut, south: cut, east: cut, west: cut}));
  };
 }
 const farmBase=lowered('farmland',15);
 function farmland(E) {
  const f=requireRoles(E,['wet','dry','bottom','side'],'farmland'),wet=E.state?.wet===undefined?true:E.state.wet;
  if(typeof wet!=='boolean')throw new Error('Invalid farmland wet state');
  const faces={up:wet?f.wet:f.dry,down:f.bottom,north:f.side,south:f.side,east:f.side,west:f.side};
  farmBase({...E,bindings:faces,faceMap:faces});
 }
 function snowHeight(E) {
  const layers=E?.state?.layers===undefined?1:E.state.layers;
  if(!Number.isInteger(layers)||layers<1||layers>8)throw new Error('Invalid snow layer count');
  return layers*2;
 }
 function stonecutter(E) {
  const f = requireRoles(E, FACES, 'stonecutter'), side = [0, 7, 16, 16];
  composeShape(Three, E, p => {
   p.box([0, 0, 0], [16, 9, 16], {up: f.up, down: f.down, north: f.north, south: f.south, east: f.north, west: f.north}, {up: FULL, down: FULL, north: side, south: side, east: side, west: side});
   p.face(f.east, 14 / 16, 7 / 16, 0, (12.5 - 8) / 16, 0, 0, Math.PI, [1, 9, 15, 16]);
   p.face(f.east, 14 / 16, 7 / 16, 0, (12.5 - 8) / 16, 0, 0, 0, [15, 9, 1, 16]);
  });
 }
 function seaPickle(E) {
  const id = requireRoles(E, ['up'], 'sea pickle').up, s = Math.SQRT2 / 16, y = (6.95 - 8) / 16;
  composeShape(Three, E, p => {
   p.box([6, 0, 6], [10, 6, 10], {up: id, down: id, north: id, south: id, east: id, west: id}, {down: [8, 1, 12, 5], up: [4, 1, 8, 5], north: [4, 5, 8, 11], south: [0, 5, 4, 11], west: [8, 5, 12, 11], east: [12, 5, 16, 11]});
   p.face(id, s, 3.5 / 16, 0, y, 0, 0, Math.PI / 4, [1, 0, 3, 5], true);
   p.face(id, s, 3.5 / 16, 0, y, 0, 0, -Math.PI / 4, [13, 0, 15, 5], true);
  });
 }
 function flowerPot(E) {
  const id=requireRoles(E,['up'],'flower pot').up,six={north:id,south:id,east:id,west:id,up:id,down:id};
  composeShape(Three,E,p=>{
   p.box([5,0,5],[6,6,11],six,{down:[5,5,6,11],up:[5,5,6,11],north:[10,10,11,16],south:[5,10,6,16],west:[5,10,11,16],east:[5,10,11,16]});
   p.box([10,0,5],[11,6,11],six,{down:[10,5,11,11],up:[10,5,11,11],north:[5,10,6,16],south:[10,10,11,16],west:[5,10,11,16],east:[5,10,11,16]});
   p.box([6,0,5],[10,6,6],{north:id,south:id,up:id,down:id},{down:[6,10,10,11],up:[6,5,10,6],north:[6,10,10,16],south:[6,10,10,16]});
   p.box([6,0,10],[10,6,11],{north:id,south:id,up:id,down:id},{down:[6,5,10,6],up:[6,10,10,11],north:[6,10,10,16],south:[6,10,10,16]});
   p.box([6,0,6],[10,4,10],{up:id,down:id},{down:[6,12,10,16],up:[6,6,10,10]});
  });
 }
 function decoratedPot(E) {
  const faces=['north','south','east','west'],bindings=E&&(E.bindings??E.faceMap);
  const separate=bindings&&faces.some(face=>Object.hasOwn(bindings,face));
  const f=requireRoles(E,separate?['base',...faces]:['side','base'],'decorated pot'),B=f.base,SR=[1,0,15,16],six={north:B,south:B,east:B,west:B,up:B,down:B};
  const sides=Object.fromEntries(faces.map(face=>[face,separate?f[face]:f.side]));
  composeShape(Three,E,p=>{
   p.box([1,0,1],[15,16,15],{...sides,up:B,down:B},{north:SR,south:SR,east:SR,west:SR,up:[0,6.5,7,13.5],down:[7,6.5,14,13.5]});
   p.box([5,16,5],[11,17,11],six,{east:[0,5.5,3,6],north:[3,5.5,6,6],west:[6,5.5,9,6],south:[9,5.5,12,6],up:[3,2.5,6,5.5],down:[6,2.5,9,5.5]});
   p.box([4,17,4],[12,20,12],six,{east:[0,4,4,5.5],north:[4,4,8,5.5],west:[8,4,12,5.5],south:[12,4,16,5.5],up:[4,0,8,4],down:[8,0,12,4]});
  });
 }
 /* Active geometry is a static Java-reference candidate, not a Bedrock export/acceptance.
    Reference: Blackjack200/minecraft_client_1_20_1@c129e3e3e6ca89a731d4cfc35bb606c6bd2cae2c,
    ConduitRenderer.createCageLayer/createWindLayer/createEyeLayer. No ticking or camera billboard. */
 function conduit(E) {
  const state=E?.state??{};
  if(!state||typeof state!=='object'||Array.isArray(state))throw new Error('Invalid conduit state');
  const active=state.active??false,wind=state.wind??'horizontal';
  if(typeof active!=='boolean'||!['horizontal','vertical'].includes(wind))throw new Error('Invalid conduit preview state');
  if(!active) {
   const id=requireRoles(E,['up'],'conduit').up;
   /* Bedrock shell: six-pixel faces on a 24x12 logical sheet. box() uses
      normalized 0..16 coordinates independently on each axis, not a square pixel atlas.
      Reference: cinnabar-mc/cinnabar@eae9decb51db656d325e9dfd2a8ede6bfb32a2ec,
      crates/assets/src/block_entity_geometry.rs CONDUIT_TEXTURE/CONDUIT_SHELL. */
   composeShape(Three,E,p=>p.box([5,5,5],[11,11,11],{north:id,south:id,east:id,west:id,up:id,down:id},{east:[0,8,4,16],north:[4,8,8,16],west:[8,8,12,16],south:[12,8,16,16],up:[4,0,8,8],down:[8,0,12,8]}));
   return;
  }
  const f=requireRoles(E,['cage','eye','wind'],'active conduit');
  function atlas(size) {
   const s=size,rects={east:[3*s,s,2*s,2*s],west:[s,s,0,2*s],north:[2*s,s,s,2*s],south:[4*s,s,3*s,2*s],up:[s,s,2*s,0],down:[2*s,0,3*s,s]};
   return Object.fromEntries(Object.entries(rects).map(([face,r])=>[face,[r[0],r[1]*2,r[2],r[3]*2]]));
  }
  const cageUV=atlas(8),windUV=atlas(16);
  composeShape(Three,E,p=>{
   p.prism(.5,.5,.5,0,-.05,0,f.cage,cageUV,32);
   const outer=q=>q.prism(1,1,1,0,0,0,f.wind,windUV,64);
   if(wind==='vertical')p.tilted([8,8,8],Math.PI/2,outer);else outer(p);
   p.turned(Math.PI,q=>q.prism(.875,.875,.875,0,0,0,f.wind,windUV,64));
   p.face(f.eye,1/3,1/3,0,-.05,0,0,0,[0,0,8,8],true);
  });
  for(const path of [f.cage,f.wind]){E.mats[path].side=Three.DoubleSide;E.mats[path].needsUpdate=true;}
 }
 /* Java-reference dragon_egg.json, blob 042d4ebedf87d6d7015a5abbc8b6e16fc065b434; Bedrock-owned material. */
 function dragonEgg(E) {
  const id=requireRoles(E,['up'],'dragon egg').up;
  const elements=[
   [[6,15,6],[10,16,10],[6,0,10,1],[6,6,10,10],false],
   [[5,14,5],[11,15,11],[5,1,11,2],[5,5,11,11],false],
   [[4,13,4],[12,14,12],[4,2,12,3],[4,4,12,12],false],
   [[3,0,3],[13,13,13],[3,3,13,16],[3,3,13,13],true],
   [[2,1,2],[14,11,14],[2,5,14,15],[2,2,14,14],true],
   [[1,3,1],[15,8,15],[1,8,15,13],[1,1,15,15],true]
  ];
  composeShape(Three,E,p=>{
   for(const [a,b,side,cap,bottom] of elements) {
    const faces={north:id,south:id,east:id,west:id,up:id},uv={north:side,south:side,east:side,west:side,up:cap};
    if(bottom){faces.down=id;uv.down=cap;}
    p.box(a,b,faces,uv);
   }
  });
 }
 return [{id:'farmland',scale:1,mode:'volume',build:farmland}, {id:'snow_layer',scale:1,mode:'volume',build:lowered('snow layer',snowHeight)}, {id: 'grass_path', scale: 1, mode: 'volume', build: lowered('grass path', 15)}, {id: 'enchanting_table', scale: 1, mode: 'volume', build: lowered('enchanting table', 12)}, {id: 'stonecutter', scale: 1, mode: 'volume', build: stonecutter}, {id: 'sea_pickle', scale: 1, mode: 'volume', build: seaPickle}, {id:'flower_pot',scale:1,mode:'volume',build:flowerPot}, {id:'decorated_pot',scale:1.4,mode:'volume',build:decoratedPot}, {id:'conduit',scale:1,mode:'volume',build:conduit}, {id:'dragon_egg',scale:1,mode:'volume',build:dragonEgg}, ...createFireModels(Three)];
}
return {createSpecialModels};
})();

export {createRedstoneModels, createMechanismModels, createTrackModels, createWireModels, createLightModels, createSpecialModels};
