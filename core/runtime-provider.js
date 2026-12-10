// Runtime selection only. The standalone popup provider remains unchanged.
import {createEnhanceProvider} from './enhance-provider.js?v=diag3';
export function createNativeProvider({native,ready=()=>true,onStatus=()=>{},timeoutMs=120000}={}){
 let pending=null,inflight=false;
 const available=typeof native==='function';
 function cancel(){if(pending)pending(Error('Generation cancelled. The native engine may still be finishing.'));}
 function generate(instruction,max){
  if(!available)return Promise.reject(Error('Native AI adapter unavailable.'));
  if(inflight)return Promise.reject(Error('The previous native request is still finishing. Try again after it completes.'));
  if(typeof instruction!=='string'||!instruction.trim()||instruction.length>6000||![240,1000].includes(max))return Promise.reject(Error('Invalid enhancement request.'));
  try{if(!ready())return Promise.reject(Error('Perchance AI plugin is not ready. Retry when it is available.'));}catch(e){return Promise.reject(e);}
  inflight=true;
  return new Promise((resolve,reject)=>{
   let settled=false,timer=null;
   const finish=(error,value)=>{
    if(settled)return;settled=true;clearTimeout(timer);pending=null;
    if(error)reject(error);else resolve(value);
   };
   pending=finish;
   timer=setTimeout(()=>finish(Error('Native generation timed out. The original prompt remains unchanged.')),timeoutMs);
   onStatus('Generating with native Perchance AI…');
   let request;
   try{request=native(instruction);}catch(e){request=Promise.reject(e);}
   Promise.resolve(request).then(value=>{
    const result=typeof value==='string'?value.trim():'';
    if(!result||result.length>max){finish(Error('Empty or oversized response. Existing description retained.'));return;}
    finish(null,result);
   },e=>finish(Error('Perchance: '+(e?.message||'Generation unsuccessful.')))).finally(()=>{inflight=false;});
  });
 }
 return {kind:'native',available,generate,cancel};
}
export function createRuntimeProvider({runtime=globalThis.endyIdeaRuntime,onStatus=()=>{},timeoutMs=120000}={}){
 if(runtime?.kind==='perchance-native'){
  // Explicit native host: never fall back to a popup silently.
  return createNativeProvider({native:runtime.generate,ready:runtime.ready,onStatus,timeoutMs});
 }
 return {...createEnhanceProvider({onStatus,timeoutMs}),kind:'standalone'};
}
