import {buildDirection} from './direction.js';
const cap=s=>s?s[0].toUpperCase()+s.slice(1):'';
const join=xs=>xs.filter(Boolean).join(', ');
const sentence=s=>s?cap(s.replace(/[.]+$/,''))+'.':'';
const strip=s=>s.replace(/^(an?|the)\s+/i,'');
function phrases(scene,detail){
 const {world:w,subjects:ss,composition:c,atmosphere:a,narrative:n}=scene;
 const d=buildDirection(scene),rich=detail==='rich',minimal=detail==='minimal';
 const focal=d.focal.kind==='environment'?'The visual focal point is '+d.focal.value:d.focal.kind==='collective'?'The collective is the visual focal point':null;
 const subjects=d.placements.map(p=>{
   const s=ss.find((s,i)=>(s.instanceId??'subject_'+String(i+1).padStart(2,'0'))===p.subjectId);
   const appearance=rich||(!minimal&&ss.length<3)?s.appearance:null;
   return join(['The '+strip(s.label)+(appearance?' with '+appearance:''),s.action,p.location,p.depth,p.visibility]);
 });
 if(scene.group)subjects.push(scene.group.description);
 return {d,world:join([w.geography,w.terrain,w.water,w.landmark]),subjects,framing:join([d.framing,d.cameraAngle]),composition:join([!minimal&&c.foreground?c.foreground+' in the foreground':null,!minimal&&c.background?c.background+' in the background':null,focal]),atmosphere:join([a.time,a.light,a.weather,rich?a.palette:null]),narrative:rich?n.trace:null,empty:!ss.length&&!scene.group};
}
export function renderPrompt(scene,profile,detail='rich',negative=false){
 const p=phrases(scene,detail),w=scene.world,c=scene.composition,a=scene.atmosphere,d=p.d;
 const description=[sentence(p.framing),sentence(d.population),...p.subjects.map(sentence),sentence(p.world),sentence(p.composition),sentence(p.atmosphere),sentence(p.narrative),sentence(d.extras)].filter(Boolean).join(' ');
 const classic=()=>join([p.framing,d.population,...p.subjects,p.world,p.composition,p.atmosphere,p.narrative,d.extras]);
 let prompt;
 switch(profile.adapter){
 case 'natural':prompt=profile.style==='concise'?sentence(classic()):description;break;
 case 'tags':prompt=classic();break;
 case 'danbooru':{
   const tags=[...w.tags,...scene.subjects.flatMap(s=>s.tags),...(scene.group?.tags??[]),...a.tags];
   if(d.absent.includes('people'))tags.push('no humans');
   // Place count and blocking first rather than relying on ambiguous character tags.
   prompt=join([p.framing,d.population,...p.subjects,...new Set(tags.filter(Boolean)),p.world,p.composition,p.atmosphere,p.narrative,d.extras]);break;
 }
 case 'hybrid':prompt=description+' '+join([...w.tags,...a.tags]);break;
 case 'minimal':prompt=sentence(join([p.framing,d.population,...p.subjects,w.geography,d.focal.kind==='environment'?d.focal.value:null,a.light,d.extras]));break;
 case 'midjourney':prompt=classic()+' --ar '+c.aspectRatio+(p.empty?' --no people, animals, creatures, machines, vehicles':'');break;
 case 'json':prompt=JSON.stringify({...scene,direction:d},null,2);break;
 default:throw Error('Unsupported syntax adapter: '+profile.adapter);
 }
 const negativePrompt=negative?join(['text','watermark','unintended duplicate entities',...d.absent]):'';
 return {prompt,negativePrompt};
}
