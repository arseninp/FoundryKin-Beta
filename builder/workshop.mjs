/* builder/workshop.mjs — workshop, fixtures, fittings, metals, structures. Sources: workshop, fixtures, fittings, metals, structures. Map: docs/index.md */
import {composeShape, requireRoles} from './core.mjs';

/* ── workshop (was models/workshop.mjs) ── */
const {createWorkshopModels} = (() => {
/* Accepted FKDetails geometry: workshop models, cauldron, cocoa and daylight detectors. */
function autoUV(a,b) {
 return {north:[16-b[0],16-b[1],16-a[0],16-a[1]],south:[a[0],16-b[1],b[0],16-a[1]],east:[16-b[2],16-b[1],16-a[2],16-a[1]],west:[a[2],16-b[1],b[2],16-a[1]],up:[a[0],a[2],b[0],b[2]],down:[a[0],16-b[2],b[0],16-a[2]]};
}
function createWorkshopModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Workshop models require Three');
 function hopper(E) {
  const f=requireRoles(E,['down','north','up'],'hopper'),I=f.down,O=f.north,T=f.up;
  composeShape(Three,E,p=>{
   const box=(a,b,F)=>p.box(a,b,F,autoUV(a,b));
   box([0,10,0],[16,11,16],{up:I,down:I,north:O,south:O,east:O,west:O});
   for(const [a,b] of [[[0,11,0],[2,16,16]],[[14,11,0],[16,16,16]]])box(a,b,{up:T,north:O,south:O,east:O,west:O});
   for(const [a,b] of [[[2,11,0],[14,16,2]],[[2,11,14],[14,16,16]]])box(a,b,{up:T,north:O,south:O});
   box([4,4,4],[12,10,12],{down:I,north:O,south:O,east:O,west:O});
   box([6,0,6],[10,4,10],{down:I,north:O,south:O,east:O,west:O});
  });
 }
 function grindstone(E) {
  const f=requireRoles(E,['down','north','up','east'],'grindstone'),L=f.down,P=f.north,R=f.up,S=f.east;
  composeShape(Three,E,p=>{
   p.box([12,0,6],[14,7,10],{north:L,east:L,south:L,west:L,down:L},{north:[2,9,4,16],east:[10,16,6,9],south:[12,9,14,16],west:[6,9,10,16],down:[12,6,14,10]});
   p.box([2,0,6],[4,7,10],{north:L,east:L,south:L,west:L,down:L},{north:[12,9,14,16],east:[10,16,6,9],south:[2,9,4,16],west:[6,9,10,16],down:[2,6,4,10]});
   p.box([12,7,5],[14,13,11],{north:P,east:P,south:P,up:P,down:P},{north:[6,0,8,6],east:[0,0,6,6],south:[6,0,8,6],up:[8,0,10,6],down:[8,0,10,6]});
   p.box([2,7,5],[4,13,11],{north:P,south:P,west:P,up:P,down:P},{north:[6,0,8,6],south:[6,0,8,6],west:[0,0,6,6],up:[8,0,10,6],down:[8,0,10,6]});
   p.box([4,4,2],[12,16,14],{north:R,east:S,south:R,west:S,up:R,down:R},{north:[0,0,8,12],east:[0,0,12,12],south:[0,0,8,12],west:[0,0,12,12],up:[0,0,8,12],down:[0,0,8,12]});
  });
 }
 function frame(E) {
  const id=requireRoles(E,['up'],'item frame').up,F={north:id,south:id,east:id,west:id,up:id,down:id};
  composeShape(Three,E,p=>p.box([0,0,7.5],[16,16,8.5],F,{north:[0,0,16,16],south:[0,0,16,16],up:[0,0,16,1],down:[0,15,16,16],east:[0,0,1,16],west:[15,0,16,16]}));
 }
 function cauldron(E) {
  const lava=E?.cur==='lava_cauldron',content=E?.state?.content??(lava?'lava':'empty');
  if(!(lava?['empty','lava']:['empty','water','colored_water']).includes(content))throw new Error('Invalid cauldron content');
  const roles=['rim','bottom','wall','floor'];if(content!=='empty')roles.push(content);
  const f=requireRoles(E,roles,'cauldron');
  composeShape(Three,E,p=>{
   const box=(a,b,F)=>p.box(a,b,F,autoUV(a,b));
   const wall={north:f.wall,south:f.wall,east:f.wall,west:f.wall,up:f.rim,down:f.floor};
   for(const [a,b] of [[[0,3,0],[2,16,16]],[[14,3,0],[16,16,16]],[[2,3,0],[14,16,2]],[[2,3,14],[14,16,16]]])box(a,b,wall);
   box([2,3,2],[14,4,14],{up:f.floor,down:f.floor});
   const foot={north:f.wall,south:f.wall,east:f.wall,west:f.wall,down:f.bottom};
   for(const [a,b] of [[[0,0,0],[4,3,2]],[[0,0,2],[2,3,4]],[[12,0,0],[16,3,2]],[[14,0,2],[16,3,4]],[[0,0,14],[4,3,16]],[[0,0,12],[2,3,14]],[[12,0,14],[16,3,16]],[[14,0,12],[16,3,14]]])box(a,b,foot);
   if(content!=='empty')p.face(f[content],.75,.75,0,6/16,0,-Math.PI/2,0,[2,2,14,14],true);
  });
 }
 function cocoa(E) {
  const stage=E?.state?.stage??2;
  if(!Number.isInteger(stage)||stage<0||stage>2)throw new Error('Invalid cocoa stage');
  const id=requireRoles(E,['stage_'+stage],'cocoa')['stage_'+stage],w=4+2*stage,h=5+2*stage;
  const six={north:id,south:id,east:id,west:id,up:id,down:id},side=[15-w,4,15,4+h],top=[0,0,w-1,w-1];
  composeShape(Three,E,p=>{
   p.box([8-w/2,12-h,15-w],[8+w/2,12,15],six,{north:side,south:side,east:side,west:side,up:top,down:top});
   p.face(id,.25,.25,0,.375,.375,0,Math.PI/2,[16,0,12,4],true);
  });
 }
 function daylight(E) {
  const mode=E?.state?.mode??(E?.cur==='daylight_detector_inverted'?'inverted':'day');
  if(!['day','inverted'].includes(mode))throw new Error('Invalid daylight mode');
  const f=requireRoles(E,[mode,'bottom','side'],'daylight'),side=[0,10,16,16],top=[0,0,16,16];
  composeShape(Three,E,p=>p.box([0,0,0],[16,6,16],{up:f[mode],down:f.bottom,north:f.side,south:f.side,east:f.side,west:f.side},{up:top,down:top,north:side,south:side,east:side,west:side}));
 }
 return [{id:'hopper',scale:1,mode:'volume',build:hopper},{id:'grindstone',scale:1,mode:'volume',build:grindstone},{id:'frame',scale:1,mode:'volume',build:frame},{id:'cauldron',scale:1,mode:'volume',build:cauldron},{id:'cocoa',scale:1,mode:'volume',build:cocoa},{id:'daylight',scale:1,mode:'volume',build:daylight}];
}
return {createWorkshopModels};
})();

/* ── fixtures (was models/fixtures.mjs) ── */
const {createFixtureModels} = (() => {
/* Accepted fixture geometry; no catalog mutation or editing-slot dispatch. */
function createFixtureModels(Three) {
 if (!Three || typeof Three.BoxGeometry !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.Mesh !== 'function' || Three.DoubleSide === undefined) throw new Error('Fixture models require Three');
 function material(E,id) {
  const mat=E.mats[id];if(!mat||mat===E.hiddenMat)throw new Error('Missing fixture material: '+id);return mat;
 }
 function double(E,id){const mat=material(E,id);mat.side=Three.DoubleSide;mat.needsUpdate=true;return mat;}
 function box(E,w,h,d,x,y,z,ids){
  const g=new Three.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
   const X=p.getX(i)+x,Y=p.getY(i)+y,Z=p.getZ(i)+z,nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
   let u,v;
   if(Math.abs(nx)>.5){u=nx>0?.5-Z:Z+.5;v=Y+.5;}
   else if(Math.abs(nz)>.5){u=nz>0?X+.5:.5-X;v=Y+.5;}
   else{u=X+.5;v=ny>0?.5-Z:Z+.5;}
   uv.setXY(i,u,v);
  }
  const mesh=new Three.Mesh(g,ids.map(id=>material(E,id)));mesh.position.set(x,y,z);E.group.add(mesh);
 }
 function ubox(E,w,h,d,x,y,z,id,R){
  const g=new Three.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
   const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),lx=p.getX(i)/w+.5,ly=p.getY(i)/h+.5,lz=p.getZ(i)/d+.5;
   let f,a,b;
   if(nx>.5){f='east';a=1-lz;b=ly;}else if(nx<-.5){f='west';a=lz;b=ly;}
   else if(nz>.5){f='south';a=lx;b=ly;}else if(nz<-.5){f='north';a=1-lx;b=ly;}
   else if(ny>.5){f='up';a=lx;b=1-lz;}else{f='down';a=lx;b=lz;}
   const r=R[f]||R.up,k=r[4]||0,s=k?1-b:a,t=k===1?1-a:k===2?a:1-b;
   uv.setXY(i,(r[0]+s*(r[2]-r[0]))/16,1-(r[1]+t*(r[3]-r[1]))/16);
  }
  const mesh=new Three.Mesh(g,material(E,id));mesh.position.set(x,y,z);E.group.add(mesh);
 }
 function pane(E){const f=E.faceMap,e=f.edge||f.east,g=f.south;box(E,1,1,.125,0,0,0,[e,e,e,e,g,g]);}
 function candle(E){
  const id=E.faceMap.east,R={north:[0,8,2,14],south:[0,8,2,14],east:[0,8,2,14],west:[0,8,2,14],up:[0,6,2,8],down:[0,14,2,16]};
  ubox(E,.125,.375,.125,0,-.3125,0,id,R);
  const mat=double(E,id);
  for(const angle of [Math.PI/4,-Math.PI/4]){
   const g=new Three.PlaneGeometry(.0625,.0625),uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/16,.625+uv.getY(i)/16);
   const mesh=new Three.Mesh(g,mat);mesh.position.set(0,-.09375,0);mesh.rotation.y=angle;E.group.add(mesh);
  }
 }
 function brewing(E){
  if(typeof Three.Group!=='function')throw new Error('Brewing model requires Three.Group');
  const f=E.faceMap,S=f.north,B=f.down;
  ubox(E,.125,.875,.125,0,-.0625,0,S,{up:[7,7,9,9],down:[7,7,9,9],north:[7,2,9,16],south:[7,2,9,16],east:[7,2,9,16],west:[7,2,9,16]});
  ubox(E,.375,.125,.375,.25,-.4375,0,B,{up:[9,5,15,11],down:[9,5,15,11],north:[9,14,15,16],south:[9,14,15,16],west:[5,14,11,16],east:[5,14,11,16]});
  ubox(E,.375,.125,.375,-.25,-.4375,-.25,B,{up:[1,1,7,7],down:[1,1,7,7],north:[1,14,7,16],south:[1,14,7,16],west:[1,14,7,16],east:[1,14,7,16]});
  ubox(E,.375,.125,.375,-.25,-.4375,.25,B,{up:[1,9,7,15],down:[1,9,7,15],north:[1,14,7,16],south:[1,14,7,16],west:[9,14,15,16],east:[9,14,15,16]});
  const mat=double(E,S);
  for(const [x,angle,mirror] of [[.25,0,false],[-.275625,Math.PI/4,true],[-.275625,-Math.PI/4,true]]){
   const g=new Three.PlaneGeometry(.5,1),uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,mirror?1-.5*uv.getX(i):.5+.5*uv.getX(i),uv.getY(i));
   const mesh=new Three.Mesh(g,mat);mesh.position.set(x,0,0);const pivot=new Three.Group();pivot.rotation.y=angle;pivot.add(mesh);E.group.add(pivot);
  }
 }
 function bell(E){
  if(E?.cur!=='bell')throw new Error('Unknown bell object');
  const {sheet,beam,posts}=requireRoles(E,['sheet','beam','posts'],'bell');
  const uv=(w,h,d,u,v)=>({east:[u,v+d,u+d,v+d+h],north:[u+d,v+d,u+d+w,v+d+h],west:[u+d+w,v+d,u+2*d+w,v+d+h],south:[u+2*d+w,v+d,u+2*d+2*w,v+d+h],up:[u+d,v,u+d+w,v+d],down:[u+d+w,v,u+d+2*w,v+d]});
  composeShape(Three,E,p=>{
   const R={up:[0,0,2,4],down:[0,0,2,4],north:[0,1,2,16],south:[0,1,2,16],east:[0,1,4,16],west:[0,1,4,16]};
   for(const x of [-.4375,.4375])p.prism(.125,1,.25,x,0,0,posts,R,16);
   p.prism(.75,.125,.125,0,.375,0,beam,{up:[2,3,14,5],north:[2,2,14,4],south:[2,3,14,5]},16);
   p.prism(.375,.4375,.375,0,.09375,0,sheet,uv(6,7,6,0,0),32);
   p.prism(.5,.125,.5,0,-.1875,0,sheet,uv(8,2,8,0,13),32);
  });
 }
 return [{id:'bell',scale:1,mode:'volume',build:bell},{id:'pane',scale:1,mode:'volume',build:pane},{id:'candle',scale:1,mode:'volume',build:candle},{id:'brewing',scale:1,mode:'volume',build:brewing}];
}
return {createFixtureModels};
})();

/* ── fittings (was models/fittings.mjs) ── */
const {createFittingModels} = (() => {
/* Ladder, lectern, lever and shelves migrated from FKFixtures. Java template_shelf_body and lectern/lever models are geometry references. */
function createFittingModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Fitting models require Three');
 function ladder(E) {
  const id = requireRoles(E, ['up'], 'ladder').up;
  composeShape(Three, E, p => p.face(id, 1, 1, 0, 0, 7 / 16, 0, 0, null, true));
 }
 function lectern(E) {
  const f = requireRoles(E, ['up', 'down', 'north', 'south', 'east'], 'lectern'), B = f.east, S = f.south, F = f.north, D = f.down, T = f.up;
  composeShape(Three, E, p => {
   p.box([0, 0, 0], [16, 2, 16], {north: B, east: B, south: B, west: B, up: B, down: D}, {north: [0, 14, 16, 16], east: [0, 6, 16, 8], south: [0, 6, 16, 8], west: [0, 6, 16, 8], up: [0, 0, 16, 16, 180], down: [0, 0, 16, 16]});
   p.box([4, 2, 4], [12, 15, 12], {north: F, east: S, south: F, west: S}, {north: [0, 0, 8, 13], east: [2, 16, 15, 8, 90], south: [8, 3, 16, 16], west: [2, 8, 15, 16, 90]});
   p.tilted([8, 8, 8], -Math.PI / 8, q => q.box([.0125, 12, 3], [15.9875, 16, 16], {north: S, east: S, south: S, west: S, up: T, down: D}, {north: [0, 0, 16, 4], east: [0, 4, 13, 8], south: [0, 4, 16, 8], west: [0, 4, 13, 8], up: [0, 1, 16, 14, 180], down: [0, 0, 16, 13]}));
  });
 }
 function lever(E) {
  const f = requireRoles(E, ['east', 'up'], 'lever'), B = f.east, L = f.up;
  composeShape(Three, E, p => {
   p.box([5, -.02, 4], [11, 2.98, 12], {north: B, south: B, east: B, west: B, up: B, down: B}, {north: [5, 0, 11, 3], south: [5, 0, 11, 3], east: [4, 0, 12, 3], west: [4, 0, 12, 3], up: [5, 4, 11, 12], down: [5, 4, 11, 12]});
   p.tilted([8, 1, 8], -Math.PI / 4, q => q.box([7, 1, 7], [9, 11, 9], {north: L, south: L, east: L, west: L, up: L}, {north: [7, 6, 9, 16], south: [7, 6, 9, 16], east: [7, 6, 9, 16], west: [7, 6, 9, 16], up: [7, 6, 9, 8]}));
  });
 }
 /* The local half-turn presents the opening to the common view, identically on both screens. */
 function shelf(E) {
  const id = requireRoles(E, ['up'], 'shelf').up;
  composeShape(Three, E, p => p.turned(Math.PI, q => {
   q.box([0, 0, 13], [16, 16, 16], {east: id, south: id, west: id, up: id, down: id}, {east: [8, 0, 9.5, 8], south: [8, 0, 16, 8], west: [14.5, 0, 16, 8], up: [16, 5, 8, 3.5], down: [16, 6, 8, 4.5]});
   q.box([0, 0, 11], [16, 4, 13], {north: id, east: id, west: id, up: id, down: id}, {north: [0, 6, 8, 8], east: [1.5, 6, 2.5, 8], west: [5.5, 6, 6.5, 8], up: [8, 3.5, 16, 4.5], down: [16, 4.5, 8, 3.5]});
   q.box([0, 12, 11], [16, 16, 13], {north: id, east: id, west: id, up: id, down: id}, {north: [0, 0, 8, 2], east: [1.5, 0, 2.5, 2], west: [5.5, 0, 6.5, 2], up: [16, 6, 8, 5], down: [8, 5, 16, 6]});
   q.box([0, 4, 13], [16, 12, 13], {north: id}, {north: [0, 2, 8, 6]});
  }));
 }
 return [{id: 'ladder', scale: 1, mode: 'volume', build: ladder}, {id: 'lectern', scale: 1, mode: 'volume', build: lectern}, {id: 'lever', scale: 1, mode: 'volume', build: lever}, {id: 'shelf', scale: 1, mode: 'volume', build: shelf}];
}
return {createFittingModels};
})();

/* ── metals (was models/metals.mjs) ── */
const {createMetalModels} = (() => {
/* Accepted FKDetails geometry for metal bars, lightning rods, end rods and the heavy core. */
const Q=Math.PI/2;
const six=id=>({north:id,south:id,east:id,west:id,up:id,down:id});
const rects=(side,top,bottom)=>({north:side,south:side,east:side,west:side,up:top,down:bottom??top});
function createMetalModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Metal models require Three');
 function bars(E) {
  const f=requireRoles(E,['north','east'],'bars'),B=f.north,S=f.east;
  composeShape(Three,E,p=>{
   p.face(B,1,1,0,0,0,0,0,[0,0,16,16],true);
   p.face(S,.125,1,-.5,0,0,0,-Q,[7,0,9,16],true);
   p.face(S,.125,1,.5,0,0,0,Q,[7,0,9,16],true);
   p.face(S,1,.125,0,.49994,0,-Q,0,[7,0,9,16,90],true);
   p.face(S,1,.125,0,-.49994,0,Q,0,[7,0,9,16,90],true);
  });
 }
 function lightning(E) {
  const state=E?.state?.powered??'off';
  if(state!=='off'&&state!=='on')throw new Error('Invalid lightning rod power state');
  const f=requireRoles(E,['off','on'],'lightning rod'),id=f[state];
  composeShape(Three,E,p=>{
   p.box([6,12,6],[10,16,10],six(id),rects([0,0,4,4],[4,4,0,0],[0,0,4,4]));
   const faces=six(id);delete faces.up;
   p.box([7,0,7],[9,12,9],faces,rects([0,4,2,16],[0,4,2,6],[0,4,2,6]));
  });
 }
 function endRod(E) {
  const id=requireRoles(E,['up'],'end rod').up;
  composeShape(Three,E,p=>{
   p.box([6,0,6],[10,1,10],six(id),rects([2,6,6,7],[2,2,6,6],[6,6,2,2]));
   const faces=six(id);delete faces.down;
   p.box([7,1,7],[9,16,9],faces,rects([0,0,2,15],[2,0,4,2]));
  });
 }
 function core(E) {
  const id=requireRoles(E,['up'],'heavy core').up;
  composeShape(Three,E,p=>p.box([4,0,4],[12,8,12],six(id),rects([0,8,8,16],[0,0,8,8],[8,0,16,8])));
 }
 return [{id:'bars',scale:1,mode:'volume',build:bars},{id:'lightning_rod',scale:1,mode:'volume',build:lightning},{id:'end_rod',scale:1,mode:'volume',build:endRod},{id:'heavy_core',scale:1,mode:'volume',build:core}];
}
return {createMetalModels};
})();

/* ── structures (was models/structures.mjs) ── */
const {createStructureModels} = (() => {
/* Open structures and cages use Java JSON geometry references with Bedrock-owned materials. */
function cuboid(p,a,b,faces,overrides={}) {
 const uv={north:[16-b[0],16-b[1],16-a[0],16-a[1]],south:[a[0],16-b[1],b[0],16-a[1]],east:[16-b[2],16-b[1],16-a[2],16-a[1]],west:[a[2],16-b[1],b[2],16-a[1]],up:[a[0],a[2],b[0],b[2]],down:[a[0],16-b[2],b[0],16-a[2]]};
 p.box(a,b,faces,{...uv,...overrides});
}
function createStructureModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Structure models require Three');
 function composter(E) {
  const level=E?.state?.level===undefined?0:E.state.level;
  if(!Number.isInteger(level)||level<0||level>8)throw new Error('Invalid composter level');
  const f=requireRoles(E,['rim','bottom','side','compost','ready'],'composter'),wall={up:f.rim,north:f.side,south:f.side,east:f.side,west:f.side};
  composeShape(Three,E,p=>{
   cuboid(p,[0,0,0],[16,2,16],{up:f.bottom,down:f.bottom});
   cuboid(p,[0,0,0],[2,16,16],wall);
   cuboid(p,[14,0,0],[16,16,16],wall);
   cuboid(p,[2,0,0],[14,16,2],{up:f.rim,north:f.side,south:f.side});
   cuboid(p,[2,0,14],[14,16,16],{up:f.rim,north:f.side,south:f.side});
   if(level)cuboid(p,[2,0,2],[14,Math.min(1+2*level,15),14],{up:level===8?f.ready:f.compost});
  });
 }
 function scaffolding(E) {
  const bottom=E?.state?.bottom===undefined?false:E.state.bottom;
  if(typeof bottom!=='boolean')throw new Error('Invalid scaffolding bottom state');
  const f=requireRoles(E,['up','down','north'],'scaffolding'),side=f.north,foot=f.down;
  composeShape(Three,E,p=>{
   const platform=y=>cuboid(p,[0,y-.01,0],[16,y,16],{up:f.up,down:f.up},{down:[0,16,16,0]});
   const rim=y=>{
    cuboid(p,[2,y,0],[14,y+2,2],{north:side,south:side,down:foot},{north:[2,0,14,2],south:[2,2,14,4]});
    cuboid(p,[2,y,14],[14,y+2,16],{north:side,south:side,down:foot},{north:[14,0,2,2],south:[2,0,14,2]});
    cuboid(p,[14,y,2],[16,y+2,14],{east:side,west:side,down:foot},{east:[14,0,2,2],west:[14,2,2,4]});
    cuboid(p,[0,y,2],[2,y+2,14],{east:side,west:side,down:foot},{east:[2,0,14,2],west:[14,0,2,2]});
   };
   platform(16);
   for(const [x,z] of [[0,0],[0,14],[14,14],[14,0]])cuboid(p,[x,0,z],[x+2,16,z+2],{north:side,east:side,south:side,west:side,down:foot});
   rim(14);
   if(bottom){platform(2);rim(0);}
  });
 }
 function cage(E) {
  if(!E||!['mob_spawner','trial_spawner','vault'].includes(E.cur))throw new Error('Unknown cage object');
  const names=['up','down','north','south','east','west'],bindings=E.bindings??E.faceMap,variant=E.state?.variant===undefined?0:E.state.variant;
  const count=bindings?Object.keys(bindings).filter(role=>/^variant_\d+_up$/.test(role)).length:0;
  if(!count||!Number.isInteger(variant)||variant<0||variant>=count||!Array.from({length:count},(_,i)=>bindings['variant_'+i+'_up']).every(path=>typeof path==='string'&&path))throw new Error('Invalid cage variant');
  const roles=names.map(face=>'variant_'+variant+'_'+face),parts=requireRoles(E,roles,'cage'),faces=Object.fromEntries(names.map((face,index)=>[face,parts[roles[index]]])),f=faces;
  const floor=E.cur==='vault'?3:0,q=Math.PI/2,low=(.002-8)/16,high=(15.998-8)/16,width=15.996/16,height=(15.996-floor)/16,y=floor/32,side=[16,0,0,16-floor];
  composeShape(Three,E,p=>{
   cuboid(p,[0,0,0],[16,16,16],faces);
   p.face(f.north,width,height,0,y,low,0,0,side);
   p.face(f.south,width,height,0,y,high,0,Math.PI,side);
   p.face(f.east,width,height,high,y,0,0,-q,side);
   p.face(f.west,width,height,low,y,0,0,q,side);
   p.face(f.up,width,width,0,high,0,q,0,[0,16,16,0]);
   p.face(f.down,width,width,0,(floor+.002-8)/16,0,-q,0,floor?[16,16,0,0]:[0,16,16,0]);
  });
 }
 return [{id:'composter',scale:1,mode:'volume',build:composter},{id:'scaffolding',scale:1,mode:'volume',build:scaffolding},{id:'cage',scale:1,mode:'volume',build:cage}];
}
return {createStructureModels};
})();

export {createWorkshopModels, createFixtureModels, createFittingModels, createMetalModels, createStructureModels};
