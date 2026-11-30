import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate,compatible,fingerprint} from '../core/engine.js';
import {renderPrompt} from '../core/syntax.js';
import {validateData} from '../core/loader.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const data=validateData({worlds:read('libraries/worlds.json'),subjects:read('libraries/subjects.json'),visuals:read('libraries/visuals.json'),profiles:read('syntax/profiles.json')});
let n=0;const fingerprints=new Set();
for(const genre of ['auto','realistic','grounded','fantasy','scifi','surreal'])for(const count of ['auto','0','1','2','3','4'])for(let seed=0;seed<100;seed++){
 const settings={genre,count,seed};const scene=generate(data,settings);n++;assert.deepEqual(scene,generate(data,settings));if(count!=='auto')assert.equal(scene.subjects.length,Number(count));const w=data.worlds.find(x=>x.id===scene.world.id);for(const s of scene.subjects)assert(compatible(data.subjects.find(x=>x.id===s.id),w));assert.equal(scene.structure,scene.subjects.length?'scene':'landscape');const before=JSON.stringify(scene);for(const profile of data.profiles){const o=renderPrompt(scene,profile,'rich',true);assert(o.prompt.length>20);assert(o.negativePrompt);if(profile.id==='json')assert.deepEqual(JSON.parse(o.prompt),scene);}assert.equal(JSON.stringify(scene),before);fingerprints.add(fingerprint(scene));
}
for(const genre of ['auto','realistic','grounded','fantasy','scifi','surreal'])for(let seed=0;seed<40;seed++)assert.equal(generate(data,{genre,mode:'landscape',count:'4',seed}).subjects.length,0);
const a=generate(data,{seed:52,genre:'fantasy',count:'2'});const b=generate(data,{seed:55,genre:'fantasy',count:'2'},a,['world','subjects','composition','atmosphere','narrative']);for(const k of ['world','subjects','composition','atmosphere','narrative'])assert.deepEqual(a[k],b[k]);const c=generate(data,{seed:56,genre:'realistic',count:'0'},a,['world','subjects','composition','atmosphere','narrative']);assert.equal(c.world.genre,'realistic');assert.equal(c.subjects.length,0);assert(c.notes.some(x=>x.includes('lock released')));
assert.throws(()=>generate(data,{genre:'realistic',subjectType:'creature',count:'1',seed:1}),/No world/);
for(const w of data.worlds){const only={...data,worlds:[w]};for(let seed=0;seed<100;seed++){const a=generate(only,{seed,mode:'landscape'});assert.equal(a.subjects.length,0);if(w.id==='orbital')assert(a.atmosphere.tags.includes('indoors'));if(w.id==='crystal')assert.equal(a.atmosphere.time,null);}}
console.log(`${n} deterministic generation cases, ${fingerprints.size} distinct scene fingerprints, ${n*data.profiles.length} prompt renders; 240 landscape override cases; 2000 world-specific cases; lock and compatibility assertions passed.`);
