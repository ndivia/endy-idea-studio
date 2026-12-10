// ENDY Idea Studio — isolated foundation prototype. No DOM or network dependencies.
export const VERSION = '0.2.0-alpha.5';
export const SCHEMA_VERSION = 2; // local scene schema, NOT shared bridge protocol
const copy = value => JSON.parse(JSON.stringify(value));
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const uint = value => Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
const idPattern = /^subject_[0-9]+$/;
const forbidden = new Set(['__proto__', 'prototype', 'constructor']);

// Adapter for the stable v0.1.0 scene format; preserve original descriptive fields.
export function migrateLegacyScene(old, libraryVersion) {
  if (!object(old) || old.schemaVersion !== 1 || !Array.isArray(old.subjects) || !object(old.world) || !uint(old.seed)) throw new Error('Invalid v0.1 scene');
  const scene = {
    schemaVersion: SCHEMA_VERSION, engineVersion: VERSION,
    provenance: { seed: old.seed, sourceEngineVersion: old.engineVersion, libraryVersion: libraryVersion ?? null, settings: copy(old.settings ?? {}) },
    scene: {
      type: old.sceneType ?? (old.structure === 'landscape' ? 'landscape' : 'scene'), genre: old.world.genre, family: old.world.id,
      environment: copy(old.world), composition: copy(old.composition ?? {}), atmosphere: copy(old.atmosphere ?? {}),
      direction: copy(old.direction ?? null), relationships: copy(old.relationships ?? []), collective: copy(old.group ?? null), narrative: copy(old.narrative ?? {})
    },
    subjects: old.subjects.map((s, i) => ({
      id: s.instanceId ?? `subject_${String(i+1).padStart(2,'0')}`, archetypeId: s.id, type: s.type, role: s.label,
      character: { referenceId: null, attributes: {} },
      outfit: { family: null, attributes: {}, fallback: s.appearance ?? null },
      action: s.action ?? null, position: s.position ?? null, pose: null, expression: null,
      tags: copy(s.tags ?? [])
    })),
    nextSubjectNumber: old.subjects.length + 1, controls: Object.fromEntries(Object.entries(old.granular??{}).map(([path,c])=>['scene.'+path.replace(/^world\./,'environment.'),{mode:c.mode,locked:c.locked}])), notes: copy(old.notes ?? [])
  };
  validateScene(scene);
  return scene;
}

export function validateScene(doc) {
  if (!object(doc) || doc.schemaVersion !== SCHEMA_VERSION || !object(doc.scene) || !Array.isArray(doc.subjects) || !object(doc.controls) || !uint(doc.provenance?.seed)) throw new Error('Invalid scene schema');
  if (typeof doc.scene.type !== 'string' || typeof doc.scene.family !== 'string') throw new Error('Missing scene type/family');
  if (!Array.isArray(doc.scene.relationships)) throw new Error('Missing relationships');
  const ids = new Set();
  for (const s of doc.subjects) {
    if (!object(s) || !idPattern.test(s.id) || ids.has(s.id) || !object(s.character) || !object(s.outfit)) throw new Error('Invalid or duplicate subject ID');
    ids.add(s.id);
  }
  if (!Number.isSafeInteger(doc.nextSubjectNumber) || doc.nextSubjectNumber < 1 || [...ids].some(id => Number(id.slice(8)) >= doc.nextSubjectNumber)) throw new Error('Invalid subject sequence');
  for (const rel of doc.scene.relationships) {
    if (!object(rel) || !Array.isArray(rel.subjectIds) || rel.subjectIds.length < 2 || new Set(rel.subjectIds).size !== rel.subjectIds.length || !rel.subjectIds.every(id=>ids.has(id))) throw new Error('Relationship points to absent subject');
  }
  for (const [path, control] of Object.entries(doc.controls)) {
    if (!object(control) || !['random','select','custom','off'].includes(control.mode) || typeof control.locked !== 'boolean') throw new Error('Invalid control');
    resolve(doc, path);
  }
  return doc;
}

// Field paths use stable subject IDs rather than array indexes.
function resolve(doc, path) {
  const parts = path.split('.');
  if (parts.some(p => !p || forbidden.has(p))) throw new Error('Invalid field path');
  let root;
  if (parts[0] === 'scene') { root = doc.scene; parts.shift(); }
  else if (parts[0] === 'subjects') {
    parts.shift(); const id = parts.shift(); root = doc.subjects.find(s=>s.id===id);
    if (!root || !['role','action','position','pose','expression'].includes(parts[0])) throw new Error('Not an Idea-owned subject attribute');
  } else throw new Error('Not an Idea-owned field');
  if (!parts.length || parts.some(p=>['id','type','family','genre','relationships','tags','archetypeId'].includes(p))) throw new Error('Structural field requires dedicated operation');
  let owner = root;
  for (const part of parts.slice(0,-1)) { if (!object(owner) || !Object.hasOwn(owner,part)) throw new Error('Unknown field'); owner = owner[part]; }
  const key = parts.at(-1);
  if (!object(owner) || !Object.hasOwn(owner,key) || (owner[key] !== null && typeof owner[key] !== 'string')) throw new Error('Unknown or non-text field');
  return {owner,key};
}

// Explicit controls never silently disappear. Edits are immutable.
export function setControl(doc, path, mode, {value, locked=false}={}) {
  validateScene(doc);
  if (!['random','select','custom','off'].includes(mode)) throw new Error('Invalid mode');
  if (['select','custom'].includes(mode) && (typeof value !== 'string' || !value.trim())) throw new Error('Explicit text is required');
  if (mode==='off' && !/\.(landmark|water|foreground|background|trace|interaction|pose|expression|palette|weather)$/.test(path)) throw new Error('Field is not optional');
  const next=copy(doc), {owner,key}=resolve(next,path);
  if (mode==='off') owner[key]=null;
  else if (mode!=='random') owner[key]=value;
  next.controls[path]={mode,locked: Boolean(locked)};
  return validateScene(next);
}

// Stable per-field deterministic streams, independent from iteration order.
export function fieldRandom(seed, key) {
  if (!uint(seed) || typeof key !== 'string') throw new Error('Invalid random stream');
  let h=(2166136261 ^ seed) >>> 0;
  for (let i=0;i<key.length;i++) {h ^= key.charCodeAt(i); h=Math.imul(h,16777619)>>>0;}
  return () => { h=(h+0x6D2B79F5)>>>0; let t=h; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
}

// Candidates must come from the selected family/context. A supplied predicate is mandatory.
// A conflict leaves the entire original draft untouched; caller can request a user decision.
export function rerollField(doc,path,candidates,{seed=doc.provenance.seed,isCompatible}={}) {
  validateScene(doc); const current=resolve(doc,path); const control=doc.controls[path] ?? {mode:'random',locked:false};
  if (typeof isCompatible !== 'function' || !Array.isArray(candidates)) throw new Error('A compatibility predicate and candidates are required');
  if (control.mode==='off') return {status:'preserved',scene:doc};
  if (control.locked || control.mode!=='random') return isCompatible(current.owner[current.key],doc) ? {status:'preserved',scene:doc} : {status:'conflict',scene:doc,path,reason:'Explicit or locked value is incompatible'};
  const pool=candidates.filter(v=>typeof v==='string' && v.trim() && isCompatible(v,doc));
  if (!pool.length) return {status:'conflict',scene:doc,path,reason:'No compatible candidates'};
  const next=copy(doc), field=resolve(next,path), r=fieldRandom(seed,path);
  field.owner[field.key]=pool[Math.floor(r()*pool.length)];
  next.provenance.seed=seed;
  return {status:'updated',scene:validateScene(next)};
}

// Allocate without reusing IDs when a subject is removed, within a draft.
export function addSubject(doc, {type,role,archetypeId=null}={}) {
  validateScene(doc);
  if (doc.scene.type==='landscape') return {status:'conflict',scene:doc,reason:'Change scene type explicitly before adding a subject'};
  if (typeof type!=='string' || !type.trim() || typeof role!=='string' || !role.trim()) throw new Error('Subject type and role are required');
  const next=copy(doc), id=`subject_${String(next.nextSubjectNumber++).padStart(2,'0')}`;
  next.subjects.push({id,type,role,archetypeId,character:{referenceId:null,attributes:{}},outfit:{family:null,attributes:{},fallback:null},action:null,position:null,pose:null,expression:null,tags:[]});
  return {status:'updated',scene:validateScene(next),id};
}

export function effectiveOutfit(subject) {
  const attrs=subject.outfit.attributes ?? {};
  return subject.outfit.referenceId || subject.outfit.family || Object.keys(attrs).length ? {attributes:copy(attrs),family:subject.outfit.family ?? null,referenceId:subject.outfit.referenceId ?? null} : {fallback:subject.outfit.fallback ?? null};
}

// Editor transaction: Cancel restores the original; Apply returns only the edited draft.
export function createEditor(initial) {
  validateScene(initial); let committed=copy(initial),draft=copy(initial);
  return { get:()=>copy(draft), edit(next){draft=copy(validateScene(next));}, cancel(){draft=copy(committed);return copy(draft);}, apply(){committed=copy(validateScene(draft));return copy(committed);} };
}

export function encodeState(doc) { return JSON.stringify(validateScene(doc)); }
export function decodeState(text) { return validateScene(JSON.parse(text)); }
