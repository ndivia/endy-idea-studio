import {loadData} from './core/loader.js';
import {createRuntimeProvider} from './core/runtime-provider.js?v=hybrid1';
import {generateScene,familyOptions} from './core/scene-engine.js';
import {randomSeed} from './core/randomizer.js';
import {VERSION,TYPES,LABELS,RATIOS,FRAMES,CAMERAS,LIGHTS,COLORS,BACKGROUNDS,createIdea,addSlot,removeSlot,updateSlot,setFrame,setRatio,defaultSlotY,setBackground,fromGenerated,compileIdea,serializeIdea,parseIdea,ENHANCE_SCOPES,ENHANCE_GENRES,ENHANCE_DETAILS,buildEnhanceInstruction,applyEnhancedIdea,buildEnrichInstruction} from './core/visual-studio.js?v=enrich1';
const $=id=>document.getElementById(id);
let data,idea=createIdea(),active=idea.director.slots[0].id,drag=null,emptyTap=null,picker=null;
let enhanceRefresh=()=>{},enrichRefresh=()=>{};
const svg=$('canvas'),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=s=>{$('warning').textContent=s||'';};
function action(fn){try{fn();notify('');}catch(e){notify(e.message);}}
function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b;}
function thumb(container,key,label,markup,fn){const b=button('',fn);b.dataset.key=key;b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 120 80" aria-hidden="true">'+markup+'</svg><span>'+esc(label)+'</span>';$(container).append(b);}
function selection(id,value){for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.key===value));}
function rect(x,y,w,h,fill,extra=''){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+extra+'/>';}
function background(b,W,H,id){
 const a=b.a,z=b.b;let out=rect(0,0,W,H,a);
 if(b.kind==='gradient'){const radial=b.gradient==='radial',tag=radial?'radialGradient':'linearGradient',attrs=radial?'cx="50%" cy="50%" r="70%"':b.gradient==='vertical'?'x1="0%" y1="0%" x2="0%" y2="100%"':b.gradient==='horizontal'?'x1="0%" y1="0%" x2="100%" y2="0%"':'x1="0%" y1="0%" x2="100%" y2="100%"';out='<defs><'+tag+' id="'+id+'" '+attrs+'><stop offset="0%" stop-color="'+a+'"/><stop offset="100%" stop-color="'+z+'"/></'+tag+'></defs>'+rect(0,0,W,H,'url(#'+id+')');}
 else if(b.kind==='abstract'){out+=b.pattern==='organic'?'<path d="M0 '+H*.4+' Q'+W*.25+' 0 '+W*.55+' '+H*.45+' T'+W+' '+H*.25+' V'+H+' H0Z" fill="'+z+'" opacity=".8"/>':'<circle cx="'+W*.77+'" cy="'+H*.3+'" r="'+Math.min(W,H)*.3+'" fill="'+z+'"/><path d="M0 '+H*.8+' L'+W*.6+' 0 H'+W*.8+' L'+W*.22+' '+H+' H0Z" fill="'+z+'" opacity=".55"/>';}
 else if(b.kind==='studio')out+='<path d="M0 '+H*.73+' Q'+W*.5+' '+H*.66+' '+W+' '+H*.73+' V'+H+' H0Z" fill="'+z+'" opacity=".6"/>';
 else if(b.kind==='environment')out+='<path d="M0 '+H*.67+' L'+W*.24+' '+H*.28+' '+W*.47+' '+H*.62+' '+W*.73+' '+H*.2+' '+W+' '+H*.68+' V'+H+' H0Z" fill="#6c7d82"/><path d="M0 '+H*.78+' L'+W*.36+' '+H*.63+' '+W*.7+' '+H*.73+' '+W+' '+H*.6+' V'+H+' H0Z" fill="#526b65"/>';
 return out;
}
function glyph(type,fill,stroke){
 if(type==='vehicle')return '<g fill="'+fill+'" stroke="'+stroke+'" stroke-width="1"><path d="M-25 16 L-22 0 -12 -11 11 -11 21 0 26 16Z"/><circle cx="-16" cy="17" r="6"/><circle cx="16" cy="17" r="6"/></g>';
 if(type==='object')return '<rect x="-20" y="-25" width="40" height="50" rx="4" fill="'+fill+'" stroke="'+stroke+'"/>';
 if(type==='animal'||type==='creature')return '<g fill="'+fill+'" stroke="'+stroke+'"><ellipse cx="-2" cy="3" rx="20" ry="12"/><circle cx="18" cy="-12" r="8"/><path d="M-15 10v17h5V10 M9 10v17h5V10"/></g>';
 if(type==='machine')return '<g fill="'+fill+'" stroke="'+stroke+'"><rect x="-9" y="-45" width="18" height="19" rx="2"/><rect x="-16" y="-22" width="32" height="35" rx="3"/><path d="M-12 13h8v36h-8z M4 13h8v36H4z"/></g>';
 return '<g fill="'+fill+'" stroke="'+stroke+'" stroke-width=".7"><circle cy="-38" r="11"/><path d="M-12 -24 Q0 -27 12 -24 L16 10 H9 L8 49 H1 L0 12 -3 49 H-10 L-10 10 H-17Z"/></g>';
}
function lightMarkup(light,W,H){
 if(light===LIGHTS[0])return '';
 const p={'Front light':[.5,.9],'Left side light':[.08,.38],'Right side light':[.92,.38],'Top light':[.5,.07],'Backlight':[.5,.15]}[light];
 const x=W*p[0],y=H*p[1],r=Math.min(W,H)*.035;
 return '<g fill="#f3d996" stroke="#f3d996" pointer-events="none"><circle cx="'+x+'" cy="'+y+'" r="'+r+'"/><path d="M'+x+' '+y+' L'+W*.5+' '+H*.5+'" stroke-dasharray="5 5" stroke-width="1.5" opacity=".8"/></g>';
}
const PICKERS={backgrounds:'Background',frames:'Framing',cameras:'Camera',lights:'Lighting',ratios:'Preview proportions'};
function restorePicker(){
 if(!picker)return;const {content,placeholder,trigger}=picker;picker=null;
 placeholder.replaceWith(content);
 if(trigger?.isConnected)trigger.focus({preventScroll:true});
}
function closePicker(){const dialog=$('canvasPicker');if(dialog.open)dialog.close();restorePicker();}
function openPicker(id,trigger){
 if(!Object.hasOwn(PICKERS,id))return;
 if(picker)closePicker();
 const dialog=$('canvasPicker'),content=$(id).closest('.preset-content');
 const placeholder=document.createComment('canvas picker content');
 content.before(placeholder);picker={id,content,placeholder,trigger};
 $('canvasPickerTitle').textContent=PICKERS[id];$('canvasPickerBody').append(content);
 try{dialog.showModal();}catch(e){restorePicker();notify('Picker unavailable. Use the Visual Director panel.');}
}
function selectPreset(id,apply){apply();render();if(picker?.id===id)closePicker();}
$('canvasPickerClose').onclick=closePicker;
$('canvasPicker').addEventListener('close',()=>{if(!$('canvasPicker').open)restorePicker();});
$('canvasPicker').addEventListener('click',e=>{if(e.target===$('canvasPicker')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePicker();}});
for(const b of document.querySelectorAll('[data-canvas-tool]'))b.onclick=()=>openPicker(b.dataset.canvasTool,b);
function buildPresets(){
 for(const ratio of RATIOS){const [w,h]=ratio.split(':').map(Number),scale=Math.min(96/w,66/h),W=w*scale,H=h*scale;thumb('ratios',ratio,ratio,rect((120-W)/2,(80-H)/2,W,H,'#647586','rx="3" stroke="#c3cdd5"'),()=>selectPreset('ratios',()=>{idea=setRatio(idea,ratio);}));}
 for(const f of FRAMES){const k=f.size/100*.8,cy=defaultSlotY(f.size)*.8;thumb('frames',f.id,f.name,rect(0,0,120,80,'#364452','rx="4"')+'<g transform="translate(60 '+cy+') scale('+k+')">'+glyph('human','#c7cdd3','#39414c')+'</g>',()=>selectPreset('frames',()=>{idea=setFrame(idea,f.id);}));}
 for(const b of BACKGROUNDS)thumb('backgrounds',b.id,b.name,background(b,120,80,'preset-'+b.id),()=>selectPreset('backgrounds',()=>{idea=setBackground(idea,b.id);}));
 for(const c of CAMERAS){const pos={'Eye level':40,'Low angle':58,'High angle':18,'Overhead':7}[c];thumb('cameras',c,c,rect(0,0,120,80,'#333e49')+'<circle cx="77" cy="40" r="13" fill="#a8b8c5"/><path d="M15 '+pos+' L77 40" stroke="#e4bd7d" stroke-width="2" stroke-dasharray="4 3"/><rect x="7" y="'+(pos-6)+'" width="16" height="12" rx="2" fill="#e4bd7d"/>',()=>selectPreset('cameras',()=>{idea.director.camera=c;}));}
 for(const l of LIGHTS)thumb('lights',l,l,rect(0,0,120,80,'#303a45')+'<circle cx="60" cy="40" r="19" fill="#9ba8b5"/>'+lightMarkup(l,120,80),()=>selectPreset('lights',()=>{idea.director.light=l;}));
 for(const [name,color] of COLORS)for(const k of [1,2]){const b=button('',()=>{idea.director.background[k===1?'a':'b']=color;render();});b.style.background=color;b.dataset.key=color;b.title=name;b.setAttribute('aria-label',name);$('swatches'+k).append(b);}
 for(const t of TYPES)$('slotType').append(new Option(LABELS[t],t));
 for(let i=0;i<9;i++){const x=[17,50,83][i%3],y=[17,50,83][Math.floor(i/3)];const b=button(['↖','↑','↗','←','•','→','↙','↓','↘'][i],()=>move(x,y));b.setAttribute('aria-label','Place slot at '+['upper left','upper center','upper right','middle left','center','middle right','lower left','lower center','lower right'][i]);$('moveGrid').append(b);}
}
function dim(){const [a,b]=idea.director.ratio.split(':').map(Number);return a>=b?[640,640*b/a]:[640*a/b,640];}
function renderCanvas(){const d=idea.director,[W,H]=dim();svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.style.maxWidth=Math.min(100,W/H*100*1.1)+'%';let m=background(d.background,W,H,'live-gradient');
 if($('grid').checked)m+='<path d="M'+W/3+' 0V'+H+' M'+W*2/3+' 0V'+H+' M0 '+H/3+'H'+W+' M0 '+H*2/3+'H'+W+'" stroke="#ffffff" opacity=".35" stroke-dasharray="5 5" pointer-events="none"/>';
 if(d.collective&&d.background.kind==='environment')m+='<g pointer-events="none"><rect x="'+W*.12+'" y="'+H*.12+'" width="'+W*.76+'" height="'+H*.17+'" rx="6" fill="#334955" fill-opacity=".4" stroke="#b9d1da" stroke-dasharray="5 4"/><text x="'+W*.5+'" y="'+H*.22+'" text-anchor="middle" fill="#fff" font-size="12">Collective</text></g>';
 const depth={'Background':0,'Middle ground':1,'Foreground':2};const ordered=[...d.slots].sort((a,b)=>depth[a.depth]-depth[b.depth]||Number(a.id===active)-Number(b.id===active));
 for(const s of ordered){const x=s.x/100*W,y=s.y/100*H,k=s.size/100*H/100,selected=s.id===active,fill=selected?'#e4be7e':'#c3cfd9',stroke='#26323d';const tagX= Math.max(19,Math.min(W-19,x)),tagY=Math.max(14,Math.min(H-8,y+Math.min(s.size/100*H*.52,H*.35)+13));m+='<g data-slot="'+s.id+'" style="cursor:grab"><g transform="translate('+x+' '+y+') scale('+k+')"><rect x="-29" y="-52" width="58" height="104" rx="3" fill="transparent" stroke="'+fill+'" stroke-width="'+(1.5/k)+'" stroke-dasharray="'+(4/k)+' '+(3/k)+'"/>'+glyph(s.type,fill,stroke)+'</g><rect x="'+(tagX-18)+'" y="'+(tagY-11)+'" width="36" height="16" rx="4" fill="#18202c"/><text x="'+tagX+'" y="'+tagY+'" font-size="11" fill="'+fill+'" font-weight="700" text-anchor="middle">'+s.id+'</text></g>';}
 m+='<g pointer-events="none">'+lightMarkup(d.light,W,H)+'</g>';svg.innerHTML=m;
}
function renderSlots(){const d=idea.director;$('slots').replaceChildren(...d.slots.map(s=>{const b=button(s.id+' · '+LABELS[s.type],()=>{active=s.id;render();});b.setAttribute('aria-pressed',String(active===s.id));return b;}));const s=d.slots.find(s=>s.id===active);$('slotEditor').hidden=!s;$('add').disabled=d.slots.length>=5;$('slotCount').textContent=d.slots.length+' / 5 subjects';$('slotSummary').textContent=s?s.id+' · Subject details':'Subject details';$('remove').disabled=!s;$('clearGroup').hidden=!d.collective;if(s){$('slotType').value=s.type;$('depth').value=s.depth;$('size').value=s.size;$('sizeValue').value=Math.round(s.size)+'%';$('action').value=s.action;}else active=null;}
function renderPrompt(){try{$('prompt').value=compileIdea(idea);}catch(e){notify(e.message);}enrichRefresh();}
function render(){const d=idea.director,n=idea.narrative;renderCanvas();renderSlots();for(const [id,v] of [['ratios',d.ratio],['frames',d.frame],['backgrounds',d.background.id],['cameras',d.camera],['lights',d.light],['swatches1',d.background.a],['swatches2',d.background.b]])selection(id,v);$('ratioValue').textContent=d.ratio;$('canvasRatio').textContent=d.ratio;$('frameValue').textContent=FRAMES.find(f=>f.id===d.frame)?.name??d.frame;$('backgroundValue').textContent=BACKGROUNDS.find(b=>b.id===d.background.id)?.name??d.background.name;$('cameraValue').textContent=d.camera;$('lightValue').textContent=d.light;$('colorControls').hidden=d.background.kind==='environment';$('secondaryColors').hidden=d.background.kind==='solid';$('color1').value=d.background.a;$('color2').value=d.background.b;$('narrativeSummary').textContent=n.environment.length?n.environment.join(' · ')+(n.trace?' · '+n.trace:''):'No narrative generated. Start with a simple background or generate an idea.';renderWorldReference();$('canvasHint').textContent=d.background.kind==='environment'?'Tap background to edit · drag a subject to move it. Environment preview is schematic.':'Tap background to edit · drag a subject to move it. Simple backgrounds exclude narrative environment and contextual actions.';renderPrompt();enhanceRefresh();}
function patch(p){if(active)action(()=>{idea=updateSlot(idea,active,p);render();});}
function move(x,y){patch({x,y});}
function coord(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const matrix=svg.getScreenCTM();if(!matrix)return null;const q=p.matrixTransform(matrix.inverse()),[W,H]=dim();return {x:q.x/W*100,y:q.y/H*100};}
svg.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||drag||emptyTap)return;
 const hit=e.target.closest('[data-slot]'),p=coord(e);if(!p)return;
 if(!hit){
  if(p.x<0||p.x>100||p.y<0||p.y>100)return;
  emptyTap={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};svg.setPointerCapture(e.pointerId);e.preventDefault();return;
 }
 active=hit.dataset.slot;const s=idea.director.slots.find(s=>s.id===active);if(!s)return;
 drag={id:e.pointerId,offsetX:s.x-p.x,offsetY:s.y-p.y};svg.setPointerCapture(e.pointerId);render();e.preventDefault();
});
svg.addEventListener('pointermove',e=>{
 if(emptyTap?.id===e.pointerId&&Math.hypot(e.clientX-emptyTap.x,e.clientY-emptyTap.y)>10)emptyTap.moved=true;
 if(!drag||drag.id!==e.pointerId)return;const p=coord(e);if(p)move(p.x+drag.offsetX,p.y+drag.offsetY);
});
svg.addEventListener('pointerup',e=>{
 if(emptyTap?.id===e.pointerId){const tap=emptyTap;emptyTap=null;const p=coord(e);if(!tap.moved&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=10&&p&&p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100)openPicker('backgrounds',svg);}
 if(drag?.id===e.pointerId)drag=null;
});
for(const evt of ['pointercancel','lostpointercapture'])svg.addEventListener(evt,e=>{if(drag?.id===e.pointerId)drag=null;if(emptyTap?.id===e.pointerId)emptyTap=null;});
svg.addEventListener('keydown',e=>{const v={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];const s=idea.director.slots.find(s=>s.id===active);if(v&&s){e.preventDefault();move(s.x+v[0],s.y+v[1]);}});
$('grid').onchange=renderCanvas;$('add').onclick=()=>action(()=>{idea=addSlot(idea);active=idea.director.slots.at(-1).id;render();});$('remove').onclick=()=>action(()=>{idea=removeSlot(idea,active);active=idea.director.slots[0]?.id??null;render();});$('clearGroup').onclick=()=>{idea.director.collective=null;render();};
$('slotType').onchange=()=>patch({type:$('slotType').value});$('depth').onchange=()=>patch({depth:$('depth').value});$('size').oninput=()=>patch({size:Number($('size').value)});$('action').onchange=()=>patch({action:$('action').value});
for(const k of [1,2])$('color'+k).oninput=()=>{idea.director.background[k===1?'a':'b']=$('color'+k).value;render();};
$('randomColors').onclick=()=>{const i=Math.floor(Math.random()*COLORS.length),j=(i+1+Math.floor(Math.random()*(COLORS.length-1)))%COLORS.length;idea.director.background.a=COLORS[i][1];idea.director.background.b=COLORS[j][1];render();};
function tab(which){$('ideaPane').hidden=which!=='idea';$('directorPane').hidden=which!=='director';$('tabIdea').setAttribute('aria-pressed',String(which==='idea'));$('tabDirector').setAttribute('aria-pressed',String(which==='director'));}
$('tabIdea').onclick=()=>tab('idea');$('tabDirector').onclick=$('toDirector').onclick=()=>tab('director');
const worldLabel=w=>w.label||w.id.replaceAll('-',' ').replace(/^./,x=>x.toUpperCase());
const worldImage=id=>new URL('assets/previews/worlds/'+id+'.svg',import.meta.url).href;
function worldSelection(){if(!data)return;const id=$('family').value,w=data.worlds.find(x=>x.id===id);$('familyValue').textContent=w?worldLabel(w):'Random';selection('worldGallery',id);}
function renderWorldReference(){if(!data)return;const w=data.worlds.find(x=>x.id===idea.narrative.family),visible=!!w&&idea.director.background.kind==='environment';$('worldReference').hidden=!visible;if(visible){$('worldReferenceImage').src=worldImage(w.id);$('worldReferenceImage').alt=worldLabel(w);$('worldReferenceTitle').textContent=worldLabel(w);}}
function syncFamilies(){if(!data)return;const current=$('family').value,list=familyOptions(data,$('mode').value,'auto');$('family').replaceChildren(new Option('Random / compatible worlds','auto'),...list.map(w=>new Option(worldLabel(w),w.id)));$('family').value=list.some(w=>w.id===current)?current:'auto';const choices=[{id:'auto',label:'Random / compatible'},...list];$('worldGallery').replaceChildren(...choices.map(w=>{const b=button('',()=>{$('family').value=w.id;worldSelection();$('worldGallery').closest('details').open=false;});b.dataset.key=w.id;b.setAttribute('aria-label',worldLabel(w));if(w.id==='auto'){const x=document.createElement('span');x.className='random-world';x.textContent='✦';b.append(x);}else{const img=document.createElement('img');img.src=worldImage(w.id);img.alt='';img.loading='lazy';img.width=120;img.height=80;img.onerror=()=>{img.hidden=true;b.classList.add('missing-preview');};b.append(img);}const label=document.createElement('span');label.textContent=worldLabel(w);b.append(label);return b;}));worldSelection();renderWorldReference();}
$('mode').onchange=syncFamilies;$('family').onchange=worldSelection;$('population').onchange=()=>{$('group').disabled=$('population').value==='none';};$('complexity').oninput=()=>{$('complexityValue').value=$('complexity').value+'%';};
$('generate').onclick=()=>action(()=>{const seed=$('keepSeed').checked?Number($('seed').value):randomSeed();const population=$('population').value;const counts=Object.fromEntries(TYPES.map(t=>[t,idea.director.slots.filter(s=>s.type===t).length]));const scene=generateScene(data,{sceneType:$('mode').value,family:$('family').value,population,counts,group:population==='none'?'none':$('group').value,complexity:Number($('complexity').value),seed});idea=fromGenerated(idea,scene,population==='manual');$('seed').value=scene.seed;active=idea.director.slots.some(s=>s.id===active)?active:idea.director.slots[0]?.id??null;render();});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(compileIdea(idea));$('feedback').textContent='Idea contribution copied.';}catch{$('prompt').focus();$('prompt').select();$('feedback').textContent='Clipboard unavailable: text selected.';}};
$('save').onclick=()=>action(()=>{const url=URL.createObjectURL(new Blob([serializeIdea(idea)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='endy-idea-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('feedback').textContent='Native Idea draft saved.';});
$('load').onclick=()=>$('file').click();$('file').onchange=async()=>{try{const file=$('file').files[0];if(!file)return;if(file.size>500000)throw Error('Draft too large');const next=parseIdea(await file.text());idea=next;active=idea.director.slots[0]?.id??null;render();notify('');$('feedback').textContent='Native Idea draft restored.';}catch(e){notify(e.message);}finally{$('file').value='';}};
buildPresets();for(const section of document.querySelectorAll('.preset-section'))section.addEventListener('toggle',()=>{if(section.open)for(const other of document.querySelectorAll('.preset-section'))if(other!==section)other.open=false;});render();
try{data=await loadData();for(const t of data.scenes)$('mode').append(new Option(t.label,t.id));for(const g of data.groups)$('group').append(new Option(g.label,g.id));syncFamilies();$('generate').disabled=false;$('status').textContent='Ready · '+VERSION;}catch(e){$('status').textContent='Visual Director ready';notify('Narrative libraries unavailable: '+e.message);}

/* One native text service, two independent user-facing operations. */
let aiOwner=null,aiStatus=()=>{};
let sharedProvider;
try{sharedProvider=createRuntimeProvider({onStatus:s=>aiStatus(s)});}
catch{sharedProvider={available:false,cancel:()=>{},generate:()=>Promise.reject(Error('Invalid provider configuration.'))};}
function textService(owner,onStatus){
 return {
  available:sharedProvider.available,kind:sharedProvider.kind,
  generate(instruction,max){
   if(aiOwner)return Promise.reject(Error('Another AI request is running. Finish or cancel it first.'));
   aiOwner=owner;aiStatus=onStatus;
   enhanceRefresh();enrichRefresh();
   let request;
   try{request=sharedProvider.generate(instruction,max);}catch(e){request=Promise.reject(e);}
   return Promise.resolve(request).finally(()=>{
    if(aiOwner===owner){aiOwner=null;aiStatus=()=>{};enhanceRefresh();enrichRefresh();}
   });
  },
  cancel(){if(aiOwner===owner)sharedProvider.cancel();}
 };
}

function initEnrich(){
 const panel=$('enrichPanel'),status=$('enrichStatus'),result=$('enrichedPrompt');
 let busy=false,source=null,epoch=0;
 const provider=textService('enrich',s=>status.textContent=s);
 const current=()=>compileIdea(idea);
 function refresh(){
  let original='';try{original=current();}catch{}
  const stale=source!==null&&source!==original;
  if(stale&&busy){epoch++;busy=false;provider.cancel();}
  if(stale&&!panel.hidden)status.textContent='Original scene changed. Enrich again to refresh this result.';
  $('enrich').disabled=busy||aiOwner==='custom'||!original.trim();
  $('enrichCancel').hidden=!busy;
  $('copyEnriched').disabled=busy||stale||!result.value.trim();
  $('enrichOutput').hidden=!result.value.trim();
 }
 enrichRefresh=refresh;
 $('enrich').onclick=async()=>{
  panel.hidden=false;
  try{
   const nextSource=current(),instruction=buildEnrichInstruction(idea);
   if(!provider.available)throw Error('AI service unavailable. The original prompt is still available.');
   if(aiOwner)throw Error('Another AI request is running.');
   if(source!==nextSource)result.value='';
   source=nextSource;const attempt=++epoch;busy=true;refresh();
   try{
    const response=await provider.generate(instruction,1000);
    if(attempt!==epoch||current()!==source)return;
    result.value=response;status.textContent='Enriched result ready. Review before copying.';
   }catch(e){if(attempt===epoch)status.textContent=e.message;}
   finally{if(attempt===epoch){busy=false;refresh();}}
  }catch(e){status.textContent=e.message;refresh();}
 };
 $('enrichCancel').onclick=()=>{epoch++;provider.cancel();busy=false;status.textContent='Enrichment cancelled. Original retained.';refresh();};
 $('enrichDismiss').onclick=()=>{if(busy){epoch++;provider.cancel();busy=false;}panel.hidden=true;source=null;result.value='';status.textContent='';refresh();};
 result.addEventListener('input',refresh);
 $('copyEnriched').onclick=async()=>{
  if(busy||source!==current()||!result.value.trim())return;
  try{await navigator.clipboard.writeText(result.value);status.textContent='Enriched prompt copied.';}
  catch{result.focus();result.select();status.textContent='Clipboard unavailable: enriched text selected.';}
 };
 refresh();
}

/* Enhancement — independent text service; no shared Bridge. */
function initEnhance(){
 const panel=$('enhancePanel');if(!panel)return; // safe during a staggered deployment
 const scope=$('enhanceScope'),input=$('enhanceInput'),result=$('enhanceResult'),genre=$('enhanceGenre'),detail=$('enhanceDetail'),instruction=$('enhanceInstruction'),status=$('enhanceStatus');
 for(const s of ENHANCE_SCOPES)scope.append(new Option(s.label,s.id));
 for(const g of ENHANCE_GENRES)genre.append(new Option(g,g));
 for(const d of ENHANCE_DETAILS)detail.append(new Option(d,d));
 detail.value='Standard';
 let prepared=null,previous=null,busy=false,epoch=0;
 const provider=textService('custom',s=>status.textContent=s);
 $('enhanceProviderNote').textContent=provider.available?(provider.kind==='native'?'Native Perchance AI · generation stays in this page. Review the result before Apply.':'Perchance opens a small service window and returns the description here. Review it before Apply.'):'Manual generation remains available.';
 $('enhancePrepare').textContent=provider.available?'✦ Enhance':'✦ Prepare enhancement';
 const opts=()=>({scope:scope.value,input:input.value,genre:genre.value,detail:detail.value,subjectType:scope.value==='action'?idea.director.slots.find(s=>s.id===active)?.type:undefined});
 const signature=(x,id)=>JSON.stringify([x,id]);
 function refresh(){
   const selected=ENHANCE_SCOPES.find(s=>s.id===scope.value),isAction=selected?.target==='action';
   const current=opts(),targetId=isAction?active:null;
   if(busy&&prepared&&prepared.signature!==signature(current,targetId)){epoch++;provider.cancel('Selection changed.');busy=false;status.textContent='Selection changed. Generate again.';}
   const max=isAction?240:1000;result.maxLength=max;
   $('enhanceLength').textContent=result.value.length+' / '+max;
   $('enhancePrepare').disabled=busy||aiOwner==='enrich'||!input.value.trim()||(isAction&&!current.subjectType);
   $('enhanceRegenerate').disabled=$('enhancePrepare').disabled;
   $('enhanceCancel').hidden=!busy;
   $('enhanceApply').disabled=busy||!result.value.trim()||result.value.trim().length>max||!input.value.trim()||(isAction&&!current.subjectType)||!!(prepared&&prepared.signature!==signature(current,targetId));
   $('enhanceUndo').hidden=!previous;
   $('enhanceTarget').textContent=isAction?(active?'Selected subject: '+active:'Select a subject in the canvas first.'):'Only the selected creative scope is replaced.';
 }
 function invalidate(){
   epoch++;if(busy){provider.cancel('Options changed.');busy=false;}
   if(prepared){prepared=null;instruction.value='';$('enhanceTransfer').hidden=true;}
   // Prevent a result from a previous scope/input being applied by accident.
   if(result.value){result.value='';status.textContent='Options changed. Prepare or paste a new description.';}
   refresh();
 }
 async function prepare(variation){
   try{
     const x=opts(),id=scope.value==='action'?active:null;
     instruction.value=buildEnhanceInstruction(x,variation);
     prepared={signature:signature(x,id),id};
     $('enhanceTransfer').hidden=false;
     if(provider.available){
       $('enhanceDiagnostics').open=false;
       const attempt=++epoch;busy=true;refresh();
       try{const response=await provider.generate(instruction.value,scope.value==='action'?240:1000);if(attempt!==epoch||prepared?.signature!==signature(opts(),scope.value==='action'?active:null))return;result.value=response;status.textContent='Description ready. Review or edit it, then Apply.';}
       catch(e){if(attempt===epoch){status.textContent=e.message;$('enhanceDiagnostics').open=true;}}
       finally{if(attempt===epoch){busy=false;refresh();}}
       return;
     }
     $('enhanceDiagnostics').open=true;
     if(variation)result.value='';
     try{await navigator.clipboard.writeText(instruction.value);status.textContent='Instruction copied. Open Perchance, paste it into its instruction field, generate, and paste the English result below.';}
     catch{instruction.focus();instruction.select();status.textContent='Clipboard unavailable. The instruction is selected for manual copy.';}
     refresh();
   }catch(e){status.textContent=e.message;refresh();}
 }
 for(const el of [scope,genre,detail])el.addEventListener('change',invalidate);
 input.addEventListener('input',invalidate);
 result.addEventListener('input',refresh);
 $('enhancePrepare').onclick=()=>prepare(false);
 $('enhanceRegenerate').onclick=()=>prepare(true);
 $('enhanceCancel').onclick=()=>{epoch++;provider.cancel();busy=false;status.textContent='Generation cancelled. Existing description retained.';refresh();};
 $('enhanceCopyInstruction').onclick=async()=>{try{await navigator.clipboard.writeText(instruction.value);status.textContent='Instruction copied.';}catch{instruction.focus();instruction.select();status.textContent='Instruction selected.';}};
 $('enhanceApply').onclick=()=>{try{
   const x=opts(),id=scope.value==='action'?active:null;
   if(prepared&&prepared.signature!==signature(x,id))throw Error('The selected subject or options changed. Prepare again.');
   const next=applyEnhancedIdea(idea,x,result.value,id);
   previous={before:JSON.parse(JSON.stringify(idea)),afterSnapshot:JSON.stringify(next)};idea=next;render();status.textContent='Applied to current Idea. Check the prompt and canvas.';refresh();
 }catch(e){status.textContent=e.message;refresh();}};
 $('enhanceUndo').onclick=()=>{if(!previous)return;if(JSON.stringify(idea)!==previous.afterSnapshot){status.textContent='The scene was edited after Apply. Undo is unavailable to avoid losing newer changes.';previous=null;refresh();return;}idea=previous.before;previous=null;active=idea.director.slots.some(s=>s.id===active)?active:idea.director.slots[0]?.id??null;render();status.textContent='Previous scene restored.';refresh();};
 // Rendering may change the selected slot. Refresh only, never discard edits implicitly.
 panel.addEventListener('toggle',refresh);
 document.addEventListener('click',()=>{if(panel.open)refresh();});
 enhanceRefresh=refresh;
 refresh();
}
initEnhance();
initEnrich();
const runtimeLabel=document.getElementById('runtimeLabel');if(runtimeLabel)runtimeLabel.textContent=sharedProvider.kind==='native'?'Native Perchance · DEV':'Standalone · DEV';
