# ENDY Enhance — mobile service presentation (candidate)

Android smoke test reported successful text generation and return, with a temporary blank service page. This is a presentation-only alternative to diagnostic 3. The known working diagnostic script is preserved byte for byte, including exact origin checks, native AI calls and message handling. The original host document remains the rollback reference. This markup can improve the page only after Perchance loads the generator HTML; it cannot change the browser or Perchance wrapper's initial blank loading screen. No host publication, client changes or mobile rendering verification performed here.

## Lists

Keep the current Lists unchanged.

## HTML — replace only the host HTML with this block

~~~html
<style>
html,body{margin:0;min-height:100%;background:#101318;color:#e7eaf0;font:14px system-ui,sans-serif;color-scheme:dark}
#endyService{box-sizing:border-box;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center}
#endyService *{box-sizing:border-box}
#endyService .service-mark{width:42px;height:42px;display:grid;place-items:center;border:1px solid #d9b477;border-radius:12px;color:#d9b477;font-size:23px}
#endyService h2{font-size:20px;margin:12px 0 6px}
#endyService .service-caption{color:#a0aaba;font-size:12px;line-height:1.55;max-width:320px}
#hostState{color:#d9b477;min-height:22px;overflow-wrap:anywhere;max-width:420px}
#endyService details{margin-top:16px;width:min(100%,420px);text-align:left;color:#a0aaba;font-size:12px;overflow-wrap:anywhere}
#endyService summary{cursor:pointer;min-height:44px;display:flex;align-items:center;justify-content:center}
#endyService button{min-height:44px;border:1px solid #333b48;background:#1a1f27;color:#e7eaf0;border-radius:8px;padding:8px 14px}
#hostResult{white-space:pre-wrap;overflow-wrap:anywhere}
</style>
<div id="endyService">
  <div class="service-mark" aria-hidden="true">✦</div>
  <h2>ENDY · AI Text Service</h2>
  <p class="service-caption">Preparing your description.<br>This service window returns the text to Idea Studio and closes automatically on success.</p>
  <p id="hostState" role="status" aria-live="polite">Starting text service…</p>
  <details>
    <summary>Connection details / diagnostics</summary>
    <p>Origin: <span id="hostOrigin">—</span></p>
    <p>Context: <span id="hostFrame">—</span> · Opener: <span id="hostOpener">—</span> · Top opener: <span id="hostTopOpener">—</span></p>
    <p>AI: <span id="hostAI">—</span> · Requests: <span id="hostPings">0</span></p>
    <button id="hostTest" type="button">Test AI</button>
    <pre id="hostResult"></pre>
  </details>
</div>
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

## Acceptance

Save in Perchance. Test on desktop and Android from the existing Idea Studio DEV page. Verify the wait screen appears, result returns, popup closes on success, and diagnostics remain available on failure. If loading or messaging regresses, restore the original diagnostic 3 HTML from PERCHANCE_ENHANCE_HOST.md. No Bridge migration.
