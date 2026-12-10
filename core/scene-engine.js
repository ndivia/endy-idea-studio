import {fieldRandom} from './foundation.js';
import {choose,weighted} from './randomizer.js';
import {compatible} from './engine.js';
import {TYPES,requestedTypes,fitsSlots,groupOptions,actionFor,coordinate} from './population.js';
import {withDirection} from './direction.js';
export const VERSION='0.2.0-alpha.7';
const clone=x=>JSON.parse(JSON.stringify(x));
const pick=(seed,key,items)=>choose(fieldRandom(seed,key),items);
const conflict=()=>{throw new Error('No compatible scene for these settings or locks. Change the selection or unlock the conflicting module.');};
export function familyOptions(data,sceneType='auto',genre='auto'){
 return data.worlds.filter(w=>(genre==='auto'||w.genre===genre)&&(sceneType==='auto'||data.scenes.some(t=>t.id===sceneType&&t.worlds.includes(w.id))));
}
export function generateScene(data,settings={},previous=null,locks=[]){
 const s={sceneType:'auto',genre:'auto',family:'auto',count:'auto',subjectType:'auto',population:'auto',counts:{},group:'none',complexity:65,seed:1,...settings};
 if(!['auto',...data.scenes.map(x=>x.id)].includes(s.sceneType)||!['auto',...data.worlds.map(w=>w.genre)].includes(s.genre)||!['auto',...data.worlds.map(w=>w.id)].includes(s.family)||!['auto','0','1','2','3','4','5'].includes(s.count)||!['auto',...TYPES].includes(s.subjectType)||!Number.isInteger(s.seed)||s.seed<0||s.seed>0xffffffff||!Number.isFinite(s.complexity))throw new Error('Invalid settings');
 if(!['auto','none','manual'].includes(s.population)||!['none','auto',...data.groups.map(g=>g.id)].includes(s.group))throw Error('Invalid population or collective');
 const slots=requestedTypes(s);
 const lock=new Set(previous?locks:[]),detail=Math.max(0,Math.min(100,s.complexity));
 const oldType=previous?.sceneType??(previous?.structure==='landscape'?'landscape':'scene');
 const preservePopulation=lock.has('subjects')||lock.has('narrative')||lock.has('composition');
 const sameType=lock.has('composition')||preservePopulation;
 const sameWorld=lock.has('world')||lock.has('composition')||lock.has('narrative')||lock.has('atmosphere')||preservePopulation;
 const choices=[];
 for(const t of data.scenes){
  if((s.sceneType!=='auto'&&t.id!==s.sceneType)||(sameType&&t.id!==oldType))continue;
  if(lock.has('world')&&data.scenes.find(x=>x.id===oldType)?.environment!==t.environment)continue;
  for(const w of familyOptions(data,t.id,s.genre)){
   if((s.family!=='auto'&&w.id!==s.family)||(sameWorld&&w.id!==previous.world.id))continue;
   const available=data.subjects.filter(x=>compatible(x,w)&&(slots!==null||s.subjectType==='auto'||x.type===s.subjectType)&&(!t.types||t.types.includes(x.type))&&(!t.archetypes||t.archetypes.includes(x.id)));
   if(slots!==null&&!slots.every(type=>available.some(x=>x.type===type)))continue;
   for(const group of groupOptions(data,t,w,s)){
    if((preservePopulation||lock.has('composition'))&&(group?.id??null)!==(previous.group?.id??null))continue;
    const min=group&&t.id==='scene'?0:t.min;
    let counts=Array.from({length:t.max-min+1},(_,i)=>i+min).filter(n=>(slots!==null?n===slots.length:s.count==='auto'||n===Number(s.count))&&(n===0||available.length>0));
    if(preservePopulation)counts=counts.filter(n=>n===previous.subjects.length&&fitsSlots(previous.subjects,slots)&&previous.subjects.every(x=>available.some(y=>y.id===x.id)));
    if(lock.has('composition'))counts=counts.filter(n=>n===previous.subjects.length);
    if(counts.length)choices.push({t,w,available,counts,group});
   }
  }
 }
 if(!choices.length)conflict();
 const t=pick(s.seed,'type',data.scenes.filter(t=>choices.some(x=>x.t.id===t.id)));
 const {w,available,counts,group}=pick(s.seed,'family',choices.filter(x=>x.t.id===t.id));
 const count=weighted(fieldRandom(s.seed,'population'),counts.map(n=>[n,t.id==='landscape'?(n===0?65:n===1?20:5):n===1?55:n===2?30:n===0?25:10]));
 const field=(k,a)=>pick(s.seed,k,a),optional=(k,a,n)=>detail>=n&&a?.length?field(k,a):null;
 const context=t.environment==='context',object=t.environment==='object';
 const world=lock.has('world')?clone(previous.world):{id:w.id,genre:w.genre,geography:w.geography,terrain:context?null:field('terrain',w.terrain),water:context?null:optional('water',w.water,30),landmark:object?field('landmark',w.landmarks):context?null:optional('landmark',w.landmarks,25),tags:context?[]:w.tags};
 const subjects=preservePopulation?clone(previous.subjects):[];
 if(!preservePopulation)for(let i=0;i<count;i++){
  const eligible=slots===null?available:available.filter(x=>x.type===slots[i]);
  const unused=eligible.filter(x=>!subjects.some(y=>y.id===x.id)),x=field('subject.'+i,unused.length?unused:eligible);
  const action=actionFor(t,x,items=>field('action.'+i,items));
  const position=count===1?'at the main focal point':['in the foreground','slightly behind the main subject','in the middle distance','to the side of the main group','at the edge of the group'][i];
  subjects.push({instanceId:'subject_'+String(i+1).padStart(2,'0'),id:x.id,type:x.type,label:x.singular,appearance:field('appearance.'+i,x.outfits),action,position,tags:x.tags});
 }
 const relationships=preservePopulation?clone(previous.relationships??[]):coordinate(subjects,t,w,fieldRandom(s.seed,'relationship'));
 let atmosphere;
 if(lock.has('atmosphere'))atmosphere=clone(previous.atmosphere);
 else if(w.localLight)atmosphere={timeId:null,time:null,weather:null,light:field('light',w.localLight),palette:field('palette',data.visuals.palettes).text,tags:[]};
 else{
  const special=['crystal','orbital'].includes(w.id),time=field('time',data.visuals.times.filter(x=>!special||x.id==='day'));
  const weather=field('weather',data.visuals.weather.filter(x=>compatible(x,w)&&(x.times.includes('all')||x.times.includes(time.id))&&(w.id!=='crystal'||!x.tags.includes('clear sky'))&&(w.id!=='orbital'||x.tags.includes('indoors'))));
  const lights=w.id==='crystal'?['soft light emitted by mineral veins']:w.id==='orbital'?['engineered daylight from habitat lighting']:time.lights;
  atmosphere={timeId:time.id,time:special?null:time.text,weather:weather.text,light:field('light',lights),palette:field('palette',data.visuals.palettes).text,tags:[...(special?[]:time.tags),...weather.tags]};
 }
 const framing=field('framing',t.frames),composition=lock.has('composition')?clone(previous.composition):{framing:framing.text,tags:framing.tags,foreground:context?null:optional('foreground',w.foreground,45),background:context?null:optional('background',w.background,35),aspectRatio:framing.aspectRatio};
 const narrative=lock.has('narrative')?clone(previous.narrative):{trace:context||object?null:optional('trace',w.traces,75),interaction:count>1&&t.id==='scene'?'The subjects share the same visual focal point.':null};
 return withDirection({schemaVersion:1,engineVersion:VERSION,seed:s.seed,settings:s,sceneType:t.id,structure:count||group?'scene':'landscape',world,subjects,group:group?clone(group):null,relationships,composition,atmosphere,narrative,notes:[]});
}
export function fingerprint(s){return JSON.stringify([s.sceneType,s.world,s.subjects,s.group,s.relationships,s.composition,s.atmosphere,s.narrative]);}
