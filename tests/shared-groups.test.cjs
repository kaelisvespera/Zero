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
test("entry layout anchors existing groups to their first native prompt, not saved group order", async () => {
 const {buildEntryLayout}=await import("../qr-snapshot/entry-layout.js");
 const prompts=["first","a2","middle","b2","a1","b1","last"].map(identifier=>({identifier}));
 const groups=[{id:"b",ids:["b1","b2"]},{id:"a",ids:["stale","a1","a2"]},{id:"empty",ids:[]}];
 const before=JSON.stringify({prompts,groups});
 const rows=buildEntryLayout(prompts,groups).map(r=>r.prompt?.identifier??[r.group.id,r.members.map(p=>p.identifier)]);
 assert.deepEqual(rows,["first",["a",["a2","a1"]],"middle",["b",["b2","b1"]],"last",["empty",[]]]);
 assert.equal(JSON.stringify({prompts,groups}),before);
 assert.deepEqual(buildEntryLayout(prompts,[]).map(r=>r.prompt.identifier),prompts.map(p=>p.identifier));
});

test("find and replace looks up non-overlapping literal Unicode matches", async () => {
 const {literalMatches}=await import("../preset-manager/find-replace.js");
 assert.deepEqual(literalMatches("甲.*甲甲.*😀", "甲.*"),[0,4]);
 assert.deepEqual(literalMatches("aaaaa", "aa"),[0,2]);
 assert.deepEqual(literalMatches("A a A", "a"),[2]);
 assert.deepEqual(literalMatches("甲", ""),[]);
});

test("whole-preset folders preserve order, active preset names and underlying data", async () => {
 const {bucketPresets,movePresets,removePresetFolder,LOOSE_PRESETS}=await import("../preset-manager/preset-folders.js");
 const input={folders:[{id:"f",name:"常用"}],members:[["B","f"]]};
 const next=movePresets(input,["A","__proto__"],"f");
 assert.deepEqual(bucketPresets(["A","C","B","__proto__"],next).map(x=>x.names),[["A","B","__proto__"],["C"]]);
 assert.equal(movePresets(input,["B"],"missing"),input);
 assert.deepEqual(movePresets(next,["B"],LOOSE_PRESETS).members,[["A","f"],["__proto__","f"]]);
 assert.deepEqual(removePresetFolder(next,"f"),{folders:[],members:[]});
 assert.deepEqual(input.members,[["B","f"]]);
});
