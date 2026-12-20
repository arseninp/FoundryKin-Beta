/* builder/core.mjs — shapes, materials, textures. Sources: shapes, primitives, planar, materials, textures. Map: docs/index.md */
import {own, dictionary} from '../shared/guards.mjs';

/* Shared by every builder file: full texture rect and quarter turn. */
const FULL = [0, 0, 16, 16], Q = Math.PI / 2;

/* ── shapes (was models/shapes.mjs) ── */
/* Guard shared by builders that compose planes and boxes; label names the model family. */
function requireShapeThree(Three, label) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || typeof Three.BoxGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error(label + ' models require Three');
}
/* Optional plain-object state of a build environment; label names the model in the error text. */
function readState(E, label) {
 const state = E.state ?? {};
 if (!state || typeof state !== 'object' || Array.isArray(state)) throw new Error('Invalid ' + label + ' state');
 return state;
}
/* Reference UV corners [u0,v0,u1,v1] of a Mojang box (w,h,d) laid out on a sheet at (u,v). */
function sheetRects(w, h, d, u, v) {
 return {east: [u + 2 * d + w, v + d, u + d + w, v + d + h], west: [u + d, v + d, u, v + d + h], north: [u + d + w, v + d, u + d, v + d + h], south: [u + 2 * d + 2 * w, v + d, u + 2 * d + w, v + d + h], up: [u + d, v + d, u + d + w, v], down: [u + d + w, v, u + d + 2 * w, v + d]};
}
/* Shared geometry painter. Meshes are collected first, so a failed model never leaves a partial scene. */
function composeShape(Three, E, draw) {
 requireShapeThree(Three, 'Shape');
 if (!E || !E.mats || !E.group || typeof E.group.add !== 'function') throw new Error('Missing shape environment');
 const geometries = [], doubled = new Set();
 function material(path) {
  const mat = E.mats[path];
  if (typeof path !== 'string' || !path || !mat || mat === E.hiddenMat) throw new Error('Missing model material: ' + path);
  return mat;
 }
 function fragment() {
  const items = [];
  const api = {
   face(path, w, h, x, y, z, rx, ry, rect, double) {
    const mat = material(path), geometry = new Three.PlaneGeometry(w, h), r = rect || FULL, k = r[4] || 0;
    geometries.push(geometry);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
     const a = uv.getX(i), b = 1 - uv.getY(i);
     let s = a, t = b;
     if (k === 90) {s = b;t = 1 - a;} else if (k === 180) {s = 1 - a;t = 1 - b;} else if (k === 270) {s = 1 - b;t = a;}
     uv.setXY(i, (r[0] + s * (r[2] - r[0])) / 16, 1 - (r[1] + t * (r[3] - r[1])) / 16);
    }
    const mesh = new Three.Mesh(geometry, mat);
    mesh.position.set(x, y, z);mesh.rotation.set(rx || 0, ry || 0, 0);
    if (double) doubled.add(mat);
    items.push(mesh);
   },
   box(a, b, F, R) {
    const w = (b[0] - a[0]) / 16, h = (b[1] - a[1]) / 16, d = (b[2] - a[2]) / 16, x = (a[0] + b[0] - 16) / 32, y = (a[1] + b[1] - 16) / 32, z = (a[2] + b[2] - 16) / 32;
    const p = {north: [w, h, x, y, (a[2] - 8) / 16, 0, Math.PI], south: [w, h, x, y, (b[2] - 8) / 16, 0, 0], east: [d, h, (b[0] - 8) / 16, y, z, 0, Q], west: [d, h, (a[0] - 8) / 16, y, z, 0, -Q], up: [w, d, x, (b[1] - 8) / 16, z, -Q, 0], down: [w, d, x, (a[1] - 8) / 16, z, Q, 0]};
    for (const face of Object.keys(F)) api.face(F[face], ...p[face], R[face], false);
   },
   prism(w, h, d, x, y, z, path, R, N) {
    const mat = material(path), geometry = new Three.BoxGeometry(w, h, d), size = N || 64;
    geometries.push(geometry);
    const pos = geometry.attributes.position, nor = geometry.attributes.normal, uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
     const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i), lx = pos.getX(i) / w + .5, ly = pos.getY(i) / h + .5, lz = pos.getZ(i) / d + .5;
     let face, a, b;
     if (nx > .5) {face = 'east';a = 1 - lz;b = ly;} else if (nx < -.5) {face = 'west';a = lz;b = ly;}
     else if (nz > .5) {face = 'south';a = lx;b = ly;} else if (nz < -.5) {face = 'north';a = 1 - lx;b = ly;}
     else if (ny > .5) {face = 'up';a = lx;b = 1 - lz;} else {face = 'down';a = lx;b = lz;}
     const r = R[face] || R.up, k = r[4] || 0, s = k ? 1 - b : a, t = k === 1 ? 1 - a : k === 2 ? a : 1 - b;
     uv.setXY(i, (r[0] + s * (r[2] - r[0])) / size, 1 - (r[1] + t * (r[3] - r[1])) / size);
    }
    const mesh = new Three.Mesh(geometry, mat);
    mesh.position.set(x, y, z);items.push(mesh);
   },
   turned(angle, drawInner) {
    if (typeof Three.Group !== 'function') throw new Error('Shape rotation requires Three.Group');
    const inner = fragment();
    drawInner(inner.api);items.push({inner, angle});
   },
   tilted(pivot, angle, drawInner) {
    if (typeof Three.Group !== 'function') throw new Error('Shape rotation requires Three.Group');
    const inner = fragment();
    drawInner(inner.api);items.push({inner, pivot, angle});
   }
  };
  return {api, flush(target) {
   for (const item of items) {
    if (item.inner && item.pivot) {
     const group = new Three.Group(), px = (item.pivot[0] - 8) / 16, py = (item.pivot[1] - 8) / 16, pz = (item.pivot[2] - 8) / 16;
     item.inner.flush(group);
     group.children.forEach(m => {m.position.x -= px;m.position.y -= py;m.position.z -= pz;});
     group.position.set(px, py, pz);group.rotation.x = item.angle;target.add(group);
    } else if (item.inner) {
     const group = new Three.Group();
     group.rotation.y = item.angle;item.inner.flush(group);target.add(group);
    } else target.add(item);
   }
  }};
 }
 const root = fragment();
 try {draw(root.api);} catch (error) {
  for (const geometry of geometries) if (typeof geometry.dispose === 'function') geometry.dispose();
  throw error;
 }
 for (const mat of doubled) {mat.side = Three.DoubleSide;mat.needsUpdate = true;}
 root.flush(E.group);
}
/* Two double-sided planes crossed at a right angle: w wide, h high, centred at height y. */
function crossedPlanes(p, path, w, h, y) {
 p.face(path, w, h, 0, y, 0, 0, 0, null, true);p.face(path, w, h, 0, y, 0, 0, Q, null, true);
}
function requireRoles(E, names, label) {
 const bindings = E && (E.bindings ?? E.faceMap);
 if (!bindings) throw new Error('Missing ' + label + ' bindings');
 for (const name of names) if (typeof bindings[name] !== 'string' || !bindings[name]) throw new Error('Missing ' + label + ' binding: ' + name);
 return bindings;
}

/* ── primitives (was models/primitives.mjs) ── */
/* Accepted geometry and UVs; all materials are resolved before attaching meshes. */
const PARTS = {
 cube: {parts: [[1,1,1,0,0,0]], shift: 0},
 slab: {parts: [[1,.5,1,0,-.25,0]], shift: .25},
 stairs: {parts: [[1,.5,1,0,-.25,0],[1,.5,.5,0,.25,-.25]], shift: 0},
 wall: {parts: [[.5,1,.5,0,0,0],[1,.875,.25,0,-.0625,0]], shift: 0},
 fence: {parts: [[.25,1,.25,0,0,0],[1,.1875,.125,0,-.03125,0],[1,.1875,.125,0,.34375,0]], shift: 0},
 gate: {parts: [[.125,.6875,.125,-.4375,.15625,0],[.125,.6875,.125,.4375,.15625,0],[.75,.1875,.125,0,-.03125,0],[.75,.1875,.125,0,.34375,0]], shift: 0},
 button: {parts: [[.375,.125,.25,0,-.4375,0]], shift: .4},
 plate: {parts: [[.875,.0625,.875,0,-.46875,0]], shift: .45},
 cake: {parts: [[.875,.5,.875,0,-.25,0]], shift: .25},
 trapdoor: {parts: [[1,.1875,1,0,-.40625,0]], shift: .4},
 carpet: {parts: [[1,.0625,1,0,-.46875,0]], shift: .45}
};
const GLAZED = {north:270, east:0, south:90, west:180, up:180, down:180};
function createPrimitiveModels(Three) {
 if (!Three || typeof Three.BoxGeometry !== 'function' || typeof Three.Mesh !== 'function') throw new Error('Primitive models require Three');
 function buildPart(env, part, rotation, ids) {
  const [w,h,d,x,y,z] = part;
  const f = env.faceMap;ids=ids??[f.east,f.west,f.up,f.down,f.south,f.north];
  const materials = ids.map(id => {
   if (id === null && env.hiddenMat) return env.hiddenMat;
   if (!env.mats[id]) throw new Error('Missing primitive material: ' + id);
   return env.mats[id];
  });
  const geometry = new Three.BoxGeometry(w,h,d), p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv;
  for (let i=0;i<p.count;i++) {
   const X=p.getX(i)+x, Y=p.getY(i)+y, Z=p.getZ(i)+z;
   const nx=n.getX(i), ny=n.getY(i), nz=n.getZ(i);
   let u,v;
   if (Math.abs(nx)>.5) {u=nx>0?.5-Z:Z+.5;v=Y+.5;}
   else if (Math.abs(nz)>.5) {u=nz>0?X+.5:.5-X;v=Y+.5;}
   else {u=X+.5;v=ny>0?.5-Z:Z+.5;}
   if (rotation) {
    const face=nx>.5?'east':nx<-.5?'west':nz>.5?'south':nz<-.5?'north':ny>.5?'up':'down';
    const angle=(rotation[face]||0)*Math.PI/180;
    if (angle) {const c=Math.cos(angle),s=Math.sin(angle),pu=u-.5,pv=v-.5;u=.5+pu*c-pv*s;v=.5+pu*s+pv*c;}
   }
   uv.setXY(i,u,v);
  }
  const mesh = new Three.Mesh(geometry, materials);mesh.position.set(x,y,z);return mesh;
 }
 const models=Object.entries(PARTS).map(([id, spec]) => ({id, scale:1, mode:'volume', build(env) {
  const rotation=id==='cube' && /_glazed_terracotta$/.test(env.cur) ? GLAZED : null;
  const prepared=spec.parts.map(part => buildPart(env,part,rotation));
  for (const mesh of prepared) {mesh.position.y+=spec.shift;env.group.add(mesh);}
 }}));
 function solid(id,parts,materials){return {id,scale:1,mode:'volume',build(env){
  const prepared=parts.map((part,index)=>buildPart(env,part,null,materials(env.faceMap,index)));
  for(const mesh of prepared)env.group.add(mesh);
 }};}
 models.push(solid('anvil',[[.75,.25,.75,0,-.375,0],[.5,.0625,.625,0,-.21875,0],[.25,.3125,.5,0,-.03125,0],[.625,.375,1,0,.3125,0]],(f,i)=>i===3?[f.down,f.down,f.up,f.down,f.down,f.down]:Array(6).fill(f.down)));
 models.push(solid('beacon',[[.75,.1875,.75,0,-.40625,0],[.625,.625,.625,0,0,0],[1,1,1,0,0,0]],(f,i)=>Array(6).fill([f.down,f.up,f.east][i])));
 models.push(solid('pumpkin',[[1,1,1,0,0,0]],f=>[f.east,f.west,f.up,f.down,f.south,f.north]));
 return models;
}

/* ── planar (was models/planar.mjs) ── */
/* Explicit planar builders migrated from FKShapes. No texture-folder dispatch or global state. */
function createPlanarModels(Three) {
 if (!Three || typeof Three.Mesh !== 'function' || typeof Three.PlaneGeometry !== 'function' || Three.DoubleSide === undefined) throw new Error('Planar models require Three');
 function prepare(env,id,w,h,poses) {
  const material=env?.mats?.[id];
  if (typeof id!=='string'||!id||!material||material===env.hiddenMat) throw new Error('Missing planar material: '+id);
  if (!env.group||typeof env.group.add!=='function') throw new Error('Missing planar environment');
  const geometries=[],meshes=[];
  try {
   for(const [x,y,z,rx,ry] of poses) {
    const geometry=new Three.PlaneGeometry(w,h);geometries.push(geometry);
    const mesh=new Three.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);meshes.push(mesh);
   }
  } catch(error) {
   for(const geometry of geometries)if(typeof geometry.dispose==='function')geometry.dispose();throw error;
  }
  return {material,geometries,meshes};
 }
 function commit(env,batches) {
  for(const batch of batches) {
   batch.material.side=Three.DoubleSide;batch.material.needsUpdate=true;
   for(const mesh of batch.meshes)env.group.add(mesh);
  }
 }
 function planes(env,id,w,h,poses) {commit(env,[prepare(env,id,w,h,poses)]);}
 const CROSS_POSES=[[0,0,0,0,0],[0,0,0,0,Math.PI/2]];
 function crossPlanes(env,id) {planes(env,id,Math.SQRT2,1,CROSS_POSES);}
 function cross(env) {crossPlanes(env,env.faceMap.up);}
 function emissiveCross(env) {
  const bindings=env&&(env.bindings??env.faceMap);
  if(!bindings||typeof bindings.plant!=='string'||!bindings.plant||typeof bindings.glow!=='string'||!bindings.glow)throw new Error('Missing emissive cross bindings');
  const glow=env.mats?.[bindings.glow];
  if(!glow||glow===env.hiddenMat)throw new Error('Missing planar material: '+bindings.glow);
  // Renderer owns materials and their lifecycle. Never clone or brighten the plant material here.
  if(glow.isMeshBasicMaterial!==true)throw new Error('Emissive cross requires an unlit glow material');
  const batches=[];
  try {
   batches.push(prepare(env,bindings.plant,Math.SQRT2,1,CROSS_POSES));
   batches.push(prepare(env,bindings.glow,Math.SQRT2,1,CROSS_POSES));
   for(const mesh of batches[1].meshes)mesh.renderOrder=1;
  } catch(error) {
   for(const batch of batches)for(const geometry of batch.geometries)if(typeof geometry.dispose==='function')geometry.dispose();
   throw error;
  }
  commit(env,batches);
 }
 function stageCross(env) {
  const bindings=env&&(env.bindings??env.faceMap),stage=env?.state?.stage??0;
  if(!bindings)throw new Error('Missing staged cross bindings');
  const count=Object.keys(bindings).filter(role=>/^stage_\d+$/.test(role)).length;
  if(!count||!Array.from({length:count},(_,i)=>bindings['stage_'+i]).every(path=>typeof path==='string'&&path)||!Number.isInteger(stage)||stage<0||stage>=count)throw new Error('Invalid staged cross stage');
  crossPlanes(env,bindings['stage_'+stage]);
 }
 function sprite(env) {planes(env,env.slot,1.1,1.1,[[0,0,0,0,0]]);}
 function rail(env) {planes(env,env.previewPath??env.faceMap.up,1,1,[[0,0,0,-Math.PI/2,0]]);}
 function decal(env) {planes(env,env.faceMap.south,1,1,[[0,0,-.5,0,0]]);}
 return [
  {id:'cross',scale:1,mode:'volume',build:cross},
  {id:'sprite',scale:1,mode:'sprite',build:sprite},
  {id:'rail',scale:1,mode:'volume',build:rail},
  {id:'decal',scale:1,mode:'volume',build:decal},
  {id:'stage_cross',scale:1,mode:'volume',build:stageCross},
  {id:'emissive_cross',scale:1,mode:'volume',emissiveRoles:['glow'],build:emissiveCross}
 ];
}

/* ── materials (was models/materials.mjs) ── */
/* Caller-owned materials for one resolved model. Textures are borrowed, never cloned or disposed. */
const ROLE=/^[a-z][a-z0-9_]*$/;
/* A cutout model (descriptor.cutout) draws every pixel with alpha above 0 solid and drops alpha 0: no blending, depth written. Used where the alpha channel is a dye or emissive mask, not a visibility value (worn armor). One alpha step is 1/255, so the test sits below it. */
const CUTOUT_ALPHA=.002;
function createModelMaterials(Three,descriptor,bindings,textures) {
 if(!Three||typeof Three.MeshLambertMaterial!=='function'||typeof Three.MeshBasicMaterial!=='function'||Three.FrontSide===undefined)throw new Error('Model materials require Three');
 if(!dictionary(descriptor)||!['volume','sprite'].includes(descriptor.mode)||!dictionary(bindings)||!Object.keys(bindings).length)throw new Error('Invalid model material input');
 const depthWrite=own(descriptor,'depthWrite')?descriptor.depthWrite:undefined;
 if(own(descriptor,'depthWrite')&&typeof depthWrite!=='boolean')throw new Error('Invalid model depth-write policy');
 const cutout=own(descriptor,'cutout')?descriptor.cutout:false;
 if(typeof cutout!=='boolean')throw new Error('Invalid model cutout policy');
 const depthWriteRoles=own(descriptor,'depthWriteRoles')?descriptor.depthWriteRoles:{};
 if(!dictionary(depthWriteRoles)||Object.entries(depthWriteRoles).some(([role,value])=>!ROLE.test(role)||!own(bindings,role)||typeof value!=='boolean'))throw new Error('Invalid model role depth-write policy');
 const roles=own(descriptor,'emissiveRoles')?descriptor.emissiveRoles:[];
 if(!Array.isArray(roles)||(own(descriptor,'emissiveRoles')&&!roles.length)||new Set(roles).size!==roles.length||Array.from(roles).some(role=>typeof role!=='string'||!ROLE.test(role)||!own(bindings,role)))throw new Error('Invalid model emissive roles');
 const emissive=new Set(roles),uses=new Map();
 for(const [role,path] of Object.entries(bindings)) {
  if(!ROLE.test(role)||typeof path!=='string'||!path.startsWith('textures/'))throw new Error('Invalid resolved material binding');
  const unlit=descriptor.mode==='sprite'||emissive.has(role),write=own(depthWriteRoles,role)?depthWriteRoles[role]:depthWrite;
  if(uses.has(path)) {
   const previous=uses.get(path);
   if(previous.unlit!==unlit)throw new Error('Resource has conflicting lit and unlit roles: '+path);
   if(previous.depthWrite!==write)throw new Error('Resource has conflicting depth-write roles: '+path);
  }else uses.set(path,{unlit,depthWrite:write});
 }
 const requests=[...uses].map(([path,policy])=>({path,...policy}));
 function selected(lookup) {
  if(!dictionary(lookup))throw new Error('Invalid model texture lookup');
  return requests.map(({path})=>{
   const texture=own(lookup,path)?lookup[path]:null;
   if(!texture||texture.isTexture!==true||typeof texture.userData?.semi!=='boolean')throw new Error('Missing classified model texture: '+path);
   return texture;
  });
 }
 function policy(texture,write) {
  if(cutout)return {map:texture,transparent:false,alphaTest:CUTOUT_ALPHA,depthWrite:write??true};
  const semi=texture.userData.semi;
  return {map:texture,transparent:semi,alphaTest:semi?0:.05,depthWrite:write??!semi};
 }
 const maps=selected(textures),mats=Object.create(null),owned=[];
 let disposed=false;
 function dispose() {
  if(disposed)return;disposed=true;
  let failed=false,failure;
  for(const material of owned)try{if(typeof material.dispose==='function')material.dispose();}catch(error){if(!failed){failed=true;failure=error;}}
  if(failed)throw failure;
 }
 try {
  for(let i=0;i<requests.length;i++) {
   const {path,unlit,depthWrite:write}=requests[i],Constructor=unlit?Three.MeshBasicMaterial:Three.MeshLambertMaterial;
   const material=new Constructor({...policy(maps[i],write),side:Three.FrontSide,depthTest:true});owned.push(material);
   if(typeof material.dispose!=='function'||(unlit?material.isMeshBasicMaterial:material.isMeshLambertMaterial)!==true)throw new Error('Invalid constructed model material: '+path);
   mats[path]=material;
  }
 } catch(error) {
  try{dispose();}catch(cleanupError){throw new AggregateError([error,cleanupError],'Model material creation and cleanup failed');}
  throw error;
 }
 return Object.freeze({mats:Object.freeze(mats),
  update(lookup) {
   if(disposed)throw new Error('Model materials are disposed');
   const next=selected(lookup);
   for(let i=0;i<requests.length;i++) {
    const material=mats[requests[i].path],values=policy(next[i],requests[i].depthWrite);
    if(Object.entries(values).some(([key,value])=>material[key]!==value)){Object.assign(material,values);material.needsUpdate=true;}
   }
  },
  dispose
 });
}

/* ── textures (was models/textures.mjs) ── */
/* Pixel-exact canvas uploads. This batch owns GPU textures, never the input canvases. */
/* A canvas stores premultiplied colour, so the colour under a pixel with a small alpha is lost when a TGA is drawn into it (under alpha 1 every channel comes back as 0 or 255). The vanilla TGA loader hands the decoded pixels to rememberRawColors by texture path, and readSources puts the true colour back under every pixel whose alpha is partial and equal to the remembered alpha. A pixel whose alpha was edited keeps the canvas colour. Pixels with alpha 0 are not restored, except in a solid sheet (SOLID_SHEETS below). */
const rawColors=new Map();
/* Trial (0.9.218): the alpha of a leather sheet is a dye mask (1371 of the 2048 pixels of leather_1 are alpha 0), yet the game draws the armor solid. These sheets are uploaded solid: every pixel gets alpha 255, and the remembered TGA colour is put back under alpha 0 and 1 as well. A sheet without a remembered colour (a copy edited in the editor) shows the canvas colour, which is black under alpha 0. */
const SOLID_SHEETS=/^textures\/models\/armor\/leather_\d+(\.[a-z]+)?$/;
function rememberRawColors(path,decoded) {
 if(typeof path!=='string'||!path.startsWith('textures/')||!decoded||!decoded.data||!Number.isSafeInteger(decoded.width)||!Number.isSafeInteger(decoded.height)||decoded.width<1||decoded.height<1||decoded.data.length!==decoded.width*decoded.height*4)return;
 rawColors.set(path,decoded);
}
function readSources(paths,canvases) {
 if(!dictionary(canvases))throw new Error('Invalid model texture input');
 return paths.map(path=>{
  const canvas=Object.hasOwn(canvases,path)?canvases[path]:null,w=canvas?.width,h=canvas?.height;
  if(!Number.isSafeInteger(w)||w<=0||!Number.isSafeInteger(h)||h<=0||!Number.isSafeInteger(w*h*4)||typeof canvas.getContext!=='function')throw new Error('Invalid model canvas: '+path);
  const context=canvas.getContext('2d');
  if(!context||typeof context.getImageData!=='function')throw new Error('Missing canvas pixels: '+path);
  const pixels=context.getImageData(0,0,w,h)?.data;
  if(!['[object Uint8Array]','[object Uint8ClampedArray]'].includes(Object.prototype.toString.call(pixels))||pixels.length!==w*h*4)throw new Error('Invalid canvas pixel data: '+path);
  const data=new Uint8Array(pixels.length),stride=w*4,raw=rawColors.get(path),restore=raw&&raw.width===w&&raw.height===h,solid=SOLID_SHEETS.test(path);let semi=false;
  for(let y=0;y<h;y++) {
   const row=pixels.subarray(y*stride,(y+1)*stride),base=(h-1-y)*stride;data.set(row,base);
   for(let x=3;x<stride;x+=4) {
    const alpha=row[x];
    if(solid) {
     if(restore&&alpha<255) {
      const at=(y*w+(x>>2))*4;
      if(raw.data[at+3]===alpha){data[base+x-3]=raw.data[at];data[base+x-2]=raw.data[at+1];data[base+x-1]=raw.data[at+2];}
     }
     data[base+x]=255;
     continue;
    }
    if(alpha>0&&alpha<255) {
     semi=true;
     if(restore) {
      const at=(y*w+(x>>2))*4;
      if(raw.data[at+3]===alpha){data[base+x-3]=raw.data[at];data[base+x-2]=raw.data[at+1];data[base+x-1]=raw.data[at+2];}
     }
    }
   }
  }
  return {path,w,h,data,semi};
 });
}
function createModelTextures(Three,paths,canvases) {
 if(!Three||typeof Three.DataTexture!=='function'||Three.RGBAFormat===undefined||Three.NearestFilter===undefined)throw new Error('Model textures require Three');
 if(!Array.isArray(paths)||!paths.length||paths.some(path=>typeof path!=='string'||!path.startsWith('textures/'))||!dictionary(canvases))throw new Error('Invalid model texture input');
 const unique=[...new Set(paths)],sources=readSources(unique,canvases);
 const textures=Object.create(null),owned=[];let disposed=false;
 function dispose() {
  if(disposed)return;disposed=true;
  const errors=[];for(const texture of owned)try{texture.dispose();}catch(error){errors.push(error);}
  if(errors.length)throw new AggregateError(errors,'Model texture cleanup failed');
 }
 try {
  for(const {path,w,h,data,semi} of sources) {
   const texture=new Three.DataTexture(data,w,h,Three.RGBAFormat);owned.push(texture);
   if(texture.isTexture!==true||typeof texture.dispose!=='function')throw new Error('Invalid model texture: '+path);
   texture.magFilter=texture.minFilter=Three.NearestFilter;texture.generateMipmaps=false;texture.flipY=false;
   texture.userData={...texture.userData,semi};texture.needsUpdate=true;textures[path]=texture;
  }
 }catch(error){
  try{dispose();}catch(cleanupError){throw new AggregateError([error,cleanupError],'Model texture creation and cleanup failed');}
  throw error;
 }
 return Object.freeze({textures:Object.freeze(textures),
  update(canvases) {
   if(disposed)throw new Error('Model textures are disposed');
   const next=readSources(unique,canvases);
   if(next.some(({path,w,h})=>textures[path].image.width!==w||textures[path].image.height!==h))return false;
   for(const {path,data,semi} of next) {
    const texture=textures[path],previous=texture.image.data;
    let changed=previous.length!==data.length;
    for(let i=0;!changed&&i<data.length;i++)if(previous[i]!==data[i])changed=true;
    if(changed){texture.image.data=data;texture.userData.semi=semi;texture.needsUpdate=true;}
   }
   return true;
  },
  dispose
 });
}

export {FULL, Q, requireShapeThree, readState, sheetRects, crossedPlanes, composeShape, requireRoles, createPrimitiveModels, createPlanarModels, createModelMaterials, createModelTextures, rememberRawColors};
