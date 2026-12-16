/* shared/base.js — diagnostics log, menu manager and state picker (classic script: window.FKLog, FKM, FKModelState). Map: docs/index.md */
/* ===== section: fk-log.js ===== */
/* FKLog: bounded in-memory diagnostics. No PNG parser, storage, network or DOM. */
(function(){
'use strict';
var MAX=400,events=[],counts={info:0,warn:0,error:0},seq=0,start=Date.now();
var fields=['stage','source','path','id','model','form','slot','status','count','duration','width','height','cached','reason'];
function text(value,limit){
 var s='';try{s=value==null?'':String(value)}catch(e){s='[unreadable]'}
 s=s.replace(/data:[^\s'"<>)]*/gi,'[data omitted]')
  .replace(/\b(?:https?|file|blob):[^\s'"<>)]*/gi,function(url){return url.split(/[?#]/)[0].replace(/(\/\/)[^/]*@/,'$1[credentials omitted]@')})
  .replace(/([?&#][^\s=&#?]+)=([^\s&#]*)/g,'$1=[omitted]')
  .replace(/\b(authorization|bearer|token|password|secret|api[_-]?key)(?:\s*[:=]\s*|\s+)[^\s,;]+/gi,'$1 [omitted]')
  .replace(/[A-Za-z0-9+/_=-]{120,}/g,'[long value omitted]')
  .replace(/[\u0000-\u001f\u007f]/g,' ');
 return s.length>limit?s.slice(0,limit)+'…':s;
}
function metadata(data){
 if(!data||typeof data!=='object')return '';
 var out={};
 fields.forEach(function(key){
  try{var value=data[key];if(typeof value==='string')out[key]=text(value,160);else if(typeof value==='number'&&Number.isFinite(value))out[key]=Math.round(value*100)/100;else if(typeof value==='boolean')out[key]=value}catch(e){}
 });
 return text(JSON.stringify(out),600);
}
function add(level,area,message,data){
 if(!Object.prototype.hasOwnProperty.call(counts,level))level='info';
 counts[level]=Math.min(Number.MAX_SAFE_INTEGER,counts[level]+1);
 events.push({n:++seq,t:Math.max(0,Date.now()-start),level:level,area:text(area,24),message:text(message,240),data:metadata(data)});
 if(events.length>MAX)events.shift();
}
function fail(area,error,data){
 var message='Unknown error',stack='';
 try{message=error&&error.message!==undefined?error.message:error;stack=error&&error.stack?String(error.stack).split('\n').slice(1,4).join(' | '):''}catch(e){}
 add('error',area,text(message,180)+(stack?' | '+text(stack,180):''),data);
}
function timer(area,message){
 var begin=Date.now();return function(data){
  var details={};fields.forEach(function(key){try{if(data&&data[key]!==undefined)details[key]=data[key]}catch(e){}});
  details.duration=Math.max(0,Date.now()-begin);add('info',area,message,details);
 };
}
function dump(limit){
 limit=Number.isFinite(limit)?Math.max(0,Math.min(80,Math.floor(limit))):60;
 var shown=limit?events.slice(-limit):[],lines=['events: '+seq+' (errors '+counts.error+', warnings '+counts.warn+'), retained '+events.length+', showing last '+shown.length];
 shown.forEach(function(e){lines.push('#'+e.n+' +'+(e.t/1000).toFixed(1)+'s '+e.level.toUpperCase()+' '+e.area+': '+e.message+(e.data&&e.data!=='{}'?' | '+e.data:''))});
 return lines.join('\n');
}
window.FKLog={add:add,info:function(area,message,data){add('info',area,message,data)},warn:function(area,message,data){add('warn',area,message,data)},error:fail,timer:timer,dump:dump,text:text,
 counts:function(){return {info:counts.info,warn:counts.warn,error:counts.error}},
 clear:function(){events.length=0;counts={info:0,warn:0,error:0};seq=0;start=Date.now()}
};
})();
/* ===== section: fk-menu.js ===== */
/* One shared menu manager per document; no drawing tools or catalog dependencies. */
(function(root){
'use strict';
var FKM={cur:null,pushed:0,skip:false,opener:null,sheet:null};
FKM.mark=function(m,on){(m.triggers||[]).forEach(function(t){t.classList.toggle('fkTrigOn',on)});root.document.body.classList.toggle('fkMenuOpen',on)};
/* Dialog semantics for the visible sheet; roles and labels set by a menu itself are kept. */
function enter(m){
  var d=root.document,s=d.querySelector?d.querySelector('.fkBack.on .fkSheet'):null;
  FKM.sheet=s;if(!s)return;
  if(!s.getAttribute('role'))s.setAttribute('role','dialog');
  if(!s.getAttribute('aria-modal'))s.setAttribute('aria-modal','true');
  if(!s.getAttribute('aria-label')&&!s.getAttribute('aria-labelledby')){
    var t=s.querySelector&&s.querySelector('.fkTitle'),a=m.triggers&&m.triggers[0],n=(t&&t.textContent)||(a&&a.getAttribute('aria-label'))||'';
    if(n)s.setAttribute('aria-label',n);
  }
  if(!s.contains||!s.contains(d.activeElement)){s.tabIndex=-1;s.style.outline='none';try{s.focus()}catch(e){}}
}
function leave(){
  var o=FKM.opener;FKM.opener=null;FKM.sheet=null;
  if(o&&o.isConnected&&o.focus)try{o.focus()}catch(e){}
}
FKM.open=function(m){
  if(FKM.cur===m)return;
  if(!FKM.opener)FKM.opener=root.document.activeElement||null;
  if(FKM.cur){FKM.cur.hide();FKM.mark(FKM.cur,false)}
  m.show();FKM.cur=m;FKM.mark(m,true);enter(m);
  if(!FKM.pushed){try{root.history.pushState({fk:1},'');FKM.pushed=1}catch(e){}}
};
FKM.close=function(){
  var m=FKM.cur;if(!m)return;
  FKM.cur=null;m.hide();FKM.mark(m,false);leave();
  if(FKM.pushed){FKM.pushed=0;FKM.skip=true;try{root.history.back()}catch(e){FKM.skip=false}}
};
FKM.toggle=function(m){if(FKM.cur===m)FKM.close();else FKM.open(m)};
root.addEventListener('popstate',function(){
  if(FKM.skip){FKM.skip=false;return}
  var m=FKM.cur;if(m){FKM.cur=null;FKM.pushed=0;m.hide();FKM.mark(m,false);leave()}
});
root.addEventListener('keydown',function(e){
  var m=FKM.cur,s=FKM.sheet;if(!m||e.defaultPrevented)return;
  if(e.key==='Escape'){e.preventDefault();FKM.close();return}
  if(e.key!=='Tab'||!s||!s.querySelectorAll)return;
  var f=[].filter.call(s.querySelectorAll('button,input,select,textarea,a[href]'),function(x){return !x.disabled&&x.offsetParent!==null});
  if(!f.length){e.preventDefault();return}
  var a=root.document.activeElement,first=f[0],last=f[f.length-1],inside=s.contains&&s.contains(a);
  if(e.shiftKey&&(a===first||a===s||!inside)){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&(a===last||!inside)){e.preventDefault();first.focus()}
});
/* One builder for every sheet: backdrop, sheet, head with the title (and an optional OK button) and body. A tap on the backdrop closes the open menu; arrows, Home and End move focus among the buttons of the sheet and leave fields alone. Escape and Tab are handled by the manager above. The caller shows and hides the sheet with the returned show and hide. */
var sheets=0;
FKM.createSheet=function(o){
  o=o||{};var d=root.document;
  function mk(tag,cls){var n=d.createElement(tag);if(cls)n.className=cls;return n}
  var panel=mk('div','fkBack'),sheet=mk('section','fkSheet'),head=mk('div','fkHead'),title=mk('span','fkTitle'),body=mk('div');
  panel.id=o.id||'fkSheet'+(++sheets);title.id=panel.id+'Title';
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby',title.id);
  head.appendChild(title);if(o.ok)head.appendChild(o.ok);sheet.appendChild(head);sheet.appendChild(body);panel.appendChild(sheet);d.body.appendChild(panel);
  panel.addEventListener('click',function(e){if(e.target===panel)FKM.close()});
  panel.addEventListener('keydown',function(e){
    if(!panel.classList.contains('on')||(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)))return;
    var k=e.key,step=k==='ArrowDown'||k==='ArrowRight'?1:k==='ArrowUp'||k==='ArrowLeft'?-1:0;
    var f=[].filter.call(panel.querySelectorAll('button'),function(x){return !x.disabled&&x.offsetParent!==null});
    if(!f.length||(!step&&k!=='Home'&&k!=='End'))return;
    var i=f.indexOf(root.document.activeElement),n=k==='Home'?0:k==='End'?f.length-1:i<0?(step>0?0:f.length-1):(i+step+f.length)%f.length;
    e.preventDefault();f[n].focus();
  });
  return {panel:panel,sheet:sheet,head:head,title:title,body:body,show:function(){panel.classList.add('on')},hide:function(){panel.classList.remove('on')}};
};
root.FKM=FKM;
})(window);
/* ===== section: fk-model-state.js ===== */
/* Shared themed state picker. Schemas are caller-owned; preview values never modify PNGs or pack storage. */
(function(root){
'use strict';
var serial=0,own=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};
function validate(spec){
 if(!spec)return null;
 if(!Array.isArray(spec)||!spec.length)throw new Error('Invalid preview schema');
 var keys=Object.create(null);
 function label(a){if(!Array.isArray(a)||a.length<2||typeof a[0]!=='string'||typeof a[1]!=='string')throw new Error('Invalid preview label');return a.slice(0,2)}
 return spec.map(function(item){
  if(!item||typeof item.key!=='string'||!/^[a-z][a-z0-9_]*$/.test(item.key)||keys[item.key]||!Array.isArray(item.values)||!item.values.length)throw new Error('Invalid preview field');
  keys[item.key]=true;var seen=[];
  return {key:item.key,label:label(item.label),values:item.values.map(function(option){
   var v=option&&option.value,t=typeof v;
   if(!option||!(['string','boolean','number'].indexOf(t)>=0)||(t==='number'&&!isFinite(v))||seen.indexOf(v)>=0)throw new Error('Invalid preview option');
   seen.push(v);return {value:v,label:label(option.label)};
  })};
 });
}
function create(anchor,changed,options){
 options=options||{};
 if(typeof changed!=='function'||typeof options!=='object'||Array.isArray(options))throw new Error('Invalid preview picker configuration');
 ['language','doneLabel','manager','preview'].forEach(function(key){if(own(options,key)&&typeof options[key]!=='function')throw new Error('Invalid preview picker dependency: '+key)});
 if(own(options,'copies')&&typeof options.copies!=='boolean')throw new Error('Invalid preview copies option');
 var language=options.language||function(){return root.FK.lang()},getManager=options.manager||function(){return root.FKM};
 var doc=anchor.ownerDocument,values=Object.create(null),current='',schema=null,blocked=false,calm=false,opened=null,disposed=false,previewRunning=0,previewPump=null,lastSignature='';
 function mk(tag,cls,text){var el=doc.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
 function text(pair){return pair[language()==='ru'?1:0]}
 var host=mk('div','fk-edit-part fkStatePanel');anchor.parentNode.insertBefore(host,anchor.nextSibling);
 var panel=mk('div','fkBack'),sheet=mk('section','fkSheet'),head=mk('div','fkHead'),title=mk('span','fkTitle'),choices=mk('div','fkStateOptions');
 panel.id='fkStateDialog'+(++serial);title.id=panel.id+'Title';
 sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby',title.id);
 choices.setAttribute('role','radiogroup');
 head.appendChild(title);sheet.appendChild(head);sheet.appendChild(choices);panel.appendChild(sheet);doc.body.appendChild(panel);
 function visible(){host.hidden=(blocked&&!calm)||!schema;host.inert=blocked}
 /* When the fields of the panel change (another form, the icon view, another object) the panel grows or shrinks to its new height and the new rows fade in, both over --fk-anim from the motion section of shared/styles.css. A rebuild with the same fields makes no motion, so the panel does not blink when a value is chosen. Nothing happens for users who reduce motion or without the animation API. */
 function swap(from){
  try{
   if(typeof host.animate!=='function'||(root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches))return;
   var to=host.offsetHeight,ms=Math.round(parseFloat(root.getComputedStyle(doc.documentElement).getPropertyValue('--fk-anim'))*1000)||220,timing={duration:ms,easing:'ease-out'};
   Array.prototype.forEach.call(host.children,function(child){child.animate([{opacity:0},{opacity:1}],timing)});
   if(to&&to!==from)host.animate([{height:from+'px',overflow:'hidden'},{height:to+'px',overflow:'hidden'}],timing);
  }catch(e){}
 }
 function close(restore){
  if(opened&&restore===false)opened.restore=false;
  var manager=getManager();if(manager&&manager.cur===menu)manager.close();else if(opened)menu.hide();
 }
 function previewQueue(snapshot){
  var waiting=[],pending=new Map(),observer=null,cancelled=false;
  function valid(){return !cancelled&&!disposed&&!blocked&&opened===snapshot&&current===snapshot.id&&schema===snapshot.schema}
  function pump(){
   while(valid()&&previewRunning<2&&waiting.length){
    var job=waiting.shift();previewRunning++;
    (function(job){
     Promise.resolve().then(function(){return valid()?job.load():null}).then(function(canvas){
      if(!valid())return;
      if(!canvas){job.target.hidden=true;return}
      if(canvas.ownerDocument!==doc||canvas.tagName!=='CANVAS'||canvas.parentNode||!Number.isSafeInteger(canvas.width)||!Number.isSafeInteger(canvas.height)||canvas.width<1||canvas.height<1||canvas.width>256||canvas.height>256)throw new Error('Invalid preview thumbnail');
      canvas.setAttribute('aria-hidden','true');job.target.appendChild(canvas);
     }).catch(function(){if(valid())job.target.hidden=true}).finally(function(){previewRunning--;if(previewPump)previewPump()});
    })(job);
   }
  }
  previewPump=pump;
  if(typeof root.IntersectionObserver==='function')observer=new root.IntersectionObserver(function(entries){
   entries.forEach(function(entry){if(!valid()||!entry.isIntersecting)return;var job=pending.get(entry.target);if(!job)return;pending.delete(entry.target);observer.unobserve(entry.target);waiting.push(job)});pump();
  },{root:sheet,rootMargin:'80px'});
  return {add:function(button,target,load){var job={target:target,load:load};if(observer){pending.set(button,job);observer.observe(button)}else{waiting.push(job);pump()}},cancel:function(){cancelled=true;if(previewPump===pump)previewPump=null;waiting=[];pending.clear();if(observer)observer.disconnect()}};
 }
 var menu={triggers:[],show:function(){
  var snapshot=opened;if(disposed||!snapshot)return;
  title.textContent=text(snapshot.item.label);choices.textContent='';
  choices.setAttribute('aria-label',title.textContent);
  var selected=null,previews=options.preview?previewQueue(snapshot):null;snapshot.previews=previews;
  snapshot.item.values.forEach(function(option){
   var button=mk('button','ghost fkStateOption'),active=values[current][snapshot.item.key]===option.value;
   button.type='button';button.setAttribute('role','radio');button.setAttribute('aria-checked',String(active));button.classList.toggle('on',active);
   if(previews){
    var load=options.preview(snapshot.item,option);
    if(load!==null&&load!==undefined&&typeof load!=='function')throw new Error('Invalid preview thumbnail loader');
    if(load){var thumbnail=mk('span','fkStateThumbnail');thumbnail.setAttribute('aria-hidden','true');button.appendChild(thumbnail);previews.add(button,thumbnail,load)}
   }
   button.appendChild(mk('span','fkStateOptionLabel',text(option.label)));var mark=mk('span','',active?'✓':'');mark.setAttribute('aria-hidden','true');button.appendChild(mark);
   button.addEventListener('click',function(){
    if(disposed||blocked||opened!==snapshot||current!==snapshot.id||schema!==snapshot.schema)return;
    var state=values[current],previousValue=state[snapshot.item.key],different=previousValue!==option.value;
    state[snapshot.item.key]=option.value;snapshot.valueNode.textContent=text(option.label)+' ▾';close();
    if(different&&changed(snapshot.item.key)===false&&options.copies&&snapshot.item.key==='preview_count'&&!disposed&&current===snapshot.id&&schema===snapshot.schema){
     state[snapshot.item.key]=previousValue;
     snapshot.valueNode.textContent=text(snapshot.item.values.filter(function(value){return value.value===previousValue})[0].label)+' ▾';
    }
   });
   choices.appendChild(button);if(active)selected=button;
  });
  panel.classList.add('on');snapshot.trigger.setAttribute('aria-expanded','true');(selected||choices.querySelector('button')).focus();
 },hide:function(){
  var previous=opened;opened=null;panel.classList.remove('on');
  if(previous&&previous.previews)previous.previews.cancel();
  if(previous){previous.trigger.setAttribute('aria-expanded','false');if(previous.restore!==false&&!disposed&&!blocked&&!host.hidden&&previous.trigger.isConnected)previous.trigger.focus()}
 }};
 panel.addEventListener('click',function(e){if(e.target===panel)close()});
 panel.addEventListener('keydown',function(e){
  var manager=getManager();if(disposed||!manager||manager.cur!==menu)return;
  if(e.key==='Escape'){e.preventDefault();close();return}
  if(e.key==='Tab'){
   var buttons=Array.prototype.slice.call(panel.querySelectorAll('button')),i=buttons.indexOf(doc.activeElement),step=e.shiftKey?-1:1;
   e.preventDefault();buttons[(i+step+buttons.length)%buttons.length].focus();
  }
 });
 function select(id,spec,initial){
  if(disposed)throw new Error('Preview picker is disposed');
  if(typeof id!=='string')throw new Error('Invalid preview object ID');
  var next=validate(spec);
  if(options.copies&&id&&!(initial&&initial.view==='sprite'))next=validate((next||[]).concat([{key:'preview_count',label:['Count','Количество'],values:[{value:1,label:['1','1']},{value:3,label:['3 (3×1)','3 (3×1)']},{value:9,label:['9 (3×3)','9 (3×3)']}]}]));
  if(initial!==undefined&&(!initial||typeof initial!=='object'||Array.isArray(initial)))throw new Error('Invalid initial preview state');
  var state=Object.assign(Object.create(null),values[id]);
  (next||[]).forEach(function(item){
   if(initial&&own(initial,item.key)){
    if(!item.values.some(function(option){return option.value===initial[item.key]}))throw new Error('Invalid initial preview value: '+item.key);
    state[item.key]=initial[item.key];
   }
   if(!own(state,item.key)||!item.values.some(function(option){return option.value===state[item.key]}))state[item.key]=item.values[0].value;
  });
  var before=0,signature=next?next.map(function(item){return item.key+':'+item.values.length}).join('|'):'';
  try{before=host.hidden?0:(host.offsetHeight||0)}catch(e){}
  var animate=before>0&&signature!==lastSignature;lastSignature=signature;
  close(false);current=id;schema=next;values[id]=state;host.textContent='';visible();if(!schema)return;
  host.appendChild(mk('p','lbl',text(['Model state — preview only','Состояние модели — только просмотр'])));
  schema.forEach(function(item){
   var button=mk('button','ghost fkStateRow'),valueNode=mk('span','fkStateValue');button.type='button';
   button.appendChild(mk('span','',text(item.label)));button.appendChild(valueNode);
   valueNode.textContent=text(item.values.filter(function(option){return option.value===state[item.key]})[0].label)+' ▾';
   button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded','false');
   var selectedId=current,selectedSchema=schema;
   button.addEventListener('click',function(){
    if(disposed||blocked||current!==selectedId||schema!==selectedSchema)return;
    var manager=getManager();if(!manager||typeof manager.toggle!=='function'||typeof manager.close!=='function')throw new Error('Preview picker requires the shared menu manager');
    if(manager.cur===menu&&opened&&opened.trigger===button){close();return}
    close(false);
    opened={id:current,schema:schema,item:item,trigger:button,valueNode:valueNode,restore:true};menu.triggers=[button];manager.toggle(menu);
   });host.appendChild(button);
  });
  if(animate)swap(before);
 }
 visible();
 return {select:select,
  busy:function(on,quiet){if(disposed)return;blocked=!!on;calm=blocked&&!!quiet;if(blocked)close(false);visible()},
  value:function(){var result={};if(!disposed&&schema)schema.forEach(function(item){result[item.key]=values[current][item.key]});return result},
  dispose:function(){if(disposed)return;close(false);disposed=true;schema=null;values=Object.create(null);menu.triggers=[];if(host.parentNode)host.parentNode.removeChild(host);if(panel.parentNode)panel.parentNode.removeChild(panel)}
 };
}
root.FKModelState={create:create};
})(window);
