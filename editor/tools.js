/* editor/tools.js — drawing tools, colour palette and settings sheet. Map: docs/index.md */
/* fk-tools.js: drawing tools, colour palette and settings sheet. Uses the shared FKM.
   Builds its own panel inside #toolsPanel and talks to fk-core.js only through FKAPI.ctx. */
(function(){
var FK=window.FK,C=window.FKAPI.ctx;
function T(k){return FK.t(k)}
var ICONS={
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  rotl:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  rotr:'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  flipv:'<path d="M12 3v18"/><path d="m8 7 4-4 4 4"/><path d="m8 17 4 4 4-4"/>',
  fliph:'<path d="M3 12h18"/><path d="m7 8-4 4 4 4"/><path d="m17 8 4 4-4 4"/>',
  palette:'<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".6"/><circle cx="17.5" cy="10.5" r=".6"/><circle cx="6.5" cy="12.5" r=".6"/><circle cx="8.5" cy="7.5" r=".6"/>',
  gear:'<path d="M18.88 9.87L21.82 10.11L21.82 13.89L18.88 14.13L18.37 15.36L20.28 17.61L17.61 20.28L15.36 18.37L14.13 18.88L13.89 21.82L10.11 21.82L9.87 18.88L8.64 18.37L6.39 20.28L3.72 17.61L5.63 15.36L5.12 14.13L2.18 13.89L2.18 10.11L5.12 9.87L5.63 8.64L3.72 6.39L6.39 3.72L8.64 5.63L9.87 5.12L10.11 2.18L13.89 2.18L14.13 5.12L15.36 5.63L17.61 3.72L20.28 6.39L18.37 8.64Z"/><circle cx="12" cy="12" r="3.2"/>',
  pencil:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  eraser:'<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  bucket:'<path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/>',
  pipette:'<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
  drop:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  check:'<path d="M20 6 9 17l-5-5"/>'
};
function icon(n){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>'}
function mk(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function btn(cls,name,title){var b=mk('button',cls);b.type='button';b.innerHTML=icon(name);if(title){b.title=title;b.setAttribute('aria-label',title)}return b}
function h2(v){return ('0'+v.toString(16)).slice(-2)}

/* state */
var tool='pen',color=null,alpha=255,brush=1,queue=[],P={h:0,s:0,v:0,a:255},paletteMenus=null;
try{var sb=+localStorage.getItem('fk_brush');if(sb>=1&&sb<=8)brush=sb}catch(e){}
try{var q0=JSON.parse(localStorage.getItem('fk_hist'));if(Array.isArray(q0))queue=q0.filter(function(x){return /^#[0-9a-f]{8}$/.test(x)}).slice(0,20)}catch(e){}

/* colour maths */
function rgbOf(hex){var n=parseInt(hex.slice(1),16);return [n>>16&255,n>>8&255,n&255]}
function hex6(r,g,b){return '#'+h2(r)+h2(g)+h2(b)}
function hex8(){if(color===null)return null;var c=rgbOf(color);return hex6(c[0],c[1],c[2])+h2(alpha)}
function css(){if(alpha>=255)return color;var c=rgbOf(color);return 'rgba('+c[0]+','+c[1]+','+c[2]+','+(alpha/255)+')'}
function target(){var c=rgbOf(color);return [c[0],c[1],c[2],alpha]}
function hsv2rgb(h,s,v){var c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c,r=0,g=0,b=0;
  if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}
  return [Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)]}
function rgb2hsv(r,g,b){r/=255;g/=255;b/=255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,h=0;
  if(d){if(mx===r)h=60*(((g-b)/d)%6);else if(mx===g)h=60*((b-r)/d+2);else h=60*((r-g)/d+4)}
  if(h<0)h+=360;return [h,mx?d/mx:0,mx]}
function parseHex(t){t=String(t).trim().replace(/^#/,'');if(!/^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t))return null;
  if(t.length===3)t=t.replace(/./g,'$&$&');if(t.length===6)t+='ff';
  return [parseInt(t.slice(0,2),16),parseInt(t.slice(2,4),16),parseInt(t.slice(4,6),16),parseInt(t.slice(6,8),16)]}
/* Display-only RGBA previews, including transparency, are rasterized instead of CSS gradients. */
function palettePixels(w,h,rgba,kind){
  var out=new Uint8ClampedArray(w*h*4);
  for(var y=0;y<h;y++)for(var x=0;x<w;x++){
    var t=w>1?x/(w-1):0,c=kind==='hue'?hsv2rgb(t*360,1,1):rgba,a=kind==='hue'?1:kind==='alpha'?t:c[3]/255,bg=(Math.floor(x/5)+Math.floor(y/5))%2?230:187,i=(y*w+x)*4;
    for(var k=0;k<3;k++)out[i+k]=Math.round(c[k]*a+bg*(1-a));
    out[i+3]=255;
  }
  return out;
}
/* Colour canvases are styled by .fkColorCanvas and .fkColorRange in editor/editor.css, not here. */
function colorCanvas(w,h){
  var canvas=mk('canvas','fkColorCanvas');canvas.width=w;canvas.height=h;canvas.setAttribute('aria-hidden','true');return canvas;
}
function paintColor(canvas,rgba,kind){var g=canvas.getContext('2d'),image=g.createImageData(canvas.width,canvas.height);image.data.set(palettePixels(canvas.width,canvas.height,rgba,kind));g.putImageData(image,0,0)}
function colorRange(input){
  var host=mk('div','fkColorRange'),canvas=colorCanvas(240,16);
  host.appendChild(canvas);host.appendChild(input);return {host:host,canvas:canvas};
}

/* pixel operations on a 2D context */
function brushRect(w,h,size,x,y){
  var o=Math.floor((size-1)/2),l=Math.max(0,x-o),t=Math.max(0,y-o),r=Math.min(w,x-o+size),b=Math.min(h,y-o+size);
  return (r>l&&b>t)?{x:l,y:t,w:r-l,h:b-t}:null;
}
function dot(g,x,y){
  var r=brushRect(g.canvas.width,g.canvas.height,brush,x,y);if(!r)return;
  if(tool==='erase'||alpha<=0)g.clearRect(r.x,r.y,r.w,r.h);
  else{if(alpha<255)g.clearRect(r.x,r.y,r.w,r.h);g.fillStyle=css();g.fillRect(r.x,r.y,r.w,r.h)}
}
function line(g,a,b){
  var x=a.x,y=a.y,xEnd=b.x,yEnd=b.y;
  if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||!Number.isSafeInteger(xEnd)||!Number.isSafeInteger(yEnd))return;
  var dx=Math.abs(xEnd-x),dy=Math.abs(yEnd-y),sx=x<xEnd?1:-1,sy=y<yEnd?1:-1;
  var steps=Math.max(dx,dy),error=dx-dy;
  if(!Number.isSafeInteger(steps))return;
  var w=g.canvas.width,h=g.canvas.height;
  if(!w||!h)return;
  if(steps>Math.max(w,h)+brush){
    // Preserve the original raster phase while skipping invisible major-axis steps.
    var horizontal=dx>=dy,offset=Math.floor((brush-1)/2);
    var low=BigInt(Math.floor(offset-brush)+1),high=BigInt((horizontal?w:h)-1+offset);
    var start=BigInt(horizontal?x:y),direction=BigInt(horizontal?sx:sy);
    var major=BigInt(steps),minor=BigInt(horizontal?dy:dx);
    var first=direction>0n?low-start:start-high,last=direction>0n?high-start:start-low;
    if(first<0n)first=0n;
    if(last>major)last=major;
    var bx=BigInt(x),by=BigInt(y),xs=BigInt(sx),ys=BigInt(sy);
    for(var k=first;k<=last;k++){
      var across=(2n*k*minor+major)/(2n*major);
      dot(g,Number(bx+xs*(horizontal?k:across)),Number(by+ys*(horizontal?across:k)));
    }
    return;
  }
  for(var i=0;i<=steps;i++){
    dot(g,x,y);
    if(i===steps)return;
    var twice=2*error;
    if(twice>=-dy){error-=dy;x+=sx}
    if(twice<=dx){error+=dx;y+=sy}
  }
}
function floodFill(g,w,h,p){
  var img=g.getImageData(0,0,w,h),d=img.data,t=target();
  function at(x,y){return (y*w+x)*4}
  var i0=at(p.x,p.y),s=[d[i0],d[i0+1],d[i0+2],d[i0+3]];
  if(s[0]===t[0]&&s[1]===t[1]&&s[2]===t[2]&&s[3]===t[3])return;
  var st=[[p.x,p.y]];
  while(st.length){
    var q=st.pop(),x=q[0],y=q[1];if(x<0||y<0||x>=w||y>=h)continue;
    var i=at(x,y);if(d[i]!==s[0]||d[i+1]!==s[1]||d[i+2]!==s[2]||d[i+3]!==s[3])continue;
    d[i]=t[0];d[i+1]=t[1];d[i+2]=t[2];d[i+3]=t[3];
    st.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
  }
  C.pushUndo();g.putImageData(img,0,0);C.touched();
}
function swapColor(g,w,h,p){
  var img=g.getImageData(0,0,w,h),d=img.data,i0=(p.y*w+p.x)*4,r0=d[i0],g0=d[i0+1],b0=d[i0+2],a0=d[i0+3],t=target(),changed=false,i,hit;
  if(!a0){if(!t[3])return}else if(a0===t[3]&&r0===t[0]&&g0===t[1]&&b0===t[2])return;
  for(i=0;i<d.length;i+=4){
    hit=a0?(d[i]===r0&&d[i+1]===g0&&d[i+2]===b0&&d[i+3]===a0):(d[i+3]===0);
    if(hit){d[i]=t[0];d[i+1]=t[1];d[i+2]=t[2];d[i+3]=t[3];changed=true}
  }
  if(!changed)return;
  C.pushUndo();g.putImageData(img,0,0);C.touched();
}
function pickAt(g,p){
  var d=g.getImageData(p.x,p.y,1,1).data;if(!d[3])return;
  alpha=d[3];setColor(hex6(d[0],d[1],d[2]));queueFront();
}
/* The exact RGBA colours of the open sheet as hex8, most used first, fully transparent pixels left out, at most 64. The palette sheet offers them as a new palette. */
function textureColors(){
  if(!C.ready())return [];
  var g=C.g(),c=g.canvas,d=g.getImageData(0,0,c.width,c.height).data,count={},i,key;
  for(i=0;i<d.length;i+=4){if(!d[i+3])continue;key='#'+h2(d[i])+h2(d[i+1])+h2(d[i+2])+h2(d[i+3]);count[key]=(count[key]||0)+1}
  return Object.keys(count).sort(function(a,b){return count[b]-count[a]||(a<b?-1:1)}).slice(0,64);
}
function transform(kind){
  if(!C.ready())return;
  var g=C.g(),w=g.canvas.width,h=g.canvas.height;
  if((kind==='r'||kind==='l')&&w!==h)return;
  var img=g.getImageData(0,0,w,h),a=img.data,out=new Uint8ClampedArray(a.length),x,y,i,j,X,Y;
  for(y=0;y<h;y++)for(x=0;x<w;x++){
    if(kind==='r'){X=w-1-y;Y=x}else if(kind==='l'){X=y;Y=h-1-x}else if(kind==='v'){X=x;Y=h-1-y}else{X=w-1-x;Y=y}
    i=(y*w+x)*4;j=(Y*w+X)*4;out[j]=a[i];out[j+1]=a[i+1];out[j+2]=a[i+2];out[j+3]=a[i+3];
  }
  C.pushUndo();img.data.set(out);g.putImageData(img,0,0);C.touched();
}

/* The document loads the shared manager before the editor modules. */
var FKM=window.FKM;
if(!FKM)throw new Error('Drawing tools require the shared menu manager');
C.closeMenu=function(){if(!FKM.cur)return false;FKM.close();return true};
window.FKAPI.closeMenu=C.closeMenu;

/* panel */
var UI={};
/* A sheet made by FKM.createSheet. withOk adds the check button to the head; only the colour picker asks, because there the check applies the colour. The settings sheet applies at once and has a Close button at the bottom instead. */
function sheet(title,withOk){
  var ok=withOk?btn('fkOk','check',T('ui.done')):null,ui=FKM.createSheet(ok?{ok:ok}:{});
  ui.title.textContent=title;
  return {body:ui.body,ok:ok,show:ui.show,hide:ui.hide};
}
function setTool(t){
  tool=t;
  UI.toolBtns.forEach(function(b){b.classList.toggle('on',b.dataset.t===t)});
}
function setColor(c){
  color=c;
  if(tool==='pick'||tool==='erase')setTool('pen');
  syncSwatches();
}
function renderQueue(){
  var cur8=hex8();UI.sw.innerHTML='';
  (paletteMenus?paletteMenus.colors(queue):queue).forEach(function(h){
    var b=mk('button','fkSw'+(h===cur8?' on':''));b.type='button';b.dataset.c=h;b.setAttribute('aria-label',h);
    var sample=colorCanvas(32,32);b.appendChild(sample);paintColor(sample,parseHex(h));UI.sw.appendChild(b);
  });
}
function syncSwatches(){var cur8=hex8();UI.sw.querySelectorAll('.fkSw').forEach(function(b){b.classList.toggle('on',b.dataset.c===cur8)})}
function saveQueue(){try{localStorage.setItem('fk_hist',JSON.stringify(queue))}catch(e){}}
function queueFront(){
  var h=hex8();queue=[h].concat(queue.filter(function(x){return x!==h})).slice(0,20);
  saveQueue();renderQueue();UI.sw.scrollLeft=0;
}
function setBrush(n){
  brush=n;try{localStorage.setItem('fk_brush',String(n))}catch(e){}
  markBrush();
}
function markBrush(){UI.brushBtns.forEach(function(b){b.classList.toggle('on',+b.dataset.n===brush)})}
function markRes(n){UI.resBtns.forEach(function(b){b.classList.toggle('on',+b.dataset.r===n)})}

function build(root){
  var undo=btn('btn','undo',T('ui.undo')),redo=btn('btn','redo',T('ui.redo')),gear=btn('btn fkGap','gear',T('set.title')),top=mk('div',''),rotations=[],rst=null;top.id='fkTop';
  top.appendChild(undo);top.appendChild(redo);
  [['l','rotl','xform.rotl'],['r','rotr','xform.rotr'],['v','flipv','xform.flipv'],['h','fliph','xform.fliph']].forEach(function(d,i){
    var b=btn(i===0?'btn fkGap':'btn',d[1],T(d[2]));b.addEventListener('click',function(){transform(d[0])});if(d[0]==='l'||d[0]==='r')rotations.push(b);top.appendChild(b);
  });
  top.appendChild(gear);
  undo.addEventListener('click',C.undo);redo.addEventListener('click',C.redo);
  C.onHistory=function(u,r){undo.disabled=!u;redo.disabled=!r;var square=C.ready()&&C.g().canvas.width===C.g().canvas.height;rotations.forEach(function(b){b.disabled=!square});if(rst)rst.disabled=!C.ready()};

  var colors=mk('div','');colors.id='fkColors';
  var pb=btn('btn','palette',T('pal.title'));pb.id='fkPalBtn';
  UI.sw=mk('div','');UI.sw.id='fkSwatches';colors.appendChild(pb);colors.appendChild(UI.sw);

  var tools=mk('div','');tools.id='tools';
  var pick=btn('btn fkPick','pipette',T('tool.pick'));pick.dataset.t='pick';
  var seg=mk('div','seg');
  UI.toolBtns=[pick];
  [['pen','pencil','tool.pen'],['erase','eraser','tool.erase'],['fill','bucket','tool.fill'],['swap','drop','tool.swap']].forEach(function(d){
    var b=btn(d[0]==='pen'?'on':'',d[1],T(d[2]));b.dataset.t=d[0];seg.appendChild(b);UI.toolBtns.push(b);
  });
  tools.appendChild(pick);tools.appendChild(seg);
  UI.toolBtns.forEach(function(b){b.addEventListener('click',function(){setTool(b.dataset.t)})});

  /* The file buttons sit in two rows by logic. The row above (#fkSvc) changes the open drawing: Clear, and Restore original, which puts the vanilla texture of the open file back into the drawing field. The lowest row (#fkSvc2) brings a file in and out: Replace with its file input, and Download. */
  var svc=mk('div','');svc.id='fkSvc';
  var svc2=mk('div','');svc2.id='fkSvc2';
  var rep=mk('label','btn',T('ui.replace'));rep.setAttribute('for','file');
  var file=mk('input','');file.type='file';file.id='file';file.accept='image/png,image/*';
  var dl=mk('button','btn',T('ui.download'));dl.type='button';
  var clr=mk('button','btn',T('ui.clear'));clr.type='button';
  rst=mk('button','btn',FK.lang()==='ru'?'Восстановить оригинал':'Restore original');rst.type='button';rst.disabled=true;
  svc.appendChild(clr);svc.appendChild(rst);
  svc2.appendChild(rep);svc2.appendChild(dl);svc2.appendChild(file);
  /* The drawing bubble (#fkPngPanel, made by canvas.js) holds the window and the three tool rows; the two file rows stay below it. */
  var drawing=document.getElementById('fkPngPanel')||root;
  [top,colors,tools].forEach(function(e){drawing.appendChild(e)});root.appendChild(svc);root.appendChild(svc2);

  /* settings sheet: brush size, texture resolution, optional pixel grid and the switches of the drawing field; a Close button ends the sheet, as in the help sheet */
  var sg=sheet(T('set.title')),bs=mk('div','seg');UI.brushBtns=[];UI.resBtns=[];
  for(var n=1;n<=8;n++){var bb=mk('button','',String(n));bb.dataset.n=String(n);bs.appendChild(bb);UI.brushBtns.push(bb)}
  bs.addEventListener('click',function(e){var b=e.target.closest('button');if(b)setBrush(+b.dataset.n)});
  var rs=mk('div','seg');
  [16,32,64].forEach(function(v){var b=mk('button','',String(v));b.dataset.r=String(v);rs.appendChild(b);UI.resBtns.push(b)});
  rs.addEventListener('click',function(e){var b=e.target.closest('button');if(b)C.setRes(+b.dataset.r)});
  sg.body.appendChild(mk('p','lbl',T('set.brush')));sg.body.appendChild(bs);sg.body.appendChild(mk('p','lbl',T('set.res')));sg.body.appendChild(rs);
  if(window.FKPixelGrid){
    var gridLabels=FK.lang()==='ru'?{title:'Сетка пикселей',enabled:'Показывать сетку',step:'Шаг (px)'}:{title:'Pixel grid',enabled:'Show grid',step:'Step (px)'};
    window.FKPixelGrid.create({canvas:C.el.ed,settings:sg.body,getResolution:C.res,labels:gridLabels});
  }
  var closeRow=mk('div','row'),closeBtn=mk('button','btn',T('ui.close'));
  closeBtn.type='button';closeBtn.addEventListener('click',function(){FKM.close()});
  closeRow.appendChild(closeBtn);sg.body.appendChild(closeRow);
  var setM={triggers:[gear],show:sg.show,hide:sg.hide};
  gear.addEventListener('click',function(){FKM.toggle(setM)});
  C.onRes=markRes;

  /* palette sheet: HSV square, hue, opacity, RGBA fields, hex */
  var ps=sheet(T('pal.title'),true),svw=mk('div','fkSvW'),svCanvas=mk('canvas',''),mark=mk('div','fkMark');
  svCanvas.id='fkSV';svCanvas.width=240;svCanvas.height=170;svw.appendChild(svCanvas);svw.appendChild(mark);
  var r1=mk('div','fkRow'),prev=mk('div','fkPrev'),sl=mk('div','fkSl');
  var prevSample=colorCanvas(44,44);prev.appendChild(prevSample);
  var hue=mk('input','fkR');hue.id='fkHue';hue.type='range';hue.min='0';hue.max='360';hue.value='0';hue.setAttribute('aria-label',T('pal.hue'));
  var al=mk('input','fkR');al.id='fkAlpha';al.type='range';al.min='0';al.max='255';al.value='255';al.setAttribute('aria-label',T('pal.alpha'));
  var hueView=colorRange(hue),alphaView=colorRange(al);paintColor(hueView.canvas,null,'hue');
  sl.appendChild(hueView.host);sl.appendChild(alphaView.host);r1.appendChild(prev);r1.appendChild(sl);
  var fl=mk('div','fkFld'),fin={};
  ['R','G','B','A'].forEach(function(k){var lb=mk('label','',k),inp=mk('input','');inp.type='number';inp.min='0';inp.max='255';inp.inputMode='numeric';lb.appendChild(inp);fl.appendChild(lb);fin[k]=inp});
  var hx=mk('input','');hx.id='fkHex';hx.type='text';hx.autocomplete='off';hx.spellcheck=false;hx.setAttribute('aria-label',T('pal.hex'));
  [svw,r1,fl,hx].forEach(function(e){ps.body.appendChild(e)});
  function rgb(){return hsv2rgb(P.h,P.s,P.v)}
  function drawSV(){
    var g=svCanvas.getContext('2d'),w=svCanvas.width,h=svCanvas.height,gr=g.createLinearGradient(0,0,w,0);
    gr.addColorStop(0,'#fff');gr.addColorStop(1,'hsl('+P.h+',100%,50%)');g.fillStyle=gr;g.fillRect(0,0,w,h);
    var gv=g.createLinearGradient(0,0,0,h);gv.addColorStop(0,'rgba(0,0,0,0)');gv.addColorStop(1,'#000');g.fillStyle=gv;g.fillRect(0,0,w,h);
    mark.style.left=(P.s*100)+'%';mark.style.top=((1-P.v)*100)+'%';
  }
  function paint(skip){
    var c=rgb(),r=c[0],g=c[1],b=c[2],a=P.a;
    drawSV();hue.value=String(Math.round(P.h));al.value=String(a);
    paintColor(prevSample,[r,g,b,a]);paintColor(alphaView.canvas,[r,g,b,a],'alpha');
    if(skip!=='f'){fin.R.value=r;fin.G.value=g;fin.B.value=b;fin.A.value=a}
    if(skip!=='x')hx.value=(hex6(r,g,b)+h2(a)).toUpperCase();
  }
  function setRgba(r,g,b,a){var h=rgb2hsv(r,g,b);if(!(r===g&&g===b))P.h=h[0];P.s=h[1];P.v=h[2];P.a=a}
  function svAt(e){var rc=svCanvas.getBoundingClientRect();P.s=Math.max(0,Math.min(1,(e.clientX-rc.left)/rc.width));P.v=1-Math.max(0,Math.min(1,(e.clientY-rc.top)/rc.height));paint()}
  var drag=false;
  svCanvas.addEventListener('pointerdown',function(e){e.preventDefault();drag=true;try{svCanvas.setPointerCapture(e.pointerId)}catch(x){}svAt(e)});
  svCanvas.addEventListener('pointermove',function(e){if(drag)svAt(e)});
  svCanvas.addEventListener('pointerup',function(){drag=false});svCanvas.addEventListener('pointercancel',function(){drag=false});
  hue.addEventListener('input',function(){P.h=+hue.value;paint()});
  al.addEventListener('input',function(){P.a=+al.value;paint()});
  ['R','G','B','A'].forEach(function(k){fin[k].addEventListener('change',function(){
    var v=function(x){x=Math.round(+x);return isNaN(x)?0:Math.max(0,Math.min(255,x))};
    setRgba(v(fin.R.value),v(fin.G.value),v(fin.B.value),v(fin.A.value));paint()})});
  hx.addEventListener('change',function(){var p=parseHex(hx.value);if(p)setRgba(p[0],p[1],p[2],p[3]);paint()});
  var palM={triggers:[pb],show:ps.show,hide:ps.hide};
  function openPicker(){
    if(FKM.cur===palM){FKM.close();return}
    if(color!==null){
      var c=rgbOf(color),h=rgb2hsv(c[0],c[1],c[2]);
      P.h=(h[1]===0&&P.h)?P.h:h[0];P.s=h[1];P.v=h[2];P.a=alpha;
    }
    paint();FKM.open(palM);
  }
  pb.addEventListener('click',function(){if(paletteMenus)paletteMenus.open();else openPicker()});
  ps.ok.addEventListener('click',function(){var c=rgb();alpha=P.a;setColor(hex6(c[0],c[1],c[2]));queueFront();FKM.close()});

  /* The palette button opens the named sets; the first row of that sheet opens the picker above. */
  UI.sw.addEventListener('click',function(e){
    var b=e.target.closest('.fkSw');if(!b)return;
    var v=parseHex(b.dataset.c);alpha=v[3];setColor(b.dataset.c.slice(0,7));
  });
  import('../editor/palettes.mjs?v=0.9.21').then(function(module){
    paletteMenus=module.createEditorPalettes({button:pb,swatches:UI.sw,pick:openPicker,textureColors:textureColors,
      recent:function(){return queue.slice()},setRecent:function(next){queue=next},
      ready:function(){return window.FKAPI.state.mode==='edit'&&!window.FKAPI.busy},
      changed:function(){renderQueue();UI.sw.scrollLeft=0},saved:function(){C.say('msg.saved')},
      error:function(detail){C.say('msg.save_failed',{detail:detail})}});
    renderQueue();
  }).catch(function(error){C.say('msg.save_failed',{detail:error.message})});

  /* canvas pointer input */
  var ed=C.el.ed,down=false,last=null,strokeId=null,strokeG=null,strokeN=0,strokeW=0,strokeH=0,strokeEdits=0;
  function cell(e){var r=ed.getBoundingClientRect(),c=C.g().canvas;return {x:Math.floor((e.clientX-r.left)/r.width*c.width),y:Math.floor((e.clientY-r.top)/r.height*c.height)}}
  ed.addEventListener('pointerdown',function(e){
    if(down||!C.ready()||window.FKAPI.state.mode!=='edit')return;
    if(color===null&&tool!=='erase'&&tool!=='pick')return;
    var n=C.res(),g=C.g(),w=g.canvas.width,h=g.canvas.height,p=cell(e);if(p.x<0||p.y<0||p.x>=w||p.y>=h)return;
    e.preventDefault();ed.setPointerCapture(e.pointerId);
    if(tool==='pick'){pickAt(g,p);return}
    if(tool==='swap'){swapColor(g,w,h,p);return}
    if(tool==='fill'){floodFill(g,w,h,p);return}
    C.pushUndo();
    down=true;last=p;strokeId=e.pointerId;strokeG=g;strokeN=n;strokeW=w;strokeH=h;dot(g,p.x,p.y);C.touched();strokeEdits=window.FKAPI.edits;
  });
  ed.addEventListener('pointermove',function(e){
    if(!down||e.pointerId!==strokeId)return;
    if(!C.ready()||window.FKAPI.state.mode!=='edit'||C.g()!==strokeG||C.res()!==strokeN||strokeG.canvas.width!==strokeW||strokeG.canvas.height!==strokeH||window.FKAPI.edits!==strokeEdits){up();return}
    var p=cell(e);line(strokeG,last,p);last=p;C.touched();strokeEdits=window.FKAPI.edits;
  });
  function up(e){if(e&&e.pointerId!==strokeId)return;down=false;last=null;strokeId=null;strokeG=null}
  ed.addEventListener('pointerup',up);ed.addEventListener('pointercancel',up);ed.addEventListener('lostpointercapture',up);
  window.addEventListener('blur',function(){up()});
  document.addEventListener('visibilitychange',function(){if(document.hidden){up();if(paletteMenus)paletteMenus.leave()}});

  /* replace from PNG, clear, download */
  var importGen=0;
  window.FKAPI.subscribe(function(s){if(s.mode!=='edit'||window.FKAPI.busy){importGen++;up();if(paletteMenus)paletteMenus.leave()}});
  file.addEventListener('change',function(e){
    var inp=e.target,f=inp.files[0],gen=++importGen;inp.value='';
    if(!f||!C.ready()||window.FKAPI.state.mode!=='edit')return;
    var n=C.res(),g=C.g(),w=g.canvas.width,h=g.canvas.height,edits=window.FKAPI.edits,fr=new FileReader();
    function current(){return gen===importGen&&C.ready()&&window.FKAPI.state.mode==='edit'&&C.res()===n&&C.g()===g&&g.canvas.width===w&&g.canvas.height===h&&window.FKAPI.edits===edits}
    function failed(){if(current())C.say('msg.file_unreadable')}
    fr.onerror=failed;
    fr.onload=function(){if(!current())return;var img=new Image();
      img.onload=function(){
        if(!current())return;
        C.pushUndo();g.clearRect(0,0,w,h);g.imageSmoothingEnabled=false;g.drawImage(img,0,0,w,h);C.touched();
      };
      img.onerror=failed;
      img.src=fr.result};
    fr.readAsDataURL(f);
  });
  clr.addEventListener('click',function(){if(!C.ready())return;var g=C.g();C.pushUndo();g.clearRect(0,0,g.canvas.width,g.canvas.height);C.touched()});
  rst.addEventListener('click',function(){if(C.ready()){importGen++;up();C.restoreOriginal()}});
  /* Download saves the file that is open in the drawing field (C.resource()), with all its frames: one download per click. C.files() lists every file of the card, and starting several downloads at once lets the browser through only the first, so each texture used to give the same file. */
  dl.addEventListener('click',function(){
    var open=C.resource(),x=C.files().filter(function(f){return f.path===open+'.png'})[0];
    if(!x)return;
    var bin=atob(x.data.split(',')[1]),u=new Uint8Array(bin.length);for(var k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([u],{type:'image/png'}));a.download=x.path.split('/').pop();document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);
  });

  renderQueue();markBrush();markRes(C.res());C.syncHist();
}
build(document.getElementById('toolsPanel'));
})();
