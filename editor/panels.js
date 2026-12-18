/* editor/panels.js — Find grid and help sheet. Map: docs/index.md */
/* ===== section: fk-grid.js ===== */
/* Find UI. Object preparation and snapshots belong to FKAPI/FKView. */
(function(){
var FK=window.FK,A=window.FKAPI;
function T(k,p){return FK.t(k,p)}
function $(s){return document.querySelector(s)}
var PAGE=60,box=$('#fkGrid'),more=$('#fkMore'),qi=$('#q');
var pv={},generation=0,lastPack=null,lastCat=null,lastSig='',prevMode='search',savedY=0,clicked=false;
var ids=[],shown=0,tmr=null,category='all',M=window.FKM;
/* The sections are the folders under textures in the game files, named as they are and the same in both languages; only All is translated. */
var categories=[['all','All','Всё'],['blocks','blocks','blocks'],['colormap','colormap','colormap'],['entity','entity','entity'],['environment','environment','environment'],['gui','gui','gui'],['items','items','items'],['map','map','map'],['misc','misc','misc'],['models','models','models'],['painting','painting','painting'],['particle','particle','particle'],['particles','particles','particles'],['persona_thumbnails','persona_thumbnails','persona_thumbnails'],['trims','trims','trims'],['ui','ui','ui']];
function categoryLabel(row){return row[FK.lang()==='ru'?2:1]}
/* A card is listed under its own category and under the ones in catalog.alsoCategories (a block that an item name opens is also an item). */
function ownCategory(cat,id){return cat.category&&cat.category[id]||'blocks'}
function inCategory(cat,id,name){var also=cat.alsoCategories&&cat.alsoCategories[id]||[];return ownCategory(cat,id)===name||also.indexOf(name)>=0}
var filterHost=document.createElement('span'),filterButton=document.createElement('button');
filterHost.className='fk-header-help';filterButton.type='button';filterButton.className='btn fkHelpBtn';
filterButton.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h9m4 0h3M4 12h3m4 0h9M4 18h9m4 0h3"/><path d="M13 3v6M7 9v6m6 0v6"/></svg>';
filterButton.setAttribute('aria-haspopup','dialog');filterButton.setAttribute('aria-expanded','false');filterButton.setAttribute('aria-controls','fkCategoryDialog');filterHost.appendChild(filterButton);
var helpSlot=$('#fkHelpSlot');helpSlot.parentNode.insertBefore(filterHost,helpSlot);
/* The category filter is a sheet made by FKM.createSheet: the categories are buttons, two in a row (.fkCategoryList in editor/editor.css). A tap chooses the category at once and closes the sheet; the backdrop tap and Escape close it through FKM. */
var filterUi=M.createSheet({id:'fkCategoryDialog'}),filterList=document.createElement('div');
filterList.className='fkCategoryList';filterList.setAttribute('role','radiogroup');filterUi.body.appendChild(filterList);
/* A chosen section turns the filter button burgundy (data-kind danger, rule in shared/styles.css). */
function updateFilter(){var row=categories.filter(function(x){return x[0]===category})[0],label=(FK.lang()==='ru'?'Категория: ':'Category: ')+categoryLabel(row);filterButton.title=label;filterButton.setAttribute('aria-label',label);if(category==='all')filterButton.removeAttribute('data-kind');else filterButton.setAttribute('data-kind','danger')}
var filterMenu={triggers:[filterButton],show:function(){
  var title=FK.lang()==='ru'?'Категория':'Category',selected=null;
  filterUi.title.textContent=title;filterList.setAttribute('aria-label',title);filterList.textContent='';
  categories.forEach(function(row){
    var button=document.createElement('button'),active=category===row[0];
    button.type='button';button.className='btn'+(active?' on':'');button.textContent=categoryLabel(row);button.setAttribute('role','radio');button.setAttribute('aria-checked',String(active));
    button.addEventListener('click',function(){var changed=category!==row[0];category=row[0];updateFilter();M.close();if(changed){clearTimeout(tmr);savedY=0;render();window.scrollTo(0,0)}});
    filterList.appendChild(button);if(active)selected=button;
  });
  filterUi.show();filterButton.setAttribute('aria-expanded','true');if(selected)selected.focus();
},hide:function(){filterUi.hide();filterButton.setAttribute('aria-expanded','false')}};
filterButton.addEventListener('click',function(){M.toggle(filterMenu)});
updateFilter();
function invalidatePreviews(){generation++}
function valid(gen){return gen===generation&&A.state.mode==='search'&&!document.hidden}
function packData(){try{var d=JSON.parse(localStorage.getItem('fk070_packs'));return (d&&d.packs&&d.packs.filter(function(x){return x.id===d.active})[0])||null}catch(e){return null}}
function packMap(){var p=packData(),m={};if(p)p.textures.forEach(function(t){if(t.data)m['textures/'+t.path]=t.data});return m}
function samePack(a,b){var ka=Object.keys(a);if(ka.length!==Object.keys(b).length)return false;for(var i=0;i<ka.length;i++)if(a[ka[i]]!==b[ka[i]])return false;return true}
function applyPack(){var c=A.grid(),m=packMap();if(lastPack&&samePack(m,lastPack))return false;invalidatePreviews();lastPack=m;c.setPack(m);pv={};return true}
/* Returning from the editor keeps the preview cache: paint() makes a card again only when its edited state or the edit count it was made at has changed, so only cards with changed textures (and their families) are redrawn. A pack changed from outside the editor still clears the cache in applyPack. */
function discardEdits(){invalidatePreviews();var c=A.grid();c.discard();var m=packMap();lastPack=m;c.setPack(m)}
/* Previews are prepared about twelve rows ahead of the screen (2000px), in document order, so scrolling finds them ready. */
var obs=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&A.state.mode==='search'&&!document.hidden){obs.unobserve(e.target);paint(e.target)}})},{rootMargin:'2000px 0px'});
var mobs=new IntersectionObserver(function(es){if(A.state.mode==='search'&&!document.hidden&&es[0].isIntersecting&&shown<ids.length){addPage();mobs.unobserve(more);mobs.observe(more)}},{rootMargin:'400px'});
/* While the loading screen of the shell is still in the page, previews wait: they are heavy and not needed on the home screen, and they would make its fade-out stutter. The wait ends when the screen is gone (or after 13 seconds, in case it was never removed); then every card is observed again and the background preparation starts. The shell is asked through parent.FKE.host (app/editor-bridge.js). */
function splashUp(){try{return !!parent.FKE.host.splashUp()&&performance.now()<13000}catch(e){return false}}
var holdTimer=null;
function hold(){if(holdTimer)return true;if(!splashUp())return false;holdTimer=setTimeout(function(){holdTimer=null;if(splashUp()){hold();return}Array.prototype.forEach.call(box.querySelectorAll('.fkc'),function(k){obs.unobserve(k);obs.observe(k)});warm()},200);return true}
function paint(card){
  var c=A.grid();if(!c.catalog||A.state.mode!=='search'||document.hidden||hold())return;
  var id=card.getAttribute('data-id'),ed=!!c.edited(id),edits=A.edits||0,e=pv[id],gen=generation;
  if(e&&e.ed===ed&&(!ed||e.e===edits)){setImg(card,e.u);return}if(card.fkPending===gen)return;card.fkPending=gen;
  function current(){return valid(gen)&&card.isConnected&&A.grid().catalog===c.catalog}
  Promise.resolve().then(function(){return current()?c.preview(id,current):null}).then(function(u){if(card.fkPending===gen)card.fkPending=null;if(!current())return;if(u)pv[id]={u:u,ed:ed,e:edits};setImg(card,u)},function(){if(card.fkPending===gen)card.fkPending=null});
}
function setImg(card,u){var im=card.querySelector('img');if(im&&u)im.src=u}
/* Background preparation: while the browser is idle, the previews of the next AHEAD cards (about fifteen rows) are made one by one in document order, on screen or not, and the grid is extended ahead of the scroll position. Scrolling then finds cards ready. */
var AHEAD=45,warmTimer=null;
function idle(fn){return window.requestIdleCallback?window.requestIdleCallback(fn,{timeout:400}):setTimeout(fn,60)}
function warm(){
  if(warmTimer)return;
  warmTimer=idle(function(){
    warmTimer=null;
    if(A.state.mode!=='search'||document.hidden||!A.grid().catalog||hold())return;
    var cards=box.querySelectorAll('.fkc'),n=cards.length,first=0;
    while(first<n&&cards[first].getBoundingClientRect().bottom<0)first++;
    if(shown<ids.length&&n-first<AHEAD){addPage();warm();return}
    for(var i=first;i<Math.min(n,first+AHEAD);i++){
      var k=cards[i];
      if(k.fkWarm!==generation){k.fkWarm=generation;obs.unobserve(k);paint(k);warm();return}
    }
  });
}
function mkCard(c,id){var b=document.createElement('button');b.type='button';b.className='fkc';b.setAttribute('data-id',id);var p=document.createElement('div');p.className='fkp';p.appendChild(document.createElement('img'));var n=document.createElement('div');n.className='fkn';n.textContent=id.replace(/_/g,' ');b.appendChild(p);b.appendChild(n);b.classList.toggle('fk-edited',!!c.edited(id));return b}
function addPage(){var c=A.grid();if(!c.catalog)return;var end=Math.min(shown+PAGE,ids.length);for(var i=shown;i<end;i++){var k=mkCard(c,ids[i]);box.appendChild(k);obs.observe(k)}shown=end}
function note(text){obs.disconnect();box.innerHTML='';ids=[];var m=document.createElement('div');m.id='fkEmpty';m.textContent=text;box.appendChild(m)}
function statusNote(s){if(s.status==='failed')return s.error&&s.error.code==='catalog_no_blocks'?T('cat.no_blocks'):T('cat.failed',{detail:s.error?s.error.detail:''});if(s.status==='empty')return T('cat.empty');return T('cat.loading')}
function sig(c){return Object.keys(c.dirty||{}).length+'|'+(A.edits||0)}
function render(){
  invalidatePreviews();obs.disconnect();var c=A.grid();mobs.unobserve(more);shown=0;
  if(!c.catalog){note(statusNote(A.state));return}
  var qv=qi.value.trim().toLowerCase().replace(/\s+/g,'_'),cards=c.catalog.cards;
  var found=typeof c.search==='function'?c.search(qv):cards.filter(function(id){return !qv||id.indexOf(qv)>=0});
  ids=found.filter(function(id){return category==='all'||inCategory(c.catalog,id,category)});
  lastCat=c.catalog;lastSig=sig(c);box.innerHTML='';
  if(!ids.length){if(category==='all'||category==='blocks')note(T('cat.none'));return}
  addPage();mobs.observe(more);warm();
}
function refresh(){invalidatePreviews();obs.disconnect();var c=A.grid();Array.prototype.forEach.call(box.querySelectorAll('.fkc'),function(k){k.classList.toggle('fk-edited',!!c.edited(k.getAttribute('data-id')));obs.observe(k)});warm()}
function restoreScroll(y){var de=document.documentElement;while(shown<ids.length&&de.scrollHeight<y+window.innerHeight)addPage();window.scrollTo(0,y);requestAnimationFrame(function(){window.scrollTo(0,y)});warm()}
qi.addEventListener('input',function(){invalidatePreviews();clearTimeout(tmr);tmr=setTimeout(render,150)});
window.addEventListener('scroll',warm,{passive:true});
document.addEventListener('visibilitychange',function(){if(document.hidden){invalidatePreviews()}else if(A.state.mode==='search'){var changed=applyPack();if(changed||A.grid().catalog!==lastCat)render();else refresh();mobs.unobserve(more);mobs.observe(more);warm()}});
/* Under the Items filter a block card that an item name opens opens in the Icon view, as the item looks in the inventory. */
box.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('.fkc'):null;if(!b)return;savedY=window.scrollY;clicked=true;var c=A.grid(),id=b.getAttribute('data-id');c.select(id,category==='items'&&ownCategory(c.catalog,id)!=='items'?'sprite':undefined);A.setMode('edit')});
$('#fkBack').addEventListener('click',function(){try{parent.FKE.host.back()}catch(e){}});
A.subscribe(function(s){var force=false,y=0;if(s.mode!==prevMode){if(s.mode==='edit'){if(M.cur===filterMenu)M.close();invalidatePreviews();if(!clicked)savedY=0;clicked=false}else if(prevMode==='edit'){discardEdits();force=true;y=savedY}prevMode=s.mode}if(s.mode!=='search')return;var c=A.grid(),changed=applyPack();if(!c.catalog){note(statusNote(s));return}if(force||changed||c.catalog!==lastCat)render();else if(sig(c)!==lastSig){lastSig=sig(c);refresh()}if(y)restoreScroll(y);warm()});
applyPack();render();
})();
/* ===== section: fk-help.js ===== */
/* fk-help.js: help sheet of the editor: usage notes, catalog status, selected block info and recent errors.
   Every line is built from FKAPI.state, never from text on the page. */
(function(){
var FK=window.FK,A=window.FKAPI,M=window.FKM;
function T(k,p){return FK.t(k,p)}
function mk(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
var DOTS='<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="12" cy="4.5" r="2.4"/><circle cx="12" cy="12" r="2.4"/><circle cx="12" cy="19.5" r="2.4"/></svg>';

function catText(s){
  if(s.status==='failed')return s.error&&s.error.code==='catalog_no_blocks'?T('cat.no_blocks'):T('cat.failed',{detail:s.error?s.error.detail:''});
  if(s.status==='empty')return T('cat.empty');
  if(s.status==='ready'){
    var t=s.source==='cache'?(s.refreshing?T('cat.cache_refreshing',{n:s.count}):(s.refreshFailed?T('cat.cache_failed',{n:s.count,detail:s.refreshFailed}):T('cat.cache',{n:s.count}))):T('cat.ready',{n:s.count});
    return s.filtered?t:t+' '+T('cat.unfiltered');
  }
  return T('cat.loading');
}
function infoText(i){
  var t=T('info.selected',{id:i.id});
  if(i.forms.length)t+=' '+T('info.forms',{list:i.forms.map(function(k){return T('shape.'+k).toLowerCase()}).join(', ')});
  if(i.note)t+=' '+T('info.note.'+i.note);
  return t+' '+T('info.kind.'+i.kind);
}
function errText(e){
  var k='err.'+e.code,t=T(k,{detail:e.detail});
  return t===k?e.code+(e.detail?': '+e.detail:''):t;
}

var ui=M.createSheet({id:'fkHelpDialog'}),text=mk('div',''),state=mk('div','');
var row=mk('div','row'),close=mk('button','btn',T('ui.close'));
close.type='button';row.appendChild(close);
ui.title.textContent=T('ui.help');
['help.p1','help.p2','help.p3','help.p4'].forEach(function(k){text.appendChild(mk('p','lbl',T(k)))});
ui.body.appendChild(text);ui.body.appendChild(state);ui.body.appendChild(row);

/* Each state line is a note with its status: burgundy for a failed catalog and for errors, bronze for reference lines (file, catalog, block info). */
function fill(){
  state.innerHTML='';
  var s=A.state,o=null;
  try{o=A.grid().obj()}catch(e){}
  function p(t,status){var n=mk('div','fkNote');n.dataset.status=status;n.appendChild(mk('p','lbl',t));state.appendChild(n)}
  if(o&&o.file)p(T('help.file',{name:o.file}),'warning');
  p(catText(s),s.status==='failed'?'danger':'warning');
  if(s.info)p(infoText(s.info),'warning');
  s.errors.forEach(function(e){p(errText(e),'danger')});
}
function mkBtn(){
  var b=mk('button','btn fkHelpBtn');b.type='button';b.innerHTML=DOTS;
  b.title=T('ui.help');b.setAttribute('aria-label',T('ui.help'));b.setAttribute('aria-expanded','false');return b;
}
var b1=mkBtn(),b2=mkBtn(),slot1=document.getElementById('fkHelpSlot'),svc=document.getElementById('fkSvc');
if(slot1)slot1.appendChild(b1);
if(svc)svc.appendChild(b2);
function flag(v){b1.setAttribute('aria-expanded',v);b2.setAttribute('aria-expanded',v)}
var menu={triggers:[b1,b2],show:function(){fill();ui.show();flag('true')},hide:function(){ui.hide();flag('false')}};
b1.addEventListener('click',function(){M.toggle(menu)});
b2.addEventListener('click',function(){M.toggle(menu)});
close.addEventListener('click',function(){M.close()});
A.subscribe(function(){if(ui.panel.classList.contains('on'))fill()});
})();
/* ===== section: fk-message.js ===== */
/* The editor message line #msg takes its status from the key of the current message (FKAPI.state.message, set by say() in editor/core.js): burgundy for a failure, blue for a saved result, bronze for every other key, so a message never looks like the page. The shell toast does the same by its own table (MSG_KIND in app/shell.js). */
(function(){
var A=window.FKAPI,line=document.getElementById('msg');
if(!A||!line)return;
function kind(key){return /fail|error|unreadable|invalid/.test(key)?'danger':/saved|added|replaced|imported|copied/.test(key)?'accent':'warning'}
A.subscribe(function(s){var key=s.message&&s.message.key;if(key)line.dataset.status=kind(String(key));else delete line.dataset.status});
})();
