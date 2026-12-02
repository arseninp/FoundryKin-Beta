/* preview/banner.mjs — banner controls and preview. Sources: banner-preview, banner-controls. Map: docs/index.md */
import {BANNER_PATTERNS} from '../catalog/rules-sources.mjs';

/* ── banner-preview (was catalog/banner-preview.mjs) ── */
const {BANNER_COLORS, prepareBannerPlan, composeBannerPixels, composeBannerCanvases} = (() => {
/* Banner preview composition reference: acacia-rs/acacia@750f657, banner.rs and entity/mod.rs.
   Native Bedrock pattern names are used. Source canvases and alpha are never overwritten.
   Ominous mode uses the declared pre-rendered illager sheet without dye or extra layers. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const BANNER_COLORS=Object.freeze({white:0xF9FFFE,orange:0xF9801D,magenta:0xC74EBD,light_blue:0x3AB3DA,yellow:0xFED83D,lime:0x80C71F,pink:0xF38BAA,gray:0x474F52,light_gray:0x9D9D97,cyan:0x169C9C,purple:0x8932B8,blue:0x3C44AA,brown:0x835432,green:0x5E7C16,red:0xB02E26,black:0x1D1D21});
function rgb(name) {
 if(typeof name!=='string'||!own(BANNER_COLORS,name))throw new Error('Invalid banner color');
 const value=BANNER_COLORS[name];return [value>>>16&255,value>>>8&255,value&255];
}
function prepareBannerPlan(record,plan) {
 if(!dictionary(plan))throw new Error('Invalid banner preview plan');
 if(plan.model!=='banner')return plan;
 const source=record?.source,state=plan.state;
 if(record?.model!=='banner'||source?.template!=='banner'||!Array.isArray(record.paths)||!dictionary(source.patterns)||!dictionary(state)||!dictionary(plan.bindings)||plan.parts!==undefined||plan.bindings.sheet!==source.base||!record.paths.includes(source.base)||Object.keys(plan.bindings).length!==1)throw new Error('Missing banner source contract');
 const color=state.color??'white',requested=state.patterns??[],ominous=state.ominous??false;rgb(color);
 if(typeof ominous!=='boolean')throw new Error('Invalid banner ominous state');
 if(!Array.isArray(requested)||requested.length>16)throw new Error('Invalid banner pattern layers');
 const bindings={...plan.bindings};
 const layers=Array.from(requested).map((layer,index)=>{
  if(!dictionary(layer)||typeof layer.pattern!=='string'||!BANNER_PATTERNS.includes(layer.pattern)||!own(source.patterns,layer.pattern))throw new Error('Invalid banner pattern');
  rgb(layer.color);const path=source.patterns[layer.pattern];
  if(path!=='textures/entity/banner/banner_'+layer.pattern||!record.paths.includes(path))throw new Error('Banner pattern is outside the source');
  if(!ominous)bindings['pattern_'+index]=path;
  return Object.freeze({pattern:layer.pattern,color:layer.color,path});
 });
 const special=ominous?source.special?.illager:null;
 if(ominous) {
  if(special!=='textures/entity/banner/banner_illager'||!record.paths.includes(special))throw new Error('Illager banner is outside the source');
  bindings.illager_sheet=special;
 }
 const banner=Object.freeze({base:source.base,color,layers:Object.freeze(ominous?[]:layers),ominous,...(ominous?{image:special}:{})});
 return {...plan,bindings,state:{...state,color,patterns:layers.map(({pattern,color})=>({pattern,color})),ominous},banner};
}
function image(value) {
 const w=value?.width,h=value?.height,data=value?.data;
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||w!==h||w*h>16777216||!['[object Uint8Array]','[object Uint8ClampedArray]'].includes(Object.prototype.toString.call(data))||data.length!==w*h*4)throw new Error('Invalid square banner image');
 return {width:w,height:h,data};
}
function composeBannerPixels(base,layers,color='white') {
 const original=image(base),dye=rgb(color);
 if(!Array.isArray(layers)||layers.length>16)throw new Error('Invalid banner pixel layers');
 const selected=Array.from(layers).map(layer=>({image:image(layer?.image),dye:rgb(layer?.color)}));
 const {width:w,height:h}=original,data=new Uint8ClampedArray(original.data),right=Math.ceil(w*42/64),bottom=Math.ceil(h*41/64);
 for(let y=0;y<bottom;y++)for(let x=0;x<right;x++) {
  const i=(y*w+x)*4;
  for(let c=0;c<3;c++)data[i+c]=Math.floor(data[i+c]*dye[c]/255);
  if(data[i+3]===0)continue;
  for(const layer of selected) {
   const part=layer.image,j=(Math.floor(y*part.height/h)*part.width+Math.floor(x*part.width/w))*4,alpha=part.data[j+3];
   if(!alpha)continue;
   for(let c=0;c<3;c++) {
    const over=Math.floor(part.data[j+c]*layer.dye[c]/255);
    data[i+c]=Math.floor((over*alpha+data[i+c]*(255-alpha)+127)/255);
   }
  }
 }
 return {width:w,height:h,data};
}
function composeBannerCanvases(spec,canvases,makeCanvas) {
 if(!dictionary(spec)||!Array.isArray(spec.layers)||(spec.ominous!==undefined&&typeof spec.ominous!=='boolean')||!dictionary(canvases)||typeof makeCanvas!=='function')throw new Error('Invalid banner canvas input');
 function read(path) {
  const canvas=own(canvases,path)?canvases[path]:null;
  if(!canvas||typeof canvas.getContext!=='function')throw new Error('Missing banner canvas: '+path);
  const w=canvas.width,h=canvas.height;
  if(!Number.isSafeInteger(w)||w<1||w!==h||w*h>16777216)throw new Error('Invalid banner canvas dimensions');
  const context=canvas.getContext('2d');
  if(!context||typeof context.getImageData!=='function')throw new Error('Missing banner pixels');
  return image({width:w,height:h,data:context.getImageData(0,0,w,h)?.data});
 }
 const pixels=spec.ominous?read(spec.image):composeBannerPixels(read(spec.base),spec.layers.map(layer=>({image:read(layer.path),color:layer.color})),spec.color),output=makeCanvas();
 if(!output||Object.values(canvases).includes(output)||typeof output.getContext!=='function')throw new Error('Banner output must be a new canvas');
 output.width=pixels.width;output.height=pixels.height;
 const context=output.getContext('2d');
 if(!context||typeof context.createImageData!=='function'||typeof context.putImageData!=='function')throw new Error('Missing banner output context');
 const result=context.createImageData(pixels.width,pixels.height);
 if(!result?.data||result.data.length!==pixels.data.length||typeof result.data.set!=='function')throw new Error('Invalid banner output pixels');
 result.data.set(pixels.data);context.putImageData(result,0,0);
 return {...canvases,[spec.base]:output};
}
return {BANNER_COLORS, prepareBannerPlan, composeBannerPixels, composeBannerCanvases};
})();

/* ── banner-controls (was catalog/banner-controls.mjs) ── */
const {bannerControlSpec, bannerControlState} = (() => {
/* Banner layers are preview state in the existing picker, never edited PNG selection. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function layers(value){
 if(!Array.isArray(value)||value.length>16)throw new Error('Invalid banner control layers');
 return Array.from(value,layer=>{
  if(!dictionary(layer)||!BANNER_PATTERNS.includes(layer.pattern)||typeof layer.color!=='string'||!own(BANNER_COLORS,layer.color))throw new Error('Invalid banner control layer');
  return {pattern:layer.pattern,color:layer.color};
 });
}
const LABELS={square_bottom_left:['Bottom-left square','Нижний левый квадрат'],square_bottom_right:['Bottom-right square','Нижний правый квадрат'],square_top_left:['Top-left square','Верхний левый квадрат'],square_top_right:['Top-right square','Верхний правый квадрат'],stripe_bottom:['Bottom stripe','Нижняя полоса'],stripe_top:['Top stripe','Верхняя полоса'],stripe_left:['Left stripe','Левая полоса'],stripe_right:['Right stripe','Правая полоса'],stripe_center:['Center stripe','Вертикальная полоса'],stripe_middle:['Middle stripe','Горизонтальная полоса'],stripe_downright:['Down-right stripe','Диагональ вправо'],stripe_downleft:['Down-left stripe','Диагональ влево'],small_stripes:['Small stripes','Мелкие полосы'],cross:['Diagonal cross','Диагональный крест'],straight_cross:['Straight cross','Прямой крест'],triangle_bottom:['Bottom triangle','Нижний треугольник'],triangle_top:['Top triangle','Верхний треугольник'],triangles_bottom:['Bottom triangles','Нижние треугольники'],triangles_top:['Top triangles','Верхние треугольники'],diagonal_left:['Diagonal left','Диагональная половина слева'],diagonal_up_right:['Diagonal upper right','Диагональная половина сверху справа'],diagonal_up_left:['Diagonal upper left','Диагональная половина сверху слева'],diagonal_right:['Diagonal right','Диагональная половина справа'],circle:['Circle','Круг'],rhombus:['Rhombus','Ромб'],half_vertical:['Vertical half','Вертикальная половина'],half_horizontal:['Horizontal half','Горизонтальная половина'],half_vertical_right:['Right vertical half','Правая вертикальная половина'],half_horizontal_bottom:['Bottom horizontal half','Нижняя горизонтальная половина'],border:['Border','Кайма'],curly_border:['Indented border','Зубчатая кайма'],gradient:['Gradient','Градиент'],gradient_up:['Upward gradient','Обратный градиент'],bricks:['Bricks','Кирпичи'],globe:['Globe','Глобус'],creeper:['Creeper','Крипер'],skull:['Skull','Череп'],flower:['Flower','Цветок'],mojang:['Mojang','Mojang'],piglin:['Piglin','Пиглин'],flow:['Flow','Поток'],guster:['Guster','Вихрь']};
function bannerControlSpec(catalog,plan,schema,state){
 if(plan.model!=='banner')return;
 const record=catalog.records?.[plan.object.id],source=record?.source,selected=layers(plan.state.patterns??[]);
 if(source?.template!=='banner'||!dictionary(source.patterns))throw new Error('Missing declared banner patterns');
 const patterns=BANNER_PATTERNS.filter(pattern=>own(source.patterns,pattern));
 if(!patterns.length||selected.some(layer=>!patterns.includes(layer.pattern)))throw new Error('Missing banner control pattern');
 if(plan.state.ominous)return;
 const colors=schema.find(field=>field.key==='color')?.values;
 if(!Array.isArray(colors)||colors.length!==Object.keys(BANNER_COLORS).length||colors.some(option=>!own(BANNER_COLORS,option.value)))throw new Error('Missing shared banner color options');
 schema.push({key:'banner_layers',label:['Pattern layers (bottom to top)','Слоёв рисунка (снизу вверх)'],values:Array.from({length:17},(_,value)=>({value,label:[String(value),String(value)]}))});
 state.banner_layers=selected.length;
 if(selected.length>0){
  const values=[{value:'none',label:['Choose an action','Выбрать действие']}];
  selected.forEach((layer,index)=>{
   const number=index+1;
   values.push({value:index+'_remove',label:['Remove layer '+number+' from preview','Убрать слой '+number+' из просмотра']});
   if(index<selected.length-1)values.push({value:index+'_up',label:['Layer '+number+' one step up','Слой '+number+' на один выше']});
   if(index>0)values.push({value:index+'_down',label:['Layer '+number+' one step down','Слой '+number+' на один ниже']});
  });
  schema.push({key:'banner_move',label:['Layer actions (bottom to top)','Действия со слоями (снизу вверх)'],values});
  state.banner_move='none';
 }
 selected.forEach((layer,index)=>{
  const pattern='banner_pattern_'+index,color='banner_color_'+index,number=index+1;
  schema.push({key:pattern,label:['Layer '+number+' pattern','Слой '+number+' — рисунок'],values:patterns.map(value=>({value,label:[...(LABELS[value]??[value,value])]}))});
  schema.push({key:color,label:['Layer '+number+' color','Слой '+number+' — цвет'],values:colors.map(option=>({value:option.value,label:[...option.label]}))});
  state[pattern]=layer.pattern;state[color]=layer.color;
 });
}
function bannerControlState(plan,state){
 if(plan.model!=='banner')return;
 const previous=layers(plan.state.patterns??[]),count=state.banner_layers===undefined?previous.length:state.banner_layers;
 if(!Number.isInteger(count)||count<0||count>16)throw new Error('Invalid banner layer count');
 if(typeof state.ominous!=='boolean')throw new Error('Invalid banner ominous control');
 const selected=state.ominous?previous:layers(Array.from({length:count},(_,index)=>({pattern:state['banner_pattern_'+index]===undefined?(previous[index]?.pattern??BANNER_PATTERNS[0]):state['banner_pattern_'+index],color:state['banner_color_'+index]===undefined?(previous[index]?.color??'black'):state['banner_color_'+index]})));
 const move=state.banner_move===undefined?'none':state.banner_move;
 if(move!=='none'){
  const match=typeof move==='string'?/^(0|[1-9]\d*)_(up|down|remove)$/.exec(move):null;
  if(!match||state.ominous)throw new Error('Invalid banner layer move');
  const from=Number(match[1]);
  if(from<0||from>=selected.length)throw new Error('Invalid banner layer move');
  if(match[2]==='remove')selected.splice(from,1);
  else{
   const to=from+(match[2]==='up'?1:-1);
   if(to<0||to>=selected.length)throw new Error('Invalid banner layer move');
   [selected[from],selected[to]]=[selected[to],selected[from]];
  }
 }
 for(const key of Object.keys(state))if(/^banner_(?:layers|move|pattern_\d+|color_\d+)$/.test(key))delete state[key];
 state.patterns=selected;
}
return {bannerControlSpec, bannerControlState};
})();

export {BANNER_COLORS, prepareBannerPlan, composeBannerPixels, composeBannerCanvases, bannerControlSpec, bannerControlState};
