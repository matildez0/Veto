import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runClassification, finalizeModelOutput, MAX_CONSECUTIVE_ENGINE_ERRORS } from '../local-llm-pipeline.mjs';
import {
  CLASSIFIER_CONFIGS, DEFAULT_CONFIG_ID, getConfig, buildChatRequest, buildResponseSchema,
  PROMPT_LEGACY_V8, PROMPT_LEGACY_V8_SHA256, PROMPT_COMPACT_V9, FEW_SHOT_V9, PROMPT_SEMANTIC_V10
} from '../local-llm-config.mjs';
import { prepareCompanyClassificationInput, ALLOWED_EVIDENCE, RELIABILITY, sanitizeTextForModel } from '../local-llm-core.mjs';
import { canonicalJson, sha256Hex } from '../local-llm-hash.mjs';

/** A mock engine: returns canned text chosen by a function of the user message. */
function mockEngine(decide, log = []) {
  return { chat: { completions: { async create(request) {
    log.push(request);
    const value = await decide(request, log.length - 1);
    if (value instanceof Error) throw value;
    return { choices: [{ message: { content: value } }] };
  } } } };
}
const answer = (evidence, indices = []) => JSON.stringify({ evidence, subject_indices: indices });
const company = (extra = {}) => ({ id: 'c1', senderName: 'Acme', domain: 'acme.example', emailCount: 3, recentCount: 1, activitySpanDays: 20, subjects: ['Your login code expires shortly', 'Doors open at seven'], ...extra });

test('production default is the pre-audit baseline, byte-identical prompt', async () => {
  assert.equal(DEFAULT_CONFIG_ID, 'baseline-v8');
  assert.equal(await sha256Hex(PROMPT_LEGACY_V8), PROMPT_LEGACY_V8_SHA256);
  assert.equal(getConfig().system, PROMPT_LEGACY_V8);
  assert.throws(() => getConfig('nope'), /UNKNOWN_CLASSIFIER_CONFIG/);
});

test('baseline request reproduces the pre-audit request shape exactly', () => {
  const request = buildChatRequest(getConfig('baseline-v8'), prepareCompanyClassificationInput(company()));
  assert.equal(request.temperature, 0);
  assert.equal(request.top_p, 1);
  assert.equal(request.max_tokens, 120);
  assert.equal(request.enable_thinking, false, 'legacy top-level flag kept ONLY to reproduce old results');
  assert.equal(request.extra_body, undefined);
  assert.equal(request.seed, undefined);
  assert.equal(request.messages.length, 2);
  assert.equal(request.messages[0].role, 'system');
  assert.deepEqual(JSON.parse(request.messages[1].content).company.subjects, ['Your login code expires shortly', 'Doors open at seven']);
  assert.equal(request.response_format.type, 'json_object');
});

test('thinking is disabled where WebLLM 0.2.89 actually reads it (extra_body), not at top level', () => {
  for (const id of ['v8-thinking-fixed', 'v9-compact', 'v10-semantic']) {
    const request = buildChatRequest(getConfig(id), prepareCompanyClassificationInput(company()));
    assert.deepEqual(request.extra_body, { enable_thinking: false }, id);
    assert.equal(request.enable_thinking, undefined, id);
    assert.equal(request.temperature, 0);
    assert.ok(Number.isInteger(request.seed), `${id} must pin a seed`);
  }
});

test('v9 candidate numbers subjects explicitly and carries leak-checked few-shot turns', () => {
  const request = buildChatRequest(getConfig('v9-compact'), prepareCompanyClassificationInput(company()));
  assert.equal(request.messages.length, 1 + FEW_SHOT_V9.length * 2 + 1);
  const last = request.messages.at(-1).content;
  assert.match(last, /\[0\] Your login code expires shortly/);
  assert.match(last, /\[1\] Doors open at seven/);
  for (let i = 0; i < FEW_SHOT_V9.length; i += 1) {
    const assistant = request.messages[2 + i * 2];
    assert.equal(assistant.role, 'assistant');
    const parsed = JSON.parse(assistant.content);
    assert.ok(ALLOWED_EVIDENCE.includes(parsed.evidence));
  }
  assert.match(PROMPT_COMPACT_V9, /account, then order or payment, then newsletter/);
});

test('V10 changes only the system prompt compared with V9', async () => {
  const prepared = prepareCompanyClassificationInput(company());
  const v9 = buildChatRequest(getConfig('v9-compact'), prepared);
  const v10 = buildChatRequest(getConfig('v10-semantic'), prepared);
  assert.notEqual(v10.messages[0].content, v9.messages[0].content);
  assert.equal(v10.messages[0].content, PROMPT_SEMANTIC_V10);
  assert.equal(await sha256Hex(PROMPT_SEMANTIC_V10), 'b894a8b69a8923e6a88c0353d200504273ee79fb065d210f9242af3fe91a4dba');
  assert.deepEqual({ ...v10, messages: [v9.messages[0], ...v10.messages.slice(1)] }, v9);
  assert.equal(RELIABILITY.validatedForRealScans, false);
});

test('previous request configurations are unchanged from patch 05', async () => {
  const fixture = { senderName: 'Fixture', domain: 'fixture.example', emailCount: 4, recentCount: 2, activitySpanDays: 30, subjects: ['A neutral fixture subject', 'Another subject'] };
  const expected = {
    'baseline-v8': '6b9505e59dabe074cdf838d8eccac2c4c5c0a5087b7f943ac3bda6ea1f9a80c4',
    'v8-thinking-fixed': 'eae1971fe0df0ecbadfe88445f095c9acb0fe7d586e9f499ee4864d5c4339b65',
    'v9-compact': '0bd5fc4cdf0e31c7a71cf00475ecee280bffd6193782567635b2da2365c49b02'
  };
  for (const [id, hash] of Object.entries(expected)) {
    assert.equal(await sha256Hex(canonicalJson(buildChatRequest(getConfig(id), fixture))), hash, id);
  }
});

test('V10 uses the same parser and evidence guard as V9', async () => {
  const inputs = [company({ id: 'a' }), company({ id: 'b', subjects: ['Doors open at seven'] })];
  const log = [];
  const engine = mockEngine(() => answer('account_access_or_profile', [0]), log);
  const v9 = await runClassification(engine, inputs, { config: getConfig('v9-compact') });
  const v10 = await runClassification(engine, inputs, { config: getConfig('v10-semantic') });
  assert.deepEqual(v10.results, v9.results);
  assert.equal(v10.results[0].kind, 'likely_account');
  assert.equal(v10.results[1].kind, 'unknown');
  assert.equal(v10.results[1].modelKind, 'likely_account');
  assert.equal(log[2].messages[0].content, PROMPT_SEMANTIC_V10);
});

test('response schema is derived from ALLOWED_EVIDENCE (single source of truth)', () => {
  const schema = buildResponseSchema();
  assert.deepEqual(schema.properties.evidence.enum, [...ALLOWED_EVIDENCE]);
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required, ['evidence', 'subject_indices']);
});

test('privacy: no full address, phone, URL, ID, or local sender id reaches the model request', () => {
  const dirty = company({
    id: 'LOCAL-SECRET-ID',
    senderName: 'Rui Silva <rui.silva@private.example>',
    subjects: ['Liga +351 912 345 678 ou https://evil.example/x?token=abc', 'Para joao@pessoal.example, NIF 123456789, IBAN PT50 0002 0123 1234 5678 9015 4']
  });
  for (const id of Object.keys(CLASSIFIER_CONFIGS)) {
    const text = JSON.stringify(buildChatRequest(getConfig(id), prepareCompanyClassificationInput(dirty)));
    for (const leak of ['rui.silva@', 'joao@', '912 345 678', 'evil.example', 'token=abc', '123456789', 'PT50', 'LOCAL-SECRET-ID', 'pessoal.example']) {
      assert.equal(text.includes(leak), false, `${id} leaked ${leak}`);
    }
    assert.match(text, /\[PHONE\]/);
  }
});

test('sanitiser masks URLs, phone numbers, e-mails, IBAN, long numbers', () => {
  assert.equal(sanitizeTextForModel('ver https://a.example/x e www.b.example'), 'ver [URL] e [URL]');
  assert.equal(sanitizeTextForModel('+351 912 345 678'), '[PHONE]');
  assert.equal(sanitizeTextForModel('ref 2026 e 481920'), 'ref [CODE] e [CODE]');
});

test('integration: classified, abstained, downgraded by guard, malformed, empty-subject', async () => {
  const outputs = {
    ok: answer('account_access_or_profile', [0]),
    abstain: answer('insufficient_or_ambiguous'),
    unsupported: answer('order_or_shipment', [0]),
    garbage: 'sorry, I cannot help with that'
  };
  const engine = mockEngine((request) => {
    const body = request.messages.at(-1).content;
    if (body.includes('Acme OK')) return outputs.ok;
    if (body.includes('Acme ABSTAIN')) return outputs.abstain;
    if (body.includes('Acme UNSUPPORTED')) return outputs.unsupported;
    return outputs.garbage;
  });
  const input = [
    company({ id: 'a', senderName: 'Acme OK' }),
    company({ id: 'b', senderName: 'Acme ABSTAIN' }),
    company({ id: 'c', senderName: 'Acme UNSUPPORTED', subjects: ['Doors open at seven'] }),
    company({ id: 'd', senderName: 'Acme BROKEN' }),
    company({ id: 'e', senderName: 'No subjects', subjects: [] })
  ];
  const { results, diagnostics } = await runClassification(engine, input);
  const byId = Object.fromEntries(results.map((r) => [r.id, r]));
  assert.equal(byId.a.kind, 'likely_account'); assert.equal(byId.a.modelOutputStatus, 'model_classified'); assert.equal(byId.a.modelKind, 'likely_account');
  assert.equal(byId.b.kind, 'unknown'); assert.equal(byId.b.modelOutputStatus, 'model_abstained');
  assert.equal(byId.c.kind, 'unknown'); assert.equal(byId.c.modelOutputStatus, 'model_guarded');
  assert.equal(byId.c.modelKind, 'purchase', 'raw model decision preserved separately from the final one');
  assert.equal(byId.c.guardAction, 'downgraded');
  assert.equal(byId.d.modelOutputStatus, 'parse_failed'); assert.equal(byId.d.modelKind, null);
  assert.equal(byId.e.modelOutputStatus, 'not_attempted');
  assert.equal(diagnostics.length, 5);
  assert.equal(diagnostics.find((d) => d.id === 'd').rawResponse, outputs.garbage);
});

test('one request per sender, in order, with no cross-sender content', async () => {
  const log = [];
  const engine = mockEngine(() => answer('insufficient_or_ambiguous'), log);
  await runClassification(engine, [company({ id: '1', senderName: 'First', subjects: ['AAA subject'] }), company({ id: '2', senderName: 'Second', subjects: ['BBB subject'] })]);
  assert.equal(log.length, 2);
  assert.ok(log[0].messages.at(-1).content.includes('AAA') && !log[0].messages.at(-1).content.includes('BBB'));
  assert.ok(log[1].messages.at(-1).content.includes('BBB') && !log[1].messages.at(-1).content.includes('AAA'));
});

test('a single engine error is isolated; repeated errors abort (device lost)', async () => {
  let call = 0;
  const flaky = mockEngine(() => (call++ === 0 ? new Error('GPU hiccup') : answer('insufficient_or_ambiguous')));
  const { results } = await runClassification(flaky, [company({ id: '1' }), company({ id: '2' })]);
  assert.equal(results[0].modelOutputStatus, 'engine_error');
  assert.equal(results[0].kind, 'unknown', 'an engine error can never produce a positive suggestion');
  assert.equal(results[1].modelOutputStatus, 'model_abstained');

  const dead = mockEngine(() => new Error('device lost'));
  await assert.rejects(runClassification(dead, Array.from({ length: MAX_CONSECUTIVE_ENGINE_ERRORS + 2 }, (_, i) => company({ id: String(i) }))), /device lost/);
});

test('reproducibility of the pure pipeline: identical inputs and model text give identical records', async () => {
  const engine = () => mockEngine(() => answer('account_access_or_profile', [0]));
  const input = [company({ id: 'a' }), company({ id: 'b', subjects: ['Weekly digest'] })];
  const first = await runClassification(engine(), input);
  const second = await runClassification(engine(), input);
  assert.deepEqual(first.results, second.results);
});

test('SAFETY: no model output, however hostile, yields a positive without direct subject evidence', async () => {
  const hostile = [
    answer('account_access_or_profile', [0, 1]), answer('payment_or_receipt', [1]), answer('editorial_or_marketing', [0]),
    '{"evidence":"account_access_or_profile","subject_indices":[0],"company":"Fake Corp","url":"https://x.example"}',
    '```json\n{"evidence":"order_or_shipment","subject_indices":[9]}\n```', '{}', '[]', 'null', ''
  ];
  for (const text of hostile) {
    const record = finalizeModelOutput(text, prepareCompanyClassificationInput(company({ subjects: ['Doors open at seven', 'The venue map and parking details'] })));
    assert.equal(record.kind, 'unknown', text);
    assert.deepEqual(record.subjectIndices, []);
  }
});

test('finalizeModelOutput never carries company, url, contact or recipient fields', () => {
  const record = finalizeModelOutput(answer('account_access_or_profile', [0]), prepareCompanyClassificationInput(company()));
  const allowed = new Set(['id', 'kind', 'evidence', 'subjectIndices', 'modelKind', 'modelEvidence', 'modelSubjectIndices', 'guardAction', 'guardReason', 'guardCues', 'modelOutputStatus']);
  for (const key of Object.keys(record)) assert.ok(allowed.has(key), `unexpected field ${key}`);
});

test('the real-scan gate is closed until independent validation exists', () => {
  assert.equal(RELIABILITY.validatedForRealScans, false);
  assert.ok(RELIABILITY.reason.length > 10);
});

test('browser entry point has no duplicated prompt/guard logic and uses one version string', () => {
  const source = readFileSync(new URL('../local-llm.js', import.meta.url), 'utf8');
  const versions = new Set([...source.matchAll(/\?v=([\d.]+)/g)].map((m) => m[1]));
  assert.equal(versions.size, 1, `mixed ?v= versions: ${[...versions]}`);
  assert.doesNotMatch(source, /parseClassificationResponse|reconcileClassificationEvidence/);
});

test('real-scan gate is wired into app.js and runs before capability check, consent prompt and model download', () => {
  const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8').replace(/\r/g, '');
  const start = source.indexOf('async function classificarPendentesComIA');
  const body = source.slice(start, source.indexOf('\nasync function', start + 10));
  const gate = body.indexOf("veto-local-ai-experimental-v1");
  assert.ok(gate > 0, 'gate missing: run `node mvp/prototipo/tools/apply-integration-edits.mjs`');
  assert.match(body, /validatedForRealScans/);
  for (const later of ['modelo.checkSupport()', 'window.confirm(', 'LOCAL_AI_ENABLED_KEY', 'classifyWithDiagnostics', 'modelo.classify']) {
    const at = body.indexOf(later);
    if (at >= 0) assert.ok(gate < at, `gate must come before ${later}`);
  }
  // The gate must return without running the model.
  assert.match(body.slice(gate, gate + 700), /return 0;/);
});
