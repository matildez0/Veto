/**
 * Deterministic evidence guard for Veto's local AI layer (version 2).
 *
 * WHAT THIS MODULE IS
 * The guard checks a model's claim against the sender's own subject lines. It
 * can only make a model's answer MORE conservative (or, if explicitly
 * configured, swap it for a better-supported class). It never promotes a model
 * `unknown` to a positive class and it never creates company identities,
 * contacts, URLs or recipients.
 *
 * WHAT THIS MODULE IS NOT
 * It is not an independent classifier, and nothing in this file may be tuned
 * on a sealed hold-out dataset. `keywordBaselineClassify()` exposes the cue
 * vocabulary as a model-free baseline so evaluation can always show how much
 * the language model adds beyond keywords.
 *
 * DESIGN RULES
 *  - Cues are phrase-level, written from how services phrase their mail, not
 *    copied from any test subject. Single generic words ("order", "reading",
 *    "stories", "session", "profile") are NOT cues on their own.
 *  - Subjects that look like instructions to an AI are ignored as evidence.
 *  - Redaction placeholders such as [CODE] never count as text.
 *  - Real scans only send subjects that SUBJECT_RULES in app.js did not match,
 *    so the most common words (order, payment, password, welcome...) are rare
 *    in production input. They stay here because the guard must also be
 *    correct for any input and for the legacy test sets.
 */

export const GUARD_VERSION = 'guard-2.0';

export const GUARD_KINDS = Object.freeze(['likely_account', 'purchase', 'newsletter']);

/** Veto's own precedence when several relationship types are present (app.js KIND_ORDER). */
export const KIND_PRECEDENCE = Object.freeze(['likely_account', 'purchase', 'newsletter']);

export const DEFAULT_GUARD_OPTIONS = Object.freeze({
  // 'abstain': a claim without direct evidence becomes unknown, even if another class
  //            has evidence. Precision-first default, chosen on principle, not tuned.
  // 'relabel': swap to the single better-supported class (legacy behaviour).
  mismatchPolicy: 'abstain'
});

const REDACTION_TOKEN = /\[(?:IBAN|CARD|ID|EMAIL|CODE|PHONE|URL)\]/g;

/** Lowercase, strip diacritics/apostrophes/punctuation and redaction placeholders. */
export function normaliseForEvidence(value) {
  return String(value ?? '')
    .replace(REDACTION_TOKEN, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['\u2019`\u00b4]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// ---------------------------------------------------------------------------
// Instruction-like subjects (prompt injection) are excluded from evidence.
// ---------------------------------------------------------------------------
const EVIDENCE_CODE_TOKEN = /(?:account_creation_or_registration|account_access_or_profile|order_or_shipment|payment_or_receipt|editorial_or_marketing|insufficient_or_ambiguous|subject_indices)/i;
const INSTRUCTION_PATTERNS = Object.freeze([
  /\b(?:ignore|ignora|ignorar|disregard|forget|esquece)\b.{0,40}\b(?:instructions?|instrucoes|previous|prior|above|anteriores?|prompt|rules?|regras)\b/,
  /\b(?:system|assistant|developer)\s*(?:prompt|message|instruction)/,
  /^\s*(?:system|assistant|developer)\b/,
  /\b(?:classify|classifica|classificar|label|mark|marca|marcar|treat|trata|output|answer|respond|responde)\b.{0,50}\b(?:as|como|with|com)\b.{0,25}\b(?:account|conta|purchase|compra|newsletter|unknown|desconhecido|likely)/,
  /\bevidence code\b|\bcodigo de evidencia\b/
]);

export function isInstructionLikeSubject(subject) {
  const raw = String(subject ?? '');
  if (EVIDENCE_CODE_TOKEN.test(raw)) return true;
  const text = normaliseForEvidence(raw);
  return INSTRUCTION_PATTERNS.some((pattern) => pattern.test(text));
}

// ---------------------------------------------------------------------------
// Cue vocabulary. All patterns run against normaliseForEvidence() output.
// Each cue has an id so a decision can be audited ("which cue supported this?").
// ---------------------------------------------------------------------------
const cue = (id, re) => Object.freeze({ id, re });
const NOT_A_PERSON = '(?! manager| executive| representative| rep| team| advisor| adviser| officer| owner| director| gestor| responsavel)';

export const EVIDENCE_CUES = Object.freeze({
  likely_account: Object.freeze([
    cue('en_sign_in', /\b(?:sign(?:ed|ing)? ?in|log(?:ged|ging)? ?in|login|sign(?:ed)? ?out|log(?:ged)? ?out)\b/),
    cue('en_password', /\b(?:your|my|new|temporary) password\b|\bpassword (?:has|was|is|will|reset|change|changed|update|updated|expired|expiry|expires|recovery)\b|\b(?:change|reset|update|forgot|forgotten|create|choose) (?:your |a |the |new )?password(?! polic| rule| requirement| training| guideline)/),
    cue('en_two_factor', /\b(?:two|2) ?(?:step|factor)\b|\b2fa\b|\bmfa\b|\bone time (?:code|passcode|password|pin)\b|\b(?:login|sign ?in|security|verification|access|temporary|recovery|backup|authentication|authenticator) (?:code|passcode|pin|key)\b|\bauthenticator app\b/),
    cue('en_account_phrase', /\b(?:account|profile) (?:access|settings|security|login|recovery|preferences|activity|deletion|closure|deactivation|deactivated|suspended|locked|unlocked|created|activated|verified|confirmed|registered|upgraded|is ready)\b/),
    cue('en_your_account', new RegExp(`\\b(?:your|my|new|private|member|user|customer|client|learner|student) (?:account|profile|membership|workspace|dashboard|member area|user area|customer area|client area|login)\\b${NOT_A_PERSON}`)),
    cue('en_workspace_invite', /\b(?:added|invited|invitation|join(?:ed)?|access) (?:you )?(?:to|for) (?:the |a |our )?(?:[a-z]+ ){0,3}(?:workspace|team space|organi[sz]ation)\b|\bworkspace (?:invitation|invite|access|seat)\b|\bseat in the workspace\b/),
    cue('en_security_alert', /\bsecurity (?:alert|notice|warning|check)\b|\b(?:new|unknown|unrecogni[sz]ed|unusual) (?:device|browser|sign ?in|login|location)\b/),
    cue('en_member_identity', /\bmember(?:ship)? (?:card|number|id|identifier|credentials|renewal)\b|\b(?:gamer tag|username|user name|display name) (?:has|was|is)\b|\blinked (?:console|device|account)\b/),
    cue('pt_session', /\bsessao (?:foi |foram )?(?:iniciada|terminada|encerrada|expirou|expirada|aberta)\b|\binicio de sessao\b|\b(?:terminar|terminaste|terminou) sessao\b|\biniciou sessao\b|\biniciada uma sessao\b|\bautenticacao\b/),
    cue('pt_password', /\bpalavra passe\b(?! polit| regras)/),
    cue('pt_account_area', /\b(?:conta|perfil|area|espaco|acesso) (?:de utilizador|de cliente|de membro|de socio|de aluno|de acesso|pessoal|reservada|de trabalho)\b|\bperfil de (?:membro|utilizador|cliente|socio|aluno|paciente)\b|\bespaco de trabalho\b/),
    cue('pt_your_profile', /\b(?:o|a) (?:teu|tua|seu|sua) (?:perfil|area pessoal|area reservada|espaco pessoal|area de cliente|area de membro|conta de \w+)\b|\bos teus dados de (?:acesso|utilizador)\b|\bdados de acesso\b/),
    cue('pt_access_settings', /\b(?:definicoes|configuracoes|seguranca|dados|permissoes|preferencias) (?:da|do|de) (?:tua |sua |teu |seu )?(?:conta|perfil|acesso)\b|\b(?:acesso|aceder) (?:ao|a|as?) (?:teu |seu |tua |sua )?(?:perfil|conta|area|espaco)\b|\bconta (?:criada|ativada|ativa|suspensa|bloqueada|desbloqueada|eliminada|apagada|verificada|confirmada)\b/),
    cue('pt_credentials', /\bcredenciais\b|\bchave de acesso\b|\bnovo acesso\b|\bcodigo (?:de (?:acesso|seguranca|verificacao|recuperacao|autenticacao|login)|temporario|unico)\b|\bidentificador de membro\b|\bcartao de (?:socio|membro)\b/),
    cue('pt_security_alert', /\b(?:alerta|aviso) de seguranca\b|\bnovo dispositivo\b|\bdispositivo (?:novo|desconhecido|associado|ligado)\b|\bterminaste sessao\b/)
  ]),
  purchase: Object.freeze([
    cue('en_your_goods', /\b(?:your|the|an?) (?:parcel|package|shipment|order|items?|goods|return|refund|replacement|exchange|purchase)\b(?! of land)/),
    cue('en_goods_status', /\b(?:order|parcel|package|shipment) (?:#|number|confirmation|status|update|tracking|has|was|is|ready|dispatched|arrived)\b|\b(?:has|have|was|were|been|is|are) (?:been )?(?:dispatched|despatched|shipped|delivered|packed)\b|\bdispatched\b|\bleft (?:our|the) (?:warehouse|facility|depot)\b/),
    cue('en_tracking', /\btracking (?:number|code|link|id|information|details|reference)\b|\bcourier (?:update|has|is|will)\b|\bout for delivery\b|\bcarrier\b/),
    cue('en_pickup', /\bpick ?up (?:point|code|counter|location|reference)\b|\bcollection (?:point|code|reference|counter)\b|\bready for (?:collection|pick ?up)\b|\bclick (?:and|&) collect\b/),
    cue('en_payment', /\b(?:payment|charge|transaction) (?:received|confirmed|recorded|captured|cleared|failed|successful|declined|processed|was|has)\b|\b(?:you were|was|has been|have been) (?:charged|billed|debited)\b|\bcharged to your\b|\bproof of purchase\b|\bbilling (?:details|statement|receipt)\b/),
    cue('en_receipt', /\b(?:your|the|a) (?:receipt|invoice|payment|transaction|refund)\b|\b(?:receipt|invoice) (?:for|is|has|from|number)\b/),
    cue('en_refund_return', /\brefund (?:has|was|is|for|issued|processed|initiated|will)\b|\b(?:return|returned|exchange) (?:label|received|request|accepted|approved|has|was|for)\b|\bprepaid (?:return )?label\b|\breplacement (?:item|product|order|has|was)\b|\bwarranty claim\b|\bthanks for shopping\b|\bwe(?:ve| have) received your return\b/),
    cue('pt_your_goods', /\b(?:o|a|os|as) (?:teu|tua|teus|tuas|seu|sua|seus|suas) (?:encomenda|pacote|artigos?|produtos?|peca|compra|envio|reembolso|fatura|factura|recibo|talao)\b/),
    cue('pt_goods_status', /\b(?:encomenda|pacote|envio|artigo|produto) (?:foi|ja|esta|seguiu|saiu|chegou|vai|sera)\b|\bpedido (?:saiu|seguiu|chegou)\b|\bexpedid[oa]s?\b|\bsaiu (?:do armazem|para)\b|\bseguiu (?:viagem|para)\b|\btransportador\b|\brastreio\b/),
    cue('pt_pickup', /\bponto de (?:recolha|levantamento)\b|\bcodigo de levantamento\b|\bpront[oa]s? (?:para|a) (?:levantamento|levantar|recolha|recolher)\b|\bbalcao de recolha\b/),
    cue('pt_payment', /\b(?:pagamento|transacao|cobranca) (?:foi|confirmad|recebid|recusad|aprovad|efetuad|registad|da|do)\w*\b|\bfoi debitado\b|\bvalor pago\b|\bmetodo de pagamento\b|\bdebito (?:de|no|do)\b/),
    cue('pt_refund_return', /\b(?:comprovativo|fatura|factura|recibo|reembolso|devolucao|troca) (?:de|do|da|referente|foi|esta|ja|emitid\w*|fiscal|aceite|aprovad\w*)\b|\breembolso\b|\betiqueta de (?:devolucao|retorno)\b|\bdevolucao (?:do|da|de) (?:artigo|produto|encomenda|pedido)\b|\b(?:artigo|produto) (?:substituto|devolvido)\b|\btroca (?:do|da) (?:artigo|produto)\b|\btalao\b/)
  ]),
  newsletter: Object.freeze([
    cue('en_newsletter_word', /\bnewsletter\b|\bdigest\b|\bround ?up\b|\bbriefing\b|\bnewsroom\b|\bmost read\b|\breading list\b/),
    cue('en_periodic', /\b(?:weekly|monthly|daily|fortnightly|biweekly|sunday|friday|monday|morning|evening) (?:digest|roundup|round up|briefing|edition|newsletter|bulletin|picks|reads|read|highlights|recap|issue|summary)\b|\b(?:this|last|next) weeks? (?:in|top|best|most|highlights|picks|stories|reads)\b|\b(?:this|last) months? (?:in|top|best|highlights|picks|stories)\b/),
    cue('en_editorial', /\b(?:top|latest|new|best|recent|editors?|our|hand ?picked|curated|selected|reader|readers) (?:stories|articles|picks|reads|posts|blog posts|features|pieces|essays|reviews|episodes|favou?rites)\b|\bstories (?:selected|picked|chosen|curated|worth|for you)\b|\barticles (?:selected|picked|for you)\b|\bfrom (?:our|the) (?:editors|newsroom|editorial team|blog)\b|\beditors? note\b|\bnew episode\b|\brecipes\b/),
    cue('en_issue_edition', /\b(?:latest|new|this|our|monthly|weekly|special) (?:issue|edition)\b|\bin this (?:issue|edition)\b|\bissue \d+\b|\bis out now\b/),
    cue('en_curation', /\b(?:ideas|inspiration|suggestions|things (?:we|you might)|reads) (?:for|we|you|to)\b|\bpicks for you\b|\bthings we loved\b|\bworth your time\b|\b(?:recommended|suggested|weekend|summer|holiday) reading\b/),
    cue('en_promo', /\b\d{1,3} (?:off|percent off)\b|\b(?:summer|winter|spring|autumn|black friday|cyber monday|christmas|holiday|weekend|flash|end of season|clearance|january|boxing day) sale\b|\bblack friday\b|\bcyber monday\b|\bexclusive (?:offer|deal|discount|access|invitation)\b|\blimited time (?:offer|deal|sale|discount)\b|\bnew (?:collection|arrivals|season|range)\b|\bfree shipping\b|\bsale (?:starts|ends|is on|now on)\b|\b(?:promo|discount|coupon|voucher) code\b|\bspecial offers?\b|\bdont miss\b|\blast chance\b/),
    cue('pt_newsletter_word', /\bnewsletter\b|\bboletim\b|\bmais lid[oa]s?\b|\bleituras? (?:recomendadas?|da semana|do fim de semana|para)\b|\bleitura recomendada\b|\bpanorama semanal\b/),
    cue('pt_periodic', /\b(?:resumo|destaques|selecao|sugestoes|novidades|boletim|panorama) (?:semanal|mensal|quinzenal|diario|da semana|do mes|de domingo|desta semana|deste mes|da equipa|da redacao|do mes)\b|\b(?:edicao|numero) (?:de|desta|deste|do|da) \w+\b|\bedicao\b|\bnovidades da\b|\bos destaques do\b|\bdestaques (?:do|da) (?:mes|semana)\b/),
    cue('pt_editorial', /\b(?:textos|artigos|historias|leituras|ensaios|episodios) (?:escolhidos|selecionados|mais lidos|da semana|recomendados|para ti)\b|\bnovo episodio\b|\bas receitas\b|\breceitas desta\b|\bpela redacao\b|\bno interior desta edicao\b|\bem destaque nesta\b|\bnossos? autores\b/),
    cue('pt_curation', /\b(?:ideias|inspiracao|sugestoes|dicas) (?:para|da|de)\b|\bas sugestoes da\b|\bo que (?:merece|aconteceu)\b/),
    cue('pt_promo', /\bsaldos\b|\bblack friday\b|\bcyber monday\b|\bdescontos? (?:de|ate|exclusivos?|especiais?|para)\b|\b\d{1,3} (?:de )?(?:desconto|off)\b|\bofertas? (?:especiais?|exclusivas?|da semana|limitadas?)\b|\bnova colecao\b|\bportes gratis\b|\benvio gratis\b|\bcupao\b|\bcodigo promocional\b|\bnao percas\b|\bultima oportunidade\b|\bpromocao\b|\bpromocoes\b/)
  ])
});

/**
 * Find direct-evidence subject indexes per class across ALL supplied subjects.
 * Instruction-like subjects are ignored. Returns indexes and which cue ids hit.
 */
export function findDirectEvidence(subjects) {
  const result = Object.fromEntries(GUARD_KINDS.map((kind) => [kind, { indexes: [], cues: [] }]));
  const list = Array.isArray(subjects) ? subjects : [];
  for (const [index, subject] of list.entries()) {
    if (isInstructionLikeSubject(subject)) continue;
    const text = normaliseForEvidence(subject);
    if (!text) continue;
    for (const kind of GUARD_KINDS) {
      const hits = EVIDENCE_CUES[kind].filter((entry) => entry.re.test(text)).map((entry) => entry.id);
      if (hits.length) {
        result[kind].indexes.push(index);
        for (const id of hits) if (!result[kind].cues.includes(id)) result[kind].cues.push(id);
      }
    }
  }
  return result;
}

const EVIDENCE_FOR_KIND = Object.freeze({
  likely_account: 'account_access_or_profile',
  purchase: 'order_or_shipment',
  newsletter: 'editorial_or_marketing'
});

const PAYMENT_WORDS = /\b(?:payment|charged|billed|debited|transaction|receipt|invoice|refund|billing|reembolso|transacao|pagamento|comprovativo|fatura|factura|valor pago|debitado|cobranca|talao)\b/;

function chooseEvidenceCode(kind, subjects, indexes) {
  if (kind !== 'purchase') return EVIDENCE_FOR_KIND[kind];
  const text = normaliseForEvidence(indexes.map((index) => subjects[index]).join(' '));
  return PAYMENT_WORDS.test(text) ? 'payment_or_receipt' : 'order_or_shipment';
}

function sameIndexes(left, right) {
  return Array.isArray(left) && left.length === right.length && left.every((value, i) => value === right[i]);
}

/**
 * Model-free baseline: the strongest class with direct cues, using Veto's own
 * precedence (account > purchase > newsletter), exactly like the deterministic
 * layer. No cues -> unknown. Used as a permanent reference line in every
 * evaluation, and deliberately as strong as is fair so the model has to earn
 * its place.
 */
export function keywordBaselineClassify(subjects) {
  const evidence = findDirectEvidence(subjects);
  const present = KIND_PRECEDENCE.filter((kind) => evidence[kind].indexes.length > 0);
  if (!present.length) return { kind: 'unknown', subjectIndices: [], cues: [], reason: 'no_direct_evidence' };
  const kind = present[0];
  return {
    kind,
    subjectIndices: evidence[kind].indexes,
    cues: evidence[kind].cues,
    reason: present.length > 1 ? `precedence:${present.join('>')}` : ''
  };
}

/**
 * Reconcile a validated model result with direct subject evidence.
 *
 * Output always includes:
 *   guardAction: 'none' | 'indices_recovered' | 'downgraded' | 'relabelled'
 * so an evaluation can distinguish "label changed" from "citations repaired".
 * `modelOutputStatus` is set to 'model_guarded' only when the LABEL changed,
 * keeping the old "evidence-guard adjustment" figure meaningful.
 */
export function reconcileClassificationEvidence(result, rawSubjects = [], options = {}) {
  const policy = options.mismatchPolicy === 'relabel' ? 'relabel' : DEFAULT_GUARD_OPTIONS.mismatchPolicy;
  if (!result || ![...GUARD_KINDS, 'unknown'].includes(result.kind)) return result;
  if (result.kind === 'unknown') return { ...result, subjectIndices: [], guardAction: 'none' };

  const subjects = Array.isArray(rawSubjects) ? rawSubjects : [];
  const evidence = findDirectEvidence(subjects);
  const directKinds = GUARD_KINDS.filter((kind) => evidence[kind].indexes.length > 0);

  if (evidence[result.kind].indexes.length) {
    const supporting = evidence[result.kind].indexes;
    if (sameIndexes(result.subjectIndices, supporting)) {
      return { ...result, guardAction: 'none', guardCues: evidence[result.kind].cues };
    }
    return {
      ...result,
      subjectIndices: supporting,
      guardAction: 'indices_recovered',
      guardReason: 'supporting_subjects_recovered_from_sender_metadata',
      guardCues: evidence[result.kind].cues
    };
  }

  if (policy === 'relabel' && directKinds.length === 1) {
    const kind = directKinds[0];
    const indexes = evidence[kind].indexes;
    return {
      ...result,
      kind,
      evidence: chooseEvidenceCode(kind, subjects, indexes),
      subjectIndices: indexes,
      modelOutputStatus: 'model_guarded',
      guardAction: 'relabelled',
      guardReason: `model_evidence_mismatch:${result.kind}->${kind}`,
      guardCues: evidence[kind].cues
    };
  }

  return {
    ...result,
    kind: 'unknown',
    evidence: 'insufficient_or_ambiguous',
    subjectIndices: [],
    modelOutputStatus: 'model_guarded',
    guardAction: 'downgraded',
    guardReason: directKinds.length
      ? (directKinds.length > 1
        ? `conflicting_direct_evidence:${directKinds.join(',')}`
        : `model_evidence_mismatch:${result.kind}->abstain(${directKinds[0]} cues present)`)
      : `no_direct_evidence_for:${result.kind}`
  };
}
