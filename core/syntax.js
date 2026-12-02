const cap=s=>s?s[0].toUpperCase()+s.slice(1):'';
const join=xs=>xs.filter(Boolean).join(', ');
const sentence=s=>s?cap(s.replace(/[.]+$/,''))+'.':'';
const subjectText=s=>`${s.label} with ${s.appearance}, ${s.action}, ${s.position}`;
function phrases(scene,detail){const {world:w,subjects:ss,composition:c,atmosphere:a,narrative:n}=scene; const rich=detail==='rich';const minimal=detail==='minimal';return {world:join([w.geography,w.terrain,w.water,w.landmark]),subjects:[...ss.map(s=>minimal||ss.length>=3&&detail!=='rich'?join([s.label,s.action,s.position]):subjectText(s)),scene.group?.description].filter(Boolean),composition:join([c.framing,!minimal&&c.foreground?`${c.foreground} in the foreground`:null,!minimal&&c.background?`${c.background} in the background`:null]),atmosphere:join([a.time,a.light,a.weather,rich?a.palette:null]),narrative:rich?join([n.trace,n.interaction]):'',empty:ss.length===0&&!scene.group?'no people, animals or vehicles':null};}
export function renderPrompt(scene,profile,detail='rich',negative=false){
  const p=phrases(scene,detail), w=scene.world,c=scene.composition,a=scene.atmosphere;let prompt;
  const subjectFirst=['portrait','action','everyday','scene'].includes(scene.sceneType);
  const worldSentence=sentence(`The scene depicts ${p.world}`), subjectSentences=p.subjects.map(x=>sentence(x));
  const descriptive=()=>[...(subjectFirst?[...subjectSentences,worldSentence]:[worldSentence,...subjectSentences]),p.empty?'An unpopulated scene, without visible people, animals or vehicles.':'',sentence(`Composition: ${p.composition}`),sentence(`Atmosphere: ${p.atmosphere}`),sentence(p.narrative)].filter(Boolean).join(' ');
  const classic=()=>join([p.world,...p.subjects,p.composition,p.atmosphere,p.narrative,p.empty]);
  switch(profile.adapter){
    case 'natural':prompt=profile.style==='concise'?sentence(classic()):descriptive();break;
    case 'tags':prompt=classic();break;
    case 'danbooru':prompt=join([...new Set([...w.tags,...scene.subjects.flatMap(s=>s.tags),...(scene.group?.tags??[]),...c.tags,...a.tags,scene.subjects.every(s=>s.type!=='human')&&scene.group?.type!=='human'?'no humans':null].filter(Boolean))]),prompt=join([prompt,w.terrain,w.water,w.landmark,...p.subjects,detail!=='minimal'?c.foreground:null,detail!=='minimal'?c.background:null,a.light,p.narrative,p.empty]);break;
    case 'hybrid':prompt=join([...w.tags,...c.tags,...a.tags])+'. '+descriptive();break;
    case 'minimal':prompt=sentence(join([w.geography,w.landmark,...p.subjects,a.light,p.empty]));break;
    case 'midjourney':prompt=join([p.world,...p.subjects,p.composition,p.atmosphere,p.narrative])+` --ar ${c.aspectRatio}`+(p.empty?' --no people, animals, vehicles':'');break;
    case 'json':prompt=JSON.stringify(scene,null,2);break;
    default:throw new Error(`Unsupported syntax adapter: ${profile.adapter}`);
  }
  return {prompt,negativePrompt:negative?join(['text','watermark','unintended duplicate entities',...(scene.subjects.length===0&&!scene.group?['people','animals','vehicles']:[])]):''};
}
