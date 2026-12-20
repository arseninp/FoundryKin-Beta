/* editor/session.mjs — editor selection, resource usage and before/after comparison. Map: docs/index.md */
import {isTgaSheet} from '../builder/core.mjs';
/* ===== section: catalog/editor-selection.mjs ===== */
/* Stateless editor selection and image preparation. No storage, renderer or owned catalog state. */
function compiledObject(runtime,id){
 const object=runtime.access.describe(id);
 if(!object)throw new Error('Unknown editor object: '+id);
 return object;
}
function familySources(runtime,id){
 const {catalog}=runtime,object=compiledObject(runtime,id),forms=catalog.families[object.card],sources=new Set([id,object.id]);
 for(const member of forms?Object.values(forms):[object.card]){
  const selected=compiledObject(runtime,member),route=catalog.stateRoutes[selected.id],group=route?catalog.stateGroups[route.card]:null;
  sources.add(selected.id);
  if(group)for(const source of Object.values(group.variants))sources.add(source);
 }
 return [...sources];
}
/* An item card has no block record; its files are listed in catalog.items. */
export function compiledFamilyPaths(runtime,id){
 return [...new Set(familySources(runtime,id).flatMap(source=>runtime.catalog.records[source]?.paths??runtime.catalog.items[source]?.paths??[]))].sort();
}
/* Resource grouping uses declared source roles, never filename or directory guesses. */
export function compiledResourceGroups(runtime,id,paths){
 const records=familySources(runtime,id).map(source=>runtime.catalog.records[source]).filter(Boolean),sources=records.map(record=>record.source).filter(source=>source?.template==='banner');
 const bubbles=records.filter(record=>record.model==='sprite'&&record.source?.kind==='engine-effect'&&record.source.template==='bubble_column');
 const pots=records.filter(record=>record.model==='decorated_pot'&&record.source?.template==='decorated_pot');
 const ghasts=records.filter(record=>record.model==='dried_ghast');
 const templates=[sources,bubbles,pots,ghasts].filter(rows=>rows.length);
 if(!templates.length)return null;
 if(templates.length!==1)throw new Error('Conflicting editor resource group templates');
 const owned=new Set(compiledFamilyPaths(runtime,id)),available=paths??[...owned];
 if(!Array.isArray(available)||!available.length||new Set(available).size!==available.length||available.some(path=>typeof path!=='string'||!owned.has(path)))throw new Error('Invalid grouped editor resources');
 const visible=new Set(available),used=new Set(),groups=[];
 function add(key,label,candidates){
  if(!Array.isArray(candidates)||candidates.some(path=>typeof path!=='string'||!owned.has(path)))throw new Error('Invalid editor resource group: '+key);
  const selected=[...new Set(candidates)].filter(path=>visible.has(path)).sort();
  for(const path of selected){if(used.has(path))throw new Error('Resource belongs to multiple editor groups: '+path);used.add(path);}
  if(selected.length)groups.push(Object.freeze({key,label:Object.freeze([...label]),paths:Object.freeze(selected)}));
 }
 function binding(record,role){
  const paths=record.bindings?.[role];
  if(!Array.isArray(paths)||paths.length!==1||typeof paths[0]!=='string'||!owned.has(paths[0]))throw new Error('Invalid editor resource binding: '+role);
  return paths[0];
 }
 if(sources.length){
  for(const source of sources)if(!source.patterns||typeof source.patterns!=='object'||Array.isArray(source.patterns)||!source.special||typeof source.special!=='object'||Array.isArray(source.special))throw new Error('Invalid banner resource groups');
  add('base',['Base','Основа'],sources.flatMap(source=>[source.base,...(Object.hasOwn(source.special,'illager')?[source.special.illager]:[])]));
  add('patterns',['Patterns','Рисунки'],sources.flatMap(source=>Object.values(source.patterns)));
  add('special',['Additional sources','Дополнительные исходники'],sources.flatMap(source=>Object.entries(source.special).filter(([role])=>role!=='illager').map(([,path])=>path)));
 }else if(bubbles.length){
  const roles=[['up_top',['Upward flow top','Верх восходящего потока'],4],['down_top',['Downward flow top','Верх нисходящего потока'],4],['outer',['Outer part','Внешняя часть'],8],['inner',['Inner part','Внутренняя часть'],2]];
  for(const record of bubbles){
   const bindings=record.bindings;
   if(!bindings||typeof bindings!=='object'||Array.isArray(bindings))throw new Error('Missing bubble resource bindings');
   const expected=new Set();
   for(const [part,,count] of roles)for(let index=0;index<count;index++)expected.add(part+'_'+String.fromCharCode(97+index));
   if(Object.keys(bindings).length!==expected.size||Object.keys(bindings).some(role=>!expected.has(role)))throw new Error('Invalid bubble resource roles');
   for(const role of expected)if(!Array.isArray(bindings[role])||bindings[role].length!==1)throw new Error('Invalid bubble resource binding: '+role);
  }
  for(const [part,label,count] of roles)add(part,label,bubbles.flatMap(record=>Array.from({length:count},(_,index)=>record.bindings[part+'_'+String.fromCharCode(97+index)]).flat()));
 }else if(pots.length){
  for(const record of pots){
   const patterns=record.potteryPatterns;
   if(!patterns||typeof patterns!=='object'||Array.isArray(patterns)||!Object.hasOwn(patterns,'brick')||patterns.brick!==binding(record,'side'))throw new Error('Invalid decorated pot resource groups');
  }
  add('base',['Base','Основа'],pots.flatMap(record=>[binding(record,'base'),binding(record,'side')]));
  add('patterns',['Patterns','Рисунки'],pots.flatMap(record=>Object.entries(record.potteryPatterns).filter(([role])=>role!=='brick').map(([,path])=>path)));
 }else{
  const faces=['up','down','north','south','east','west','tent'],expected=Array.from({length:4},(_,stage)=>faces.map(face=>'stage_'+stage+'_'+face)).flat();
  for(const record of ghasts)if(!record.bindings||typeof record.bindings!=='object'||Array.isArray(record.bindings)||Object.keys(record.bindings).length!==expected.length||Object.keys(record.bindings).some(role=>!expected.includes(role)))throw new Error('Invalid dried ghast resource roles');
  const stages=Array.from({length:4},(_,stage)=>[...new Set(ghasts.flatMap(record=>faces.map(face=>binding(record,'stage_'+stage+'_'+face))))]);
  const membership=new Map();
  for(const stage of stages)for(const path of stage)membership.set(path,(membership.get(path)??0)+1);
  const shared=new Set([...membership].filter(([,count])=>count>1).map(([path])=>path));
  add('shared_stages',['Shared across stages','Общие для стадий'],[...shared]);
  stages.forEach((stage,index)=>add('stage_'+index,['Stage '+index,'Стадия '+index],stage.filter(path=>!shared.has(path))));
 }
 add('icons',['Item icons','Предметные иконки'],records.flatMap(record=>record.icons??[]));
 add('other',['Other resources','Другие ресурсы'],available.filter(path=>!used.has(path)));
 return Object.freeze(groups);
}
/* An item card is resolved as kind item (a flat sprite by default); a block request is passed on as it came. An item card that declares a model and bindings opens in the Model view on its first bound file when the request names no view; the resolver itself keeps the Icon as the default of every item. */
export function compiledSelection(runtime,request){
 const {catalog}=runtime,initial=compiledObject(runtime,request.id);
 let base=initial.kind==='item'&&request.kind===undefined?{...request,kind:'item'}:request;
 const item=initial.kind==='item'?catalog.items?.[initial.id]:null,sheet=item&&typeof item.model==='string'&&item.model&&item.bindings&&typeof item.bindings==='object'&&!Array.isArray(item.bindings)?Object.values(item.bindings)[0]?.[0]:undefined;
 if(typeof sheet==='string'&&request.view===undefined)base={...base,view:'model',...(request.slot===undefined?{slot:sheet}:{})};
 /* The view (model or icon) is chosen only through the display menu; a request never switches it. The icon view always draws a declared icon, but the edited texture stays the one the request names: only the displayed resources come from the icon. The icons of a block are in catalog.records, those of an item card in catalog.items. */
 let asked=base;
 if(request.view==='sprite'){const icons=familySources(runtime,request.id).flatMap(source=>(catalog.records[source]??catalog.items?.[source])?.icons??[]);if(icons.length&&!icons.includes(request.slot))asked={...base,slot:icons[0]};}
 const resolved=runtime.resolve(asked);
 const plan=asked===base||typeof request.slot!=='string'?resolved:{...resolved,slot:request.slot};
 if(!Array.isArray(plan.modelResourcePaths))throw new Error('Missing explicit editor model resources');
 const sourceId=Object.hasOwn(catalog.records,request.id)&&initial.id===plan.object.id?request.id:plan.object.id;
 const owned=compiledFamilyPaths(runtime,sourceId),owners=new Set(owned);
 if(!owners.has(plan.slot))throw new Error('Edited texture is outside the selected editor family');
 const required=[...new Set([...plan.modelResourcePaths,plan.slot])],resourceGroups=compiledResourceGroups(runtime,sourceId,plan.paths);
 return Object.freeze({plan,sourceId,resourceGroups,owned:Object.freeze(owned),required:Object.freeze(required),editable:Object.freeze(required.filter(path=>owners.has(path))),borrowed:Object.freeze(required.filter(path=>!owners.has(path)))});
}
/* A file no block owns may belong to an item card; the block answer stays first. */
export function compiledReopen(runtime,path,preferredId){
 const supplied=preferredId!==undefined&&preferredId!==null&&preferredId!=='';
 if(supplied&&(typeof preferredId!=='string'||!runtime.access.describe(preferredId)))return {status:'mismatch',candidates:[]};
 const found=runtime.access.locate(path,supplied?{preferredId}:{});
 if(found.status!=='missing')return found;
 const item=runtime.access.locate(path,supplied?{kind:'item',preferredId}:{kind:'item'});
 return item.status==='missing'?found:item;
}
/* The name of a file as the search sees it: lower case, without the extension, and without the folders (dye_powder_black); a query with a slash is matched against the path under textures (items/dye_powder_black). */
function fileKey(path,slash){
 const name=String(path).toLowerCase().replace(/\.(png|tga)$/,'');
 return slash?name.slice(name.indexOf('/')+1):name.slice(name.lastIndexOf('/')+1);
}
/* A query finds a card by its id, by the id of a source, alias or family, and by the name of any file the card owns (catalog.resources). */
export function compiledSearchIds(runtime,query){
 const {catalog}=runtime,q=String(query??'').trim().toLowerCase().replace(/\s+/g,'_');
 if(!q)return [...catalog.cards];
 const matches=new Set(catalog.cards.filter(card=>card.includes(q)));
 for(const id of new Set([...Object.keys(catalog.records),...Object.keys(catalog.aliases),...Object.keys(catalog.families),...Object.keys(catalog.itemAliases??{})])){
  if(!id.includes(q))continue;
  const object=runtime.access.describe(id);if(object)matches.add(object.card);
 }
 const slash=q.includes('/');
 for(const [path,owners] of Object.entries(catalog.resources)){
  if(!fileKey(path,slash).includes(q))continue;
  for(const owner of owners){const object=runtime.access.describe(owner.id);if(object)matches.add(object.card);}
 }
 return catalog.cards.filter(card=>matches.has(card));
}
export function compiledInfo(runtime,id){
 const {catalog}=runtime,object=compiledObject(runtime,id),record=catalog.records[object.id]??catalog.items[object.id];
 const files=[...new Set([...(catalog.records[id]?.paths??[]),...record.paths])],shared=new Set();
 for(const path of files)for(const owner of catalog.resources[path]??[])if(owner.kind==='block'&&owner.id!==id&&owner.id!==object.id)shared.add(owner.id);
 return {id,files,shared:[...shared].sort(),forms:Object.keys(catalog.families[object.card]??{}).filter(form=>form!=='native'),note:'',kind:record.model==='door'?'door':'shape'};
}
function rnd(x,y,s){var h=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return h-Math.floor(h)}
function placeholder(g,r){for(var y=0;y<r;y++)for(var x=0;x<r;x++){var v=118+Math.round(rnd(Math.floor(x*16/r),Math.floor(y*16/r),5)*50);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(x,y,1,1)}}
function fcount(w,h){return h>w&&h%w===0?h/w:1}
export function imageMeta(path,w,h){if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w>16384||h>16384||w*h>16777216)throw new Error('Image exceeds editor limits: '+path);var n=String(path).indexOf('textures/entity/')===0?1:fcount(w,h);return {res:w,frames:n,aspect:h/n/w}}
export function drawFrame(canvas,img,k,path){var m=img?imageMeta(path,img.naturalWidth||img.width,img.naturalHeight||img.height):{res:16,frames:1,aspect:1};canvas.width=m.res;canvas.height=Math.max(1,Math.round(m.res*m.aspect));var g=canvas.getContext('2d');g.imageSmoothingEnabled=false;if(img)g.drawImage(img,0,k*canvas.height,canvas.width,canvas.height,0,0,canvas.width,canvas.height);else placeholder(g,16)}
export function mkFile(d,path){
 const prefix='data:image/png;base64,';
 function invalid(reason){throw new Error('Invalid saved PNG header: '+path+' ('+reason+')')}
 if(typeof d!=='string'||!d.startsWith(prefix))invalid('data URL');
 if(d.length-prefix.length<44)invalid('truncated IHDR');
 let b;
 try{b=atob(d.slice(prefix.length,prefix.length+44))}catch(error){invalid('base64')}
 const signature=[137,80,78,71,13,10,26,10];
 if(signature.some((byte,index)=>b.charCodeAt(index)!==byte))invalid('signature');
 function u32(offset){return b.charCodeAt(offset)*16777216+b.charCodeAt(offset+1)*65536+b.charCodeAt(offset+2)*256+b.charCodeAt(offset+3)}
 if(u32(8)!==13||b.slice(12,16)!=='IHDR')invalid('IHDR');
 const w=u32(16),h=u32(20),meta=imageMeta(path,w,h);
 return {res:meta.res,data:d,frames:meta.frames,aspect:meta.aspect};
}
export async function prepareEditorImages(selection,read,makeCanvas,firstOnly=false){
 const editable=new Set(selection.editable);
 return Object.fromEntries(await Promise.all(selection.required.map(async path=>{
  const image=await read(path),meta=imageMeta(path,image.naturalWidth||image.width,image.naturalHeight||image.height);
  const length=firstOnly||!editable.has(path)?1:meta.frames;
  const frames=Array.from({length},(_,index)=>{const canvas=makeCanvas();drawFrame(canvas,image,index,path);return canvas});
  return [path,{frames,count:meta.frames}];
 })));
}
/* ===== section: catalog/editor-resource-usage.mjs ===== */
/* Read-only resource relationships from the compiled catalog; no ownership or selection changes. */
function resourceUsages(runtime,paths){
 const {catalog,access}=runtime,results=new Map();
 for(const path of paths){
  if(typeof path!=='string'||!path.startsWith('textures/'))throw new Error('Invalid usage resource path');
  if(!results.has(path))results.set(path,new Map());
 }
 function add(path,id,relation,roles){
  const object=access.describe(id);
  if(!object||!catalog.cards.includes(object.card))throw new Error('Inaccessible resource usage: '+id);
  const cards=results.get(path);let card=cards.get(object.card);
  if(!card){card={card:object.card,uses:new Map()};cards.set(object.card,card);}
  const key=JSON.stringify([object.id,object.form,object.state??{},relation]);
  let use=card.uses.get(key);
  if(!use){use={id:object.id,form:object.form,state:{...object.state},relation,sources:new Set(),roles:new Set()};card.uses.set(key,use);}
  use.sources.add(id);for(const role of roles)use.roles.add(role);
 }
 for(const path of results.keys())for(const owner of catalog.resources[path]??[]){
  if(owner.kind!=='block')continue;
  const record=catalog.records[owner.id];
  if(!record?.paths.includes(path))throw new Error('Usage index disagrees with owner: '+owner.id);
  const roles=[];
  for(const [field,prefix] of [['bindings','part'],['faces','face'],['carried','carried']])for(const [role,paths] of Object.entries(record[field]??{}))if(paths.includes(path))roles.push(prefix+':'+role);
  if(record.icons?.includes(path))roles.push('icon');
  for(const [color,maps] of Object.entries(record.textureSets??{}))for(const [role,map] of Object.entries(maps))if(map===path)roles.push('material:'+role+' ('+color+')');
  for(const [role,resource] of Object.entries(record.potteryPatterns??{}))if(resource===path)roles.push('pattern:'+role);
  add(path,owner.id,'owned',roles);
 }
 for(const [id,record] of Object.entries(catalog.records)){
  const matches=new Map();
  for(const [role,declared] of Object.entries(record.dependencies??{})){
   if(!Array.isArray(declared))throw new Error('Invalid usage dependency: '+id+':'+role);
   for(const path of new Set(declared))if(results.has(path)){
    if(!matches.has(path))matches.set(path,[]);
    matches.get(path).push(role);
   }
  }
  for(const [path,roles] of matches)add(path,id,'dependency',roles);
 }
 for(const [path,cards] of results)results.set(path,[...cards.values()].sort((a,b)=>a.card.localeCompare(b.card)).map(card=>({card:card.card,uses:[...card.uses.values()].map(use=>({...use,sources:[...use.sources].sort(),roles:[...use.roles].sort()})).sort((a,b)=>a.id.localeCompare(b.id)||a.relation.localeCompare(b.relation))})));
 return results;
}
function resourceUsageInfo(runtime,selection){
 const path=selection.plan.slot,borrowedPaths=[...new Set(selection.borrowed)].sort(),results=resourceUsages(runtime,[path,...borrowedPaths]),users=results.get(path),borrowed=borrowedPaths.map(path=>({path,users:results.get(path)}));
 const identities=new Set(users.flatMap(card=>card.uses.map(use=>use.id)));
 return {path,users,objectCount:identities.size,shared:identities.size>1,borrowed};
}
export function appendResourceUsage(host,runtime,selection,language){
 const ru=language==='ru',doc=host.ownerDocument;
 function node(tag,text){const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
 const plan=selection.plan,record=runtime.catalog.records[plan.object.id],leatherNote=plan.object.id==='leather_armor'&&plan.model==='armor'&&plan.mode!=='sprite';
 /* A TGA file of the card is shown: a bronze note first. The game colours these files itself (foliage, grass and leather are tinted by biome or dye), so a grey look in the editor is normal. isTgaSheet knows the vanilla files that were read as TGA in this session; the files the editor shows are loaded before this note is built. The leather armor card keeps only its own note below, which says the same and more. */
 if(!leatherNote&&(selection.required??[]).some(isTgaSheet)){
  const note=node('p',ru?'В этой карточке есть TGA-файл. Цвет таких файлов в игре задаёт сама игра: листву, траву, кожу и другое она красит по биому или красителю. Серый или бледный вид здесь нормален: редактор показывает файл без окраски.':'This card shows a TGA file. The game sets the colour of such files itself: it tints foliage, grass, leather and more by biome or dye. A grey or pale look here is normal: the editor shows the file untinted.');
  note.className='lbl fkNote';note.dataset.status='warning';note.dataset.tgaNote='';host.appendChild(note);
 }
 if(['bubble_column','end_portal','end_gateway'].includes(plan.object.id)&&record?.model==='sprite'&&plan.mode==='sprite'&&!record.icons?.includes(plan.slot)){
  const note=node('p',ru?'В игре этот эффект создаёт Minecraft. Здесь показана исходная текстура для редактирования, а не симуляция игрового эффекта.':'Minecraft generates this effect in-game. This editor shows the source texture for editing, not a simulation of the effect.');
  note.className='lbl';note.dataset.engineEffectNote='';host.appendChild(note);
 }
 /* Leather armor cannot be previewed in full: a note, in the Model view of its card only. The leather TGA sheets (leather_1: helmet, chestplate, boots; leather_2: leggings) keep a dye mask in the alpha channel, the game paints it with the leather colour and the preview does not; the TGA is read through a canvas that loses the colour under transparent pixels; the cloth_1 and cloth_2 sheets of the pinned samples are not drawn. */
 if(leatherNote){
  const note=node('p',ru?'Кожаную броню здесь нельзя показать полностью: превью неполное и может выглядеть с пробелами. Броня состоит из двух листов: leather_1 (шлем, нагрудник, сапоги) и leather_2 (поножи); рядом в файлах лежат ещё cloth_1 и cloth_2, их превью не рисует. Альфа-канал этих TGA — маска красителя, а не прозрачность: игра красит её цветом кожи, а редактор не красит и читает TGA через canvas, где цвет под прозрачными пикселями теряется. Поэтому пробелы и серый вид здесь ожидаемы.':'Leather armor cannot be shown in full here: the preview is incomplete and may show gaps. The armor is worn from two sheets, leather_1 (helmet, chestplate, boots) and leather_2 (leggings); the files also hold cloth_1 and cloth_2 next to them, which this preview does not draw. The alpha channel of these TGA files is a dye mask, not transparency: the game paints it with the leather colour, while this editor does not, and it reads TGA through a canvas, which loses the colour under transparent pixels. So gaps and a grey, undyed look are expected.');
  note.className='lbl fkNote';note.dataset.status='danger';note.dataset.leatherNote='';host.appendChild(note);
 }
 const info=resourceUsageInfo(runtime,selection);
 if(!info.shared&&!info.borrowed.length)return null;
 /* One resource row (see .fkResourceRow in shared/styles.css): the summary is the frame, the text that opens under it is in the body. */
 const details=node('details'),summary=node('summary'),title=node('span',info.shared?(ru?'Общая текстура':'Shared texture'):(ru?'Заимствованные текстуры':'Borrowed textures')),value=node('span'),body=node('div');
 details.dataset.resourceUsage='';summary.className='fkResourceRow';value.className='fkStateValue';body.className='fkResourceBody';
 function caption(){value.textContent=(info.shared?(ru?'Объектов: ':'Objects: ')+info.objectCount:String(info.borrowed.length))+' '+(details.open?'▾':'▸');}
 caption();details.addEventListener('toggle',caption);summary.appendChild(title);summary.appendChild(value);details.appendChild(summary);details.appendChild(body);
 function users(parent,rows){
  const list=node('ul');
  for(const card of rows){
   const item=node('li',card.card),routes=node('ul');
   for(const use of card.uses){
    const state=Object.entries(use.state).map(([key,value])=>key+'='+String(value)).join(', ');
    const text=[use.sources.join(', '),(ru?'форма: ':'form: ')+use.form,state,use.relation==='dependency'?(ru?'заимствование':'borrowed'):(ru?'собственный ресурс':'owned resource'),use.roles.join(', ')].filter(Boolean).join(' · ');
    routes.appendChild(node('li',text));
   }
   item.appendChild(routes);list.appendChild(item);
  }
  if(!rows.length)list.appendChild(node('li',ru?'Владелец не объявлен; ресурс используется по явной зависимости.':'No owner declared; resource used through an explicit dependency.'));
  parent.appendChild(list);
 }
 if(info.shared){
  body.appendChild(node('p',(ru?'Выбранный файл: ':'Selected file: ')+info.path));
  body.appendChild(node('p',ru?'Использование файла, включая текущий объект:':'File usage, including the current object:'));users(body,info.users);
 }
 if(info.borrowed.length){
  body.appendChild(node('p',ru?'Заимствованные ресурсы текущего просмотра (не отдельные редактируемые файлы этой карточки):':'Borrowed resources of the current preview (not separately editable files owned by this card):'));
  for(const resource of info.borrowed){body.appendChild(node('p',resource.path));users(body,resource.users);}
 }
 host.appendChild(details);return details;
}
/* ===== section: catalog/editor-comparison.mjs ===== */
/* Per-card comparison snapshots. The caller owns loading, frame indices and playback. */
export function createComparison(makeCanvas){
  let originals=new Map(),before=false;
  function copy(frame){
    const canvas=makeCanvas();
    canvas.width=frame.width;canvas.height=frame.height;
    canvas.getContext('2d').drawImage(frame,0,0);
    return canvas;
  }
  function reset(){originals=new Map();before=false;}
  function remember(resources){
    const pending=[];
    for(const [path,frames] of Object.entries(resources)){
      if(originals.has(path))continue;
      if(!Array.isArray(frames)||!frames.length)throw new Error('Missing comparison frames: '+path);
      pending.push([path,frames.map(copy)]);
    }
    for(const [path,frames] of pending)originals.set(path,frames);
  }
  function canvases(current,indices){
    if(!before)return current;
    return Object.fromEntries(Object.keys(current).map(path=>{
      const frames=originals.get(path),index=indices[path]??0;
      if(!frames||!frames[index])throw new Error('Missing comparison frame: '+path+' #'+index);
      return [path,frames[index]];
    }));
  }
  return {
    reset,remember,canvases,
    toggle(){before=!before;return before;},
    isBefore(){return before;}
  };
}
/* ===== section: catalog/editor-comparison-controls.mjs ===== */
/* Shared comparison button; playback and rendering remain owned by core.js. It is a .fkBtn placed by editor/editor.css next to Play; while Before is shown it is burgundy (data-kind=danger), like the locked drawing window. */
export function createComparisonControls(stage,comparison,onToggle,ru){
  const button=stage.ownerDocument.createElement('button');
  button.type='button';button.id='fCompare';button.className='fkBtn';button.hidden=true;
  button.addEventListener('pointerdown',event=>event.stopPropagation());
  button.addEventListener('click',event=>{event.stopPropagation();if(!button.disabled)onToggle();});
  stage.appendChild(button);
  return {sync(visible,busy){
    const before=comparison.isBefore();
    button.hidden=!visible;button.disabled=busy||!visible;
    if(before)button.dataset.kind='danger';else delete button.dataset.kind;
    button.textContent=ru?(before?'До':'После'):(before?'Before':'After');
    button.title=ru?(before?'Показать после':'Показать до'):(before?'Show after':'Show before');
    button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(before));
  }};
}
