/**
 * Fictional development benchmark for unresolved sender relationships.
 * It uses only fabricated sender metadata and subject lines, never real inbox data.
 * Labels are human-authored expectations; this is a development sample, not a
 * representative or independent measure of real-world accuracy.
 */
export const LOCAL_AI_BENCHMARK = Object.freeze([
  // likely_account — Portuguese
  { domain: 'alpha-01.example', senderName: 'Orion Digital', emailCount: 3, recentCount: 2, activitySpanDays: 42, subjects: ['O teu perfil já está disponível', 'As tuas preferências foram guardadas'], expected: 'likely_account' },
  { domain: 'alpha-02.example', senderName: 'Morrow Network', emailCount: 2, recentCount: 2, activitySpanDays: 18, subjects: ['A tua área pessoal foi atualizada', 'Podes voltar a aceder aos teus dados'], expected: 'likely_account' },
  { domain: 'alpha-03.example', senderName: 'Cobalt Systems', emailCount: 4, recentCount: 3, activitySpanDays: 65, subjects: ['Foi detetado um novo acesso ao teu perfil', 'Os dados de segurança foram atualizados'], expected: 'likely_account' },
  { domain: 'alpha-04.example', senderName: 'Meridian Online', emailCount: 2, recentCount: 1, activitySpanDays: 26, subjects: ['A sessão foi iniciada num novo dispositivo', 'Consulta as definições do teu perfil'], expected: 'likely_account' },
  // likely_account — English
  { domain: 'alpha-05.example', senderName: 'Northstar Group', emailCount: 3, recentCount: 2, activitySpanDays: 51, subjects: ['Your profile is ready', 'Your preferences have been saved'], expected: 'likely_account' },
  { domain: 'alpha-06.example', senderName: 'Brightpath', emailCount: 2, recentCount: 2, activitySpanDays: 33, subjects: ['A new device accessed your workspace', 'Your security settings were updated'], expected: 'likely_account' },
  { domain: 'alpha-07.example', senderName: 'Evergreen Digital', emailCount: 4, recentCount: 3, activitySpanDays: 74, subjects: ['Your member area is now available', 'You can return to your personal dashboard'], expected: 'likely_account' },
  { domain: 'alpha-08.example', senderName: 'Silverline', emailCount: 2, recentCount: 1, activitySpanDays: 21, subjects: ['A session started on a new device', 'Review your profile settings'], expected: 'likely_account' },

  // purchase — Portuguese
  { domain: 'bravo-01.example', senderName: 'Aster Online', emailCount: 3, recentCount: 2, activitySpanDays: 9, subjects: ['O envio saiu do armazém', 'Podes acompanhar o percurso do pacote'], expected: 'purchase' },
  { domain: 'bravo-02.example', senderName: 'Harbor Commerce', emailCount: 2, recentCount: 2, activitySpanDays: 3, subjects: ['O artigo selecionado já foi expedido', 'A chegada está prevista para amanhã'], expected: 'purchase' },
  { domain: 'bravo-03.example', senderName: 'Lumen Market', emailCount: 3, recentCount: 2, activitySpanDays: 5, subjects: ['A tua transação foi registada', 'O comprovativo está disponível'], expected: 'purchase' },
  { domain: 'bravo-04.example', senderName: 'Pinecone Retail', emailCount: 2, recentCount: 2, activitySpanDays: 7, subjects: ['O ponto de recolha já tem o teu pacote', 'O código de levantamento está disponível'], expected: 'purchase' },
  // purchase — English
  { domain: 'bravo-05.example', senderName: 'Quartz Direct', emailCount: 3, recentCount: 2, activitySpanDays: 11, subjects: ['Your parcel is now in transit', 'The package has left the warehouse'], expected: 'purchase' },
  { domain: 'bravo-06.example', senderName: 'Mosaic Goods', emailCount: 2, recentCount: 2, activitySpanDays: 4, subjects: ['The item you selected has been dispatched', 'Arrival is expected tomorrow'], expected: 'purchase' },
  { domain: 'bravo-07.example', senderName: 'Cedar Supply', emailCount: 3, recentCount: 2, activitySpanDays: 6, subjects: ['Your transaction has been recorded', 'The transaction record is available'], expected: 'purchase' },
  { domain: 'bravo-08.example', senderName: 'Vertex Online', emailCount: 2, recentCount: 2, activitySpanDays: 8, subjects: ['Your collection point has your package', 'The pickup reference is ready'], expected: 'purchase' },

  // newsletter — Portuguese
  { domain: 'charlie-01.example', senderName: 'Juniper Media', emailCount: 6, recentCount: 5, activitySpanDays: 150, subjects: ['A edição desta semana já chegou', 'Os destaques que selecionámos para ti'], expected: 'newsletter' },
  { domain: 'charlie-02.example', senderName: 'Atlas Journal', emailCount: 5, recentCount: 4, activitySpanDays: 120, subjects: ['Inspiração para os próximos dias', 'As sugestões da nossa equipa'], expected: 'newsletter' },
  { domain: 'charlie-03.example', senderName: 'Sonder Press', emailCount: 4, recentCount: 3, activitySpanDays: 95, subjects: ['O resumo mensal está disponível', 'Uma seleção de histórias para ti'], expected: 'newsletter' },
  { domain: 'charlie-04.example', senderName: 'Aurora Editorial', emailCount: 7, recentCount: 6, activitySpanDays: 175, subjects: ['As novidades que merecem a tua atenção', 'Um olhar sobre o que aconteceu esta semana'], expected: 'newsletter' },
  // newsletter — English
  { domain: 'charlie-05.example', senderName: 'Fieldnote Media', emailCount: 6, recentCount: 5, activitySpanDays: 145, subjects: ['Your weekly digest is ready', 'Stories selected for you'], expected: 'newsletter' },
  { domain: 'charlie-06.example', senderName: 'Daybreak Journal', emailCount: 5, recentCount: 4, activitySpanDays: 118, subjects: ['Ideas for your weekend', 'A few things you might enjoy'], expected: 'newsletter' },
  { domain: 'charlie-07.example', senderName: 'Willow Review', emailCount: 4, recentCount: 3, activitySpanDays: 89, subjects: ["This month's highlights are here", 'Our latest picks for you'], expected: 'newsletter' },
  { domain: 'charlie-08.example', senderName: 'Maven Weekly', emailCount: 7, recentCount: 6, activitySpanDays: 180, subjects: ['A roundup of recent stories', "The week's most interesting reads"], expected: 'newsletter' },

  // unknown — Portuguese
  { domain: 'delta-01.example', senderName: 'Delta Services', emailCount: 2, recentCount: 1, activitySpanDays: 12, subjects: ['O teu pedido de assistência recebeu uma resposta', 'O caso continua em análise'], expected: 'unknown' },
  { domain: 'delta-02.example', senderName: 'Oakridge Office', emailCount: 2, recentCount: 1, activitySpanDays: 17, subjects: ['O documento solicitado está pronto', 'Podes consultar o relatório'], expected: 'unknown' },
  { domain: 'delta-03.example', senderName: 'Bluehaven', emailCount: 2, recentCount: 2, activitySpanDays: 4, subjects: ['A tua marcação foi alterada', 'Consulta os novos detalhes'], expected: 'unknown' },
  { domain: 'delta-04.example', senderName: 'Westbridge Lab', emailCount: 2, recentCount: 1, activitySpanDays: 28, subjects: ['A análise técnica está concluída', 'O resultado está disponível'], expected: 'unknown' },
  // unknown — English
  { domain: 'delta-05.example', senderName: 'Beacon Services', emailCount: 2, recentCount: 2, activitySpanDays: 6, subjects: ['Your support case has been updated', 'The team has added a reply'], expected: 'unknown' },
  { domain: 'delta-06.example', senderName: 'Orchard Office', emailCount: 2, recentCount: 1, activitySpanDays: 14, subjects: ['The requested document is ready', 'You can view the report'], expected: 'unknown' },
  { domain: 'delta-07.example', senderName: 'Summit Centre', emailCount: 2, recentCount: 2, activitySpanDays: 3, subjects: ['Your appointment details have changed', 'Please review the updated information'], expected: 'unknown' },
  { domain: 'delta-08.example', senderName: 'Lakeside Technical', emailCount: 2, recentCount: 1, activitySpanDays: 32, subjects: ['The technical review is complete', 'Your results are available'], expected: 'unknown' }
].map((item, index) => Object.freeze({ id: String(index), ...item })));
