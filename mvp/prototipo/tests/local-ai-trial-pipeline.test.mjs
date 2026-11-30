import test from 'node:test';
import assert from 'node:assert/strict';
import { runClassification } from '../local-llm-pipeline.mjs';
import { getConfig } from '../local-llm-config.mjs';

const inputs = Array.from({ length: 5 }, (_, i) => ({ id: `row-${i}`, subjects: ['Your login code expires shortly'] }));
const engine = (fn) => ({ chat: { completions: { create: fn } } });
const response = () => ({ choices: [{ message: { content: '{"evidence":"account_access_or_profile","subject_indices":[0]}' } }] });

test('real-mail callbacks carry structured results and timing without retaining generations', async () => {
  const received = [];
  const output = await runClassification(engine(async () => response()), inputs.slice(0, 2), {
    config: getConfig('v9-compact'), includeDiagnostics: false,
    onRecord(record, detail) { received.push({ record, detail }); record.kind = 'newsletter'; }
  });
  assert.deepEqual(output.diagnostics, []);
  assert.equal(received.length, 2);
  assert.equal(output.results[0].kind, 'likely_account', 'callback gets a copy');
  for (const { detail } of received) {
    assert.deepEqual(Object.keys(detail).sort(), ['id', 'latencyMs', 'status']);
    assert.equal(typeof detail.latencyMs, 'number');
    assert.equal(detail.rawResponse, undefined);
  }
});

test('completed records survive a later repeated engine failure', async () => {
  let calls = 0;
  const received = [];
  const failed = engine(async () => { if (calls++ === 0) return response(); throw new Error('device lost'); });
  await assert.rejects(runClassification(failed, inputs, {
    includeDiagnostics: false, onRecord: (record) => received.push(record)
  }), /device lost/);
  assert.equal(calls, 4);
  assert.deepEqual(received.map((r) => r.modelOutputStatus), ['model_classified', 'engine_error', 'engine_error', 'engine_error']);
});

test('cancellation never becomes a valid unknown or processes the next sender', async () => {
  const controller = new AbortController(); let calls = 0; const received = [];
  await assert.rejects(runClassification(engine(async () => { calls++; return response(); }), inputs, {
    signal: controller.signal, onRecord: (record) => { received.push(record); controller.abort(); }
  }), { name: 'AbortError' });
  assert.equal(calls, 1);
  assert.equal(received.length, 1);
  assert.equal(received[0].kind, 'likely_account');
});

test('timeout/abort errors propagate immediately without a fabricated result', async () => {
  for (const name of ['TimeoutError', 'AbortError']) {
    let calls = 0; const received = [];
    await assert.rejects(runClassification(engine(async () => {
      calls++; const e = new Error('deadline'); e.name = name; throw e;
    }), inputs, { onRecord: (r) => received.push(r) }), { name });
    assert.equal(calls, 1); assert.equal(received.length, 0);
  }
});

test('a response arriving after cancellation cannot attach to a trial', async () => {
  const controller = new AbortController(); let complete;
  const received = [];
  const pending = runClassification(engine(() => new Promise((resolve) => { complete = resolve; })), inputs, {
    signal: controller.signal, onRecord: (r) => received.push(r)
  });
  controller.abort(); complete(response());
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(received.length, 0);
});
