/* builder/creatures.mjs — heads, statues, ghast, amethyst, sculk. Sources: piglin-head, dragon-head, skulls, copper-golem-statue, dried-ghast, amethyst, sculk. Map: docs/index.md */
import {composeShape, requireRoles, createPlanarModels} from './core.mjs';

/* ── piglin-head (was models/piglin-head.mjs) ── */
const {buildPiglinHead} = (() => {
/* Detached adult head from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d
   resource_pack/models/entity/piglin.geo.json. Coordinates below subtract the head's Y=24.
   Cubes use their declared sizes without shrink adjustments.
   No body, baby variant, ear animation or wall mounting. */
function buildPiglinHead(Three,E,sheet,rotation) {
 if(typeof Three.Group!=='function'||!E.group||typeof E.group.add!=='function')throw new Error('Missing piglin head environment');
 const root=new Three.Group();
 root.position.y=-.5;root.rotation.y=-rotation*Math.PI/8;
 function cube(target,origin,size,uv,pivot=[0,0,0]) {
  const [w,h,d]=size,[u,v]=uv;
  const rects={east:[u+2*d+w,v+d,u+d+w,v+d+h],west:[u+d,v+d,u,v+d+h],north:[u+d+w,v+d,u+d,v+d+h],south:[u+2*d+2*w,v+d,u+2*d+w,v+d+h],up:[u+d,v+d,u+d+w,v],down:[u+d+w,v,u+d+2*w,v+d]};
  composeShape(Three,{...E,group:target},p=>p.prism(w/16,h/16,d/16,(origin[0]+w/2-pivot[0])/16,(origin[1]+h/2-pivot[1])/16,(origin[2]+d/2-pivot[2])/16,sheet,rects,64));
 }
 try {
  cube(root,[-5,0,-4],[10,8,8],[0,0]);
  cube(root,[-2,0,-5],[4,4,1],[31,1]);
  cube(root,[2,0,-5],[1,2,1],[2,4]);
  cube(root,[-3,0,-5],[1,2,1],[2,0]);
  for(const [pivot,angle,origin,uv] of [
   [[5,6,0],30,[4,1,-2],[51,6]],
   [[-5,6,0],-30,[-5,1,-2],[39,6]]
  ]) {
   const ear=new Three.Group();
   ear.position.set(pivot[0]/16,pivot[1]/16,pivot[2]/16);ear.rotation.z=angle*Math.PI/180;
   root.add(ear);cube(ear,origin,[1,5,4],uv,pivot);
  }
  E.group.add(root);
 }catch(error) {
  const errors=[error],geometries=new Set();
  try{if(root.parent)root.parent.remove(root);}catch(cleanup){errors.push(cleanup);}
  function visit(node){if(node.geometry)geometries.add(node.geometry);for(const child of node.children??[])visit(child);}
  try{visit(root);}catch(cleanup){errors.push(cleanup);}
  for(const geometry of geometries)try{if(typeof geometry.dispose==='function')geometry.dispose();}catch(cleanup){errors.push(cleanup);}
  if(errors.length>1)throw new AggregateError(errors,'Piglin head build and cleanup failed');
  throw error;
 }
}
return {buildPiglinHead};
})();

/* ── dragon-head (was models/dragon-head.mjs) ── */
const {buildDragonHead} = (() => {
/* Head/jaw subset of Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d
   resource_pack/models/entity/ender_dragon.geo.json. Uses the shared 256x256 sheet directly.
   Reference head pivot becomes the local origin; native dimensions are retained in 1/16 units.
   Static closed-jaw candidate only. No body, animation, entity importer or new texture is included.
   Bedrock block placement/scale and actual PNG/WebGL appearance still require acceptance. */
const HEAD_PIVOT=[0,24,0],JAW_PIVOT=[0,20,-8];
const HEAD=[
 [[-6,20,-24],[12,5,16],[176,44]],
 [[-8,16,-10],[16,16,16],[112,30]],
 [[-5,32,-4],[2,4,6],[0,0],true],
 [[-5,25,-22],[2,2,4],[112,0],true],
 [[3,32,-4],[2,4,6],[0,0]],
 [[3,25,-22],[2,2,4],[112,0]]
];
const JAW=[[-6,16,-24],[12,4,16],[176,65]];
function buildDragonHead(Three,E,sheet,rotation=0) {
 if(!Three||typeof Three.Group!=='function'||!E?.group||typeof E.group.add!=='function')throw new Error('Missing dragon head environment');
 if(!Number.isInteger(rotation)||rotation<0||rotation>15)throw new Error('Invalid dragon head rotation');
 const root=new Three.Group();root.name='head';root.rotation.y=-rotation*Math.PI/8;
 function cube(target,[origin,size,uv,mirror=false],pivot) {
  const [w,h,d]=size,[u,v]=uv;
  let rects={east:[u+2*d+w,v+d,u+d+w,v+d+h],west:[u+d,v+d,u,v+d+h],north:[u+d+w,v+d,u+d,v+d+h],south:[u+2*d+2*w,v+d,u+2*d+w,v+d+h],up:[u+d,v+d,u+d+w,v],down:[u+d+w,v,u+d+2*w,v+d]};
  if(mirror) {
   const reflected={...rects,east:rects.west,west:rects.east};
   rects=Object.fromEntries(Object.entries(reflected).map(([face,r])=>[face,[r[2],r[1],r[0],r[3]]]));
  }
  composeShape(Three,{...E,group:target},p=>p.prism(w/16,h/16,d/16,(origin[0]+w/2-pivot[0])/16,(origin[1]+h/2-pivot[1])/16,(origin[2]+d/2-pivot[2])/16,sheet,rects,256));
 }
 try {
  for(const data of HEAD)cube(root,data,HEAD_PIVOT);
  const jaw=new Three.Group();jaw.name='jaw';
  jaw.position.set((JAW_PIVOT[0]-HEAD_PIVOT[0])/16,(JAW_PIVOT[1]-HEAD_PIVOT[1])/16,(JAW_PIVOT[2]-HEAD_PIVOT[2])/16);
  root.add(jaw);cube(jaw,JAW,JAW_PIVOT);E.group.add(root);
 }catch(error) {
  const errors=[error],geometries=new Set();
  try{if(root.parent)root.parent.remove(root);}catch(cleanup){errors.push(cleanup);}
  function visit(node){if(node.geometry)geometries.add(node.geometry);for(const child of node.children??[])visit(child);}
  try{visit(root);}catch(cleanup){errors.push(cleanup);}
  for(const geometry of geometries)try{if(typeof geometry.dispose==='function')geometry.dispose();}catch(cleanup){errors.push(cleanup);}
  if(errors.length>1)throw new AggregateError(errors,'Dragon head build and cleanup failed');
  throw error;
 }
}
return {buildDragonHead};
})();

/* ── skulls (was models/skulls.mjs) ── */
const {createSkullModels} = (() => {
/* Head cube/UV from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d:
   resource_pack/models/entity/{skeleton,wither_skeleton,creeper,zombie,ender_dragon,humanoid.custom}.geo.json.
   Detached floor head candidates; no entity body, charged layer, baby variant, wall mounting or animation.
   Player: 64x64 head UV [0,0] plus hat UV [32,0], inflate 0.5 px; other head layers stay unchanged.
   The four cube heads use doubled UV Y for 64x32 sheets; piglin uses 64x64 and dragon 256x256. */
const IDS=new Set(['skeleton_skull','wither_skeleton_skull','creeper_head','zombie_head','piglin_head','dragon_head','player_head']);
const UV=Object.freeze({east:[24,16,16,32],west:[8,16,0,32],north:[16,16,8,32],south:[32,16,24,32],up:[8,16,16,0],down:[16,0,24,16]});
const PLAYER_UV=Object.freeze({east:[24,8,16,16],west:[8,8,0,16],north:[16,8,8,16],south:[32,8,24,16],up:[8,8,16,0],down:[16,0,24,8]});
const PLAYER_HAT_UV=Object.freeze(Object.fromEntries(Object.entries(PLAYER_UV).map(([face,r])=>[face,[r[0]+32,r[1],r[2]+32,r[3]]])));
function createSkullModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Skull models require Three');
 function build(E) {
  if(!IDS.has(E?.cur))throw new Error('Unknown skull object');
  const state=E.state??{};
  if(!state||typeof state!=='object'||Array.isArray(state))throw new Error('Invalid skull state');
  const rotation=state.rotation??0,mounting=state.mounting??'standing';
  if(!Number.isInteger(rotation)||rotation<0||rotation>15)throw new Error('Invalid skull rotation');
  if(mounting!=='standing')throw new Error('Unsupported skull mounting');
  const sheet=requireRoles(E,['sheet'],'skull').sheet;
  if(E.cur==='piglin_head')return buildPiglinHead(Three,E,sheet,rotation);
  if(E.cur==='dragon_head')return buildDragonHead(Three,E,sheet,rotation);
  if(E.cur==='player_head') {
   composeShape(Three,E,p=>p.turned(-rotation*Math.PI/8,q=>{
    q.prism(.5,.5,.5,0,-.25,0,sheet,PLAYER_UV,64);
    q.prism(9/16,9/16,9/16,0,-.25,0,sheet,PLAYER_HAT_UV,64);
   }));
   return;
  }
  composeShape(Three,E,p=>p.turned(-rotation*Math.PI/8,q=>q.prism(.5,.5,.5,0,-.25,0,sheet,UV,64)));
 }
 return [{id:'skull',scale:1.4,mode:'volume',build}];
}
return {createSkullModels};
})();

/* ── copper-golem-statue (was models/copper-golem-statue.mjs) ── */
const {createCopperGolemStatueModels} = (() => {
/* Static statue poses from Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d:
   resource_pack/models/entity/copper_golem{,_sitting,_running,_star}.geo.json.
   Cube data is [origin,size,uv,outer-to-inner pivot/rotation chain].
   Cubes use their declared sizes without shrink adjustments.
   No mob animation, held items, flower layer or entity behaviour is included. */
const ID=/^(?:waxed_)?(?:(?:exposed|weathered|oxidized)_)?copper_golem_statue$/;
const FACING=Object.freeze({north:0,east:-Math.PI/2,south:Math.PI,west:Math.PI/2});
const POSES=Object.freeze({
 standing:[
  [[-4,5,-3],[8,6,6],[0,15]],
  [[-4,11,-5],[8,5,10],[0,0]],
  [[-1,10,-6],[2,3,2],[56,0]],
  [[-1,16,-1],[2,4,2],[37,8]],
  [[-2,20,-2],[4,4,4],[37,0]],
  [[-7,2,-2],[3,10,4],[36,16]],
  [[4,2,-2],[3,10,4],[50,16]],
  [[-3.9,0,-1.99],[4,5,4],[0,27]],
  [[-0.1,0,-2],[4,5,4],[16,27]]
 ],
 sitting:[
  [[-3,6,-2.2],[6,1,6],[3,19]],
  [[-4,0,-1.2],[8,6,6],[0,15]],
  [[-4,1,-4.2],[8,6,3],[3,18],[[[0,4,-2],[0,0,-180]]]],
  [[-1,12,-1.175],[2,4,2],[37,8]],
  [[-2,16,-2.175],[4,4,4],[37,0]],
  [[-4,7,-5.2],[8,5,10],[0,0]],
  [[-1,6,-6.2],[2,3,2],[56,0]],
  [[-7.075,-0.516,-1.3518],[3,10,4],[36,16],[[[-4,8.6,0.525],[25,0,0]],[[-4,8.51073,0.6448],[-60,0,0]]]],
  [[4.075,-0.35426,-1.35548],[3,10,4],[50,16],[[[4,8.6,0.625],[25,0,0]],[[4,8.60145,0.54417],[-60,0,0]]]],
  [[-4.05,-1.975,-1],[4,5,4],[0,27],[[[-2.05,4,-1],[-90,0,0]]]],
  [[0.05,-1.975,-1],[4,5,4],[16,27],[[[2.05,4,-1],[-90,0,0]]]]
 ],
 running:[
  [[-4,4.8,-3],[8,6,6],[0,15],[[[0,4.8,0.5],[6.92217,4.59656,-3.86389]]]],
  [[-4.3,10.6,-7],[8,5,10],[0,0]],
  [[-1.3,9.6,-8],[2,3,2],[56,0]],
  [[-1.3,15.6,-3],[2,4,2],[37,8]],
  [[-2.3,19.6,-4],[4,4,4],[37,0]],
  [[-7.4,2,-3],[3,10,4],[36,16],[[[-4.4,11,-1],[57.5,0,0]]]],
  [[3.6,2,-2],[3,10,4],[50,16],[[[3.6,11,0],[-50,0,0]]]],
  [[-3.9,0,-1.99],[4,5,4],[0,27],[[[-2,5,-0.9],[-50,0,0]]]],
  [[-0.1,0,-2],[4,5,4],[16,27],[[[2,5,0],[45,0,0]]]]
 ],
 star:[
  [[-4,5,-3],[8,6,6],[0,15]],
  [[-4,11,-5],[8,5,10],[0,0]],
  [[-1,10,-6],[2,3,2],[56,0]],
  [[-1,16,-1],[2,4,2],[37,8]],
  [[-2,20,-2],[4,4,4],[37,0]],
  [[-4.5,5,-2],[3,10,4],[36,16],[[[-3,10,0],[0,0,110]]]],
  [[1.5,5,-2],[3,10,4],[50,16],[[[3,10,0],[0,0,-110]]]],
  [[-4.65,0.5,-1.99],[4,5,4],[0,27],[[[-2.65,3,0.01],[0,0,15]]]],
  [[0.65,0.5,-2],[4,5,4],[16,27],[[[2.65,3,0],[0,0,-15]]]]
 ]
});
function createCopperGolemStatueModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Copper golem statue models require Three');
 function build(E) {
  if(typeof E?.cur!=='string'||!ID.test(E.cur))throw new Error('Unknown copper golem statue object');
  const state=E.state??{};
  if(!state||typeof state!=='object'||Array.isArray(state))throw new Error('Invalid statue state');
  const pose=state.pose??'standing',facing=state.facing??'north';
  if(typeof pose!=='string'||!Object.hasOwn(POSES,pose))throw new Error('Invalid statue pose');
  if(typeof facing!=='string'||!Object.hasOwn(FACING,facing))throw new Error('Invalid statue facing');
  if(typeof Three.Group!=='function'||!E.group||typeof E.group.add!=='function')throw new Error('Missing statue environment');
  const sheet=requireRoles(E,['sheet'],'copper golem statue').sheet,root=new Three.Group();
  root.position.y=-.5;root.rotation.y=FACING[facing];
  try {
   for(const [origin,size,uv,chain=[]] of POSES[pose]) {
    let target=root,pivot=[0,0,0];
    for(const [next,rotation] of chain) {
     const group=new Three.Group();
     group.position.set((next[0]-pivot[0])/16,(next[1]-pivot[1])/16,(next[2]-pivot[2])/16);
     group.rotation.set(-rotation[0]*Math.PI/180,rotation[1]*Math.PI/180,-rotation[2]*Math.PI/180,'ZYX');
     target.add(group);target=group;pivot=next;
    }
    const [w,h,d]=size,[u,v]=uv;
    const rects={east:[u+2*d+w,v+d,u+d+w,v+d+h],west:[u+d,v+d,u,v+d+h],north:[u+d+w,v+d,u+d,v+d+h],south:[u+2*d+2*w,v+d,u+2*d+w,v+d+h],up:[u+d,v+d,u+d+w,v],down:[u+d+w,v,u+d+2*w,v+d]};
    composeShape(Three,{...E,group:target},p=>p.prism(w/16,h/16,d/16,(origin[0]+w/2-pivot[0])/16,(origin[1]+h/2-pivot[1])/16,(origin[2]+d/2-pivot[2])/16,sheet,rects,64));
   }
   E.group.add(root);
  }catch(error) {
   const errors=[error],geometries=new Set();
   try{if(root.parent)root.parent.remove(root);}catch(cleanup){errors.push(cleanup);}
   function visit(node){if(node.geometry)geometries.add(node.geometry);for(const child of node.children??[])visit(child);}
   try{visit(root);}catch(cleanup){errors.push(cleanup);}
   for(const geometry of geometries)try{if(typeof geometry.dispose==='function')geometry.dispose();}catch(cleanup){errors.push(cleanup);}
   if(errors.length>1)throw new AggregateError(errors,'Statue build and cleanup failed');
   throw error;
  }
 }
 return [{id:'copper_golem_statue',scale:1.4,mode:'volume',build}];
}
return {createCopperGolemStatueModels};
})();

/* ── dried-ghast (was models/dried-ghast.mjs) ── */
const {createDriedGhastModels} = (() => {
/* Accepted FKDetails dried ghast: body opposite the tentacles; stage is independent of the edited PNG. */
const FACES=['up','down','north','south','east','west','tent'];
function createDriedGhastModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Dried ghast models require Three');
 function build(E) {
  const stage=E?.state?.stage??0;
  if(!Number.isInteger(stage)||stage<0||stage>3)throw new Error('Invalid dried ghast stage');
  const roles=FACES.map(face=>'stage_'+stage+'_'+face),bindings=requireRoles(E,roles,'dried ghast'),f=Object.fromEntries(FACES.map((face,i)=>[face,bindings[roles[i]]]));
  const T=f.tent,six={north:T,south:T,east:T,west:T,up:T,down:T};
  composeShape(Three,E,p=>{
   p.box([3,0,3],[13,10,13],{north:f.south,east:f.west,south:f.north,west:f.east,up:f.up,down:f.down},{north:[0,0,10,10],east:[0,0,10,10],south:[0,0,10,10],west:[0,0,10,10],up:[0,0,10,10],down:[0,10,10,0]});
   p.box([0,0,5],[3,1,7],six,{north:[1,1.5,2.5,2],east:[0,1.5,1,2],south:[3.5,1.5,5,2],west:[2.5,1.5,3.5,2],up:[2.5,1.5,1.5,0,90],down:[2.5,1.5,3.5,0,90]});
   p.box([0,0,9],[3,1,11],six,{north:[1,3.5,2.5,4],east:[0,3.5,1,4],south:[3.5,3.5,5,4],west:[2.5,3.5,3.5,4],up:[2.5,3.5,1.5,2,90],down:[2.5,3.5,3.5,2,90]});
   p.box([13,0,5],[16,1,7],six,{north:[2.5,7.5,1,8],east:[3.5,7.5,2.5,8],south:[5,7.5,3.5,8],west:[1,7.5,0,8],up:[2.5,6,1.5,7.5,90],down:[2.5,6,3.5,7.5,90]});
   p.box([13,0,9],[16,1,11],six,{north:[2.5,5.5,1,6],east:[3.5,5.5,2.5,6],south:[5,5.5,3.5,6],west:[1,5.5,0,6],up:[2.5,4,1.5,5.5,90],down:[2.5,4,3.5,5.5,90]});
   p.box([9,0,13],[11,1,16],six,{north:[6,2.5,5,3],east:[7.5,2.5,6,3],south:[8.5,2.5,7.5,3],west:[10,2.5,8.5,3],up:[6,2.5,7.5,1.5,90],down:[7.5,1.5,9,2.5,270]});
   p.box([5,0,13],[7,1,16],six,{north:[6,1,5,1.5],east:[7.5,1,6,1.5],south:[8.5,1,7.5,1.5],west:[10,1,8.5,1.5],up:[6,1,7.5,0,90],down:[7.5,0,9,1,270]});
  });
 }
 return [{id:'dried_ghast',scale:1,mode:'volume',build}];
}
return {createDriedGhastModels};
})();

/* ── amethyst (was models/amethyst.mjs) ── */
const {createAmethystModels} = (() => {
/* One centered amethyst stage. Full PNG UVs preserve its authored alpha silhouette. */
const IDS=new Set(['small_amethyst_bud','medium_amethyst_bud','large_amethyst_bud','amethyst_cluster']);
function createAmethystModels(Three) {
 const cross=createPlanarModels(Three).find(model=>model.id==='cross');
 return [{id:'amethyst',scale:1,mode:'volume',build(environment){
  if(!environment||!IDS.has(environment.cur))throw new Error('Unknown amethyst stage');
  const path=environment.bindings&&Object.hasOwn(environment.bindings,'crystal')?environment.bindings.crystal:environment.faceMap?.up;
  if(typeof path!=='string'||!path)throw new Error('Missing amethyst crystal binding');
  return cross.build({...environment,faceMap:{up:path}});
 }}];
}
return {createAmethystModels};
})();

/* ── sculk (was models/sculk.mjs) ── */
const {createSculkModels} = (() => {
/* Accepted FKSculk sensors, shrieker and inset cactus; catalyst uses explicit bloom materials. */
const Q=Math.PI/2,FULL=[0,0,16,16];
const six=(up,down,side)=>({north:side,south:side,east:side,west:side,up,down});
const rects=side=>({north:side,south:side,east:side,west:side,up:FULL,down:FULL});
function flag(E,key) {
 const value=E?.state?.[key]??false;
 if(typeof value!=='boolean')throw new Error('Invalid sculk state: '+key);return value;
}
function createSculkModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Sculk models require Three');
 function sensor(E) {
  if(!['sculk_sensor','calibrated_sculk_sensor'].includes(E?.cur))throw new Error('Unknown sensor object');
  const active=flag(E,'active'),cal=E.cur==='calibrated_sculk_sensor',roles=['top','bottom','side',active?'tendril_on':'tendril_off'];
  if(cal)roles.push('input','amethyst');
  const f=requireRoles(E,roles,'sculk sensor'),t=f[active?'tendril_on':'tendril_off'];
  composeShape(Three,E,p=>{
   p.box([0,0,0],[16,8,16],{up:f.top,down:f.bottom,north:f.side,south:cal?f.input:f.side,east:f.side,west:f.side},rects([0,8,16,16]));
   for(const [x,z] of [[-5,-5],[5,-5],[5,5],[-5,5]])p.face(t,.5,.5,x/16,.25,z/16,0,Math.PI+(x*z>0?Math.PI/4:-Math.PI/4),x>0?[12,8,4,16]:[4,8,12,16],true);
   if(cal)for(const angle of [Math.PI/4,-Math.PI/4])p.face(f.amethyst,Math.SQRT2,.75,0,.375,0,0,angle,[0,4,16,16],true);
  });
 }
 function shrieker(E) {
  const summon=flag(E,'can_summon'),f=requireRoles(E,['top','bottom','side',summon?'inner_summon':'inner'],'sculk shrieker');
  composeShape(Three,E,p=>{
   p.box([0,0,0],[16,8,16],six(f[summon?'inner_summon':'inner'],f.bottom,f.side),rects([0,8,16,16]));
   const rim=[1,1,15,8];
   p.face(f.side,14/16,7/16,0,7/32,-7/16,0,Math.PI,rim,true);
   p.face(f.side,14/16,7/16,0,7/32,7/16,0,0,rim,true);
   p.face(f.side,14/16,7/16,7/16,7/32,0,0,Q,rim,true);
   p.face(f.side,14/16,7/16,-7/16,7/32,0,0,-Q,rim,true);
   p.face(f.top,14/16,14/16,0,7/16,0,-Q,0,[1,1,15,15],true);
  });
 }
 function catalyst(E) {
  const bloom=flag(E,'bloom'),f=requireRoles(E,['bottom',bloom?'top_bloom':'top',bloom?'side_bloom':'side'],'sculk catalyst');
  composeShape(Three,E,p=>p.box([0,0,0],[16,16,16],six(f[bloom?'top_bloom':'top'],f.bottom,f[bloom?'side_bloom':'side']),rects(FULL)));
 }
 function cactus(E) {
  const f=requireRoles(E,['up','down','north','south','east','west'],'cactus');
  composeShape(Three,E,p=>{
   p.face(f.up,1,1,0,.5,0,-Q,0);p.face(f.down,1,1,0,-.5,0,Q,0);
   p.face(f.north,1,1,0,0,-7/16,0,Math.PI);p.face(f.south,1,1,0,0,7/16,0,0);
   p.face(f.east,1,1,7/16,0,0,0,Q);p.face(f.west,1,1,-7/16,0,0,0,-Q);
  });
 }
 return [{id:'sculk_sensor',scale:1,mode:'volume',build:sensor},{id:'sculk_shrieker',scale:1,mode:'volume',build:shrieker},{id:'sculk_catalyst',scale:1,mode:'volume',build:catalyst},{id:'cactus',scale:1,mode:'volume',build:cactus}];
}
return {createSculkModels};
})();

export {buildPiglinHead, buildDragonHead, createSkullModels, createCopperGolemStatueModels, createDriedGhastModels, createAmethystModels, createSculkModels};
