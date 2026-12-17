/* editor/view.js — one compiled-model renderer and view policy. Map: docs/index.md */
/* One compiled-model renderer and view policy for the editor and Find. */
var FKView=(function(){
'use strict';
var renderer=null,preview=null,lost=false;
var ANGLE_X=.6155,ANGLE_Y=-Math.PI/4,EXTENT=.95;
/* Initial view only: model placement, UVs and user orbit remain independent. These models face -Z, away from the default camera, so their first view is turned by 180 degrees. */
var FRONT_VIEW_MODELS=['skull','copper_golem_statue','dried_ghast','chest','banner','big_dripleaf','tripwire_hook','sign','armor','armor_elytra'];
function getRenderer(){
  if(!renderer){
    /* No multisampling, on purpose: a pixel that a face covers only in part takes its UV from outside the face (no centroid sampling), so the border of a transparent part of a face showed a texel of the next region of the sheet, as seam lines on armor, fences and other models. Do not turn antialias on without centroid UVs in the model materials (docs/index.md, Invariants). */
    renderer=new THREE.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true});
    renderer.setClearColor(0x000000,0);
    renderer.domElement.addEventListener('webglcontextlost',function(e){e.preventDefault();lost=true});
    renderer.domElement.addEventListener('webglcontextrestored',function(){lost=false});
  }
  if(lost)throw new Error('WebGL context is lost');
  return renderer;
}
function createStage(){
  getRenderer();
  var scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-EXTENT,EXTENT,EXTENT,-EXTENT,.1,50);
  camera.position.set(0,0,3.9);camera.lookAt(0,0,0);
  scene.add(new THREE.AmbientLight(0xffffff,.75));
  var light=new THREE.DirectionalLight(0xffffff,.55);light.position.set(2,4,3);scene.add(light);
  var group=new THREE.Group();group.rotation.set(ANGLE_X,ANGLE_Y,0);scene.add(group);
  return {scene:scene,camera:camera,group:group,flat:false,instance:null,copies:[],count:1,modelSize:null};
}
/* Copies borrow the prepared instance's geometry and materials. Only the owner disposes them. */
function clear(stage){
  var instance=stage.instance;stage.instance=null;
  stage.copies.forEach(function(copy){stage.group.remove(copy)});
  stage.copies=[];stage.count=1;stage.modelSize=null;
  try{if(instance)instance.dispose()}finally{
    while(stage.group.children.length)stage.group.remove(stage.group.children[0]);
  }
}
function copyCount(value){if(value!==1&&value!==3&&value!==9)throw new Error('Preview count must be 1, 3 or 9');return value}
function fit(stage){
  var size=stage.modelSize.clone();
  if(stage.count!==1)size.x+=2;
  if(stage.count===9){if(stage.flat)size.y+=2;else size.z+=2}
  var extent=Math.max(.1,size.length()/2*1.15);
  stage.camera.position.set(0,0,10);stage.camera.near=.1;stage.camera.far=100;
  stage.camera.left=stage.camera.bottom=-extent;stage.camera.right=stage.camera.top=extent;stage.camera.zoom=1;stage.camera.updateProjectionMatrix();
}
function arrange(stage,count){
  var next=[],base=stage.instance.group,radius=count===9?1:0;
  if(count!==1)for(var x=-1;x<=1;x++)for(var y=-radius;y<=radius;y++){
    if(x===0&&y===0)continue;
    var copy=base.clone(true);copy.position.x+=x;
    if(stage.flat)copy.position.y+=y;else copy.position.z+=y;
    next.push(copy);
  }
  var previous=stage.copies,oldCount=stage.count;
  try{
    previous.forEach(function(copy){stage.group.remove(copy)});
    next.forEach(function(copy){stage.group.add(copy)});
    stage.copies=next;stage.count=count;fit(stage);
  }catch(error){
    next.forEach(function(copy){stage.group.remove(copy)});
    previous.forEach(function(copy){stage.group.add(copy)});
    stage.copies=previous;stage.count=oldCount;
    try{fit(stage)}catch(restoreError){throw new AggregateError([error,restoreError],'Preview count rollback failed')}
    throw error;
  }
}
function setCopies(stage,count){
  copyCount(count);
  if(!stage.instance||!stage.modelSize)throw new Error('No prepared editor model to repeat');
  if(stage.count!==count)arrange(stage,count);
}
function build(stage,entry,reset){
  var count=copyCount(entry.count===undefined?1:entry.count);
  clear(stage);
  var plan=entry.plan;
  if(!plan||typeof plan.instantiateCanvases!=='function')throw new Error('Invalid prepared editor model');
  try{
    var instance=plan.instantiateCanvases({group:new THREE.Group()},entry.canvases);stage.instance=instance;
    var bounds=new THREE.Box3().setFromObject(instance.group);
    if(bounds.isEmpty())throw new Error('Empty prepared editor geometry');
    instance.group.position.sub(bounds.getCenter(new THREE.Vector3()));
    stage.modelSize=bounds.getSize(new THREE.Vector3());
    var flat=plan.mode==='sprite';
    stage.group.add(instance.group);
    if(flat)stage.group.rotation.set(0,0,0);
    else if(reset||stage.flat)stage.group.rotation.set(ANGLE_X,ANGLE_Y+(FRONT_VIEW_MODELS.indexOf(plan.model)>=0?Math.PI:0),0);
    stage.flat=flat;arrange(stage,count);
  }catch(error){
    try{clear(stage)}catch(cleanupError){throw new AggregateError([error,cleanupError],'Prepared editor model cleanup failed')}
    throw error;
  }
}
function update(stage,canvases){
  if(!stage.instance)throw new Error('No prepared editor model to update');
  stage.instance.update(canvases);
}
/* The canvas carries data-live once a frame has been drawn into it (editor/editor.css keeps it invisible before that). */
function render(stage,width,pixelRatio){
  var r=getRenderer(),ratio=pixelRatio||1,size=r.getSize(new THREE.Vector2());
  if(r.getPixelRatio()!==ratio)r.setPixelRatio(ratio);
  if(size.x!==width||size.y!==width)r.setSize(width,width,false);
  r.render(stage.scene,stage.camera);
  r.domElement.setAttribute('data-live','');
}
function mount(host){
  var node=getRenderer().domElement;
  if(node.parentNode!==host)host.insertBefore(node,host.firstChild);
  return node;
}
/* The hidden editor keeps its scene and camera. Its next frame restores its size.
   Consecutive cards reuse the same 256 px buffer instead of resizing it twice per card.
   A captured card frame is not an editor frame, so the canvas is marked not live again. */
function capture(entry,size){
  var r=getRenderer(),target=r.getRenderTarget();
  if(!preview)preview=createStage();
  try{
    build(preview,{...entry,count:1},true);r.setRenderTarget(null);render(preview,size||256,1);
    return r.domElement.toDataURL('image/png');
  }finally{
    clear(preview);r.setRenderTarget(target);r.domElement.removeAttribute('data-live');
  }
}
return {createStage:createStage,clear:clear,build:build,setCopies:setCopies,update:update,render:render,mount:mount,capture:capture};
})();
