import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { DEFAULT_CONFIG_ID, CLASSIFIER_CONFIGS } from '../local-llm-config.mjs';

// Run the actual classic-script scanner functions with synthetic inputs and a
// stub model. No browser, Gmail access, network, GPU or real email is needed.
const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `missing scanner section ${start}`);
  return source.slice(a, b);
}
const sample = runInNewContext(section('function adicionarAmostraIA(', '\nasync function analisarCabecalhos(') + '\nadicionarAmostraIA');
const plain = (value) => JSON.parse(JSON.stringify(value));

test('AI samples are bounded, newest-first, unique and independent of arrival order', () => {
  const inputs = Array.from({ length: 12 }, (_, i) => [`Subject ${i}`, new Date(i * 1000)]);
  inputs.push(['Subject 0', new Date(50000)], ['Subject 11', new Date(1)], ['A tie', new Date(11000)], ['Invalid date', new Date(NaN)], ['', new Date(60000)]);
  const sampleOf = (values) => {
    const result = [];
    for (const [subject, date] of values) {
      sample(result, subject, date);
      assert.ok(result.length <= 8);
    }
    return result.map((item) => item.texto);
  };
  const expected = ['Subject 0', 'A tie', 'Subject 11', 'Subject 10', 'Subject 9', 'Subject 8', 'Subject 7', 'Subject 6'];
  assert.deepEqual(sampleOf(inputs), expected);
  assert.deepEqual(sampleOf([...inputs].reverse()), expected);
  for (let i = 0; i < inputs.length; i++) assert.deepEqual(sampleOf([...inputs.slice(i), ...inputs.slice(0, i)]), expected);
});

test('invalid dates are last and ties use stable code-unit order; sender sample is bounded to one', () => {
  const values = [];
  for (const [text, date] of [['z', NaN], ['b', NaN], ['a', 100], ['c', 100]]) sample(values, text, new Date(date));
  assert.deepEqual(values.map((v) => v.texto), ['a', 'c', 'b', 'z']);
  const sender = [];
  sample(sender, 'Old', new Date(1), 1);
  sample(sender, 'Recent', new Date(2), 1);
  sample(sender, 'Earlier', new Date(0), 1);
  assert.deepEqual(sender.map((v) => v.texto), ['Recent']);
});

function scanner({ hostname = 'localhost', experimental = false, config, validated = false, supported = true, consent = true, enabled = true, storageThrows = false } = {}) {
  const calls = [], logs = [];
  const storage = new Map([
    ['veto-local-ai-experimental-v1', experimental ? '1' : '0'],
    ['veto-local-ai-enabled-v1', enabled ? '1' : '0'],
    ['veto-local-ai-config-v1', config]
  ]);
  const model = {
    reliability: { validatedForRealScans: validated },
    info: { defaultConfigId: DEFAULT_CONFIG_ID, configIds: Object.keys(CLASSIFIER_CONFIGS), modelName: 'Stub' },
    async checkSupport() { calls.push('support'); return { supported }; },
    async classify(entries, progress, options) {
      calls.push({ entries: plain(entries), options: plain(options) });
      return entries.map((_, i) => ({ id: String(i), kind: i === 0 ? 'purchase' : 'unknown', evidence: 'order_or_shipment' }));
    },
    createReviewSuggestion(result) { return result?.kind === 'purchase' ? result : null; }
  };
  const context = {
    window: { VetoLocalModel: model, confirm: () => { calls.push('consent'); return consent; } },
    location: { hostname },
    localStorage: {
      getItem(key) { if (storageThrows) throw Error('denied'); return storage.get(key); },
      setItem(key, value) { storage.set(key, value); }
    },
    LOCAL_AI_ENABLED_KEY: 'veto-local-ai-enabled-v1', atualizarEstadoIA() {},
    registo: Object.fromEntries(['feito', 'aviso', 'passo', 'atualizar'].map((key) => [key, (...args) => logs.push([key, ...args])])),
    tt: (text) => text, console
  };
  const classify = runInNewContext(section('async function classificarPendentesComIA(', '\nfunction iaLocalAtiva(') + '\nclassificarPendentesComIA', context);
  return { classify, calls, logs };
}
function company(domain, kind = 'unknown') {
  return { domain, kind, count: 2, recentCount: 1, reason: 'original', sampleSubject: 'original evidence', senderName: 'canonical name', aiSenderSamples: [{ texto: 'AI name', timestamp: 2 }], aiSubjectSamples: [{ texto: 'Recent subject', timestamp: 2 }, { texto: 'Earlier subject', timestamp: 1 }], unsubscribe: 'excluded', body: 'excluded', gmailId: 'excluded' };
}

test('default gate, config-only flag, deployed-site bypass and blocked storage never load the model', async () => {
  for (const options of [{}, { config: 'v9-compact' }, { hostname: 'example.com', experimental: true, config: 'v9-compact' }, { experimental: true, storageThrows: true }]) {
    const { classify, calls } = scanner(options);
    assert.equal(await classify([company('a.example')]), 0);
    assert.deepEqual(calls, []);
  }
});

test('experimental config is explicit and allowlisted; invalid config fails before model load', async () => {
  for (const config of Object.keys(CLASSIFIER_CONFIGS)) {
    const { classify, calls, logs } = scanner({ experimental: true, config });
    assert.equal(await classify([company('a.example')]), 1);
    assert.equal(calls[1].options.configId, config);
    assert.ok(logs.some((log) => log[0] === 'feito' && log.at(-1).endsWith(config)));
  }
  const invalid = scanner({ experimental: true, config: 'typo' });
  assert.equal(await invalid.classify([company('a.example')]), 0);
  assert.deepEqual(invalid.calls, []);
});

test('no experimental config means baseline; a future validated deployed scan ignores override', async () => {
  for (const options of [{ experimental: true }, { hostname: 'example.com', validated: true, experimental: true, config: 'v9-compact' }]) {
    const { classify, calls } = scanner(options);
    await classify([company('a.example')]);
    assert.equal(calls[1].options.configId, DEFAULT_CONFIG_ID);
  }
});

test('WebGPU failure and declined consent stop before inference', async () => {
  for (const options of [{ supported: false }, { enabled: false, consent: false }]) {
    const { classify, calls } = scanner({ experimental: true, config: 'v9-compact', ...options });
    assert.equal(await classify([company('a.example')]), 0);
    assert.ok(calls.every((call) => typeof call === 'string'));
  }
});

test('only unknown companies reach model, in stable order, with only AI metadata; suggestions do not change canonical evidence', async () => {
  const { classify, calls } = scanner({ experimental: true, config: 'v9-compact' });
  const a = company('a.example'), z = company('z.example'), known = company('b.example', 'likely_account');
  const original = plain([z, known, a]);
  assert.equal(await classify([z, known, a]), 1);
  const entries = calls[1].entries;
  assert.deepEqual(entries.map((e) => e.domain), ['a.example', 'z.example']);
  assert.deepEqual(entries[0], { senderName: 'AI name', domain: 'a.example', emailCount: 2, recentCount: 1, firstDate: null, lastDate: null, subjects: ['Recent subject', 'Earlier subject'] });
  assert.equal(a.aiSuggestion, 'purchase');
  assert.equal(a.aiEvidence, 'order_or_shipment');
  assert.deepEqual(plain([z, known, a].map(({ aiSuggestion, aiEvidence, ...rest }) => rest)), original);
});
