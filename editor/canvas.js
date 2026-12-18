/* editor/canvas.js — pixel grid overlay and PNG viewport. Map: docs/index.md */
/* ===== section: fk-pixel-grid.js ===== */
/* Optional pixel-grid view. Call create explicitly from the editor settings builder. Its look is in editor/editor.css (.fkGrid*); only the overlay display (shown or hidden) is set here. */
(function(root){
'use strict';
var KEY='fk_pixel_grid.v1',NS='http://www.w3.org/2000/svg';
function validStep(value){var n=Number(value);return isFinite(n)&&n>=1&&Math.floor(n)===n?n:1}
function segments(width,height,step){var d='';for(var x=step;x<width;x+=step)d+='M'+x+' 0V'+height;for(var y=step;y<height;y+=step)d+='M0 '+y+'H'+width;return d}
/* Two more switches of the drawing field, both on by default, added to the settings sheet with the grid: the checkered backdrop (off: the image of #ed is cleared and the plain tone of the window behind it shows) and stopping the stroke when the pointer leaves the field (off: data-stroke-edge=keep on the canvas, read by canvasMove in the PNG viewport below). */
function extraOptions(doc,settings,canvas){
  var ru=!!(root.FK&&root.FK.lang&&root.FK.lang()==='ru');
  var list=[
    {key:'fk_checker.v1',title:ru?'Фон поля':'Field background',label:ru?'Шахматный фон':'Checkered background',apply:function(on){canvas.style.backgroundImage=on?'':'none'}},
    {key:'fk_stroke_edge.v1',title:ru?'Рисование':'Drawing',label:ru?'Прерывать рисование при выходе за поле':'Stop drawing when leaving the field',apply:function(on){if(on)delete canvas.dataset.strokeEdge;else canvas.dataset.strokeEdge='keep'}}
  ];
  return list.map(function(o){
    var on=true,block=doc.createElement('div'),head=doc.createElement('p'),line=doc.createElement('div'),label=doc.createElement('label'),box=doc.createElement('input');
    try{var saved=JSON.parse(root.localStorage.getItem(o.key));if(typeof saved==='boolean')on=saved}catch(e){}
    head.className='lbl';head.textContent=o.title;line.className='row row--center';label.className='fkGridOpt';
    box.type='checkbox';box.checked=on;label.appendChild(box);label.appendChild(doc.createTextNode(o.label));
    line.appendChild(label);block.appendChild(head);block.appendChild(line);settings.appendChild(block);
    o.apply(on);
    box.addEventListener('change',function(){o.apply(box.checked);try{root.localStorage.setItem(o.key,JSON.stringify(box.checked))}catch(e){}});
    return block;
  });
}
function create(options){
  var canvas=options.canvas,settings=options.settings,getResolution=options.getResolution,labels=options.labels;
  if(!canvas||!canvas.parentNode||!settings||typeof getResolution!=='function'||!labels)throw new Error('Pixel grid needs canvas, settings, resolution and labels');
  var doc=canvas.ownerDocument,state={enabled:false,step:1},observer=null,destroyed=false;
  try{var saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved.enabled==='boolean'){state.enabled=saved.enabled;state.step=validStep(saved.step)}}catch(e){}
  var host=doc.createElement('div'),overlay=doc.createElementNS(NS,'svg'),path=doc.createElementNS(NS,'path');
  host.className='fkGridHost';
  canvas.parentNode.insertBefore(host,canvas);host.appendChild(canvas);
  overlay.setAttribute('aria-hidden','true');overlay.setAttribute('focusable','false');overlay.setAttribute('preserveAspectRatio','none');
  overlay.setAttribute('class','fkGridOverlay');
  path.setAttribute('fill','none');path.setAttribute('stroke','rgba(255,255,255,.65)');path.setAttribute('stroke-width','1');path.setAttribute('vector-effect','non-scaling-stroke');
  overlay.appendChild(path);host.appendChild(overlay);
  var panel=doc.createElement('div'),title=doc.createElement('p'),row=doc.createElement('div'),enabledLabel=doc.createElement('label'),toggle=doc.createElement('input'),stepLabel=doc.createElement('label'),input=doc.createElement('input');
  title.className='lbl';title.textContent=labels.title;row.className='row row--center';
  enabledLabel.className='fkGridOpt';toggle.type='checkbox';enabledLabel.appendChild(toggle);enabledLabel.appendChild(doc.createTextNode(labels.enabled));
  stepLabel.className='fkGridOpt';stepLabel.appendChild(doc.createTextNode(labels.step));input.type='number';input.min='1';input.step='1';input.inputMode='numeric';input.className='fkGridStep';stepLabel.appendChild(input);
  row.appendChild(enabledLabel);row.appendChild(stepLabel);panel.appendChild(title);panel.appendChild(row);settings.appendChild(panel);
  var extra=extraOptions(doc,settings,canvas);
  function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
  function refresh(){
    if(destroyed)return;
    var w=Number(canvas.width),h=Number(canvas.height);
    if(!isFinite(w)||!isFinite(h)||w<1||h<1||Math.floor(w)!==w||Math.floor(h)!==h){overlay.style.display='none';return}
    toggle.checked=state.enabled;input.max=String(Math.max(w,h));input.value=String(state.step);input.disabled=!state.enabled;
    var hidden=canvas.style.visibility==='hidden'||canvas.hidden;
    overlay.style.display=state.enabled&&!hidden?'block':'none';
    overlay.setAttribute('viewBox','0 0 '+w+' '+h);path.setAttribute('d',segments(w,h,state.step));
  }
  function onToggle(){state.enabled=toggle.checked;save();refresh()}
  function onStep(){var n=Math.max(Number(canvas.width),Number(canvas.height)),v=validStep(input.value);state.step=Math.min(v,isFinite(n)&&n>=1?Math.floor(n):v);save();refresh()}
  toggle.addEventListener('change',onToggle);input.addEventListener('change',onStep);
  if(root.MutationObserver){observer=new root.MutationObserver(refresh);observer.observe(canvas,{attributes:true,attributeFilter:['width','height','style','hidden']})}
  refresh();
  return {refresh:refresh,destroy:function(){if(destroyed)return;destroyed=true;if(observer)observer.disconnect();toggle.removeEventListener('change',onToggle);input.removeEventListener('change',onStep);panel.parentNode.removeChild(panel);extra.forEach(function(n){if(n.parentNode)n.parentNode.removeChild(n)});host.parentNode.insertBefore(canvas,host);host.parentNode.removeChild(host)}};
}
root.FKPixelGrid={create:create};
})(window);
/* ===== section: fk-png-viewport.js ===== */
/* PNG view only: preserve the existing canvas, pixels and editing history.
   Loads after core.js and before tools.js so navigation gates input before drawing tools. */
(function(root){
'use strict';
function clamp(n,a,b){return Math.max(a,Math.min(b,n))}
function fit(w,h,vw,vh){var k=Math.min(vw/w,vh/h);return {width:w*k,height:h*k}}
function bound(s,b,vw,vh){var m=Math.min(48,vw/4,vh/4);return {z:s.z,x:clamp(s.x,m-b.width*s.z,vw-m),y:clamp(s.y,m-b.height*s.z,vh-m)}}
function initial(b,vw,vh){return {z:1,x:(vw-b.width)/2,y:(vh-b.height)/2}}
function zoom(s,factor,from,to,b,vw,vh){var z=clamp(s.z*factor,.25,256),k=z/s.z;return bound({z:z,x:to.x-(from.x-s.x)*k,y:to.y-(from.y-s.y)*k},b,vw,vh)}
function gesture(points){var p=Array.from(points.values());if(!p.length)return null;if(p.length===1)return {x:p[0].x,y:p[0].y,d:0};return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)}}
var mounted=new WeakSet();
function create(canvas,api){
 if(!canvas||!api||!api.ctx||!canvas.parentNode)throw new Error('PNG viewport requires the editor canvas and API');
 var doc=canvas.ownerDocument,panel=canvas.parentNode,C=api.ctx,ru=root.FK.lang()==='ru';
 if(mounted.has(canvas)||panel.id==='fkPngPanel')throw new Error('PNG viewport already mounted');
 mounted.add(canvas);
 panel.id='fkPngPanel';panel.classList.add('fkPngPanel','fkBubble');
 function element(tag,cls){var e=doc.createElement(tag);if(cls)e.className=cls;return e}
 var controls=element('div','fkPngControls'),freeButton=element('button','fkBtn'),resetButton=element('button','fkBtn'),view=element('div','fkPngClip'),surface=element('div','fkPngSurface');
 var setLabel=ru?'Задать позицию':'Set position',lockLabel=ru?'Зафиксировать':'Lock position';
 freeButton.type=resetButton.type='button';freeButton.textContent=setLabel;resetButton.textContent=ru?'Начальная позиция':'Initial position';
 freeButton.setAttribute('aria-pressed','false');view.tabIndex=0;view.setAttribute('aria-label',ru?'Поле рисования. В режиме «Задать позицию»: перетаскивание и масштаб двумя пальцами.':'Drawing field. In "Set position" mode: drag and pinch to zoom.');
 controls.appendChild(freeButton);controls.appendChild(resetButton);panel.insertBefore(controls,canvas);panel.insertBefore(view,canvas);view.appendChild(surface);surface.appendChild(canvas);
 var free=false,points=new Map(),last=null,paintingPointer=null,b={width:1,height:1},s={z:1,x:0,y:0},vw=0,vh=0,iw=0,ih=0,source=null,resource=null;
 function usable(){return api.state.mode==='edit'&&!api.busy&&C.viewReady()&&!doc.hidden}
 function draw(){surface.style.width=b.width+'px';surface.style.height=b.height+'px';surface.style.transform='translate('+s.x+'px,'+s.y+'px) scale('+s.z+')'}
 function releasePaint(){var id=paintingPointer;paintingPointer=null;if(id!==null)try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}catch(error){}}
 function cancel(){var ids=Array.from(points.keys());points.clear();last=null;ids.forEach(function(id){try{if(view.hasPointerCapture(id))view.releasePointerCapture(id)}catch(error){}});releasePaint()}
 function setFree(value){cancel();free=value;panel.classList.toggle('fkPngFree',free);freeButton.setAttribute('aria-pressed',String(free));freeButton.textContent=free?lockLabel:setLabel}
 function reset(){cancel();s=initial(b,vw,vh);draw()}
 /* The bubble is hidden while the editor is busy, except for a switch inside one card (api.quiet, set by FKAPI.loading in editor/core.js): there it stays in place and only takes no input. */
 function sync(){
  var ready=usable();freeButton.disabled=resetButton.disabled=!ready;panel.inert=!!api.busy;panel.style.visibility=api.busy&&!api.quiet?'hidden':'';
  if(!ready){cancel();if(api.state.mode!=='edit')setFree(false);return}
  var w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
  var selected=C.resource(),changed=source!==api.cur()||resource!==selected||iw!==canvas.width||ih!==canvas.height,old=b;
  var center={x:vw?(vw/2-s.x)/(old.width*s.z):.5,y:vh?(vh/2-s.y)/(old.height*s.z):.5};
  b=fit(canvas.width,canvas.height,w,h);
  if(changed){setFree(false);s=initial(b,w,h)}else if(w!==vw||h!==vh)s=bound({z:s.z,x:w/2-center.x*b.width*s.z,y:h/2-center.y*b.height*s.z},b,w,h);
  vw=w;vh=h;iw=canvas.width;ih=canvas.height;source=api.cur();resource=selected;draw();
 }
 function point(e){var r=view.getBoundingClientRect();return {x:e.clientX-r.left-view.clientLeft,y:e.clientY-r.top-view.clientTop}}
 function begin(e){
  if(!free||!usable()||(e.pointerType==='mouse'&&e.button!==0))return;
  e.preventDefault();points.set(e.pointerId,point(e));last=gesture(points);try{view.setPointerCapture(e.pointerId)}catch(error){}
 }
 function move(e){
  if(!free||!points.has(e.pointerId))return;
  if(!usable()){cancel();return}
  e.preventDefault();points.set(e.pointerId,point(e));var next=gesture(points),factor=last.d>0&&next.d>0?next.d/last.d:1;
  s=zoom(s,factor,last,next,b,vw,vh);last=next;draw();
 }
 function end(e){points.delete(e.pointerId);last=gesture(points);if(paintingPointer===e.pointerId)paintingPointer=null}
 function canvasDown(e){if(free){begin(e);e.preventDefault();e.stopImmediatePropagation()}else paintingPointer=e.pointerId}
 function canvasMove(e){
  if(free){move(e);e.preventDefault();e.stopImmediatePropagation();return}
  if(paintingPointer===e.pointerId&&canvas.dataset.strokeEdge!=='keep'){var r=view.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>=r.right||e.clientY>=r.bottom){releasePaint();e.stopImmediatePropagation()}}
 }
 freeButton.addEventListener('click',function(){if(usable())setFree(!free)});
 resetButton.addEventListener('click',function(){if(usable())reset()});
 canvas.addEventListener('pointerdown',canvasDown);canvas.addEventListener('pointermove',canvasMove);
 view.addEventListener('pointerdown',begin);root.addEventListener('pointermove',move,{passive:false});
 root.addEventListener('pointerup',end);root.addEventListener('pointercancel',end);view.addEventListener('lostpointercapture',end);
 view.addEventListener('wheel',function(e){if(!free||!usable())return;e.preventDefault();var p=point(e),unit=e.deltaMode===1?16:e.deltaMode===2?vh:1;s=zoom(s,Math.exp(clamp(-e.deltaY*unit*.002,-4,4)),p,p,b,vw,vh);draw()},{passive:false});
 view.addEventListener('keydown',function(e){
  if(!free||!usable())return;var p={x:vw/2,y:vh/2},d={ArrowLeft:[24,0],ArrowRight:[-24,0],ArrowUp:[0,24],ArrowDown:[0,-24]}[e.key];
  if(e.key==='Home'||e.key==='0'){e.preventDefault();reset();return}
  if(d){e.preventDefault();s=bound({z:s.z,x:s.x+d[0],y:s.y+d[1]},b,vw,vh);draw()}
  else if(['+','=','-','_'].includes(e.key)){e.preventDefault();s=zoom(s,e.key==='-'||e.key==='_'?.8:1.25,p,p,b,vw,vh);draw()}
 });
 root.addEventListener('blur',cancel);doc.addEventListener('visibilitychange',function(){if(doc.hidden)cancel();else sync()});
 if(root.ResizeObserver)new root.ResizeObserver(sync).observe(view);else root.addEventListener('resize',sync);
 if(root.MutationObserver)new root.MutationObserver(sync).observe(canvas,{attributes:true,attributeFilter:['width','height']});
 api.subscribe(sync);sync();
 return {reset:reset,free:function(){return free},state:function(){return {z:s.z,x:s.x,y:s.y}}};
}
root.FKPngViewport={fit:fit,bound:bound,initial:initial,zoom:zoom,gesture:gesture,create:create};
if(root.document)root.FKPngViewport.instance=create(root.document.getElementById('ed'),root.FKAPI);
})(typeof window==='undefined'?globalThis:window);
