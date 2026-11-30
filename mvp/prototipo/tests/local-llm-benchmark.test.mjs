import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { LOCAL_AI_BENCHMARK } from '../local-llm-benchmark-data.mjs';
import { evaluateClassificationBenchmark } from '../local-llm-core.mjs';

// Keep these in sync with SUBJECT_RULES in app.js. The benchmark represents
// examples that remain unresolved after deterministic pattern recognition.
const EXISTING_SUBJECT_RULES = [
  /bem-vind|boas-vindas|welcome|confirm\w*\s.*(conta|registo|e-?mail)|verifi|ativ\w*\s.*conta|activate|palavra-passe|password|reset|registo|sign ?up|inscri|criaste|nova conta|new account|account created|in[ií]cio de sess[aã]o/i,
  /encomenda|order|fatura|factura|invoice|recibo|receipt|compra|purchase|pagamento|payment|enviad|shipped|entrega|delivery|reserva|booking|bilhete/i
];

test('benchmark has 32 balanced fictional cases with Portuguese and English examples', () => {
  assert.equal(LOCAL_AI_BENCHMARK.length, 32);
  for (const kind of ['likely_account', 'purchase', 'newsletter', 'unknown']) {
    assert.equal(LOCAL_AI_BENCHMARK.filter((item) => item.expected === kind).length, 8);
  }
  assert.ok(LOCAL_AI_BENCHMARK.every((item) => item.domain.endsWith('.example')));
});

test('benchmark subjects do not match current deterministic scanner rules', () => {
  for (const item of LOCAL_AI_BENCHMARK) {
    for (const subject of item.subjects) {
      assert.equal(EXISTING_SUBJECT_RULES.some((rule) => rule.test(subject)), false,
        `Benchmark subject unexpectedly matches current pattern rule: ${subject}`);
    }
  }
});

test('every benchmark case includes limited sender and aggregate activity metadata', () => {
  for (const item of LOCAL_AI_BENCHMARK) {
    assert.ok(item.senderName);
    assert.ok(item.emailCount >= 1);
    assert.ok(item.recentCount >= 0 && item.recentCount <= item.emailCount);
    assert.ok(item.activitySpanDays >= 0);
    assert.ok(item.subjects.length >= 1 && item.subjects.length <= 8);
  }
});

test('benchmark evaluator counts accuracy, coverage, unknown false promotions and macro F1', () => {
  const cases = [
    { id: '0', expected: 'likely_account' },
    { id: '1', expected: 'purchase' },
    { id: '2', expected: 'newsletter' },
    { id: '3', expected: 'unknown' }
  ];
  const predictions = [
    { id: '0', kind: 'likely_account' },
    { id: '1', kind: 'newsletter' },
    { id: '3', kind: 'purchase' }
  ];
  const result = evaluateClassificationBenchmark(cases, predictions);
  assert.equal(result.total, 4);
  assert.equal(result.correct, 1);
  assert.equal(result.accuracy, 0.25);
  assert.equal(result.validOutputRate, 0.75);
  assert.equal(result.actionableCoverage, 0.75);
  assert.equal(result.falsePromotionsOfUnknown, 1);
  assert.equal(result.unknownFalsePromotionRate, 1);
  assert.equal(result.rows.find((row) => row.id === '2').predicted, 'no_valid_output');
  assert.ok(result.macroF1 >= 0 && result.macroF1 <= 1);
});

test('production scanner passes aggregated mailbox count rather than only the scanned sample count', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(appSource, /emailCount: empresa\.totalRecebidos \|\| empresa\.count \|\| 0/);
});


test('diagnostic classification entry point exposes raw model output only for explicit test/benchmark calls', () => {
  const clientSource = readFileSync(new URL('../local-llm.js', import.meta.url), 'utf8');
  const pipelineSource = readFileSync(new URL('../local-llm-pipeline.mjs', import.meta.url), 'utf8');
  const smokeSource = readFileSync(new URL('../ai-test.html', import.meta.url), 'utf8');
  const benchmarkSource = readFileSync(new URL('../ai-benchmark.html', import.meta.url), 'utf8');
  assert.match(clientSource, /classifyWithDiagnostics/);
  assert.match(clientSource, /diagnostics === true/);
  // Raw output and failure statuses are produced by the shared, unit-tested pipeline.
  assert.match(pipelineSource, /parse_failed/);
  assert.match(pipelineSource, /rawResponse/);
  assert.match(smokeSource, /classifyWithDiagnostics/);
  assert.match(benchmarkSource, /classifyWithDiagnostics/);
});
