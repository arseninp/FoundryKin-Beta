/* shared/boot.js — loads the styles, scripts and import map of each page and adds the app version (shared/version.js) to every address. The html pages hold no version numbers and no file lists: to add a file to a page, add it to that page's list below. The order inside a list is the load order. */
(function(){
'use strict';
var V=window.FK_V;
var pages={
 app:{
  styles:['shared/styles.css','app/app.css'],
  scripts:['shared/base.js','shared/i18n.js','app/editor-bridge.js','app/shell.js','app/settings.js'],
  modules:[]
 },
 editor:{
  styles:['shared/styles.css','editor/editor.css'],
  scripts:['shared/base.js','shared/i18n.js','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','catalog/loader.js','editor/view.js','editor/core.js','editor/canvas.js','editor/tools.js','editor/panels.js'],
  modules:['editor/session.mjs','preview/controls-core.mjs','catalog/build.mjs','catalog/lookup.mjs','preview/resolver.mjs','builder/registry.mjs','preview/runtime.mjs','catalog/rules-sources.mjs','builder/wild.mjs','builder/creatures.mjs','builder/machines.mjs','builder/core.mjs','shared/guards.mjs','shared/tga.mjs'],
  aliases:{'./editor/palettes.mjs?v=0.9.21':'editor/palettes.mjs','./shared/palettes.mjs?v=0.9.20':'shared/palettes.mjs'}
 }
};
var script=document.currentScript,name=script&&script.getAttribute('data-page'),page=pages[name];
if(!V||!page)throw new Error('Boot: no app version or unknown page: '+name);
function url(path){return /^https?:/.test(path)?path:path+'?v='+V}
/* Styles are written into the page while it is parsed, so they block painting exactly like a link in the html. */
page.styles.forEach(function(path){document.write('<link rel="stylesheet" href="'+url(path)+'">')});
var imports={};
page.modules.forEach(function(path){imports['./'+path]='./'+url(path)});
Object.keys(page.aliases||{}).forEach(function(key){imports[key]='./'+url(page.aliases[key])});
if(Object.keys(imports).length){var map=document.createElement('script');map.type='importmap';map.textContent=JSON.stringify({imports:imports});document.head.appendChild(map)}
/* The page calls FKBoot.scripts() at the end of its body; scripts written there run in list order before the next script of the page. */
window.FKBoot={scripts:function(){page.scripts.forEach(function(path){document.write('<script src="'+url(path)+'"><\/script>')})}};
})();
