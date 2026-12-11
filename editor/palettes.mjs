/* editor/palettes.mjs — personal palettes in the editor. Map: docs/index.md */
import {createPaletteStore,paintPaletteSample,PALETTE_KEY} from '../shared/palettes.mjs?v=0.9.20';
const TRASH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
/* The palette button (o.button, made by tools.js) is one button: the palette icon, the name of the active set and an arrow. A tap opens the sheet of sets through open(); the first row of the sheet calls o.pick() to open the colour picker and shows the same palette icon, copied from the button so the icon is defined once. */
export function createEditorPalettes(o){
 const doc=o.button.ownerDocument,manager=window.FKM,store=createPaletteStore(),L=(en,ru)=>window.FK.lang()==='ru'?ru:en;
 let state={schema:1,active:null,palettes:[]},mode='choose',snapshot=[],trigger=null,ask=null;
 function el(tag,cls,text){const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
 function button(text,action){const n=el('button','ghost',text);n.type='button';n.onclick=action;return n}
 function act(text,action,kind){const n=el('button','fkBtn',text);n.type='button';if(kind)n.dataset.kind=kind;n.onclick=action;return n}
 const select=o.button,caption=el('span','fkPalName'),arrow=el('span','fkPalArrow','▾');
 arrow.setAttribute('aria-hidden','true');select.append(caption,arrow);
 const panel=el('div','fkBack'),sheet=el('section','fkSheet'),head=el('div','fkHead'),title=el('span','fkTitle'),body=el('div'),error=el('p','lbl');
 panel.id='fkPaletteDialog';title.id=panel.id+'Title';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby',title.id);error.setAttribute('role','status');head.appendChild(title);sheet.append(head,body,error);panel.appendChild(sheet);doc.body.appendChild(panel);
 select.setAttribute('aria-haspopup','dialog');select.setAttribute('aria-controls',panel.id);select.setAttribute('aria-expanded','false');
 function current(){return state.palettes.find(p=>p.id===state.active)||null}
 function colors(){const p=current();return (p?p.colors:o.recent()).slice()}
 function report(e){o.error(L('Palettes could not be read or saved.','Не удалось прочитать или сохранить палитры.'))}
 function refresh(){try{state=store.read()}catch(e){report(e)}const p=current();caption.textContent=p?p.name:L('Mix','Микс');select.title=caption.textContent;select.setAttribute('aria-label',L('Palette: ','Набор цветов: ')+caption.textContent);o.swatches.toggleAttribute('data-mix',state.active===null)}
 function fail(e){error.textContent=e.message==='name'?L('Enter a name (up to 80 characters).','Введите название — до 80 символов.'):L('Could not save. The data has not been changed; the name is kept here.','Не удалось сохранить. Данные не изменены; введённое название сохранено в поле.')}
 function remove(p){
  if(manager.cur!==menu||!o.ready())return;
  try{if(p.id===null){localStorage.setItem('fk_hist','[]');o.setRecent([])}else{store.remove(p.id);if(state.active===p.id)store.select(null)}ask=null;refresh();o.changed();menu.show()}catch(e){report(e)}
 }
 function row(p,list){
  const key=p.id===null?'mix':p.id,item=el('div','fkPaletteItem');item.setAttribute('role','presentation');
  if(ask===key){
   const text=el('span','fkPaletteAsk',p.id===null?L('Clear the Mix?','Очистить микс?'):L('Delete “'+p.name+'”?','Удалить «'+p.name+'»?')),no=act(L('Cancel','Отмена'),()=>{ask=null;menu.show()});
   item.append(text,act(p.id===null?L('Clear','Очистить'):L('Delete','Удалить'),()=>remove(p),'danger'),no);list.appendChild(item);return no;
  }
  const b=button('',()=>{if(manager.cur!==menu||!o.ready())return;try{store.select(p.id);refresh();manager.close();o.changed()}catch(e){fail(e)}}),label=el('span','fkStateOptionLabel',p.name),mark=el('span','',state.active===p.id?'✓':''),trash=el('button','fkPaletteDelete');
  b.className='ghost fkStateOption';b.setAttribute('role','radio');b.setAttribute('aria-checked',String(state.active===p.id));b.classList.toggle('on',state.active===p.id);mark.setAttribute('aria-hidden','true');b.append(label,mark);
  trash.type='button';trash.innerHTML=TRASH;trash.setAttribute('aria-label',p.id===null?L('Clear Mix','Очистить микс'):L('Delete palette ','Удалить набор ')+p.name);trash.disabled=p.id===null&&!o.recent().length;trash.onclick=()=>{ask=key;menu.show()};
  item.append(b,trash);list.appendChild(item);return state.active===p.id?b:null;
 }
 const menu={triggers:[],show(){
  body.textContent='';error.textContent='';title.textContent=mode==='choose'?L('Palettes','Палитры'):L('Save palette','Сохранить палитру');let focus;
  if(mode==='choose'){
   refresh();const list=el('div','fkStateOptions'),actions=el('div','fkPaletteActions'),save=act(L('Save current colours as a palette','Сохранить текущие цвета как набор'),()=>{if(manager.cur!==menu||!o.ready())return;snapshot=colors();if(snapshot.length)open('save',select)}),pick=act(L('Custom colour…','Свой цвет…'),()=>{if(manager.cur!==menu)return;manager.close();o.pick()});pick.classList.add('fkPaletteCustom');const icon=select.querySelector('svg');if(icon)pick.prepend(icon.cloneNode(true));list.setAttribute('role','radiogroup');list.setAttribute('aria-label',title.textContent);
   [{id:null,name:L('Mix','Микс')},...state.palettes].forEach(p=>{focus=row(p,list)||focus});
   save.disabled=!colors().length;actions.appendChild(save);body.append(pick,list,actions);
  }else{
   const form=el('form'),label=el('label','lbl',L('Palette name','Название набора')),name=el('input'),preview=el('div','fkPalettePreview'),actions=el('div','fkPaletteActions');form.noValidate=true;name.type='text';name.id='fkEditorPaletteName';name.maxLength=80;name.autocomplete='off';label.htmlFor=name.id;
   snapshot.forEach(color=>{const c=el('canvas');c.width=c.height=32;c.setAttribute('aria-hidden','true');paintPaletteSample(c,color);preview.appendChild(c)});
   function save(){if(manager.cur!==menu||!o.ready())return;try{store.create(name.value,snapshot);refresh();manager.close();o.saved()}catch(e){fail(e)}}
   form.onsubmit=e=>{e.preventDefault();save()};actions.append(button(L('Save','Сохранить'),save),button(L('Cancel','Отмена'),()=>manager.close()));form.append(label,name,preview,actions);body.appendChild(form);focus=name;
  }
  panel.classList.add('on');trigger.setAttribute('aria-expanded','true');(focus||body.querySelector('button:not(:disabled)')||body).focus();
 },hide(){panel.classList.remove('on');if(trigger){trigger.setAttribute('aria-expanded','false');if(trigger.isConnected)trigger.focus()}}};
 function open(next,b){if(!o.ready())return;if(manager.cur===menu)manager.close();mode=next;ask=null;trigger=b;menu.triggers=[b];manager.open(menu)}
 /* A chosen colour of the Mix shows a minus in its top right corner; a tap there forgets the colour. Saved palettes are not edited here. */
 function forget(c){try{const next=o.recent().filter(x=>x!==c);localStorage.setItem('fk_hist',JSON.stringify(next));o.setRecent(next);o.changed()}catch(e){report(e)}}
 function chosen(e){const b=e.target.closest&&e.target.closest('.fkSw');return b&&o.swatches.contains(b)&&state.active===null&&b.classList.contains('on')&&o.ready()?b:null}
 o.swatches.addEventListener('click',e=>{const b=chosen(e);if(!b)return;const r=b.getBoundingClientRect();if(e.clientX<r.right-24||e.clientY>r.top+24)return;e.preventDefault();e.stopPropagation();forget(b.dataset.c)},true);
 o.swatches.addEventListener('keydown',e=>{if(e.key!=='Delete'&&e.key!=='Backspace')return;const b=chosen(e);if(!b)return;e.preventDefault();forget(b.dataset.c)});
 panel.addEventListener('click',e=>{if(e.target===panel)manager.close()});
 function keys(e){if(manager.cur!==menu)return;if(e.key==='Escape'){e.preventDefault();manager.close();return}const items=[...body.querySelectorAll('button,input')].filter(n=>!n.disabled),i=items.indexOf(doc.activeElement);let n;if(e.key==='Tab')n=(i+(e.shiftKey?-1:1)+items.length)%items.length;else if(mode==='choose'&&e.key==='ArrowDown')n=(i+1)%items.length;else if(mode==='choose'&&e.key==='ArrowUp')n=(i-1+items.length)%items.length;else return;if(items.length){e.preventDefault();items[n].focus()}}
 panel.addEventListener('keydown',keys);
 function leave(){ask=null;if(manager.cur===menu)manager.close()}
 window.addEventListener('storage',e=>{if(e.key!==null&&e.key!==PALETTE_KEY&&e.key!=='fk_hist')return;if(e.key===null||e.key==='fk_hist')try{o.setRecent(store.recent())}catch(error){report(error)}refresh();o.changed()});
 refresh();return {colors:queue=>{const p=current();return p?p.colors:queue},open:()=>open('choose',select),leave};
}
