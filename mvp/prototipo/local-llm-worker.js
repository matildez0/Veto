/* Pinned, self-hosted WebLLM. No executable CDN imports. */
import { WebWorkerMLCEngineHandler } from './vendor/webllm-0.2.89.mjs';

const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (event) => handler.onmessage(event);
