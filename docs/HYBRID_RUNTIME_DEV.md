# Hybrid Runtime — experimental increment 1

Authorized by Master Architecture, 10 December 2026. Source of truth: the canonical repository's dev branch. Test deployment: existing separate endy-idea-studio-dev Pages repository, used only as a deployment mirror. Production main and existing Enhance host are unchanged. No new Bridge protocol or Card format. The full existing app is loaded in a native Perchance document, not embedded as an iframe. Native text calls use the imported ai-text-plugin in that document. No access to private endpoints or verifier, no external API emulation.

## Setup — new isolated Perchance generator

Create a new generator, suggested slug `endy-idea-native-dev`. Do NOT overwrite endy-idea-enhance-host.

### Lists

~~~perchance
title = ENDY Idea Studio Native DEV
ai = {import:ai-text-plugin}
~~~

### HTML

~~~html
<div id="endyIdeaRoot" role="status">Loading ENDY Idea Studio — Native DEV…</div>
<script>
window.endyIdeaRuntime = {
  kind: "perchance-native",
  ready() {
    return (typeof root !== "undefined" && typeof root.ai === "function") ||
           typeof ai === "function";
  },
  async generate(instruction) {
    let engine;
    if (typeof root !== "undefined" && typeof root.ai === "function") {
      engine = options => root.ai(options);
    } else if (typeof ai === "function") {
      engine = options => ai(options);
    } else {
      throw new Error("AI Text Plugin unavailable");
    }
    const response = await engine({instruction: () => instruction});
    if (response?.stopReason === "error") throw new Error("AI generation failed");
    const text = typeof response === "string" ? response : response?.generatedText ?? response?.text ?? "";
    if (typeof text !== "string" || !text.trim()) throw new Error("Empty AI response");
    return text.trim();
  }
};
</script>
<script src="https://ndivia.github.io/endy-idea-studio-dev/native/loader.js?v=hybrid1"></script>
~~~

Save and open the new generator. The canonical dev branch alone does not publish to Pages; the test mirror must contain the same commit snapshot before testing.

## Behavior

Both Custom Idea and Enrich Result use the same local runtime adapter. The creative instruction builders and scene engine are unchanged. Standalone retains its original transport. Native errors remain native, no automatic popup fallback. Cancellation discards the result locally; it does not claim to stop the underlying plugin. Until a cancelled/timed-out engine request settles, the native adapter refuses overlap. Output limits remain identical (240/1000 characters; 6000 instruction). No streaming implemented in increment 1.

## Comparative acceptance

Use the same seed, identical scene parameters, and same input. Test desktop and Android separately, cold and warm loads. Record page load to ready, Enhance and Enrich request durations, error rate and retries, whether a popup opens, subject editing, backdrop picker, copy, native draft save/open, user experience. Verify identical original compiled prompts and native draft structures. Test unavailable plugin, timeout, cancellation, delayed obsolete response, overlapping requests, original change during enrichment. Native browser storage belongs to its own origin; no migration is assumed. Perchance wrapper CSS, external asset/module loading, clipboard/download permissions, future Bridge origin negotiation and Card interoperability remain to be tested. No integrated Card or Send activation is authorized.

Status: implementation candidate; actual browser/Perchance and comparative measurements pending. Do not extend to other Studios until Master Architecture reviews the results.
