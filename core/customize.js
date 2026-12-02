import {fieldRandom} from './foundation.js';
import {withDirection} from './direction.js';
export const VERSION='0.2.0-alpha.5';
const copy=x=>JSON.parse(JSON.stringify(x));
const definitions={
 'world.terrain':{label:'Terrain / surfaces',list:'terrain',off:true},
 'world.water':{label:'Water',list:'water',off:true},
 'world.landmark':{label:'Landmark / focal object',list:'landmarks',off:true},
 'composition.foreground':{label:'Foreground',list:'foreground',off:true},
 'composition.background':{label:'Background',list:'background',off:true},
 'atmosphere.palette':{label:'Environmental palette',palette:true,off:true},
 'narrative.trace':{label:'Environmental trace',list:'traces',off:true}
};
const modes=['random','select','custom','off'];
const parts=path=>path.split('.');
const read=(scene,path)=>{const [m,k]=parts(path);return scene[m][k];};
function write(scene,path,value){const [m,k]=parts(path);scene[m][k]=value;}
const isActive=c=>c.mode!=='random'||c.locked;
function context(data,scene,path){
 const d=definitions[path];if(!d)throw Error('Unknown detail');
 const w=data.worlds.find(x=>x.id===scene.world.id),t=data.scenes.find(x=>x.id===scene.sceneType);
 if(!w||!t)throw Error('Unknown scene context');
 const compact=t.environment==='context',object=t.environment==='object';
 if(path==='world.terrain'&&compact||path==='world.water'&&compact||path==='world.landmark'&&compact||path.startsWith('composition.')&&compact||path==='narrative.trace'&&(compact||object))return null;
 const values=(d.palette?data.visuals.palettes.map(p=>p.text):w[d.list]).filter(v=>typeof v==='string'&&v.trim());
 if(!values.length)return null;
 return {path,label:d.label,values:[...new Set(values)],off:d.off&&!(object&&path==='world.landmark'),scope:d.palette?'palette':w.id+'|'+t.id};
}
export function fieldsFor(data,scene,module){
 return Object.keys(definitions).filter(p=>p.startsWith(module+'.')).map(p=>context(data,scene,p)).filter(Boolean);
}
export function editField(data,scene,path,change,seed){
 const field=context(data,scene,path);if(!field)throw Error('Detail not available in this scene');
 const c=scene.granular?.[path],mode=change.mode,locked=Boolean(change.locked);
 if(!modes.includes(mode))throw Error('Unknown control mode');
 if(mode==='off'&&!field.off)throw Error('The main focal object cannot be omitted');
 const next=copy(scene);next.granular??={};
 let value=read(scene,path);
 if(mode==='select'){if(!field.values.includes(change.value))throw Error('Choice not compatible with this family');value=change.value;}
 if(mode==='custom'){value=String(change.value??'').trim();if(!value||value.length>240)throw Error('Enter 1–240 characters');}
 if(mode==='off')value=null;
 if(mode==='random'&&change.reroll){
  if(locked)throw Error('Unlock this detail before rerolling');
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid seed');
  const alternatives=field.values.filter(x=>x!==value),pool=alternatives.length?alternatives:field.values;
  value=pool[Math.floor(fieldRandom(seed,path)()*pool.length)];
 }
 if(mode==='random'&&!locked&&!change.reroll&&c&&c.mode!=='random'){
  const pool=field.values;value=pool[Math.floor(fieldRandom(scene.seed,path+'.reset')()*pool.length)];
 }
 write(next,path,value);
 if(mode==='random'&&!locked)delete next.granular[path];
 else next.granular[path]={mode,locked,value,scope:field.scope};
 if(change.reroll)next.detailRevision=(next.detailRevision??0)+1;
 return withDirection(next);
}
export function constrainSettings(settings,previous){
 if(!previous)return {...settings};
 const active=Object.entries(previous.granular??{}).filter(([,c])=>isActive(c));
 if(!active.some(([,c])=>c.scope!=='palette'))return {...settings};
 if(settings.family!=='auto'&&settings.family!==previous.world.id||settings.sceneType!=='auto'&&settings.sceneType!==previous.sceneType)throw Error('A customized detail belongs to the current world and scene type. Reset it to Random and unlock it, or use Replay to reset all customizations.');
 return {...settings,family:previous.world.id,sceneType:previous.sceneType};
}
export function carryDetails(data,candidate,previous){
 const next=copy(candidate);next.granular={};
 for(const [path,c] of Object.entries(previous?.granular??{})){
  if(!isActive(c))continue;
  const field=context(data,next,path);
  if(!field||field.scope!==c.scope||c.mode==='select'&&!field.values.includes(c.value)||c.mode==='off'&&!field.off)throw Error('A customized detail conflicts with this scene: '+path);
  write(next,path,c.value);next.granular[path]=copy(c);
 }
 return withDirection(next);
}
export function controlSummary(scene){
 return Object.entries(scene.granular??{}).filter(([,c])=>isActive(c)).length;
}
