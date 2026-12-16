/* app/packs-screens.mjs — pack list, form and textures screens. Map: docs/index.md */
/* ===== section: fk-pack-list.mjs ===== */
const {mountPackList}=(()=>{
/* Pack-list presentation and action lifecycle; the shell owns data and persistence. */
const mounted=new WeakSet();
function mountPackList(list,options){
 if(mounted.has(list))throw new Error('Pack list already mounted');
 mounted.add(list);
 const {getData,t,escape:esc}=options;
 function bytes(pack){let n=0;for(const x of pack.textures)n+=Math.max(0,(x.data.length-x.data.indexOf(',')-1)*3/4);if(pack.icon)n+=Math.max(0,(pack.icon.length-pack.icon.indexOf(',')-1)*3/4);return n;}
 function sizeText(n){return n>=1048576?t('pack.size_mb',{n:(n/1048576).toFixed(1)}):t('pack.size_kb',{n:Math.round(n/1024)});}
 let pending=null;
 function current(operation){return pending===operation&&!operation.controller.signal.aborted&&options.current();}
 function finish(operation){if(pending===operation){pending=null;list.inert=false;}}
 function leave(){const operation=pending;pending=null;list.inert=false;operation?.controller.abort();}
 function render(){
  leave();
  const data=getData();
  if(!data.packs.length)list.innerHTML='<p class="lbl">'+esc(t('packs.empty'))+'</p>';
  else list.innerHTML=data.packs.map(pack=>{
   const id=esc(pack.id);
   return '<div class="card fkBubble"><div class="pk"><img src="'+esc(pack.icon||options.icon)+'" alt=""><div class="n"><b>'+esc(pack.name)+'</b><span class="lbl">'+esc(t('pack.card_sub',{version:pack.version,n:pack.textures.length})+' · '+sizeText(bytes(pack)))+'</span></div></div>'+
    '<div class="acts"><button class="btn" data-kind="action" data-a="open" data-id="'+id+'">'+esc(t('act.textures'))+'</button><button class="btn" data-a="exp" data-id="'+id+'">'+esc(t('act.export'))+'</button><button class="btn" data-a="edit" data-id="'+id+'">'+esc(t('act.edit'))+'</button><button class="btn" data-kind="danger" data-a="del" data-id="'+id+'">'+esc(t('act.delete'))+'</button></div></div>';
  }).join('');
  options.renderBackups?.();
 }
 list.addEventListener('click',async event=>{
  if(pending||!options.current())return;
  const node=event.target.closest('[data-a]');if(!node)return;
  const id=node.dataset.id,action=node.dataset.a,pack=getData().packs.find(pack=>pack.id===id);
  if(!pack||!['open','edit','exp','del'].includes(action))return;
  let operation,selected;
  try{
   if(action==='del'&&!options.confirmDelete(pack))return;
   operation={controller:new AbortController()};pending=operation;list.inert=true;
   const writeOptions={signal:operation.controller.signal};
   const result=action==='del'?options.deletePack(id,writeOptions):options.select(id,writeOptions);
   const accepted=result&&typeof result.then==='function'?await result:result;
   if(action==='del'?accepted!==true:accepted===false)throw new Error('Pack action was not saved');
   if(!current(operation))return;
   if(action!=='del'){selected=getData().packs.find(pack=>pack.id===id);if(!selected)return;}
  }catch(error){
   if(operation?current(operation):options.current())options.fail(error);
   operation?.controller.abort();return;
  }finally{if(operation)finish(operation);}
  if(action==='del')render();
  if(action==='open')options.open();
  if(action==='edit')options.edit();
  if(action==='exp')options.exportPack(selected);
 });
 return {render,leave,busy:()=>!!pending};
}
return {mountPackList};
})();
/* ===== section: fk-pack-form.mjs ===== */
const {mountPackForm}=(()=>{
/* Shell owns navigation/root. save({signal,candidate,rollback}) returns boolean
   or Promise<boolean>. A candidate-aware host rolls back staging before writing
   the detached candidate, publishing live state only after acknowledgement. */
function mountPackForm(document,options){
 const $=selector=>document.querySelector(selector);
 let draftIcon='',generation=0,pendingIcon=null,pendingSave=null;
 function sync(){
  $('#s-edit').inert=!!pendingSave;$('#eSave').disabled=!!(pendingSave||pendingIcon);
 }
 function cancelIcon(){
  generation++;
  const request=pendingIcon;pendingIcon=null;
  if(request&&request.readyState===1)request.abort();
  sync();
 }
 function rollback(request){
  const {data,pack,isNew,before,after,previousActive}=request;
  if(options.getData()!==data)return;
  const index=data.packs.indexOf(pack);if(index<0)return;
  if(isNew)data.packs.splice(index,1);
  else for(const key of Object.keys(before))if(pack[key]===after[key])pack[key]=before[key];
  if(data.active===pack.id)data.active=previousActive;
 }
 function leave(){
  cancelIcon();
  const request=pendingSave;pendingSave=null;
  if(request){rollback(request);request.controller.abort();}
  sync();
 }
 function fill(){
  leave();
  const pack=options.isNew()?null:options.active();if(!options.isNew()&&!pack)return;
  const value=pack||{name:'',author:'',desc:'',version:'',game:'',icon:''};
  $('#eName').value=value.name;$('#eAuthor').value=value.author;$('#eDesc').value=value.desc;
  $('#eVer').value=value.version;$('#eGame').value=value.game;
  draftIcon=value.icon||'';$('#eIco').src=draftIcon||options.icon;
  $('#eJson').value=pack?JSON.stringify(options.manifest(pack),null,2):'';
  options.setDirty(false);
 }
 document.querySelectorAll('#s-edit input[type=text]').forEach(input=>input.addEventListener('input',()=>options.setDirty(true)));
 $('#eIcoF').onchange=function(){
  if(pendingSave)return;
  const file=this.files[0];this.value='';if(!file)return;
  if(file.type!=='image/png'){options.say('msg.file_unreadable');return;}
  cancelIcon();const token=generation,isNew=options.isNew(),pack=options.active();
  function current(){return token===generation&&options.current()&&options.isNew()===isNew&&options.active()===pack;}
  const request=new FileReader();pendingIcon=request;sync();
  function complete(){const valid=current();if(pendingIcon===request){pendingIcon=null;sync();}return valid;}
  request.onload=function(){if(!complete())return;draftIcon=request.result;$('#eIco').src=draftIcon;options.setDirty(true);};
  request.onerror=function(){if(complete())options.say('msg.file_unreadable');};
  request.onabort=complete;
  try{request.readAsDataURL(file);}catch(error){if(complete())options.say('msg.file_unreadable');}
 };
 $('#eIcoX').onclick=function(){
  if(pendingSave||(!draftIcon&&!pendingIcon))return;
  if(!confirm(options.t('confirm.remove_icon')))return;
  cancelIcon();draftIcon='';$('#eIco').src=options.icon;options.setDirty(true);
 };
 function finish(request,ok,error){
  if(pendingSave!==request)return;
  const current=request.token===generation&&options.current()&&options.isNew()===request.isNew&&(options.active()?.id===request.pack.id||(ok!==true&&options.getData()===request.data&&request.data.active===request.previousActive));
  pendingSave=null;if(ok!==true)rollback(request);sync();
  if(!current)return;
  if(ok===true){options.saved();fill();options.say('msg.saved');}
  else if(error)options.say('msg.save_failed',error);
 }
 function failed(error){return {detail:error?.message||String(error)};}
 $('#eSave').onclick=function(){
  if(pendingSave||pendingIcon)return;
  const raw=$('#eName').value.trim(),name=raw.replace(/[^A-Za-z0-9_\- ]/g,'')||(!raw?'my_pack':'');
  if(!name){options.say('msg.name_latin');return;}
  const isNew=options.isNew(),data=options.getData(),pack=isNew?{id:options.uuid(),name,desc:'',version:'1.0.0',game:'1.21.0',author:'',icon:'',textures:[]}:options.active();
  if(!pack)return;
  const controller=new AbortController(),previousActive=data.active,before={name:pack.name,author:pack.author,desc:pack.desc,version:pack.version,game:pack.game,icon:pack.icon};
  pack.name=name;pack.author=$('#eAuthor').value.trim();pack.desc=$('#eDesc').value.trim();
  pack.version=$('#eVer').value.trim()||'1.0.0';pack.game=$('#eGame').value.trim()||'1.21.0';pack.icon=draftIcon;
  if(isNew)data.packs.push(pack);
  data.active=pack.id;
  const after=Object.fromEntries(Object.keys(before).map(key=>[key,pack[key]]));
  const request={data,pack,isNew,before,after,previousActive,token:generation,controller};
  pendingSave=request;
  let result;
  try{
   const candidate=JSON.parse(JSON.stringify(data));
   result=options.save({signal:request.controller.signal,candidate,rollback:()=>rollback(request)});
   if(result&&typeof result.then==='function'){sync();return Promise.resolve(result).then(ok=>finish(request,ok),error=>finish(request,false,failed(error)));}
  }catch(error){finish(request,false,failed(error));return;}
  finish(request,result);
 };
 sync();
 return {fill,leave,busy:()=>!!pendingSave};
}
return {mountPackForm};
})();
/* ===== section: fk-pack-textures.mjs ===== */
const {mountPackTextures}=(()=>{
/* Saved-texture presentation and action lifecycle; the shell owns commits and editor state. */
const mounted=new WeakSet();
function mountPackTextures(list,options){
 if(mounted.has(list))throw new Error('Pack textures already mounted');
 mounted.add(list);
 const {getData,t,escape:esc}=options;
 let pending=null;
 function active(root){return root.packs.find(pack=>pack.id===root.active);}
 function current(operation){return pending===operation&&!operation.controller.signal.aborted&&options.current()&&getData().active===operation.id;}
 function finish(operation){if(pending===operation){pending=null;list.inert=false;}}
 function leave(){const operation=pending;pending=null;list.inert=false;operation?.controller.abort();}
 function begin(id){const operation={id,controller:new AbortController()};pending=operation;list.inert=true;return operation;}
 function context(index){const root=getData(),pack=active(root),texture=pack?.textures[index];return texture?{root,pack,texture,path:texture.path,data:texture.data}:null;}
 function unchanged(value,operation){return current(operation)&&getData()===value.root&&active(value.root)===value.pack&&value.pack.textures.includes(value.texture)&&value.texture.path===value.path&&value.texture.data===value.data;}
 function commit(value,textures,operation){return options.commitData({...value.root,packs:value.root.packs.map(pack=>pack===value.pack?{...pack,textures}:pack)},{signal:operation.controller.signal});}
 function fail(error,key){options.say(key,{detail:error&&error.message||String(error)});}
 function groups(pack){
  const result=[],index=new Map();
  for(const [textureIndex,texture] of pack.textures.entries()){
   const key=texture.obj?'o:'+texture.obj:'f:'+texture.path;
   if(!index.has(key)){index.set(key,result.length);result.push({obj:texture.obj||null,all:texture.all||null,items:[]});}
   const group=result[index.get(key)];if(!group.all&&texture.all)group.all=texture.all;
   group.items.push({texture,index:textureIndex});
  }
  return result;
 }
 function render(){
  leave();const pack=active(getData());
  if(!pack){list.innerHTML='';return;}
  if(!pack.textures.length){list.innerHTML='<p class="lbl">'+esc(t('tex.empty'))+'</p>';return;}
  list.innerHTML=groups(pack).map(group=>{
   let shown=group.items[0];
   if(group.all){for(const path of group.all){const item=group.items.find(item=>'textures/'+item.texture.path===path);if(item){shown=item;break;}}}
   const title=group.obj?options.nice(group.obj):group.items[0].texture.path;
   let sub='';
   if(group.obj&&group.all){const have=new Set(group.items.map(item=>'textures/'+item.texture.path));const count=group.all.filter(path=>have.has(path)).length;sub='<span class="lbl">'+esc(t('tex.edited_of',{n:count,total:group.all.length}))+'</span>';}
   const rows=group.items.map(item=>{
    const i=item.index;
    return '<div class="row"><span class="lbl" style="flex:1 1 100%;margin:0;word-break:break-all">'+esc(item.texture.path)+'</span>'+
     '<button class="btn" data-a="edit" data-i="'+i+'">'+esc(t('act.edit'))+'</button><label class="btn" for="rep'+i+'">'+esc(t('ui.replace'))+'</label><input type="file" id="rep'+i+'" accept="image/png" data-a="rep" data-i="'+i+'"><button class="btn" data-a="png" data-i="'+i+'">'+esc(t('act.export_png'))+'</button><button class="btn" data-kind="danger" data-a="del" data-i="'+i+'">'+esc(t('act.delete'))+'</button></div>';
   }).join('');
   return '<div class="tcard fkBubble"><div class="tx"><img src="'+esc(shown.texture.data)+'" alt=""><div><b>'+esc(title)+'</b><br>'+sub+'</div></div>'+rows+'</div>';
  }).join('');
 }
 function read(file,operation){
  return new Promise((resolve,reject)=>{
   const reader=options.makeReader?options.makeReader():new FileReader(),signal=operation.controller.signal;
   let settled=false;
   function settle(ok,value){if(settled)return;settled=true;reader.onload=reader.onerror=reader.onabort=null;signal.removeEventListener('abort',cancel);if(ok)resolve(value);else reject(value);}
   function cancel(){settle(false,signal.reason);try{if(reader.readyState===1)reader.abort();}catch(error){}}
   reader.onload=()=>settle(true,reader.result);
   reader.onerror=()=>settle(false,new Error('Texture file could not be read'));
   reader.onabort=()=>settle(false,new Error('Texture file reading was cancelled'));
   signal.addEventListener('abort',cancel,{once:true});
   if(signal.aborted){cancel();return;}
   try{reader.readAsDataURL(file);}catch(error){settle(false,error);}
  });
 }
 list.addEventListener('click',async event=>{
  if(pending||!options.current())return;
  const button=event.target.closest('button');if(!button)return;
  const value=context(+button.dataset.i);if(!value)return;
  const action=button.dataset.a;
  if(action==='png'){options.exportPNG(value.texture);return;}
  if(action==='edit'){options.edit(value.texture);return;}
  if(action!=='del')return;
  let operation;
  try{
   if(!options.confirmDelete(value.texture))return;
   operation=begin(value.pack.id);if(!unchanged(value,operation))return;
   const result=commit(value,value.pack.textures.filter(texture=>texture!==value.texture),operation);
   if((result&&typeof result.then==='function'?await result:result)===false)throw new Error('Texture deletion was not saved');
   if(!current(operation))return;
  }catch(error){if(operation?current(operation):options.current())fail(error,'msg.save_failed');operation?.controller.abort();return;}
  finally{if(operation)finish(operation);}
  render();
 });
 list.addEventListener('change',async event=>{
  const input=event.target;if(input.dataset.a!=='rep'||!input.files?.[0])return;
  const file=input.files[0];input.value='';
  if(pending||!options.current())return;
  const value=context(+input.dataset.i);if(!value)return;
  let operation,reading=true;
  try{
   if(!options.confirmReplace(value.texture))return;
   operation=begin(value.pack.id);if(!unchanged(value,operation))return;
   const data=await read(file,operation);if(!unchanged(value,operation))return;
   reading=false;
   const textures=value.pack.textures.map(texture=>texture===value.texture?{...texture,data}:texture);
   const result=commit(value,textures,operation);
   if((result&&typeof result.then==='function'?await result:result)===false)throw new Error('Texture replacement was not saved');
   if(!current(operation))return;
  }catch(error){if(operation?current(operation):options.current())fail(error,reading?'msg.file_unreadable':'msg.save_failed');operation?.controller.abort();return;}
  finally{if(operation)finish(operation);}
  render();options.say('msg.texture_replaced');
 });
 return {render,leave,busy:()=>!!pending};
}
return {mountPackTextures};
})();
export {mountPackList, mountPackForm, mountPackTextures};
