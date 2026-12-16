/* app/backups.mjs — pack backups: store, host and screens. Map: docs/index.md */
import {own, dictionary} from '../shared/guards.mjs';
/* ===== section: fk-backup-store.mjs ===== */
const {createPackBackupStore}=(()=>{
/* One local checkpoint per pack. The shell owns live packs, navigation and notifications. */
const PREFIX='fk070_backup:';
/* Reads stay synchronous; async write adapters must be awaited by their callers. */
function checkSignal(signal){
  if(signal?.aborted)throw signal.reason===undefined?Object.assign(new Error('Backup operation cancelled'),{name:'AbortError'}):signal.reason;
}
function complete(result,value){
  function accepted(result){if(result===false)throw new Error('Backup storage refused the write');return value;}
  return result&&typeof result.then==='function'?Promise.resolve(result).then(accepted):accepted(result);
}
function packId(id){if(typeof id!=='string'||!id.trim()||id.length>128)throw new Error('Invalid backup pack ID');return id;}
function validatePack(pack){
  if(!dictionary(pack))throw new Error('Invalid backup pack');
  packId(pack.id);
  for(const key of ['name','desc','version','game','author','icon','mod']){
    if(pack[key]!==undefined&&typeof pack[key]!=='string')throw new Error('Invalid backup pack field: '+key);
  }
  if(typeof pack.name!=='string'||!Array.isArray(pack.textures))throw new Error('Missing backup pack data');
  if(pack.keep!==undefined&&typeof pack.keep!=='boolean')throw new Error('Invalid backup pack keep flag');
  const paths=new Set();
  for(const texture of pack.textures){
    if(!dictionary(texture)||typeof texture.path!=='string'||!texture.path||paths.has(texture.path)||typeof texture.data!=='string'||!texture.data.startsWith('data:image/png;base64,'))throw new Error('Invalid backup texture');
    if(texture.obj!==undefined&&typeof texture.obj!=='string')throw new Error('Invalid backup texture owner');
    if(texture.all!==undefined&&(!Array.isArray(texture.all)||texture.all.some(path=>typeof path!=='string')))throw new Error('Invalid backup texture paths');
    paths.add(texture.path);
  }
  return pack;
}
function decode(raw,id){
  const entry=JSON.parse(raw);
  if(!dictionary(entry)||entry.schema!==1||entry.packId!==id||typeof entry.name!=='string'||typeof entry.createdAt!=='string'||!Number.isFinite(Date.parse(entry.createdAt)))throw new Error('Invalid or unsupported pack backup');
  validatePack(entry.pack);
  if(entry.pack.id!==id)throw new Error('Backup pack ID mismatch');
  return entry;
}
function createPackBackupStore(storage,now=()=>new Date()){
  function key(id){return PREFIX+packId(id);}
  function read(id){const raw=storage.getItem(key(id));return raw===null?null:decode(raw,id);}
  function save(pack,name='',options={}){
    checkSignal(options.signal);
    validatePack(pack);
    if(typeof name!=='string')throw new Error('Invalid backup name');
    const id=pack.id,previous=read(id);
    if(previous&&!options.replace)throw new Error('A backup already exists for this pack');
    if(options.replace&&!previous)throw new Error('The backup to replace no longer exists');
    if(options.expectedCreatedAt!==undefined&&(!previous||previous.createdAt!==options.expectedCreatedAt))throw new Error('The backup changed; reopen the backup screen');
    const entry={schema:1,packId:id,name:name.trim(),createdAt:now().toISOString(),pack};
    const raw=JSON.stringify(entry),snapshot=decode(raw,id);
    return complete(storage.setItem(key(id),raw,{signal:options.signal}),snapshot);
  }
  function remove(id,options={}){
    checkSignal(options.signal);
    const k=key(id);if(storage.getItem(k)===null)return false;
    return complete(storage.removeItem(k,{signal:options.signal}),true);
  }
  function restore(id){const entry=read(id);if(!entry)throw new Error('No backup exists for this pack');return entry.pack;}
  return {read,save,remove,restore};
}
return {createPackBackupStore};
})();
/* ===== section: fk-backups.mjs ===== */
const {validateBackupImages,createPackBackupUI}=(()=>{
/* Pack backup screens only. The shell owns routing and commits to live pack data. */
const TEXT={
 en:{create:'Create backup',restore:'Restore backup',remove:'Delete backup',title:'Backup',name:'Backup name (optional)',placeholder:'Leave blank to use the creation date and time',empty:'No backup for this pack.',local:'Stored only in this browser. Clearing site data can remove the pack and its backup.',warning:'A backup uses additional device storage. Browser storage limits may leave less room for new textures, packs and other app data. Further saves may fail when storage is full. You can delete the backup without deleting the pack.',restoring:'Checking backup images…',restored:'Pack restored from backup.',created:'Backup created.',deleted:'Backup deleted.',deleteConfirm:'Delete only the backup? The current pack will remain unchanged.',restoreConfirm:'Replace the current saved state of this pack with its backup? Other packs will not be changed. The backup will remain available.',failed:'Could not complete the backup operation.',quota:'Not enough browser storage. The current pack and its backup have not been changed.',changed:'The pack or backup changed. Open the screen again.',unavailable:'The backup cannot be read. You can delete this backup separately.'},
 ru:{create:'Создать бэкап',restore:'Восстановить бэкап',remove:'Удалить бэкап',title:'Бэкап',name:'Название бэкапа (необязательно)',placeholder:'Без названия — дата и время создания',empty:'Для этого пака бэкапа пока нет.',local:'Хранится только в этом браузере. При удалении данных сайта можно потерять пак и его бэкап.',warning:'Бэкап занимает дополнительное место на устройстве. Из-за ограничений хранилища браузера места для новых текстур, паков и других данных приложения может стать меньше. При нехватке места дальнейшее сохранение может не пройти. Бэкап можно удалить отдельно от пака.',restoring:'Проверяем изображения бэкапа…',restored:'Пак восстановлен из бэкапа.',created:'Бэкап создан.',deleted:'Бэкап удалён.',deleteConfirm:'Удалить только бэкап? Текущий пак останется без изменений.',restoreConfirm:'Заменить текущее сохранённое состояние этого пака его бэкапом? Остальные паки не изменятся. Бэкап останется доступен.',failed:'Не удалось выполнить действие с бэкапом.',quota:'Недостаточно места в хранилище браузера. Текущий пак и его бэкап не изменены.',changed:'Пак или бэкап изменился. Откройте экран заново.',unavailable:'Не удалось прочитать бэкап. Его можно удалить отдельно.'}
};
async function validateBackupImages(pack,makeImage=()=>new Image(),valid=()=>true){
 for(const data of [...pack.textures.map(texture=>texture.data),...(pack.icon?[pack.icon]:[])]){
  if(!valid())throw new Error('Backup check cancelled');
  if(typeof data!=='string'||!data.startsWith('data:image/'))throw new Error('Invalid backup image source');
  await new Promise((resolve,reject)=>{
   const image=makeImage();
   image.onload=()=>{
    const w=image.naturalWidth,h=image.naturalHeight;
    image.onload=image.onerror=null;
    if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w>16384||h>16384||w*h>16777216)reject(new Error('Backup image exceeds editor limits'));
    else resolve();
   };
   image.onerror=()=>{image.onload=image.onerror=null;reject(new Error('Backup image decode failed'));};
   image.src=data;
  });
 }
}
function createPackBackupUI(options){
 const {document:doc,store,getPack,isCurrent,openScreen,back,notice,commitRestore}=options;
 if(doc.getElementById('s-backup'))throw new Error('Backup UI already mounted');
 const ask=options.confirmAction||((message)=>confirm(message));
 let draft=null,generation=0,pending=false,pendingController=null,rows=new Map();
 function t(key){return TEXT[options.lang()==='ru'?'ru':'en'][key];}
 function el(tag,cls,text){const node=doc.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
 function button(key,action,kind){const node=el('button','btn');node.type='button';node.dataset.backupLabel=key;if(kind)node.dataset.kind=kind;node.textContent=t(key);node.addEventListener('click',action);return node;}
 const list=doc.getElementById('packList');
 const screen=el('section','screen'),form=el('form'),packName=el('p','fkBackupPack'),label=el('label','lbl fkBackupName'),input=el('input'),warning=el('div','tcard fkBackupWarning'),warningText=el('p'),localText=el('p','lbl'),formError=el('p','lbl fkNote'),submitRow=el('div','row'),submit=el('button','btn');
 /* The form error is a burgundy note (see the status template); it has no text, and so no frame, until something fails. */
 function setFormError(text){formError.textContent=text;if(text)formError.dataset.status='danger';else delete formError.dataset.status;}
 screen.id='s-backup';input.type='text';input.id='backupName';input.autocomplete='off';label.htmlFor=input.id;input.setAttribute('aria-describedby','backupWarning');warning.id='backupWarning';warning.dataset.status='warning';
 submit.type='submit';submit.dataset.kind='action';formError.setAttribute('role','alert');warning.appendChild(warningText);warning.appendChild(localText);submitRow.appendChild(submit);
 for(const node of [packName,label,input,warning,formError,submitRow])form.appendChild(node);
 screen.appendChild(form);doc.getElementById('screens').appendChild(screen);
 function errorText(error){return error&&error.name==='QuotaExceededError'?t('quota'):t('failed')+(error&&error.message?' '+error.message:'');}
 function busy(on){pending=on;input.disabled=submit.disabled=on;for(const row of rows.values())for(const node of row.actions.children)node.disabled=on;}
 function cancel(){generation++;const controller=pendingController;pendingController=null;busy(false);controller?.abort();}
 function begin(){
  const controller=new AbortController(),operation={ticket:++generation,controller,signal:controller.signal};
  pendingController=controller;busy(true);return operation;
 }
 function current(operation,id,mode){return operation.ticket===generation&&!operation.signal.aborted&&isCurrent(id,mode);}
 function finish(operation){if(operation.ticket===generation){pendingController=null;busy(false);}}
 function fail(id,error){const row=rows.get(id);if(row){row.error.hidden=false;row.error.textContent=errorText(error);}}
 function renderCards(){
  cancel();const previous=rows;rows=new Map();
  for(const card of list.querySelectorAll('.card')){
   const texture=card.querySelector('[data-a="open"]'),id=texture&&texture.dataset.id;
   if(!id||!getPack(id))continue;
   let row=previous.get(id);
   if(!row||row.card!==card){
    const info=el('p','lbl'),error=el('p','lbl'),actions=el('div','fkBackupActions');error.setAttribute('role','alert');
    const name=card.querySelector('.pk .n');name.appendChild(info);name.appendChild(error);
    const group=card.querySelector('.acts');group.insertBefore(actions,texture.nextSibling);
    row={card,info,error,actions,create:button('create',()=>open(id)),restore:button('restore',()=>restore(id)),remove:button('remove',()=>remove(id),'danger')};
    for(const node of [row.create,row.restore,row.remove])actions.appendChild(node);
   }
   rows.set(id,row);row.error.textContent='';row.error.hidden=true;
   let entry=null,broken=false;
   try{entry=store.read(id);}catch(error){broken=true;row.error.hidden=false;row.error.textContent=t('unavailable');}
   row.info.textContent=entry?t('title')+': '+(entry.name||new Date(entry.createdAt).toLocaleString(options.lang()==='ru'?'ru-RU':'en-US')):t('empty');
   row.create.hidden=!!entry||broken;row.restore.hidden=!entry;row.remove.hidden=!entry&&!broken;
   for(const node of row.actions.children)node.textContent=t(node.dataset.backupLabel);
  }
 }
 function renderScreen(){
  if(!draft)return;
  const pack=getPack(draft.id);packName.textContent=pack?pack.name:'';
  label.textContent=t('name');input.placeholder=t('placeholder');warningText.textContent=t('warning');localText.textContent=t('local');submit.textContent=t('create');
 }
 function open(id){
  if(pending||!isCurrent(id,'create')||!getPack(id))return;
  try{if(store.read(id)){renderCards();return;}}catch(error){fail(id,error);return;}
  cancel();draft={id,initial:''};input.value='';setFormError('');renderScreen();openScreen('backup',id);
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(!draft||pending||!isCurrent(draft.id,'backup'))return;
  const owner=draft,pack=getPack(owner.id);if(!pack){setFormError(t('changed'));return;}
  let operation;
  try{
   operation=begin();setFormError('');
   const result=store.save(pack,input.value,{signal:operation.signal});
   if(result&&typeof result.then==='function')await result;
   if(!current(operation,owner.id,'backup')||draft!==owner)return;
  }catch(error){
   if(draft===owner&&(!operation||current(operation,owner.id,'backup')))setFormError(errorText(error));
   operation?.controller.abort();return;
  }finally{if(operation)finish(operation);}
  draft=null;back();notice(t('created'));
 });
 async function remove(id){
  if(pending||!isCurrent(id,'create')||!getPack(id)||!ask(t('deleteConfirm')))return;
  let operation;
  try{
   operation=begin();
   const result=store.remove(id,{signal:operation.signal});
   if(result&&typeof result.then==='function')await result;
   if(!current(operation,id,'create'))return;
  }catch(error){
   if(!operation||current(operation,id,'create'))fail(id,error);
   operation?.controller.abort();return;
  }finally{if(operation)finish(operation);}
  renderCards();notice(t('deleted'));
 }
 async function restore(id){
  if(pending||!isCurrent(id,'create'))return;
  let entry;try{entry=store.read(id);}catch(error){fail(id,error);return;}
  if(!entry||!ask(t('restoreConfirm')))return;
  const pack=getPack(id),row=rows.get(id);if(!pack||!row)return;
  const before=JSON.stringify(pack),checkpoint=JSON.stringify(entry),managed=options.restoreCompletion==='ui';
  let operation;
  try{
   operation=begin();row.error.hidden=false;row.error.textContent=t('restoring');
   await validateBackupImages(entry.pack,options.makeImage,()=>current(operation,id,'create'));
   if(!current(operation,id,'create'))return;
   if(rows.get(id)!==row||getPack(id)!==pack||JSON.stringify(pack)!==before||JSON.stringify(store.read(id))!==checkpoint)throw new Error(t('changed'));
   const result=commitRestore(entry.pack,pack,{signal:operation.signal,deferAfterRestore:managed});
   const asynchronous=result&&typeof result.then==='function';
   if((asynchronous?await result:result)!==true)throw new Error(t('failed'));
   // Cached synchronous hosts may already have rendered their own completion.
   if((managed||asynchronous)&&(!current(operation,id,'create')||rows.get(id)!==row))return;
  }catch(error){
   if(!operation||current(operation,id,'create'))fail(id,error);
   operation?.controller.abort();return;
  }finally{if(operation)finish(operation);}
  if(managed)options.afterRestore();
  if(operation.ticket===generation)renderCards();
  notice(t('restored'));
 }
 return {open,renderCards,renderScreen,title:()=>t('create'),dirty:()=>pending||!!draft&&input.value!==draft.initial,leave(){cancel();draft=null;},busy:()=>pending};
}
return {validateBackupImages,createPackBackupUI};
})();
/* ===== section: fk-backup-host.mjs ===== */
const {createPackBackupHost}=(()=>{
/* Adapt backup storage to the shell's single saved record; never write during setup. */
function createPackBackupHost(options){
 let staged=null,deleting=false;
 function root(){return staged||options.getData();}
 function entries(){
  const value=root().backupEntries;
  if(value===undefined)return {};
  if(!dictionary(value))throw new Error('Invalid saved backup entries');
  return value;
 }
 function commit(next,writeOptions){if(staged){staged=next;return;}return options.commitData(next,writeOptions);}
 const storage={
  getItem(key){const map=entries();return own(map,key)?map[key]:null;},
  setItem(key,value,writeOptions){return commit({...root(),backupEntries:{...entries(),[key]:value}},writeOptions);},
  removeItem(key,writeOptions){const map={...entries()};delete map[key];return commit({...root(),backupEntries:map},writeOptions);}
 };
 const store=createPackBackupStore(storage);
 const ui=createPackBackupUI({...options,store,restoreCompletion:'ui',commitRestore(snapshot,previous,writeOptions={}){
  const current=options.getData(),index=current.packs.indexOf(previous);
  if(index<0||snapshot.id!==previous.id||!options.isCurrent(previous.id,'create'))throw new Error('Pack changed before restore');
  const packs=current.packs.slice();packs[index]=snapshot;
  function accepted(result){
   if(result===false)throw new Error('Pack restore was not saved');
   if(!writeOptions.deferAfterRestore)options.afterRestore();
   return true;
  }
  const result=options.commitData({...current,packs},{signal:writeOptions.signal});
  return result&&typeof result.then==='function'?Promise.resolve(result).then(accepted):accepted(result);
 }});
 function deletePack(id,writeOptions={}){
  const current=options.getData();
  if(!current.packs.some(pack=>pack.id===id))return false;
  if(staged||deleting)throw new Error('Backup operation already in progress');
  staged={...current,active:current.active===id?null:current.active,packs:current.packs.filter(pack=>pack.id!==id)};
  let next;
  try{store.remove(id,writeOptions);next=staged;}
  finally{staged=null;}
  deleting=true;
  function accepted(result){deleting=false;if(result===false)throw new Error('Pack deletion was not saved');return true;}
  function rejected(error){deleting=false;throw error;}
  try{
   const result=options.commitData(next,writeOptions);
   return result&&typeof result.then==='function'?Promise.resolve(result).then(accepted,rejected):accepted(result);
  }catch(error){return rejected(error);}
 }
 return {ui,deletePack};
}
return {createPackBackupHost};
})();
export {createPackBackupStore, validateBackupImages, createPackBackupUI, createPackBackupHost};
