import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as engine from '../core/scene-engine.js';
import * as foundation from '../core/foundation.js';
import * as custom from '../core/customize.js';
import * as syntax from '../core/syntax.js';
import {validateData} from '../core/loader.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=json('manifest.json'),data=validateData({...Object.fromEntries(Object.entries(manifest.libraries).map(([k,p])=>[k,json(p)])),profiles:json(manifest.profiles),manifest});
const checks=(data,engine,foundation,custom,syntax)=>{
const ok=(x,m)=>{if(!x)throw Error(m||'Assertion failed');};const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'Mismatch');const fails=fn=>{let yes=false;try{fn()}catch{yes=true}ok(yes,'Expected conflict');};
let n=0,outputs=0;
for(let seed=0;seed<80;seed++){
 const s=engine.generateScene(data,{sceneType:'landscape',family:'alpine',population:'none',seed}),snapshot=JSON.stringify(s);
 const fields=custom.fieldsFor(data,s,'world');ok(fields.length>=2);
 const path='world.terrain',selected=fields.find(f=>f.path===path).values[0];
 const draft=custom.editField(data,s,path,{mode:'select',value:selected,locked:false},seed);
 eq(JSON.stringify(s),snapshot);eq(draft.world.terrain,selected);eq(draft.subjects,s.subjects);eq(draft.atmosphere,s.atmosphere);
 const settings=custom.constrainSettings({sceneType:'auto',family:'auto',population:'none',seed:seed+100},draft);eq(settings.family,'alpine');eq(settings.sceneType,'landscape');
 const next=custom.carryDetails(data,engine.generateScene(data,settings),draft);eq(next.world.terrain,selected);
 const exported=foundation.migrateLegacyScene(next,data.manifest.version);eq(exported.controls['scene.environment.terrain'].mode,'select');
 const off=custom.editField(data,next,'world.water',{mode:'off',locked:true},seed);eq(off.world.water,null);
 const manual=custom.editField(data,off,'composition.foreground',{mode:'custom',value:'a stone railing',locked:true},seed);eq(manual.composition.foreground,'a stone railing');
 const again=custom.carryDetails(data,engine.generateScene(data,settings),manual);eq(again.world.water,null);eq(again.composition.foreground,'a stone railing');
 const reset=custom.editField(data,again,'composition.foreground',{mode:'random',locked:false},seed);ok(!reset.granular['composition.foreground']);
 const rerolled=custom.editField(data,s,path,{mode:'random',locked:false,reroll:true},seed);if(fields.find(f=>f.path===path).values.length>1)ok(rerolled.world.terrain!==s.world.terrain);
 fails(()=>custom.editField(data,s,path,{mode:'random',locked:true,reroll:true},seed));fails(()=>custom.constrainSettings({family:'desert',sceneType:'landscape'},draft));fails(()=>custom.editField(data,s,path,{mode:'select',value:'not in library'},seed));
 for(const p of data.profiles)for(const d of ['minimal','standard','rich']){ok(syntax.renderPrompt(again,p,d,true).prompt);outputs++;}
 n++;
}
const portrait=engine.generateScene(data,{sceneType:'portrait',family:'domestic',seed:1});eq(custom.fieldsFor(data,portrait,'world'),[]);
const macro=engine.generateScene(data,{sceneType:'macro',seed:1});fails(()=>custom.editField(data,macro,'world.landmark',{mode:'off'},1));
return {scenes:n,outputs};};
test('customization, immutability, locks, regeneration, exports and context',()=>checks(data,engine,foundation,custom,syntax));
