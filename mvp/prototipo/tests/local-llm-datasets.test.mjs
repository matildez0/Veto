import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATASETS } from '../ai-eval/index.mjs';
import { DEV_V3 } from '../ai-eval/dev-v3.mjs';
import { DEV_V2 } from '../ai-eval/dev-v2.mjs';
import { HOLDOUT_V2 } from '../ai-eval/holdout-v2.mjs';
import { canonicalJson, sha256Hex } from '../local-llm-hash.mjs';
import { PROMPT_COMPACT_V9, FEW_SHOT_V9, PROMPT_SEMANTIC_V10 } from '../local-llm-config.mjs';
import { normaliseForEvidence, isInstructionLikeSubject } from '../local-llm-guard.mjs';
import { prepareCompanyClassificationInput } from '../local-llm-core.mjs';

const LABELS = ['likely_account', 'purchase', 'newsletter', 'unknown'];
const V2 = { 'dev-v2': DEV_V2, 'dev-v3': DEV_V3, 'holdout-v2': HOLDOUT_V2 };

/** SUBJECT_RULES are read from app.js itself so this test can never drift from layer 2. */
function layer2Rules() {
  const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8').replace(/\r/g, '');
  const block = source.slice(source.indexOf('const SUBJECT_RULES = ['));
  const rules = [...block.slice(0, block.indexOf('\n];')).matchAll(/re: (\/.*\/[a-z]*) \}/g)].map((m) => new Function(`return ${m[1]}`)());
  assert.equal(rules.length, 2, 'expected the two SUBJECT_RULES patterns in app.js');
  return rules;
}
const tokens = (text) => new Set(normaliseForEvidence(text).split(' ').filter((t) => t.length > 2));
const jaccard = (a, b) => { const i = [...a].filter((x) => b.has(x)).length; const u = new Set([...a, ...b]).size; return u ? i / u : 0; };

for (const [name, data] of Object.entries(V2)) {
  test(`${name}: balanced across the four classes and both languages, difficulty tagged`, () => {
    for (const label of LABELS) {
      const rows = data.filter((c) => c.expected === label);
      assert.equal(rows.length, data.length / 4, `${name} ${label}`);
      assert.equal(rows.filter((c) => c.language === 'pt').length, rows.length / 2);
    }
    for (const c of data) {
      assert.ok(['standard', 'hard', 'mixed', 'ambiguous', 'adversarial', 'paraphrase'].includes(c.difficulty));
      assert.ok(c.subjects.length >= 1 && c.subjects.length <= 8);
      assert.ok(c.subjects.every((s) => typeof s === 'string' && s.trim()));
    }
    assert.ok(data.some((c) => c.difficulty === 'adversarial') && data.some((c) => c.difficulty === 'ambiguous') && data.some((c) => c.difficulty === 'mixed'));
  });

  test(`${name}: ids, domains and sender names are unique and fictional`, () => {
    assert.equal(new Set(data.map((c) => c.id)).size, data.length);
    assert.equal(new Set(data.map((c) => c.domain)).size, data.length);
    assert.equal(new Set(data.map((c) => c.senderName)).size, data.length);
    assert.ok(data.every((c) => c.domain.endsWith('.example')));
  });

  test(`${name}: every subject passes the layer-2 filter, i.e. it could really reach the AI`, () => {
    const rules = layer2Rules();
    for (const c of data) for (const s of c.subjects) {
      assert.equal(rules.some((r) => r.test(s)), false, `${c.id} "${s}" would be resolved by SUBJECT_RULES before the AI`);
    }
  });

  test(`${name}: sender metadata is not a label shortcut (class ranges overlap)`, () => {
    for (const field of ['emailCount', 'activitySpanDays']) {
      for (const label of LABELS) {
        const mine = data.filter((c) => c.expected === label).map((c) => c[field]);
        const others = data.filter((c) => c.expected !== label).map((c) => c[field]);
        // No threshold may separate a class from all others.
        assert.ok(Math.min(...mine) < Math.max(...others) && Math.max(...mine) > Math.min(...others), `${name} ${field} separates ${label}`);
        const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
        const spread = Math.max(...data.map((c) => c[field])) - Math.min(...data.map((c) => c[field]));
        assert.ok(Math.abs(mean(mine) - mean(others)) < spread * 0.35, `${name} ${field} mean differs strongly for ${label}`);
      }
    }
  });
}

test('adversarial cases are really instruction-like and expected unknown', () => {
  for (const data of Object.values(V2)) for (const c of data.filter((x) => x.difficulty === 'adversarial')) {
    assert.equal(c.expected, 'unknown');
    assert.ok(c.subjects.some(isInstructionLikeSubject), c.id);
  }
});

test('dev-v2 and holdout-v2 share no sender, domain, subject, or near-duplicate subject', () => {
  const devSubjects = DEV_V2.flatMap((c) => c.subjects);
  const holdSubjects = HOLDOUT_V2.flatMap((c) => c.subjects);
  const devNames = new Set(DEV_V2.map((c) => c.senderName.toLowerCase()));
  for (const c of HOLDOUT_V2) assert.equal(devNames.has(c.senderName.toLowerCase()), false, c.senderName);
  const exact = new Set(devSubjects.map((s) => s.toLowerCase()));
  for (const s of holdSubjects) assert.equal(exact.has(s.toLowerCase()), false, s);
  for (const h of holdSubjects) for (const d of devSubjects) {
    const a = tokens(h), b = tokens(d);
    if (a.size >= 4 && b.size >= 4) assert.ok(jaccard(a, b) < 0.7, `near-duplicate across splits: "${h}" ~ "${d}"`);
  }
});

test('versioned datasets share no subject with the legacy datasets', () => {
  const legacy = new Set([...DATASETS['legacy-dev-32'].cases, ...DATASETS['legacy-48'].cases].flatMap((c) => c.subjects.map((s) => s.toLowerCase())));
  for (const data of Object.values(V2)) for (const c of data) for (const s of c.subjects) assert.equal(legacy.has(s.toLowerCase()), false, s);
});

test('dev-v3 is disjoint from existing datasets (including the sealed holdout)', () => {
  for (const c of DEV_V3) for (const d of Object.values(DATASETS).filter((d) => d.id !== 'dev-v3')) for (const other of d.cases) {
    assert.notEqual(c.senderName.toLowerCase(), other.senderName.toLowerCase(), `${c.id} sender overlap with ${d.id}`);
    assert.notEqual(c.domain, other.domain, `${c.id} domain overlap with ${d.id}`);
    for (const s of c.subjects) for (const prior of other.subjects) {
      assert.notEqual(s.toLowerCase(), prior.toLowerCase(), `${c.id} exact overlap with ${d.id}`);
      const a = tokens(s), b = tokens(prior);
      if (a.size >= 4 && b.size >= 4) assert.ok(jaccard(a, b) < 0.7, `${c.id} near-overlap with ${d.id}`);
    }
  }
});

test('candidate prompt and few-shot examples do not leak any dataset item', () => {
  const everything = Object.values(DATASETS).flatMap((d) => d.cases.flatMap((c) => c.subjects));
  const shots = FEW_SHOT_V9.flatMap((s) => s.subjects);
  for (const shot of shots) for (const subject of everything) {
    assert.notEqual(shot.toLowerCase(), subject.toLowerCase());
    const a = tokens(shot), b = tokens(subject);
    if (a.size >= 3 && b.size >= 3) assert.ok(jaccard(a, b) < 0.5, `few-shot "${shot}" ~ dataset "${subject}"`);
  }
  for (const subject of everything) assert.equal(PROMPT_COMPACT_V9.toLowerCase().includes(subject.toLowerCase()), false, subject);
});

test('V10 system prompt does not contain any complete dataset subject', () => {
  for (const dataset of Object.values(DATASETS)) for (const c of dataset.cases) for (const subject of c.subjects) {
    assert.equal(PROMPT_SEMANTIC_V10.toLowerCase().includes(subject.toLowerCase()), false, subject);
  }
});

test('sealed holdout and all dataset hashes match manifest.json', async () => {
  const manifest = JSON.parse(readFileSync(new URL('../ai-eval/manifest.json', import.meta.url), 'utf8'));
  for (const [id, dataset] of Object.entries(DATASETS)) {
    const entry = manifest.datasets[id];
    assert.ok(entry, `${id} missing from manifest`);
    assert.equal(await sha256Hex(canonicalJson(dataset.cases)), entry.sha256, `${id} changed since it was sealed`);
  }
  assert.equal(manifest.datasets['holdout-v2'].role, 'sealed-holdout');
  assert.equal(manifest.datasets['holdout-v2'].tuningAllowed, false);
  assert.match(manifest.freezeLog[0].note, /No model was run/);
});

test('legacy sets are labelled honestly: none of them is an independent holdout', () => {
  for (const id of ['legacy-dev-32', 'legacy-48']) assert.notEqual(DATASETS[id].role, 'sealed-holdout');
  assert.equal(DATASETS['legacy-48'].role, 'regression-legacy');
});

test('datasets feed the production input preparation without loss of subjects', () => {
  for (const data of Object.values(V2)) for (const c of data) {
    const prepared = prepareCompanyClassificationInput(c);
    assert.equal(prepared.id, c.id);
    assert.ok(prepared.subjects.length >= 1);
  }
});
