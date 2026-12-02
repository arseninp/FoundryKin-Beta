/* builder/furniture.mjs — chests, beds, doors, signs, banners. Sources: barrel, chests, shulker-boxes, beds, doors, signs, banners. Map: docs/index.md */
import {composeShape, requireRoles} from './core.mjs';

/* ── barrel (was models/barrel.mjs) ── */
const {createBarrelModels} = (() => {
/* Accepted barrel presentation: top comes from the source north face, not the edited PNG. */
function createBarrelModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Barrel models require Three');
 function build(E) {
  const open=E?.state?.open??false;
  if(typeof open!=='boolean')throw new Error('Invalid barrel open state');
  const f=requireRoles(E,['bottom','side',open?'top_open':'top_closed'],'barrel'),full=[0,0,16,16];
  composeShape(Three,E,p=>p.box([0,0,0],[16,16,16],{up:f[open?'top_open':'top_closed'],down:f.bottom,north:f.side,south:f.side,east:f.side,west:f.side},{up:full,down:full,north:full,south:full,east:full,west:full}));
 }
 return [{id:'barrel',scale:1,mode:'volume',build}];
}
return {createBarrelModels};
})();

/* ── chests (was models/chests.mjs) ── */
const {createChestModels} = (() => {
/* Single/double chest geometry reference: acacia-rs/acacia@750f657, entity/block_models.json and bake.rs.
   Static lid poses are preview candidates, not Mojang animation data or Bedrock PNG/UV acceptance. */
const COPPER=/^(?:waxed_)?(?:(?:exposed|weathered|oxidized)_)?copper_chest$/;
function createChestModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Chest models require Three');
 function build(E) {
  if(!['chest','trapped_chest','ender_chest'].includes(E?.cur)&&!(typeof E?.cur==='string'&&COPPER.test(E.cur)))throw new Error('Unknown chest object');
  const state=E.state??{};
  if(!state||typeof state!=='object'||Array.isArray(state))throw new Error('Invalid chest state');
  const double=state.double??false,open=state.open??false;
  if(typeof double!=='boolean')throw new Error('Invalid chest double state');
  if(typeof open!=='boolean')throw new Error('Invalid chest open state');
  if(double&&E.cur==='ender_chest')throw new Error('Ender chest has no double form');
  const role=double?'double_sheet':'sheet',sheet=requireRoles(E,[role],'chest')[role],width=double?30:14,left=double?-15:-7,atlasWidth=double?128:64;
  composeShape(Three,E,p=>{
   function box(q,origin,size,uv) {
    const [w,h,d]=size,[u,v]=uv;
    /* Convert reference UV corners to the existing prism painter; double sheets are 128x64. */
    const raw={east:[u+2*d+w,v+d,u+d+w,v+d+h],west:[u+d,v+d,u,v+d+h],north:[u+d+w,v+d,u+d,v+d+h],south:[u+2*d+2*w,v+d,u+2*d+w,v+d+h],up:[u+d,v+d,u+d+w,v],down:[u+d+w,v,u+d+2*w,v+d]};
    const rects=Object.fromEntries(Object.entries(raw).map(([face,[u0,v0,u1,v1]])=>[face,[u0*64/atlasWidth,v0,u1*64/atlasWidth,v1]]));
    q.prism(w/16,h/16,d/16,(origin[0]+w/2)/16,(origin[1]+h/2)/16-.5,(origin[2]+d/2)/16,sheet,rects,64);
   }
   function lid(q) {
    box(q,[left,9,-7],[width,5,14],[0,0]);
    box(q,[-1,7,-8],[2,4,1],[0,0]);
   }
   function draw(q) {
    box(q,[left,0,-7],[width,10,14],[0,19]);
    /* Rear lid edge: x=0, y=9, z=7 in reference model units. */
    if(open)q.tilted([8,9,15],Math.PI/2,lid);else lid(q);
   }
   draw(p);
  });
 }
 return [{id:'chest',scale:1,mode:'volume',build}];
}
return {createChestModels};
})();

/* ── shulker-boxes (was models/shulker-boxes.mjs) ── */
const {createShulkerBoxModels} = (() => {
/* Shell: Mojang/bedrock-samples@46ba6ea985fb5a92d79a9419198f10dda14c199d,
   resource_pack/models/entity/shulker.geo.json; the entity head is excluded.
   Static open pose is a Java block-renderer reference: Blackjack200/minecraft_client_1_20_1@c129e3e,
   ShulkerBoxRenderer.java. No mob wobble or playback; Bedrock visual acceptance is pending. */
const IDS=/^(?:undyed|white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|silver|cyan|purple|blue|brown|green|red|black)_shulker_box$/;
function createShulkerBoxModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Shulker box models require Three');
 function build(E) {
  if(typeof E?.cur!=='string'||!IDS.test(E.cur))throw new Error('Unknown shulker box object');
  const state=E.state??{};
  if(!state||typeof state!=='object'||Array.isArray(state))throw new Error('Invalid shulker box state');
  const open=state.open??false;
  if(typeof open!=='boolean')throw new Error('Invalid shulker box open state');
  const sheet=requireRoles(E,['sheet'],'shulker box').sheet;
  composeShape(Three,E,p=>{
   function box(q,origin,size,uv) {
    const [w,h,d]=size,[u,v]=uv;
    const rects={east:[u+2*d+w,v+d,u+d+w,v+d+h],west:[u+d,v+d,u,v+d+h],north:[u+d+w,v+d,u+d,v+d+h],south:[u+2*d+2*w,v+d,u+2*d+w,v+d+h],up:[u+d,v+d,u+d+w,v],down:[u+d+w,v,u+d+2*w,v+d]};
    q.prism(w/16,h/16,d/16,(origin[0]+w/2)/16,(origin[1]+h/2)/16-.5,(origin[2]+d/2)/16,sheet,rects,64);
   }
   function lid(q) {box(q,[-8,open?12:4,-8],[16,12,16],[0,0]);}
   function draw(q) {
    /* Java renderer lifts 8 px and applies +270 degrees in its inverted Y/Z basis. */
    if(open)q.turned(-3*Math.PI/2,lid);else lid(q);
    box(q,[-8,0,-8],[16,8,16],[0,28]);
   }
   draw(p);
  });
 }
 return [{id:'shulker_box',scale:1,mode:'volume',build}];
}
return {createShulkerBoxModels};
})();

/* ── beds (was models/beds.mjs) ── */
const {createBedModels} = (() => {
/* Complete bed migrated from the accepted legacy model. One owned 64x64 sheet; no slot-driven geometry. */
const PIECES=[
 [[0,0,0],[16,32,6],[0,0]],
 [[3,31,6],[10,1,3],[38,2]],[[3,0,6],[10,1,3],[38,38]],
 [[15,3,6],[1,26,3],[52,6]],[[0,3,6],[1,26,3],[44,6]],
 [[13,29,6],[3,3,3],[12,38]],[[0,29,6],[3,3,3],[0,38]],
 [[13,0,6],[3,3,3],[12,44]],[[0,0,6],[3,3,3],[0,44]]
];
function createBedModels(Three) {
 if(!Three||typeof Three.BoxGeometry!=='function'||typeof Three.Mesh!=='function')throw new Error('Bed models require Three');
 function build(E) {
  const bindings=E&&(E.bindings??E.faceMap),sheet=bindings?.sheet,material=E?.mats?.[sheet];
  if(typeof sheet!=='string'||!sheet||!material||material===E.hiddenMat)throw new Error('Missing bed sheet material');
  if(typeof Three.Group!=='function'||!E.group||typeof E.group.add!=='function')throw new Error('Missing bed environment');
  const root=new Three.Group(),geometries=[];
  try {
   for(const [offset,size,origin] of PIECES) {
    const [w,h,d]=size,[u,v]=origin;
    const R={up:[u+d,v+d,u+d+w,v+d+h],down:[u+2*d+w,v+d,u+2*d+2*w,v+d+h],east:[u+d+w,v+d,u+2*d+w,v+d+h,1],west:[u+d,v+d,u,v+d+h,2],north:[u+d+w,v+d,u+d,v],south:[u+d+2*w,v+d,u+d+w,v]};
    const geometry=new Three.BoxGeometry(w/16,d/16,h/16);geometries.push(geometry);
    const p=geometry.attributes?.position,n=geometry.attributes?.normal,uv=geometry.attributes?.uv;
    if(!p||!n||!uv||!Number.isInteger(p.count)||p.count<1||n.count!==p.count||uv.count!==p.count)throw new Error('Bed requires box position, normal and UV attributes');
    for(let i=0;i<p.count;i++) {
     const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),lx=p.getX(i)/(w/16)+.5,ly=p.getY(i)/(d/16)+.5,lz=p.getZ(i)/(h/16)+.5;
     let face,a,b;
     if(nx>.5){face='east';a=1-lz;b=ly;}else if(nx<-.5){face='west';a=lz;b=ly;}
     else if(nz>.5){face='south';a=lx;b=ly;}else if(nz<-.5){face='north';a=1-lx;b=ly;}
     else if(ny>.5){face='up';a=lx;b=1-lz;}else{face='down';a=lx;b=lz;}
     const r=R[face],k=r[4]||0,s=k?1-b:a,t=k===1?1-a:k===2?a:1-b;
     uv.setXY(i,(r[0]+s*(r[2]-r[0]))/64,1-(r[1]+t*(r[3]-r[1]))/64);
    }
    const mesh=new Three.Mesh(geometry,material);
    mesh.position.set((offset[0]+w/2-8)/16,.0625-(offset[2]+d/2)/16,(offset[1]+h/2-16)/16);root.add(mesh);
   }
   E.group.add(root);
  }catch(error){
   const errors=[error];
   try{if(root.parent)root.parent.remove(root);}catch(cleanupError){errors.push(cleanupError);}
   for(const geometry of geometries)try{geometry.dispose();}catch(cleanupError){errors.push(cleanupError);}
   if(errors.length>1)throw new AggregateError(errors,'Bed build and cleanup failed');
   throw error;
  }
 }
 return [{id:'bed',scale:1.4,mode:'volume',build}];
}
return {createBedModels};
})();

/* ── doors (was models/doors.mjs) ── */
const {createDoorModels} = (() => {
/* Closed door geometry with independent upper/lower materials; no merged canvas. */
function createDoorModels(Three) {
 if(!Three||typeof Three.BoxGeometry!=='function'||typeof Three.Mesh!=='function')throw new Error('Door models require Three');
 function build(E){
  const bindings=E.bindings??E.faceMap;
  if(!bindings||typeof bindings.lower!=='string'||typeof bindings.upper!=='string')throw new Error('Missing door bindings');
  const materials=['lower','upper'].map(role=>{
   const mat=E.mats[bindings[role]];
   if(!mat||mat===E.hiddenMat)throw new Error('Missing door material: '+role);
   return mat;
  });
  const prepared=[],geometries=[];
  try{
   for(let half=0;half<2;half++){
    const y=half===0?-.5:.5,z=-.40625,d=.1875,g=new Three.BoxGeometry(1,1,d);
    geometries.push(g);
    if(!Array.isArray(g.groups)||g.groups.length!==6)throw new Error('Door requires six box face groups');
    const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
     const X=p.getX(i),Z=p.getZ(i)+z,nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
     let u,v;
     if(Math.abs(nx)>.5){u=nx>0?.5-Z:Z+.5;v=p.getY(i)+.5;}
     else if(Math.abs(nz)>.5){u=nz>0?X+.5:.5-X;v=p.getY(i)+.5;}
     else{const depth=(p.getZ(i)+d/2)/d;u=X+.5;v=ny>0?1-d*depth:d*depth;}
     uv.setXY(i,u,v);
    }
    const interior=half===0?2:3;
    g.groups=g.groups.filter(group=>group.materialIndex!==interior);
    const mesh=new Three.Mesh(g,Array(6).fill(materials[half]));mesh.position.set(0,y,z);prepared.push(mesh);
   }
  }catch(error){for(const g of geometries)if(typeof g.dispose==='function')g.dispose();throw error;}
  for(const mesh of prepared)E.group.add(mesh);
 }
 return [{id:'door',scale:1.4,mode:'volume',build}];
}
return {createDoorModels};
})();

/* ── signs (was models/signs.mjs) ── */
const {createSignModels} = (() => {
/* Sign geometry reference: acacia-rs/acacia@750f657, entity/block_models.json and bake.rs.
   This is a Bedrock-reference candidate, not a Mojang geometry export or visual acceptance. */
const FACING={south:0,west:Math.PI/2,north:Math.PI,east:3*Math.PI/2};
function createSignModels(Three) {
 if(!Three||typeof Three.BoxGeometry!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.Mesh!=='function'||Three.DoubleSide===undefined)throw new Error('Sign models require Three');
 function build(E) {
  const sheet=(E?.bindings??E?.faceMap)?.sheet,material=E?.mats?.[sheet],state=E?.state??{};
  if(typeof sheet!=='string'||!sheet||!material||material===E.hiddenMat)throw new Error('Missing sign sheet material');
  if(!state||typeof state!=='object'||Array.isArray(state))throw new Error('Invalid sign state');
  const id=E.cur,hanging=typeof id==='string'&&/(^|_)hanging_sign$/.test(id),wall=typeof id==='string'&&/(^|_)wall_sign$/.test(id);
  if(!hanging&&!wall&&!(typeof id==='string'&&/(^|_)standing_sign$/.test(id)))throw new Error('Unknown sign object');
  const mounting=state.mounting??(hanging?'ceiling':wall?'wall':'standing'),rotation=state.rotation??0,facing=state.facing??'south';
  if(!(hanging?['ceiling','attached','wall']:['standing','wall']).includes(mounting)||!Number.isInteger(rotation)||rotation<0||rotation>15||!Object.hasOwn(FACING,facing))throw new Error('Invalid sign placement');
  if(typeof Three.Group!=='function'||!E.group||typeof E.group.add!=='function')throw new Error('Missing sign environment');
  const root=new Three.Group(),geometries=[],oldSide=material.side;let changedSide=false;
  function box(origin,size,uv,scale) {
   const [w,h,d]=size,[u,v]=uv;
   const rects={east:[u+d+w,v+d,d,h],west:[u,v+d,d,h],up:[u+d,v,w,d],down:[u+d+w,v,w,d],south:[u+2*d+w,v+d,w,h],north:[u+d,v+d,w,h]};
   const geometry=new Three.BoxGeometry(w*scale/16,h*scale/16,d*scale/16);geometries.push(geometry);
   const p=geometry.attributes?.position,n=geometry.attributes?.normal,tex=geometry.attributes?.uv;
   if(!p||!n||!tex||!Number.isInteger(p.count)||p.count<1||n.count!==p.count||tex.count!==p.count)throw new Error('Sign requires box position, normal and UV attributes');
   for(let i=0;i<p.count;i++) {
    const x=p.getX(i)/(w*scale/16)+.5,y=p.getY(i)/(h*scale/16)+.5,z=p.getZ(i)/(d*scale/16)+.5;
    const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);let face,a,b;
    if(nx>.5){face='east';a=z;b=1-y;}else if(nx<-.5){face='west';a=1-z;b=1-y;}
    else if(nz>.5){face='south';a=1-x;b=1-y;}else if(nz<-.5){face='north';a=x;b=1-y;}
    else{face=ny>.5?'up':'down';a=x;b=1-z;}
    const r=rects[face];tex.setXY(i,(r[0]+a*r[2])/64,1-(r[1]+b*r[3])/32);
   }
   const mesh=new Three.Mesh(geometry,material);mesh.position.set((origin[0]+w/2)*scale/16,(origin[1]+h/2)*scale/16-.5,(origin[2]+d/2)*scale/16);root.add(mesh);
  }
  function plane(x,y,w,h,uv,angle) {
   const geometry=new Three.PlaneGeometry(w/16,h/16);geometries.push(geometry);
   const tex=geometry.attributes?.uv;
   if(!tex||!Number.isInteger(tex.count)||tex.count<1)throw new Error('Sign requires plane UV attributes');
   for(let i=0;i<tex.count;i++){const u=tex.getX(i),v=tex.getY(i);tex.setXY(i,(uv[0]+u*uv[2])/64,1-(uv[1]+(1-v)*uv[3])/32);}
   const mesh=new Three.Mesh(geometry,material);mesh.position.set(x/16,y/16-.5,0);mesh.rotation.y=angle;root.add(mesh);
  }
  try {
   if(!hanging) {
    box(mounting==='wall'?[-12,6.5,9.5]:[-12,14,-1],[24,12,2],[0,0],2/3);
    if(mounting==='standing')box([-1,0,-1],[2,14,2],[0,14],2/3);
   }else{
    box([-7,0,-1],[14,10,2],[0,12],1);
    if(mounting==='attached')plane(0,13,12,6,[14,6,12,6],0);
    else {
     if(mounting==='wall')box([-8,14,-2],[16,2,4],[0,0],1);
     for(const x of [-5,5]){plane(x,13,3,6,[0,6,3,6],Math.PI/4);plane(x,13,3,6,[6,6,3,6],-Math.PI/4);}
    }
   }
   root.rotation.y=mounting==='standing'||mounting==='attached'?rotation*Math.PI/8:FACING[facing];
   if(hanging){changedSide=true;material.side=Three.DoubleSide;material.needsUpdate=true;}
   E.group.add(root);
  }catch(error){
   const errors=[error];
   try{if(root.parent)root.parent.remove(root);}catch(cleanupError){errors.push(cleanupError);}
   if(changedSide)try{material.side=oldSide;material.needsUpdate=true;}catch(cleanupError){errors.push(cleanupError);}
   for(const geometry of geometries)try{geometry.dispose();}catch(cleanupError){errors.push(cleanupError);}
   if(errors.length>1)throw new AggregateError(errors,'Sign build and cleanup failed');
   throw error;
  }
 }
 return [{id:'sign',scale:1,mode:'volume',build}];
}
return {createSignModels};
})();

/* ── banners (was models/banners.mjs) ── */
const {createBannerModels} = (() => {
/* Static banner reference: acacia-rs/acacia@750f657, entity/block_models.json,
   block_models.rs and bake.rs. Not a Mojang geometry export or Bedrock visual acceptance. */
const FACING=Object.freeze({north:0,east:-Math.PI/2,south:Math.PI,west:Math.PI/2}),SCALE=2/3;
function createBannerModels(Three) {
 if(!Three||typeof Three.Mesh!=='function'||typeof Three.PlaneGeometry!=='function'||typeof Three.BoxGeometry!=='function'||Three.DoubleSide===undefined)throw new Error('Banner models require Three');
 function build(E) {
  if(!['standing_banner','wall_banner'].includes(E?.cur))throw new Error('Unknown banner object');
  const state=E.state??{};
  if(!state||typeof state!=='object'||Array.isArray(state))throw new Error('Invalid banner state');
  const mounting=state.mounting??(E.cur==='wall_banner'?'wall':'standing'),rotation=state.rotation??0,facing=state.facing??'north';
  if(!['standing','wall'].includes(mounting)||!Number.isInteger(rotation)||rotation<0||rotation>15||typeof facing!=='string'||!Object.hasOwn(FACING,facing))throw new Error('Invalid banner placement');
  const sheet=requireRoles(E,['sheet'],'banner').sheet;
  composeShape(Three,E,p=>{
   function box(q,origin,size,uv) {
    const [w,h,d]=size,[u,v]=uv;
    const rects={east:[u+2*d+w,v+d,u+d+w,v+d+h],west:[u+d,v+d,u,v+d+h],north:[u+d+w,v+d,u+d,v+d+h],south:[u+2*d+2*w,v+d,u+2*d+w,v+d+h],up:[u+d,v+d,u+d+w,v],down:[u+d+w,v,u+d+2*w,v+d]};
    q.prism(w*SCALE/16,h*SCALE/16,d*SCALE/16,(origin[0]+w/2)*SCALE/16,(origin[1]+h/2)*SCALE/16-.5,(origin[2]+d/2)*SCALE/16,sheet,rects,64);
   }
   function draw(q) {
    const wall=mounting==='wall';
    if(!wall)box(q,[-1,0,-1],[2,42,2],[44,0]);
    box(q,wall?[-10,18.5,9.5]:[-10,42,-1],[20,2,2],[0,42]);
    const pivot=wall?[0,20.5,10.5]:[0,44,0],origin=wall?[-10,-19.5,8.5]:[-10,4,-2];
    q.tilted([8+pivot[0]*SCALE,pivot[1]*SCALE,8+pivot[2]*SCALE],Math.PI/80,r=>box(r,origin,[20,40,1],[0,0]));
   }
   const angle=mounting==='standing'?rotation*Math.PI/8:FACING[facing];
   if(angle)p.turned(angle,draw);else draw(p);
  });
 }
 return [{id:'banner',scale:1.4,mode:'volume',build}];
}
return {createBannerModels};
})();

export {createBarrelModels, createChestModels, createShulkerBoxModels, createBedModels, createDoorModels, createSignModels, createBannerModels};
