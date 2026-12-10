# ENDY Enhance — diagnostic 3

GitHub remains the only workspace. The service popup may contain a Perchance wrapper and a child generator frame. The client sends readiness probes to the popup and up to 16 direct child frames using the single configured exact origin. A valid reply must come from that origin and the opened popup or its descendant, with the active request ID. Creative text is sent only to the validated responding window. No origin wildcard. If top opener is unavailable, stop and inspect rather than bypass browser restrictions. Failed popup remains open.

## Lists

~~~perchance
title = ENDY Idea Enhance Host
ai = {import:ai-text-plugin}
~~~

## HTML — copy ONLY this block

~~~html
<div style="font:14px system-ui;padding:12px;overflow-wrap:anywhere"><h3>ENDY Text Service — diagnostic 3</h3><p id="hostState">HTML loaded</p><p>Origin: <span id="hostOrigin">—</span></p><p>Context: <span id="hostFrame">—</span> · Opener: <span id="hostOpener">—</span> · Top opener: <span id="hostTopOpener">—</span></p><p>AI: <span id="hostAI">—</span> · Requests: <span id="hostPings">0</span></p><button id="hostTest" type="button">Test AI</button><pre id="hostResult" style="white-space:pre-wrap"></pre></div>
<script>
(() => {
 const ORIGIN="https://ndivia.github.io", PROTOCOL="endy.enhance/1";
 const get=id=>document.getElementById(id);
 let busy=false,pings=0;
 function opener(){try{return window.opener||window.top.opener||null;}catch{return window.opener||null;}}
 function engine(){
  if(typeof root!=="undefined"&&typeof root.ai==="function")return options=>root.ai(options);
  if(typeof ai==="function")return options=>ai(options);
  return null;
 }
 function check(){
  get("hostOrigin").textContent=location.origin;
  get("hostFrame").textContent=window.top===window?"TOP":"FRAME";
  get("hostOpener").textContent=window.opener?"YES":"NO";
  get("hostTopOpener").textContent=opener()?"YES":"NO";
  get("hostAI").textContent=engine()?"READY":"WAITING";
 }
 async function generate(instruction){
  const f=engine();if(!f)throw Error("AI plugin unavailable");
  const r=await f({instruction:()=>instruction});
  if(r?.stopReason==="error")throw Error("AI generation failed");
  const text=typeof r==="string"?r:r?.generatedText??r?.text??"";
  if(typeof text!=="string"||!text.trim())throw Error("Empty response");
  return text.trim();
 }
 function send(target,type,id,extra={}){target.postMessage({protocol:PROTOCOL,type,id,...extra},ORIGIN);}
 get("hostState").textContent="JavaScript running";
 window.addEventListener("message",async e=>{
  const d=e.data,target=opener();
  if(!target||e.source!==target||e.origin!==ORIGIN||!d||d.protocol!==PROTOCOL||typeof d.id!=="string"||!/^[a-f0-9-]{36}$/i.test(d.id))return;
  if(d.type==="ping"){
   get("hostPings").textContent=++pings;
   check();if(!busy)get("hostState").textContent="Idea Studio connected";
   send(target,"boot",d.id);if(engine()&&!busy)send(target,"ready",d.id);return;
  }
  if(d.type!=="generate")return;
  if(busy||typeof d.instruction!=="string"||!d.instruction.trim()||d.instruction.length>6000||![240,1000].includes(d.max)){send(target,"error",d.id);return;}
  busy=true;get("hostState").textContent="Generating…";
  try{
   const text=await generate(d.instruction);
   get("hostResult").textContent=text;
   if(text.length>d.max)throw Error("Response too long");
   get("hostState").textContent="Returning description";send(target,"result",d.id,{text});
  }catch(e){get("hostState").textContent="Error: "+e.message;send(target,"error",d.id);}finally{busy=false;}
 });
 get("hostTest").onclick=async()=>{if(busy)return;busy=true;get("hostState").textContent="Testing AI…";try{get("hostResult").textContent=await generate("Describe a coastal harbor in 40 English words, visual details only.");get("hostState").textContent="Native AI test completed";}catch(e){get("hostState").textContent="Error: "+e.message;}finally{busy=false;}};
 check();setInterval(check,500);
})();
</script>
~~~

## Test

Save and reload the generator. Check the heading says diagnostic 3. Open https://ndivia.github.io/endy-idea-studio/?diag=3 then Enhance. Client status must initially show diagnostic 3. If failure persists report Origin, Context, Opener, Top opener, AI and Requests. Test browser behavior before declaring integration ready.
