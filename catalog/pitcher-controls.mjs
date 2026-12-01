/* Pitcher controls. Stage 0 is the bare pod; without the pod only the grown plant (stage 4) exists. With a state group, stage 4 selects the grown record and stages 0-3 the crop record. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const routed=plan=>dictionary(plan.state)&&own(plan.state,'variant');
function read(plan,state,strict) {
 const id=plan.object.id;
 if(!['pitcher_crop','pitcher_plant'].includes(id)||!dictionary(state))throw new Error('Invalid pitcher control state');
 const pod=state.pod===undefined?true:state.pod,requested=state.stage===undefined?(id==='pitcher_plant'?4:0):state.stage;
 if(typeof pod!=='boolean')throw new Error('Invalid pitcher pod control');
 if(!Number.isInteger(requested)||requested<0||requested>4||(!routed(plan)&&id==='pitcher_plant'&&requested!==4))throw new Error('Invalid pitcher control stage');
 if(strict&&!pod&&requested!==4)throw new Error('Invalid pitcher control stage');
 const stage=pod?requested:4;
 return routed(plan)?{stage,pod,variant:stage===4?'grown':'crop'}:{stage,pod};
}
export const pitcherControlState=(plan,state)=>read(plan,state,false);
export function pitcherFields(plan) {
 const {pod}=read(plan,plan.state,true),plant=plan.object.id==='pitcher_plant',only=!pod||(plant&&!routed(plan));
 return [['pod',[['on',true],['off',false]],true],['stage',only?[['4',4]]:Array.from({length:5},(_,index)=>[String(index),index]),plant?4:0]];
}
