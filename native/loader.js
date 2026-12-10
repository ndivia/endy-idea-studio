// ENDY Idea Studio — native Perchance entry point.
// UI, styles, assets and modules remain in the DEV GitHub repository.
(async()=>{
 const BASE='https://ndivia.github.io/endy-idea-studio/';
 const mount=document.getElementById('endyIdeaRoot');
 if(!mount)return;
 try{
  if(typeof window.endyIdeaNativeAI!=='function')throw Error('Native AI adapter missing.');
  const r=await fetch(BASE+'index.html',{cache:'no-store'});
  if(!r.ok)throw Error('Unable to load Idea Studio: HTTP '+r.status);
  const doc=new DOMParser().parseFromString(await r.text(),'text/html');
  const required=['header','.endy-navigation','main.visual-layout','footer'];
  for(const s of required)if(!doc.body.querySelector(s))throw Error('Missing Studio shell: '+s);
  const fragment=document.createDocumentFragment();
  for(const node of doc.body.children){
   if(node.tagName==='SCRIPT')continue;
   const clone=document.importNode(node,true);
   for(const el of clone.querySelectorAll('[src],[href]')){
    for(const attr of ['src','href'])if(el.hasAttribute(attr)){const value=el.getAttribute(attr);if(value&&!value.startsWith('#'))el.setAttribute(attr,new URL(value,BASE).href);}
   }
   fragment.append(clone);
  }
  // Retain Perchance's runtime; mount only the app shell in the existing document.
  for(const el of doc.head.querySelectorAll('link[rel="stylesheet"],style')){
   const clone=document.importNode(el,true);
   if(clone.tagName==='LINK')clone.href=new URL(el.getAttribute('href'),BASE).href;
   document.head.append(clone);
  }
  document.title=doc.title;
  document.documentElement.lang='en';
  if(!document.querySelector('meta[name="viewport"]')){const meta=document.createElement('meta');meta.name='viewport';meta.content='width=device-width, initial-scale=1';document.head.append(meta);}
  mount.replaceChildren(fragment);
  await import(BASE+'visual-app.js');
 }catch(e){
  const msg=document.createElement('p');msg.textContent='Idea Studio could not load: '+(e?.message||e);
  mount.replaceChildren(msg);
  const link=document.createElement('a');link.href=BASE;link.textContent='Open standalone DEV';mount.append(link);
 }
})();
