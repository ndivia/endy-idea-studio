export const TYPES=['human','animal','creature','machine','vehicle','object'];
export function requestedTypes(s){
 if(s.population==='none')return [];
 if(s.population!=='manual')return null;
 const counts=s.counts;
 if(!counts||typeof counts!=='object'||Object.keys(counts).some(k=>!TYPES.includes(k)))throw Error('Invalid population');
 const slots=TYPES.flatMap(t=>{const n=counts[t]??0;if(!Number.isInteger(n)||n<0||n>5)throw Error('Invalid count');return Array(n).fill(t);});
 if(slots.length>5)throw Error('Maximum five individual subjects');
 return slots;
}
export function fitsSlots(ss,slots){return slots===null||(ss.length===slots.length&&TYPES.every(t=>ss.filter(x=>x.type===t).length===slots.filter(x=>x===t).length));}
export function groupOptions(data,t,w,s){
 const id=s.population==='none'?'none':s.group;if(id==='none')return [null];
 const options=data.groups.filter(g=>g.scenes.includes(t.id)&&g.worlds.includes(w.id));
 return id==='auto'?[null,...options]:options.filter(g=>g.id===id);
}
export function actionFor(t,x,choose){
 if(x.type==='object')return choose(x.actions);
 if(t.id==='portrait')return x.type==='machine'?'stationary and facing the viewer':x.type==='animal'?'resting calmly':'holding a natural, relaxed pose';
 if(t.id==='action')return choose(({human:['moving purposefully through the scene','turning toward an off-screen event'],animal:['moving swiftly through the surroundings'],creature:['moving rapidly through the scene'],machine:['moving across a clear area'],vehicle:['moving along a clear route']})[x.type]??x.actions);
 return choose(x.actions);
}
export function coordinate(subjects,t,w,random){
 if(!['scene','landscape','architecture'].includes(t.id)||!['urban','temperate','desert'].includes(w.id)||random()>=0.65)return [];
 const person=subjects.find(x=>x.type==='human'),vehicle=subjects.find(x=>['car','motorcycle'].includes(x.id));
 if(!person||!vehicle)return [];
 person.action='standing beside the parked '+(vehicle.id==='car'?'car':'motorcycle');person.position='at the roadside beside the vehicle';
 vehicle.action='parked and stationary';vehicle.position='at the roadside';
 return [{type:'beside-parked-vehicle',subjectIds:[person.instanceId,vehicle.instanceId]}];
}
