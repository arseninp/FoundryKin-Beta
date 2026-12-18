/* preview/controls-families.mjs — per-family control tables and checks for the shared state picker. Map: docs/index.md */
import {own, dictionary} from '../shared/guards.mjs';
const bool=[['off',false],['on',true]],directions=['north','south','east','west'].map(key=>[key,key]);
const numbers=n=>Array.from({length:n},(_,index)=>[String(index),index]);
const BULB_MODES=['off','lit','powered','lit_powered'];
const FACING_FIELD=['facing',[['side','side'],['up','up']],'side'];
const INDEXED_CUBE_FIELDS={
 ...Object.fromEntries(['','exposed_','weathered_','oxidized_'].flatMap(prefix=>{
  const id=prefix+'copper_bulb',field=['mode',BULB_MODES.map(value=>[value,value]),'off'];
  return [[id,field],['waxed_'+id,field]];
 })),
 dispenser:FACING_FIELD,dropper:FACING_FIELD,
 observer:['powered',[['off','off'],['on','on']],'off'],
 crafter:['mode',['idle','triggered','crafting'].map(value=>[value,value]),'idle'],creaking_heart:['mode',['inactive','dormant','active'].map(value=>[value,value]),'inactive'],chiseled_bookshelf:['occupied',bool,false],suspicious_sand:['brushing',numbers(4),0],suspicious_gravel:['brushing',numbers(4),0],
 structure_block:['mode',['default','data','save','load','corner','export'].map(value=>[value,value]),'default'],
 frosted_ice:['stage',numbers(4),0],respawn_anchor:['charges',numbers(5),0]
};
const INDEXED_CUBE_LABELS={facing:['Direction','Направление'],facing_side:['Side','Вбок'],facing_up:['Up','Вверх'],powered:['Power','Сигнал'],powered_off:['Unpowered','Без сигнала'],powered_on:['Powered','С сигналом'],mode:['Operating state','Режим'],mode_off:['Unlit, unpowered','Не горит, без сигнала'],mode_lit:['Lit, unpowered','Горит, без сигнала'],mode_powered:['Unlit, powered','Не горит, с сигналом'],mode_lit_powered:['Lit, powered','Горит, с сигналом'],stage:['Crack stage','Стадия трещин'],charges:['Charges','Заряды'],mode_idle:['Idle','Покой'],mode_triggered:['Triggered','С сигналом'],mode_crafting:['Crafting','Создание'],mode_inactive:['Inactive','Неактивно'],mode_dormant:['Dormant','Спит'],mode_active:['Active','Активно'],occupied:['Books','Книги'],occupied_off:['Empty','Пусто'],occupied_on:['Filled','Заполнено'],brushing:['Brushing stage','Стадия очистки'],mode_default:['Default','Обычный'],mode_data:['Data','Данные'],mode_save:['Save','Сохранение'],mode_load:['Load','Загрузка'],mode_corner:['Corner','Угол'],mode_export:['Export','Экспорт']};
function indexedCubeControlState(plan,state) {
 if(plan.model!=='cube'||!own(INDEXED_CUBE_FIELDS,plan.object.id))return null;
 if(!dictionary(state))throw new Error('Invalid indexed cube control state');
 const [key,options,fallback]=INDEXED_CUBE_FIELDS[plan.object.id],value=state[key]===undefined?fallback:state[key];
 if(!options.some(([,allowed])=>value===allowed))throw new Error('Invalid indexed cube control: '+key);
 return {[key]:value};
}
function indexedCubeLabel(plan,key) {
 return plan.model==='cube'&&own(INDEXED_CUBE_FIELDS,plan.object.id)&&own(INDEXED_CUBE_LABELS,key)?INDEXED_CUBE_LABELS[key]:null;
}
const CANDLE_LABELS={lit:['Burning','Горение'],lit_off:['Unlit','Не горит'],lit_on:['Lit','Горит']};
function candleControlLit(state) {
 if(!dictionary(state))throw new Error('Invalid candle control state');
 const lit=state.lit===undefined?false:state.lit;
 if(typeof lit!=='boolean')throw new Error('Invalid candle control lit');
 return lit;
}
const CHORUS_FIELDS={chorus_plant:['north','south','east','west','up','down'],chorus_flower:['dead']};
const CHORUS_LABELS={north:['North connection','Соединение: север'],south:['South connection','Соединение: юг'],east:['East connection','Соединение: восток'],west:['West connection','Соединение: запад'],up:['Upper connection','Соединение: верх'],down:['Lower connection','Соединение: низ'],dead:['Flower state','Состояние цветка'],dead_off:['Living','Живой'],dead_on:['Dead','Мёртвый']};
for(const key of CHORUS_FIELDS.chorus_plant){CHORUS_LABELS[key+'_off']=['Disconnected','Нет'];CHORUS_LABELS[key+'_on']=['Connected','Есть'];}
function chorusControlState(plan,state) {
 if(!dictionary(state))throw new Error('Invalid chorus control state');
 return Object.fromEntries(CHORUS_FIELDS[plan.model].map(key=>{
  const value=state[key]===undefined?false:state[key];
  if(typeof value!=='boolean')throw new Error('Invalid chorus control: '+key);
  return [key,value];
 }));
}
const isHivePlan=plan=>plan.model==='cube'&&['bee_nest','beehive'].includes(plan.object.id);
function hiveControlHoney(state) {
 if(!dictionary(state))throw new Error('Invalid hive control state');
 const honey=state.honey===undefined?false:state.honey;
 if(typeof honey!=='boolean')throw new Error('Invalid hive control honey');
 return honey;
}
const MUSHROOM_DEFAULTS=Object.freeze({brown_mushroom_block:14,red_mushroom_block:14,mushroom_stem:10});
const isMushroomPlan=plan=>plan.model==='cube'&&own(MUSHROOM_DEFAULTS,plan.object.id);
function mushroomControlVariant(plan,state) {
 if(!dictionary(state))throw new Error('Invalid mushroom control state');
 const variant=state.variant===undefined?MUSHROOM_DEFAULTS[plan.object.id]:state.variant;
 if(!Number.isInteger(variant)||variant<0||variant>15)throw new Error('Invalid mushroom control variant');
 return variant;
}
function snowControlLayers(state) {
 if(!dictionary(state))throw new Error('Invalid snow control state');
 const layers=state.layers===undefined?1:state.layers;
 if(!Number.isInteger(layers)||layers<1||layers>8)throw new Error('Invalid snow control layers');
 return layers;
}
function farmlandControlWet(state) {
 if(!dictionary(state))throw new Error('Invalid farmland control state');
 const wet=state.wet===undefined?true:state.wet;
 if(typeof wet!=='boolean')throw new Error('Invalid farmland control wet');
 return wet;
}
function cocoaControlStage(state) {
 if(!dictionary(state))throw new Error('Invalid cocoa control state');
 const stage=state.stage===undefined?2:state.stage;
 if(!Number.isInteger(stage)||stage<0||stage>2)throw new Error('Invalid cocoa control stage');
 return stage;
}
function caveVineControlState(plan,state) {
 if(!dictionary(state))throw new Error('Invalid cave vine control state');
 const berries=state.berries===undefined?plan.model==='cave_vines_part':state.berries;
 if(typeof berries!=='boolean')throw new Error('Invalid cave vine berries control');
 return {berries};
}
const fruit=[['stem',bool,false],['facing',directions,'west'],['stage',numbers(8),7]];
const growth=['small','medium','large','cluster'].map(key=>[key,key]);
const FIELDS={pumpkin:fruit,melon_block:fruit,budding_amethyst:[['crystals',bool,false],['growth',growth,'cluster'],['face',[...directions,['up','up'],['down','down']],'up']],seagrass:[['tall',bool,false],['variant',[['A','a'],['B','b']],'a']],mangrove_propagule:[['hanging',bool,false],['age',numbers(5),0]]};
const liquid=[['level',numbers(8),0]];
const MODEL_FIELDS={azalea:[['potted',bool,false]],potted_azalea:[['potted',bool,false]],end_portal_frame:[['eye',bool,false]],tripwire_hook:[['attached',bool,false]],composter:[['level',numbers(9),0]],scaffolding:[['bottom',bool,false]],sculk_sensor:[['active',bool,false]],sculk_shrieker:[['can_summon',bool,false]],sculk_catalyst:[['bloom',bool,false]],dried_ghast:[['stage',numbers(4),0]],barrel:[['open',[['closed',false],['open',true]],false]],campfire:[['lit',bool,true]],fire:[['variant',[['A','primary'],['B','alternate']],'primary']],shulker_box:[['open',[['closed',false],['open',true]],false]],chest:[['open',[['closed',false],['open',true]],false],['double',[['single',false],['double',true]],false]],water:liquid,lava:liquid,copper_golem_statue:[['pose',['standing','sitting','running','star'].map(key=>[key,key]),'standing']],conduit:[['active',[['inactive',false],['active',true]],false],['eye_open',[['closed',false],['open',true]],false],['wind',[['horizontal','horizontal'],['vertical','vertical']],'horizontal']]};
for(const [model,keys] of Object.entries(CHORUS_FIELDS))MODEL_FIELDS[model]=keys.map(key=>[key,bool,false]);
MODEL_FIELDS.piston=[['extended',bool,false]];
MODEL_FIELDS.repeater=[['delay',[1,2,3,4].map(value=>[String(value),value]),1]];
MODEL_FIELDS.comparator=[['subtract',bool,false]];
const powerOptions=[['off','off'],['on','on']];
MODEL_FIELDS.lightning_rod=[['powered',powerOptions,'off']];
/* Worn armor: one switch per piece, every piece worn by default (builder/armor.mjs draws all pieces when every switch is off), the pose of the body, and whether the back faces are drawn (hidden by default, as in the game). */
MODEL_FIELDS.armor=[...['helmet','chestplate','leggings','boots'].map(piece=>[piece,bool,true]),['pose',['standing','running'].map(key=>[key,key]),'standing'],['backfaces',bool,false]];
const MECHANISM_LABELS={piston_extended:['Extension','Выдвижение'],piston_extended_off:['Retracted','Втянут'],piston_extended_on:['Extended','Выдвинут'],repeater_delay:['Delay','Задержка'],comparator_subtract:['Mode','Режим'],comparator_subtract_off:['Compare','Сравнение'],comparator_subtract_on:['Subtract','Вычитание'],track_curved:['Track shape','Форма рельсов'],track_curved_off:['Straight','Прямые'],track_curved_on:['Curved','Изогнутые'],track_powered:['Power','Сигнал'],track_powered_off:['Off','Нет'],track_powered_on:['On','Есть'],lightning_rod_powered:['Power','Сигнал'],lightning_rod_powered_off:['Off','Нет'],lightning_rod_powered_on:['On','Есть']};
Object.assign(MECHANISM_LABELS,{armor_helmet:['Head','Голова'],armor_helmet_off:['None','Нет'],armor_helmet_on:['Helmet','Шлем'],armor_chestplate:['Body','Тело'],armor_chestplate_off:['None','Нет'],armor_chestplate_on:['Chestplate','Нагрудник'],armor_leggings:['Legs','Ноги'],armor_leggings_off:['None','Нет'],armor_leggings_on:['Leggings','Поножи'],armor_boots:['Feet','Ступни'],armor_boots_off:['None','Нет'],armor_boots_on:['Boots','Ботинки'],armor_pose:['Pose','Поза'],armor_pose_standing:['Standing','Стоя'],armor_pose_running:['Running','Бег'],armor_backfaces:['Back faces','Обратные грани'],armor_backfaces_off:['Hidden','Скрыты'],armor_backfaces_on:['Shown','Видны']});
function trackFields(plan) {
 if(plan.model!=='track')return [];
 if(!['rail','golden_rail','detector_rail','activator_rail'].includes(plan.object.id))throw new Error('Unknown rail control object');
 return [plan.object.id==='rail'?['curved',bool,false]:['powered',powerOptions,'off']];
}
MODEL_FIELDS.turtle_egg=MODEL_FIELDS.sniffer_egg=[['stage',numbers(3),0]];
MODEL_FIELDS.sulfur_spike=MODEL_FIELDS.pointed_dripstone=[['direction',[['down','down'],['up','up']],'down'],['merged',bool,false]];
MODEL_FIELDS.redstone_wire=[['pattern',[['cross','cross'],['line','line']],'cross']];
const BANNER_COLOR_OPTIONS=[['white','White','Белый'],['orange','Orange','Оранжевый'],['magenta','Magenta','Пурпурный'],['light_blue','Light blue','Голубой'],['yellow','Yellow','Жёлтый'],['lime','Lime','Лаймовый'],['pink','Pink','Розовый'],['gray','Gray','Серый'],['light_gray','Light gray','Светло-серый'],['cyan','Cyan','Бирюзовый'],['purple','Purple','Фиолетовый'],['blue','Blue','Синий'],['brown','Brown','Коричневый'],['green','Green','Зелёный'],['red','Red','Красный'],['black','Black','Чёрный']];
MODEL_FIELDS.banner=[['color',BANNER_COLOR_OPTIONS.map(([id])=>[id,id]),'white'],['ominous',bool,false]];
const OTHER_MODELS=['cauldron','daylight','cage','turtle_egg','sniffer_egg','sulfur_spike','pointed_dripstone','redstone_wire','banner'];
const OTHER_LABELS={content:['Contents','Содержимое'],content_empty:['Empty','Пусто'],content_water:['Water','Вода'],content_colored_water:['Colored water','Окрашенная вода'],content_lava:['Lava','Лава'],mode:['Mode','Режим'],mode_day:['Daylight','Дневной свет'],mode_inverted:['Inverted','Инверсия'],variant:['Variant','Вариант'],stage:['Crack stage','Стадия трещин'],direction:['Direction','Направление'],direction_down:['Down','Вниз'],direction_up:['Up','Вверх'],merged:['Merged tip','Соединённый кончик'],merged_off:['Separate','Раздельно'],merged_on:['Merged','Соединено'],pattern:['Pattern','Рисунок'],pattern_cross:['Cross','Крест'],pattern_line:['Line','Линия'],color:['Cloth color','Цвет полотна'],ominous:['Banner type','Тип знамени'],ominous_off:['Ordinary','Обычное'],ominous_on:['Ominous','Зловещее']};
for(const [id,en,ru] of BANNER_COLOR_OPTIONS)OTHER_LABELS['color_'+id]=[en,ru];
MODEL_FIELDS.candle=[['lit',bool,false]];
MODEL_FIELDS.snow_layer=[['layers',Array.from({length:8},(_,index)=>[String(index+1),index+1]),1]];
MODEL_FIELDS.farmland=[['wet',bool,true]];
MODEL_FIELDS.cocoa=[['stage',numbers(3),2]];
MODEL_FIELDS.cave_vines=[['berries',bool,false]];
MODEL_FIELDS.cave_vines_part=[['berries',bool,true]];
const MOSS_SIDES=['north','south','east','west'],MOSS_LEVELS=['none','short','tall'];
MODEL_FIELDS.pale_moss_carpet=[['upper_block_bit',bool,false],...MOSS_SIDES.map(side=>['pale_moss_carpet_side_'+side,MOSS_LEVELS.map(value=>[value,value]),'none'])];
const MOSS_LABELS={upper_block_bit:['Upper part','Верхняя часть'],pale_moss_carpet_side_north:['North side','Северная сторона'],pale_moss_carpet_side_south:['South side','Южная сторона'],pale_moss_carpet_side_east:['East side','Восточная сторона'],pale_moss_carpet_side_west:['West side','Западная сторона']};
function mossControlState(state) {
 if(!dictionary(state))throw new Error('Invalid pale moss control state');
 return Object.fromEntries(MODEL_FIELDS.pale_moss_carpet.map(([key,options,fallback])=>{
  const value=state[key]===undefined?fallback:state[key];
  if(!options.some(([,allowed])=>value===allowed))throw new Error('Invalid pale moss control: '+key);
  return [key,value];
 }));
}
const POT_FACES=Object.freeze(['north','south','east','west']);
const POT_LABELS=Object.freeze({brick:['Plain','Без рисунка'],angler_pottery_sherd:['Angler','Рыболов'],archer_pottery_sherd:['Archer','Лучник'],arms_up_pottery_sherd:['Arms up','Руки вверх'],blade_pottery_sherd:['Blade','Клинок'],brewer_pottery_sherd:['Brewer','Пивовар'],burn_pottery_sherd:['Burn','Пламя'],danger_pottery_sherd:['Danger','Опасность'],explorer_pottery_sherd:['Explorer','Исследователь'],friend_pottery_sherd:['Friend','Друг'],heart_pottery_sherd:['Heart','Сердце'],heartbreak_pottery_sherd:['Heartbreak','Разбитое сердце'],howl_pottery_sherd:['Howl','Вой'],miner_pottery_sherd:['Miner','Шахтёр'],mourner_pottery_sherd:['Mourner','Скорбящий'],plenty_pottery_sherd:['Plenty','Изобилие'],prize_pottery_sherd:['Prize','Награда'],sheaf_pottery_sherd:['Sheaf','Сноп'],shelter_pottery_sherd:['Shelter','Укрытие'],skull_pottery_sherd:['Skull','Череп'],snort_pottery_sherd:['Snort','Фырканье'],flow_pottery_sherd:['Flow','Поток'],guster_pottery_sherd:['Guster','Вихрь'],scrape_pottery_sherd:['Scrape','Соскоб']});

/* --- section: catalog/cauldron-controls.mjs --- Cauldron fields use the existing family picker; edited PNGs never select contents. */
function cauldronField(plan){
 const lava=plan.object.id==='lava_cauldron';
 return ['content',(lava?['empty','lava']:['empty','water','colored_water']).map(value=>[value,value]),lava?'lava':'empty'];
}
function cauldronFormLabels(plan,schema){
 if(plan.model!=='cauldron')return;
 const content=schema.find(item=>item.key==='content');
 if(content)for(const option of content.values){
  if(option.value==='water')option.label=['Water — water_still_grey','Вода — water_still_grey'];
  else if(option.value==='colored_water')option.label=['Cauldron water — cauldron_water','Вода котла — cauldron_water'];
 }
 if(plan.forms?.native!=='cauldron'||plan.forms?.lava!=='lava_cauldron')return;
 const field=schema.find(item=>item.key==='form');
 if(!field)throw new Error('Missing cauldron family control');
 field.label=['Cauldron variant','Вариант котла'];
 for(const option of field.values)if(option.value==='native')option.label=['Ordinary','Обычный'];else if(option.value==='lava')option.label=['Lava','С лавой'];
}
function cauldronFormState(plan,form,state){
 if(plan.model!=='cauldron'||form===undefined||form===plan.object.form||!plan.forms||!own(plan.forms,form))return;
 const lava=plan.forms[form]==='lava_cauldron';
 if(!(lava?['empty','lava']:['empty','water','colored_water']).includes(state.content))delete state.content;
}

/* --- section: catalog/pitcher-controls.mjs --- Pitcher controls. Stage 0 is the bare pod; without the pod only the grown plant (stage 4) exists. With a state group, stage 4 selects the grown record and stages 0-3 the crop record. */
const isRoutedPitcher=plan=>dictionary(plan.state)&&own(plan.state,'variant');
function readPitcherState(plan,state,strict) {
 const id=plan.object.id;
 if(!['pitcher_crop','pitcher_plant'].includes(id)||!dictionary(state))throw new Error('Invalid pitcher control state');
 const pod=state.pod===undefined?true:state.pod,requested=state.stage===undefined?(id==='pitcher_plant'?4:0):state.stage;
 if(typeof pod!=='boolean')throw new Error('Invalid pitcher pod control');
 if(!Number.isInteger(requested)||requested<0||requested>4||(!isRoutedPitcher(plan)&&id==='pitcher_plant'&&requested!==4))throw new Error('Invalid pitcher control stage');
 if(strict&&!pod&&requested!==4)throw new Error('Invalid pitcher control stage');
 const stage=pod?requested:4;
 return isRoutedPitcher(plan)?{stage,pod,variant:stage===4?'grown':'crop'}:{stage,pod};
}
const pitcherControlState=(plan,state)=>readPitcherState(plan,state,false);
function pitcherFields(plan) {
 const {pod}=readPitcherState(plan,plan.state,true),plant=plan.object.id==='pitcher_plant',only=!pod||(plant&&!isRoutedPitcher(plan));
 return [['pod',[['on',true],['off',false]],true],['stage',only?[['4',4]]:Array.from({length:5},(_,index)=>[String(index),index]),plant?4:0]];
}

export {bool, numbers, INDEXED_CUBE_FIELDS, indexedCubeControlState, indexedCubeLabel, CANDLE_LABELS, candleControlLit, CHORUS_FIELDS, CHORUS_LABELS, chorusControlState, isHivePlan, hiveControlHoney, MUSHROOM_DEFAULTS, isMushroomPlan, mushroomControlVariant, snowControlLayers, farmlandControlWet, cocoaControlStage, caveVineControlState, FIELDS, MODEL_FIELDS, MECHANISM_LABELS, trackFields, OTHER_MODELS, OTHER_LABELS, MOSS_LABELS, mossControlState, POT_FACES, POT_LABELS, cauldronField, cauldronFormLabels, cauldronFormState, pitcherControlState, pitcherFields};
