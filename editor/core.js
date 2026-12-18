/* editor/core.js — compiled editor state, selection, playback and pack API. Map: docs/index.md */
/* Compiled editor state; no legacy fallback. */
(function(){
var FK=window.FK,V=window.FKView;
function diagnostic(level,area,message,data,error){try{var log=window.FKLog;if(log){if(error)log.error(area,error,data);else log.add(level,area,message,data)}}catch(ignored){}}
function tt(k,p){return FK.t(k,p)}
var res=16,slots=[],slot=null,cv={},undoS={},redoS={},ph={},fr={},fi={},hs={},encoded={};
var files={},cur='',dirty={},catalog=null,queuedPack=null,rejected=Object.create(null);
var selection=null,unified=null,choice=null,controlTools=null,reader=null,resourceTools=null,iconTools=null,selTok=0;
var comparison=null,compareControls=null;
var $=function(s){return document.querySelector(s)};
try{var H=parent.FKE.host,syncTheme=function(){document.documentElement.setAttribute('data-theme',H.theme()||'light')};syncTheme();H.watchTheme(syncTheme)}catch(e){}
var ed=$('#ed'),ectx=ed.getContext('2d'),listeners=[],stateUi=window.FKModelState.create($('#shapesRow'),function(key){if(!choice||API.busy)return false;var value=stateUi.value(),count=value.preview_count;delete value.preview_count;if(key==='preview_count'){if(!gl)return false;try{V.setCopies(view,count);requestRender()}catch(error){showErr('render',error.message);return false}}else selectCompiled({id:cur,...controlTools.previewControlSelection(choice.plan,{...value,texture:slot})})},{preview:previewStateOption,copies:true});
var S={mode:'search',status:'loading',source:'',count:0,filtered:true,refreshing:false,refreshFailed:'',error:null,errors:[],info:null,message:null},ctx={onHistory:null,onRes:null};
function emit(){listeners.forEach(function(f){try{f(S)}catch(e){}})}
function showErr(code,detail){var last=S.errors[S.errors.length-1];detail=detail||'';if(last&&last.code===code&&last.detail===detail)return;diagnostic('error','editor',detail,{stage:code,id:cur,slot:slot});S.errors.push({code:code,detail:detail});if(S.errors.length>3)S.errors.shift();emit()}
window.addEventListener('error',function(e){showErr('script',(e.message||'')+(e.lineno?' @'+e.lineno:''))});
window.addEventListener('unhandledrejection',function(e){showErr('promise',(e.reason&&e.reason.message)||String(e.reason))});
function say(key,p){S.message=key?{key:key,params:p||{}}:null;$('#msg').textContent=key?tt(key,p):'';emit()}
function ctxOf(k){return cv[k].getContext('2d')}
var stage=$('#stage'),W=stage.clientWidth||360,gl=typeof THREE!=='undefined'&&!!V,view=null,group=null,frames=0,renderFrame=null,resetView=true;
var resourceInfo=document.createElement('div');resourceInfo.id='resourceInfo';resourceInfo.className='fk-edit-part';resourceInfo.hidden=true;stage.parentNode.insertBefore(resourceInfo,stage);
if(!gl)showErr('three_missing');
if(gl){try{view=V.createStage();group=view.group;V.mount(stage)}catch(err){gl=false;showErr('webgl_unavailable',err.message)}}
function requestRender(){if(!gl||S.mode!=='edit'||document.hidden||renderFrame!==null)return;renderFrame=requestAnimationFrame(function(){renderFrame=null;if(!gl||S.mode!=='edit'||document.hidden)return;if(!isFinite(group.rotation.x)||!isFinite(group.rotation.y))group.rotation.set(0,0,0);try{V.render(view,W,Math.min(devicePixelRatio,2));frames++}catch(err){showErr('render',err.message)}})}
function cancelRender(){if(renderFrame!==null){cancelAnimationFrame(renderFrame);renderFrame=null}}
function resizeStage(){if(!gl||S.mode!=='edit'||document.hidden)return;var w=stage.clientWidth;if(w)W=w;requestRender()}
function loadingUi(on,quiet){stateUi.busy(on,quiet);stage.setAttribute('aria-busy',String(on));['#resourceInfo','#ed','#slots','#shapesRow','#frames','#toolsPanel'].forEach(function(sel){var el=$(sel);el.inert=on;el.style.visibility=on&&!quiet?'hidden':''})}
function shownCanvases(){return comparison?comparison.canvases(cv,fi):cv}
function editable(){return !API.busy&&S.mode==='edit'&&!!cv[slot]&&frameTimer===null&&(!comparison||!comparison.isBefore())}
function refreshTex(){if(gl&&view.instance)V.update(view,shownCanvases());requestRender()}
function clearModel(){if(view)V.clear(view)}
function isFlat(){return !!choice&&choice.plan.mode==='sprite'}
function build(){if(!gl)return;if(choice)V.build(view,{plan:choice.plan,canvases:shownCanvases(),count:stateUi.value().preview_count},resetView);else clearModel();resetView=false;requestRender()}
var frameTimer=null,playbackGeneration=0,framePointer=null;
function stopPlayback(){playbackGeneration++;if(frameTimer!==null){clearTimeout(frameTimer);frameTimer=null}frameUi()}
function canPlay(){return !API.busy&&S.mode==='edit'&&!document.hidden&&framePointer===null&&!!choice&&!!fr[slot]&&fr[slot].length>1}
function startPlayback(){
 if(!canPlay()||frameTimer!==null)return;
 var generation=++playbackGeneration,id=slot,selected=choice;
 function tick(){
  if(generation!==playbackGeneration)return;
  if(!canPlay()||slot!==id||choice!==selected){stopPlayback();return}
  try{setFrame((fi[id]+1)%fr[id].length)}catch(error){stopPlayback();showErr('render',error.message);return}
  if(generation===playbackGeneration){frameTimer=setTimeout(tick,1000)}
 }
 frameTimer=setTimeout(tick,1000);frameUi();
}
var framePlay=document.createElement('button');framePlay.type='button';framePlay.id='fPlay';framePlay.className='fkBtn';framePlay.hidden=true;
stage.appendChild(framePlay);
framePlay.addEventListener('pointerdown',function(e){e.stopPropagation()});
framePlay.onclick=function(e){e.stopPropagation();if(frameTimer!==null)stopPlayback();else startPlayback()};
ed.addEventListener('pointerdown',function(e){if(!editable()||framePointer!==null)return;framePointer=e.pointerId;stopPlayback()});
function releaseFramePointer(e){if(e&&e.pointerId!==framePointer)return;framePointer=null;frameUi()}
ed.addEventListener('lostpointercapture',releaseFramePointer);
window.addEventListener('pointerup',releaseFramePointer);window.addEventListener('pointercancel',releaseFramePointer);
window.addEventListener('blur',function(){releaseFramePointer();stopPlayback()});
window.addEventListener('pagehide',stopPlayback);

var drag=null;
stage.addEventListener('pointerdown',function(e){if(!gl||API.busy||S.mode!=='edit'||isFlat()||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',function(e){if(!drag||drag.id!==e.pointerId||isFlat())return;group.rotation.y+=(e.clientX-drag.x)*.01;group.rotation.x=Math.max(-1.4,Math.min(1.4,group.rotation.x+(e.clientY-drag.y)*.01));drag.x=e.clientX;drag.y=e.clientY;requestRender()});
function endDrag(e){if(!e||drag&&drag.id===e.pointerId)drag=null}
stage.addEventListener('pointerup',endDrag);stage.addEventListener('pointercancel',endDrag);stage.addEventListener('lostpointercapture',endDrag);
document.addEventListener('visibilitychange',function(){if(document.hidden){releaseFramePointer();stopPlayback();endDrag();cancelRender()}else resizeStage()});addEventListener('resize',resizeStage);
function clearResourceInfo(){resourceInfo.innerHTML='';resourceInfo.hidden=true}
function resetImages(){stopPlayback();if(comparison)comparison.reset();framePlay.hidden=true;clearModel();cv={};undoS={};redoS={};ph={};fr={};fi={};hs={};encoded={};slots=[];slot=null;resetView=true;$('#slots').innerHTML='';$('#slots').style.display='none';clearResourceInfo()}
/* The owners of the shown files that belong to this card: block records, and the item cards of catalog.items (worn armor, the elytra), whose declared icons are the piece sprites. */
function slotIconLabels(paths){
 var records=new Map();
 for(const path of paths)for(const owner of catalog.resources[path]??[]){
  const object=unified.access.describe(owner.id);
  if(!object||object.card!==choice.plan.object.card)continue;
  if(owner.kind==='block')records.set(owner.id,catalog.records[owner.id]);
  else if(owner.kind==='item'&&catalog.items?.[owner.id])records.set(owner.id,catalog.items[owner.id]);
 }
 return iconTools.iconLabelsForSet([...records.values()],paths);
}
function buildSlotUi(){
 var boxEl=$('#slots'),paths=choice?choice.plan.paths:[],groups=choice&&choice.resourceGroups,iconLabels=choice?slotIconLabels(paths):new Set();
 boxEl.innerHTML='';clearResourceInfo();
 if(choice)try{resourceTools.appendResourceUsage(resourceInfo,unified,choice,FK.lang());resourceInfo.hidden=!resourceInfo.hasChildNodes()}catch(error){clearResourceInfo();showErr('resource_info',error.message)}
 function appendSlot(target,id){
  var button=document.createElement('button'),name=document.createElement('span');button.type='button';name.className='fkResourceName';name.textContent=String(id).split('/').pop();button.appendChild(name);button.title=id;button.dataset.id=id;
  if(iconLabels.has(id)){var badge=document.createElement('span');badge.className='fkResourceIconBadge';badge.textContent='• icon';button.appendChild(badge);button.setAttribute('aria-label',name.textContent+' · icon')}
  button.setAttribute('aria-pressed',String(id===slot));if(id===slot)button.className='on';
  button.onclick=function(){setSlot(id)};target.appendChild(button);
 }
 if(groups)groups.forEach(function(resourceGroup){
  var details=document.createElement('details'),summary=document.createElement('summary'),content=document.createElement('div'),title=document.createElement('span'),value=document.createElement('span');
  details.dataset.group=resourceGroup.key;details.open=resourceGroup.paths.indexOf(slot)>=0;summary.className='fkResourceRow';content.className='seg';
  title.textContent=resourceGroup.label[FK.lang()==='ru'?1:0];value.className='fkStateValue';summary.appendChild(title);summary.appendChild(value);
  function caption(){value.textContent=resourceGroup.paths.length+' '+(details.open?'▾':'▸')}
  caption();details.addEventListener('toggle',caption);details.appendChild(summary);
  resourceGroup.paths.forEach(function(id){appendSlot(content,id)});details.appendChild(content);boxEl.appendChild(details);
 });else paths.forEach(function(id){appendSlot(boxEl,id)});
 boxEl.style.display=paths.length?'flex':'none';frameUi();
}
function setSlot(id){if(choice&&!API.busy)selectCompiled({id:cur,slot:id,form:choice.plan.forms?choice.plan.object.form:undefined,state:choice.plan.state,view:stateUi.value().view})}
function frameUi(){
 var f=fr[slot],n=f?f.length:0,playing=frameTimer!==null;
 $('#frames').style.display=n>1?'flex':'none';
 framePlay.hidden=!choice;
 if(compareControls)compareControls.sync(!!choice,API.busy);updHist();
 if(n>1)$('#fNum').textContent=(fi[slot]+1)+' / '+n;
 framePlay.disabled=!canPlay();if(framePlay.getAttribute('aria-pressed')===String(playing))return;framePlay.setAttribute('aria-pressed',String(playing));
 var label=FK.lang()==='ru'?(playing?'Пауза':'Воспроизвести'):(playing?'Pause':'Play');
 framePlay.title=label;framePlay.setAttribute('aria-label',label);
 framePlay.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">'+(playing?'<path d="M8 5v14M16 5v14"/>':'<path d="m8 5 11 7-11 7Z"/>')+'</svg>';
}
function setFrame(k){if(API.busy)return;var id=slot,f=fr[id];if(!f||k<0||k>=f.length||k===fi[id])return;hs[id][fi[id]]={u:undoS[id],r:redoS[id]};fi[id]=k;cv[id]=f[k];var h=hs[id][k]||{u:[],r:[]};undoS[id]=h.u;redoS[id]=h.r;refreshTex(id);drawEd();frameUi()}
$('#fPrev').onclick=function(){stopPlayback();setFrame(fi[slot]-1)};$('#fNext').onclick=function(){stopPlayback();setFrame(fi[slot]+1)};
function snap(k){var c=cv[k];return ctxOf(k).getImageData(0,0,c.width,c.height)}
function pushUndo(){stopPlayback();var s=undoS[slot];s.push(snap(slot));if(s.length>60)s.shift();redoS[slot]=[];updHist()}
function doUndo(){if(!editable())return;stopPlayback();var s=undoS[slot];if(!s||!s.length)return;redoS[slot].push(snap(slot));ctxOf(slot).putImageData(s.pop(),0,0);touched()}
function doRedo(){if(!editable())return;stopPlayback();var s=redoS[slot];if(!s||!s.length)return;undoS[slot].push(snap(slot));ctxOf(slot).putImageData(s.pop(),0,0);touched()}
function updHist(){if(ctx.onHistory)ctx.onHistory(editable()&&!!(undoS[slot]&&undoS[slot].length),editable()&&!!(redoS[slot]&&redoS[slot].length))}
function resetHist(){slots.forEach(function(s){undoS[s.id]=[];redoS[s.id]=[];hs[s.id]=[]});updHist()}
function drawEd(){var c=shownCanvases()[slot],w=c?c.width:16,h=c?c.height:16;res=w;ed.width=w;ed.height=h;ed.style.aspectRatio=w+' / '+h;ed.style.backgroundSize=(200/w)+'% '+(200/h)+'%';ectx.clearRect(0,0,w,h);if(c)ectx.drawImage(c,0,0);if(ctx.onRes)ctx.onRes(res);updHist()}
function touched(){dirty[slot]=true;delete ph[slot];delete encoded[slot];API.edits++;refreshTex(slot);drawEd()}
async function restoreOriginal(){
 if(!editable()||!selection||!reader)return;
 stopPlayback();
 const id=slot,list=fr[id],selected=choice,edits=API.edits;
 try{
  const image=await reader(id,{});
  if(!editable()||slot!==id||choice!==selected||API.edits!==edits)return;
  const meta=selection.imageMeta(id,image.naturalWidth||image.width,image.naturalHeight||image.height);
  if(meta.frames!==list.length){say('msg.file_unreadable');return}
  const height=Math.max(1,Math.round(meta.res*meta.aspect)),same=list.every(function(frame){return frame.width===meta.res&&frame.height===height});
  if(same)pushUndo();
  list.forEach(function(frame,index){selection.drawFrame(frame,image,index,id)});
  if(!same)resetHist();
  touched();
 }catch(error){diagnostic('error','editor','Restore original failed',{id:cur,slot:id,stage:'restore'},error);say('msg.file_unreadable')}
}
function setRes(n){if(!editable()||n===res||[16,32,64].indexOf(n)<0)return;stopPlayback();var old={};slots.forEach(function(s){old[s.id]=fr[s.id].map(function(f){var c=document.createElement('canvas');c.width=f.width;c.height=f.height;c.getContext('2d').drawImage(f,0,0);return c})});res=n;slots.forEach(function(s){fr[s.id].forEach(function(f,k){var src=old[s.id][k];f.width=n;f.height=Math.max(1,Math.round(src.height*n/src.width));var g=f.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(src,0,0,f.width,f.height)})});resetHist();refreshTex();drawEd();slots.forEach(function(s){dirty[s.id]=true;delete ph[s.id];delete encoded[s.id]});API.edits++}
function packCur(onlyDirty){slots.forEach(function(s){if(ph[s.id]||!cv[s.id]||(onlyDirty&&!dirty[s.id])||(encoded[s.id]&&files[s.id]))return;var fs=fr[s.id],n=fs.length,w=fs[0].width,h=fs[0].height,d;if(n>1){var c=document.createElement('canvas');c.width=w;c.height=h*n;var g=c.getContext('2d');fs.forEach(function(f,k){g.drawImage(f,0,k*h)});d=c.toDataURL('image/png')}else d=fs[0].toDataURL('image/png');files[s.id]={res:w,data:d,frames:n,aspect:h/w};encoded[s.id]=true})}
function familyPaths(id){return selection.compiledFamilyPaths(unified,id)}
function isEdited(id){return familyPaths(id).some(function(p){return dirty[p]})}
function familyFiles(){packCur(true);return familyPaths(cur).filter(function(p){return dirty[p]&&files[p]}).map(function(p){return {path:p+'.png',data:files[p].data}})}
function curFiles(){packCur();var out=[],seen={};slots.forEach(function(s){var f=files[s.id];if(!f)return;var p=s.id;if(!seen[p]){seen[p]=1;out.push({path:p+'.png',data:f.data})}});return out}
function readCompiled(path){if(Object.hasOwn(rejected,path))return Promise.reject(rejected[path]);return reader(path,files[path]?{[path]:files[path].data}:{})}
function makeCanvas(){return document.createElement('canvas')}
function previewStateOption(field,option){
 if(!choice||choice.plan.model!=='banner'||choice.plan.state.ominous||!/^banner_pattern_\d+$/.test(field.key))return null;
 var selected=choice,record=catalog.records[selected.plan.object.id],source=record&&record.source;
 if(!source||source.template!=='banner'||!source.patterns||!Array.isArray(record.paths))return null;
 var path=source.patterns[option.value];
 if(!path||!record.paths.includes(path)||!record.paths.includes(source.base))return null;
 return async function(){
  var edits=API.edits;
  function valid(){return choice===selected&&!API.busy&&API.edits===edits&&S.mode==='edit'&&!document.hidden}
  if(!valid())return null;
  function sourceCanvas(path){
   if(cv[path])return Promise.resolve(cv[path]);
   return readCompiled(path).then(function(image){var canvas=makeCanvas();selection.drawFrame(canvas,image,0,path);return canvas});
  }
  const [base,pattern,tools]=await Promise.all([sourceCanvas(source.base),sourceCanvas(path),import('../preview/banner.mjs')]);
  if(!valid())return null;
  const rendered=tools.composeBannerCanvases({base:source.base,color:'white',layers:[{path,color:'black'}]},{[source.base]:base,[path]:pattern},makeCanvas)[source.base];
  const thumbnail=makeCanvas();thumbnail.width=20;thumbnail.height=40;
  const context=thumbnail.getContext('2d');context.imageSmoothingEnabled=false;
  context.drawImage(rendered,rendered.width/64,rendered.height/64,rendered.width*20/64,rendered.height*40/64,0,0,20,40);
  return thumbnail;
 };
}
async function previewCompiled(id,valid){
 if(!gl||!valid())return null;
 const begin=Date.now();var phase='resolve',next;
 try{
  next=selection.compiledSelection(unified,{id});phase='images';
  const images=await selection.prepareEditorImages(next,readCompiled,makeCanvas,true);
  if(!valid())return null;
  phase='capture';
  return V.capture({plan:next.plan,canvases:Object.fromEntries(Object.entries(images).map(([path,value])=>[path,value.frames[0]]))},256);
 }catch(error){diagnostic('error','preview','Preview failed',{id,model:next&&next.plan.model,slot:next&&next.plan.slot,stage:phase,duration:Date.now()-begin},error);throw error}
}
function cancelCompiled(){stopPlayback();if(comparison)comparison.reset();selTok++;choice=null;clearResourceInfo();API.busy=false;API.quiet=false;API.pending='';loadingUi(false);frameUi()}
/* After a selection is shown, the files of the other view (the icon for the Model view, the model sheets for the Icon view) are read in the background through the same image source, so the Display menu switch finds them in its cache instead of waiting for the network. A failure here is only logged: the switch itself loads whatever is missing. */
function warmOtherView(next){
 try{
  const spec=controlTools.previewMenuSpec(catalog,next.plan);
  if(!spec.schema||!spec.schema.some(function(field){return field.key==='view'}))return;
  const value=stateUi.value();delete value.preview_count;
  const other=selection.compiledSelection(unified,{id:next.sourceId,...controlTools.previewControlSelection(next.plan,{...value,view:next.plan.mode==='sprite'?'model':'sprite',texture:next.plan.slot})});
  other.required.filter(function(path){return !fr[path]}).forEach(function(path){readCompiled(path).catch(function(){diagnostic('warn','selection','Warm-up read failed',{id:next.sourceId,path:path,stage:'warm'})})});
 }catch(error){diagnostic('warn','selection','Warm-up skipped',{id:next.sourceId,stage:'warm'})}
}
async function selectCompiled(request,reopened){
 stopPlayback();
 const token=++selTok,begin=Date.now();var phase='resolve',context={id:request.id,slot:request.slot};
 diagnostic('info','selection','Selection started',{...context,stage:phase,source:reopened?'saved':undefined});
 try{
  const next=selection.compiledSelection(unified,request),same=!reopened&&choice&&choice.plan.object.card===next.plan.object.card;
  context={id:request.id,model:next.plan.model,form:next.plan.object.form,slot:next.plan.slot};phase='prepare';
  if(!API.busy&&!same)packCur(true);
  if(reopened){files[reopened.key]=selection.mkFile(reopened.data,reopened.key);delete rejected[reopened.key];dirty[reopened.key]=true}
  API.pending=request.id;API.loading(same);endDrag();
  const required=same?next.required.filter(path=>!next.editable.includes(path)||!fr[path]):next.required;
  phase='images';
  const images=await selection.prepareEditorImages({...next,required},readCompiled,makeCanvas);
  if(token!==selTok){diagnostic('info','selection','Selection superseded',{...context,stage:phase,duration:Date.now()-begin});return}
  phase='commit';if(!same)resetImages();
  for(const [path,value] of Object.entries(images)){
   if(next.editable.includes(path)){
    if(!fr[path]){fr[path]=value.frames;fi[path]=0;hs[path]=[];undoS[path]=[];redoS[path]=[];encoded[path]=!!files[path];slots.push({id:path})}
    cv[path]=fr[path][fi[path]];
   }else cv[path]=value.frames[0];
  }
  comparison.remember(Object.fromEntries(Object.entries(cv).map(([path,canvas])=>[path,fr[path]||[canvas]])));
  choice=next;cur=next.sourceId;slot=next.plan.slot;resetView=!same;
  $('#shapes').innerHTML='';$('#shapesRow').style.display='none';
  const spec=controlTools.previewMenuSpec(catalog,next.plan);stateUi.select('compiled:'+next.plan.object.card,spec.schema,spec.state);
  phase='build';buildSlotUi();drawEd();build();S.info=selection.compiledInfo(unified,cur);API.loaded(cur);
  warmOtherView(next);
  diagnostic('info','selection','Selection completed',{...context,stage:'ready',duration:Date.now()-begin});
 }catch(error){
  if(token!==selTok){diagnostic('info','selection','Selection superseded',{...context,stage:phase,duration:Date.now()-begin});return}
  diagnostic('error','selection','Selection failed',{...context,stage:phase,duration:Date.now()-begin},error);
  const keep=phase!=='commit'&&choice;
  try{if(keep){const s=controlTools.previewMenuSpec(catalog,choice.plan);stateUi.select('compiled:'+choice.plan.object.card,s.schema,s.state)}else try{packCur(true)}finally{clearModel()}}catch(cleanup){error=new AggregateError([error,cleanup],'Editor cleanup failed')}
  if(!keep){comparison.reset();choice=null;cur='';slot=null;slots=[];cv={};S.info=null;buildSlotUi();stateUi.select('',null)}
  API.loaded(keep?cur:'');
  showErr('block_load',request.id+': '+error.message);
 }
}
function setPack(map){
 if(!selection){queuedPack=map;return}
 var begin=Date.now();
 cancelCompiled();resetImages();rejected=Object.create(null);
 Object.keys(dirty).forEach(function(k){if(!(k in map)){delete dirty[k];delete files[k]}});
 Object.keys(map).forEach(function(k){
  try{if(!files[k]||files[k].data!==map[k])files[k]=selection.mkFile(map[k],k);dirty[k]=true}
  catch(error){delete files[k];delete dirty[k];rejected[k]=error;diagnostic('error','pack','Saved header rejected',{path:k,source:'saved',stage:'header'},error)}
 });
 diagnostic('info','pack','Pack applied',{count:Object.keys(map).length,stage:'header',duration:Date.now()-begin});
 var bad=Object.keys(rejected);
 if(bad.length)showErr('block_load',bad.length+' saved texture(s) rejected; first: '+bad[0]+': '+rejected[bad[0]].message);
}
async function loadCatalog(){
 const begin=Date.now();diagnostic('info','catalog','Catalog loading',{stage:'imports'});
 try{
  const [selected,runtime,controls,labels,images,icons]=await Promise.all([import('./session.mjs'),FKCatalogData.loadCompiled(THREE),import('../preview/controls-core.mjs'),import('../preview/labels-ui.mjs'),import('../preview/runtime.mjs'),import('../catalog/rules-identity.mjs')]);
  comparison=selected.createComparison(makeCanvas);
  compareControls=selected.createComparisonControls(stage,comparison,function(){
   if(API.busy||!choice)return;
   if(framePointer!==null&&ed.hasPointerCapture(framePointer))ed.releasePointerCapture(framePointer);
   releaseFramePointer();comparison.toggle();refreshTex();drawEd();frameUi();
  },FK.lang()==='ru');
  selection=selected;unified=runtime;resourceTools=selected;iconTools=icons;
  controlTools=controls.createPreviewControls({en:{...labels.TEXT.en,powered:'Power',powered_off:'Off',powered_on:'On'},ru:{...labels.TEXT.ru,powered:'Сигнал',powered_off:'Нет',powered_on:'Есть'}});
  reader=images.createImageSource(images.loadVanillaImage,data=>new Promise((ok,fail)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>fail(new Error('Saved PNG decode failed'));im.src=data}),{onDiagnostic:function(level,message,details,error){diagnostic(level,'image',message,details,error)}});
  if(queuedPack){setPack(queuedPack);queuedPack=null}
  catalog=runtime.catalog;S.status='ready';S.source='compiled';S.count=catalog.cards.length;S.error=null;diagnostic('info','catalog','Catalog ready',{stage:'ready',count:S.count,duration:Date.now()-begin});emit();
 }catch(error){diagnostic('error','catalog','Catalog failed',{stage:'load',duration:Date.now()-begin},error);S.status='failed';S.error={code:'catalog_fetch',detail:error.message};emit()}
}
/* busy is set while a selection loads; quiet is set with it when the selection stays inside the same card (another view or state), so panels that would hide on busy stay in place. */
var API={
 edits:0,busy:false,quiet:false,want:null,block:'',pending:'',state:S,ctx:ctx,
 version:(function(){try{return H.version()||'?'}catch(e){return '?'}})(),subscribe:function(f){listeners.push(f)},
 setMode:function(m){S.mode=m;document.body.classList.toggle('fk-search',m==='search');document.body.classList.toggle('fk-edit',m==='edit');try{scrollTo(0,0)}catch(e){}if(m==='edit')resizeStage();else{stopPlayback();endDrag();cancelRender()}emit()},
 cur:function(){return cur},files:function(){return cur?familyFiles():[]},
 loading:function(quiet){API.busy=true;API.quiet=!!quiet;stopPlayback();loadingUi(true,quiet);emit()},
 loaded:function(m){API.busy=false;API.quiet=false;API.pending='';API.block=m;loadingUi(false);var w=API.want;API.want=null;if(w&&cv[w])setSlot(w);frameUi();updHist();emit()},
 openTexture:function(path,data,preferredId){
  if(!catalog)return null;if(typeof path!=='string')return false;
  var key='textures/'+path,found=selection.compiledReopen(unified,key,preferredId);
  if(found.status!=='found')return false;
  var preferred=preferredId?unified.access.describe(preferredId):null,id=preferred?.id===found.object.id?preferredId:found.object.id;
  selectCompiled({id,slot:key},{key,data});return id;
 },
 diagnostics:function(){return {rejected:Object.keys(rejected).map(function(path){return {path:path,error:rejected[path].message}})}},
 stats:function(){return {frames:frames,webgl:gl,res:res,slots:slots.length}},
 grid:function(){return {catalog:catalog,files:files,dirty:dirty,select:function(id,view){return selectCompiled(view?{id,view}:{id})},edited:isEdited,preview:previewCompiled,search:unified?q=>selection.compiledSearchIds(unified,q):null,
  discard:function(){cancelCompiled();slots.forEach(function(s){ph[s.id]=true})},
  obj:function(){return API.busy?{id:API.pending||null,paths:[]}:{id:cur||null,paths:cur?familyPaths(cur):[]}},
  setPack:setPack,
  shapeFor:function(id){var o=unified.access.describe(id);return o?catalog.records[o.id].model:null}}}
};
ctx.resource = () => slot;
ctx.el={ed:ed};ctx.res=function(){return res};ctx.setRes=setRes;ctx.viewReady=function(){return !API.busy&&!!cv[slot]};ctx.ready=editable;ctx.g=function(){return ctxOf(slot)};
ctx.pushUndo=pushUndo;ctx.undo=doUndo;ctx.redo=doRedo;ctx.touched=touched;ctx.syncHist=updHist;ctx.files=curFiles;ctx.say=say;ctx.restoreOriginal=restoreOriginal;
window.FKAPI=API;FK.apply(document);loadCatalog();
})();
