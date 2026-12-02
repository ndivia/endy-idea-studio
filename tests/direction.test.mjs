import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as engine from '../core/scene-engine.js';
import * as foundation from '../core/foundation.js';
import * as custom from '../core/customize.js';
import * as direction from '../core/direction.js';
import * as syntax from '../core/syntax.js';
import {validateData} from '../core/loader.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=json('manifest.json'),data=validateData({...Object.fromEntries(Object.entries(manifest.libraries).map(([k,p])=>[k,json(p)])),profiles:json(manifest.profiles),manifest});
const checks=(data,engine,foundation,custom,direction,syntax)=>{
const ok=(x,m)=>{if(!x)throw Error(m||'Assertion failed');};const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'Mismatch');let generated=0,rendered=0;
function run(settings){const s=engine.generateScene(data,settings),d=direction.buildDirection(s);eq(d,s.direction);eq(d,direction.buildDirection(engine.generateScene(data,settings)));eq(d.placements.length,s.subjects.length);ok(new Set(d.placements.map(p=>p.zone)).size===s.subjects.length);for(const p of d.placements)ok(s.subjects.some(x=>x.instanceId===p.subjectId));eq(foundation.migrateLegacyScene(s,data.manifest.version).scene.direction,d);for(const profile of data.profiles)for(const detail of ['minimal','standard','rich']){const o=syntax.renderPrompt(s,profile,detail,true);ok(o.prompt);ok(o.prompt.includes(d.population));for(const p of d.placements)ok(o.prompt.includes(p.location));if(s.group?.type==='human'||s.subjects.some(x=>x.type==='human'))ok(!o.negativePrompt.split(', ').includes('people'));rendered++;}generated++;return s;}
for(const t of data.scenes)for(let seed=0;seed<70;seed++)run({sceneType:t.id,seed});
for(let n=1;n<=4;n++)for(let seed=0;seed<20;seed++){const s=run({sceneType:'scene',family:'urban',population:'manual',counts:{human:n},seed});eq(s.direction.counts.human,n);}
for(let seed=0;seed<50;seed++){const s=run({sceneType:'scene',family:'urban',population:'manual',counts:{human:1,vehicle:1},seed});eq(s.direction.population,'Exactly one person and one vehicle visible in the frame');if(s.relationships.length)eq(s.direction.placements.slice(0,2).map(p=>p.subjectId),s.relationships[0].subjectIds);}
for(const g of data.groups){const s=run({sceneType:g.scenes[0],family:g.worlds[0],population:'manual',counts:{},group:g.id,seed:1});ok(s.direction.population.startsWith('Only the specified collective'));}
const s=run({sceneType:'landscape',family:'alpine',population:'none',seed:42});ok(s.direction.focal.kind==='environment');ok(s.direction.population.startsWith('No visible people'));
const edit=custom.editField(data,s,'world.landmark',{mode:'custom',value:'a solitary stone tower',locked:false},1);eq(edit.direction.focal.value,'a solitary stone tower');
const p=engine.generateScene(data,{sceneType:'scene',family:'urban',population:'manual',counts:{human:1,vehicle:1},seed:2});const q=engine.generateScene(data,{sceneType:'scene',family:'urban',population:'manual',counts:{human:1,vehicle:1},seed:3},p,['composition']);eq(p.subjects,q.subjects);eq(p.direction.placements,q.direction.placements);
return {generated,rendered};};
test('direction, explicit counts, unique placement, collective exclusions and locks',()=>checks(data,engine,foundation,custom,direction,syntax));
