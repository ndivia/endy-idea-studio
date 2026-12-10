// Experimental full Idea Studio mount. All code/assets come from the isolated DEV Pages deployment.
(async()=>{
 const BASE='https://ndivia.github.io/endy-idea-studio-dev/';
 const mount=document.getElementById('endyIdeaRoot');
 if(!mount)return;
 const fail=e=>{
  const msg=document.createElement('p');msg.textContent='Idea DEV could not load: '+(e?.message||e);
  mount.replaceChildren(msg);
  const a=document.createElement('a');a.href=BASE;a.textContent='Open standalone Idea DEV';mount.append(a);
 };
 try{
  if(!/(^|\.)perchance\.org$/i.test(location.hostname))throw Error('Native runtime must execute on Perchance.');
  if(window.endyIdeaRuntime?.kind!=='perchance-native'||typeof window.endyIdeaRuntime.generate!=='function')throw Error('Native AI adapter missing.');
  const r=await fetch(BASE+'index.html',{cache:'no-store'});
  if(!r.ok)throw Error('Unable to load Idea DEV: HTTP '+r.status);
  const doc=new DOMParser().parseFromString(await r.text(),'text/html');
  for(const s of ['header','.endy-navigation','main.visual-layout','#canvasPicker','footer'])if(!doc.body.querySelector(s))throw Error('Missing Studio shell: '+s);
  const entry=doc.querySelector('script[type="module"][src]');
  if(!entry)throw Error('Missing module entry.');
  const entryURL=new URL(entry.getAttribute('src'),BASE);
  if(!entryURL.href.startsWith(BASE))throw Error('Module entry outside DEV deployment.');
  const fragment=document.createDocumentFragment();
  for(const node of doc.body.children){
   if(node.tagName==='SCRIPT')continue;
   const clone=document.importNode(node,true);
   for(const s of clone.querySelectorAll('script'))s.remove();
   for(const el of [clone,...clone.querySelectorAll('[src],[href]')]){
    for(const attr of ['src','href'])if(el.hasAttribute(attr)){
     const value=el.getAttribute(attr);if(value&&!value.startsWith('#'))el.setAttribute(attr,new URL(value,BASE).href);
    }
   }
   fragment.append(clone);
  }
  for(const el of doc.head.querySelectorAll('link[rel="stylesheet"],style')){
   const clone=document.importNode(el,true);
   if(clone.tagName==='LINK')clone.href=new URL(el.getAttribute('href'),BASE).href;
   document.head.append(clone);
  }
  document.title='ENDY Idea Studio — Native DEV';document.documentElement.lang='en';
  if(!document.querySelector('meta[name="viewport"]')){
   const meta=document.createElement('meta');meta.name='viewport';meta.content='width=device-width, initial-scale=1';document.head.append(meta);
  }
  mount.replaceChildren(fragment);
  await import(entryURL.href);
 }catch(e){fail(e);}
})();
