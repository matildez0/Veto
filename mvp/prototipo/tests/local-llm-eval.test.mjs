import test from 'node:test';
import assert from 'node:assert/strict';
import { wilsonInterval, computeMetrics, scoreRun, scoreKeywordBaseline, pairedComparison, replayRun, reproducibility, acceptanceGate, DEFAULT_TARGETS } from '../local-llm-eval.mjs';

const near = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

test('Wilson interval matches known reference values', () => {
  const ci = wilsonInterval(8, 10);
  near(ci.low, 0.4902); near(ci.high, 0.9433);
  const all = wilsonInterval(24, 24);
  near(all.low, 0.8620, 2e-3); assert.equal(all.high, 1);
  assert.equal(wilsonInterval(0, 0), null);
});

// Hand-computed example: 8 cases.
const cases = [
  { id: '1', expected: 'likely_account', language: 'pt', difficulty: 'standard' },
  { id: '2', expected: 'likely_account', language: 'en', difficulty: 'hard' },
  { id: '3', expected: 'purchase', language: 'pt', difficulty: 'standard' },
  { id: '4', expected: 'purchase', language: 'en', difficulty: 'standard' },
  { id: '5', expected: 'newsletter', language: 'pt', difficulty: 'standard' },
  { id: '6', expected: 'newsletter', language: 'en', difficulty: 'hard' },
  { id: '7', expected: 'unknown', language: 'pt', difficulty: 'standard' },
  { id: '8', expected: 'unknown', language: 'en', difficulty: 'adversarial' }
];
const predicted = new Map([['1', 'likely_account'], ['2', 'unknown'], ['3', 'purchase'], ['4', 'newsletter'], ['5', 'newsletter'], ['6', null], ['7', 'purchase'], ['8', 'unknown']]);

test('computeMetrics: counts, precision/recall, coverage, FPR, invalid rate (hand-checked)', () => {
  const m = computeMetrics(cases, predicted);
  assert.equal(m.correct, 4); near(m.accuracy, 0.5);
  // positives predicted: 1(acct ok),3(purch ok),4(news wrong),5(news ok),7(purch wrong) = 5; correct = 3
  assert.equal(m.suggestionCount, 5); near(m.suggestionPrecision, 0.6); near(m.coverage, 5 / 8);
  near(m.unknownFalsePositiveRate, 0.5); assert.equal(m.unknownFalsePositives, 1);
  near(m.invalidOutputRate, 1 / 8); assert.equal(m.invalidOutputs, 1);
  near(m.positiveRecall, 3 / 6);
  // newsletter: tp=1 (5), fp=1 (case 4), fn=1 (case 6 invalid)
  assert.equal(m.perClass.newsletter.tp, 1); assert.equal(m.perClass.newsletter.fp, 1); assert.equal(m.perClass.newsletter.fn, 1);
  near(m.perClass.newsletter.precision, 0.5); near(m.perClass.newsletter.recall, 0.5);
  // purchase: tp=1, fp=1 (case 7), fn=1 (case 4)
  near(m.perClass.purchase.precision, 0.5);
  assert.equal(m.confusion.newsletter.no_valid_output, 1);
  assert.equal(m.byLanguage.pt.n, 4); near(m.byLanguage.pt.accuracy, 3 / 4);
  assert.equal(m.byLanguage.en.n, 4); near(m.byLanguage.en.accuracy, 1 / 4);
  assert.equal(m.byDifficulty.hard.n, 2);
  const macro = ['likely_account', 'purchase', 'newsletter', 'unknown'].reduce((s, k) => s + m.perClass[k].f1, 0) / 4;
  near(m.macroF1, macro);
});

test('an invalid output is never counted as a correct "unknown"', () => {
  const m = computeMetrics([{ id: 'a', expected: 'unknown' }], new Map([['a', null]]));
  assert.equal(m.correct, 0); assert.equal(m.invalidOutputs, 1);
  const missing = computeMetrics([{ id: 'a', expected: 'unknown' }], new Map());
  assert.equal(missing.correct, 0);
});

test('scoreRun keeps model-only, keyword-only and combined results separate and counts guard help/harm', () => {
  const set = [
    { id: 'a', expected: 'likely_account', subjects: ['Your login code expires shortly'] },
    { id: 'b', expected: 'unknown', subjects: ['Doors open at seven'] },
    { id: 'c', expected: 'purchase', subjects: ['Doors open at seven'] }
  ];
  const records = [
    { id: 'a', kind: 'likely_account', modelKind: 'likely_account', modelOutputStatus: 'model_classified', guardAction: 'none' },
    { id: 'b', kind: 'unknown', modelKind: 'newsletter', modelOutputStatus: 'model_guarded', guardAction: 'downgraded' }, // guard helped
    { id: 'c', kind: 'unknown', modelKind: 'purchase', modelOutputStatus: 'model_guarded', guardAction: 'downgraded' } // guard hurt
  ];
  const scored = scoreRun(set, records);
  assert.equal(scored.model.correct, 2);  // a, c
  assert.equal(scored.final.correct, 2);  // a, b
  assert.equal(scored.guardOnly.correct, 2); // a, b
  assert.deepEqual([scored.guard.helped, scored.guard.hurt, scored.guard.downgraded ?? scored.guard.downgrades], [1, 1, 2]);
  assert.equal(scored.guard.labelChanges, 2);
  assert.equal(scored.modelAddsValue.onlyFirstCorrect, 0);
});

test('parse failures are invalid outputs in every view', () => {
  const set = [{ id: 'a', expected: 'unknown', subjects: ['x'] }];
  const scored = scoreRun(set, [{ id: 'a', kind: 'unknown', modelKind: null, modelOutputStatus: 'parse_failed', guardAction: 'none' }]);
  assert.equal(scored.model.invalidOutputs, 1); assert.equal(scored.final.invalidOutputs, 1);
  assert.equal(scored.final.correct, 0);
});

test('pairedComparison reports who is right when two systems disagree', () => {
  const a = new Map([['1', 'x'], ['2', 'y']]); const b = new Map([['1', 'x'], ['2', 'z']]);
  assert.deepEqual(pairedComparison([{ id: '1', expected: 'x' }, { id: '2', expected: 'y' }], a, b),
    { onlyFirstCorrect: 1, onlySecondCorrect: 0, bothCorrect: 1, neitherCorrect: 0 });
});

test('replay of recorded raw outputs is deterministic and re-evaluates the CURRENT guard', () => {
  const set = [{ id: 'a', expected: 'purchase', subjects: ['Tracking number added'] }];
  const run = [{ id: 'a', rawResponse: JSON.stringify({ evidence: 'order_or_shipment', subject_indices: [0] }) }];
  const one = replayRun(set, run); const two = replayRun(set, run);
  assert.deepEqual(one, two);
  assert.equal(one[0].kind, 'purchase');
  // Same raw output, a set whose subjects lack evidence -> the guard now downgrades it.
  const weak = replayRun([{ id: 'a', expected: 'unknown', subjects: ['Doors open at seven'] }], run);
  assert.equal(weak[0].kind, 'unknown'); assert.equal(weak[0].modelKind, 'purchase');
  // Missing / errored entries are invalid, never "unknown by choice".
  assert.equal(replayRun(set, [])[0].modelOutputStatus, 'engine_error');
});

test('reproducibility detects flips between repeated runs', () => {
  const set = [{ id: 'a', expected: 'purchase', subjects: ['Tracking number added'] }, { id: 'b', expected: 'unknown', subjects: ['Your login code expires shortly'] }];
  const r = (e, i) => JSON.stringify({ evidence: e, subject_indices: i });
  const run1 = [{ id: 'a', rawResponse: r('order_or_shipment', [0]) }, { id: 'b', rawResponse: r('account_access_or_profile', [0]) }];
  const run2 = [{ id: 'a', rawResponse: r('order_or_shipment', [0]) }, { id: 'b', rawResponse: r('insufficient_or_ambiguous', []) }];
  const rep = reproducibility(set, [run1, run2]);
  assert.equal(rep.comparable, true); assert.equal(rep.identicalRawRate, 0.5); assert.equal(rep.identicalFinalRate, 0.5);
  assert.deepEqual(rep.unstable.map((u) => u.id), ['b']);
  assert.equal(reproducibility(set, [run1]).comparable, false);
});

test('acceptance gate: requires every target, flags small samples, never certifies synthetic data', () => {
  const good = { accuracy: 0.97, suggestionPrecision: 0.99, suggestionPrecisionCi: { low: 0.9, high: 1 }, unknownFalsePositiveRate: 0.01, invalidOutputRate: 0, total: 300 };
  const pass = acceptanceGate(good);
  assert.equal(pass.pass, true);
  assert.ok(pass.caveats.some((c) => /Synthetic/.test(c)));
  assert.ok(pass.caveats.some((c) => /too small/.test(c)), 'CI lower bound below target must be flagged');
  assert.equal(acceptanceGate({ ...good, total: 96 }).pass, false, `fewer than ${DEFAULT_TARGETS.minimumCases} cases cannot pass`);
  assert.equal(acceptanceGate({ ...good, invalidOutputRate: 0.01 }).pass, false);
  assert.equal(acceptanceGate({ ...good, suggestionPrecision: null }).pass, false);
});

test('keyword baseline scoring needs no model and ignores ids that are missing', () => {
  const m = scoreKeywordBaseline([{ id: 'a', expected: 'likely_account', subjects: ['Your login code expires shortly'] }, { id: 'b', expected: 'unknown', subjects: ['Doors open at seven'] }]);
  assert.equal(m.correct, 2);
});
