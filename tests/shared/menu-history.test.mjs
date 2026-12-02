import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../../shared/base.js',import.meta.url),'utf8');
function browser() {
 const listeners={},queue=[],entries=[{state:null}];let index=0,left=false;
 const body={classList:{toggle(){}}};
 const window={document:{body,activeElement:null,querySelector:()=>null},addEventListener:(type,fn)=>{(listeners[type]??=[]).push(fn);},
  history:{pushState(state){entries.splice(index+1);entries.push({state});index++;},back(){queue.push(()=>{if(index>0){index--;for(const fn of listeners.popstate??[])fn({state:entries[index].state});}else left=true;});}}};
 vm.runInNewContext(source,{window});
 const menu=name=>({name,shown:false,show(){this.shown=true;},hide(){this.shown=false;},triggers:[]});
 return {FKM:window.FKM,menu,flush(){while(queue.length)queue.shift()();},userBack(){queue.push(()=>{if(index>0){index--;for(const fn of listeners.popstate??[])fn({state:entries[index].state});}else left=true;});},state:()=>({index,length:entries.length,left}),window};
}
test('close then open before the history step finishes keeps the new menu open and history consistent',() => {
 const b=browser(),a=b.menu('a'),c=b.menu('c');
 b.FKM.open(a);b.FKM.close();b.FKM.open(c);b.flush();
 assert.equal(b.FKM.cur,c);assert.equal(c.shown,true);
 assert.equal(b.FKM.pushed,1);assert.equal(b.FKM.skip,false);
 assert.equal(b.state().index,1);
 b.userBack();b.flush();
 assert.equal(b.FKM.cur,null);assert.equal(c.shown,false);assert.equal(b.state().left,false);assert.equal(b.state().index,0);
});
test('close, open and close again before the step finishes leaves no stale skip flag',() => {
 const b=browser(),a=b.menu('a'),c=b.menu('c');
 b.FKM.open(a);b.FKM.close();b.FKM.open(c);b.FKM.close();b.flush();
 assert.equal(b.FKM.cur,null);assert.equal(b.FKM.skip,false);assert.equal(b.state().index,0);
 b.FKM.open(a);b.userBack();b.flush();
 assert.equal(a.shown,false);assert.equal(b.FKM.cur,null);
});
test('browser Back closes the open menu and the next open pushes a fresh entry',() => {
 const b=browser(),a=b.menu('a');
 b.FKM.open(a);b.userBack();b.flush();
 assert.equal(a.shown,false);assert.equal(b.state().index,0);
 b.FKM.open(a);assert.equal(b.state().index,1);assert.equal(a.shown,true);
});
test('switching menus keeps a single history entry',() => {
 const b=browser(),a=b.menu('a'),c=b.menu('c');
 b.FKM.open(a);b.FKM.open(c);
 assert.equal(b.state().length,2);assert.equal(a.shown,false);assert.equal(c.shown,true);
});
test('close then immediate browser Back does not swallow a later real Back',() => {
 const b=browser(),a=b.menu('a');
 b.FKM.open(a);b.FKM.close();b.userBack();b.flush();
 assert.equal(b.FKM.skip,false);
 b.FKM.open(a);b.userBack();b.flush();
 assert.equal(a.shown,false);
});
