/** Browser-independent lifecycle around one worker and one inference operation.
 * A terminated worker can leave its RPC promises pending forever. Cancellation,
 * deadlines and worker failures therefore settle our own promises immediately;
 * late RPC completions cannot revive the discarded engine.
 */
export const DEFAULT_LOAD_TIMEOUT_MS = 15 * 60 * 1000;
export const DEFAULT_REQUEST_TIMEOUT_MS = 60 * 1000;

export function runtimeError(name, code) {
  const error = new Error(code);
  error.name = name;
  error.code = code;
  return error;
}

function limit(value, fallback) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function abortError() { return runtimeError('AbortError', 'LOCAL_AI_CANCELLED'); }

function raceAbort(task, signal) {
  if (signal.aborted) return Promise.reject(signal.reason || abortError());
  return new Promise((resolve, reject) => {
    const aborted = () => reject(signal.reason || abortError());
    signal.addEventListener('abort', aborted, { once: true });
    Promise.resolve().then(() => {
      if (signal.aborted) throw signal.reason || abortError();
      return task();
    }).then(resolve, reject).finally(() => signal.removeEventListener('abort', aborted));
  });
}

export function createManagedRuntime({ prepare, createWorker, createEngine, now = () => performance.now() }) {
  let engine = null;
  let worker = null;
  let active = null;
  let generation = 0;
  let removeWorkerListeners = () => {};

  function discard() {
    generation += 1;
    removeWorkerListeners();
    removeWorkerListeners = () => {};
    const previousWorker = worker;
    worker = null;
    engine = null;
    try { previousWorker?.terminate(); } catch { /* Already terminated. */ }
  }

  function stop(operation, error) {
    if (operation.controller.signal.aborted) return;
    operation.controller.abort(error);
    discard();
  }

  async function phase(operation, task, timeoutMs, code) {
    const timer = setTimeout(() => stop(operation, runtimeError('TimeoutError', code)), timeoutMs);
    try { return await raceAbort(task, operation.controller.signal); }
    finally { clearTimeout(timer); }
  }

  async function run(callback, options = {}) {
    if (options.signal?.aborted) throw abortError();
    if (active) throw runtimeError('BusyError', 'LOCAL_AI_BUSY');
    const operation = { controller: new AbortController() };
    active = operation;
    const externalAbort = () => stop(operation, abortError());
    options.signal?.addEventListener('abort', externalAbort, { once: true });
    const signal = operation.controller.signal;
    try {
      return await raceAbort(async () => {
        const start = now();
        if (!engine) {
          const currentGeneration = generation;
          engine = await phase(operation, async () => {
            await prepare();
            if (signal.aborted) throw signal.reason;
            const currentWorker = createWorker();
            worker = currentWorker;
            const failed = () => {
              if (worker !== currentWorker) return;
              if (active) stop(active, runtimeError('WorkerError', 'LOCAL_AI_WORKER_FAILED'));
              else discard();
            };
            currentWorker.addEventListener('error', failed);
            currentWorker.addEventListener('messageerror', failed);
            removeWorkerListeners = () => {
              currentWorker.removeEventListener('error', failed);
              currentWorker.removeEventListener('messageerror', failed);
            };
            const loaded = await createEngine(currentWorker, (report) => {
              if (!signal.aborted && active === operation) options.onProgress?.(report);
            });
            if (signal.aborted || generation !== currentGeneration) throw signal.reason || abortError();
            return loaded;
          }, limit(options.loadTimeoutMs, DEFAULT_LOAD_TIMEOUT_MS), 'LOCAL_AI_LOAD_TIMEOUT');
        }
        if (signal.aborted) throw signal.reason;
        options.onProgress?.({ phase: 'ready', loadMs: Math.max(0, Math.round(now() - start)) });
        const currentEngine = engine;
        const guardedEngine = {
          chat: { completions: {
            create: (request) => phase(operation,
              () => currentEngine.chat.completions.create(request),
              limit(options.requestTimeoutMs, DEFAULT_REQUEST_TIMEOUT_MS),
              'LOCAL_AI_REQUEST_TIMEOUT')
          } }
        };
        return callback(guardedEngine, signal);
      }, signal);
    } catch (error) {
      discard();
      throw error;
    } finally {
      options.signal?.removeEventListener('abort', externalAbort);
      if (active === operation) active = null;
    }
  }

  function dispose() {
    if (active) stop(active, runtimeError('AbortError', 'LOCAL_AI_DISPOSED'));
    else discard();
  }

  return Object.freeze({ run, dispose });
}
