import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as visual from '../core/visual-studio.js';
import * as engine from '../core/scene-engine.js';
import {validateData} from '../core/loader.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=json('manifest.json'),data=validateData({...Object.fromEntries(Object.entries(manifest.libraries).map(([k,p])=>[k,json(p)])),profiles:json(manifest.profiles),manifest});
const checks=(v,engine,data)=>{
const ok=(x,m)=>{if(!x)throw Error(m||'Assertion failed');};const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'Mismatch');let n=v.createIdea();eq(n.director.slots[0].size,94);const original=n;
for(let i=1;i<5;i++)n=v.addSlot(n);
eq(n.director.slots.length,5);eq(new Set(n.director.slots.map(s=>s.id)).size,5);ok(n.director.slots.every(s=>s.size===v.defaultSlotSize('medium','3:2',5)));ok(n.director.slots[0].size<original.director.slots[0].size);
const portrait=v.setRatio(n,'2:3');ok(portrait.director.slots[0].size<n.director.slots[0].size);const id=n.director.slots[0].id;const custom=v.updateSlot(n,id,{size:101,y:77});const changed=v.setRatio(custom,'2:3');eq(changed.director.slots[0].size,101);eq(changed.director.slots[0].y,77);eq(v.parseIdea(v.serializeIdea(changed)),changed);const close=v.setFrame(original,'close');ok(close.director.slots[0].size>100);const size=close.director.slots[0].size,y=close.director.slots[0].y;ok(y-size*.49>0&&y-size*.27<100,'Close-up head visible');
let checked=0;for(const t of data.scenes)for(let seed=0;seed<30;seed++){const s=engine.generateScene(data,{sceneType:t.id,seed});const x=v.fromGenerated(v.createIdea(),s);ok(x.director.slots.every(p=>p.size===v.defaultSlotSize(x.director.frame,x.director.ratio,x.director.slots.length)));eq(v.parseIdea(v.serializeIdea(x)),x);checked++;}return {checked};};
test('adaptive default sizes, manual overrides, close-up and native draft',()=>checks(visual,engine,data));
test('all world families have static SVG previews',()=>{for(const w of data.worlds){const svg=readFileSync(new URL('../assets/previews/worlds/'+w.id+'.svg',import.meta.url),'utf8');if(!svg.startsWith('<svg')||!svg.endsWith('</svg>'))throw Error('Invalid preview '+w.id);}});
