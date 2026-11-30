import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { createManagedRuntime } from '../local-llm-runtime.mjs';
import { extractRuntime } from '../tools/setup-local-ai-runtime.mjs';
import { runClassification } from '../local-llm-pipeline.mjs';
import { getConfig } from '../local-llm-config.mjs';

const deferred = () => {
  let resolve, reject;
  const promise = new Promise((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
};
function fixture({ load, complete, prepare } = {}) {
  const workers = [], started = deferred(), loads = [];
  const runtime = createManagedRuntime({
    prepare: prepare || (() => {}),
    createWorker() {
      const worker = new EventTarget();
      worker.terminated = false;
      worker.terminate = () => { worker.terminated = true; };
      workers.push(worker);
      started.resolve(worker);
      return worker;
    },
    createEngine(worker, progress) {
      loads.push(worker);
      return load ? load(worker, progress) : { chat: { completions: { create: complete || (async () => 'ok') } } };
    }
  });
  return { runtime, workers, started, loads };
}
const request = (engine) => engine.chat.completions.create({ test: true });

test('cached worker is reused; ready event records load time separately', async () => {
  const { runtime, workers } = fixture();
  const progress = [];
  assert.equal(await runtime.run(request, { onProgress: (item) => progress.push(item) }), 'ok');
  assert.equal(await runtime.run(request, { onProgress: (item) => progress.push(item) }), 'ok');
  assert.equal(workers.length, 1);
  assert.equal(progress.length, 2);
  for (const item of progress) {
    assert.equal(item.phase, 'ready');
    assert.ok(Number.isFinite(item.loadMs) && item.loadMs >= 0);
  }
  runtime.dispose();
  assert.equal(workers[0].terminated, true);
});

test('abort before load does not create a worker; concurrent runs cannot share context', async () => {
  const controller = new AbortController(); controller.abort();
  const pending = deferred();
  const { runtime, workers, started } = fixture({ complete: () => pending.promise });
  await assert.rejects(runtime.run(request, { signal: controller.signal }), { name: 'AbortError' });
  assert.equal(workers.length, 0);
  const run = runtime.run(request);
  await started.promise;
  await assert.rejects(runtime.run(request), { name: 'BusyError' });
  pending.resolve('first');
  assert.equal(await run, 'first');
  runtime.dispose();
});

test('abort settles a hung initialization and cannot resurrect the late engine', async () => {
  const loading = deferred(), controller = new AbortController();
  let count = 0;
  const { runtime, workers, started } = fixture({ load: () => ++count === 1 ? loading.promise : { chat: { completions: { create: async () => 'fresh' } } } });
  const run = runtime.run(request, { signal: controller.signal });
  await started.promise;
  controller.abort();
  await assert.rejects(run, { name: 'AbortError' });
  assert.equal(workers[0].terminated, true);
  loading.resolve({ chat: { completions: { create: async () => 'stale' } } });
  assert.equal(await runtime.run(request), 'fresh');
  assert.equal(workers.length, 2);
  runtime.dispose();
});

test('load deadline releases caller even when the worker never replies', async () => {
  const { runtime, workers } = fixture({ load: () => new Promise(() => {}) });
  await assert.rejects(runtime.run(request, { loadTimeoutMs: 15 }), { name: 'TimeoutError', code: 'LOCAL_AI_LOAD_TIMEOUT' });
  assert.equal(workers[0].terminated, true);
});

test('late progress from a cancelled load cannot update the next session', async () => {
  let progress;
  const updates = [], controller = new AbortController();
  const { runtime, started } = fixture({ load: (worker, notify) => { progress = notify; return new Promise(() => {}); } });
  const run = runtime.run(request, { signal: controller.signal, onProgress: (item) => updates.push(item) });
  await started.promise;
  progress({ phase: 'download', percent: 5 });
  controller.abort();
  await assert.rejects(run, { name: 'AbortError' });
  progress({ phase: 'download', percent: 100 });
  assert.deepEqual(updates, [{ phase: 'download', percent: 5 }]);
});

test('an idle worker error evicts the cached engine before the next request', async () => {
  const { runtime, workers } = fixture();
  await runtime.run(request);
  workers[0].dispatchEvent(new Event('error'));
  assert.equal(workers[0].terminated, true);
  assert.equal(await runtime.run(request), 'ok');
  assert.equal(workers.length, 2);
  runtime.dispose();
});

test('request deadline, cancellation and dispose settle hung RPCs and terminate worker', async () => {
  for (const reason of ['deadline', 'cancel', 'dispose']) {
    const requestStarted = deferred(), controller = new AbortController();
    const { runtime, workers } = fixture({ complete: () => { requestStarted.resolve(); return new Promise(() => {}); } });
    const run = runtime.run(request, { signal: controller.signal, requestTimeoutMs: reason === 'deadline' ? 15 : 1000 });
    await requestStarted.promise;
    if (reason === 'cancel') controller.abort();
    if (reason === 'dispose') runtime.dispose();
    await assert.rejects(run, { name: reason === 'deadline' ? 'TimeoutError' : 'AbortError' });
    assert.equal(workers[0].terminated, true);
  }
});

test('worker load/message failures settle pending work without leaking worker event text', async () => {
  for (const kind of ['error', 'messageerror']) {
    const { runtime, started } = fixture({ load: () => new Promise(() => {}) });
    const run = runtime.run(request);
    const worker = await started.promise;
    worker.dispatchEvent(new Event(kind));
    await assert.rejects(run, { name: 'WorkerError', message: 'LOCAL_AI_WORKER_FAILED' });
    assert.equal(worker.terminated, true);
  }
});

test('real pipeline retains completed structured rows when a later worker request is cancelled', async () => {
  const secondRequest = deferred(), controller = new AbortController(), records = [];
  let count = 0;
  const { runtime, workers } = fixture({ complete: async () => {
    if (++count === 1) return { choices: [{ message: { content: '{"evidence":"order_or_shipment","subject_indices":[0]}' } }] };
    secondRequest.resolve();
    return new Promise(() => {});
  } });
  const companies = [1, 2].map((id) => ({ id: String(id), subjects: ['Your parcel has left the warehouse'] }));
  const pending = runtime.run((engine, signal) => runClassification(engine, companies, {
    config: getConfig('v9-compact'), signal, includeDiagnostics: false,
    onRecord: (record, diagnostic) => records.push({ record, diagnostic })
  }), { signal: controller.signal });
  await secondRequest.promise;
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(records.length, 1);
  assert.equal(records[0].record.id, '1');
  assert.equal(records[0].record.kind, 'purchase');
  assert.deepEqual(Object.keys(records[0].diagnostic).sort(), ['id', 'latencyMs', 'status']);
  assert.equal(workers[0].terminated, true);
});

test('real pipeline reports the third engine failure before aborting the run', async () => {
  const records = [];
  const { runtime, workers } = fixture({ complete: async () => { throw new Error('private engine exception'); } });
  const companies = [1, 2, 3, 4].map((id) => ({ id: String(id), subjects: ['Your parcel has left the warehouse'] }));
  await assert.rejects(runtime.run((engine, signal) => runClassification(engine, companies, {
    config: getConfig('v9-compact'), signal, includeDiagnostics: false,
    onRecord: (record, diagnostic) => records.push({ record, diagnostic })
  })), /private engine exception/);
  assert.deepEqual(records.map(({ record }) => record.modelOutputStatus), ['engine_error', 'engine_error', 'engine_error']);
  assert.ok(!JSON.stringify(records).includes('private engine exception'));
  assert.ok(!JSON.stringify(records).includes('rawResponse'));
  assert.equal(workers[0].terminated, true);
});

function tarEntry(name, data) {
  const bytes = Buffer.from(data), header = Buffer.alloc(512);
  header.write(name, 0, 100, 'utf8');
  header.write(`${bytes.length.toString(8).padStart(11, '0')}\0`, 124, 12, 'ascii');
  header.fill(32, 148, 156); header[156] = 48;
  header.write('ustar\0', 257, 6, 'ascii');
  const sum = header.reduce((a, b) => a + b, 0);
  header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');
  return Buffer.concat([header, bytes, Buffer.alloc((512 - bytes.length % 512) % 512)]);
}
const sha = (data, algorithm = 'sha256', encoding = 'hex') => createHash(algorithm).update(data).digest(encoding);
function archiveFixture() {
  const data = Buffer.from('export const fictionalRuntime = true;');
  const archive = gzipSync(Buffer.concat([
    tarEntry('../../never-extract-this', 'unrelated'), tarEntry('package/lib/index.js', data), Buffer.alloc(1024)
  ]));
  return { archive, manifest: { integrity: `sha512-${sha(archive, 'sha512', 'base64')}`, files: [{ source: 'package/lib/index.js', destination: 'runtime.mjs', bytes: data.length, sha256: sha(data) }] } };
}

test('installer extracts only pinned named bytes, never arbitrary archive paths', () => {
  const { archive, manifest } = archiveFixture();
  const files = extractRuntime(archive, manifest);
  assert.equal(files.length, 1);
  assert.equal(files[0].destination, 'runtime.mjs');
  assert.equal(files[0].data.toString(), 'export const fictionalRuntime = true;');
});

test('installer refuses altered archive, file bytes or missing bundle', () => {
  const { archive, manifest } = archiveFixture();
  const corrupt = Buffer.from(archive); corrupt[15] ^= 1;
  assert.throws(() => extractRuntime(corrupt, manifest), /archive integrity mismatch/);
  assert.throws(() => extractRuntime(archive, { ...manifest, files: [{ ...manifest.files[0], sha256: '0'.repeat(64) }] }), /file integrity mismatch/);
  assert.throws(() => extractRuntime(archive, { ...manifest, files: [{ ...manifest.files[0], source: 'absent' }] }), /incomplete/);
});

test('browser and worker execute the same pinned local bundle, with no executable CDN fallback', async () => {
  const browser = await readFile(new URL('../local-llm.js', import.meta.url), 'utf8');
  const worker = await readFile(new URL('../local-llm-worker.js', import.meta.url), 'utf8');
  const lock = JSON.parse(await readFile(new URL('../tools/local-ai-runtime.lock.json', import.meta.url), 'utf8'));
  for (const source of [browser, worker]) {
    assert.match(source, new RegExp(`vendor/webllm-${lock.version.replaceAll('.', '\\.')}.mjs`));
    assert.doesNotMatch(source, /(?:import\s*\(|from\s*)[^\n]*https:\/\//);
  }
});
