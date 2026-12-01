import {rng,choose,weighted} from './randomizer.js';
export const VERSION='0.1.0';
const clone=x=>JSON.parse(JSON.stringify(x));
export const compatible=(item,world)=> (!item.genres||item.genres.includes('all')||item.genres.includes(world.genre))&&(!item.worlds||item.worlds.includes(world.id))&&!item.exclude?.includes(world.id);
const types=['human','animal','creature','machine','vehicle'];
const positions=['in the foreground','in the middle distance','near the main landmark','along the visible route','at the edge of the scene'];
const interactions=['The entities are independently engaged with their surroundings.','The entities occupy distinct depth planes, linked visually by the terrain.','The entities share a common focal point in the environment.'];
function population(r,settings){if(settings.mode==='landscape'||settings.count==='0')return 0;if(settings.count!=='auto')return Number(settings.count);return weighted(r,settings.mode==='scene'?[[1,45],[2,30],[3,15],[4,10]]:[[0,35],[1,35],[2,17],[3,8],[4,5]]);}
export function generate(data, settings={}, previous=null, locks=[]){
  const s={mode:'auto',genre:'auto',count:'auto',subjectType:'auto',complexity:65,seed:1, ...settings};
  if(!['auto','landscape','scene'].includes(s.mode)||!['auto','0','1','2','3','4'].includes(s.count)||!['auto',...types].includes(s.subjectType)||!Number.isFinite(s.complexity)||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295)throw new Error('Invalid generation settings');
  const r=rng(s.seed), locked=new Set(previous?locks:[]), notes=[]; if(s.mode==='scene'&&s.count==='0')notes.push('Explicit zero subjects overrides scene-with-subjects mode.');
  const worlds=data.worlds.filter(w=>(s.genre==='auto'||w.genre===s.genre)&& (s.mode==='landscape'||s.count==='0'||data.subjects.some(x=>(s.subjectType==='auto'||x.type===s.subjectType)&&compatible(x,w))||(s.subjectType==='auto'&&s.count==='auto'&&s.mode==='auto')));
  if(!worlds.length)throw new Error('No world matches these settings. Change genre or subject type.');
  const oldWorld=previous&&worlds.find(w=>w.id===previous.world.id);
  let world=locked.has('world')&&oldWorld?oldWorld:choose(r,worlds);
  if(locked.has('world')&&!oldWorld)notes.push('World lock released: incompatible with settings.');
  const preserve=(key,valid=true)=>locked.has(key)&&valid;
  const sameWorld=oldWorld?.id===world.id;
  const detail= Math.max(0,Math.min(100,s.complexity));
  const worldData=preserve('world',sameWorld)?clone(previous.world):{id:world.id,genre:world.genre,geography:world.geography,terrain:choose(r,world.terrain),water:choose(r,world.water),landmark:detail>=25?choose(r,world.landmarks):null,tags:world.tags};
  const available=data.subjects.filter(x=>compatible(x,world)&&(s.subjectType==='auto'||x.type===s.subjectType));
  let count=population(r,s); if(!available.length&&count){if(s.count!=='auto'||s.mode==='scene')throw new Error('No compatible subjects.'); count=0;notes.push('No compatible subjects; landscape generated.');}
  const oldSubjectsValid=previous&& (s.mode!=='landscape'||previous.subjects.length===0) && (s.mode!=='scene'||s.count==='0'||previous.subjects.length>0) && (s.count==='auto'||s.mode==='landscape'||previous.subjects.length===Number(s.count)) && previous.subjects.every(x=>available.some(y=>y.id===x.id));
  let subjects;
  if(preserve('subjects',oldSubjectsValid)){subjects=clone(previous.subjects);count=subjects.length;} else {
    if(locked.has('subjects'))notes.push('Subject lock released: incompatible with settings/world.');
    subjects=[];
    for(let i=0;i<count;i++){const unused=available.filter(x=>!subjects.some(y=>y.id===x.id)); const entry=choose(r,unused.length?unused:available); subjects.push({id:entry.id,type:entry.type,label:entry.singular,appearance:choose(r,entry.outfits),action:choose(r,entry.actions),position:positions[i],tags:entry.tags});}
  }
  const timeOptions=data.visuals.times.filter(t=>!['crystal','orbital'].includes(world.id)||t.id==='day');
  let time=choose(r,timeOptions), weather;
  const weatherOptions=t=>data.visuals.weather.filter(w=>compatible(w,world)&&(w.times.includes('all')||w.times.includes(t.id))&& (world.id!=='crystal'||!w.tags.includes('clear sky')) && (world.id!=='orbital'||w.tags.includes('indoors')));
  let atmosphere;
  const oldTime=previous&&timeOptions.find(t=>t.id===previous.atmosphere.timeId);
  if(preserve('atmosphere',oldTime&&weatherOptions(oldTime).some(w=>w.text===previous.atmosphere.weather)&&(!['crystal','orbital'].includes(world.id)||sameWorld)))atmosphere=clone(previous.atmosphere);
  else {if(locked.has('atmosphere'))notes.push('Atmosphere lock released: incompatible with world.');weather=choose(r,weatherOptions(time)); const special=world.id==='crystal'?['soft light emitted by mineral veins','diffuse light scattered through translucent crystals']:world.id==='orbital'?['engineered daylight from the habitat lighting system','soft illumination from a broad artificial light source']:null;atmosphere={timeId:time.id,time:['crystal','orbital'].includes(world.id)?null:time.text,light:choose(r,special||time.lights),weather:weather.text,tags:[...(['crystal','orbital'].includes(world.id)?[]:time.tags),...weather.tags],palette:choose(r,data.visuals.palettes).text};}
  const structure=count?'scene':'landscape';
  let composition;
  if(preserve('composition',sameWorld&&previous.structure===structure))composition=clone(previous.composition);else {if(locked.has('composition'))notes.push('Composition lock released: changed world or population.'); const framing=choose(r,data.visuals.compositions[structure]); composition={framing:framing.text,tags:framing.tags,foreground:detail>=35?choose(r,world.foreground):null,background:detail>=35?choose(r,world.background):null,aspectRatio:structure==='landscape'?'16:9':'3:2'};}
  const narrative=preserve('narrative',sameWorld&&previous.subjects.length===count)?clone(previous.narrative):{trace:detail>=60?choose(r,world.traces):null,interaction:count>1?choose(r,interactions):null};
  if(locked.has('narrative')&&!(sameWorld&&previous.subjects.length===count))notes.push('Narrative lock released: changed world or population.');
  return {schemaVersion:1,engineVersion:VERSION,seed:s.seed,settings:s,structure,world:worldData,subjects,composition,atmosphere,narrative,notes};
}
export function fingerprint(scene){return JSON.stringify([scene.world,scene.subjects,scene.composition,scene.atmosphere,scene.narrative]);}
