/* builder/wild.mjs — vines, moss, water, fire, gels. Sources: cave-vines, dripleaf, strands, moss, azalea, potted-azalea, aquatic, liquids, fire, gels. Map: docs/index.md */
import {composeShape, requireRoles} from './core.mjs';

/* ── cave-vines (was models/cave-vines.mjs) ── */
const {createCaveVineModels} = (() => {
/* Cave vine columns retain the legacy body-above-head composition; native parts remain one block. */
function createCaveVineModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Cave vine models require Three');
 function build(E) {
  const whole=E?.cur==='cave_vines',body=E?.cur==='cave_vines_body_with_berries',head=E?.cur==='cave_vines_head_with_berries';
  if(!whole&&!body&&!head)throw new Error('Unknown cave vine object');
  const berries=E.state?.berries===undefined?!whole:E.state.berries;
  if(typeof berries!=='boolean')throw new Error('Invalid cave vine berries state');
  const parts=whole?[['body',.5],['head',-.5]]:[[body?'body':'head',0]],suffix=berries?'_berries':'_plain';
  const roles=parts.map(([part])=>part+suffix),f=requireRoles(E,roles,'cave vine');
  composeShape(Three,E,p=>{
   for(const [part,y] of parts) {
    const path=f[part+suffix];
    p.face(path,Math.SQRT2,1,0,y,0,0,0,null,true);p.face(path,Math.SQRT2,1,0,y,0,0,Math.PI/2,null,true);
   }
  });
 }
 return [{id:'cave_vines',scale:1.4,mode:'volume',build},{id:'cave_vines_part',scale:1,mode:'volume',build}];
}
return {createCaveVineModels};
})();

/* ── dripleaf (was models/dripleaf.mjs) ── */
const {createDripleafModels} = (() => {
/* Accepted FKShapes dripleaves. Preserve YXZ plane rotation order and independent editing slots. */
const Q=Math.PI/2;
function createDripleafModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Dripleaf models require Three');
 function build(E,large) {
  const f=requireRoles(E,large?['north','east','up','down']:['south','north','up','down'],'dripleaf');
  if(typeof Three.Group!=='function'||!E.group||typeof E.group.add!=='function')throw new Error('Missing dripleaf environment');
  const group=new Three.Group();
  composeShape(Three,{...E,group},p=>{
   const face=(...args)=>p.face(...args),stem=(id,w,h,y,z,r)=>{
    face(id,w,h,0,y,z,0,0,r,true);face(id,w,h,0,y,z,0,Q,r,true);
   };
   if(large) {
    stem(f.north,6*Math.SQRT2/16,15/16,-1/32,.25,[3,0,14,16]);
    face(f.east,1,1,0,7/16,0,-Q,0,null,true);
    face(f.up,1,.25,0,5/16,-.5,0,0,[0,0,16,4],true);
    face(f.down,1,.25,-.5,5/16,0,0,Q,[0,0,16,4],true);
    face(f.down,1,.25,.5,5/16,0,0,Q,[0,0,16,4],true);
   } else {
    stem(f.south,7/16,1,-.5,0,[4,0,12,16]);stem(f.north,7/16,14/16,7/16,0,[4,0,12,14]);
    for(const [px,py,pz,angle] of [[11.5,19,11.5,0],[4.5,24,4.5,0],[4.5,28,11.5,Q]]) {
     const x=(px-8)/16,y=(py-16)/16,z=(pz-8)/16;
     face(f.up,7/16,7/16,x,y,z,-Q,angle,[0,0,8,8],true);
     face(f.down,7/16,1/16,x,y-1/32,z-7/32,0,0,[0,0,8,1],true);
     face(f.down,7/16,1/16,x,y-1/32,z+7/32,0,0,[0,0,8,1],true);
     face(f.down,7/16,1/16,x-7/32,y-1/32,z,0,Q,[0,0,8,1],true);
     face(f.down,7/16,1/16,x+7/32,y-1/32,z,0,Q,[0,0,8,1],true);
    }
   }
  });
  for(const mesh of group.children)mesh.rotation.order='YXZ';
  for(const mesh of [...group.children])E.group.add(mesh);
 }
 return [{id:'big_dripleaf',scale:1,mode:'volume',build:E=>build(E,true)},{id:'small_dripleaf',scale:1,mode:'volume',build:E=>build(E,false)}];
}
return {createDripleafModels};
})();

/* ── strands (was models/strands.mjs) ── */
const {createStrandModels} = (() => {
/* Geometry only. Segmented resources are bound by the preview resolver; Three is injected. */
function createStrandModels(Three) {
  if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Strand models require Three');
  function cross(env, id, width, height, y) {
    const material = env.mats[id];
    if (!material || material === env.hiddenMat) throw new Error('Missing segmented material: ' + id);
    material.side = Three.DoubleSide;
    material.needsUpdate = true;
    for (const angle of [0, Math.PI / 2]) {
      const mesh = new Three.Mesh(new Three.PlaneGeometry(width, height), material);
      mesh.position.set(0, y, 0);
      mesh.rotation.y = angle;
      env.group.add(mesh);
    }
  }
  function hangingMoss(env) {
    cross(env, env.faceMap.middle, Math.SQRT2, 1, .5);
    cross(env, env.faceMap.tip, Math.SQRT2, 1, -.5);
  }
  function sulfur(env) {
    const faces = env.faceMap, direction = env.state?.direction ?? 'down', merged = env.state?.merged ?? false;
    if (!['down', 'up'].includes(direction) || typeof merged !== 'boolean') throw new Error('Invalid sulfur preview state');
    const up = direction === 'up', end = merged ? 'tip_merge' : 'tip';
    ['base', 'middle', 'frustum', end].forEach((part, index) => {
      cross(env, faces[direction + '_' + part], Math.SQRT2 * .5, .5, up ? -.75 + index * .5 : .75 - index * .5);
    });
  }
  function dripstone(env) {
    const direction=env?.state?.direction??'down',merged=env?.state?.merged??false;
    if(!['down','up'].includes(direction)||typeof merged!=='boolean')throw new Error('Invalid dripstone preview state');
    const roles=['base','middle','frustum',merged?'tip_merge':'tip'].map(part=>direction+'_'+part),f=requireRoles(env,roles,'pointed dripstone');
    composeShape(Three,env,p=>{
      roles.forEach((role,index)=>{
        const y=direction==='up'?-.75+index*.5:.75-index*.5;
        for(const angle of [0,Math.PI/2])p.face(f[role],Math.SQRT2*.5,.5,0,y,0,0,angle,null,true);
      });
    });
  }
  return [
    {id: 'pale_hanging_moss', scale: 1.4, mode: 'volume', build: hangingMoss},
    {id: 'sulfur_spike', scale: 1.4, mode: 'volume', build: sulfur},
    {id: 'pointed_dripstone', scale: 1.4, mode: 'volume', build: dripstone}
  ];
}
return {createStrandModels};
})();

/* ── moss (was models/moss.mjs) ── */
const {paleMossState, createMossModels} = (() => {
/* Pale moss carpet: base plate plus full-height side planes on block boundaries. Java mossy_carpet_side is a geometry reference; Bedrock uses base/tip images. */
const Q = Math.PI / 2, DIRS = ['north', 'south', 'east', 'west'], LEVELS = ['none', 'short', 'tall'];
const TURN = {north: 0, east: -Q, south: Math.PI, west: Q};
const own = (object, key) => Object.hasOwn(object, key);
function paleMossState(input) {
 const state = input ?? {}, upper = state.upper_block_bit === undefined ? false : state.upper_block_bit, sides = {};
 if (typeof upper !== 'boolean') throw new Error('Invalid upper_block_bit');
 for (const d of DIRS) {
  const value = own(state, 'pale_moss_carpet_side_' + d) ? state['pale_moss_carpet_side_' + d] : 'none';
  if (!LEVELS.includes(value)) throw new Error('Invalid moss side');
  sides[d] = value;
 }
 return {upper, sides};
}
function createMossModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Moss models require Three');
 function carpet(E) {
  const state = paleMossState(E && E.state), f = requireRoles(E, ['up', 'down', 'north', 'south', 'east', 'west'], 'pale moss');
  const shown = DIRS.filter(d => state.sides[d] !== 'none');
  if (shown.length && (typeof f.side_base !== 'string' || typeof f.side_tip !== 'string')) throw new Error('Missing pale moss side material');
  composeShape(Three, E, p => {
   if (!state.upper) {
    const full = [0, 0, 16, 16], edge = [0, 15, 16, 16];
    p.box([0, 0, 0], [16, 1, 16], {up: f.up, down: f.down, north: f.north, south: f.south, east: f.east, west: f.west}, {up: full, down: full, north: edge, south: edge, east: edge, west: edge});
   }
   for (const d of shown) {
    const id = state.upper || state.sides[d] === 'short' ? f.side_tip : f.side_base;
    p.turned(TURN[d], q => {
     q.face(id, 1, 1, 0, 0, -.5, 0, Math.PI, [16, 0, 0, 16]);
     q.face(id, 1, 1, 0, 0, -.5, 0, 0, [0, 0, 16, 16]);
    });
   }
  });
 }
 return [{id: 'pale_moss_carpet', scale: 1, mode: 'volume', build: carpet}];
}
return {paleMossState, createMossModels};
})();

/* ── azalea (was models/azalea.mjs) ── */
const {createAzaleaModels} = (() => {
/* Simplified Java template_azalea.json layout, reference blob 2c22ef84132bbe54a10ef3d18395f1fc0257b78f.
   Canopy uses single double-sided planes; plant planes keep full dimensions without micro-insets.
   This is not an exact Java geometry copy or verified Bedrock geometry. Bedrock texture roles are injected. */
function createAzaleaModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Azalea models require Three');
 function build(E){
  if(!E||!['azalea','flowering_azalea'].includes(E.cur))throw new Error('Unknown azalea object');
  const bindings=E.bindings;
  if(!bindings||!E.mats)throw new Error('Missing azalea bindings');
  for(const role of ['top','side','plant']){
   const path=bindings[role],material=E.mats[path];
   if(typeof path!=='string'||!path||!material||material===E.hiddenMat)throw new Error('Missing azalea material: '+role);
  }
  composeShape(Three,E,p=>{
   p.face(bindings.top,1,1,0,.5,0,-Math.PI/2,0,[0,0,16,16],true);
   for(const [x,z,angle] of [[0,-.5,Math.PI],[0,.5,0],[.5,0,Math.PI/2],[-.5,0,-Math.PI/2]]){
    p.face(bindings.side,1,11/16,x,5/32,z,0,angle,[0,0,16,11],true);
   }
   for(const angle of [Math.PI/4,-Math.PI/4])p.face(bindings.plant,Math.SQRT2,1,0,0,0,0,angle,[0,0,16,16],true);
  });
 }
 return [{id:'azalea',scale:1,mode:'volume',build}];
}
return {createAzaleaModels};
})();

/* ── potted-azalea (was models/potted-azalea.mjs) ── */
const {createPottedAzaleaModels} = (() => {
/* Geometry reference: Java template_potted_azalea_bush.json, blob d3ce7c09fc34fe2212a741ebf3a2a5e3a720e405.
   Bedrock resource paths are injected. Bedrock PNG/visual acceptance is still required. */
const ELEMENTS=[
 [[5,0,5],[6,6,11],{down:['pot',5,5,6,11],up:['pot',5,5,6,11],north:['pot',10,10,11,16],south:['pot',5,10,6,16],west:['pot',5,10,11,16],east:['pot',5,10,11,16]}],
 [[10,0,5],[11,6,11],{down:['pot',10,5,11,11],up:['pot',10,5,11,11],north:['pot',5,10,6,16],south:['pot',10,10,11,16],west:['pot',5,10,11,16],east:['pot',5,10,11,16]}],
 [[6,0,5],[10,6,6],{down:['pot',6,10,10,11],up:['pot',6,5,10,6],north:['pot',6,10,10,16],south:['pot',6,10,10,16]}],
 [[6,0,10],[10,6,11],{down:['pot',6,5,10,6],up:['pot',6,10,10,11],north:['pot',6,10,10,16],south:['pot',6,10,10,16]}],
 [[6,0,6],[10,4,10],{down:['pot',6,12,10,16],up:['soil',6,6,10,10]}],
 [[4,15.9,4],[12,16,12],{down:['top',4,12,12,4],up:['top',4,4,12,12]}],
 [[4,8,4],[12,16,4],{north:['side',4,5,12,13],south:['side',12,5,4,13]}],
 [[4,8,12],[12,16,12],{north:['side',12,5,4,13],south:['side',4,5,12,13]}],
 [[4,8,4],[4,16,12],{west:['side',4,5,12,13],east:['side',12,5,4,13]}],
 [[12,8,4],[12,16,12],{west:['side',12,5,4,13],east:['side',4,5,12,13]}],
 [[2.6,4,8],[13.4,16,8],{north:['plant',0,4,16,16],south:['plant',0,4,16,16]},true],
 [[8,4,2.6],[8,16,13.4],{west:['plant',0,4,16,16],east:['plant',0,4,16,16]},true]
];
function createPottedAzaleaModels(Three){
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function')throw new Error('Potted azalea models require Three');
 function build(E){
  if(!E||!['azalea','flowering_azalea'].includes(E.cur))throw new Error('Unknown potted azalea object');
  if(typeof Three.Group!=='function'||Three.FrontSide===undefined)throw new Error('Potted azalea requires Group and FrontSide');
  if(!E.bindings||!E.mats||!E.group||typeof E.group.add!=='function')throw new Error('Missing potted azalea environment');
  const materials=Object.fromEntries(['pot','soil','top','side','plant'].map(role=>{
   const path=E.bindings[role],mat=E.mats[path];
   if(typeof path!=='string'||!path||!mat||mat===E.hiddenMat)throw new Error('Missing potted azalea material: '+role);
   return [role,mat];
  }));
  const parts=[],geometries=[],Q=Math.PI/2;
  try{
   for(const [a,b,faces,diagonal] of ELEMENTS){
    const scale=diagonal?Math.SQRT2:1,w=(b[0]-a[0])*scale/16,h=(b[1]-a[1])/16,d=(b[2]-a[2])*scale/16;
    const group=new Three.Group();group.position.set((a[0]+b[0]-16)*scale/32,(a[1]+b[1]-16)/32,(a[2]+b[2]-16)*scale/32);group.rotation.y=diagonal?Math.PI/4:0;
    const placements={north:[w,h,0,0,-d/2,0,Math.PI],south:[w,h,0,0,d/2,0,0],east:[d,h,w/2,0,0,0,Q],west:[d,h,-w/2,0,0,0,-Q],up:[w,d,0,h/2,0,-Q,0],down:[w,d,0,-h/2,0,Q,0]};
    for(const [face,[role,u0,v0,u1,v1]] of Object.entries(faces)){
     const [fw,fh,x,y,z,rx,ry]=placements[face];
     const geometry=new Three.PlaneGeometry(fw,fh);geometries.push(geometry);const uv=geometry.attributes.uv;
     for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i);uv.setXY(i,(u0+u*(u1-u0))/16,1-(v0+(1-v)*(v1-v0))/16);}
     const mesh=new Three.Mesh(geometry,materials[role]);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);group.add(mesh);
    }
    parts.push(group);
   }
  }catch(error){for(const g of geometries)if(typeof g.dispose==='function')g.dispose();throw error;}
  for(const mat of Object.values(materials)){mat.side=Three.FrontSide;mat.needsUpdate=true;}
  for(const group of parts)E.group.add(group);
 }
 return [{id:'potted_azalea',scale:1,mode:'volume',build}];
}
return {createPottedAzaleaModels};
})();

/* ── aquatic (was models/aquatic.mjs) ── */
const {createAquaticModels} = (() => {
/* Full-UV aquatic plant previews. State, not the edited PNG, chooses native parts. */
function createAquaticModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Aquatic models require Three');
 function cross(p,path,y) {
  for(const [i,[angle,mirror]] of [[0,false],[Math.PI,true],[Math.PI/2,false],[-Math.PI/2,true]].entries())p.face(Array.isArray(path)?path[i]:path,Math.SQRT2,1,0,y,0,0,angle,mirror?[16,0,0,16]:[0,0,16,16]);
 }
 function seagrass(E) {
  const state=E?.state??{},tall=state.tall===undefined?false:state.tall,variant=state.variant===undefined?'a':state.variant;
  if(typeof tall!=='boolean'||!['a','b'].includes(variant))throw new Error('Invalid seagrass preview state');
  const lower='lower_'+variant,upper='upper_'+variant,f=requireRoles(E,tall?[lower,upper]:['short'],'seagrass');
  composeShape(Three,E,p=>{if(tall){cross(p,f[lower],-.5);cross(p,f[upper],.5);}else cross(p,f.short,0);});
 }
 // Static kelp candidate: vanilla body A-D are byte-identical, as are top/top_bulb.
 // Keep independent paths for editing. Native animation arrays are not rewritten here.
 // Per-face orientation with edited textures still requires Bedrock visual review.
 function kelp(E) {
  const f=requireRoles(E,['body_a','body_b','body_c','body_d','head','head_bulb'],'kelp');
  composeShape(Three,E,p=>{
   cross(p,[f.body_a,f.body_c,f.body_b,f.body_d],-.5);
   cross(p,[f.head,f.head_bulb,f.head,f.head_bulb],.5);
  });
 }
 return [{id:'seagrass',scale:1.4,mode:'volume',build:seagrass},{id:'kelp',scale:1.4,mode:'volume',build:kelp}];
}
return {createAquaticModels};
})();

/* ── liquids (was models/liquids.mjs) ── */
const {createLiquidModels} = (() => {
/* Uniform-height water/lava editor samples, not a world fluid simulator.
   Height and side UV reference: acacia-rs/acacia@750f65749e88d5fd42f586b6a9dd9ac2ffbe08ed,
   blocks/fluid.rs and mesh/liquid/tesselate.rs (Java-look rules). No neighbour averaging,
   falling flow, biome tint, overlays or animation timing. Bedrock appearance still needs acceptance. */
const FACES=Object.freeze(['up','down','north','south','east','west']);
function createLiquidModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Liquid models require Three');
 function liquid(ids,label) {
  return function build(E) {
   if(!ids.includes(E?.cur))throw new Error('Unknown '+label+' object');
   const state=E.state??{};
   if(!state||typeof state!=='object'||Array.isArray(state))throw new Error('Invalid liquid state');
   const level=state.level??0;
   if(!Number.isInteger(level)||level<0||level>7)throw new Error('Invalid liquid preview level');
   const f=requireRoles(E,FACES,label),height=(8-level)/9,full=[0,0,16,16],side=[0,(1-height)*8,8,8];
   const faces=Object.fromEntries(FACES.map(face=>[face,f[face]]));
   composeShape(Three,E,p=>p.box([0,0,0],[16,height*16,16],faces,{up:full,down:full,north:side,south:side,east:side,west:side}));
  };
 }
 return [{id:'water',scale:1,mode:'volume',build:liquid(['water','flowing_water'],'water')},{id:'lava',scale:1,mode:'volume',emissiveRoles:[...FACES],build:liquid(['lava','flowing_lava'],'lava')}];
}
return {createLiquidModels};
})();

/* ── fire (was models/fire.mjs) ── */
const {createFireModels} = (() => {
/* Static fire specimen: explicit planes, full-sheet UV and independent texture variants.
   Layout remains a review candidate, not proof of Bedrock placement or animation timing. */
const PARTS=Object.freeze([
 ['inner',0,.05,0,Math.PI/8,0],['inner',0,-.05,0,-Math.PI/8,0],
 ['inner',.05,0,Math.PI/2,0,-Math.PI/8],['inner',-.05,0,Math.PI/2,0,Math.PI/8],
 ['edge',0,-.4994,0,0,0],['edge',0,.4994,0,0,0],
 ['edge',.4994,0,Math.PI/2,0,0],['edge',-.4994,0,Math.PI/2,0,0]
].map(part=>Object.freeze(part)));
const ROLES=Object.freeze({primary:'up',alternate:'down'});
function createFireModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Fire models require Three');
 function build(E) {
  if(!['fire','soul_fire'].includes(E?.cur))throw new Error('Unknown fire object');
  const state=E.state??{},variant=state.variant===undefined?'primary':state.variant;
  if(typeof state!=='object'||Array.isArray(state)||typeof variant!=='string'||!Object.hasOwn(ROLES,variant))throw new Error('Invalid fire variant');
  const bindings=E.bindings??E.faceMap,role=ROLES[variant],path=bindings?.[role];
  if(typeof path!=='string'||!path)throw new Error('Missing fire binding: '+role);
  if(!E.mats||!E.group||typeof E.group.add!=='function'||typeof Three.Group!=='function')throw new Error('Missing fire environment');
  const mat=Object.hasOwn(E.mats,path)?E.mats[path]:null;
  if(!mat||mat===E.hiddenMat)throw new Error('Missing fire material: '+path);
  const geometries=[],parts=[];
  try {
   for(const [kind,x,z,yaw,leanX,leanZ] of PARTS) {
    const geometry=new Three.PlaneGeometry(1,1.4);geometries.push(geometry);
    const mesh=new Three.Mesh(geometry,mat);mesh.rotation.set(0,yaw,0);
    if(kind==='inner') {
     const pivot=new Three.Group();mesh.position.set(0,.7,0);
     pivot.position.set(x,-.5,z);pivot.rotation.set(leanX,0,leanZ);pivot.add(mesh);parts.push(pivot);
    } else {mesh.position.set(x,.2,z);parts.push(mesh);}
   }
  } catch(error) {
   const errors=[error];
   for(const geometry of geometries)try{geometry.dispose();}catch(cleanup){errors.push(cleanup);}
   if(errors.length>1)throw new AggregateError(errors,'Fire geometry preparation failed');
   throw error;
  }
  mat.side=Three.DoubleSide;mat.needsUpdate=true;
  for(const part of parts)E.group.add(part);
 }
 return [{id:'fire',scale:1,mode:'volume',emissiveRoles:['up','down','north','south','east','west'],build}];
}
return {createFireModels};
})();

/* ── gels (was models/gels.mjs) ── */
const {createGelModels} = (() => {
/* Two-volume slime and honey previews; PNG alpha belongs to the shared material policy. */
const FACES=['up','down','north','south','east','west'],FULL=[0,0,16,16];
const all=value=>Object.fromEntries(FACES.map(face=>[face,value]));
function createGelModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Gel models require Three');
 function layered(id,roles,low,high,inside,shell) {
  return {id,scale:1,mode:'volume',build(E) {
   const f=requireRoles(E,roles,id),inner=inside(f),outer=all(f[shell]),cut=all([low,low,high,high]);
   composeShape(Three,E,p=>{
    p.box([low,low,low],[high,high,high],inner,cut);
    p.box([0,0,0],[16,16,16],outer,all(FULL));
   });
  }};
 }
 return [
  layered('slime',['up'],3,13,f=>all(f.up),'up'),
  layered('honey_block',['up','down','north'],1,15,f=>({up:f.up,down:f.down,north:f.north,south:f.north,east:f.north,west:f.north}),'down')
 ];
}
return {createGelModels};
})();

export {createCaveVineModels, createDripleafModels, createStrandModels, paleMossState, createMossModels, createAzaleaModels, createPottedAzaleaModels, createAquaticModels, createLiquidModels, createFireModels, createGelModels};
