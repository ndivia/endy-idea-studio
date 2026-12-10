export async function loadData(base = new URL('../', import.meta.url)) {
  const get = async path => { const res=await fetch(new URL(path,base)); if(!res.ok) throw new Error(`${path}: HTTP ${res.status}`); return res.json(); };
  const manifest=await get('manifest.json');
  if(manifest.schemaVersion!==1) throw new Error('Unsupported library schema');
  const entries=await Promise.all(Object.entries(manifest.libraries).map(async ([k,v])=>[k,await get(v)]));
  const data={...Object.fromEntries(entries),profiles:await get(manifest.profiles),manifest};
  validateData(data); return data;
}
export function validateData(d){
  for(const k of ['worlds','subjects','profiles','scenes','groups']){if(!Array.isArray(d[k])||!d[k].length)throw new Error(`Empty ${k}`); if(new Set(d[k].map(x=>x.id)).size!==d[k].length)throw new Error(`Duplicate ${k} id`);}
  for(const w of d.worlds){for(const k of ['terrain','water','foreground','background','landmarks','traces','tags'])if(!Array.isArray(w[k])||!w[k].length||w[k].some(v=>v===null?k!=='water':typeof v!=='string'||!v))throw new Error(`Invalid ${w.id}.${k}`);if(!w.geography||!w.genre)throw new Error(`Invalid world ${w.id}`);}
  for(const s of d.subjects)for(const k of ['genres','outfits','actions','tags'])if(!Array.isArray(s[k])||!s[k].length)throw new Error(`Invalid ${s.id}.${k}`);
  for(const k of ['times','weather','palettes'])if(!Array.isArray(d.visuals?.[k])||!d.visuals[k].length)throw new Error(`Invalid visuals.${k}`);
  for(const k of ['scene','landscape'])if(!d.visuals?.compositions?.[k]?.length)throw new Error(`Invalid compositions.${k}`);
  for(const t of d.scenes){if(!t.label||!Number.isInteger(t.min)||!Number.isInteger(t.max)||t.min<0||t.max>5||t.min>t.max||!t.worlds?.length||t.worlds.some(id=>!d.worlds.some(w=>w.id===id))||!t.frames?.length||t.frames.some(f=>!f.text||!f.aspectRatio||!Array.isArray(f.tags)))throw new Error('Invalid scene grammar '+t.id);}
  for(const g of d.groups)if(!g.label||!g.description||!g.worlds?.length||g.worlds.some(id=>!d.worlds.some(w=>w.id===id))||!g.scenes?.length||g.scenes.some(id=>!d.scenes.some(t=>t.id===id))||!Array.isArray(g.tags))throw Error('Invalid collective '+g.id);
  return d;
}
