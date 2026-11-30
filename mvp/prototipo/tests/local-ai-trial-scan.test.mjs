import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createScanTrial } from '../local-ai-trial.mjs';

// Exercise the actual classic-script Gmail aggregation and company creation.
// Only transport, rendering/authentication and the model are mocked. These
// fixtures never contact Gmail and contain no real account or message data.
const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const plain = (value) => JSON.parse(JSON.stringify(value));
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `missing scanner section ${start}`);
  return source.slice(a, b);
}
const scannerSource = [
  section('const SUBJECT_RULES = [', '\nconst RIGHTS ='),
  section('function adicionarAmostraIA(', '\n// Número (aproximado)'),
  section('function classificarEmail(', '\nfunction juntarEmpresasDasContas('),
  section('function estadoSerializavel(', '\nfunction guardarEstado(')
].join('\n');

function mail(id, from, subject, offset, unsubscribe = '') {
  return {
    id,
    internalDate: String(1700000000000 + offset * 1000),
    payload: {
      headers: [
        { name: 'From', value: from }, { name: 'Subject', value: subject },
        { name: 'To', value: 'PRIVATE_RECIPIENT@example.invalid' },
        { name: 'List-Unsubscribe', value: unsubscribe }
      ],
      body: { data: 'PRIVATE_BODY_MUST_NOT_BE_COPIED' },
      parts: [{ filename: 'PRIVATE_ATTACHMENT_MUST_NOT_BE_COPIED' }]
    }
  };
}
const messages = [
  mail('PRIVATE_GMAIL_ACCOUNT', 'Account Team <team@account.example>', 'Welcome to your new account', 1),
  mail('PRIVATE_GMAIL_PURCHASE', 'Merchant <sales@merchant.example>', 'Invoice for your purchase', 2),
  mail('PRIVATE_GMAIL_NEWSLETTER', 'Editorial <digest@news.example>', 'Today in our journal', 3,
    '<https://PRIVATE_UNSUBSCRIBE.example/leave?token=secret>'),
  mail('PRIVATE_GMAIL_SUPPORT', 'Support Desk <help@support.example>', 'The technician will arrive tomorrow', 4),
  ...Array.from({ length: 10 }, (_, i) => mail(`PRIVATE_GMAIL_PARCEL_${i}`,
    `${i === 9 ? 'Latest Parcel Team' : 'Parcel Team'} <sender@updates.parcel.example>`,
    `Parcel update ${i}`, i + 10)),
  mail('PRIVATE_GMAIL_PARCEL_SECRET', 'Latest Parcel Team <sender@updates.parcel.example>',
    'Parcel code 123456 for private-person@example.invalid at https://private-link.example/track', 30)
];

function scanner({ armed = false, captureFails = false } = {}) {
  const events = [], requests = [], captures = [];
  let saved = null, persisted = null, trial = null, clock = 0;
  const state = {
    empresas: [{ id: 'stale.example', kind: 'unknown', aiSuggestion: 'purchase', aiEvidence: 'order_or_shipment' }],
    contas: [], pedidos: []
  };
  const context = {
    window: {
      VetoAITrial: {
        beginScan() { events.push('begin'); return armed; },
        capture(args) {
          events.push('capture'); captures.push(args);
          if (captureFails) throw Error('FixtureCaptureFailure');
          trial = createScanTrial(args);
        },
        clear() { events.push('clear'); }
      }
    },
    performance: { now: () => (clock += 50) },
    mostrarProgresso() {}, gastosGmail: [],
    registo: Object.fromEntries(['passo', 'feito', 'aviso', 'atualizar', 'empresa'].map((key) => [key, () => {}])),
    GMAIL_QUOTA: { UNIDADES: 6000, MARGEM: .9, CUSTO_GET: 20, CUSTO_LIST: 5 },
    GMAIL_PARALELO: 10, KIND_ORDER: ['likely_account', 'purchase', 'newsletter', 'unknown'],
    knownCompanies: new Map([['merchant.example', { name: 'Known Merchant', domain: 'merchant.example', sector: 'outros' }]]),
    COMPANY_DOMAIN_ALIASES: new Map(), multiPartPublicSuffixes: new Set(['co.uk']),
    ignoredDomains: new Set(['gmail.com']),
    SECTORS: { outros: { short: 'Other' } }, SECTOR_ORDER: ['outros'],
    estado: state, contasAtivas: () => state.contas,
    tt: (text) => text, plural: (n, one, many) => n === 1 ? one : many,
    location: { hash: '', hostname: 'localhost' },
    console: { warn() {}, error() {}, info() {} },
    async listarMensagens(token) {
      assert.equal(token, 'PRIVATE_OAUTH_TOKEN');
      events.push('list'); return messages.map(({ id }) => ({ id }));
    },
    async gmailFetch(path, token) {
      assert.equal(token, 'PRIVATE_OAUTH_TOKEN'); requests.push(path);
      if (path === '/profile') return { emailAddress: 'fixture-owner@example.invalid' };
      const id = /^\/messages\/([^?]+)/.exec(path)?.[1];
      const fixture = messages.find((item) => item.id === id);
      assert.ok(fixture, `unexpected Gmail request ${path}`);
      assert.match(path, /format=metadata/);
      assert.doesNotMatch(path, /format=(?:full|raw)/);
      return fixture;
    },
    async contarEmails(query, token) {
      assert.equal(token, 'PRIVATE_OAUTH_TOKEN'); events.push('count');
      return query.startsWith('in:sent ') ? 2 : 97;
    },
    linkDeCancelamento(value) { return value ? 'https://PRIVATE_UNSUBSCRIBE.example/leave?token=secret' : ''; },
    async classificarPendentesComIA() { events.push('inline-ai'); return 0; },
    substituirEmpresas(rows, demo, email) {
      events.push('save');
      assert.equal(demo, false); assert.equal(email, 'fixture-owner@example.invalid');
      saved = rows; state.empresas = rows;
      state.contas = [{ email, empresas: rows }];
      persisted = plain(vm.estadoSerializavel());
    },
    registarEvento() {}, resumoParaEventos: () => ({})
  };
  const vm = runInNewContext(`${scannerSource}\n({ analisarCabecalhos, estadoSerializavel })`, context);
  return {
    run: () => vm.analisarCabecalhos('PRIVATE_OAUTH_TOKEN', { adicionar: false, email: null }),
    events, requests, captures, state,
    get saved() { return saved; }, get persisted() { return persisted; }, get trial() { return trial; }
  };
}

test('armed trial captures the same completed no-AI scan without invoking inline inference', async () => {
  const baseline = scanner(), candidate = scanner({ armed: true });
  await baseline.run(); await candidate.run();
  assert.deepEqual(plain(candidate.saved), plain(baseline.saved));
  assert.deepEqual(plain(candidate.requests), plain(baseline.requests));
  assert.equal(candidate.requests.length, messages.length + 1);
  assert.ok(baseline.events.includes('inline-ai'));
  assert.ok(!candidate.events.includes('inline-ai'));
  assert.equal(baseline.captures.length, 0); assert.equal(candidate.captures.length, 1);
  assert.ok(candidate.events.indexOf('save') < candidate.events.indexOf('capture'));
  assert.deepEqual(plain(candidate.saved.map(({ id, kind }) => ({ id, kind }))), [
    { id: 'account.example', kind: 'likely_account' },
    { id: 'merchant.example', kind: 'purchase' },
    { id: 'news.example', kind: 'newsletter' },
    { id: 'support.example', kind: 'unknown' },
    { id: 'parcel.example', kind: 'unknown' }
  ]);
});

test('trial inputs correlate to current unresolved companies, preserve sampling and minimise metadata', async () => {
  const scan = scanner({ armed: true }); await scan.run();
  const capture = scan.captures[0];
  assert.ok(Number.isFinite(capture.baselineMs) && capture.baselineMs >= 0);
  assert.deepEqual([...capture.candidates.map((row) => row.id)].sort(), ['parcel.example', 'support.example']);
  for (const candidate of capture.candidates) {
    assert.equal(candidate.id, candidate.domain);
    assert.ok(Object.keys(candidate).every((key) => [
      'id', 'senderName', 'domain', 'emailCount', 'recentCount', 'firstDate', 'lastDate', 'subjects'
    ].includes(key)), 'capture must use an explicit metadata allowlist');
    assert.equal(candidate.emailCount, 97, 'use whole-mailbox count, not the fetched sample count');
  }
  const parcel = capture.candidates.find((row) => row.id === 'parcel.example');
  assert.equal(parcel.subjects.length, 8);
  assert.equal(parcel.senderName, 'Latest Parcel Team');
  assert.equal(parcel.subjects[0], messages.at(-1).payload.headers[1].value);
  const prepared = scan.trial.reviewRows().find((row) => row.input.domain === 'parcel.example').input;
  assert.equal(prepared.subjects.length, 8);
  assert.equal(prepared.subjects[0], 'Parcel code [CODE] for [EMAIL] at [URL]');
  assert.match(prepared.id, /^case-\d{4}$/);
  assert.doesNotMatch(JSON.stringify(prepared), /PRIVATE_|private-person|private-link/);
  assert.ok(capture.baselineRows.every((row) => ['id', 'kind', 'evidence'].every((key) => key in row)));
  assert.deepEqual(plain(capture.getCurrentBaseline()), plain(capture.baselineRows));
  assert.equal(scan.trial.checkBaseline(capture.getCurrentBaseline()).unchanged, true);
});

test('trial state does not inherit stale suggestions or persist captured subjects and diagnostics', async () => {
  const scan = scanner({ armed: true }); await scan.run();
  assert.ok(scan.saved.every((row) => row.id !== 'stale.example' && !row.aiSuggestion));
  for (const row of scan.saved) {
    assert.ok(!('aiSubjectSamples' in row) && !('aiSenderSamples' in row));
    assert.ok(!('rawResponse' in row) && !('trial' in row));
  }
  const stored = JSON.stringify(scan.persisted);
  assert.doesNotMatch(stored, /sampleSubject|aiSubjectSamples|aiSenderSamples|rawResponse|private-person|private-link|PRIVATE_OAUTH|PRIVATE_GMAIL|PRIVATE_BODY|PRIVATE_ATTACHMENT|PRIVATE_RECIPIENT/);
  // Canonical existing unsubscribe links are outside the AI trial's storage
  // contract. Trial data must not expand the application's stored fields.
  const baseline = scanner(); await baseline.run();
  assert.deepEqual(scan.persisted, baseline.persisted);
});

test('optional trial capture failure cannot discard the completed baseline scan', async () => {
  const baseline = scanner(), brokenTrial = scanner({ armed: true, captureFails: true });
  await baseline.run(); await brokenTrial.run();
  assert.deepEqual(plain(brokenTrial.saved), plain(baseline.saved));
  assert.deepEqual(brokenTrial.persisted, baseline.persisted);
  assert.ok(!brokenTrial.events.includes('inline-ai'));
});

test('baseline integrity compares the captured snapshot with current account results', async () => {
  const scan = scanner({ armed: true }); await scan.run();
  const capture = scan.captures[0];
  const original = plain(capture.baselineRows);
  scan.state.contas[0].empresas = scan.state.contas[0].empresas.map((row, index) => index === 0
    ? { ...row, kind: 'purchase', evidence: { ...row.evidence, reason: 'Unexpected mutation' } }
    : row);
  assert.deepEqual(plain(capture.baselineRows), original, 'the saved baseline must not follow account-array replacement');
  const checked = scan.trial.checkBaseline(capture.getCurrentBaseline());
  assert.equal(checked.unchanged, false); assert.equal(checked.changedRows, 1);
  scan.state.contas = [];
  const removed = scan.trial.checkBaseline(capture.getCurrentBaseline());
  assert.equal(removed.unchanged, false); assert.equal(removed.missingRows, original.length);
});

test('the trial is released only after the Gmail revocation callback reports its result', async () => {
  for (const confirmed of [false, true]) {
    const events = [];
    let revokeCallback;
    const node = { value: 'fixture.apps.googleusercontent.com', classList: { add() {} }, disabled: false, innerHTML: '' };
    const trial = { clear() {}, releaseGmail(value) { events.push(['released', value]); } };
    const google = { accounts: { oauth2: {
      hasGrantedAllScopes: () => true,
      initTokenClient(options) {
        return { requestAccessToken() { options.callback({ access_token: 'PRIVATE_OAUTH_TOKEN' }); } };
      }
    } } };
    const context = {
      window: { google, VetoAITrial: trial }, google,
      document: { getElementById: () => node }, location: { protocol: 'http:' },
      autenticado: () => true, contasAtivas: () => [], gerarId: () => 'fixture-scan',
      analiseEmCurso: null, GMAIL_READ_SCOPE: 'gmail.readonly', tt: (text) => text,
      status: { classList: { add() {} } },
      registo: Object.fromEntries(['comecar', 'passo', 'feito', 'aviso', 'erro'].map((key) => [key, () => {}])),
      acessoGmail: {
        definir() { events.push(['token']); },
        revogar(callback) { events.push(['revoke-requested']); revokeCallback = callback; }
      },
      async analisarCabecalhos() { events.push(['baseline-complete']); },
      repor() {}, mostrarProgresso() {}, erroNaJanelaGoogle() {}
    };
    const connect = runInNewContext(section('function ligarGmail(', '\nfunction associarEmail(') + '\nligarGmail', context);
    connect(); await new Promise((resolve) => setImmediate(resolve));
    assert.equal(typeof revokeCallback, 'function');
    assert.ok(!events.some(([kind]) => kind === 'released'));
    revokeCallback(confirmed);
    assert.deepEqual(events, [['token'], ['baseline-complete'], ['revoke-requested'], ['released', confirmed]]);
  }
});

test('account changes and deletion invalidate any captured trial before replacing user data', () => {
  for (const [start, end] of [
    ['function limparTudo(', '\n/* ==========================================================================' ],
    ['function esvaziarDadosDaConta(', '\nfunction aplicarReserva('],
    ['function apagarDadosDaConta(', '\nasync function removerConta']
  ]) {
    // Account-removal helper names may differ; bound that one by its own body
    // and test the required hook before the first account mutation instead.
    const begin = source.indexOf(start);
    assert.ok(begin >= 0);
    const body = end.includes('removerConta')
      ? source.slice(begin, source.indexOf('estado.pedidos =', begin))
      : section(start, end);
    assert.match(body, /VetoAITrial\?\.clear\?\.\(/, `${start} must invalidate the captured trial`);
  }
});
