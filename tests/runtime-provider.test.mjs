import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeProvider,createRuntimeProvider} from '../core/runtime-provider.js';
test('native adapter returns text and never opens a popup',async()=>{
 const p=createRuntimeProvider({runtime:{kind:'perchance-native',generate:async x=>x,ready:()=>true}});
 assert.equal(p.kind,'native');assert.equal(await p.generate('  harbor  ',1000),'harbor');
});
test('native not ready and invalid or oversized outputs',async()=>{
 await assert.rejects(createNativeProvider({native:async()=> 'x',ready:()=>false}).generate('x',1000),/not ready/);
 await assert.rejects(createNativeProvider({native:async()=> 'x'.repeat(241)}).generate('x',240),/oversized/);
 await assert.rejects(createNativeProvider({native:async()=> ''}).generate('x',1000),/Empty/);
 await assert.rejects(createNativeProvider({native:async()=> 'x'}).generate('x',2000),/Invalid/);
});
test('cancel discards late results and prevents overlap until native settles',async()=>{
 let finish;const p=createNativeProvider({native:()=>new Promise(r=>finish=r)});
 const req=p.generate('harbor',1000);
 p.cancel();await assert.rejects(req,/cancelled/);
 await assert.rejects(p.generate('new',1000),/still finishing/);
 finish('obsolete');await Promise.resolve();await Promise.resolve();await Promise.resolve();
 const next=p.generate('new',1000);finish('new harbor');assert.equal(await next,'new harbor');
});
test('timeout preserves same overlap protection',async()=>{
 let finish;const p=createNativeProvider({native:()=>new Promise(r=>finish=r),timeoutMs:5});
 await assert.rejects(p.generate('harbor',1000),/timed out/);
 await assert.rejects(p.generate('next',1000),/still finishing/);
 finish('late');await Promise.resolve();await Promise.resolve();await Promise.resolve();
});
test('native missing adapter never silently selects standalone',async()=>{
 const p=createRuntimeProvider({runtime:{kind:'perchance-native'}});
 assert.equal(p.kind,'native');assert.equal(p.available,false);
 await assert.rejects(p.generate('x',1000),/unavailable/);
});
