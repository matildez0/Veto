import './local-ai-trial-ui.mjs?v=11.0';

// Deliberately tiny functional fixture, never an accuracy validation set.
export function fictionalScan() {
  const inputs = [
    ['cedar.example', 'Cedar', ['Your login code expires shortly', 'A sign-in from a new browser was detected']],
    ['aurora.example', 'Aurora', ['A tua chave de acesso foi renovada', 'O novo dispositivo foi associado ao teu perfil']],
    ['birch.example', 'Birch', ['Your parcel has left our warehouse', 'Your collection point has your package']],
    ['lima.example', 'Lima', ['O valor pago será reembolsado', 'A devolução do artigo foi aceite']],
    ['morrow.example', 'Morrow', ['The Sunday read: five stories worth your time', 'Our latest editorial picks']],
    ['caderno.example', 'Caderno', ['A leitura recomendada desta quinzena', 'Cinco textos escolhidos pela redação']],
    ['field.example', 'Field', ['The engineer confirmed the site visit', 'The inspection will take place on Tuesday']],
    ['arquivo.example', 'Arquivo', ['A certidão pedida está disponível', 'Pode levantar o documento durante o horário de atendimento']]
  ];
  const candidates = inputs.map(([id, senderName, subjects]) => ({ id, domain: id, senderName, subjects, emailCount: 6, recentCount: 2, activitySpanDays: 42 }));
  const baselineRows = candidates.map(({ id }) => ({ id, kind: 'unknown', evidence: { count: 6, reason: 'No matching scanner rule in this fixture' } }));
  baselineRows.push({ id: 'already-known.example', kind: 'purchase', evidence: { reason: 'Existing scanner purchase evidence' } });
  return { candidates, baselineRows };
}

document.getElementById('load-fixture')?.addEventListener('click', () => {
  const api = window.VetoAITrial;
  const status = document.getElementById('fixture-status');
  if (!api?.isArmed()) { status.textContent = 'Carrega primeiro em “Preparar próxima análise”.'; return; }
  const fixture = fictionalScan();
  const scanId = 'synthetic-fixture';
  api.beginScan(scanId);
  api.capture({ ...fixture, source: 'synthetic-fixture', scanId, baselineMs: 0, getCurrentBaseline: () => structuredClone(fixture.baselineRows) });
  // No OAuth credential exists on this fictional page.
  api.releaseGmail(true, scanId);
  status.textContent = 'Amostra fictícia preparada. Não foi feita qualquer ligação ao Gmail.';
  api.open();
});
