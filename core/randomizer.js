export function rng(seed) {
  let x = Number(seed) >>> 0;
  return () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const choose = (random, items) => { if (!items.length) throw new Error('No compatible entries'); return items[Math.floor(random()*items.length)]; };
export const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
export function weighted(random, entries) { const total = entries.reduce((n,[,w])=>n+w,0); if(total<=0) throw new Error('Invalid weights'); let x=random()*total; for(const [v,w] of entries){x-=w;if(x<0)return v;} return entries.at(-1)[0]; }
