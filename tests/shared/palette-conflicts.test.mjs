/* Palette store and settings UI: conflicts between windows must be explicit and never silent. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createPaletteStore,mountPaletteSettings,PALETTE_KEY} from '../../shared/palettes.mjs';
const memory=()=>{const items=new Map();return {getItem:key=>items.has(key)?items.get(key):null,setItem:(key,value)=>{items.set(key,value);}};};
class Node {
 constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.parent=null;this.dataset={};this.attrs={};this.value='';this.id='';this.className='';this.type='';this.text='';this.selection=[0,0];this.handlers={};}
 get textContent(){return this.children.length?this.children.map(child=>child.textContent).join(''):this.text;}
 set textContent(value){for(const child of this.children)child.parent=null;this.children=[];this.text=String(value);}
 appendChild(child){child.parent=this;this.children.push(child);return child;}
 append(...items){for(const item of items)this.appendChild(item);}
 setAttribute(key,value){this.attrs[key]=value;}
 addEventListener(type,handler){this.handlers[type]=handler;}
 contains(node){for(let current=node;current;current=current.parent)if(current===this)return true;return false;}
 focus(){this.ownerDocument.activeElement=this;}
 get selectionStart(){return this.type==='number'?null:this.selection[0];}
 get selectionEnd(){return this.type==='number'?null:this.selection[1];}
 setSelectionRange(start,end){if(this.type==='number')throw new Error('InvalidStateError');this.selection=[start,end];}
 getContext(){return {createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4)}),putImageData(){}};}
 *walk(){yield this;for(const child of this.children)yield* child.walk();}
}
function setup() {
 const storage=memory(),events={};
 const doc={activeElement:null,createElement:tag=>new Node(tag,doc),getElementById:id=>{for(const node of doc.body.walk())if(node.id===id)return node;return null;}};
 doc.body=new Node('body',doc);
 const language=doc.body.appendChild(new Node('select',doc));language.id='sLang';
 const root=doc.body.appendChild(new Node('div',doc));
 globalThis.localStorage=storage;
 globalThis.window={FK:{lang:()=>'en'},confirm:()=>true,addEventListener:(type,handler)=>{events[type]=handler;}};
 const external=createPaletteStore(storage),id=external.create('Mine',['#ff0000ff']);
 mountPaletteSettings(root);
 const find=predicate=>[...root.walk()].find(predicate),button=text=>find(node=>node.tag==='button'&&node.textContent===text),status=find(node=>node.attrs.role==='status');
 return {doc,storage,external,id,events,button,status,field:()=>doc.getElementById('fkPaletteEdit')};
}
test('rename without an expected name keeps last-save-wins behaviour',() => {
 const store=createPaletteStore(memory()),id=store.create('A');
 store.rename(id,'B');store.rename(id,'C');
 assert.equal(store.read().palettes[0].name,'C');
});
test('rename reports stale_name when the name changed after it was opened',() => {
 const store=createPaletteStore(memory()),id=store.create('A');
 store.rename(id,'Other');
 assert.throws(()=>store.rename(id,'Mine','A'),/stale_name/);
 assert.equal(store.read().palettes[0].name,'Other');
 store.rename(id,'Mine','Other');
 assert.equal(store.read().palettes[0].name,'Mine');
});
test('settings UI tells the user when the edited palette was deleted elsewhere',() => {
 const ui=setup();
 ui.button('Rename').onclick();
 const field=ui.field();field.value='Mine 2';field.oninput();
 ui.external.remove(ui.id);
 ui.events.storage({key:PALETTE_KEY});
 assert.match(ui.status.textContent,/deleted in another window/);
 assert.equal(ui.field(),null);
});
test('settings UI keeps focus, cursor and typed text when another window changes storage',() => {
 const ui=setup();
 ui.button('Rename').onclick();
 const field=ui.field();field.value='Mine 2';field.oninput();field.focus();field.setSelectionRange(3,3);
 ui.external.create('Other');
 ui.events.storage({key:PALETTE_KEY});
 const next=ui.field();
 assert.notEqual(next,field);
 assert.equal(ui.doc.activeElement,next);
 assert.deepEqual(next.selection,[3,3]);
 assert.equal(next.value,'Mine 2');
});
test('settings UI refuses to overwrite a name changed in another window',() => {
 const ui=setup();
 ui.button('Rename').onclick();
 const field=ui.field();field.value='Mine 3';field.oninput();
 ui.external.rename(ui.id,'Changed');
 ui.button('Save').onclick();
 assert.match(ui.status.textContent,/name changed in another window/);
 assert.equal(ui.external.read().palettes[0].name,'Changed');
});
