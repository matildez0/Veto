# Pinned local AI runtime

From the repository root, with Node.js 22 or newer:

```bash
node mvp/prototipo/tools/setup-local-ai-runtime.mjs
node mvp/prototipo/tools/setup-local-ai-runtime.mjs --check
```

The installer downloads WebLLM **0.2.89** from its exact npm package URL. It
checks the SHA-512 package integrity value and the SHA-256/size of its already
self-contained browser module and licence against
`tools/local-ai-runtime.lock.json`. It executes no package install scripts and
installs no npm dependencies. Existing matching files need no download.

Both the browser adapter and its worker import `webllm-0.2.89.mjs` from this
directory. There is no executable runtime-CDN fallback. Keep the licence beside
the bundle when distributing the generated assets. These two generated files
are ignored by Git; run setup on a new checkout before opening any AI test page.

This changes where the AI JavaScript comes from. It does not isolate the whole
Veto page or audit its existing Google/Supabase/UI dependencies. The worker
still downloads public model weights, configuration, tokenizer and model WASM
from the model catalogue's hosts and uses browser caches. Email metadata is
used for local inference; model downloads are not an inference API.

`local-llm-runtime.mjs` bounds model initialization to 15 minutes and each model
request to 60 seconds by default. Callers may pass positive `loadTimeoutMs` and
`requestTimeoutMs`, an `AbortSignal`, and an `onRecord` callback. Cancellation,
timeout and worker errors terminate the worker and settle the caller even when
WebLLM's RPC does not reply. A later retry creates a new worker. Only one
classification operation may run at a time.

After any runtime change, run the browser regression tests again: passing Node
tests or verifying the bundle digest does not execute WebGPU or validate model
accuracy on the user's GPU.
