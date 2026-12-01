/* Pitcher stage controls. With a state group, stage 4 selects the grown record and stages 0-3 the crop record. */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const routed=plan=>dictionary(plan.state)&&own(plan.state,'variant');
export function pitcherControlState(plan,state) {
 const id=plan.object.id;
 if(!['pitcher_crop','pitcher_plant'].includes(id)||!dictionary(state))throw new Error('Invalid pitcher control state');
 const stage=state.stage===undefined?(id==='pitcher_plant'?4:0):state.stage,pod_only=state.pod_only===undefined?false:state.pod_only;
 if(!Number.isInteger(stage)||stage<0||stage>4||(!routed(plan)&&id==='pitcher_plant'&&stage!==4))throw new Error('Invalid pitcher control stage');
 if(typeof pod_only!=='boolean')throw new Error('Invalid pitcher pod control');
 return routed(plan)?{stage,pod_only,variant:stage===4?'grown':'crop'}:{stage,pod_only};
}
export function pitcherFields(plan) {
 pitcherControlState(plan,plan.state);
 const plant=plan.object.id==='pitcher_plant',stages=Array.from({length:5},(_,index)=>[String(index),index]);
 return [['stage',plant&&!routed(plan)?[['4',4]]:stages,plant?4:0],['pod_only',[['off',false],['on',true]],false]];
}
