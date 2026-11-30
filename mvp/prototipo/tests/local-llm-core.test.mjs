import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  MODEL_ID,
  MODEL_NAME,
  MODEL_DOWNLOAD_MB,
  ESTIMATED_VRAM_MB,
  WEBLLM_VERSION,
  ALLOWED_KINDS,
  ALLOWED_EVIDENCE,
  sanitizeDomainForModel,
  sanitizeTextForModel,
  prepareCompanyClassificationInput,
  parseClassificationResponse,
  reconcileClassificationEvidence,
  createReviewSuggestion,
  evaluateClassificationBenchmark
} from '../local-llm-core.mjs';

const validModelOutput = (evidence, subjectIndices = []) => ({
  evidence,
  subject_indices: subjectIndices
});

test('maps flat evidence responses to the four existing relationship labels and assigns the local sender ID', () => {
  const cases = [
    ['account_access_or_profile', [0], 'likely_account'],
    ['account_creation_or_registration', [0], 'likely_account'],
    ['order_or_shipment', [1], 'purchase'],
    ['payment_or_receipt', [0], 'purchase'],
    ['editorial_or_marketing', [0, 1], 'newsletter'],
    ['insufficient_or_ambiguous', [], 'unknown']
  ];
  for (const [evidence, subjectIndices, kind] of cases) {
    const raw = JSON.stringify(validModelOutput(evidence, subjectIndices));
    assert.deepEqual(parseClassificationResponse(raw, 'sender-local-id', 2), [
      { id: 'sender-local-id', kind, evidence, subjectIndices }
    ]);
  }
});

test('preserves caller-provided local IDs for holdout correlation and falls back to the array index', () => {
  const heldOut = prepareCompanyClassificationInput({
    id: 'hold-01',
    domain: 'hold-a01.example',
    senderName: 'Fictional Sender',
    subjects: ['Your profile is ready']
  }, 0);
  assert.equal(heldOut.id, 'hold-01');
  const correlated = evaluateClassificationBenchmark(
    [{ id: 'hold-01', expected: 'likely_account' }],
    [{
      id: heldOut.id,
      kind: 'likely_account',
      evidence: 'account_access_or_profile',
      subjectIndices: [0],
      modelOutputStatus: 'model_classified'
    }]
  );
  assert.equal(correlated.correct, 1);
  assert.equal(correlated.validOutputRate, 1);

  const productionLike = prepareCompanyClassificationInput({
    domain: 'example.com',
    senderName: 'Example Sender',
    subjects: ['Your profile is ready']
  }, 7);
  assert.equal(productionLike.id, '7');
});

test('accepts the exact flat JSON shape returned in the Qwen raw-response diagnostics', () => {
  const raw = '{ "evidence": "account_access_or_profile", "subject_indices": [0, 1] }';
  assert.deepEqual(parseClassificationResponse(raw, '0', 2), [{
    id: '0', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: [0, 1]
  }]);
});

test('rejects the old results envelope and model-generated IDs instead of confusing IDs with evidence', () => {
  const oldShape = JSON.stringify({ results: [{
    id: 'account_access_or_profile',
    evidence: 'account_access_or_profile',
    subject_indices: [0]
  }] });
  const withId = JSON.stringify({
    id: 'account_access_or_profile',
    evidence: 'account_access_or_profile',
    subject_indices: [0]
  });
  assert.deepEqual(parseClassificationResponse(oldShape, '0', 1), []);
  assert.deepEqual(parseClassificationResponse(withId, '0', 1), []);
});

test('rejects positive classifications without subject evidence', () => {
  const raw = JSON.stringify(validModelOutput('order_or_shipment', []));
  assert.deepEqual(parseClassificationResponse(raw, '0', 2), []);
});

test('normalises valid subject references to an empty list when the model explicitly abstains', () => {
  const raw = JSON.stringify(validModelOutput('insufficient_or_ambiguous', [0, 1]));
  assert.deepEqual(parseClassificationResponse(raw, '0', 2), [{
    id: '0', kind: 'unknown', evidence: 'insufficient_or_ambiguous', subjectIndices: []
  }]);
});

test('rejects subject indices outside the supplied input and duplicate indices', () => {
  assert.deepEqual(parseClassificationResponse(JSON.stringify(validModelOutput('account_access_or_profile', [2])), '0', 2), []);
  assert.deepEqual(parseClassificationResponse(JSON.stringify(validModelOutput('insufficient_or_ambiguous', [2])), '0', 2), []);
  assert.deepEqual(parseClassificationResponse(JSON.stringify(validModelOutput('account_access_or_profile', [0, 0])), '0', 2), []);
});

test('rejects unexpected fields and invalid evidence codes', () => {
  assert.deepEqual(parseClassificationResponse(JSON.stringify({
    ...validModelOutput('order_or_shipment', [0]),
    companyName: 'Invented Co'
  }), '0', 1), []);
  assert.deepEqual(parseClassificationResponse(JSON.stringify(validModelOutput('made_up_code', [0])), '0', 1), []);
});

test('accepts fenced flat JSON and rejects malformed or non-JSON output', () => {
  const valid = `\`\`\`json\n${JSON.stringify(validModelOutput('editorial_or_marketing', [0]))}\n\`\`\``;
  assert.equal(parseClassificationResponse(valid, 'a', 1).length, 1);
  assert.deepEqual(parseClassificationResponse('I think this is a purchase.', 'a', 1), []);
  assert.deepEqual(parseClassificationResponse('{"evidence":', 'a', 1), []);
});

test('client request schema excludes sender IDs and asks for a flat one-sender response', async () => {
  // The prompt and schema now live in local-llm-config.mjs (single source of truth).
  const { buildResponseSchema, PROMPT_LEGACY_V8 } = await import('../local-llm-config.mjs');
  const schema = buildResponseSchema();
  assert.deepEqual(schema.required, ['evidence', 'subject_indices']);
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(Object.keys(schema.properties), ['evidence', 'subject_indices']);
  assert.match(PROMPT_LEGACY_V8, /Never output an id, identifier/);
  assert.match(PROMPT_LEGACY_V8, /A personal pronoun/);
  assert.match(PROMPT_LEGACY_V8, /requested documents/);
  const clientSource = readFileSync(new URL('../local-llm.js', import.meta.url), 'utf8');
  assert.match(clientSource, /runClassification\(/);
  assert.doesNotMatch(clientSource, /SYSTEM_PROMPT|CLASSIFICATION_RESPONSE_SCHEMA/);
});

test('evidence guard preserves a classification when cited subjects contain direct matching cues', () => {
  const result = { id: '0', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: [0] };
  const guarded = reconcileClassificationEvidence(result, ['Your profile settings were updated']);
  assert.equal(guarded.kind, 'likely_account');
  assert.deepEqual(guarded.subjectIndices, [0]);
  assert.equal(guarded.guardAction, 'none');
  assert.equal(guarded.modelOutputStatus, undefined);
});

test('evidence guard accepts Portuguese account-access evidence and multilingual purchase/newsletter cues', () => {
  const account = reconcileClassificationEvidence({
    id: 'a', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: [0]
  }, ['A tua área pessoal foi atualizada']);
  assert.equal(account.kind, 'likely_account');
  // Generic wording is NOT account evidence on its own (old guard accepted it; it was copied from a dev item).
  const generic = reconcileClassificationEvidence({
    id: 'g', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: [0]
  }, ['Podes voltar a aceder aos teus dados']);
  assert.equal(generic.kind, 'unknown');

  const purchase = reconcileClassificationEvidence({
    id: 'b', kind: 'purchase', evidence: 'payment_or_receipt', subjectIndices: [0]
  }, ['A tua transação foi registada']);
  assert.equal(purchase.kind, 'purchase');

  const newsletter = reconcileClassificationEvidence({
    id: 'c', kind: 'newsletter', evidence: 'editorial_or_marketing', subjectIndices: [0]
  }, ['A edição desta semana já chegou']);
  assert.equal(newsletter.kind, 'newsletter');
});

test('evidence guard downgrades account claims based only on generic service notifications', () => {
  const cases = [
    ['A consulta foi reagendada para sexta-feira', 'Confirma a nova hora'],
    ['Your booking was moved to a new date', 'Review the updated time'],
    ['O ficheiro pedido foi disponibilizado', 'Podes abrir o resumo do parecer'],
    ['The inspection has concluded', 'Your findings are ready']
  ];
  for (const subjects of cases) {
    const result = reconcileClassificationEvidence({
      id: '0', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: subjects.map((_, i) => i)
    }, subjects);
    assert.equal(result.kind, 'unknown');
    assert.equal(result.evidence, 'insufficient_or_ambiguous');
    assert.deepEqual(result.subjectIndices, []);
    assert.equal(result.modelOutputStatus, 'model_guarded');
  }
});

test('mismatched claim: default policy abstains; relabel is an explicit opt-in', () => {
  const claim = { id: '0', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: [0, 1] };
  const subjects = ['Your transaction has been recorded', 'The transaction record is available'];

  const abstained = reconcileClassificationEvidence(claim, subjects);
  assert.equal(abstained.kind, 'unknown');
  assert.equal(abstained.guardAction, 'downgraded');
  assert.equal(abstained.modelOutputStatus, 'model_guarded');
  assert.deepEqual(abstained.subjectIndices, []);

  const relabelled = reconcileClassificationEvidence(claim, subjects, { mismatchPolicy: 'relabel' });
  assert.equal(relabelled.kind, 'purchase');
  assert.equal(relabelled.evidence, 'payment_or_receipt');
  assert.equal(relabelled.guardAction, 'relabelled');
  assert.equal(relabelled.modelOutputStatus, 'model_guarded');
});

test('evidence guard does not turn an explicit unknown into a positive classification', () => {
  const result = reconcileClassificationEvidence({
    id: '0', kind: 'unknown', evidence: 'insufficient_or_ambiguous', subjectIndices: []
  }, ['Your appointment details have changed']);
  assert.equal(result.kind, 'unknown');
  assert.equal(result.modelOutputStatus, undefined);
});

test('positive AI classifications become unconfirmed suggestions; unknown never becomes a positive suggestion', () => {
  const positive = { id: '0', kind: 'purchase', evidence: 'order_or_shipment', subjectIndices: [0] };
  assert.deepEqual(createReviewSuggestion(positive), {
    kind: 'purchase', evidence: 'order_or_shipment', subjectIndices: [0]
  });
  assert.equal(createReviewSuggestion({ id: '1', kind: 'unknown', evidence: 'insufficient_or_ambiguous', subjectIndices: [] }), null);
  assert.equal(createReviewSuggestion({ id: '2', kind: 'purchase', evidence: 'editorial_or_marketing', subjectIndices: [0] }), null);
  assert.equal(createReviewSuggestion({ id: '3', kind: 'purchase', evidence: 'order_or_shipment', subjectIndices: [] }), null);
});

test('benchmark evaluator counts accuracy, coverage, false promotions and macro F1', () => {
  const cases = [
    { id: '0', expected: 'likely_account' },
    { id: '1', expected: 'purchase' },
    { id: '2', expected: 'newsletter' },
    { id: '3', expected: 'unknown' }
  ];
  const predictions = [
    { id: '0', kind: 'likely_account' },
    { id: '1', kind: 'newsletter' },
    { id: '3', kind: 'purchase', modelOutputStatus: 'model_guarded', guardReason: 'test-guard' }
  ];
  const result = evaluateClassificationBenchmark(cases, predictions);
  assert.equal(result.total, 4);
  assert.equal(result.correct, 1);
  assert.equal(result.accuracy, 0.25);
  assert.equal(result.validOutputRate, 0.75);
  assert.equal(result.actionableCoverage, 0.75);
  assert.equal(result.falsePromotionsOfUnknown, 1);
  assert.equal(result.unknownFalsePromotionRate, 1);
  assert.equal(result.evidenceGuardAdjustments, 1);
  assert.equal(result.rows.find((row) => row.id === '2').predicted, 'no_valid_output');
  assert.ok(result.macroF1 >= 0 && result.macroF1 <= 1);
});


test('benchmark distinguishes a deliberate model abstention from a JSON/schema parse failure', () => {
  const cases = [
    { id: '0', expected: 'unknown' },
    { id: '1', expected: 'purchase' }
  ];
  const predictions = [
    { id: '0', kind: 'unknown', modelOutputStatus: 'model_abstained' },
    { id: '1', kind: 'unknown', modelOutputStatus: 'parse_failed' }
  ];
  const result = evaluateClassificationBenchmark(cases, predictions);
  assert.equal(result.correct, 1);
  assert.equal(result.validOutputRate, 0.5);
  assert.equal(result.modelAbstentions, 1);
  assert.equal(result.parseFailures, 1);
  assert.equal(result.rows.find((row) => row.id === '1').predicted, 'no_valid_output');
});

test('evidence guard checks all sender subjects and recovers account evidence omitted from model citations', () => {
  const result = reconcileClassificationEvidence({
    id: 'a', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: [0]
  }, [
    'Notícias da nossa equipa',
    'O teu identificador de membro está confirmado'
  ]);
  assert.equal(result.kind, 'likely_account');
  // Citations are rebuilt from the lines that actually carry cues.
  assert.deepEqual(result.subjectIndices, [1]);
  // Repairing citations is reported separately from changing the label.
  assert.equal(result.guardAction, 'indices_recovered');
  assert.equal(result.modelOutputStatus, undefined);
  assert.equal(result.guardReason, 'supporting_subjects_recovered_from_sender_metadata');
});

test('evidence guard recognises Portuguese password changes and authorised private-area access', () => {
  const cases = [
    ['A palavra-passe foi alterada com sucesso', 'Foi criado um novo acesso ao teu espaço pessoal'],
    ['O acesso à área reservada foi autorizado', 'Podes gerir os teus dados de utilizador'],
    ['A tua chave de acesso foi renovada', 'O novo dispositivo foi associado ao teu perfil']
  ];
  for (const subjects of cases) {
    const result = reconcileClassificationEvidence({
      id: 'a', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: [0]
    }, subjects);
    assert.equal(result.kind, 'likely_account');
    assert.ok(result.subjectIndices.length > 0);
  }
});

test('evidence guard recognises refunds, returns and replacement products as purchase evidence', () => {
  const cases = [
    ['A devolução do artigo foi aceite', 'O valor pago será reembolsado'],
    ['O reembolso referente ao produto foi emitido', 'O montante será creditado no método utilizado'],
    ['The refund for the returned product was issued', 'The amount should appear on your card shortly'],
    ['Your return has been received at our warehouse', 'The refund is being processed']
  ];
  for (const subjects of cases) {
    const result = reconcileClassificationEvidence({
      id: 'p', kind: 'purchase', evidence: 'payment_or_receipt', subjectIndices: [0]
    }, subjects);
    assert.equal(result.kind, 'purchase');
    assert.ok(result.subjectIndices.length > 0);
  }
});

test('evidence guard recognises editorial newsletters in Portuguese and English', () => {
  const cases = [
    ['A leitura recomendada desta quinzena', 'Cinco textos escolhidos pela redação'],
    ['O boletim de tendências de maio', 'Os temas que estão a marcar a semana'],
    ['O resumo de domingo chegou', 'Os principais acontecimentos desta semana'],
    ['Five new pieces from our newsroom', 'What our editors are following this week'],
    ['The monthly industry briefing', 'A round-up of the latest developments']
  ];
  for (const subjects of cases) {
    const result = reconcileClassificationEvidence({
      id: 'n', kind: 'newsletter', evidence: 'editorial_or_marketing', subjectIndices: [0]
    }, subjects);
    assert.equal(result.kind, 'newsletter');
    assert.ok(result.subjectIndices.length > 0);
  }
});

test('generic treatment or appointment sessions are not treated as account evidence', () => {
  const subjects = [
    'Your treatment session has been moved',
    'The new time was confirmed by the clinic'
  ];
  const result = reconcileClassificationEvidence({
    id: 'u', kind: 'likely_account', evidence: 'account_access_or_profile', subjectIndices: [0, 1]
  }, subjects);
  assert.equal(result.kind, 'unknown');
  assert.equal(result.evidence, 'insufficient_or_ambiguous');
  assert.deepEqual(result.subjectIndices, []);
});
