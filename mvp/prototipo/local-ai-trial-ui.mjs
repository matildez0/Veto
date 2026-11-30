/** Local-only, opt-in trial UI. Mail metadata stays in this page's memory. */
import { createScanTrial, TRIAL_CONFIG_ID } from './local-ai-trial.mjs';
import { DEFAULT_GUARD_OPTIONS } from './local-llm-guard.mjs';

const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const t = (pt, en) => document.documentElement.lang.startsWith('pt') ? pt : en;
const label = (kind) => ({
  likely_account: t('Conta provável', 'Likely account'), purchase: t('Compra', 'Purchase'),
  newsletter: 'Newsletter', unknown: t('Sem evidência suficiente', 'Insufficient evidence'),
  indeterminate: t('Não consigo avaliar estes assuntos', 'Cannot assess these subjects')
})[kind] || '—';
const percent = (value) => value === null || value === undefined ? '—' : `${(value * 100).toFixed(1)}%`;
const seconds = (value) => value === null || value === undefined ? '—' : `${(value / 1000).toFixed(1)} s`;
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, action, handler) {
  const node = el('button', text);
  node.type = 'button'; node.dataset.trial = action;
  node.addEventListener('click', handler);
  return node;
}

// Exported for browser fixture tests; no private rows are placed on window.
export function mountTrialUI(controls, banner, { model = () => window.VetoLocalModel } = {}) {
  let armed = false, capturing = false, trial = null, scanId = null, generation = 0;
  let accessReleased = false, consent = false, controller = null, currentBaseline = null;
  let source = 'gmail-snapshot', limit = 20, message = '', progress = '', nodes = {};
  let labelledAt = null, reviewMs = null;
  const dialog = el('dialog', undefined, 'veto-trial');
  dialog.setAttribute('aria-labelledby', 'ai-trial-title');
  document.body.append(dialog);
  const style = el('style');
  style.textContent = `
    .veto-trial, .veto-trial-controls, #ai-trial-banner {font:14px/1.5 system-ui,sans-serif;color:#eee9f2}
    .veto-trial {background:#211b26;border:1px solid #7d6e8d;border-radius:16px;padding:24px;width:min(1000px,94vw);max-height:90vh;overflow:auto}
    .veto-trial::backdrop {background:rgb(0 0 0 / .7)}
    .veto-trial h2 {font-size:23px;margin:0 0 12px}.veto-trial h3 {font-size:17px;margin:20px 0 8px}
    .veto-trial p {margin:8px 0}.veto-trial details {border:1px solid #665b70;border-radius:8px;padding:10px;margin:12px 0}
    .veto-trial ul {list-style:disc;padding-left:22px}.veto-trial ol {list-style:decimal;padding-left:26px}
    .veto-trial button,.veto-trial select,.veto-trial-controls button,.veto-trial-controls select,#ai-trial-banner button {background:#302638;color:#fff;border:1px solid #8a7b98;border-radius:8px;padding:9px 13px;margin:4px 8px 4px 0;cursor:pointer}
    .veto-trial button:disabled,.veto-trial select:disabled {opacity:.55;cursor:default}
    .veto-trial button:focus-visible,.veto-trial select:focus-visible,.veto-trial-controls button:focus-visible {outline:3px solid #c2ea5d;outline-offset:3px}
    .veto-trial .primary {background:#c2ea5d;color:#18131b;font-weight:700}
    .veto-trial .row {border:1px solid #665b70;border-radius:10px;padding:14px;margin:12px 0;overflow-wrap:anywhere}
    .veto-trial .row h3 {margin:0 0 8px}.veto-trial .result {border-top:1px solid #665b70;margin-top:12px;padding-top:8px}
    .veto-trial .muted,.veto-trial-controls .muted {color:#bcb2c5;font-size:12px}
    .veto-trial .status {border-left:3px solid #c2ea5d;padding:8px 12px;background:#302638}
    .veto-trial table {border-collapse:collapse;width:100%;margin:12px 0;font-size:13px}
    .veto-trial th,.veto-trial td {border-bottom:1px solid #665b70;text-align:left;padding:8px;vertical-align:top}
    .veto-trial .table-scroll {overflow-x:auto}.veto-trial .actions {display:flex;gap:8px;flex-wrap:wrap;margin:15px 0}
    .veto-trial input[type=checkbox] {width:18px;height:18px;margin-right:8px;vertical-align:middle}
    .veto-trial-controls {border-top:1px solid #665b70;margin-top:18px;padding-top:14px}
    #ai-trial-banner {position:fixed;bottom:22px;right:22px;z-index:39;max-width:360px;padding:14px;background:#302638;border:1px solid #c2ea5d;border-radius:12px;box-shadow:0 6px 25px #0008}
  `;
  document.head.append(style);

  function updateActions() {
    const s = trial?.score();
    if (nodes.count && s) nodes.count.textContent = t(
      `${s.review.labelledRows}/${s.population.selectedRows} casos revistos.`,
      `${s.review.labelledRows}/${s.population.selectedRows} cases reviewed.`);
    if (nodes.run && s) nodes.run.disabled = s.run.state !== 'labelling' || !accessReleased || !consent
      || s.review.unreviewedRows !== 0 || s.population.selectedRows === 0;
    if (nodes.status) nodes.status.textContent = message || progress;
  }
  function renderControls() {
    controls.hidden = !local;
    if (!local) return;
    controls.className = 'veto-trial-controls'; controls.replaceChildren();
    controls.append(el('h3', t('Comparação local: IA vs. sem IA', 'Local comparison: AI vs. no AI')));
    controls.append(el('p', t(
      'Prepara a próxima análise. O Veto guarda primeiro o resultado sem IA; depois revês uma amostra antes de executar a IA. Os assuntos do ensaio ficam apenas nesta página.',
      'Prepare the next scan. Veto saves the no-AI result first; you then review a sample before running AI. Trial subjects stay only in this page.')));
    const size = el('select'); size.setAttribute('aria-label', t('Máximo de casos', 'Maximum cases')); size.dataset.trial = 'limit';
    for (const n of [20, 40, 80]) { const o = el('option', t(`Até ${n} casos`, `Up to ${n} cases`)); o.value = String(n); size.append(o); }
    size.value = String(limit); size.disabled = capturing || !!trial;
    size.addEventListener('change', () => { limit = Number(size.value); });
    controls.append(size);
    const arm = button(armed ? t('Cancelar preparação', 'Cancel preparation') : t('Preparar próxima análise', 'Prepare next scan'), 'arm', () => {
      if (trial || capturing) return;
      armed = !armed; message = ''; renderControls();
    });
    arm.disabled = capturing || !!trial; controls.append(arm);
    controls.append(el('p', armed ? t('Preparado. Agora liga o Gmail e inicia uma análise.', 'Ready. Now connect Gmail and start a scan.')
      : t('Só funciona neste servidor local; não ativa a IA nas análises normais.', 'Only available on this local server; it does not enable AI for normal scans.'), 'muted'));
    if (trial) controls.append(button(t('Abrir comparação', 'Open comparison'), 'open', open));
    banner.hidden = !trial;
    if (trial) {
      banner.replaceChildren(el('strong', t('Comparação de IA disponível', 'AI comparison available')));
      banner.append(el('p', t('Revê a amostra desta análise e mede as sugestões adicionais.', 'Review this scan’s sample and measure additional suggestions.')));
      banner.append(button(t('Abrir comparação', 'Open comparison'), 'open-banner', open));
    }
  }
  function renderSummary(summary) {
    const section = el('section');
    section.append(el('h3', t('Resultados da comparação', 'Comparison results')));
    section.append(el('p', t(
      'Apenas a amostra de empresas que ficaram sem classificação. A simulação aceita todas as sugestões; os resultados reais da aplicação continuam iguais.',
      'Only the sample of previously unresolved companies. The simulation accepts all suggestions; actual application results remain unchanged.')));
    const table = el('table');
    const header = el('tr');
    for (const name of ['', t('Sem IA', 'No AI'), t('Modelo sem validação', 'Raw model'), t('IA + validação', 'AI + guard')]) header.append(el('th', name));
    const thead = el('thead'); thead.append(header); table.append(thead);
    const m = summary.model, f = summary.final;
    const entries = [
      [t('Sugestões corretas adicionadas', 'Correct added suggestions'), '0', m.correctAddedSuggestions, f.correctAddedSuggestions],
      [t('Sugestões incorretas adicionadas', 'Incorrect added suggestions'), '0', m.incorrectAddedSuggestions, f.incorrectAddedSuggestions],
      [t('Precisão das sugestões avaliáveis', 'Precision of assessable suggestions'), '—', percent(m.suggestionPrecision), percent(f.suggestionPrecision)],
      [t('Relações positivas por identificar', 'Positive relationships still missed'), f.positiveReferenceRows, m.missedPositiveRelationships, f.missedPositiveRelationships],
      [t('Falsos positivos em unknown', 'False positives on unknown'), '0', `${m.unknownFalsePositives}/${m.unknownReferenceRows}`, `${f.unknownFalsePositives}/${f.unknownReferenceRows}`],
      [t('Corretos na simulação', 'Correct in simulation'), `${f.baselineCorrect}/${f.evaluatedRows}`, `${m.simulatedCorrect}/${m.evaluatedRows}`, `${f.simulatedCorrect}/${f.evaluatedRows}`],
      [t('Cobertura da amostra inteira', 'Coverage of the whole sample'), '0%', percent(m.coverage), percent(f.coverage)]
    ];
    const body = el('tbody');
    for (const values of entries) { const row = el('tr'); values.forEach((v) => row.append(el('td', String(v)))); body.append(row); }
    table.append(body); const scroll = el('div', undefined, 'table-scroll'); scroll.append(table); section.append(scroll);
    if (f.suggestionPrecisionCi) section.append(el('p', t(
      `Intervalo de Wilson a 95% da precisão das sugestões: ${percent(f.suggestionPrecisionCi.low)}–${percent(f.suggestionPrecisionCi.high)}. Uma amostra pequena não certifica precisão futura.`,
      `95% Wilson interval for suggestion precision: ${percent(f.suggestionPrecisionCi.low)}–${percent(f.suggestionPrecisionCi.high)}. A small sample does not establish future precision.`), 'muted'));
    section.append(el('p', t(
      `Excluídos da precisão: ${f.excludedRows}. Correções após revelar: ${summary.review.postRevealEditedRows} (os rótulos iniciais continuam a ser usados).`,
      `Excluded from precision: ${f.excludedRows}. Edited after reveal: ${summary.review.postRevealEditedRows} (initial labels remain the scoring reference).`)));
    section.append(el('p', t(
      `Respostas válidas: ${summary.run.validOutputs}; falhas de formato: ${summary.run.formatFailures}; falhas do motor: ${summary.run.engineFailures}; sem resultado: ${summary.run.pendingRows}.`,
      `Valid responses: ${summary.run.validOutputs}; format failures: ${summary.run.formatFailures}; engine failures: ${summary.run.engineFailures}; missing results: ${summary.run.pendingRows}.`)));
    section.append(el('p', t(
      `Análise sem IA: ${seconds(summary.timing.baselineMs)}. Preparação do modelo: ${seconds(summary.timing.modelLoadMs)}. Inferência: ${seconds(summary.timing.inferenceMs)}. Tempo adicional total: ${seconds(summary.timing.totalMs)}. Tempo decorrido na revisão: ${seconds(reviewMs)} (inclui pausas).`,
      `No-AI scan: ${seconds(summary.timing.baselineMs)}. Model setup: ${seconds(summary.timing.modelLoadMs)}. Inference: ${seconds(summary.timing.inferenceMs)}. Total added time: ${seconds(summary.timing.totalMs)}. Elapsed review time: ${seconds(reviewMs)} (includes breaks).`)));
    section.append(el('p', summary.baselineIntegrity.unchanged === true
      ? t('Verificado: as classificações e evidências da análise original continuam iguais.', 'Verified: original scan classifications and evidence are unchanged.')
      : t('A integridade da análise original não foi confirmada. Não uses esta execução para concluir que a IA melhora o scanner.', 'Original scan integrity was not confirmed. Do not use this run to conclude that AI improves the scanner.'), 'status'));
    if (!summary.run.complete) section.append(el('p', t('Execução incompleta. Os casos em falta não são abstenções válidas.', 'Incomplete run. Missing cases are not valid abstentions.'), 'status'));
    return section;
  }
  function renderDialog() {
    if (!trial) return;
    const summary = trial.score(); nodes = {};
    dialog.replaceChildren();
    const heading = el('h2', t('Comparar IA com esta análise', 'Compare AI with this scan')); heading.id = 'ai-trial-title'; dialog.append(heading);
    dialog.append(el('p', source === 'synthetic-fixture'
      ? t('Amostra fictícia: teste funcional, sem ligação ao Gmail.', 'Fictional sample: functional test, no Gmail connection.')
      : t('Amostra desta análise Gmail, mantida só em memória. Recarregar ou sair apaga o ensaio.', 'Sample from this Gmail scan, held only in memory. Reloading or signing out clears the trial.')));
    const p = summary.population;
    dialog.append(el('p', t(
      `${p.baselineRows} empresas na análise; ${p.alreadyClassified} já classificadas; ${p.unresolvedRows} sem tipo claro. ${p.selectedRows}/${p.eligibleRows} elegíveis selecionadas aleatoriamente antes da revisão. Sem assuntos utilizáveis: ${p.noUsableSubjects}.`,
      `${p.baselineRows} companies scanned; ${p.alreadyClassified} already classified; ${p.unresolvedRows} unresolved. ${p.selectedRows}/${p.eligibleRows} eligible cases sampled before review. No usable subjects: ${p.noUsableSubjects}.`)));
    const guide = el('details'); guide.append(el('summary', t('Como atribuir os rótulos', 'How to label cases')));
    const list = el('ul');
    for (const item of [
      t('Conta provável: criação, autenticação ou gestão de uma conta pessoal. Acesso a um documento ou rastreio não basta.', 'Likely account: creating, authenticating or managing a personal account. Access to a document or tracking page is insufficient.'),
      t('Compra: encomenda, envio comercial, cobrança ou reembolso efetivo. Uma oferta ou recolha pública não basta.', 'Purchase: an actual order, commercial shipment, charge or refund. An offer or civic collection is insufficient.'),
      t('Newsletter: edição recorrente, resumo, seleção editorial ou publicidade. Um título isolado ou aviso genérico não basta. Em assuntos mistos: conta, depois compra, depois newsletter.', 'Newsletter: recurring edition, digest, curated editorial selection or promotional mail. An isolated headline or generic notice is insufficient. Mixed subjects: account, then purchase, then newsletter.'),
      t('Sem evidência suficiente (unknown): assuntos legíveis que não estabelecem essas relações. Não é uma falha.', 'Insufficient evidence (unknown): readable subjects that do not establish those relationships. This is not a failure.'),
      t('Não consigo avaliar: apenas se truncagem, sanitização ou idioma impedirem a revisão. É uma exclusão da avaliação, não uma quinta categoria da aplicação.', 'Cannot assess: only if truncation, sanitization or language prevents review. This excludes the case from evaluation; it is not a fifth application category.'),
      t('Usa os assuntos mostrados. Nomes, domínios e frequência não provam uma relação. Não consultes a resposta da IA antes de guardar os rótulos.', 'Use the displayed subjects. Names, domains and frequency do not establish a relationship. Do not consult AI answers before saving labels.')
    ]) list.append(el('li', item));
    guide.append(list); dialog.append(guide);
    if (!accessReleased) dialog.append(el('p', t('A aguardar confirmação de cancelamento do acesso ao Gmail. A IA permanece bloqueada.', 'Waiting for Gmail access revocation confirmation. AI remains blocked.'), 'status'));
    nodes.status = el('p', message || progress, 'status'); nodes.status.setAttribute('role', 'status'); dialog.append(nodes.status);
    if (summary.run.revealed) dialog.append(renderSummary(summary));
    const rows = el('div');
    for (const row of trial.reviewRows()) {
      const card = el('section', undefined, 'row'); card.dataset.caseId = row.id;
      card.append(el('h3', `${row.id} · ${row.input.senderName || row.input.domain}`));
      card.append(el('p', row.input.domain, 'muted'));
      const subjects = el('ol'); row.input.subjects.forEach((subject) => subjects.append(el('li', subject))); card.append(subjects);
      card.append(el('p', t(`${row.input.emailCount} mensagens; ${row.input.recentCount} recentes; período de ${row.input.activitySpanDays} dias.`,
        `${row.input.emailCount} messages; ${row.input.recentCount} recent; span of ${row.input.activitySpanDays} days.`), 'muted'));
      const select = el('select'); select.dataset.reference = row.id;
      select.setAttribute('aria-label', `${t('Rótulo de referência', 'Reference label')} ${row.id}`);
      const blank = el('option', t('Escolher rótulo…', 'Choose a label…')); blank.value = ''; blank.disabled = true; select.append(blank);
      for (const kind of ['likely_account', 'purchase', 'newsletter', 'unknown', 'indeterminate']) { const o = el('option', label(kind)); o.value = kind; select.append(o); }
      select.value = row.correctedLabel || row.label || ''; select.disabled = summary.run.state !== 'labelling' && !summary.run.revealed;
      select.addEventListener('change', () => {
        trial.setLabel(row.id, select.value);
        if (trial.score().run.revealed) renderDialog(); else updateActions();
      });
      card.append(select);
      if (row.correctionCount) card.append(el('p', t(`Rótulo inicial preservado: ${label(row.label)}.`, `Initial label preserved: ${label(row.label)}.`), 'muted'));
      if (summary.run.revealed) {
        const result = row.result;
        const detail = el('div', undefined, 'result');
        detail.append(el('p', t(`IA + validação: ${label(result?.kind)}. Modelo sem validação: ${label(result?.modelKind)}.`,
          `AI + guard: ${label(result?.kind)}. Raw model: ${label(result?.modelKind)}.`)));
        detail.append(el('p', `${t('Estado', 'Status')}: ${result?.status || 'pending'} · ${t('Assuntos de suporte', 'Supporting subjects')}: ${result?.subjectIndices?.map((i) => `#${i + 1}`).join(', ') || '—'}`, 'muted'));
        card.append(detail);
      }
      rows.append(card);
    }
    dialog.append(rows);
    nodes.count = el('p'); dialog.append(nodes.count);
    if (summary.run.state === 'labelling') {
      const consentLabel = el('label'); const check = el('input'); check.type = 'checkbox'; check.dataset.trial = 'consent'; check.checked = consent;
      check.addEventListener('change', () => { consent = check.checked; updateActions(); });
      consentLabel.append(check, document.createTextNode(t(
        'Autorizo executar a IA local nesta amostra sanitizada. Os rótulos ficam fixos antes de ver as sugestões. O modelo pode precisar de descarregar cerca de 1,08 GB.',
        'I agree to run local AI on this sanitized sample. Labels are frozen before suggestions are shown. The model may need to download about 1.08 GB.')));
      dialog.append(consentLabel);
    }
    const actions = el('div', undefined, 'actions');
    if (summary.run.state === 'labelling') {
      nodes.run = button(t('Guardar rótulos e executar IA', 'Save labels and run AI'), 'run', run); nodes.run.className = 'primary'; actions.append(nodes.run);
    }
    if (summary.run.state === 'running') actions.append(button(t('Cancelar IA', 'Cancel AI'), 'cancel', () => controller?.abort()));
    if (summary.run.revealed) actions.append(button(t('Guardar relatório sem conteúdo de email', 'Save report without email content'), 'export', save));
    actions.append(button(t('Fechar', 'Close'), 'close', () => dialog.close()));
    actions.append(button(t('Apagar ensaio desta página', 'Clear this trial'), 'clear', () => clear()));
    dialog.append(actions); updateActions();
  }
  function open() {
    if (!trial) return;
    if (!labelledAt) labelledAt = performance.now();
    renderDialog(); if (!dialog.open) dialog.showModal();
  }
  async function run() {
    const instance = trial;
    if (!instance || !accessReleased || !consent || instance.score().review.unreviewedRows) return;
    const api = model();
    if (!api) { message = t('O módulo de IA não carregou. Atualiza a página depois de confirmar a instalação.', 'The AI module did not load. Check setup and refresh.'); updateActions(); return; }
    try { instance.assertBaseline(currentBaseline()); instance.start(); }
    catch { message = t('Os dados desta análise mudaram. Inicia uma nova comparação.', 'Scan data changed. Start a new comparison.'); updateActions(); return; }
    const mine = generation; controller = new AbortController(); const signal = controller.signal;
    const started = performance.now(); let loadMs = null, readyAt = null, outcome = 'completed';
    reviewMs = labelledAt === null ? 0 : Math.round(started - labelledAt);
    message = ''; progress = t('A verificar compatibilidade…', 'Checking compatibility…'); renderDialog();
    try {
      const support = await api.checkSupport({ signal });
      if (signal.aborted) throw signal.reason;
      if (!support.supported) { const e = new Error('Unsupported'); e.name = 'UnsupportedError'; throw e; }
      await api.classify(instance.inputRows(), (event) => {
        if (mine !== generation || signal.aborted) return;
        if (event.phase === 'ready') { loadMs = event.loadMs; readyAt = performance.now(); }
        if (event.phase === 'download') progress = `${t('A preparar o modelo local', 'Preparing local model')} ${event.percent === null ? '' : `${event.percent}%`}`;
        if (event.phase === 'classify') progress = `${t('A classificar', 'Classifying')}: ${event.current}/${event.total}`;
        updateActions();
      }, {
        configId: TRIAL_CONFIG_ID, guardOptions: DEFAULT_GUARD_OPTIONS, signal,
        onRecord: (result, diagnostic) => { if (mine === generation && !signal.aborted) instance.recordResult(result, diagnostic); }
      });
    } catch (error) {
      outcome = signal.aborted || error?.name === 'AbortError' ? 'cancelled' : 'failed';
      if (mine !== generation) return;
      message = outcome === 'cancelled' ? t('IA cancelada. Os resultados sem IA mantêm-se.', 'AI cancelled. No-AI results are preserved.')
        : error?.name === 'RuntimeSetupError' ? t('Falta o runtime local. Executa: node mvp/prototipo/tools/setup-local-ai-runtime.mjs. Depois prepara uma nova comparação.', 'Local runtime missing. Run: node mvp/prototipo/tools/setup-local-ai-runtime.mjs. Then prepare a new comparison.')
        : error?.name === 'TimeoutError' ? t('A IA excedeu o tempo limite. A análise sem IA está disponível.', 'AI exceeded the time limit. The no-AI scan is available.')
        : error?.name === 'UnsupportedError' ? t('Este navegador não disponibiliza WebGPU compatível.', 'This browser does not provide compatible WebGPU.')
        : t('A execução de IA falhou. O relatório separa as falhas das abstenções.', 'AI execution failed. The report separates failures from abstentions.');
    } finally {
      if (mine === generation) {
        const elapsed = Math.round(performance.now() - started);
        try {
          instance.finish(outcome, { modelLoadMs: loadMs, inferenceMs: readyAt === null ? null : Math.round(performance.now() - readyAt), totalMs: elapsed });
        } catch { instance.finish('failed', { modelLoadMs: loadMs, totalMs: elapsed }); }
        try { instance.checkBaseline(currentBaseline()); } catch { instance.invalidateBaselineCheck(); }
        instance.reveal(); controller = null;
        if (!message) message = t('Comparação concluída. Revê os acertos, erros e casos sem sugestão.', 'Comparison complete. Review correct, incorrect and unresolved cases.');
        renderDialog(); renderControls();
        try { await api.dispose(); } catch { /* no Gmail operation depends on model disposal */ }
      }
    }
  }
  function save() {
    if (!trial?.score().run.revealed) return;
    try { trial.checkBaseline(currentBaseline()); } catch { trial.invalidateBaselineCheck(); }
    const report = trial.exportReport();
    report.summary.timing.humanReviewMs = reviewMs;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = el('a'); link.href = url;
    link.download = `veto-ai-trial-${source}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function clear(_reason, preserveArm = false) {
    const wasArmed = armed;
    generation++; controller?.abort(); controller = null;
    // Termination clears model context; disk-cached public model files stay cached.
    try { Promise.resolve(model()?.dispose()).catch(() => {}); } catch { /* nothing to dispose */ }
    trial = null; currentBaseline = null; scanId = null; accessReleased = false; capturing = false;
    consent = false; message = ''; progress = ''; labelledAt = null; reviewMs = null;
    armed = preserveArm && wasArmed;
    dialog.close(); dialog.replaceChildren(); renderControls();
  }
  const api = Object.freeze({
    isArmed: () => local && armed,
    beforeConnect() { clear('new-scan', true); },
    beginScan(id) {
      const active = local && armed;
      clear('new-scan', true); armed = false; capturing = active; scanId = active ? id : null; renderControls(); return active;
    },
    capture(options) {
      if (!local || !capturing || options.scanId !== scanId) throw new Error('TRIAL_NOT_ARMED');
      source = options.source === 'synthetic-fixture' ? 'synthetic-fixture' : 'gmail-snapshot';
      const random = new Uint32Array(1); crypto.getRandomValues(random);
      trial = createScanTrial({ ...options, source, limit, sampleSeed: random[0] });
      currentBaseline = options.getCurrentBaseline;
      if (typeof currentBaseline !== 'function') { trial = null; throw new Error('TRIAL_BASELINE_READER_REQUIRED'); }
      capturing = false; message = ''; renderControls();
    },
    releaseGmail(confirmed, id) {
      if (!trial || id !== scanId) return;
      accessReleased = confirmed === true;
      message = accessReleased ? '' : t('O Google não confirmou a revogação. Este ensaio não pode executar IA; conserva a análise sem IA e repete o ensaio após resolver a ligação.', 'Google did not confirm revocation. This trial cannot run AI; keep the no-AI scan and repeat after resolving access.');
      if (dialog.open) renderDialog();
    },
    scanFailed(id) { if (scanId === id) clear('scan-failed'); },
    clear, open
  });
  renderControls();
  document.addEventListener('veto:languagechange', () => { renderControls(); if (dialog.open) renderDialog(); });
  window.addEventListener('pagehide', () => clear('pagehide'));
  return api;
}

const controls = document.getElementById('ai-trial-controls');
const banner = document.getElementById('ai-trial-banner');
if (local && controls && banner) window.VetoAITrial = mountTrialUI(controls, banner);
