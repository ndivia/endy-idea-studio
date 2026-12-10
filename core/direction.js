// Deterministic visual blocking; no image model or external dependencies.
export const VERSION='0.2.0-alpha.7';
const names={human:['person','people'],animal:['animal','animals'],creature:['creature','creatures'],machine:['machine','machines'],vehicle:['vehicle','vehicles'],object:['featured object','featured objects']};
const numbers=['zero','one','two','three','four','five'];
const list=xs=>xs.length<2?xs.join(''):xs.length===2?xs.join(' and '):xs.slice(0,-1).join(', ')+', and '+xs.at(-1);
const slots={
 1:[['center','at the center of the frame']],
 2:[['left','in the left third of the frame'],['right','in the right third of the frame']],
 3:[['left','in the left third of the frame'],['center','in the center of the frame'],['right','in the right third of the frame']],
 4:[['far-left','on the far left of the frame'],['inner-left','left of center'],['inner-right','right of center'],['far-right','on the far right of the frame']],
 5:[['far-left','on the far left of the frame'],['inner-left','left of center'],['center','at the center of the frame'],['inner-right','right of center'],['far-right','on the far right of the frame']]
};
function shot(scene){
 const n=scene.subjects.length, t=scene.sceneType, group=scene.group;
 if(t==='portrait'&&n>=3)return 'group portrait, all subjects visible';
 if(t==='portrait')return n===2?'two-subject medium portrait, both faces and upper bodies visible':'single-subject medium portrait, face and upper body visible';
 if(t==='macro')return 'extreme close-up with a narrow plane of focus';
 if(t==='still-life')return 'close tabletop composition';
 if(t==='cosmic')return 'wide astronomical view';
 if(t==='abstract')return 'balanced abstract composition';
 if(t==='landscape')return 'wide panoramic shot';
 if(t==='architecture')return 'wide architectural shot';
 if(group||n>=3)return 'wide environmental shot';
 if(t==='action')return 'medium-wide action shot';
 return 'medium-wide environmental shot';
}
function camera(scene){
 const f=scene.composition.framing??'';
 if(/from above|elevated|slightly from above/i.test(f))return 'elevated viewpoint';
 if(/low viewpoint|low.angle|from below/i.test(f))return 'low camera angle';
 if(/telephoto/i.test(f))return 'distant telephoto viewpoint';
 if(['cosmic','abstract','macro'].includes(scene.sceneType))return null;
 return 'eye-level viewpoint';
}
export function buildDirection(scene){
 const ss=scene.subjects,n=ss.length,t=scene.sceneType,group=scene.group;
 const counts=Object.fromEntries(Object.keys(names).map(k=>[k,ss.filter(x=>x.type===k).length]));
 const countText=list(Object.entries(counts).filter(([,v])=>v).map(([k,v])=>numbers[v]+' '+names[k][v===1?0:1]));
 const ordered=[...ss];
 const relation=(scene.relationships??[]).find(r=>r.type==='beside-parked-vehicle');
 if(relation){
   const [person,vehicle]=relation.subjectIds.map(id=>ordered.find(s=>s.instanceId===id));
   if(person&&vehicle){ordered.splice(0,ordered.length,person,vehicle,...ss.filter(s=>s!==person&&s!==vehicle));}
 }
 const wide=['landscape','architecture','cosmic'].includes(t);
 const visibility=t==='portrait'?'face and upper body visible':wide?'fully visible at a natural environmental scale':'fully visible';
 const placements=ordered.map((s,i)=>({
   subjectId:s.instanceId??'subject_'+String(ss.indexOf(s)+1).padStart(2,'0'),zone:slots[n][i][0],
   location:slots[n][i][1],depth:wide?'middle ground':'foreground',visibility,
   priority:wide?'secondary':i===0?'primary':'supporting'
 }));
 const focal=n&& !wide?{kind:'subject',subjectId:placements[0].subjectId}:group&&!n?{kind:'collective',value:group.description}:{kind:'environment',value:scene.world.landmark||scene.world.geography};
 const population=n?(group?'Feature '+countText+' as individually distinguishable subjects, plus the specified collective':'Exactly '+countText+' visible in the frame'):group?'Only the specified collective; no separate individual subjects':'No visible people, animals, creatures, machines or vehicles';
 const absent=Object.entries(counts).filter(([k,v])=>!v&&group?.type!==k&&k!=='object').map(([k])=>names[k][1]);
 // Never negate all people when a human collective is requested.
 const extras=n||group?'No additional people, animals, creatures, machines or vehicles beyond those specified':null;
 const framing=shot(scene),angle=camera(scene);
 return {framing,cameraAngle:angle,counts,population,placements,collective:group?{id:group.id,description:group.description}:null,focal,absent,extras};
}
export function withDirection(scene){return {...scene,direction:buildDirection(scene)};}
