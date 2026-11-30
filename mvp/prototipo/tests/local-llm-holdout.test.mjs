import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCAL_AI_HOLDOUT } from '../local-llm-holdout-data.mjs';
import { LOCAL_AI_BENCHMARK } from '../local-llm-benchmark-data.mjs';

const CLASSES = ['likely_account', 'purchase', 'newsletter', 'unknown'];

test('holdout contains 48 independently authored examples with 12 examples per class', () => {
  assert.equal(LOCAL_AI_HOLDOUT.length, 48);
  for (const label of CLASSES) {
    assert.equal(LOCAL_AI_HOLDOUT.filter((item) => item.expected === label).length, 12, `${label} count`);
  }
});

test('holdout is balanced between Portuguese and English within every class', () => {
  for (const label of CLASSES) {
    const subset = LOCAL_AI_HOLDOUT.filter((item) => item.expected === label);
    assert.equal(subset.filter((item) => item.language === 'pt').length, 6, `${label} Portuguese count`);
    assert.equal(subset.filter((item) => item.language === 'en').length, 6, `${label} English count`);
  }
});

test('holdout identifiers and domains are unique and do not overlap the development set', () => {
  const ids = LOCAL_AI_HOLDOUT.map((item) => item.id);
  const domains = LOCAL_AI_HOLDOUT.map((item) => item.domain);
  const developmentDomains = new Set(LOCAL_AI_BENCHMARK.map((item) => item.domain));
  assert.equal(new Set(ids).size, LOCAL_AI_HOLDOUT.length);
  assert.equal(new Set(domains).size, LOCAL_AI_HOLDOUT.length);
  for (const domain of domains) assert.equal(developmentDomains.has(domain), false, domain);
});

test('holdout subject lines do not exactly duplicate development benchmark subjects', () => {
  const developmentSubjects = new Set(LOCAL_AI_BENCHMARK.flatMap((item) => item.subjects));
  for (const item of LOCAL_AI_HOLDOUT) {
    for (const subject of item.subjects) {
      assert.equal(developmentSubjects.has(subject), false, subject);
    }
  }
});

test('holdout entries contain only the existing four relationship classes and valid model metadata', () => {
  for (const item of LOCAL_AI_HOLDOUT) {
    assert.ok(CLASSES.includes(item.expected));
    assert.match(item.domain, /^hold-[a-z]\d{2}\.example$/);
    assert.ok(item.senderName.length > 0);
    assert.ok(Number.isInteger(item.emailCount) && item.emailCount >= 1);
    assert.ok(Number.isInteger(item.recentCount) && item.recentCount >= 1);
    assert.ok(item.recentCount <= item.emailCount);
    assert.ok(Number.isInteger(item.activitySpanDays) && item.activitySpanDays >= 1);
    assert.ok(Array.isArray(item.subjects) && item.subjects.length >= 2 && item.subjects.length <= 8);
  }
});
