import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as engine from '../core/scene-engine.js';
import * as foundation from '../core/foundation.js';
import * as syntax from '../core/syntax.js';
import {validateData} from '../core/loader.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=json('manifest.json'),data=validateData({...Object.fromEntries(Object.entries(manifest.libraries).map(([k,p])=>[k,json(p)])),profiles:json(manifest.profiles),manifest});
const checks=(data,engine,foundation,syntax)=>{
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Not equal: '+JSON.stringify([a,b]).slice(0,500));};const ok=(x)=>{if(!x)throw Error('Assertion failed');};const throws=fn=>{let yes=false;try{fn()}catch{yes=true}ok(yes);};
let generated=0,rendered=0;
for(const t of data.scenes)for(let seed=0;seed<100;seed++){const s=engine.generateScene(data,{sceneType:t.id,seed});ok(s.sceneType===t.id&&t.worlds.includes(s.world.id)&&s.subjects.length>=t.min&&s.subjects.length<=t.max);eq(s,engine.generateScene(data,{sceneType:t.id,seed}));eq(foundation.migrateLegacyScene(s,data.manifest.version).scene.type,t.id);for(const p of data.profiles)for(const d of ['minimal','standard','rich']){ok(syntax.renderPrompt(s,p,d,true).prompt);rendered++;}generated++;}
for(const w of data.worlds)for(let seed=0;seed<10;seed++){eq(engine.generateScene(data,{family:w.id,seed}).world.id,w.id);generated++;}
const fixed=Array.from({length:50},(_,seed)=>engine.generateScene(data,{sceneType:'landscape',family:'alpine',count:'0',seed}));ok(fixed.every(s=>s.world.id==='alpine'&&s.subjects.length===0));ok(new Set(fixed.map(engine.fingerprint)).size>1);
for(const s of [{sceneType:'portrait',count:'0'},{sceneType:'macro',count:'2'},{family:'alpine',genre:'scifi'}])throws(()=>engine.generateScene(data,s));
const prev=fixed[0],next=engine.generateScene(data,{sceneType:'landscape',family:'alpine',count:'0',seed:43},prev,['world','composition']);eq(prev.world,next.world);eq(prev.composition,next.composition);const snapshot=JSON.stringify(prev);throws(()=>engine.generateScene(data,{sceneType:'portrait',family:'alpine',seed:44},prev,['composition']));eq(JSON.stringify(prev),snapshot);
eq(engine.familyOptions(data,'macro','realistic').map(w=>w.id),['botanical']);eq(engine.familyOptions(data,'macro','scifi').length,0);
for(const family of ['domestic','station','deep-space']){const s=engine.generateScene(data,{family,seed:1});eq(s.atmosphere.time,null);ok(s.atmosphere.light);}
return {generated,rendered};};
test('scene grammars, family selection, reproducibility, output profiles, locks and conflicts',()=>checks(data,engine,foundation,syntax));
