import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as visual from '../core/visual-studio.js';
import * as engine from '../core/scene-engine.js';
import {validateData} from '../core/loader.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=json('manifest.json'),data=validateData({...Object.fromEntries(Object.entries(manifest.libraries).map(([k,p])=>[k,json(p)])),profiles:json(manifest.profiles),manifest});
const checks=(v,engine,data)=>{
const ok=(x,m)=>{if(!x)throw Error(m||'Assertion failed');};const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'Mismatch');const fails=fn=>{let yes=false;try{fn()}catch{yes=true}ok(yes,'Expected rejection');};
let n=v.createIdea(),id=n.director.slots[0].id;eq(v.parseIdea(v.serializeIdea(n)),n);
n=v.addSlot(n,'vehicle');const removed=n.director.slots[1].id;n=v.removeSlot(n,removed);n=v.addSlot(n,'animal');ok(n.director.slots[1].id!==removed);const a=v.updateSlot(n,id,{x:10,y:82,size:55,depth:'Middle ground'});eq(n.director.slots[0].x,50);eq(a.director.slots[0].x,10);ok(v.compileIdea(a).includes('left of the frame'));
for(const b of v.BACKGROUNDS)for(const r of v.RATIOS)for(const f of v.FRAMES){let x=v.setFrame(v.setBackground(a,b.id),f.id);x.director.ratio=r;ok(v.compileIdea(x));eq(v.parseIdea(v.serializeIdea(x)),x);}
let generated=0;for(const t of data.scenes)for(let seed=0;seed<30;seed++){const s=engine.generateScene(data,{sceneType:t.id,seed});let x=v.fromGenerated(v.createIdea(),s);eq(x.director.slots.length,s.subjects.length);const prompt=v.compileIdea(x);ok(!x.director.slots.some(s=>'appearance' in s||'outfit' in s||'tags' in s));eq(v.parseIdea(v.serializeIdea(x)),x);const simple=v.setBackground(x,'solid');const desc=v.compileIdea(simple);ok(!x.narrative.environment.some(w=>desc.includes(w)));eq(simple.narrative,x.narrative);generated++;}
const scene=engine.generateScene(data,{sceneType:'scene',family:'urban',population:'manual',counts:{human:1,vehicle:1},seed:2});const x=v.fromGenerated(v.addSlot(v.createIdea(),'vehicle'),scene,true);eq(x.director.slots.map(s=>s.id),['S001','S002']);ok(v.compileIdea(x).includes('Exactly one person and one vehicle'));const y=v.removeSlot(x,'S001');eq(y.director.relationships,[]);const z=v.removeSlot(y,'S002');ok(v.compileIdea(z).includes('No individual subjects'));
fails(()=>v.parseIdea('{"format":"external"}'));fails(()=>v.updateSlot(x,'S001',{x:NaN}));fails(()=>v.validateIdea({...x,nextId:1}));return {generated,presetCombinations:v.BACKGROUNDS.length*v.RATIOS.length*v.FRAMES.length};};
test('visual presets, native drafts, neutral slots, stable IDs and narrative isolation',()=>checks(visual,engine,data));
