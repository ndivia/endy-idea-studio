import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as visual from '../core/visual-studio.js';
import {generateScene} from '../core/scene-engine.js';
import {validateData} from '../core/loader.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=json('manifest.json'),data=validateData({...Object.fromEntries(Object.entries(manifest.libraries).map(([k,p])=>[k,json(p)])),profiles:json(manifest.profiles),manifest});
test('all world families preserve subject and composition data',()=>{
 let idea=visual.addSlot(visual.createIdea(),'vehicle');
 idea=visual.updateSlot(idea,'S001',{x:17,y:74,size:55,action:'walking',depth:'Middle ground'});
 idea.director.camera='Low angle';idea.director.light='Left side light';idea.director.relationships=[{type:'beside-parked-vehicle',subjectIds:['S001','S002']}];
 const snapshot=JSON.stringify(idea);
 for(const world of data.worlds)for(let seed=0;seed<5;seed++){
  const scene=generateScene(data,{family:world.id,population:'none',group:'none',seed});
  const next=visual.applyGeneratedBackground(idea,scene);
  assert.equal(next.narrative.family,world.id);assert.equal(next.director.background.kind,'environment');
  assert.deepEqual({...next.director,background:idea.director.background},idea.director);assert.equal(next.nextId,idea.nextId);
  assert.equal(JSON.stringify(idea),snapshot);assert.deepEqual(visual.parseIdea(visual.serializeIdea(next)),next);
 }
});
test('manual framing overrides remain intact',()=>{
 const a=visual.updateSlot(visual.createIdea(),'S001',{x:20,y:80,size:55});
 assert.deepEqual(visual.setFrame(a,'wide').director.slots,a.director.slots);
 const b=visual.createIdea();assert.equal(visual.setFrame(b,'close').director.slots[0].size,172);
});
