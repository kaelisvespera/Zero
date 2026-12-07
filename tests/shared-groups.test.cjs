const test=require('node:test');
const assert=require('node:assert/strict');
test('shared projection follows actual order, filters stale members and has no source writes', async ()=>{
 const {projectGroups,readGroupPayload,presetOrderIds}=await import('../qr-snapshot/shared-groups.js');
 const payload={groups:[{id:'later',name:'Later',order:4},{id:'top',name:'Top',order:1},{id:'top',name:'Duplicate'}],prompts:{a:{groupId:'top'},b:{groupId:'top'},stale:{groupId:'top'}}};
 const preset={extensions:{baibaiToolkit:{presetPromptGroups:payload}},prompt_order:[{character_id:99,order:['a']},{character_id:100001,order:[{identifier:'b'},'a','a','stale']}],prompts:[{identifier:'a'},{identifier:'b'}]};
 const before=JSON.stringify(preset);
 const result=projectGroups(readGroupPayload(preset),presetOrderIds(preset),preset.prompts,new Map([['top',true]]));
 assert.deepEqual(result.map(({id,ids,col})=>[id,ids,col]),[['top',['b','a'],true],['later',[],false]]);
 result[0].ids.push('foreign');assert.equal(JSON.stringify(preset),before);
 assert.equal(readGroupPayload({}),null);
 assert.deepEqual(projectGroups({groups:[]},null,null),[]);
});