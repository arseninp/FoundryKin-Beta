import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../../shared/base.js',import.meta.url),'utf8');
class Fake{
 constructor(tag,doc){this.tag=tag;this.doc=doc;this.attrs={};this.kids=[];this.parent=null;this.id='';this.classes=new Set();this.listeners={};this.disabled=false;this.offsetParent={};}
 get tagName(){return this.tag.toUpperCase();}
 set className(value){this.classes=new Set(String(value).split(' ').filter(Boolean));}
 get className(){return [...this.classes].join(' ');}
 get classList(){const classes=this.classes;return {add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c),toggle(){}};}
 appendChild(child){child.parent=this;this.kids.push(child);return child;}
 setAttribute(key,value){this.attrs[key]=String(value);}
 getAttribute(key){return this.attrs[key];}
 addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
 focus(){this.doc.activeElement=this;}
 contains(node){for(let n=node;n;n=n.parent)if(n===this)return true;return false;}
 querySelectorAll(){const out=[];const walk=n=>n.kids.forEach(k=>{if(k.tag==='button')out.push(k);walk(k);});walk(this);return out;}
}
function setup(){
 const events={},doc={activeElement:null};
 doc.body=new Fake('body',doc);doc.createElement=tag=>new Fake(tag,doc);
 const ctx={document:doc,addEventListener:(k,fn)=>(events[k]??=[]).push(fn),history:{pushState(){},back(){}}};ctx.window=ctx;
 vm.createContext(ctx);vm.runInContext(source,ctx);
 return {ctx,doc};
}
function press(ui,key,target){let prevented=false;ui.panel.listeners.keydown[0]({key,target,preventDefault(){prevented=true;}});return prevented;}
test('createSheet builds a labelled dialog with head, title and body inside a backdrop',()=>{
 const {ctx,doc}=setup(),ui=ctx.FKM.createSheet({id:'t1'});
 assert.equal(ui.panel.className,'fkBack');assert.equal(ui.panel.id,'t1');assert.equal(ui.sheet.className,'fkSheet');
 assert.equal(ui.sheet.getAttribute('role'),'dialog');assert.equal(ui.sheet.getAttribute('aria-modal'),'true');assert.equal(ui.sheet.getAttribute('aria-labelledby'),'t1Title');assert.equal(ui.title.id,'t1Title');
 assert.equal(ui.head.className,'fkHead');assert.equal(ui.title.className,'fkTitle');
 assert.equal(ui.sheet.kids[0],ui.head);assert.equal(ui.sheet.kids[1],ui.body);assert.equal(ui.head.kids[0],ui.title);assert.ok(doc.body.kids.includes(ui.panel));
});
test('createSheet puts an OK button into the head and shows and hides with the on class',()=>{
 const {ctx,doc}=setup(),ok=new Fake('button',doc),ui=ctx.FKM.createSheet({id:'t2',ok});
 assert.equal(ui.head.kids[1],ok);
 ui.show();assert.equal(ui.panel.classList.contains('on'),true);ui.hide();assert.equal(ui.panel.classList.contains('on'),false);
});
test('a tap on the backdrop and Escape close the open menu, a tap inside does not',()=>{
 const {ctx}=setup(),ui=ctx.FKM.createSheet({id:'t3'}),menu={triggers:[],show(){ui.show();},hide(){ui.hide();}};
 ctx.FKM.open(menu);
 ui.panel.listeners.click[0]({target:ui.body});assert.equal(ctx.FKM.cur,menu);
 ui.panel.listeners.click[0]({target:ui.panel});assert.equal(ctx.FKM.cur,null);assert.equal(ui.panel.classList.contains('on'),false);
 ctx.FKM.open(menu);assert.equal(press(ui,'Escape'),true);assert.equal(ctx.FKM.cur,null);
 assert.equal(press(ui,'Escape'),false);
});
test('a sheet with its own close function calls it for the backdrop and Escape',()=>{
 let closed=0;
 const {ctx}=setup(),ui=ctx.FKM.createSheet({id:'t5',close(){closed++;}}),menu={triggers:[],show(){ui.show();},hide(){ui.hide();}};
 ctx.FKM.open(menu);
 ui.panel.listeners.click[0]({target:ui.panel});assert.equal(closed,1);
 assert.equal(press(ui,'Escape'),true);assert.equal(closed,2);assert.equal(ctx.FKM.cur,menu);
});
test('arrows, Home and End move focus among the buttons and skip fields',()=>{
 const {ctx,doc}=setup(),ui=ctx.FKM.createSheet({id:'t4'}),menu={triggers:[],show(){ui.show();},hide(){ui.hide();}};
 const [a,b,c]=[0,1,2].map(()=>ui.body.appendChild(new Fake('button',doc)));
 a.focus();assert.equal(press(ui,'ArrowDown',a),false);assert.equal(doc.activeElement,a);
 ctx.FKM.open(menu);
 a.focus();assert.equal(press(ui,'ArrowDown',a),true);assert.equal(doc.activeElement,b);
 c.focus();press(ui,'ArrowRight',c);assert.equal(doc.activeElement,a);
 a.focus();press(ui,'ArrowUp',a);assert.equal(doc.activeElement,c);
 press(ui,'Home',c);assert.equal(doc.activeElement,a);
 press(ui,'End',a);assert.equal(doc.activeElement,c);
 assert.equal(press(ui,'ArrowDown',{tagName:'INPUT'}),false);assert.equal(doc.activeElement,c);
 assert.equal(press(ui,'x',c),false);
});
