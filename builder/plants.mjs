/* builder/plants.mjs — crops, flowers, growth stages. Sources: plants, growth, stems, pitcher, flowerbeds, bamboo, propagule. Map: docs/index.md */
import {composeShape, requireRoles} from './core.mjs';

/* ── plants (was models/plants.mjs) ── */
const {createPlantModels} = (() => {
/* Tall flowers, spore blossom and sunflower migrated from FKFixtures and FKCuration. */
const Q = Math.PI / 2;
function createPlantModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Plant models require Three');
 function flower(E) {
  const f = requireRoles(E, ['up', 'down'], 'tall flower');
  composeShape(Three, E, p => {
   for (const [id, y] of [[f.down, -.5], [f.up, .5]]) {
    p.face(id, Math.SQRT2, 1, 0, y, 0, 0, 0, null, true);p.face(id, Math.SQRT2, 1, 0, y, 0, 0, Q, null, true);
   }
  });
 }
 function spore(E) {
  const f = requireRoles(E, ['up', 'down'], 'spore blossom');
  if (typeof Three.Group !== 'function') throw new Error('Spore blossom requires Three.Group');
  if (!E.mats || !E.group || typeof E.group.add !== 'function') throw new Error('Missing spore blossom environment');
  const materials = [f.up, f.down].map(path => {
   const mat = E.mats[path];
   if (!mat || mat === E.hiddenMat) throw new Error('Missing spore blossom material: ' + path);
   return mat;
  });
  const geometries = [], parts = [];
  function face(mat, w, h, x, y, z, rect) {
   const g = new Three.PlaneGeometry(w, h);geometries.push(g);
   const uv = g.attributes.uv, r = rect || [0, 0, 16, 16];
   for (let i = 0; i < uv.count; i++) {
    const a = uv.getX(i), b = 1 - uv.getY(i), s = r[4] === 90 ? b : a, t = r[4] === 90 ? 1 - a : b;
    uv.setXY(i, (r[0] + s * (r[2] - r[0])) / 16, 1 - (r[1] + t * (r[3] - r[1])) / 16);
   }
   const mesh = new Three.Mesh(g, mat);mesh.position.set(x, y, z);mesh.rotation.set(-Q, 0, 0);return mesh;
  }
  try {
   parts.push(face(materials[0], 14 / 16, 14 / 16, 0, (15.9 - 8) / 16, 0, [1, 1, 15, 15]));
   for (const angle of [0, Q, Math.PI, -Q]) {
    const outer = new Three.Group(), inner = new Three.Group();
    inner.add(face(materials[1], 1, 1, .5, -.01875, 0, [0, 0, 16, 16, 90]));
    inner.rotation.z = -Math.PI / 8;outer.rotation.y = angle;outer.position.set(0, .5, 0);outer.add(inner);parts.push(outer);
   }
  } catch (error) {
   for (const g of geometries) if (typeof g.dispose === 'function') g.dispose();
   throw error;
  }
  for (const mat of materials) {mat.side = Three.DoubleSide;mat.needsUpdate = true;}
  for (const part of parts) E.group.add(part);
 }
 function sunflower(E) {
  const f=requireRoles(E,['up','down','front','back'],'sunflower');
  if(typeof Three.Group!=='function')throw new Error('Sunflower requires Three.Group');
  if(!E.mats||!E.group||typeof E.group.add!=='function')throw new Error('Missing sunflower environment');
  const mats=Object.fromEntries(['up','down','front','back'].map(role=>{
   const mat=E.mats[f[role]];if(!mat||mat===E.hiddenMat)throw new Error('Missing sunflower material: '+role);return [role,mat];
  }));
  const geometries=[],parts=[];
  function face(mat,w,h,x,y,ry,rect) {
   const g=new Three.PlaneGeometry(w,h);geometries.push(g);const uv=g.attributes.uv,r=rect||[0,0,16,16];
   for(let i=0;i<uv.count;i++)uv.setXY(i,(r[0]+uv.getX(i)*(r[2]-r[0]))/16,1-(r[1]+(1-uv.getY(i))*(r[3]-r[1]))/16);
   const m=new Three.Mesh(g,mat);m.position.set(x,y,0);m.rotation.set(0,ry,0);return m;
  }
  try {
   for(const angle of [0,Q])parts.push(face(mats.down,Math.SQRT2,1,0,-.5,angle));
   for(const angle of [0,Q])parts.push(face(mats.up,Math.SQRT2,.5,0,.25,angle,[0,8,16,16]));
   const outer=new Three.Group(),head=new Three.Group(),s=1/Math.cos(Math.PI/8);
   head.add(face(mats.front,14/16,s,.1*s,-s/16,Q));
   head.add(face(mats.back,14/16,s,.1*s,-s/16,-Q));
   head.position.set(0,.5,0);head.rotation.z=Math.PI/8;outer.rotation.y=-Math.PI/4;outer.add(head);parts.push(outer);
  } catch(error) {
   for(const g of geometries)if(typeof g.dispose==='function')g.dispose();throw error;
  }
  for(const mat of Object.values(mats)){mat.side=Three.DoubleSide;mat.needsUpdate=true;}
  for(const part of parts)E.group.add(part);
 }
 /* Chorus uses the base noside multipart shape; random decorative noside1..3 bumps are not selected. */
 function chorusPlant(E) {
  const id=requireRoles(E,['up'],'chorus plant').up,state=E.state??{},directions=['north','south','east','west','up','down'],connected={};
  for(const direction of directions) {
   const value=state[direction]===undefined?false:state[direction];
   if(typeof value!=='boolean')throw new Error('Invalid chorus connection: '+direction);
   connected[direction]=value;
  }
  const arms=[
   ['north',[4,4,0],[12,12,4],{up:[4,0,12,4],down:[4,12,12,16],north:[4,4,12,12],east:[12,4,16,12],west:[0,4,4,12]}],
   ['south',[4,4,12],[12,12,16],{up:[4,12,12,16],down:[4,0,12,4],south:[4,4,12,12],east:[0,4,4,12],west:[12,4,16,12]}],
   ['east',[12,4,4],[16,12,12],{up:[12,4,16,12],down:[12,4,16,12],east:[4,4,12,12],north:[0,4,4,12],south:[12,4,16,12]}],
   ['west',[0,4,4],[4,12,12],{up:[0,4,4,12],down:[0,4,4,12],west:[4,4,12,12],north:[12,4,16,12],south:[0,4,4,12]}],
   ['up',[4,12,4],[12,16,12],{up:[4,4,12,12],north:[4,0,12,4],south:[4,0,12,4],east:[4,0,12,4],west:[4,0,12,4]}],
   ['down',[4,0,4],[12,4,12],{down:[4,4,12,12],north:[4,12,12,16],south:[4,12,12,16],east:[4,12,12,16],west:[4,12,12,16]}]
  ];
  composeShape(Three,E,p=>{
   const closed=directions.filter(direction=>!connected[direction]);
   if(closed.length)p.box([4,4,4],[12,12,12],Object.fromEntries(closed.map(face=>[face,id])),Object.fromEntries(closed.map(face=>[face,[4,4,12,12]])));
   for(const [direction,a,b,uv] of arms)if(connected[direction])p.box(a,b,Object.fromEntries(Object.keys(uv).map(face=>[face,id])),uv);
  });
 }
 function chorusFlower(E) {
  const dead=E.state?.dead===undefined?false:E.state.dead;
  if(typeof dead!=='boolean')throw new Error('Invalid chorus flower dead state');
  const f=requireRoles(E,['live','dead','stem'],'chorus flower'),C=dead?f.dead:f.live,S=f.stem;
  composeShape(Three,E,p=>{
   p.box([2,14,2],[14,16,14],{up:C,north:S,south:S,west:S,east:S},{up:[2,2,14,14],north:[2,0,14,2],south:[2,0,14,2],west:[2,0,14,2],east:[2,0,14,2]});
   p.box([0,2,2],[2,14,14],{down:S,up:S,north:S,south:S,west:C},{down:[16,14,14,2],up:[0,2,2,14],north:[14,2,16,14],south:[0,2,2,14],west:[2,2,14,14]});
   p.box([2,2,0],[14,14,2],{down:S,up:S,north:C,west:S,east:S},{down:[14,2,2,0],up:[2,0,14,2],north:[2,2,14,14],west:[0,2,2,14],east:[14,2,16,14]});
   p.box([2,2,14],[14,14,16],{down:S,up:S,south:C,west:S,east:S},{down:[14,16,2,14],up:[2,14,14,16],south:[2,2,14,14],west:[14,2,16,14],east:[0,2,2,14]});
   p.box([14,2,2],[16,14,14],{down:S,up:S,north:S,south:S,east:C},{down:[2,14,0,2],up:[14,2,16,14],north:[0,2,2,14],south:[14,2,16,14],east:[2,2,14,14]});
   p.box([2,0,2],[14,14,14],{up:S,down:S,north:S,south:S,west:S,east:S},{up:[2,2,14,14],down:[14,14,2,2],north:[2,2,14,16],south:[2,2,14,16],west:[2,2,14,16],east:[2,2,14,16]});
  });
 }
 return [{id: 'flower', scale: 1.4, mode: 'volume', build: flower}, {id: 'spore_blossom', scale: 1, mode: 'volume', build: spore}, {id: 'sunflower', scale: 1.4, mode: 'volume', build: sunflower}, {id:'chorus_plant',scale:1,mode:'volume',build:chorusPlant}, {id:'chorus_flower',scale:1,mode:'volume',build:chorusFlower}];
}
return {createPlantModels};
})();

/* ── growth (was models/growth.mjs) ── */
const {createGrowthModels} = (() => {
/* Crops, turtle egg, sniffer egg and vine columns migrated from FKBlocksB and FKCuration. Stage is explicit, never the edited texture slot. */
const Q = Math.PI / 2;
function createGrowthModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Growth models require Three');
 /* Four planes at 4 and 12 px (Java crop model); the bound stage image is the only material. */
 function crop(E) {
  const id = requireRoles(E, ['stage'], 'crop').stage;
  composeShape(Three, E, p => {
   for (const o of [-.25, .25]) {
    p.face(id, 1, 1, o, 0, 0, 0, Q, null, true);p.face(id, 1, 1, 0, 0, o, 0, 0, null, true);
   }
  });
 }
 /* One egg 4x7x4 (Java template_turtle_egg); the stage is the cracking stage. */
 function egg(E) {
  const id = requireRoles(E, ['stage'], 'turtle egg').stage, s = [1, 4, 5, 11], t = [0, 0, 4, 4];
  composeShape(Three, E, p => p.box([5, 0, 4], [9, 7, 8], {up: id, down: id, north: id, south: id, east: id, west: id}, {up: t, down: t, north: s, south: s, east: s, west: s}));
 }
 /* The accepted 14x16x12 egg. Every stage has six independently owned face textures. */
 function snifferEgg(E) {
  const bindings=E&&(E.bindings??E.faceMap),stage=E?.state?.stage??0;
  if(!bindings)throw new Error('Missing sniffer egg bindings');
  const count=Object.keys(bindings).filter(role=>/^stage_\d+_up$/.test(role)).length;
  if(!count||!Number.isInteger(stage)||stage<0||stage>=count)throw new Error('Invalid sniffer egg stage');
  const names=['up','down','north','south','east','west'];
  const roles=names.map(face=>'stage_'+stage+'_'+face),f=requireRoles(E,roles,'sniffer egg');
  const faceMap=Object.fromEntries(names.map((face,i)=>[face,f[roles[i]]]));
  composeShape(Three,E,p=>p.box([1,0,2],[15,16,14],faceMap,{up:[0,0,14,12],down:[0,0,14,12],north:[0,0,14,16],south:[0,0,14,16],east:[0,0,12,16],west:[0,0,12,16]}));
 }
 /* Two blocks: the head image at the growing end, the body image at the other. */
 function vines(E) {
  const f = requireRoles(E, ['up', 'down'], 'vine column'), weeping = E.cur === 'weeping_vines';
  composeShape(Three, E, p => {
   for (const [id, y] of [[f.down, weeping ? -.5 : .5], [f.up, weeping ? .5 : -.5]]) {
    p.face(id, Math.SQRT2, 1, 0, y, 0, 0, 0, null, true);p.face(id, Math.SQRT2, 1, 0, y, 0, 0, Q, null, true);
   }
  });
 }
 return [{id: 'crop', scale: 1, mode: 'volume', build: crop}, {id: 'turtle_egg', scale: 1, mode: 'volume', build: egg}, {id: 'vines', scale: 1.4, mode: 'volume', build: vines}, {id: 'sniffer_egg', scale: 1, mode: 'volume', build: snifferEgg}];
}
return {createGrowthModels};
})();

/* ── stems (was models/stems.mjs) ── */
const {createStemModels} = (() => {
/* Java-reference stem_growth0..7 and stem_fruit geometry; materials and game tint remain renderer-owned. */
const TURN=Object.freeze({west:0,north:-Math.PI/2,east:Math.PI,south:Math.PI/2});
function createStemModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Stem models require Three');
 function cross(p,path,height) {
  const y=(height/2-9)/16;
  for(const [angle,mirror] of [[5*Math.PI/4,false],[Math.PI/4,true],[-Math.PI/4,false],[3*Math.PI/4,true]]) {
   p.face(path,Math.SQRT2,height/16,0,y,0,0,angle,mirror?[16,0,0,height]:[0,0,16,height]);
  }
 }
 function build(E) {
  const state=E?.state??{},stage=state.stage===undefined?0:state.stage,attached=state.attached===undefined?false:state.attached,facing=state.facing===undefined?'west':state.facing;
  if(!Number.isInteger(stage)||stage<0||stage>7)throw new Error('Invalid stem stage');
  if(typeof attached!=='boolean')throw new Error('Invalid stem attached state');
  if(typeof facing!=='string'||!Object.hasOwn(TURN,facing))throw new Error('Invalid stem facing');
  const f=requireRoles(E,attached?['stem','upperstem']:['stem'],'stem');
  composeShape(Three,E,p=>{
   if(!attached){cross(p,f.stem,2*(stage+1));return;}
   p.turned(TURN[facing],inner=>{
    cross(inner,f.stem,8);
    inner.face(f.upperstem,9/16,1,-7/32,0,0,0,Math.PI,[9,0,0,16]);
    inner.face(f.upperstem,9/16,1,-7/32,0,0,0,0,[0,0,9,16]);
   });
  });
 }
 return [{id:'stem',scale:1,mode:'volume',build}];
}
return {createStemModels};
})();

/* ── pitcher (was models/pitcher.mjs) ── */
const {createPitcherModels} = (() => {
/* Accepted FKCuration pitcher geometry. Stage 0 is the bare pod; the grown stage 4 may also be shown without its pod. Both are independent of the edited PNG. */
function createPitcherModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Pitcher models require Three');
 function build(E) {
  if(!E||!['pitcher_crop','pitcher_plant'].includes(E.cur))throw new Error('Unknown pitcher object');
  const stage=E.state?.stage??(E.cur==='pitcher_plant'?4:0),pod=E.state?.pod??true;
  if(!Number.isInteger(stage)||stage<0||stage>4||(E.cur==='pitcher_plant'&&stage!==4))throw new Error('Invalid pitcher stage');
  if(typeof pod!=='boolean'||(!pod&&stage!==4))throw new Error('Invalid pitcher pod view');
  const roles=pod?['pod_top','pod_bottom','pod_side']:[];
  if(stage>0)roles.push('lower_'+stage);
  if(stage>=3)roles.push('upper_'+stage);
  const f=requireRoles(E,roles,'pitcher'),side=[3,10,13,16];
  composeShape(Three,E,p=>{
   if(pod)p.box([3,-9,3],[13,-3,13],{up:f.pod_top,down:f.pod_bottom,north:f.pod_side,south:f.pod_side,east:f.pod_side,west:f.pod_side},{up:[3,3,13,13],down:[3,3,13,13],north:side,south:side,east:side,west:side});
   if(stage===0)return;
   const cross=(path,h,y)=>{p.face(path,Math.SQRT2,h,0,y,0,0,0,null,true);p.face(path,Math.SQRT2,h,0,y,0,0,Math.PI/2,null,true);};
   cross(f['lower_'+stage],1,stage<=2?-.1875:-.5);
   if(stage>=3)cross(f['upper_'+stage],1,.5);
  });
 }
 return [{id:'pitcher',scale:1.4,mode:'volume',build}];
}
return {createPitcherModels};
})();

/* ── flowerbeds (was models/flowerbeds.mjs) ── */
const {createFlowerbedModels} = (() => {
/* Accepted FKBlocksB flowerbed layout: four flower quadrants and eight crossed stems. */
const BEDS=[[4,4,2.99,[0,0,8,8]],[4,12,1,[0,8,8,16]],[12,12,2,[8,8,16,16]],[12,4,2,[8,0,16,8]]];
const STEMS=[[4.49,1.52,2.99,4,7],[1.48,5.44,2.99,4,7],[6.43,6.51,2.99,4,7],[4.53,11.54,1,6,7],[11.99,13.97,2,5,7],[14.5,10.47,2,5,7],[9.48,9.48,2,5,7],[11.45,3.51,2,5,7]];
function createFlowerbedModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Flowerbed models require Three');
 function build(E) {
  const f=requireRoles(E,['flower','stem'],'flowerbed');
  composeShape(Three,E,p=>{
   for(const b of BEDS)p.face(f.flower,.5,.5,(b[0]-8)/16,(b[2]-8)/16,(b[1]-8)/16,-Math.PI/2,0,b[3],true);
   for(const s of STEMS)for(const angle of [Math.PI/4,-Math.PI/4])p.face(f.stem,1/16,s[2]/16,(s[0]-8)/16,(s[2]/2-8)/16,(s[1]-8)/16,0,angle,[0,s[3],1,s[4]],true);
  });
 }
 return [{id:'flowerbed',scale:1,mode:'volume',build}];
}
return {createFlowerbedModels};
})();

/* ── bamboo (was models/bamboo.mjs) ── */
const {createBambooModels} = (() => {
/* Bamboo family migrated from FKShapes and FKFixtures. Java fence geometry is a reference; Bedrock atlas regions and catalog paths are used. */
const Q = Math.PI / 2;
const STEM = {north: [0, 0, 3, 16], south: [0, 0, 3, 16], east: [0, 0, 3, 16], west: [0, 0, 3, 16], up: [13, 0, 16, 3], down: [13, 4, 16, 7]};
function createBambooModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Bamboo models require Three');
 function bamboo(E) {
  const f = requireRoles(E, ['north', 'east', 'south', 'up'], 'bamboo');
  composeShape(Three, E, p => {
   for (const y of [-1, 0, 1]) p.prism(.1875, 1, .1875, 0, y, 0, f.north, STEM, 16);
   for (const [path, w, h, y] of [[f.east, .6, .5, -1.3], [f.south, .9, 1, 0], [f.up, .9, 1, 1]]) {
    p.face(path, w, h, 0, y, 0, 0, 0, null, true);p.face(path, w, h, 0, y, 0, 0, Q, null, true);
   }
  });
 }
 function fence(E) {
  const id = requireRoles(E, ['up'], 'bamboo fence').up, F = {north: id, south: id, east: id, west: id, up: id, down: id}, side = [0, 0, 4, 16];
  composeShape(Three, E, p => {
   p.box([6, 0, 6], [10, 16, 10], F, {north: side, south: side, east: side, west: side, up: [4, 0, 8, 4], down: [4, 0, 8, 4]});
   for (const y of [6, 12]) {
    p.box([7, y, 7], [16, y + 3, 9], {north: id, east: id, south: id, up: id, down: id}, {north: [4, 4, 13, 7], east: [13, 4, 15, 7], south: [4, 4, 13, 7], up: [13, 7, 15, 16, 270], down: [13, 7, 15, 16, 90]});
    p.box([0, y, 7], [9, y + 3, 9], {north: id, south: id, west: id, up: id, down: id}, {north: [4, 4, 13, 7], south: [4, 4, 13, 7], west: [15, 4, 13, 7], up: [13, 7, 15, 16, 270], down: [13, 7, 15, 16, 90]});
   }
  });
 }
 function gate(E) {
  const id = requireRoles(E, ['up'], 'bamboo gate').up, F = {north: id, south: id, east: id, west: id, up: id, down: id};
  const R = (side, cap) => ({north: side, south: side, east: side, west: side, up: cap, down: [cap[2], cap[3], cap[0], cap[1]]});
  composeShape(Three, E, p => {
   const post = R([0, 1, 2, 12], [0, 0, 2, 2]);
   p.box([0, 5, 7], [2, 16, 9], F, post);
   p.box([14, 5, 7], [16, 16, 9], F, post);
   const left = [8, 1, 10, 10], right = [11, 1, 13, 10];
   p.box([6, 6, 7], [8, 15, 9], {north: id, south: id, west: id, up: id, down: id}, {north: left, south: right, west: left, up: [8, 10, 10, 12], down: [10, 12, 8, 10]});
   p.box([8, 6, 7], [10, 15, 9], {north: id, east: id, south: id, up: id, down: id}, {north: right, east: right, south: left, up: [11, 10, 13, 12], down: [13, 12, 11, 10]});
   for (const y of [6, 12]) {
    const side = y === 6 ? [3, 9, 7, 12] : [3, 1, 7, 4], uv = R(side, [3, 4, 7, 6]), faces = {north: id, south: id, up: id, down: id};
    p.box([2, y, 7], [6, y + 3, 9], faces, uv);
    p.box([10, y, 7], [14, y + 3, 9], faces, uv);
   }
  });
 }
 return [{id: 'bamboo', scale: 1.8, mode: 'volume', build: bamboo}, {id: 'bamboo_fence', scale: 1, mode: 'volume', build: fence}, {id: 'bamboo_gate', scale: 1, mode: 'volume', build: gate}];
}
return {createBambooModels};
})();

/* ── propagule (was models/propagule.mjs) ── */
const {createPropaguleModels} = (() => {
/* Java-reference propagule geometry with owned Bedrock textures; no slot-driven state. */
const Q=Math.PI/2,R=Math.PI/4;
const LEAVES=Object.freeze([
 {x:8,z:11.07193,axis:'x',angle:Math.PI/8,up:180,down:0},
 {x:11.07193,z:8,axis:'z',angle:-Math.PI/8,up:90,down:90},
 {x:8,z:4.92807,axis:'x',angle:-Math.PI/8,up:0,down:180},
 {x:4.92807,z:8,axis:'z',angle:Math.PI/8,up:270,down:270}
]);
function createPropaguleModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Propagule models require Three');
 function crossed(p,path,width,height,y,uv) {
  for(const angle of [R,R+Math.PI,R+Q,R-Q])p.face(path,width,height,0,y,0,0,angle,uv);
 }
 function body(p,path,bottom,top,side,up,down) {
  const F=Object.fromEntries(['north','south','east','west','up','down'].map(face=>[face,path]));
  p.box([7,bottom,7],[9,top,9],F,{north:side,south:side,east:side,west:side,up,down});
 }
 function leaves(p,path) {
  for(const leaf of LEAVES) {
   const c=Math.cos(leaf.angle),s=Math.sin(leaf.angle);let x=leaf.x-8,y=13.61104-16,z=leaf.z-8;
   if(leaf.axis==='x')[y,z]=[y*c-z*s,y*s+z*c];else [x,y]=[x*c-y*s,x*s+y*c];
   const rx=leaf.axis==='x'?leaf.angle:0,ry=leaf.axis==='z'?leaf.angle:0;
   p.face(path,2/16,2/16,x/16,(y+8)/16,z/16,-Q+rx,-ry,[8,3,10,5,leaf.up]);
   p.face(path,2/16,2/16,x/16,(y+8)/16,z/16,Q+rx,ry,[6,3,8,5,leaf.down]);
  }
 }
 function build(E) {
  const state=E?.state??{},hanging=state.hanging===undefined?false:state.hanging,age=state.age===undefined?0:state.age;
  if(typeof hanging!=='boolean'||!Number.isInteger(age)||age<0||age>4)throw new Error('Invalid propagule preview state');
  const role=hanging?'hanging':'ground',f=requireRoles(E,[role],'propagule'),path=f[role];
  composeShape(Three,E,p=>{
   if(!hanging) {
    crossed(p,path,7*Math.SQRT2/16,6/16,4/16,[4,1,11,7]);
    crossed(p,path,2*Math.SQRT2/16,9/16,-3.5/16,[7,7,9,16]);return;
   }
   body(p,path,13,14,[0,2,2,3],[0,0,2,2],[0,3,2,5]);
   leaves(p,path);crossed(p,path,2/16,2/16,7/16,[0,0,2,2]);
   if(age>=1)body(p,path,10,13,[0,7,2,10],[0,5,2,7],age===1?[0,5,2,7]:[0,10,2,12]);
   if(age>=2) {
    const bottom=[7,3,0][age-2];
    crossed(p,path,2/16,(10-bottom)/16,((bottom+10)/2-8)/16,[3,bottom,5,10]);
   }
  });
 }
 return [{id:'mangrove_propagule',scale:1,mode:'volume',build}];
}
return {createPropaguleModels};
})();

export {createPlantModels, createGrowthModels, createStemModels, createPitcherModels, createFlowerbedModels, createBambooModels, createPropaguleModels};
