import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as visual from '../core/visual-studio.js';
import * as engine from '../core/scene-engine.js';
import {validateData} from '../core/loader.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=json('manifest.json'),data=validateData({...Object.fromEntries(Object.entries(manifest.libraries).map(([k,p])=>[k,json(p)])),profiles:json(manifest.profiles),manifest});
const checks=(v,engine,data)=>{
const ok=(x,m)=>{if(!x)throw Error(m||'Assertion failed');};const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'Mismatch');const fails=fn=>{let yes=false;try{fn()}catch{yes=true}ok(yes,'Expected rejection');};let n=v.createIdea();
for(let i=1;i<5;i++)n=v.addSlot(n);
eq(n.director.slots.length,5);eq(new Set(n.director.slots.map(s=>s.id)).size,5);eq(new Set(n.director.slots.map(s=>s.x)).size,5);ok(v.compileIdea(n).includes('Exactly five people'));eq(v.parseIdea(v.serializeIdea(n)),n);fails(()=>v.addSlot(n));
const id=n.director.slots[2].id;n=v.removeSlot(n,id);n=v.addSlot(n);ok(n.director.slots.every(s=>s.id!==id));eq(n.director.slots.length,5);
for(const s of [...n.director.slots])n=v.removeSlot(n,s.id);eq(n.director.slots.length,0);ok(v.compileIdea(n).includes('No individual subjects'));
let generated=0;for(const t of data.scenes.filter(t=>t.max>0))for(let seed=0;seed<30;seed++){const s=engine.generateScene(data,{sceneType:t.id,population:'manual',counts:{human:5},seed});eq(s.subjects.length,5);ok(s.subjects.every(s=>typeof s.position==='string'));eq(new Set(s.direction.placements.map(p=>p.zone)).size,5);let x=v.fromGenerated(v.createIdea(),s);eq(x.director.slots.length,5);ok(v.compileIdea(x).includes('Exactly five people'));eq(v.parseIdea(v.serializeIdea(x)),x);generated++;}
for(let seed=0;seed<50;seed++){const s=engine.generateScene(data,{sceneType:'scene',family:'urban',population:'manual',counts:{human:3,vehicle:2},seed});eq(s.subjects.length,5);const x=v.fromGenerated(v.createIdea(),s);ok(v.compileIdea(x).includes('Exactly three people and two vehicles'));generated++;}
fails(()=>engine.generateScene(data,{population:'manual',counts:{human:6}}));fails(()=>engine.generateScene(data,{population:'manual',counts:{human:4,vehicle:2}}));return {generated};};
test('zero to five individual subjects, native round trip and procedural population',()=>checks(visual,engine,data));
