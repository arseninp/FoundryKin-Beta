/* preview/runtime.mjs — prepared preview, preview and vanilla images. Sources: prepared-preview, preview-images, vanilla-images. Map: docs/index.md */
import {own, dictionary} from '../shared/guards.mjs';
import {createModelMaterials, createModelTextures} from '../builder/core.mjs';
import {prepareBannerPlan, composeBannerCanvases} from './banner.mjs';

/* ── prepared-preview (was catalog/prepared-preview.mjs) ── */
/* Explicit instance lifecycle for resolved previews. Texture loading remains caller-owned. */
function materialRequest(catalog,registry,plan) {
 const sources=plan.parts===undefined?[{model:plan.model,bindings:plan.mode==='sprite'?{sprite:plan.slot}:plan.bindings}]:Object.values(plan.parts).map(part=>{
  const record=catalog.records[part.object.id];
  if(!record)throw new Error('Missing preview part record');
  return {model:record.model,bindings:part.bindings};
 });
 const bindings=Object.create(null),emissiveRoles=[],depthWriteRoles=Object.create(null);
 sources.forEach((source,index)=>{
  const descriptor=registry.get(source.model),roles=descriptor.emissiveRoles??[];
  if(!dictionary(source.bindings)||!Object.keys(source.bindings).length||!Array.isArray(roles))throw new Error('Invalid preview material parts');
  for(const role of roles)if(!Object.hasOwn(source.bindings,role))throw new Error('Missing preview emissive binding');
  for(const [role,path] of Object.entries(source.bindings)) {
   if(!/^[a-z][a-z0-9_]*$/.test(role))throw new Error('Invalid preview material role');
   const key='part_'+index+'_'+role;bindings[key]=path;
   if(descriptor.mode==='sprite'||roles.includes(role))emissiveRoles.push(key);
   if(plan.mode!=='sprite'&&descriptor.mode==='volume'&&Object.hasOwn(descriptor,'depthWrite'))depthWriteRoles[key]=descriptor.depthWrite;
  }
 });
 if(!sources.length)throw new Error('Missing preview material parts');
 return {bindings,descriptor:{mode:'volume',...(emissiveRoles.length?{emissiveRoles}:{}),...(Object.keys(depthWriteRoles).length?{depthWriteRoles}:{})}};
}
function release(root,materials) {
 const geometries=new Set(),errors=[];
 function visit(node){if(node.geometry)geometries.add(node.geometry);for(const child of node.children??[])visit(child);}
 try{if(root.parent)root.parent.remove(root);}catch(error){errors.push(error);}
 try{visit(root);}catch(error){errors.push(error);}
 for(const geometry of geometries)try{if(typeof geometry.dispose==='function')geometry.dispose();}catch(error){errors.push(error);}
 try{materials.dispose();}catch(error){errors.push(error);}
 if(errors.length)throw new AggregateError(errors,'Preview instance cleanup failed');
}
function withPreparedPreview(catalog,registry,Three,resolve) {
 return function(request) {
  const selected=resolve(request),plan=prepareBannerPlan(catalog.records?.[selected.object?.id],selected),build=plan.build.bind(plan);
  const materialPlan=materialRequest(catalog,registry,plan);
  function instantiateResolved(environment,textures) {
   if(!Three||typeof Three.Group!=='function')throw new Error('Prepared preview requires Three.Group');
   if(!dictionary(environment)||!environment.group||typeof environment.group.add!=='function'||typeof environment.group.remove!=='function')throw new Error('Missing prepared preview environment');
   const root=new Three.Group(),materials=createModelMaterials(Three,materialPlan.descriptor,materialPlan.bindings,textures);
   try{build({...environment,group:root,mats:materials.mats});environment.group.add(root);}catch(error){
    try{release(root,materials);}catch(cleanupError){throw new AggregateError([error,cleanupError],'Preview build and cleanup failed');}
    throw error;
   }
   let disposed=false;
   return Object.freeze({group:root,
    update(lookup){if(disposed)throw new Error('Preview instance is disposed');materials.update(lookup);},
    dispose(){if(disposed)return;disposed=true;release(root,materials);}
   });
  }
  const paths=[...new Set(Object.values(materialPlan.bindings))];
  return {...plan,modelResourcePaths:Object.freeze([...paths]),
   instantiate(environment,textures) {
    if(plan.banner)throw new Error('Banner composition requires instantiateCanvases');
    return instantiateResolved(environment,textures);
   },
   instantiateCanvases(environment,canvases) {
    const makeCanvas=environment?.makeCanvas??(()=>{
     if(!globalThis.document||typeof globalThis.document.createElement!=='function')throw new Error('Banner composition requires a canvas factory');
     return globalThis.document.createElement('canvas');
    });
    const upload=lookup=>plan.banner?composeBannerCanvases(plan.banner,lookup,makeCanvas):lookup;
    let batch=createModelTextures(Three,paths,upload(canvases)),instance;
    try{instance=instantiateResolved(environment,batch.textures);}catch(error){
     try{batch.dispose();}catch(cleanupError){throw new AggregateError([error,cleanupError],'Canvas preview creation and cleanup failed');}
     throw error;
    }
    let disposed=false;
    return Object.freeze({group:instance.group,
     update(lookup) {
      if(disposed)throw new Error('Canvas preview is disposed');
      const uploaded=upload(lookup);
      if(batch.update(uploaded)){instance.update(batch.textures);return;}
      const next=createModelTextures(Three,paths,uploaded);
      try{instance.update(next.textures);}catch(error){
       try{next.dispose();}catch(cleanupError){throw new AggregateError([error,cleanupError],'Canvas preview update and cleanup failed');}
       throw error;
      }
      const previous=batch;batch=next;previous.dispose();
     },
     dispose() {
      if(disposed)return;disposed=true;
      const errors=[];
      try{instance.dispose();}catch(error){errors.push(error);}
      try{batch.dispose();}catch(error){errors.push(error);}
      if(errors.length)throw new AggregateError(errors,'Canvas preview cleanup failed');
     }
    });
   }
  };
 };
}

/* ── preview-images (was preview-images.mjs) ── */
/* Read-only texture sources and manual frame helpers. No playback or pack writes. */
function activePack(storage) {
 const raw=storage.getItem('fk070_packs');if(!raw)throw new Error('No saved packs');
 const data=JSON.parse(raw),pack=data?.packs?.find(pack=>pack.id===data.active);
 if(!pack||!Array.isArray(pack.textures))throw new Error('No active pack');
 const textures=Object.create(null);
 for(const row of pack.textures) {
  if(!row.data)continue;
  if(typeof row.path!=='string'||typeof row.data!=='string'||!row.data.startsWith('data:image/png;base64,'))throw new Error('Invalid saved PNG');
  const path='textures/'+row.path.replace(/\.png$/i,'');
  if(own(textures,path)&&textures[path]!==row.data)throw new Error('Ambiguous saved texture: '+path);
  textures[path]=row.data;
 }
 return textures;
}
function imageFrames(image) {
 const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>16384||height>16384||width*height>16777216)throw new Error('Image exceeds review limits');
 return {width,height,count:height>width&&height%width===0?height/width:1};
}
function frameCanvas(image,index,makeCanvas) {
 const {width,height,count}=imageFrames(image);
 if(!Number.isInteger(index)||index<0||index>=count)throw new Error('Invalid source frame');
 const canvas=makeCanvas();canvas.width=width;canvas.height=count>1?width:height;
 const context=canvas.getContext('2d');if(!context)throw new Error('Canvas 2D is unavailable');
 context.imageSmoothingEnabled=false;context.drawImage(image,0,count>1?index*width:0,width,canvas.height,0,0,width,canvas.height);
 return canvas;
}
function createImageSource(loadVanilla,decodePNG,options={}) {
 if(typeof loadVanilla!=='function'||typeof decodePNG!=='function'||!dictionary(options))throw new Error('Invalid image source configuration');
 const timeoutMs=options.timeoutMs??20000,maxEntries=options.maxEntries??32,maxPixels=options.maxPixels??16777216;
 if(!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>2147483647||!Number.isSafeInteger(maxEntries)||maxEntries<1||!Number.isSafeInteger(maxPixels)||maxPixels<1)throw new Error('Invalid image source limits');
 // Optional observer receives metadata only; diagnostic failures never affect image loading.
 const diagnostic=options.onDiagnostic;
 function notify(level,message,details,error){try{if(typeof diagnostic==='function')diagnostic(level,message,details,error)}catch(ignored){}}
 const cache=new Map();let pixels=0;
 function remove(path) {
  const item=cache.get(path);if(!item)return;
  cache.delete(path);pixels-=item.pixels;
 }
 function trim() {
  while(cache.size>maxEntries||pixels>maxPixels)remove(cache.keys().next().value);
 }
 return function(path,overrides) {
  if(typeof path!=='string'||!path.startsWith('textures/')||path.split('/').some(part=>!part||part==='.'||part==='..'))return Promise.reject(new Error('Invalid resource path'));
  if(!dictionary(overrides))return Promise.reject(new Error('Invalid texture overrides'));
  const data=own(overrides,path)?overrides[path]:null,hit=cache.get(path);
  if(hit&&hit.data===data){cache.delete(path);cache.set(path,hit);return hit.promise;}
  remove(path);
  const started=Date.now(),source=data===null?'vanilla':'saved',stage=data===null?'fetch':'decode';
  function details(extra={}){return {path,source,stage,duration:Math.max(0,Date.now()-started),...extra};}
  notify('info','image load started',details());
  const item={data,promise:null,pixels:0};let timer;
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Image load timeout: '+path)),timeoutMs);});
  const operation=Promise.resolve().then(()=>data===null?loadVanilla(path):decodePNG(data));
  item.promise=Promise.race([operation,deadline]).then(image=>{
   if(!image)throw new Error('Missing texture: '+path);
   const dimensions=imageFrames(image);
   if(cache.get(path)===item){item.pixels=dimensions.width*dimensions.height;pixels+=item.pixels;trim();}
   notify('info','image load completed',details({stage:'ready',width:dimensions.width,height:dimensions.height}));
   return image;
  }).catch(error=>{if(cache.get(path)===item)remove(path);notify('error','image load failed',details(),error);throw error;}).finally(()=>clearTimeout(timer));
  cache.set(path,item);trim();return item.promise;
 };
}

/* ── vanilla-images (was catalog/vanilla-images.mjs) ── */
/* Pinned vanilla PNG/TGA transport. Catalog compilation and GPU ownership stay elsewhere. */
const PIN='46ba6ea985fb5a92d79a9419198f10dda14c199d';
const RAW='https://raw.githubusercontent.com/Mojang/bedrock-samples/'+PIN+'/resource_pack/';
const CDN='https://cdn.jsdelivr.net/gh/Mojang/bedrock-samples@'+PIN+'/resource_pack/';
function loadImage(url){
 return new Promise(resolve=>{const image=new Image();image.crossOrigin='anonymous';image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=url;});
}
const MAX_TGA_PIXELS=16777216;
/* Strict TGA reader: any truncated, overflowing or unsupported file is rejected instead of being padded with zeros. */
function decodeTga(buffer){
 const b=new Uint8Array(buffer);if(b.length<18)return null;
 const idLength=b[0],colorMap=b[1],type=b[2],width=b[12]|(b[13]<<8),height=b[14]|(b[15]<<8),bpp=b[16],descriptor=b[17];
 const gray=type===3||type===11,rle=type===10||type===11;
 if(colorMap!==0||!(gray||type===2||type===10)||!(gray?bpp===8:bpp===24||bpp===32)||!width||!height||width*height>MAX_TGA_PIXELS||(descriptor&192)!==0)return null;
 const bytes=bpp>>3,total=width*height,pixels=new Uint8Array(total*bytes);let offset=18+idLength;
 if(!rle){
  if(offset+total*bytes>b.length)return null;
  pixels.set(b.subarray(offset,offset+total*bytes));
 }else{
  let count=0;
  while(count<total){
   if(offset>=b.length)return null;
   const header=b[offset++],length=(header&127)+1,run=(header&128)!==0,need=run?bytes:length*bytes;
   if(count+length>total||offset+need>b.length)return null;
   if(run){for(let i=0;i<length;i++)pixels.set(b.subarray(offset,offset+bytes),(count+i)*bytes);}
   else pixels.set(b.subarray(offset,offset+need),count*bytes);
   offset+=need;count+=length;
  }
 }
 const data=new Uint8ClampedArray(total*4),top=(descriptor&32)!==0,right=(descriptor&16)!==0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const source=((top?y:height-1-y)*width+(right?width-1-x:x))*bytes,target=(y*width+x)*4;
  if(bpp===8){data[target]=data[target+1]=data[target+2]=pixels[source];data[target+3]=255;}
  else{data[target]=pixels[source+2];data[target+1]=pixels[source+1];data[target+2]=pixels[source];data[target+3]=bpp===32?pixels[source+3]:255;}
 }
 return {width,height,data};
}
function loadTga(url){
 return fetch(url).then(response=>{if(!response.ok)throw new Error('TGA request failed');return response.arrayBuffer();}).then(buffer=>{
  const decoded=decodeTga(buffer);if(!decoded)return null;
  const canvas=document.createElement('canvas');canvas.width=decoded.width;canvas.height=decoded.height;
  canvas.getContext('2d').putImageData(new ImageData(decoded.data,decoded.width,decoded.height),0,0);
  return new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=canvas.toDataURL('image/png');});
 }).catch(()=>null);
}
/* Failure report: asks each source once more and records what it answered, so a missing texture says why. */
function probeSource(url){
 return fetch(url).then(response=>{
  if(!response.ok)return 'HTTP '+response.status;
  return response.arrayBuffer().then(buffer=>{
   const bytes=new Uint8Array(buffer);
   return 'HTTP 200, '+bytes.length+' bytes, starts '+Array.from(bytes.subarray(0,8),value=>value.toString(16).padStart(2,'0')).join(' ');
  });
 }).catch(error=>'no response ('+(error&&error.message||error)+')');
}
function loadVanillaImage(path){
 return loadImage(RAW+path+'.png').then(image=>image||loadImage(CDN+path+'.png')).then(image=>image||loadTga(RAW+path+'.tga')).then(image=>image||loadTga(CDN+path+'.tga')).then(image=>{
  if(image)return image;
  return Promise.all([probeSource(RAW+path+'.png'),probeSource(CDN+path+'.png')]).then(([raw,cdn])=>{throw new Error('Missing texture: '+path+' (raw.githubusercontent: '+raw+'; jsDelivr: '+cdn+')');});
 });
}

export {withPreparedPreview, activePack, imageFrames, frameCanvas, createImageSource, decodeTga, loadVanillaImage};
