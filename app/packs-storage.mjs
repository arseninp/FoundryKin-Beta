/* app/packs-storage.mjs — pack data, writer, commits, clearing, import, export and editor save. Map: docs/index.md */
import {dictionary} from '../shared/guards.mjs';
import {decodeTga, encodeTga} from '../shared/tga.mjs';
/* ===== section: fk-pack-files.mjs ===== */
/* Texture files of a pack. A record read from a TGA entry keeps src {ext, bytes, fp}: the original file in base64 and a fingerprint of the PNG preview held in data. While data still matches fp the export writes the original bytes; after an editor save or a replace the file is encoded again as a 32-bit TGA under the same name. A record never exports as both formats. */
function fingerprint(text){
 let hash=0x811c9dc5;
 for(let index=0;index<text.length;index++){hash^=text.charCodeAt(index);hash=Math.imul(hash,0x01000193);}
 return (hash>>>0).toString(16)+':'+text.length;
}
function bytesToBase64(bytes){
 let text='';
 for(let index=0;index<bytes.length;index+=8192)text+=String.fromCharCode.apply(null,bytes.subarray(index,index+8192));
 return btoa(text);
}
/* Every other file of a pack (texture_set.json, other json, lang files, a TGA outside textures/) is kept as pack.files [{name, bytes}]: the path inside the archive and the original bytes in base64. The export writes them back unchanged. The manifest, the icon and the PNG and TGA files of textures/ are not files in this sense. */
function unsafeFile(name){
 return typeof name!=='string'||!name||/[\\\u0000-\u001f]/.test(name)||name.split('/').some(part=>!part||part==='.'||part==='..');
}
function reservedFile(name){
 return /^(?:manifest\.json|pack_icon\.png)$/i.test(name)||/^textures\/.*\.(?:png|tga)$/i.test(name);
}
/* The browser decodes the saved PNG; the colour under fully transparent pixels is not kept by the canvas. */
function pngToRgba(url){
 return new Promise((resolve,reject)=>{
  if(typeof Image==='undefined'||typeof document==='undefined'){reject(new Error('Saved texture could not be decoded'));return;}
  const image=new Image();
  image.onload=()=>{
   try{
    const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    const pixels=context.getImageData(0,0,canvas.width,canvas.height);
    resolve({width:pixels.width,height:pixels.height,data:pixels.data});
   }catch(error){reject(error);}
  };
  image.onerror=()=>reject(new Error('Saved texture could not be decoded'));
  image.src=url;
 });
}
/* Files of a pack as {name, base64}: the textures folder in the order of the pack, then the other files. */
async function exportEntries(pack,toRgba=pngToRgba){
 const entries=[];
 for(const texture of pack.textures){
  const base='textures/'+texture.path,source=texture.src;
  if(!source){entries.push({name:base+'.png',base64:texture.data.split(',')[1]});continue;}
  if(fingerprint(texture.data)===source.fp){entries.push({name:base+'.'+source.ext,base64:source.bytes});continue;}
  const image=await toRgba(texture.data);
  entries.push({name:base+'.tga',base64:bytesToBase64(encodeTga(image.width,image.height,image.data))});
 }
 for(const file of pack.files||[])entries.push({name:file.name,base64:file.bytes});
 return entries;
}
/* The manifest of a pack, for the export and the preview in the pack form. A pack read from an archive keeps its manifest as pack.manifest; the form fields (name, description, version, game version, the first author) and the two ids are laid over it, and every other field (capabilities, dependencies, subpacks, other header fields, other modules, other metadata) is written back as it was. A pack with no stored manifest gets a plain one. */
function versionParts(text){
 const parts=String(text||'').split('.').map(part=>parseInt(part,10)||0);
 while(parts.length<3)parts.push(0);
 return parts.slice(0,3);
}
function buildManifest(pack,headerId,moduleId){
 const base=dictionary(pack.manifest)?pack.manifest:{},version=versionParts(pack.version);
 const header={...(dictionary(base.header)?base.header:{}),name:pack.name,description:pack.desc,uuid:headerId||pack.id,version,min_engine_version:versionParts(pack.game)};
 const modules=Array.isArray(base.modules)?base.modules.slice():[];
 modules[0]={type:'resources',...(dictionary(modules[0])?modules[0]:{}),uuid:moduleId||pack.mod||pack.id.split('').reverse().join(''),version};
 const manifest={...base,format_version:base.format_version===undefined?2:base.format_version,header,modules};
 const metadata=dictionary(base.metadata)?{...base.metadata}:{};
 const others=Array.isArray(metadata.authors)?metadata.authors.slice(1):[],authors=pack.author?[pack.author,...others]:others;
 if(authors.length)metadata.authors=authors;else delete metadata.authors;
 if(Object.keys(metadata).length)manifest.metadata=metadata;else delete manifest.metadata;
 return manifest;
}
/* ===== section: fk-pack-data.mjs ===== */
const {normalizePackData}=(()=>{
/* Validate and normalize the shell's saved record without writing storage. */
function invalid(){throw new Error('Invalid saved pack data');}
function normalizePackData(value){
 if(!dictionary(value)||!Array.isArray(value.packs)||(value.active!=null&&typeof value.active!=='string'))invalid();
 if(value.backupEntries!==undefined&&(!dictionary(value.backupEntries)||Object.values(value.backupEntries).some(entry=>typeof entry!=='string')))invalid();
 for(const pack of value.packs){
  if(!dictionary(pack)||typeof pack.id!=='string'||typeof pack.name!=='string')invalid();
  for(const key of ['author','game','icon','desc','version','mod'])if(pack[key]!=null&&typeof pack[key]!=='string')invalid();
  if(pack.keep!==undefined&&typeof pack.keep!=='boolean')invalid();
  if(pack.textures===undefined)pack.textures=[];
  if(!Array.isArray(pack.textures))invalid();
  for(const texture of pack.textures){
   if(!dictionary(texture)||typeof texture.path!=='string'||typeof texture.data!=='string')invalid();
   if(texture.obj!=null&&typeof texture.obj!=='string')invalid();
   if(texture.all!=null&&(!Array.isArray(texture.all)||texture.all.some(path=>typeof path!=='string')))invalid();
   if(texture.src!=null&&(!dictionary(texture.src)||texture.src.ext!=='tga'||typeof texture.src.bytes!=='string'||typeof texture.src.fp!=='string'))invalid();
  }
  if(pack.files!==undefined){
   if(!Array.isArray(pack.files))invalid();
   for(const file of pack.files)if(!dictionary(file)||unsafeFile(file.name)||reservedFile(file.name)||typeof file.bytes!=='string')invalid();
  }
  if(pack.manifest!==undefined&&!dictionary(pack.manifest))invalid();
  delete pack.fresh;
  pack.author=pack.author||'';pack.game=pack.game||'1.21.0';pack.icon=pack.icon||'';
  pack.desc=pack.desc||'';pack.version=pack.version||'1.0.0';
 }
 return value;
}
return {normalizePackData};
})();
/* ===== section: fk-pack-commits.mjs ===== */
const {createPackCommitter}=(()=>{
/* The shell routes every pack write through this instance.
   Published live data is mutable; the writer snapshot remains private/frozen.
   publish must be a synchronous, non-throwing assignment. Never auto-rebase.
   reloadSaved is only for an explicitly confirmed recovery action. Callers must
   rebuild retries from the newly published data, not reuse an old candidate. */
function createPackCommitter(writer,publish){
 if(!writer||typeof writer.read!=='function'||typeof writer.write!=='function'||typeof publish!=='function')throw new TypeError('Pack writer and publisher are required');
 const copy=value=>JSON.parse(JSON.stringify(value));
 let base=writer.read(),pending=false;
 const initial=copy(base.value);
 function reloadSaved({confirmed=false,active}={}){
  if(confirmed!==true)throw Object.assign(new Error('Reload requires explicit recovery confirmation'),{code:'PACK_RELOAD_CONFIRM_REQUIRED'});
  if(pending)throw Object.assign(new Error('A pack write is still pending'),{code:'PACK_WRITE_BUSY'});
  const saved=writer.read(),live=copy(saved.value);
  if(active!==undefined){
   if(active!==null&&(typeof active!=='string'||!live.packs.some(pack=>pack.id===active)))throw Object.assign(new Error('The draft pack no longer exists in saved data'),{code:'PACK_ACTIVE_REMOVED'});
   live.active=active;
  }
  base=saved;publish(live);return true;
 }
 async function commit(next,options={}){
  if(pending)throw Object.assign(new Error('Another pack write is still pending; retry after it finishes'),{code:'PACK_WRITE_BUSY'});
  pending=true;
  try{
   const saved=await writer.write(base,next,options);
   const live=copy(saved.value);
   base=saved;publish(live);return true;
  }finally{pending=false;}
 }
 return Object.freeze({initial,commit,reloadSaved,busy:()=>pending});
}
return {createPackCommitter};
})();
/* ===== section: fk-pack-writer.mjs ===== */
const {createPackWriter}=(()=>{
/* D02 foundation: loaded by app/shell.js. All writers must share the lock. */
function failure(code,message){return Object.assign(new Error(message),{code});}
function freeze(value){
 const pending=[value];
 while(pending.length){
  const item=pending.pop();
  if(!item||typeof item!=='object'||Object.isFrozen(item))continue;
  for(const child of Object.values(item))if(child&&typeof child==='object')pending.push(child);
  Object.freeze(item);
 }
 return value;
}
function checkSignal(signal){
 if(signal?.aborted)throw signal.reason===undefined?Object.assign(new Error('Pack write cancelled'),{name:'AbortError'}):signal.reason;
}
function createPackWriter({storage,locks,key='fk070_packs'}){
 if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function'||typeof key!=='string'||!key)throw new TypeError('Pack storage and key are required');
 const revisions=new WeakMap();
 function snapshot(raw,value){
  const result=Object.freeze({value:freeze(value)});revisions.set(result,raw);return result;
 }
 return Object.freeze({
  read(){
   const raw=storage.getItem(key);
   return snapshot(raw,normalizePackData(raw===null?{active:null,packs:[]}:JSON.parse(raw)));
  },
  async write(base,next,{signal}={}){
   if(!base||!revisions.has(base))throw failure('PACK_SNAPSHOT_INVALID','Snapshot belongs to another pack writer');
   if(!locks||typeof locks.request!=='function')throw failure('PACK_LOCKS_UNAVAILABLE','Safe pack writes require Web Locks');
   checkSignal(signal);
   const value=normalizePackData(JSON.parse(JSON.stringify(next))),raw=JSON.stringify(value),prepared=snapshot(raw,value),expected=revisions.get(base);
   return locks.request(key+':write',{mode:'exclusive',...(signal?{signal}:{})},()=>{
    checkSignal(signal);
    if(storage.getItem(key)!==expected)throw failure('PACK_WRITE_CONFLICT','Saved packs changed in another tab; local draft was not saved');
    storage.setItem(key,raw);return prepared;
   });
  }
 });
}
return {createPackWriter};
})();
/* ===== section: fk-pack-clear.mjs ===== */
const {createPackClear}=(()=>{
/* D02 clear preparation; shell wiring follows separately.
   commitData must publish live state only after a successful write. */
function createPackClear(options){
 let pending=null;
 function current(operation){return pending===operation&&!operation.controller.signal.aborted&&options.current();}
 function sync(){options.changed?.(!!pending);}
 function leave(){const operation=pending;pending=null;operation?.controller.abort();sync();}
 async function clear(){
  if(pending||!options.current())return false;
  let operation;
  try{
   if(!options.confirm())return false;
   if(!options.current())return false;
   operation={controller:new AbortController()};pending=operation;sync();
   if(!current(operation))return false;
   const result=await options.commitData({active:null,packs:[]},{signal:operation.controller.signal});
   if(result===false)throw new Error('Pack deletion was not saved');
   if(!current(operation))return false;
   options.say('msg.packs_deleted');return true;
  }catch(error){
   if(operation?current(operation):options.current())options.say('msg.save_failed',{detail:error?.message||String(error)});
   return false;
  }finally{
   if(operation&&pending===operation){pending=null;sync();}
  }
 }
 return {clear,leave,busy:()=>!!pending};
}
return {createPackClear};
})();
/* ===== section: fk-pack-import.mjs ===== */
const {createPackImport}=(()=>{
/* Pack import: validates archive entries (PNG and TGA), keeps every other file of the pack as it is, then commits through the shared writer.
   commitData must publish live state only after a successful write. */
/* Not kept: archive junk (__MACOSX, .DS_Store, Thumbs.db, ._ files) and sounds (the sounds folder, sounds.json, audio files); sound support is not built. */
const NOT_KEPT=/(?:^|\/)(?:__MACOSX|\.DS_Store|Thumbs\.db|\._[^/]*)(?:\/|$)|^sounds(?:\/|\.json$)|\.(?:ogg|fsb|wav|mp3|flac)$/i;
function texturePath(name,prefix){
 const path=name.slice((prefix+'textures/').length).replace(/\.(?:png|tga)$/i,'');
 if(!path||path.split('/').some(part=>!part||part==='.'||part==='..')||/[\\\u0000-\u001f]/.test(path))throw new Error('Unsafe texture path: '+name);
 return path;
}
/* Size and first bytes of a file given as base64, for error reports. */
function describeBytes(encoded){
 let head='';
 try{head=Array.from(atob(encoded.slice(0,16)).slice(0,8),char=>char.charCodeAt(0).toString(16).padStart(2,'0')).join(' ');}catch(error){head='unreadable';}
 return Math.floor(encoded.length*3/4)+' bytes, starts '+(head||'empty');
}
/* Some tools write BMP, JPEG or WebP under a .png name and the game still reads them. The browser decodes such a file and it is stored as PNG; outside a browser, or when decoding fails, null is returned and the caller reports the file. */
async function toPngBase64(encoded){
 if(typeof createImageBitmap!=='function'||typeof document==='undefined'||typeof Blob!=='function')return null;
 try{
  const bytes=Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
  const bitmap=await createImageBitmap(new Blob([bytes]));
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const context=canvas.getContext('2d');
  if(!context){if(typeof bitmap.close==='function')bitmap.close();return null;}
  context.drawImage(bitmap,0,0);
  if(typeof bitmap.close==='function')bitmap.close();
  const url=canvas.toDataURL('image/png');
  return url.startsWith('data:image/png;base64,')?url.slice('data:image/png;base64,'.length):null;
 }catch(error){return null;}
}
/* The PNG preview of a .tga entry, made by the strict reader in shared/tga.mjs. The preview is for the screens and the editor only; the file itself is kept in the record. A file the reader rejects, or a missing canvas, gives null. */
async function tgaToPngBase64(encoded){
 if(typeof document==='undefined'||typeof ImageData!=='function')return null;
 try{
  const bytes=Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
  const decoded=decodeTga(bytes.buffer);if(!decoded)return null;
  const canvas=document.createElement('canvas');canvas.width=decoded.width;canvas.height=decoded.height;
  const context=canvas.getContext('2d');if(!context)return null;
  context.putImageData(new ImageData(decoded.data,decoded.width,decoded.height),0,0);
  const url=canvas.toDataURL('image/png');
  return url.startsWith('data:image/png;base64,')?url.slice('data:image/png;base64,'.length):null;
 }catch(error){return null;}
}
function createPackImport(options){
 let pending=null;
 function current(operation){return pending===operation&&!operation.controller.signal.aborted&&options.current();}
 function sync(){options.changed?.(!!pending);}
 function leave(){const operation=pending;pending=null;operation?.controller.abort();sync();}
 async function importFile(file){
  if(!file||pending||!options.current())return false;
  const zip=options.getZip();
  if(!zip){options.say('msg.no_jszip');return false;}
  const operation={controller:new AbortController()};pending=operation;
  let writing=false;
  try{
   sync();
   const root=options.getData(),before=JSON.stringify(root);
   const archive=await zip.loadAsync(file);if(!current(operation))return false;
   const manifest=Object.keys(archive.files).filter(name=>/(^|\/)manifest\.json$/i.test(name)&&!archive.files[name].dir).sort((a,b)=>a.length-b.length)[0];
   if(!manifest){options.say('msg.no_manifest');return false;}
   const prefix=manifest.slice(0,manifest.length-'manifest.json'.length);
   const text=await archive.file(manifest).async('string');if(!current(operation))return false;
   let document;
   try{document=JSON.parse(text.replace(/^\uFEFF/,''));}catch(error){options.say('msg.bad_manifest');return false;}
   const header=document.header||{},modules=document.modules||[];
   const names=Object.keys(archive.files).filter(name=>name.indexOf(prefix+'textures/')===0&&/\.(?:png|tga)$/i.test(name)&&!archive.files[name].dir);
   const textures=[],seen=new Set(),bad=[];let total=0;
   for(const name of names){
    const path=texturePath(name,prefix),key=path.toLowerCase();
    if(seen.has(key))throw new Error('Duplicate texture path: '+name);
    seen.add(key);
    let encoded=await archive.file(name).async('base64');if(!current(operation))return false;
    if(/\.tga$/i.test(name)){
     const png=await tgaToPngBase64(encoded);if(!current(operation))return false;
     const preview=png?'data:image/png;base64,'+png:'';
     total+=encoded.length+preview.length;if(total>4000000){options.say('msg.too_big');return false;}
     textures.push({path,data:preview,src:{ext:'tga',bytes:encoded,fp:fingerprint(preview)}});
     continue;
    }
    if(!encoded.startsWith('iVBORw0KGgo')){
     const converted=await toPngBase64(encoded);if(!current(operation))return false;
     if(!converted){bad.push(name+' ['+describeBytes(encoded)+']');continue;}
     encoded=converted;
    }
    total+=encoded.length;if(total>4000000){options.say('msg.too_big');return false;}
    textures.push({path,data:'data:image/png;base64,'+encoded});
   }
   if(bad.length)throw new Error('Not a PNG file: '+bad.slice(0,3).join('; ')+(bad.length>3?'; ...':'')+' ('+bad.length+' of '+names.length+' textures)');
   const iconFile=archive.file(prefix+'pack_icon.png');
   let icon=iconFile?await iconFile.async('base64'):'';if(!current(operation))return false;
   if(icon&&!icon.startsWith('iVBORw0KGgo')){
    const converted=await toPngBase64(icon);if(!current(operation))return false;
    if(!converted)throw new Error('Not a PNG file: '+prefix+'pack_icon.png ['+describeBytes(icon)+']');
    icon=converted;
   }
   if(options.getData()!==root||JSON.stringify(root)!==before)throw new Error('Packs changed during import; retry the import');
   total+=icon.length;if(total>4000000){options.say('msg.too_big');return false;}
   const files=[];
   for(const name of Object.keys(archive.files)){
    if(name.indexOf(prefix)!==0||archive.files[name].dir)continue;
    const relative=name.slice(prefix.length);
    if(!relative||reservedFile(relative)||NOT_KEPT.test(relative))continue;
    if(unsafeFile(relative))throw new Error('Unsafe file path: '+name);
    const bytes=await archive.file(name).async('base64');if(!current(operation))return false;
    total+=bytes.length;if(total>4000000){options.say('msg.too_big');return false;}
    files.push({name:relative,bytes});
   }
   const kept=dictionary(document);
   if(kept)total+=text.length;
   if(before.length+total*1.4>5000000){options.say('msg.no_space',{mb:Math.round(total/1e5)/10});return false;}
   const name=String(header.name||file.name.replace(/\.[^.]+$/,'')).replace(/[^A-Za-z0-9_\- ]/g,'').trim()||'imported_pack';
   const keep=typeof header.uuid==='string'&&/^[0-9a-f-]{36}$/i.test(header.uuid)&&!root.packs.some(pack=>pack.id===header.uuid);
   const pack={id:keep?header.uuid:options.uuid(),keep,mod:modules[0]&&typeof modules[0].uuid==='string'?modules[0].uuid:'',name,desc:String(header.description||''),version:Array.isArray(header.version)?header.version.join('.'):'1.0.0',game:Array.isArray(header.min_engine_version)?header.min_engine_version.join('.'):'1.21.0',author:document.metadata&&document.metadata.authors&&document.metadata.authors[0]||'',icon:icon?'data:image/png;base64,'+icon:'',textures,...(files.length?{files}:{}),...(kept?{manifest:document}:{})};
   const candidate={...root,active:pack.id,packs:[...root.packs,pack]};
   writing=true;
   const result=await options.commitData(candidate,{signal:operation.controller.signal});
   if(result===false)throw new Error('Imported pack was not saved');
   if(!current(operation))return false;
   options.saved?.(pack);options.say('msg.imported',{name:pack.name,n:textures.length});return true;
  }catch(error){
   if(current(operation))options.say(writing?'msg.save_failed':'msg.archive_unreadable',{detail:error?.message||String(error)});
   return false;
  }finally{
   if(pending===operation){pending=null;sync();}
  }
 }
 return {importFile,leave,busy:()=>!!pending};
}
return {createPackImport};
})();
/* ===== section: fk-editor-save.mjs ===== */
const {createEditorSave}=(()=>{
/* Prepared D02 controller; not connected to the shell yet.
   editor.captureSave() returns {token,files,object}; isSaveCurrent(token)
   and markSaved(token) must reject superseded drafts. commitData returns
   boolean/void or a Promise of either, throwing/rejecting on failure. */
function createEditorSave(options){
 const {getData,editor,commitData}=options;
 let pending=null;
 function current(operation){
  return pending===operation&&!operation.controller.signal.aborted&&options.current()&&getData().active===operation.id&&editor.isSaveCurrent(operation.token);
 }
 function sync(){options.changed?.(!!pending);}
 function leave(){
  const operation=pending;pending=null;
  operation?.controller.abort();sync();
 }
 async function save(){
  if(pending||!options.current())return false;
  let operation;
  try{
   const root=getData(),pack=root.packs.find(value=>value.id===root.active);
   if(!pack){options.say('msg.no_active_pack');return false;}
   const captured=editor.captureSave();
   if(!captured){options.say('msg.editor_not_ready');return false;}
   if(!captured.files.length){options.say('msg.edit_texture_first');return false;}
   const textures=pack.textures.slice();
   for(const file of captured.files){
    const path=file.path.replace(/^textures\//,'').replace(/\.png$/,'');
    const previous=textures.find(texture=>texture.path===path);
    for(let index=textures.length-1;index>=0;index--)if(textures[index].path===path)textures.splice(index,1);
    const record={path,data:file.data};
    if(previous&&previous.src)record.src=previous.src;
    if(captured.object?.id){record.obj=captured.object.id;record.all=captured.object.paths.slice();}
    textures.push(record);
   }
   const candidate={...root,packs:root.packs.map(value=>value===pack?{...pack,textures}:value)};
   operation={id:pack.id,token:captured.token,controller:new AbortController()};
   pending=operation;sync();
   if(!current(operation)||getData()!==root)return false;
   const result=await commitData(candidate,{signal:operation.controller.signal});
   if(result===false)throw new Error('Editor textures were not saved');
   if(!current(operation))return false;
   if(editor.markSaved(operation.token)!==true)return false;
   options.say('msg.added',{name:pack.name,n:captured.files.length});
   return true;
  }catch(error){
   if(operation?current(operation):options.current())options.say('msg.save_failed',{detail:error?.message||String(error)});
   return false;
  }finally{
   if(operation&&pending===operation){pending=null;sync();}
  }
 }
 return {save,leave,busy:()=>!!pending};
}
return {createEditorSave};
})();
export {normalizePackData, createPackCommitter, createPackWriter, createPackClear, createPackImport, createEditorSave, exportEntries, buildManifest, fingerprint};
