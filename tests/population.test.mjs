import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as engine from '../core/scene-engine.js';
import * as foundation from '../core/foundation.js';
import * as syntax from '../core/syntax.js';
import {validateData} from '../core/loader.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=json('manifest.json'),data=validateData({...Object.fromEntries(Object.entries(manifest.libraries).map(([k,p])=>[k,json(p)])),profiles:json(manifest.profiles),manifest});
const checks=(data,engine,foundation,syntax)=>{
const ok=(x,m)=>{if(!x)throw Error(m||'Assertion failed');};const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'Mismatch');const fails=fn=>{let yes=false;try{fn()}catch{yes=true}ok(yes,'Expected conflict');};
let generated=0,rendered=0,related=0;
const run=s=>{const a=engine.generateScene(data,s);eq(a,engine.generateScene(data,s));const b=foundation.migrateLegacyScene(a,data.manifest.version);ok(new Set(b.subjects.map(x=>x.id)).size===b.subjects.length);for(const rel of b.scene.relationships)ok(rel.subjectIds.every(id=>b.subjects.some(x=>x.id===id)));for(const p of data.profiles)for(const d of ['minimal','standard','rich']){const o=syntax.renderPrompt(a,p,d,true);ok(o.prompt);if(a.group)ok(!o.negativePrompt.includes('people, animals, vehicles'));rendered++;}generated++;return a;};
for(const t of data.scenes)for(let seed=0;seed<80;seed++)run({sceneType:t.id,seed});
for(let seed=0;seed<100;seed++){const s=run({sceneType:'scene',family:'urban',population:'manual',counts:{human:1,vehicle:1},seed});eq(s.subjects.map(x=>x.type),['human','vehicle']);if(s.relationships.length){related++;ok(s.subjects[0].action.includes('parked'));ok(s.subjects[1].action==='parked and stationary');}}
ok(related>0&&related<100,'Relations must be optional');
for(let seed=0;seed<40;seed++){const s=run({family:'urban',sceneType:'scene',population:'manual',counts:{human:3,object:1},seed});eq(s.subjects.map(x=>x.type),['human','human','human','object']);ok(s.subjects[3].action==='resting on a stable surface');}
for(const g of data.groups){const s=run({sceneType:g.scenes[0],family:g.worlds[0],population:'manual',counts:{},group:g.id,seed:1});eq(s.group.id,g.id);eq(s.subjects.length,0);ok(!syntax.renderPrompt(s,data.profiles.find(p=>p.id==='danbooru'),'rich',true).prompt.includes('no humans')||g.type!=='human');}
const none=run({population:'none',seed:42});ok(!none.group&&none.subjects.length===0);
eq(run({population:'manual',counts:{human:5},sceneType:'scene',family:'urban'}).subjects.length,5);fails(()=>engine.generateScene(data,{population:'manual',counts:{human:6}}));fails(()=>engine.generateScene(data,{population:'manual',counts:{human:4,vehicle:2}}));fails(()=>engine.generateScene(data,{sceneType:'portrait',population:'none'}));fails(()=>engine.generateScene(data,{family:'alpine',population:'manual',counts:{vehicle:1}}));fails(()=>engine.generateScene(data,{family:'urban',group:'fleet'}));
const s=engine.generateScene(data,{sceneType:'scene',family:'urban',population:'manual',counts:{human:1,vehicle:1},seed:1});const same=engine.generateScene(data,{sceneType:'scene',family:'urban',population:'manual',counts:{human:1,vehicle:1},seed:2},s,['subjects']);eq(s.subjects,same.subjects);eq(s.relationships,same.relationships);fails(()=>engine.generateScene(data,{population:'manual',counts:{human:2},seed:3},s,['subjects']));
return {generated,rendered,related};
};
test('mixed population, groups, coordinated actions, locks, output',()=>checks(data,engine,foundation,syntax));
