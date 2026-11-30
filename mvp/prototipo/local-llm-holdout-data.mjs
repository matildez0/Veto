/**
 * Locked synthetic validation set for the Qwen3.5 + evidence-guard configuration.
 * These 48 cases are separate from the 32-case development benchmark.
 * Do not tune prompts, thresholds or evidence rules against this set and then
 * continue calling it a holdout; doing so turns it into development data.
 * All senders and subject lines are fabricated.
 */
export const LOCAL_AI_HOLDOUT = Object.freeze([
  // likely_account — Portuguese (6)
  { domain: 'hold-a01.example', senderName: 'Alvorada Digital', language: 'pt', emailCount: 2, recentCount: 2, activitySpanDays: 31, subjects: ['O código temporário permite entrar na tua área de cliente', 'A autenticação em dois passos foi ativada'], expected: 'likely_account' },
  { domain: 'hold-a02.example', senderName: 'Nuvem Clara', language: 'pt', emailCount: 3, recentCount: 2, activitySpanDays: 46, subjects: ['A verificação do teu endereço eletrónico foi concluída', 'O teu identificador de membro está confirmado'], expected: 'likely_account' },
  { domain: 'hold-a03.example', senderName: 'Ponte Norte', language: 'pt', emailCount: 2, recentCount: 2, activitySpanDays: 12, subjects: ['A palavra-passe foi alterada com sucesso', 'Foi criado um novo acesso ao teu espaço pessoal'], expected: 'likely_account' },
  { domain: 'hold-a04.example', senderName: 'Raiz Urbana', language: 'pt', emailCount: 2, recentCount: 1, activitySpanDays: 25, subjects: ['O teu perfil de membro recebeu novas permissões', 'Confirma as opções de segurança do teu acesso'], expected: 'likely_account' },
  { domain: 'hold-a05.example', senderName: 'Horizonte Vivo', language: 'pt', emailCount: 4, recentCount: 2, activitySpanDays: 61, subjects: ['O acesso à área reservada foi autorizado', 'Podes gerir os teus dados de utilizador'], expected: 'likely_account' },
  { domain: 'hold-a06.example', senderName: 'Limoeiro Tech', language: 'pt', emailCount: 2, recentCount: 2, activitySpanDays: 8, subjects: ['A tua chave de acesso foi renovada', 'O novo dispositivo foi associado ao teu perfil'], expected: 'likely_account' },

  // likely_account — English (6)
  { domain: 'hold-a07.example', senderName: 'Redwood Portal', language: 'en', emailCount: 2, recentCount: 2, activitySpanDays: 19, subjects: ['Use this temporary code to sign in', 'Your two-step verification is active'], expected: 'likely_account' },
  { domain: 'hold-a08.example', senderName: 'Copperline Cloud', language: 'en', emailCount: 3, recentCount: 2, activitySpanDays: 43, subjects: ['The email address linked to your member profile is verified', 'Your access credentials were updated'], expected: 'likely_account' },
  { domain: 'hold-a09.example', senderName: 'Juniper Workspace', language: 'en', emailCount: 2, recentCount: 2, activitySpanDays: 7, subjects: ['Your password change is complete', 'A new device signed in to your workspace'], expected: 'likely_account' },
  { domain: 'hold-a10.example', senderName: 'Marble Identity', language: 'en', emailCount: 2, recentCount: 1, activitySpanDays: 28, subjects: ['Your member credentials have been renewed', 'Review the security options for your profile'], expected: 'likely_account' },
  { domain: 'hold-a11.example', senderName: 'Blue Orbit Access', language: 'en', emailCount: 4, recentCount: 3, activitySpanDays: 52, subjects: ['Access to your private workspace was approved', 'You can manage your user details here'], expected: 'likely_account' },
  { domain: 'hold-a12.example', senderName: 'Lattice Member', language: 'en', emailCount: 2, recentCount: 2, activitySpanDays: 15, subjects: ['A recovery code was generated for your sign-in', 'Your profile security settings have changed'], expected: 'likely_account' },

  // purchase — Portuguese (6)
  { domain: 'hold-p01.example', senderName: 'Casa do Vale', language: 'pt', emailCount: 3, recentCount: 2, activitySpanDays: 8, subjects: ['A devolução do artigo foi aceite', 'O valor pago será reembolsado'], expected: 'purchase' },
  { domain: 'hold-p02.example', senderName: 'Mercado das Linhas', language: 'pt', emailCount: 2, recentCount: 2, activitySpanDays: 5, subjects: ['A etiqueta para devolver a encomenda está pronta', 'O pacote pode ser entregue no ponto indicado'], expected: 'purchase' },
  { domain: 'hold-p03.example', senderName: 'Oficina do Jardim', language: 'pt', emailCount: 3, recentCount: 2, activitySpanDays: 11, subjects: ['O pagamento da tua compra foi confirmado', 'O comprovativo fiscal já pode ser consultado'], expected: 'purchase' },
  { domain: 'hold-p04.example', senderName: 'Atelier do Norte', language: 'pt', emailCount: 2, recentCount: 1, activitySpanDays: 6, subjects: ['O artigo substituto foi expedido', 'A entrega está prevista para quinta-feira'], expected: 'purchase' },
  { domain: 'hold-p05.example', senderName: 'Pronto a Usar', language: 'pt', emailCount: 3, recentCount: 2, activitySpanDays: 14, subjects: ['O reembolso referente ao produto foi emitido', 'O montante será creditado no método utilizado'], expected: 'purchase' },
  { domain: 'hold-p06.example', senderName: 'Papelaria Central', language: 'pt', emailCount: 2, recentCount: 2, activitySpanDays: 4, subjects: ['A tua compra está pronta para levantamento', 'Apresenta o código no balcão de recolha'], expected: 'purchase' },

  // purchase — English (6)
  { domain: 'hold-p07.example', senderName: 'Willow Cart', language: 'en', emailCount: 3, recentCount: 2, activitySpanDays: 9, subjects: ['Your return has been received at our warehouse', 'The refund is being processed'], expected: 'purchase' },
  { domain: 'hold-p08.example', senderName: 'Granite Goods', language: 'en', emailCount: 2, recentCount: 2, activitySpanDays: 5, subjects: ['The payment for your purchase has cleared', 'Your transaction receipt is ready'], expected: 'purchase' },
  { domain: 'hold-p09.example', senderName: 'Copper Finch Retail', language: 'en', emailCount: 3, recentCount: 2, activitySpanDays: 7, subjects: ['A replacement item has left our facility', 'Your delivery window is Thursday afternoon'], expected: 'purchase' },
  { domain: 'hold-p10.example', senderName: 'Meadow Supply', language: 'en', emailCount: 2, recentCount: 1, activitySpanDays: 12, subjects: ['The refund for the returned product was issued', 'The amount should appear on your card shortly'], expected: 'purchase' },
  { domain: 'hold-p11.example', senderName: 'Cedar & Stone', language: 'en', emailCount: 3, recentCount: 2, activitySpanDays: 10, subjects: ['Your collection code is ready', 'The item is waiting at the pickup counter'], expected: 'purchase' },
  { domain: 'hold-p12.example', senderName: 'Harborlight Shop', language: 'en', emailCount: 2, recentCount: 2, activitySpanDays: 3, subjects: ['We have captured the payment for your order', 'A receipt has been issued for this transaction'], expected: 'purchase' },

  // newsletter — Portuguese (6)
  { domain: 'hold-n01.example', senderName: 'Caderno Aberto', language: 'pt', emailCount: 8, recentCount: 6, activitySpanDays: 120, subjects: ['A leitura recomendada desta quinzena', 'Cinco textos escolhidos pela redação'], expected: 'newsletter' },
  { domain: 'hold-n02.example', senderName: 'Ponto de Vista', language: 'pt', emailCount: 7, recentCount: 6, activitySpanDays: 95, subjects: ['O boletim de tendências de maio', 'Os temas que estão a marcar a semana'], expected: 'newsletter' },
  { domain: 'hold-n03.example', senderName: 'Margem Editorial', language: 'pt', emailCount: 9, recentCount: 7, activitySpanDays: 150, subjects: ['As histórias mais lidas nos últimos dias', 'A seleção da equipa para este domingo'], expected: 'newsletter' },
  { domain: 'hold-n04.example', senderName: 'Revista Semente', language: 'pt', emailCount: 6, recentCount: 5, activitySpanDays: 88, subjects: ['O panorama semanal do setor', 'Novas entrevistas e análises dos nossos autores'], expected: 'newsletter' },
  { domain: 'hold-n05.example', senderName: 'Linha Cultural', language: 'pt', emailCount: 8, recentCount: 7, activitySpanDays: 130, subjects: ['A nossa seleção mensal de novidades', 'Três ideias para acompanhar neste mês'], expected: 'newsletter' },
  { domain: 'hold-n06.example', senderName: 'Observador Local', language: 'pt', emailCount: 10, recentCount: 8, activitySpanDays: 175, subjects: ['O resumo de domingo chegou', 'Os principais acontecimentos desta semana'], expected: 'newsletter' },

  // newsletter — English (6)
  { domain: 'hold-n07.example', senderName: 'The Reading Room', language: 'en', emailCount: 8, recentCount: 6, activitySpanDays: 116, subjects: ["Your fortnightly editor's picks have arrived", 'A hand-picked set of features for the weekend'], expected: 'newsletter' },
  { domain: 'hold-n08.example', senderName: 'Northbank Review', language: 'en', emailCount: 7, recentCount: 6, activitySpanDays: 102, subjects: ['Five new pieces from our newsroom', 'What our editors are following this week'], expected: 'newsletter' },
  { domain: 'hold-n09.example', senderName: 'Signal & Story', language: 'en', emailCount: 9, recentCount: 7, activitySpanDays: 164, subjects: ['The monthly industry briefing', 'A round-up of the latest developments'], expected: 'newsletter' },
  { domain: 'hold-n10.example', senderName: 'Weekend Paper', language: 'en', emailCount: 6, recentCount: 5, activitySpanDays: 84, subjects: ['This weeks most-read features', 'A short list of stories selected for you'], expected: 'newsletter' },
  { domain: 'hold-n11.example', senderName: 'Common Thread', language: 'en', emailCount: 8, recentCount: 7, activitySpanDays: 142, subjects: ['A curated set of ideas for the month', 'The latest notes from our contributors'], expected: 'newsletter' },
  { domain: 'hold-n12.example', senderName: 'Morning Ledger', language: 'en', emailCount: 10, recentCount: 8, activitySpanDays: 178, subjects: ['Your Friday briefing is ready', 'Editors share the stories worth your time'], expected: 'newsletter' },

  // unknown — Portuguese (6)
  { domain: 'hold-u01.example', senderName: 'Clínica do Pinhal', language: 'pt', emailCount: 2, recentCount: 1, activitySpanDays: 18, subjects: ['A equipa confirmou a visita de avaliação', 'O técnico estará no local às dez horas'], expected: 'unknown' },
  { domain: 'hold-u02.example', senderName: 'Balcão de Apoio', language: 'pt', emailCount: 3, recentCount: 2, activitySpanDays: 24, subjects: ['A reclamação foi encaminhada para análise', 'Foi adicionada uma nota ao processo'], expected: 'unknown' },
  { domain: 'hold-u03.example', senderName: 'Laboratório Horizonte', language: 'pt', emailCount: 2, recentCount: 1, activitySpanDays: 30, subjects: ['O relatório da avaliação está concluído', 'O resultado pode ser levantado na receção'], expected: 'unknown' },
  { domain: 'hold-u04.example', senderName: 'Centro Via Norte', language: 'pt', emailCount: 2, recentCount: 2, activitySpanDays: 6, subjects: ['A sessão de fisioterapia foi remarcada', 'A nova hora foi confirmada pela equipa'], expected: 'unknown' },
  { domain: 'hold-u05.example', senderName: 'Serviços de Campo', language: 'pt', emailCount: 3, recentCount: 2, activitySpanDays: 21, subjects: ['O pedido de vistoria foi recebido', 'A deslocação está agendada para amanhã'], expected: 'unknown' },
  { domain: 'hold-u06.example', senderName: 'Arquivo Municipal', language: 'pt', emailCount: 2, recentCount: 1, activitySpanDays: 35, subjects: ['A certidão pedida está disponível', 'Pode levantar o documento durante o horário de atendimento'], expected: 'unknown' },

  // unknown — English (6)
  { domain: 'hold-u07.example', senderName: 'Westfield Repairs', language: 'en', emailCount: 2, recentCount: 1, activitySpanDays: 13, subjects: ['The engineer confirmed the site visit', 'The inspection will take place on Tuesday'], expected: 'unknown' },
  { domain: 'hold-u08.example', senderName: 'Civic Response', language: 'en', emailCount: 3, recentCount: 2, activitySpanDays: 26, subjects: ['Your complaint has been assigned for review', 'A case worker added an update'], expected: 'unknown' },
  { domain: 'hold-u09.example', senderName: 'Elm Diagnostics', language: 'en', emailCount: 2, recentCount: 1, activitySpanDays: 32, subjects: ['The assessment findings have been finalised', 'The report can be collected from reception'], expected: 'unknown' },
  { domain: 'hold-u10.example', senderName: 'Riverside Therapy', language: 'en', emailCount: 2, recentCount: 2, activitySpanDays: 5, subjects: ['Your treatment session has been moved', 'The new time was confirmed by the clinic'], expected: 'unknown' },
  { domain: 'hold-u11.example', senderName: 'Field Services Unit', language: 'en', emailCount: 3, recentCount: 2, activitySpanDays: 17, subjects: ['The inspection request was received', 'A site visit has been scheduled'], expected: 'unknown' },
  { domain: 'hold-u12.example', senderName: 'County Archive', language: 'en', emailCount: 2, recentCount: 1, activitySpanDays: 29, subjects: ['The certificate you requested is ready', 'The document is available at the public desk'], expected: 'unknown' }
].map((item, index) => Object.freeze({ id: `hold-${String(index + 1).padStart(2, '0')}`, ...item })));
