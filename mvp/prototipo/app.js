'use strict';

/* ==========================================================================
   Áreas (setores). As sensíveis aparecem em destaque.
   A área vem do catálogo ou, para empresas fora dele, de palavras no domínio
   e no nome do remetente. É uma estimativa e o ecrã diz isso.
   A ordem conta: as regras mais específicas vêm primeiro.
   ========================================================================== */
const SECTORS = {
  saude: { get label() { return tt('Saúde'); }, get short() { return tt('Saúde'); }, sensitive: true,
    gravidade: 'critica', get porque() { return tt('Dados de saúde são uma categoria especial no RGPD (artigo 9.º). Uma fuga pode expor doenças, consultas ou medicação.'); },
    re: /sa[uú]de|clinic|cl[ií]nica|hospital|farm[aá]c|pharm|medic|m[eé]dic|dent(al|ist|[aá]ri)|\bcuf\b|lusiadas|luz ?saude|fisio|[oó]ptica|optic|psic|terapia|an[aá]lises|laborat|unilabs|multicare|medis|wells/i },
  financas: { get label() { return tt('Finanças e seguros'); }, get short() { return tt('Finanças'); }, sensitive: true,
    gravidade: 'critica', get porque() { return tt('Dados bancários e de pagamento abrem a porta a fraude e roubo de identidade.'); },
    re: /bank|banco|\bcaixa|\bcgd\b|millennium|\bbcp\b|\bbpi\b|santander|novo ?banco|montepio|activobank|revolut|\bn26\b|\bwise\b|paypal|mbway|cetelem|cofidis|unicre|cr[eé]dito|seguro|insurance|fidelidade|ageas|tranquilidade|allianz|generali|zurich|invest|binance|coinbase|trading|klarna|scalapay/i },
  encontros: { get label() { return tt('Encontros'); }, get short() { return tt('Encontros'); }, sensitive: true,
    gravidade: 'critica', get porque() { return tt('Pode revelar a tua orientação sexual, fotos e conversas íntimas, que o RGPD protege como categoria especial.'); },
    re: /tinder|bumble|hinge|badoo|grindr|happn|meetic|okcupid|lovoo/i },
  comida: { get label() { return tt('Comida e entregas'); }, get short() { return tt('Comida'); }, sensitive: false,
    gravidade: 'media', get porque() { return tt('Sabem a tua morada e os teus hábitos do dia a dia.'); },
    re: /glovo|uber ?eats|ubereats|bolt ?food|just ?eat|telepizza|domino|mcdonald|burger|\bkfc\b|pizza|restaur|too ?good|sushi|nespresso/i },
  viagens: { get label() { return tt('Transportes e viagens'); }, get short() { return tt('Viagens'); }, sensitive: false,
    gravidade: 'alta', get porque() { return tt('Sabem onde estiveste e para onde vais, e por vezes guardam o teu documento de identificação.'); },
    re: /\buber\b|\bbolt\b|cabify|free ?now|ryanair|easyjet|flytap|tap ?air|vueling|booking|airbnb|expedia|hotels|trivago|edreams|skyscanner|flixbus|rede ?expressos|\bcp\.pt|comboios|via ?verde|carris/i },
  lazer: { get label() { return tt('Streaming e lazer'); }, get short() { return tt('Lazer'); }, sensitive: false,
    gravidade: 'baixa', get porque() { return tt('Sobretudo gostos e hábitos de consumo.'); },
    re: /spotify|netflix|disney|\bhbo\b|primevideo|youtube|twitch|steam|playstation|xbox|epicgames|nintendo|ticketline|blueticket|\bbol\.pt|cinema|deezer|audible|crunchyroll/i },
  social: { get label() { return tt('Redes sociais'); }, get short() { return tt('Social'); }, sensitive: false,
    gravidade: 'alta', get porque() { return tt('Guardam perfil, fotos, mensagens e contactos, e as contas são um alvo frequente de roubo.'); },
    re: /linkedin|twitter|\bx\.com|tiktok|pinterest|reddit|discord|snapchat|tumblr|threads|telegram|whatsapp|bereal|quora|medium/i },
  servicos: { get label() { return tt('Casa e telecomunicações'); }, get short() { return tt('Casa'); }, sensitive: false,
    gravidade: 'alta', get porque() { return tt('Contratos de casa e telecomunicações têm morada, NIF e IBAN.'); },
    re: /\bmeo\b|\bnos\.pt|vodafone|nowo|digi\.pt|\bedp\b|galp|endesa|goldenergy|iberdrola|\bepal\b|[aá]guas|\bctt\b/i },
  educacao: { get label() { return tt('Educação e trabalho'); }, get short() { return tt('Educação'); }, sensitive: false,
    gravidade: 'media', get porque() { return tt('Percurso académico ou profissional e dados de contacto.'); },
    re: /uminho|universid|\.edu\b|udemy|coursera|duolingo|\bedx\b|net-?empregos|indeed|glassdoor|itjobs|landing\.jobs/i },
  publico: { get label() { return tt('Serviços públicos'); }, get short() { return tt('Público'); }, sensitive: false,
    gravidade: 'alta', get porque() { return tt('Guardam NIF, morada e dados de identificação.'); },
    re: /gov\.pt|portaldasfinancas|seg-social|autenticacao|\bsns\b|\bimt\b|justica/i },
  compras: { get label() { return tt('Compras'); }, get short() { return tt('Compras'); }, sensitive: false,
    gravidade: 'media', get porque() { return tt('Morada de entrega, histórico de compras e, por vezes, o cartão.'); },
    re: /shop|store|loja|amazon|shein|temu|aliexpress|zara|inditex|bershka|stradivarius|mango|primark|asos|zalando|worten|fnac|continente|pingo ?doce|lidl|auchan|ikea|decathlon|sport ?zone|vinted|\bolx\b|ebay|wook|bertrand|kuantokusta|leroy/i },
  outros: { get label() { return tt('Outros'); }, get short() { return tt('Outros'); }, sensitive: false,
    gravidade: 'baixa', get porque() { return tt('Não sabemos que dados têm: à partida, o teu email e pouco mais.'); } }
};
const SECTOR_ORDER = Object.keys(SECTORS);

/* ==========================================================================
   Ícones de linha (24 × 24, traço de 1,8), monocromáticos: herdam a cor do texto.
   As áreas usam o ícone com o mesmo nome da sua chave.
   ========================================================================== */
const ICONES = {
  saude: ['<rect x="3.5" y="3.5" width="17" height="17" rx="4"/>', '<path d="M12 8v8M8 12h8"/>'],
  financas: ['<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/>', '<path d="M2.5 10h19M6.5 14.5h4"/>'],
  encontros: ['<path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.7-7.5 10.3-7.5 10.3z"/>'],
  comida: ['<path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10"/>', '<path d="M17 21V3c-1.9 1-3 3.2-3 6v4h3"/>'],
  viagens: ['<path d="M3.5 11.2 20.5 3.5l-7.7 17-1.9-7.4z"/>'],
  lazer: ['<circle cx="12" cy="12" r="8.5"/>', '<path d="M10.2 8.8v6.4l5.3-3.2z"/>'],
  social: ['<path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L3.5 20l1.4-4.9A8 8 0 1 1 20.5 11.5z"/>'],
  servicos: ['<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>'],
  educacao: ['<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/>', '<path d="M6.5 11v4.5c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3V11M21.5 9v5"/>'],
  publico: ['<path d="M3 20.5h18M5 20.5v-9M9.7 20.5v-9M14.3 20.5v-9M19 20.5v-9M2.5 11.5 12 4.5l9.5 7z"/>'],
  compras: ['<path d="M5 8.5h14l-1.2 12H6.2z"/>', '<path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>'],
  outros: ['<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/>', '<path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>'],
  alerta: ['<path d="M12 3.5 2.5 20h19z"/>', '<path d="M12 10v4.5M12 17.2v.1"/>'],
  marcador: ['<path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8z"/>'],
  relogio: ['<circle cx="12" cy="12" r="8.5"/>', '<path d="M12 7.5V12l3 2"/>'],
  partilha: ['<circle cx="18" cy="5.5" r="2.5"/>', '<circle cx="6" cy="12" r="2.5"/>', '<circle cx="18" cy="18.5" r="2.5"/>', '<path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>'],
  alvo: ['<circle cx="12" cy="12" r="8.5"/>', '<circle cx="12" cy="12" r="4.5"/>', '<circle cx="12" cy="12" r="0.8"/>'],
  globo: ['<circle cx="12" cy="12" r="8.5"/>', '<path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5z"/>'],
  escudo: ['<path d="M12 3.5l7.5 2.8V12c0 4.4-3.1 7.4-7.5 8.5-4.4-1.1-7.5-4.1-7.5-8.5V6.3z"/>', '<path d="M12 8.5v4M12 15.6v.1"/>'],
  lupa: ['<circle cx="11" cy="11" r="6.5"/>', '<path d="m20 20-4.4-4.4"/>'],
  mensagem: ['<path d="M4 5.5h16v10.5H9.5L4 20z"/>', '<path d="M12 8.5v3M12 13.8v.1"/>'],
  troca: ['<path d="M4 8.5h14l-3.5-3.5M20 15.5H6l3.5 3.5"/>'],
  lixo: ['<path d="M4.5 6.5h15M9.5 6.5V4h5v2.5"/>', '<path d="M6.5 6.5l1 13.5h9l1-13.5M10 10.5v6M14 10.5v6"/>'],
  balanca: ['<path d="M12 4v16M8 20h8M5 7.5h14"/>', '<path d="M5 7.5 2.5 13a2.5 2.5 0 0 0 5 0zM19 7.5 16.5 13a2.5 2.5 0 0 0 5 0z"/>'],
  cadeado: ['<rect x="5" y="10.5" width="14" height="10" rx="2"/>', '<path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>']
};

function icone(nome, classe = 'h-4 w-4') {
  return `<svg viewBox="0 0 24 24" class="${classe} shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(ICONES[nome] || ICONES.outros).join('')}</svg>`;
}

// O mesmo ícone, desenhado dentro do SVG do mapa, centrado em (x, y)
function iconeNoMapa(nome, x, y, tamanho, cor) {
  const r1 = (n) => Math.round(n * 10) / 10;
  return `<g transform="translate(${r1(x - tamanho / 2)} ${r1(y - tamanho / 2)}) scale(${r1(tamanho / 24 * 100) / 100})" fill="none" stroke="${cor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">${(ICONES[nome] || ICONES.outros).join('')}</g>`;
}

/* ==========================================================================
   Catálogo de demonstração
   - sector: área da empresa
   - kind: o que os emails indicam (conta, compra, newsletter, desconhecido)
   Os contactos de privacidade são todos de exemplo. As empresas que não têm um
   contacto aqui recebem um endereço gerado (privacy@dominio), também de exemplo.
   Na versão final, os contactos vêm de um catálogo verificado.
   ========================================================================== */
// Números de exemplo: emails recebidos na caixa toda e emails que escreveste à empresa
const DEMO_EXTRA = {
  'uber.com': [212, 4], 'shein.com': [96, 1], 'spotify.com': [148, 0], 'glovoapp.com': [175, 2], 'vinted.pt': [610, 0],
  'samsung.com': [64, 2], 'revolut.com': [388, 3], 'wells.pt': [41, 0], 'clinicaexemplo.pt': [9, 2], 'tinder.com': [57, 0],
  'booking.com': [133, 5], 'netflix.com': [120, 1], 'linkedin.com': [940, 0], 'edp.pt': [84, 6], 'lojaexemplo.pt': [7, 0]
};

const empresasDemo = [
  demo('uber.com', 'Uber', 'viagens', 'likely_account', 'dpo@uber.com', 34, 9, tt('Bem-vindo à Uber')),
  demo('shein.com', 'Shein', 'compras', 'purchase', 'data@shein.com', 12, 55, tt('A tua encomenda foi enviada')),
  demo('spotify.com', 'Spotify', 'lazer', 'purchase', 'privacy@spotify.com', 51, 4, tt('O teu recibo do Spotify Premium')),
  demo('glovoapp.com', 'Glovo', 'comida', 'purchase', 'dpo@glovoapp.com', 27, 21, tt('O teu pedido está a caminho')),
  demo('vinted.pt', 'Vinted', 'compras', 'newsletter', 'privacysupport@vinted.pt', 87, 2, tt('Novidades da semana na Vinted')),
  // A Samsung recebe pedidos RGPD por formulário (privacyForm), não por email: o endereço usado é de exemplo.
  { ...demo('samsung.com', 'Samsung', 'compras', 'likely_account', '', 15, 18, tt('Bem-vindo à tua Samsung Account')), privacyForm: 'https://www.samsung.com/request-desk/' },
  demo('revolut.com', 'Revolut', 'financas', 'likely_account', '', 64, 1, tt('Confirma o teu email')),
  demo('wells.pt', 'Wells', 'saude', 'purchase', '', 6, 120, tt('A tua encomenda Wells')),
  demo('clinicaexemplo.pt', tt('Clínica Exemplo'), 'saude', 'likely_account', '', 4, 300, tt('Bem-vindo à área de cliente')),
  demo('tinder.com', 'Tinder', 'encontros', 'likely_account', '', 9, 700, tt('Bem-vindo ao Tinder')),
  demo('booking.com', 'Booking.com', 'viagens', 'purchase', '', 18, 40, tt('A tua reserva está confirmada')),
  demo('netflix.com', 'Netflix', 'lazer', 'likely_account', '', 22, 30, tt('Repor a palavra-passe')),
  demo('linkedin.com', 'LinkedIn', 'social', 'likely_account', '', 140, 1, tt('Novo início de sessão na tua conta')),
  demo('edp.pt', 'EDP', 'servicos', 'purchase', '', 24, 12, tt('A tua fatura está disponível')),
  demo('lojaexemplo.pt', 'Loja Exemplo', 'outros', 'unknown', '', 3, 400, tt('Obrigado pela tua visita'))
];

function demo(domain, name, sector, kind, dpoEmail, count, days, subject) {
  const reasons = {
    likely_account: tt('Email de boas-vindas, registo ou palavra-passe'),
    purchase: tt('Recibo, fatura ou encomenda'),
    newsletter: tt('Só emails de marketing'),
    unknown: 'Nenhuma regra correspondeu'
  };
  return {
    id: domain, name, domain, sector, kind, dpo_email: dpoEmail || contactoDeExemplo(domain), contactExample: true, icon: name[0],
    // No exemplo, o link de cancelamento não abre nada ("exemplo")
    unsubscribe: domain === 'clinicaexemplo.pt' ? '' : 'exemplo',
    evidence: {
      count, recentCount: count, firstDate: diasAtras(Math.max(days + 30, days)), lastDate: diasAtras(days), sampleSubject: subject, sampleDate: diasAtras(days), reason: reasons[kind],
      totalRecebidos: DEMO_EXTRA[domain]?.[0] ?? count, enviados: DEMO_EXTRA[domain]?.[1] ?? 0
    }
  };
}

// Catálogo: as empresas conhecidas dão nome, área e contacto (de exemplo) às empresas encontradas na análise.
const empresasConhecidas = [
  ...empresasDemo.map(({ evidence, kind, ...empresa }) => empresa),
  { id: 'anthropic.com', name: 'Anthropic', domain: 'anthropic.com', sector: 'outros', icon: 'A', dpo_email: '' }
];
const knownCompanies = new Map(empresasConhecidas.map((company) => [company.domain, company]));

// Alguns grupos usam um domínio diferente em cada país. Só juntamos aliases
// confirmados, para não fundir empresas diferentes apenas por terem o mesmo nome.
const COMPANY_DOMAIN_ALIASES = new Map([
  ['inpost.pt', 'inpost.pt'],
  ['inpost.es', 'inpost.pt'],
  ['inpost.com', 'inpost.pt'],
  ['vinted.pt', 'vinted.pt'],
  ['vinted.com', 'vinted.pt'],
  ['vinted.es', 'vinted.pt']
]);

/* ==========================================================================
   Notícias: incidentes e multas reais, com fonte. Resumos da equipa Veto.
   dominios: para marcar "tens dados nesta empresa" quando ela está nos resultados.
   estado: 'confirmado' ou 'por_confirmar' (quando só há a palavra do atacante).
   ========================================================================== */
const NOTICIAS_ATUALIZADAS = '2026-10-14';
const NOTICIAS = [
  {
    id: 'edp-2026', data: '2026-07-13', empresa: 'EDP', dominios: ['edp.pt', 'edp.com'], tipo: 'fraude', estado: 'confirmado',
    get titulo() { return tt('Emails falsos em nome da EDP já usam dados reais dos clientes'); },
    get resumo() { return tt('A EDP alertou para emails fraudulentos que incluem o nome, a morada, o NIF ou o código do ponto de entrega (CPE) dos clientes, o que os torna difíceis de distinguir dos verdadeiros.'); },
    get importa() { return tt('Quando os teus dados circulam, as burlas ficam convincentes. A EDP lembra que nunca pede dados bancários por email ou SMS e que envia as faturas em PDF anexo, não por link.'); },
    fonte: { nome: 'RFM', url: 'https://rfm.pt/atualidade/23420/nova-fraude-em-nome-da-edp-ja-usa-os-dados-dos-clientes-aprende-a-identificar-os-e-mails-falsos' }
  },
  {
    id: 'ctt-2026', data: '2026-04-27', empresa: 'CTT', dominios: ['ctt.pt'], tipo: 'fuga', estado: 'por_confirmar',
    get titulo() { return tt('Alegado ataque aos cacifos Locky dos CTT'); },
    get resumo() { return tt('Um atacante afirmou num fórum de cibercrime ter dados de cerca de um milhão de clientes: nome, telefone, email, histórico de encomendas e horas de entrega. À data da notícia, os CTT ainda não tinham feito qualquer comunicado.'); },
    get importa() { return tt('Com um histórico de encomendas real, um email falso de "taxas alfandegárias" parece verdadeiro.'); },
    fonte: { nome: '4gnews', url: 'https://4gnews.pt/ctt-sob-ataque-informatico-e-os-teus-dados-podem-estar-em-risco/' }
  },
  {
    id: 'netflix-2024', data: '2024-12-18', empresa: 'Netflix', dominios: ['netflix.com'], tipo: 'multa', estado: 'confirmado',
    get titulo() { return tt('Netflix multada em 4,75 milhões de euros nos Países Baixos'); },
    get resumo() { return tt('A autoridade neerlandesa de proteção de dados concluiu que, entre 2018 e 2020, a Netflix não explicou bem porque recolhia dados, com quem os partilhava, quanto tempo os guardava e como os protegia fora da Europa. A Netflix recorreu.'); },
    get importa() { return tt('É exatamente isto que um pedido de acesso te obriga a responder.'); },
    fonte: { nome: 'Al Arabiya', url: 'https://english.alarabiya.net/News/world/2024/12/18/dutch-authorities-fine-netflix-4-75-mln-euros-over-personal-data-use' }
  },
  {
    id: 'linkedin-2024', data: '2024-10-24', empresa: 'LinkedIn', dominios: ['linkedin.com'], tipo: 'multa', estado: 'confirmado',
    get titulo() { return tt('LinkedIn multado em 310 milhões de euros pela Irlanda'); },
    get resumo() { return tt('A autoridade irlandesa concluiu que o LinkedIn usou dados dos membros para analisar comportamentos e dirigir publicidade sem uma base legal válida.'); },
    get importa() { return tt('O direito de oposição permite-te parar o uso dos teus dados para publicidade.'); },
    fonte: { nome: 'Data Protection Commission', url: 'https://dataprotection.ie/en/news-media/press-releases/irish-data-protection-commission-fines-linkedin-ireland-eu310-million' }
  },
  {
    id: 'vinted-2024', data: '2024-07-03', empresa: 'Vinted', dominios: ['vinted.pt', 'vinted.com'], tipo: 'multa', estado: 'confirmado',
    get titulo() { return tt('Vinted multada em 2,4 milhões de euros por falhar pedidos de apagamento'); },
    get resumo() { return tt('A autoridade lituana concluiu que a Vinted recusou apagar dados a quem não apresentava um "motivo específico", tratou mal pedidos de acesso e escondia utilizadores sem os avisar (shadow banning).'); },
    get importa() { return tt('Não precisas de justificar um pedido de apagamento. Se a empresa recusar, podes queixar-te à CNPD.'); },
    fonte: { nome: 'LRT', url: 'https://www.lrt.lt/en/news-in-english/19/2310451/lithuania-s-vinted-fined-eur2-4m-for-consumer-data-breaches' }
  },
  {
    id: 'grindr-2024', data: '2024-07-01', empresa: 'Grindr', dominios: ['grindr.com'], setores: ['encontros'], tipo: 'multa', estado: 'confirmado',
    get titulo() { return tt('Tribunal confirma multa de 5,7 milhões de euros ao Grindr'); },
    get resumo() { return tt('Um tribunal norueguês confirmou que a app de encontros partilhou dados dos utilizadores com anunciantes sem um consentimento válido.'); },
    get importa() { return tt('Em apps de encontros, até o simples facto de teres conta pode revelar a tua orientação sexual.'); },
    fonte: { nome: 'noyb', url: 'https://noyb.eu/en/norwegian-court-confirms-eu-57-million-fine-grindr' }
  },
  {
    id: 'spotify-2023', data: '2023-06-13', empresa: 'Spotify', dominios: ['spotify.com'], tipo: 'multa', estado: 'confirmado',
    get titulo() { return tt('Spotify multado em 58 milhões de coroas suecas'); },
    get resumo() { return tt('A autoridade sueca concluiu que, quando os utilizadores pediam os seus dados, o Spotify entregava-os mas não explicava com clareza como os usava.'); },
    get importa() { return tt('Num pedido de acesso, a empresa tem de dizer também para que usa os dados, não só entregá-los.'); },
    fonte: { nome: 'IMY', url: 'https://imy.se/en/news/administrative-fee-against-spotify' }
  },
  {
    id: 'tap-2022', data: '2022-09-22', empresa: 'TAP', dominios: ['flytap.com', 'tap.pt'], tipo: 'fuga', estado: 'confirmado',
    get titulo() { return tt('Dados de cerca de 1,5 milhões de clientes da TAP publicados'); },
    get resumo() { return tt('Depois de um ataque detetado em agosto, o grupo Ragnar Locker publicou 581 GB com nome, nacionalidade, data de nascimento, morada, email, telefone e número de passageiro frequente.'); },
    get importa() { return tt('Dados como a data de nascimento e a morada não se mudam como uma palavra-passe.'); },
    fonte: { nome: 'Executive Digest', url: 'https://executivedigest.sapo.pt/?p=324074' }
  },
  {
    id: 'revolut-2022', data: '2022-09-20', empresa: 'Revolut', dominios: ['revolut.com'], tipo: 'fuga', estado: 'confirmado',
    get titulo() { return tt('Fuga na Revolut expõe dados de mais de 50 mil clientes'); },
    get resumo() { return tt('Um atacante usou engenharia social para entrar na base de dados. Segundo a comunicação às autoridades lituanas, foram afetados 50.150 clientes: nome, morada, email, telefone e dados parciais do cartão.'); },
    get importa() { return tt('Mesmo num banco digital, os dados de contacto bastam para burlas por telefone.'); },
    fonte: { nome: 'TechCrunch', url: 'https://techcrunch.com/2022/09/20/revolut-cyberattack-thousands-exposed' }
  },
  {
    id: 'edp-2020', data: '2020-04-15', empresa: 'EDP', dominios: ['edp.pt', 'edp.com'], tipo: 'fuga', estado: 'confirmado',
    get titulo() { return tt('EDP atacada com ransomware'); },
    get resumo() { return tt('O grupo Ragnar Locker cifrou sistemas da EDP, disse ter levado 10 TB de ficheiros e pediu 1580 bitcoins (cerca de 10,9 milhões de dólares) para não os divulgar.'); },
    get importa() { return tt('Uma empresa grande também pode ser atacada. Quanto menos dados teus guardar, menos há para perder.'); },
    fonte: { nome: 'Bitdefender', url: 'https://www.bitdefender.com/en-au/blog/hotforsecurity/portuguese-energy-company-hit-with-ragnar-locker-ransomware-attackers-demand-10-million-to-decrypt-the-data' }
  }
];
const TIPOS_NOTICIA = {
  fuga: { get label() { return tt('Fuga de dados'); }, style: 'bg-rose-400/15 text-rose-200' },
  multa: { get label() { return tt('Multa'); }, style: 'bg-amber-400/15 text-amber-100' },
  fraude: { get label() { return tt('Burla'); }, style: 'bg-orange-400/15 text-orange-200' }
};

// Como as empresas tratam os dados: o essencial, com o direito que responde a cada ponto
// Guia da página Notícias: as perguntas que importam, com a resposta e o artigo do RGPD.
// Cada bloco é um parágrafo (texto) ou uma lista (array). "filtro" mostra os casos reais desse tipo.
const GUIA = [
  {
    id: 'porque', icone: 'lupa', get pergunta() { return tt('Porque importa saber quem tem os teus dados?'); },
    blocos: [
      tt('Cada empresa que guarda os teus dados é mais um sítio de onde eles podem fugir. Muitas são contas antigas de que já nem te lembras, mas que continuam a guardar o teu nome, email, morada ou dados de pagamento.'),
      tt('Não podes pedir que apaguem o que não sabes que existe. Quanto menos empresas tiverem os teus dados, menos fugas te afetam.')
    ],
    get acao() { return tt('Começa pelas empresas de áreas sensíveis: saúde, finanças e encontros.'); }
  },
  {
    id: 'consequencias', icone: 'mensagem', get pergunta() { return tt('O que pode acontecer se os teus dados fugirem?'); },
    blocos: [
      tt('Os dados de uma fuga acabam muitas vezes à venda e são usados para enganar pessoas. Com o teu nome verdadeiro e o que compraste, uma mensagem falsa parece mesmo da empresa.'),
      [
        tt('Mensagens falsas em nome da empresa: uma entrega pendente, uma fatura em atraso, um problema na conta, sempre com um link.'),
        tt('Chamadas de falsos funcionários do banco ou da operadora, que já sabem quem és.'),
        tt('A burla «Olá pai, olá mãe»: alguém finge ser um filho com um número novo e pede dinheiro por MB WAY.'),
        tt('Entradas noutras contas, se usas a mesma palavra-passe em vários sítios.'),
        tt('Roubo de identidade: com o NIF, a morada e uma cópia do cartão de cidadão, podem tentar abrir contas ou pedir crédito em teu nome.'),
        tt('Mais spam e mais chamadas comerciais.')
      ]
    ],
    filtro: ['fraude', tt('Ver burlas reais')]
  },
  {
    id: 'venda', icone: 'troca', get pergunta() { return tt('Uma empresa pode vender ou passar os teus dados a outra?'); },
    blocos: [
      tt('Só se tiver uma razão legal para isso, muitas vezes o teu consentimento (artigo 6.º do RGPD). E tem de ser transparente:'),
      [
        tt('Quando recolhe os teus dados, tem de te dizer a quem os vai passar, ou pelo menos a que tipo de empresas (artigo 13.º).'),
        tt('A empresa que os recebe tem de te avisar, em regra no prazo de um mês, e dizer-te de onde vieram (artigo 14.º).'),
        tt('Se deste consentimento, podes retirá-lo quando quiseres, e tem de ser tão fácil como foi dá-lo (artigo 7.º).')
      ]
    ],
    get acao() { return tt('Um pedido de acesso obriga a empresa a dizer-te a quem passou os teus dados (artigo 15.º).'); }
  },
  {
    id: 'apagar_cadeia', icone: 'lixo', get pergunta() { return tt('Se pedires a uma empresa para apagar, as outras também apagam?'); },
    blocos: [
      tt('Depende do papel da outra empresa.'),
      [
        tt('Se trabalha por conta da primeira (um terceiro, como o Mailchimp, que lhe envia os emails): só pode usar os teus dados como a primeira manda. Quando a primeira apaga, tem de garantir que esse terceiro também apaga (artigo 28.º).'),
        tt('Se recebeu ou comprou os teus dados para os usar ela própria: a primeira tem de a avisar do teu pedido (artigo 19.º), a não ser que seja impossível ou exija um esforço desproporcionado. Mas a segunda responde pelos dados que tem: para teres a certeza, pede-lhe o apagamento a ela também.')
      ]
    ],
    get acao() { return tt('Pergunta à primeira empresa a quem passou os teus dados: tem de te dizer (artigo 19.º).'); }
  },
  {
    id: 'recusar', icone: 'balanca', get pergunta() { return tt('A empresa pode recusar apagar os teus dados?'); },
    blocos: [
      tt('Pode, em alguns casos (artigo 17.º):'),
      [
        tt('se ainda precisa deles, por exemplo enquanto tens um contrato ativo;'),
        tt('se a lei a obriga a guardá-los, como as faturas, durante vários anos;'),
        tt('se precisa deles para se defender num processo em tribunal.')
      ],
      tt('Mesmo assim, tem de te responder no prazo de um mês e explicar porquê (artigo 12.º). E o marketing tem de parar sempre que o pedires (artigo 21.º).')
    ]
  },
  {
    id: 'fuga', icone: 'escudo', get pergunta() { return tt('O que tem de fazer uma empresa quando há uma fuga?'); },
    blocos: [
      tt('Tem 72 horas para avisar a CNPD, a autoridade portuguesa de proteção de dados (artigo 33.º). Se a fuga te puder trazer um risco elevado, tem de te avisar a ti, sem demora (artigo 34.º).'),
      tt('Se a fuga te causar danos, materiais ou não, tens direito a indemnização (artigo 82.º) e podes apresentar queixa na CNPD (artigo 77.º).')
    ],
    get acao() { return tt('Se receberes um aviso: muda a palavra-passe dessa conta e das outras onde a uses, e desconfia de mensagens em nome da empresa.'); },
    filtro: ['fuga', tt('Ver fugas reais')]
  },
  {
    id: 'tempo', icone: 'relogio', get pergunta() { return tt('Quanto tempo podem guardar os teus dados?'); },
    blocos: [tt('Só enquanto forem precisos para o fim com que os recolheram (artigo 5.º). Na prática, muitas empresas guardam-nos durante anos, mesmo depois de deixares de ser cliente.')],
    get acao() { return tt('Um pedido de acesso obriga-as a dizer-te durante quanto tempo os guardam (artigo 15.º).'); }
  },
  {
    id: 'publicidade', icone: 'alvo', get pergunta() { return tt('Usam os teus dados para publicidade?'); },
    blocos: [tt('Muitas usam o que compras, vês e clicas para traçar um perfil teu e decidir que anúncios te mostram, às vezes com a ajuda de outras empresas.')],
    get acao() { return tt('Podes opor-te ao marketing a qualquer momento, e a empresa tem de parar (artigo 21.º).'); }
  },
  {
    id: 'fora_europa', icone: 'globo', get pergunta() { return tt('Os teus dados podem sair da Europa?'); },
    blocos: [tt('Podem, mas só para países com uma proteção equivalente ou com garantias específicas, como contratos-tipo aprovados pela Comissão Europeia (artigos 44.º a 49.º).')],
    get acao() { return tt('Um pedido de acesso diz-te para onde vão os teus dados e com que garantias (artigo 15.º).'); }
  },
  {
    id: 'proteger', icone: 'cadeado', get pergunta() { return tt('Como te podes proteger?'); },
    blocos: [[
      tt('Usa uma palavra-passe diferente em cada conta (um gestor de palavras-passe ajuda) e liga a autenticação em dois passos.'),
      tt('Desconfia de mensagens com pressa ou com links. Confirma sempre pelo site ou pelo número oficial da empresa.'),
      tt('Dá só os dados que são mesmo precisos.'),
      tt('Pede para apagar as contas que já não usas. O Veto prepara o pedido por ti.')
    ]]
  }
];

/* ==========================================================================
   Programa de teste (validação de mercado)
   Cada testador recebe um código de convite pessoal. Com o consentimento dele,
   a app envia eventos anónimos (contagens, nunca dados de email) para uma folha
   de cálculo, através de uma Web App do Google Apps Script.
   Cola em URL o endereço da tua Web App (termina em /exec). Enquanto estiver
   vazio, os eventos ficam guardados neste dispositivo e seguem mais tarde.
   ========================================================================== */
const TESTE = { URL: 'https://script.google.com/macros/s/AKfycbxriEsOIy6mvbaaf5HuabMNDDToHGYTPBjUrW6c1VA7uroZ61RUShmt5zCkJsWYp-s00Q/exec', MAX_FILA: 300 };

// O teu Google OAuth Client ID (termina em .apps.googleusercontent.com). Não é segredo:
// com ele preenchido, os testadores não veem o campo e só carregam em "Ligar Gmail".

const GOOGLE_CLIENT_ID = '788465290091-1499vipmp7l7fv0t9oguigev9mlptibq.apps.googleusercontent.com';
//const GOOGLE_CLIENT_ID = '937297986746-k81vu89sv318tkvmv6ev8e2ht7dt3r82.apps.googleusercontent.com';
// Enquanto a app estiver em teste no Google, só contas convidadas podem ligar o Gmail.
// Cola aqui o link de um formulário (por exemplo, Google Forms) onde as pessoas pedem acesso.
const PEDIR_ACESSO_URL = '';

const VERSAO = 'prototipo-0.7';

/* ==========================================================================
   Configuração
   ========================================================================== */
const GMAIL_READ_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
// Enviar um pedido pelo Gmail: o Google só pede esta autorização depois de a pessoa ver o email
// completo e carregar em «Aceitar e enviar». O email da conta serve para confirmar que o pedido
// sai da conta onde a empresa foi encontrada.
const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
// Endereço de email simples (sem nomes, vírgulas nem cabeçalhos). Fica aqui em cima: o desenho inicial já o usa.
const EMAIL_SEGURO = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[a-z]{2,}$/i;
const EMAIL_SCOPE = 'https://www.googleapis.com/auth/userinfo.email';
// Os emails mais recentes da caixa, sem spam, lixo, enviados nem rascunhos
// (os enviados são teus, não de empresas).
const GMAIL_QUERY = '-in:spam -in:trash -in:sent -in:drafts -in:chats';
const GMAIL_MAX_EMAILS = 500;
const GMAIL_PARALELO = 10; // pedidos ao mesmo tempo
// Limite do Gmail por conta: 6.000 unidades por minuto. Ler um email (messages.get) custa 20
// e listar (messages.list) custa 5, ou seja, cerca de 300 emails por minuto. Ficamos a 90 %.
// Enviar um email (messages.send) custa 100.
const GMAIL_QUOTA = { UNIDADES: 6000, JANELA_MS: 60000, MARGEM: 0.9, CUSTO_GET: 20, CUSTO_LIST: 5, CUSTO_SEND: 100 };
const CUSTO_CONVERSA = 10; // unidades de quota do Gmail por threads.get (ver se as empresas responderam)
let verificandoRespostas = false;
const RESPONSE_BUFFER_DAYS = 3;
const STORAGE_KEY = 'veto.prototipo.v2';
const VERSAO_APP = '1.34';
const PREFIXO_RESERVA = 'veto.prototipo.v2.conta.';
const RESERVA_SEM_DONO = `${PREFIXO_RESERVA}sem-dono`; // dados de antes de haver contas: ficam para quem entrar
// O que pertence à conta. O resto do estado é do dispositivo (teste, opinião, app de email...).
const CAMPOS_DA_CONTA = ['empresas', 'pedidos', 'contas', 'contaSelecionada', 'analisadoEm', 'demo', 'contaEmail', 'emailsAnalisados', 'acompanhadoEm', 'donoVeto', 'donoEmail'];
const reservasEmMemoria = new Map(); // vale mesmo que o browser não deixe guardar
const PEDIDOS_GRATIS_POR_DIA = 3;

const multiPartPublicSuffixes = new Set(['co.uk', 'com.au', 'co.nz', 'co.za', 'com.br', 'com.mx', 'com.pt']);
const ignoredDomains = new Set([
  'gmail.com', 'googlemail.com', 'google.com', 'accounts.google.com',
  'mail.google.com', 'googleusercontent.com', 'googleapis.com',
  'facebookmail.com', 'facebook.com', 'instagram.com',
  // Fornecedores de email pessoal: um remetente destes é uma pessoa, não uma empresa
  'hotmail.com', 'outlook.com', 'live.com', 'msn.com', 'yahoo.com', 'icloud.com',
  'me.com', 'sapo.pt', 'proton.me', 'protonmail.com', 'gmx.com', 'aol.com'
]);

const KINDS = {
  likely_account: { get label() { return tt('Conta'); }, get filtro() { return tt('Tens conta'); }, style: 'text-rose-200 bg-rose-400/10', bar: 'bg-ink', get help() { return tt('Recebeste um email de boas-vindas, de registo ou de palavra-passe. Provavelmente tens conta.'); } },
  purchase: { get label() { return tt('Compra'); }, get filtro() { return tt('Compraste'); }, style: 'text-amber-200 bg-amber-400/10', bar: 'bg-ink/60', get help() { return tt('Recebeste recibos, faturas ou confirmações de encomenda. A empresa guarda dados da compra, como o nome e a morada.'); } },
  newsletter: { get label() { return tt('Newsletter'); }, get filtro() { return tt('Recebes publicidade'); }, style: 'text-sky-200 bg-sky-400/10', bar: 'bg-ink/30', get help() { return tt('Só recebes marketing. A empresa tem o teu email, mas pode não haver conta.'); } },
  unknown: { get label() { return tt('Por confirmar'); }, get filtro() { return tt('Sem tipo claro'); }, style: 'text-slate-300 bg-slate-700/60', bar: 'bg-ink/15', get help() { return tt('Há emails desta empresa, mas nenhuma regra os explica. Revê tu.'); } }
};

// O que cada tipo de relação costuma deixar nas mãos da empresa ("Porquê esta empresa?")
const O_QUE_GUARDAM = {
  get likely_account() { return tt('Os dados da conta (nome, email e, muitas vezes, telefone) e o que fazes no serviço.'); },
  get purchase() { return tt('Nome, morada, contactos e o histórico das tuas compras.'); },
  get newsletter() { return tt('O teu email e, muitas vezes, quando abres as mensagens e em que links carregas.'); },
  get unknown() { return tt('Pelo menos o teu endereço de email.'); }
};
const KIND_ORDER = ['likely_account', 'purchase', 'newsletter', 'unknown'];

// Tempo perdido com uma empresa: 9 s por email recebido (tempo médio a olhar para um email,
// segundo a Litmus, 2022) e 2 min por email que lhe escreveste (estimativa nossa).
const TEMPO = { LER_S: 9, ESCREVER_S: 120 };
function tempoPerdidoS(empresa) {
  const ev = empresa.evidence || {};
  return (ev.totalRecebidos ?? ev.count ?? 0) * TEMPO.LER_S + (ev.enviados || 0) * TEMPO.ESCREVER_S;
}
// Versão curta para caber num mosaico pequeno: "40 min", "1h32"
function duracaoCurta(segundos) {
  const minutos = Math.round(segundos / 60);
  if (minutos < 1) return '&lt;1 min';
  if (minutos < 60) return `${minutos} min`;
  return `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`;
}
function formatarDuracao(segundos) {
  if (segundos < 60) return tt('menos de 1 min');
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `${horas} h ${resto} min` : `${horas} h`;
}

const SUBJECT_RULES = [
  { kind: 'likely_account', get reason() { return tt('Email de boas-vindas, registo ou palavra-passe'); },
    re: /bem-vind|boas-vindas|welcome|confirm\w*\s.*(conta|registo|e-?mail)|verifi|ativ\w*\s.*conta|activate|palavra-passe|password|reset|registo|sign ?up|inscri|criaste|nova conta|new account|account created|in[ií]cio de sess[aã]o/i },
  { kind: 'purchase', get reason() { return tt('Recibo, fatura ou encomenda'); },
    re: /encomenda|order|fatura|factura|invoice|recibo|receipt|compra|purchase|pagamento|payment|enviad|shipped|entrega|delivery|reserva|booking|bilhete/i }
];

const RIGHTS = {
  access: {
    get label() { return tt('Pedir os meus dados'); }, get short() { return tt('Acesso'); }, get article() { return tt('artigo 15.º'); },
    get subject() { return tt('Pedido de acesso aos dados pessoais (artigo 15.º do RGPD)'); },
    body: (nome) => tt('Exmos. Senhores da {0},\n\nAo abrigo do artigo 15.º do RGPD, solicito:\n1. A confirmação de que tratam dados pessoais que me dizem respeito;\n2. Uma cópia desses dados;\n3. Informação sobre as finalidades do tratamento, os destinatários, o prazo de conservação e a origem dos dados.\n\nOs dados estão associados ao endereço de email a partir do qual envio este pedido.\n\nAguardo resposta no prazo de um mês, nos termos do artigo 12.º, n.º 3, do RGPD.\n\nCom os melhores cumprimentos.', [nome])
  },
  erasure: {
    get label() { return tt('Apagar os meus dados'); }, get short() { return tt('Apagamento'); }, get article() { return tt('artigo 17.º'); },
    get subject() { return tt('Pedido de apagamento de dados pessoais (artigo 17.º do RGPD)'); },
    body: (nome) => tt('Exmos. Senhores da {0},\n\nAo abrigo do artigo 17.º do RGPD, solicito o apagamento de todos os dados pessoais que me dizem respeito, associados ao endereço de email a partir do qual envio este pedido. Caso tenha dado consentimento para algum tratamento, retiro-o (artigo 7.º, n.º 3).\n\nPeço confirmação por escrito do apagamento, no prazo de um mês (artigo 12.º, n.º 3, do RGPD).\n\nCom os melhores cumprimentos.', [nome])
  },
  objection: {
    get label() { return tt('Parar o marketing'); }, get short() { return tt('Oposição'); }, get article() { return tt('artigo 21.º'); },
    get subject() { return tt('Oposição ao marketing direto e à definição de perfis (artigo 21.º do RGPD)'); },
    body: (nome) => tt('Exmos. Senhores da {0},\n\nAo abrigo do artigo 21.º, n.ºs 2 e 3, do RGPD, oponho-me ao tratamento dos meus dados pessoais para marketing direto, incluindo a definição de perfis relacionada com esse marketing. Retiro também qualquer consentimento que tenha dado para personalização ou publicidade (artigo 7.º, n.º 3).\n\nSolicito ainda:\n1. O apagamento dos dados tratados apenas para esse fim (artigo 17.º, n.º 1, alínea c));\n2. Informação sobre se tomam decisões automatizadas a meu respeito e sobre a lógica envolvida (artigo 15.º, n.º 1, alínea h)).\n\nPeço confirmação por escrito no prazo de um mês (artigo 12.º, n.º 3, do RGPD).\n\nCom os melhores cumprimentos.', [nome])
  },
  portability: {
    get label() { return tt('Receber os dados num ficheiro'); }, get short() { return tt('Portabilidade'); }, get article() { return tt('artigo 20.º'); },
    get subject() { return tt('Pedido de portabilidade dos dados pessoais (artigo 20.º do RGPD)'); },
    body: (nome) => tt('Exmos. Senhores da {0},\n\nAo abrigo do artigo 20.º do RGPD, solicito que me enviem os dados pessoais que me dizem respeito e que vos forneci, incluindo os dados resultantes da utilização do vosso serviço, num formato estruturado, de uso corrente e de leitura automática (por exemplo, CSV ou JSON).\n\nOs dados estão associados ao endereço de email a partir do qual envio este pedido.\n\nAguardo resposta no prazo de um mês, nos termos do artigo 12.º, n.º 3, do RGPD.\n\nCom os melhores cumprimentos.', [nome])
  }
};

// Os quatro direitos, pela ordem em que aparecem no mapa, com uma frase simples cada
const DIREITOS_NO_MAPA = [
  { right: 'access', get titulo() { return tt('Acesso'); }, get frase() { return tt('Saber que dados têm e receber uma cópia'); } },
  { right: 'portability', get titulo() { return tt('Portabilidade'); }, get frase() { return tt('Receber os dados num ficheiro para levar para outro serviço'); } },
  { right: 'erasure', get titulo() { return tt('Apagamento'); }, get frase() { return tt('Pedir que apaguem os teus dados'); } },
  { right: 'objection', get titulo() { return tt('Oposição'); }, get frase() { return tt('Parar o marketing e os perfis de publicidade'); } }
];

// Resultados que o utilizador pode registar quando a empresa responde.
// holdsData: true = a empresa tem os dados; false = não tem (ou apagou); null = ainda não se sabe.
const OUTCOMES = {
  data_received: { get label() { return tt('Enviou-me os dados'); }, holdsData: true, closeReason: 'data_received', get badge() { return tt('Enviou-te os dados'); } },
  data_erased: { get label() { return tt('Apagou os meus dados'); }, holdsData: false, closeReason: 'data_erased', get badge() { return tt('Apagou os teus dados'); } },
  objection_accepted: { get label() { return tt('Aceitou: deixa de usar para marketing'); }, holdsData: true, closeReason: 'objection_accepted', get badge() { return tt('Sem marketing'); } },
  no_data: { get label() { return tt('Diz que não tem dados meus'); }, holdsData: false, closeReason: 'other', get badge() { return tt('Diz que não tem dados'); } },
  company_refused: { get label() { return tt('Recusou o pedido'); }, holdsData: true, closeReason: 'company_refused', get badge() { return tt('Recusou'); } },
  partial: { get label() { return tt('Respondeu, mas ainda sem resultado'); }, holdsData: null, closeReason: null, get badge() { return tt('Respondeu'); } },
  no_reply: { get label() { return tt('Sem resposta no prazo'); }, holdsData: null, closeReason: 'no_reply', get badge() { return tt('Sem resposta'); } },
  // Só o Veto o usa: viu uma resposta no Gmail. O pedido fica concluído; o resultado em detalhe é opcional.
  replied: { get label() { return tt('Respondeu'); }, holdsData: null, closeReason: 'replied', get badge() { return tt('Respondeu'); } }
};
const OUTCOMES_BY_RIGHT = {
  access: ['data_received', 'no_data', 'company_refused', 'partial'],
  erasure: ['data_erased', 'no_data', 'company_refused', 'partial'],
  objection: ['objection_accepted', 'no_data', 'company_refused', 'partial'],
  portability: ['data_received', 'no_data', 'company_refused', 'partial']
};

/* ==========================================================================
   Gravidade: quão grave seria se os dados desta empresa se perdessem
   (fuga, venda ou uso indevido). Escala fixa de quatro níveis.
   A cor vem sempre com ícone (barras) e texto, nunca sozinha;
   no mapa, os pontos mais graves também são maiores.
   ========================================================================== */
// Cores da gravidade. Com «Cores para daltonismo», o vermelho → verde dá lugar a laranja → azul,
// que se distingue com protanopia, deuteranopia e tritanopia (validado com simulação Machado 2009).
// daltonismo: [tema escuro, tema claro]
const SEVERITY = {
  critica: { get label() { return tt('Crítica'); }, nivel: 4, cor: '#d03b3b', daltonismo: ['#ff5f1f', '#c2410c'], r: 7.5, get hex() { return corDaGravidade(this); } },
  alta: { get label() { return tt('Alta'); }, nivel: 3, cor: '#ec835a', daltonismo: ['#ffc04d', '#e8a200'], r: 6.5, get hex() { return corDaGravidade(this); } },
  media: { get label() { return tt('Média'); }, nivel: 2, cor: '#fab219', daltonismo: ['#7fb1ff', '#4fa3e8'], r: 5.5, get hex() { return corDaGravidade(this); } },
  baixa: { get label() { return tt('Baixa'); }, nivel: 1, cor: '#719b08', daltonismo: ['#3f6fd8', '#1d4ea8'], r: 4.5, get hex() { return corDaGravidade(this); } }
};

// «Cores para daltonismo»: escolha guardada só neste browser, como o tema
function modoDaltonismo() {
  return document.documentElement.classList.contains('daltonismo');
}

function temaClaro() {
  return document.documentElement.classList.contains('light');
}

function corDaGravidade(g) {
  return modoDaltonismo() ? g.daltonismo[temaClaro() ? 1 : 0] : g.cor;
}

// Forma de cada gravidade no mapa. Sem o modo, só a crítica muda (losango);
// com o modo, cada uma tem a sua: losango, triângulo, quadrado e círculo.
function formaDaGravidade(gravidade) {
  if (gravidade === 'critica') return 'losango';
  if (!modoDaltonismo()) return 'circulo';
  return { alta: 'triangulo', media: 'quadrado' }[gravidade] || 'circulo';
}

// O desenho de um ponto (empresa ou terceiro). Devolve o SVG e o raio exterior, para o anel ficar à volta.
function corpoDoPonto(forma, r, cor, { traco = 1, extra = '' } = {}) {
  const n = (v) => Math.round(v * 100) / 100;
  if (forma === 'losango') {
    const R = r * 1.15;
    return { R, svg: `<path d="M0 ${n(-R)} L${n(R)} 0 L0 ${n(R)} L${n(-R)} 0Z" fill="${cor}" stroke="${cor}" stroke-width="${n(traco)}" stroke-linejoin="round"${extra}/>` };
  }
  if (forma === 'triangulo') {
    // Mesma área que o círculo, aproximadamente; o centro do triângulo fica no centro do ponto
    const R = r * 1.42;
    return { R, svg: `<path d="M0 ${n(-R)} L${n(R * 0.866)} ${n(R / 2)} L${n(-R * 0.866)} ${n(R / 2)}Z" fill="${cor}" stroke="${cor}" stroke-width="${n(traco)}" stroke-linejoin="round"${extra}/>` };
  }
  if (forma === 'quadrado') {
    const l = r * 0.9;
    return { R: l * 1.3, svg: `<rect x="${n(-l)}" y="${n(-l)}" width="${n(2 * l)}" height="${n(2 * l)}" rx="${n(l * 0.22)}" fill="${cor}"${extra}/>` };
  }
  return { R: r, svg: `<circle r="${n(r)}" fill="${cor}"${extra}/>` };
}

// O anel do estado do pedido. Com o modo, «sem resposta» é mais grosso e «respondeu» é duplo,
// para não depender da cor (laranja e verde confundem-se com daltonismo).
function anelDoPonto(anel, raio, { tracejado = '3 2.5', folgaDupla = 1.8, extra = '' } = {}) {
  if (!anel) return '';
  const n = (v) => Math.round(v * 100) / 100;
  const daltonismo = modoDaltonismo();
  const classe = `${anel.classe}${daltonismo && anel.grosso ? ' mapa-anel-grosso' : ''}`;
  const circulo = (r) => `<circle r="${n(r)}" class="${classe}"${anel.tracejado ? ` stroke-dasharray="${tracejado}"` : ''}${extra}/>`;
  return circulo(raio) + (daltonismo && anel.duplo ? circulo(raio + folgaDupla) : '');
}
const SEVERITY_ORDER = ['critica', 'alta', 'media', 'baixa'];

// A gravidade parte da área. Se só recebes marketing, a empresa provavelmente
// só tem o teu email, por isso desce um nível.
function gravidadeDe(empresa) {
  const setor = SECTORS[empresa.sector] || SECTORS.outros;
  let indice = SEVERITY_ORDER.indexOf(setor.gravidade);
  let motivo = setor.porque;
  if (empresa.kind === 'newsletter' && indice < SEVERITY_ORDER.length - 1) {
    indice += 1;
    motivo += tt(' Como só recebes marketing, provavelmente só têm o teu email.');
  }
  return { chave: SEVERITY_ORDER[indice], motivo };
}

// Ícone de barras (1 a 4), para a gravidade não depender só da cor
function iconeGravidade(chave, altura = 10) {
  const g = SEVERITY[chave];
  const barras = [0, 1, 2, 3].map((i) => `<rect x="${i * 3.5}" y="${9 - (i + 1) * 2.25}" width="2.5" height="${(i + 1) * 2.25}" rx="0.6" fill="${i < g.nivel ? g.hex : '#4d4354'}"/>`).join('');
  return `<svg viewBox="0 0 13.5 9" width="${Math.round(altura * 1.5)}" height="${altura}" aria-hidden="true" class="inline-block shrink-0">${barras}</svg>`;
}

function seloGravidade(chave, prefixo = 'Gravidade') {
  return `<span class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">${iconeGravidade(chave)}${prefixo ? `${prefixo} ` : ''}${prefixo ? SEVERITY[chave].label.toLowerCase() : SEVERITY[chave].label}</span>`;
}

// Estados de cada empresa no mapa de exposição. "sempedido" = encontrada na análise, ainda sem pedido.
const BUCKETS = {
  confirmado: { get label() { return tt('Têm os teus dados'); }, dot: 'bg-rose-400', hex: '#fb7185' },
  atraso: { get label() { return tt('Em atraso'); }, dot: 'bg-orange-400', hex: '#fb923c' },
  espera: { get label() { return tt('À espera'); }, dot: 'bg-amber-200', hex: '#fde68a' },
  resolvido: { get label() { return tt('Já não têm'); }, dot: 'bg-lime', hex: '#c2ea5d' },
  sempedido: { get label() { return tt('Ainda sem pedido'); }, dot: 'bg-slate-600', hex: '#655b6c' }
};
const MAP_ORDER = ['confirmado', 'atraso', 'espera', 'resolvido', 'sempedido'];

// Medidas do mapa (em unidades do SVG, que no telemóvel são cerca de 1 px)

const STATUS_LABELS = {
  get awaiting_confirmation() { return tt('À espera de confirmação: enviaste?'); },
  get sent() { return tt('Enviado (indicado por ti)'); },
  get reply_received() { return tt('Resposta recebida (indicada por ti)'); },
  get closed() { return tt('Fechado'); }
};

/* ==========================================================================
   Estado (guardado só neste dispositivo)
   ========================================================================== */
let estado = { empresas: [], pedidos: [], contas: [], contaSelecionada: 'todas', analisadoEm: null, demo: false };
let analiseEmCurso = null;
let filtroSetor = 'todos';
let filtroTipo = 'todas';
let modoResultados = 'lista';
let selecaoMapa = null; // { tipo: 'empresa' | 'terceiro' | 'setor', chave }
let legendaAberta = true; // «Como ler o mapa» começa aberta; a pessoa pode fechá-la
let rolarParaMapa = false; // depois de «ver no mapa» noutra página, leva a pessoa ao mapa
let pedidoParaMostrar = null; // depois de «ver pedido» noutra página, leva a pessoa a esse pedido
let lote = null; // pedir a uma ou a várias empresas: { passo: 'escolher' | 'rever' | 'enviar' | 'fim', right, selecionadas, envios, erro, onde, unica, conta }
                 // ou cancelar várias subscrições: { modo: 'cancelar', passo, conta, selecionadas, itens, erro, onde }

// Cores e medidas do mapa de exposição (a rede)
const REDE = {
  EMPRESA: '#c2ea5d',   // verde do logo
  get TERCEIRO() { return modoDaltonismo() ? (temaClaro() ? '#6b6070' : '#e4e0e6') : '#b9a2f5'; }, // lilás; cinzento com «Cores para daltonismo»
  PORMENOR: '#719b08',
  NUCLEO: '#807785',    // centro de cada área
  PASSO: 11,            // distância entre empresas vizinhas (unidades do desenho)
  FOLGA: 22,            // espaço entre áreas, onde cabe o nome da área
  LETRA: 10.5,          // tamanho dos nomes em píxeis, igual com qualquer zoom
  SATELITE: 44          // distância, em píxeis, da empresa escolhida aos seus terceiros
};
// Zoom do mapa (k = escala; x, y = deslocação, em unidades do desenho). Mantém-se ao escolher pontos.
let zoomMapa = { k: 1, x: 0, y: 0, assinatura: '' };
let redeDesenhada = null; // posições e nomes do último desenho, para o zoom
let pedidoDeZoom = 0;
let animacaoDeZoom = 0;
const RAIO_EMPRESA = { critica: 4.6, alta: 4, media: 3.5, baixa: 3 };

// Serviços de envio de email conhecidos (domínio do link de cancelamento → nome)
const TERCEIROS = {
  'mailchimp.com': 'Mailchimp', 'list-manage.com': 'Mailchimp', 'mcsv.net': 'Mailchimp', 'mcdlv.net': 'Mailchimp',
  'sendgrid.net': 'SendGrid', 'sendgrid.com': 'SendGrid',
  'exacttarget.com': 'Salesforce', 'salesforce.com': 'Salesforce',
  'klaviyo.com': 'Klaviyo', 'klaviyomail.com': 'Klaviyo',
  'braze.com': 'Braze', 'braze.eu': 'Braze',
  'hubspot.com': 'HubSpot', 'hubspotemail.net': 'HubSpot',
  'mailjet.com': 'Mailjet', 'brevo.com': 'Brevo', 'sendinblue.com': 'Brevo',
  'e-goi.com': 'E-goi', 'mktomail.com': 'Marketo', 'marketo.com': 'Marketo',
  'amazonses.com': 'Amazon SES', 'mailgun.org': 'Mailgun', 'mailgun.net': 'Mailgun',
  'emarsys.net': 'Emarsys', 'emarsys.com': 'Emarsys', 'selligent.com': 'Selligent',
  'createsend.com': 'Campaign Monitor', 'rs6.net': 'Constant Contact', 'constantcontact.com': 'Constant Contact',
  'customer.io': 'Customer.io', 'iterable.com': 'Iterable', 'mailerlite.com': 'MailerLite',
  'activecampaign.com': 'ActiveCampaign', 'getresponse.com': 'GetResponse', 'substack.com': 'Substack',
  'shopify.com': 'Shopify', 'intercom.io': 'Intercom', 'zendesk.com': 'Zendesk'
};
let filtroNoticias = 'todas';
let animarMapa = true;
let folhaAberta = false;
let opcoesFolha = [];

// Junta ao estado o que estava guardado (no arranque, ou a reserva de uma conta quando ela volta a entrar)
function aplicarEstadoGuardado(guardado) {
  if (!(guardado && Array.isArray(guardado.empresas) && Array.isArray(guardado.pedidos))) return false;
  estado = { ...estado, ...guardado };
  if (!estado.contaSelecionada) estado.contaSelecionada = 'todas';
  if (!Array.isArray(estado.contas)) {
    estado.contas = estado.empresas.length
      ? [{ email: estado.contaEmail || '', empresas: estado.empresas, analisadoEm: estado.analisadoEm, emailsAnalisados: estado.emailsAnalisados || 0 }]
      : [];
  }
  const contaSelecionada = String(estado.contaSelecionada || 'todas');
  estado.empresas = contaSelecionada.toLowerCase() === 'todas'
    ? juntarEmpresasDasContas(estado.contas)
    : (estado.contas.find((conta) => String(conta.email || '').toLowerCase() === contaSelecionada.toLowerCase())?.empresas || []);
  estado.empresas.forEach((empresa) => {
    if (!empresa.dpo_email) {
      empresa.dpo_email = contactoDeExemplo(empresa.domain);
      empresa.contactExample = true;
    }
  });
  return true;
}

function carregarEstado() {
  try {
    aplicarEstadoGuardado(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch (erro) {
    // Sem acesso ao armazenamento: a app funciona só em memória.
  }
}

// O estado como fica guardado: o assunto dos emails nunca é guardado, só fica em memória durante a sessão.
function estadoSerializavel() {
  const limparEmpresa = (empresa) => ({
    ...empresa,
    evidence: empresa.evidence ? {
      count: empresa.evidence.count, recentCount: empresa.evidence.recentCount, kinds: empresa.evidence.kinds,
      firstDate: empresa.evidence.firstDate, lastDate: empresa.evidence.lastDate, sampleDate: empresa.evidence.sampleDate, reason: empresa.evidence.reason,
      totalRecebidos: empresa.evidence.totalRecebidos, enviados: empresa.evidence.enviados
    } : null
  });
  const empresas = estado.empresas.map(limparEmpresa);
  const contas = contasAtivas().map((conta) => ({ ...conta, empresas: (conta.empresas || []).map(limparEmpresa) }));
  return { ...estado, empresas, contas };
}

function guardarEstado() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estadoSerializavel()));
  } catch (erro) {
    // Ignorar: sem armazenamento, os dados ficam só nesta sessão.
  }
}

function contasAtivas() {
  return Array.isArray(estado.contas) ? estado.contas : [];
}

function pedidosDaContaSelecionada() {
  const selecionada = String(estado.contaSelecionada || 'todas').toLowerCase();
  if (selecionada === 'todas') return estado.pedidos;
  return estado.pedidos.filter((pedido) =>
    String(contaDoPedido(pedido) || '').toLowerCase() === selecionada
  );
}

function renderContasCard() {
  const card = document.getElementById('contas-card');
  if (!card) return;
  const contas = contasAtivas();
  card.classList.toggle('hidden', contas.length === 0);
  if (!contas.length) return;
  card.innerHTML = `
    <div class="flex items-center justify-between gap-3">
      <div>
        <p class="text-sm font-semibold">${tt('Contas analisadas')}</p>
        <p class="mt-1 text-xs text-mist">${tt('{0} de {1} contas usadas', [contas.length, limiteDeContas()])}</p>
      </div>
      ${temPlus() && contas.length < limiteDeContas() ? `<button type="button" data-action="adicionar-conta" class="rounded-lg bg-lime px-3 py-2 text-xs font-bold text-ink">${tt('Adicionar conta')}</button>` : ''}
    </div>
    <div class="mt-3 flex flex-wrap gap-2">
      <button type="button" data-action="selecionar-conta" data-account="todas" class="rounded-lg px-3 py-2 text-xs font-semibold ${estado.contaSelecionada === 'todas' ? 'bg-lime text-ink' : 'border border-slate-700 text-slate-300'}">${tt('Todas as contas')}</button>
      ${contas.map((conta) => `<button type="button" data-action="selecionar-conta" data-account="${esc(conta.email)}" class="rounded-lg px-3 py-2 text-xs font-semibold ${estado.contaSelecionada.toLowerCase() === (conta.email || '').toLowerCase() ? 'bg-lime text-ink' : 'border border-slate-700 text-slate-300'}">${esc(conta.email || tt('Conta Gmail'))}</button>`).join('')}
    </div>`;
}

function selecionarConta(email) {
  estado.contaSelecionada = email || 'todas';
  estado.empresas = estado.contaSelecionada === 'todas'
    ? juntarEmpresasDasContas(contasAtivas())
    : (contasAtivas().find((conta) => conta.email?.toLowerCase() === estado.contaSelecionada.toLowerCase())?.empresas || []);
  renderTudo();
  guardarEstado();
}

/* ==========================================================================
   Arranque
   ========================================================================== */
const status = document.getElementById('analysis-status');

carregarEstado();
carregarMonitorizacao();
console.info('Veto, protótipo:', textoDaVersao());
const retornoPagamento = tratarRetornoPagamento();
// Ouve entradas e saídas desde o primeiro momento: mesmo que a subscrição não carregue, o login continua a funcionar
iniciarSessaoSupabase();
carregarPlus().catch((error) => {
  console.error('Não foi possível carregar a subscrição Veto+:', error);
}).then(() => {
  // Mesmo sem saber da subscrição, o Início não fica à espera da sessão para sempre
  sessaoConhecida = true;
  iniciarCheckoutPendente();
  renderTudo();
}).catch((error) => {
  console.error('Erro ao concluir o arranque:', error);
});
if (GOOGLE_CLIENT_ID) {
  document.getElementById('google-client-id').value = GOOGLE_CLIENT_ID;
  document.getElementById('client-id-box').classList.add('hidden');
}
const parametrosDoLink = new URLSearchParams(location.search);
const conviteNoLink = parametrosDoLink.get('convite') || '';
// De onde veio a pessoa (por exemplo, ?origem=linkedin). Só serve para contar visitas por canal.
const origemDoLink = (parametrosDoLink.get('origem') || parametrosDoLink.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
registarAbertura();
document.getElementById('auth-form').addEventListener('submit', (event) => {
  submeterAuth(event).catch((error) => console.error('Erro no registo:', error));
});
document.getElementById('analyze-button').addEventListener('click', (event) => {
  event.preventDefault();
  event.stopPropagation();
  const action = event.currentTarget.dataset.action;
  if (action === 'associar-email') {
    associarEmail();
  } else if (action === 'analisar-email') {
    ligarGmail();
  } else {
    abrirAuthModal();
  }
});
document.querySelector('[data-action="pedir-acesso"]')?.addEventListener('click', (event) => {
  event.preventDefault();
  event.stopPropagation();
  pedirAcessoAoTeste();
});
document.getElementById('search-input').addEventListener('input', renderEmpresas);
document.addEventListener('click', tratarClique);
// Que perguntas do guia são abertas, uma vez por pergunta em cada visita
// (o evento "toggle" não sobe, por isso apanha-se na descida)
const perguntasAbertas = new Set();
document.addEventListener('toggle', (evento) => {
  // «Como ler o mapa» fica aberta ou fechada como a pessoa a deixou, mesmo quando o mapa se volta a desenhar
  if (evento.target.matches?.('#map-legend details')) legendaAberta = evento.target.open;
  const pergunta = evento.target.matches?.('details[data-guia]') && evento.target.open && evento.target.dataset.guia;
  if (!pergunta || perguntasAbertas.has(pergunta)) return;
  perguntasAbertas.add(pergunta);
  registarEvento('guia_aberto', { pergunta });
}, true);
ligarZoomDoMapa();
// As áreas do mapa são elementos SVG: Enter e Espaço também as abrem.
document.addEventListener('keydown', (evento) => {
  if ((evento.key === 'Enter' || evento.key === ' ') && evento.target instanceof SVGElement && evento.target.closest('[data-action]')) {
    evento.preventDefault();
    tratarClique(evento);
  }
});
document.getElementById('sheet').addEventListener('click', (evento) => {
  if (evento.target.id !== 'sheet') return;
  const continuar = abrirFolha.aoFecharFora;
  fecharFolha();
  if (continuar) continuar();
});
// Pedir pelo Veto: escolher empresas, confirmar o endereço, fechar ao clicar fora ou com Esc (exceto a meio do envio)
const caixaLote = document.getElementById('lote');
caixaLote.addEventListener('change', (evento) => {
  if (!lote) return;
  const alvo = evento.target;
  const id = alvo.dataset?.loteEmpresa;
  if (id) {
    if (alvo.checked) lote.selecionadas.add(id);
    else lote.selecionadas.delete(id);
    // Só o rodapé e o "Selecionar todas" mudam: o desenho mantém a posição da lista
    const rolagem = caixaLote.querySelector('.overflow-y-auto')?.scrollTop || 0;
    renderLote();
    const lista = caixaLote.querySelector('.overflow-y-auto');
    if (lista) lista.scrollTop = rolagem;
    caixaLote.querySelector(`[data-lote-empresa="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (alvo.matches?.('[data-lote-confirmo]')) {
    lote.confirmado = alvo.checked;
    lote.erro = '';
    atualizarEstadoDoLote();
  }
});
caixaLote.addEventListener('input', (evento) => {
  if (!lote || !evento.target.matches?.('[data-lote-para]')) return;
  // A pessoa mexeu no endereço: se corrigiu o que o Veto estimou, já não há nada por confirmar
  lote.envios[0].email = evento.target.value.trim();
  lote.confirmado = false;
  atualizarEstadoDoLote();
});
caixaLote.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter' && lote && evento.target.matches?.('[data-lote-editar]')) {
    evento.preventDefault();
    tratarCliqueLote('lote-guardar-email', evento.target);
  }
});
caixaLote.addEventListener('click', (evento) => {
  if (evento.target.id === 'lote') fecharLote();
});
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && lote) fecharLote();
});
window.addEventListener('hashchange', renderTudo);
let esperaRedimensionar = 0;
window.addEventListener('resize', () => {
  clearTimeout(esperaRedimensionar);
  esperaRedimensionar = setTimeout(() => {
    const largura = document.getElementById('dot-map')?.clientWidth;
    if (vistaAtual() === 'resultados' && modoResultados === 'mapa' && redeDesenhada && largura
      && (Math.abs(largura - redeDesenhada.larguraPx) > 8 || Math.abs(window.innerHeight - redeDesenhada.alturaPx) > 8)) renderMapa();
  }, 200);
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') setTimeout(verificarPendente, 400);
});
// O modo exemplo foi retirado: apaga o que tenha ficado guardado de versões anteriores.
if (estado.demo || estado.pedidos.some((pedido) => pedido.demo)) limparExemplo();
// Já não há rascunhos: um pedido que não saiu deixa de existir (quem ficou com um, volta a pedi-lo no mapa)
estado.pedidos = estado.pedidos.filter((pedido) => pedido.status !== 'draft');
// Prazos antigos (mês + 3 dias) passam a 30 dias depois do envio
estado.pedidos.forEach((pedido) => { if (pedido.sentAt) pedido.dueDate = estimarPrazo(pedido.sentAt); });
// Pedidos antigos sem conta: se a empresa só foi encontrada numa conta, o pedido é dessa conta
estado.pedidos.forEach((pedido) => {
  if (pedido.contaEmail) return;
  const contas = contasDaEmpresa(pedido.companyId);
  if (contas.length === 1) pedido.contaEmail = contas[0];
});
renderTudo();
mostrarPerguntaConsentimento();
if (retornoPagamento) mostrarRetornoPagamento(retornoPagamento);
// Mudar de idioma: volta a desenhar tudo o que o app.js escreve
document.addEventListener('veto:languagechange', () => {
  const reabrirFolhaPendente = folhaAberta;
  if (reabrirFolhaPendente) fecharFolha();
  if (document.body.classList.contains('menu-fechado')) alternarMenu(true);
  // A mudança de idioma não inicia uma nova análise: mantém os cards visíveis.
  renderResumo.novaAnalise = false;
  renderTudo();
  renderTeste();
  registo.desenhar();
  if (reabrirFolhaPendente) setTimeout(verificarPendente, 0);
});
setTimeout(verificarPendente, 600);

/* ==========================================================================
   Análise do Gmail (só cabeçalhos)
   ========================================================================== */
// O acesso ao Gmail vive só em memória, só durante a análise (ou durante o envio de um pedido que a
// pessoa aceitou) e é revogado logo a seguir. Nunca vai para o localStorage nem para o servidor.
const GMAIL_TOKEN_MAX_MS = 20 * 60 * 1000; // rede de segurança: se a análise ou o envio encravar, o acesso cai aos 20 min
const acessoGmail = {
  token: null,
  relogio: 0,
  definir(token) {
    this.revogar(); // nunca há dois acessos ao mesmo tempo
    this.token = token;
    this.relogio = setTimeout(() => this.revogar(), GMAIL_TOKEN_MAX_MS);
  },
  // Esquece e revoga o token. aoTerminar(true|false) diz se o Google confirmou a revogação.
  revogar(aoTerminar = () => {}) {
    const token = this.token;
    clearTimeout(this.relogio);
    this.token = null;
    if (!token) { aoTerminar(true); return; }
    try {
      google.accounts.oauth2.revoke(token, (resposta) => aoTerminar(resposta?.successful === true));
    } catch (erro) {
      aoTerminar(false);
    }
  },
  // Ao fechar ou sair da página não há tempo para esperar pela resposta: pedido "keepalive".
  revogarAoSair() {
    const token = this.token;
    if (!token) return;
    clearTimeout(this.relogio);
    this.token = null;
    try {
      fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST', mode: 'no-cors', keepalive: true,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `token=${encodeURIComponent(token)}`
      });
    } catch (erro) { /* o token expira sozinho em, no máximo, 1 hora */ }
  }
};
window.addEventListener('pagehide', () => acessoGmail.revogarAoSair());

function ligarGmail(opcoes = {}) {
  if (!autenticado()) {
    abrirAuthModal();
    return;
  }

  const contas = contasAtivas();
  if (opcoes.adicionar && contas.length >= limiteDeContas()) {
    mostrarToast(tt('Atingiste o limite de {0} contas.', [limiteDeContas()]));
    return;
  }
  const contextoAnalise = {
    adicionar: Boolean(opcoes.adicionar),
    id: gerarId(),
    email: opcoes.adicionar ? null : (contas[0]?.email || null)
  };
  analiseEmCurso = contextoAnalise;
  const clientId = document.getElementById('google-client-id').value.trim();
  if (!clientId) {
    atualizarStatus(tt('Introduz o Google OAuth Client ID para ligar a tua conta.'), true);
    return;
  }
  // O ID do cliente acaba sempre em .apps.googleusercontent.com (não é o segredo GOCSPX-… nem uma chave AIza…)
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
    atualizarStatus(tt('Isto não parece um Client ID. Na Google Cloud Console, em Credenciais, copia o "ID do cliente" do tipo Aplicação Web: acaba em .apps.googleusercontent.com.'), true);
    return;
  }
  if (location.protocol === 'file:') {
    atualizarStatus(tt('Para ligar o Gmail, abre a app por http://localhost:8000 (com o servidor a correr), não com duplo clique no ficheiro.'), true);
    return;
  }
  if (!window.google?.accounts?.oauth2) {
    atualizarStatus(tt('A biblioteca de autenticação do Google ainda está a carregar. Tenta novamente.'), true);
    return;
  }
  const button = document.getElementById('analyze-button');
  button.disabled = true;
  button.innerHTML = `${tt('A preparar ligação')} <span class="animate-pulse">•••</span>`;
  document.getElementById('closed-test').classList.add('hidden');
  status.classList.add('hidden');
  registo.comecar();
  registo.passo('login', tt('A abrir o login do Google'));
  const tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: GMAIL_READ_SCOPE,
    error_callback: (erro) => erroNaJanelaGoogle(erro, button),
    callback: (response) => {
      if (response.error) {
        repor(button);
        registo.erro(response.error === 'access_denied' ? tt('O Google não deixou ligar esta conta.') : tt('O Google recusou a ligação ({0}).', [response.error]));
        if (response.error === 'access_denied') mostrarTesteFechado();
        return;
      }
      // A partir daqui, qualquer caminho (erro, cancelamento, fim) passa por acessoGmail.revogar().
      acessoGmail.definir(response.access_token);
      // O Google deixa desmarcar a permissão no ecrã de consentimento: sem ela, o Gmail responde 403.
      if (google.accounts.oauth2.hasGrantedAllScopes?.(response, GMAIL_READ_SCOPE) === false) {
        repor(button);
        registo.erro(tt('Não foi dada permissão para ler os emails. Tenta outra vez e, no ecrã do Google, marca a caixa «Ver as suas mensagens de email».'));
        acessoGmail.revogar();
        return;
      }
      registo.feito('login', tt('Sessão iniciada no Google'));
      button.innerHTML = `${tt('A analisar')} <span class="animate-pulse">•••</span>`;
      analisarCabecalhos(response.access_token, contextoAnalise)
        // Com o acesso que já existe, vê se as empresas responderam aos pedidos (só as conversas dos pedidos)
        .then(() => verificarRespostas(response.access_token)
          .then((resumo) => { const texto = textoDasRespostas(resumo, false); if (texto) { renderTudo(); mostrarToast(texto, 7000, true); } })
          .catch((erro) => console.warn('Não foi possível ver as respostas aos pedidos:', erro)))
        .catch((error) => {
          mostrarProgresso(null);
          registo.erro(tt('Não foi possível ler o Gmail: {0}', [error.message]));
        })
        .finally(() => {
          repor(button);
          if (analiseEmCurso?.id === contextoAnalise.id) analiseEmCurso = null;
          // Ligação por análise: o acesso é revogado assim que a análise termina.
          acessoGmail.revogar((confirmado) => {
            if (confirmado) registo.feito('revogar', tt('Acesso ao Gmail cancelado'));
            else registo.aviso('revogar', tt('Não foi possível confirmar o cancelamento do acesso ao Gmail. Podes revogá-lo em myaccount.google.com/permissions.'));
          });
        });
    }
  });
  tokenClient.requestAccessToken({ prompt: 'select_account' });
}

function associarEmail() {
  if (!autenticado()) {
    abrirAuthModal();
    return;
  }
  const tentar = (tentativas = 0) => {
    if (window.google?.accounts?.oauth2) {
      ligarGmail();
      return;
    }
    if (tentativas >= 20) {
      atualizarStatus(tt('A autenticação Google ainda está a carregar. Atualiza a página e tenta novamente.'), true);
      return;
    }
    setTimeout(() => tentar(tentativas + 1), 250);
  };
  tentar();
}

// Erros fora do OAuth: a janela do Google não abriu (pop-up bloqueado) ou foi fechada antes do fim.
// Sem isto, o botão ficava preso em "A preparar ligação".
function erroNaJanelaGoogle(erro, button) {
  repor(button);
  const mensagens = {
    popup_failed_to_open: tt('O browser bloqueou a janela de login do Google. Permite pop-ups para este site (ícone à direita na barra de endereço) e tenta outra vez.'),
    popup_closed: tt('A janela do Google fechou antes de terminares.')
  };
  registo.erro(mensagens[erro?.type] || tt('Não foi possível abrir o login do Google ({0}).', [erro?.type || 'erro desconhecido']));
  if (erro?.type === 'popup_closed') mostrarTesteFechado();
}

// A janela do Google fechou sem ligação: explica o que pode ter acontecido e o que fazer.
function mostrarTesteFechado() {
  const caixa = document.getElementById('closed-test');
  const pedir = document.getElementById('closed-test-request');
  document.getElementById('closed-test-text').textContent = tt('Se fechaste a janela do Google sem querer, carrega outra vez em «Ligar Gmail e começar». ')
    + (PEDIR_ACESSO_URL || TESTE.URL
      ? tt('Se o Google mostrou «Acesso bloqueado», o teste ainda está limitado a algumas contas: pede acesso aqui.')
      : tt('Se o Google mostrou «Acesso bloqueado», o teste ainda está limitado a algumas contas.'));
  pedir.classList.toggle('hidden', !PEDIR_ACESSO_URL && !TESTE.URL);
  if (PEDIR_ACESSO_URL) pedir.href = PEDIR_ACESSO_URL;
  else { pedir.removeAttribute('href'); pedir.setAttribute('data-action', 'pedir-acesso'); pedir.setAttribute('role', 'button'); }
  // Só para quem desenvolve (a correr no próprio computador): ajuda com o erro origin_mismatch
  const dev = document.getElementById('closed-test-dev');
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  dev.classList.toggle('hidden', !local);
  if (location.protocol === 'file:') {
    dev.textContent = tt('Em desenvolvimento: abriste o ficheiro diretamente (file://) e assim o Google não deixa entrar. Abre a app através de um servidor, por exemplo com «python -m http.server 8000».');
  } else if (local) {
    dev.textContent = tt('Em desenvolvimento: se o Google mostrou «origin_mismatch», acrescenta {0} às «Origens JavaScript autorizadas» do teu cliente OAuth e espera uns minutos.', [location.origin]);
  }
  caixa.classList.remove('hidden');
  registarEvento('login_google_interrompido', {});
}

function repor(button) {
  button.disabled = false;
  button.innerHTML = `${tt('Ligar Gmail e começar')} <span>→</span>`;
}

async function analisarCabecalhos(accessToken, contextoAnalise) {
  mostrarProgresso(0);
  gastosGmail.length = 0;
  // O endereço da conta serve para abrir o Gmail na conta certa ao enviar pedidos (fica só neste dispositivo).
  registo.passo('conta', tt('A identificar a conta'));
  const perfil = await gmailFetch('/profile', accessToken, GMAIL_QUOTA.CUSTO_LIST).catch(() => null);
  if (perfil?.emailAddress) {
    const email = perfil.emailAddress.trim().toLowerCase();
    if (contextoAnalise.adicionar && contasAtivas().some((conta) => conta.email?.toLowerCase() === email)) {
      throw new Error(tt('Esta conta Gmail já está adicionada. Escolhe outra conta no seletor do Google.'));
    }
    contextoAnalise.email = perfil.emailAddress;
    estado.contaEmail = perfil.emailAddress;
  }
  registo.feito('conta', perfil?.emailAddress ? tt('Conta {0}', [perfil.emailAddress]) : tt('Conta Gmail ligada'));
  registo.passo('lista', tt('A procurar os teus emails mais recentes'));
  const messages = await listarMensagens(accessToken);
  registo.feito('lista', tt('Emails para analisar'), `${messages.length}`);
  const porMinuto = Math.floor((GMAIL_QUOTA.UNIDADES * GMAIL_QUOTA.MARGEM) / GMAIL_QUOTA.CUSTO_GET);
  const minutos = Math.ceil(messages.length / porMinuto);
  if (minutos > 1) registo.feito('ritmo', tt('O Gmail deixa ler {0} por minuto: demora uns {1} min', [porMinuto, minutos]));
  // List-Unsubscribe-Post diz se a empresa aceita o cancelamento num clique (RFC 8058)
  const cabecalhos = ['From', 'Subject', 'Date', 'List-Unsubscribe', 'List-Unsubscribe-Post'].map((nome) => `metadataHeaders=${nome}`).join('&');

  // Cada email é juntado à empresa que o enviou logo que chega, para o registo mostrar as empresas a aparecer
  const porEmpresa = new Map();
  const limiteUltimos30Dias = Date.now() - 30 * 86400000;
  const juntar = (detalhe) => {
    const headers = detalhe.payload?.headers || [];
    const obter = (nome) => headers.find((header) => header.name.toLowerCase() === nome.toLowerCase())?.value || '';
    const remetente = analisarRemetente(obter('From'));
    if (!remetente) return;
    const dominioEmpresa = obterDominioEmpresa(remetente.domain);
    const assunto = obter('Subject');
    const data = detalhe.internalDate ? new Date(Number(detalhe.internalDate)) : new Date(obter('Date'));
    const sinal = classificarEmail(assunto, Boolean(obter('List-Unsubscribe')));
    const cancelar = linkDeCancelamento(obter('List-Unsubscribe'));
    const umClique = aceitaUmClique(cancelar, obter('List-Unsubscribe-Post'));

    if (!porEmpresa.has(dominioEmpresa)) {
      const conhecida = knownCompanies.get(dominioEmpresa);
      const nome = conhecida?.name || remetente.name || dominioEmpresa;
      registo.empresa(nome, (SECTORS[conhecida?.sector || estimarSetor(dominioEmpresa, nome)] || SECTORS.outros).short);
    }
    const atual = porEmpresa.get(dominioEmpresa) || {
      domain: dominioEmpresa, domains: new Set(), senderName: remetente.name, count: 0, recentCount: 0, firstDate: null, lastDate: null,
      kind: 'unknown', sampleSubject: '', reason: 'Nenhuma regra correspondeu'
    };
    atual.domains.add(remetente.domain);
    atual.count += 1;
    if (!atual.kinds) atual.kinds = new Set();
    if (sinal.kind !== 'unknown') atual.kinds.add(sinal.kind);
    if (!Number.isNaN(data.getTime()) && data.getTime() >= limiteUltimos30Dias) atual.recentCount += 1;
    if (!atual.senderName && remetente.name) atual.senderName = remetente.name;
    // Fica o melhor link: num clique, depois o link web, depois o email de cancelamento
    if (cancelar && valorDoCancelamento(cancelar, umClique) > valorDoCancelamento(atual.unsubscribe, atual.unsubscribeOneClick)) {
      atual.unsubscribe = cancelar;
      atual.unsubscribeOneClick = umClique;
    }
    if (!Number.isNaN(data.getTime()) && (!atual.lastDate || data > new Date(atual.lastDate))) atual.lastDate = data.toISOString();
    if (!Number.isNaN(data.getTime()) && (!atual.firstDate || data < new Date(atual.firstDate))) atual.firstDate = data.toISOString();
    // A categoria da empresa é o sinal mais forte encontrado:
    // conta provável > compra > newsletter > desconhecido.
    const sinalMaisForte = KIND_ORDER.indexOf(sinal.kind) < KIND_ORDER.indexOf(atual.kind);
    const mesmoSinalSemExemplo = sinal.kind === atual.kind && !atual.sampleSubject;
    if (sinalMaisForte || mesmoSinalSemExemplo) {
      atual.kind = sinal.kind;
      atual.reason = sinal.reason;
      atual.sampleSubject = assunto;
      atual.sampleDate = Number.isNaN(data.getTime()) ? null : data.toISOString();
    }
    porEmpresa.set(dominioEmpresa, atual);
  };

  registo.passo('ler', tt('A ler remetente, assunto e data'), tt('0 de {0}', [messages.length]));
  await emLotes(messages, GMAIL_PARALELO, async (message) => {
    juntar(await gmailFetch(`/messages/${message.id}?format=metadata&${cabecalhos}&fields=id,internalDate,payload/headers`, accessToken, GMAIL_QUOTA.CUSTO_GET));
  }, (feitos) => {
    registo.atualizar('ler', { extra: `${feitos} de ${messages.length}` });
    mostrarProgresso(feitos / Math.max(messages.length, 1));
  });
  registo.feito('ler', tt('Remetente, assunto e data lidos (o texto não é aberto)'), `${messages.length}`);

  // Quantas vezes cada empresa aparece na caixa toda, e quantos emails lhe escreveste.
  // São pesquisas (5 unidades), não leituras: não se abre nenhum email.
  const agregados = [...porEmpresa.values()];
  mostrarProgresso(0);
  registo.passo('contar', tt('A contar os emails de cada empresa na caixa toda'), tt('0 de {0}', [agregados.length]));
  await emLotes(agregados, GMAIL_PARALELO, async (agregado) => {
    const dominios = [...agregado.domains];
    const [recebidos, enviados] = await Promise.all([
      contarEmails(`{${dominios.map((domain) => `from:${domain}`).join(' ')}} -in:spam -in:trash`, accessToken),
      contarEmails(`in:sent {${dominios.map((domain) => `to:${domain}`).join(' ')}}`, accessToken)
    ]);
    agregado.totalRecebidos = Math.max(recebidos, agregado.count);
    agregado.enviados = enviados;
  }, (feitos) => {
    registo.atualizar('contar', { extra: `${feitos} de ${agregados.length}` });
    mostrarProgresso(feitos / Math.max(agregados.length, 1));
  });
  registo.feito('contar', tt('Emails contados por empresa'), `${agregados.length}`);

  const encontradas = agregados.map(criarEmpresaLocal);
  estado.emailsAnalisados = messages.length;
  if (!contextoAnalise.email) throw new Error(tt('Não foi possível identificar a conta Gmail analisada.'));
  substituirEmpresas(encontradas, false, contextoAnalise.email);
  mostrarProgresso(null);
  const areas = new Set(encontradas.map((empresa) => empresa.sector)).size;
  registo.feito('fim', tt('Análise concluída: {0} {1} em {2} {3}', [encontradas.length, plural(encontradas.length, tt('empresa'), tt('empresas')), areas, plural(areas, tt('área'), tt('áreas'))]));
  registarEvento('analise_concluida', { demo: false, emails: messages.length, ...resumoParaEventos(encontradas) });
  location.hash = '#resultados';
}

async function emLotes(itens, tamanho, tarefa, progresso) {
  const resultados = [];
  for (let i = 0; i < itens.length; i += tamanho) {
    const parte = await Promise.all(itens.slice(i, i + tamanho).map(tarefa));
    resultados.push(...parte);
    progresso(Math.min(i + tamanho, itens.length));
  }
  return resultados;
}

// Número (aproximado) de emails que correspondem a uma pesquisa, sem abrir nenhum
// O "resultSizeEstimate" do Gmail é só uma estimativa (dá muitas vezes 201), por isso contam-se
// os identificadores página a página (500 por página, só ids), até CONTAGEM_MAX.
const CONTAGEM_MAX = 2000;
async function contarEmails(pesquisa, accessToken) {
  let total = 0;
  let pagina = '';
  try {
    do {
      const resposta = await gmailFetch(`/messages?maxResults=500&fields=messages/id,nextPageToken&q=${encodeURIComponent(pesquisa)}${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ''}`, accessToken, GMAIL_QUOTA.CUSTO_LIST);
      total += resposta.messages?.length || 0;
      pagina = resposta.nextPageToken || '';
    } while (pagina && total < CONTAGEM_MAX);
  } catch (erro) {
    return total;
  }
  return total;
}

// Do cabeçalho List-Unsubscribe, só se aceitam links https e mailto (nunca javascript: ou outros)
function linkDeCancelamento(valor) {
  const links = (valor.match(/<([^>]+)>/g) || []).map((item) => item.slice(1, -1).trim());
  return links.find((link) => /^https:\/\//i.test(link)) || links.find((link) => /^mailto:/i.test(link)) || '';
}

// RFC 8058: o cancelamento num clique só vale para um link https e com «List-Unsubscribe=One-Click» no List-Unsubscribe-Post
function aceitaUmClique(link, post) {
  return /^https:\/\//i.test(link || '') && /(^|[\s;])list-unsubscribe\s*=\s*one-click\b/i.test(post || '');
}

function valorDoCancelamento(link, umClique) {
  if (!link) return 0;
  if (umClique) return 3;
  return /^https:\/\//i.test(link) ? 2 : 1;
}

// Lista os últimos GMAIL_MAX_EMAILS emails, página a página (o Gmail dá até 500 por página).
async function listarMensagens(accessToken) {
  const mensagens = [];
  let pagina = '';
  while (mensagens.length < GMAIL_MAX_EMAILS) {
    const quantos = Math.min(500, GMAIL_MAX_EMAILS - mensagens.length);
    const resposta = await gmailFetch(`/messages?maxResults=${quantos}&q=${encodeURIComponent(GMAIL_QUERY)}${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ''}`, accessToken, GMAIL_QUOTA.CUSTO_LIST);
    mensagens.push(...(resposta.messages || []));
    if (!resposta.nextPageToken) break;
    pagina = resposta.nextPageToken;
  }
  return mensagens.slice(0, GMAIL_MAX_EMAILS);
}

// Cada pedido ao Gmail espera pela sua vez para nunca passar do limite por minuto.
// Se mesmo assim o Gmail disser que passou (por exemplo, por tentativas anteriores),
// a app espera que a janela de um minuto esvazie e continua.
// "corpo" (opcional) faz um POST com JSON. "repetirSeFalhar: false" evita repetir um envio que o
// Gmail pode já ter feito (um erro 5xx não garante que o email não saiu).
async function gmailFetch(path, accessToken, custo = GMAIL_QUOTA.CUSTO_GET, tentativa = 0, { corpo, repetirSeFalhar = true } = {}) {
  await esperarQuota(custo);
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me${path}`, corpo === undefined
    ? { headers: { Authorization: `Bearer ${accessToken}` } }
    : { method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  if (response.ok) return response.json();
  const detalhe = await response.json().catch(() => null);
  const motivos = [...(detalhe?.error?.errors || []), ...(detalhe?.error?.details || [])].map((item) => item.reason).filter(Boolean);
  const semQuota = response.status === 429
    || motivos.some((motivo) => /rate_?limit_?exceeded|quota_?exceeded/i.test(motivo))
    || /quota exceeded/i.test(detalhe?.error?.message || '');
  const opcoes = { corpo, repetirSeFalhar };
  if (semQuota && tentativa < 3) {
    gastosGmail.push({ t: Date.now(), unidades: GMAIL_QUOTA.UNIDADES }); // bloqueia até a janela esvaziar
    return gmailFetch(path, accessToken, custo, tentativa + 1, opcoes);
  }
  if (response.status >= 500 && repetirSeFalhar && tentativa < 3) {
    await dormir(800 * 2 ** tentativa);
    return gmailFetch(path, accessToken, custo, tentativa + 1, opcoes);
  }
  const erro = new Error(explicarErroGmail(response.status, motivos, detalhe?.error?.message));
  erro.estado = response.status;
  throw erro;
}

function apagarEmailsEmpresa(empresaId) {
  const empresa = obterEmpresa(empresaId);
  if (!empresa || estado.demo) return;
  const dominios = empresa.domains?.length ? empresa.domains : [empresa.domain];
  const pesquisa = `{${dominios.map((domain) => `from:${domain}`).join(' ')}} -in:spam -in:trash -in:sent -in:drafts -in:chats`;
  const url = `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(pesquisa)}`;
  abrirFolha({
    titulo: tt('Apagar os emails da {0}', [empresa.name]),
    texto: tt('O Gmail abre com os emails desta empresa. Seleciona-os e move-os para o Lixo.'),
    nota: tt('O Veto não apaga emails por ti.'),
    opcoes: [
      {
        label: tt('Abrir no Gmail'), estilo: 'primary', acao: () => {
          const janela = window.open(url, '_blank');
          if (janela) janela.opener = null;
          else window.location.href = url;
        }
      },
      { label: tt('Cancelar'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

// Janela deslizante: soma das unidades gastas no último minuto
const gastosGmail = [];
async function esperarQuota(unidades) {
  const limite = GMAIL_QUOTA.UNIDADES * GMAIL_QUOTA.MARGEM;
  for (;;) {
    const agora = Date.now();
    while (gastosGmail.length && agora - gastosGmail[0].t >= GMAIL_QUOTA.JANELA_MS) gastosGmail.shift();
    const usado = gastosGmail.reduce((soma, gasto) => soma + gasto.unidades, 0);
    if (usado + unidades <= limite) {
      gastosGmail.push({ t: agora, unidades });
      return;
    }
    const espera = GMAIL_QUOTA.JANELA_MS - (agora - gastosGmail[0].t) + 50;
    if (espera > 1500) contagemDecrescente(agora + espera);
    await dormir(espera);
  }
}

// Mostra quanto falta para continuar, segundo a segundo, enquanto se espera pelo limite do Gmail
function contagemDecrescente(fim) {
  if (contagemDecrescente.fim && contagemDecrescente.fim >= fim) return;
  contagemDecrescente.fim = fim;
  clearInterval(contagemDecrescente.relogio);
  const mostrar = () => {
    const falta = Math.ceil((contagemDecrescente.fim - Date.now()) / 1000);
    if (falta <= 0) {
      clearInterval(contagemDecrescente.relogio);
      contagemDecrescente.fim = 0;
      registo.remover('quota');
      return;
    }
    registo.aviso('quota', tt('Limite do Gmail por minuto: a continuar dentro de {0} s', [falta]));
  };
  mostrar();
  contagemDecrescente.relogio = setInterval(mostrar, 1000);
}

function dormir(ms) {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

// Traduz os erros mais comuns da configuração na Google Cloud
function explicarErroGmail(codigo, motivos, mensagem) {
  if (motivos.some((motivo) => /accessNotConfigured|SERVICE_DISABLED/i.test(motivo))) {
    return tt('a Gmail API não está ativada neste projeto da Google Cloud. Ativa-a em APIs e serviços > Biblioteca > Gmail API, espera um minuto e tenta outra vez.');
  }
  if (motivos.some((motivo) => /insufficientPermissions|SCOPE_INSUFFICIENT/i.test(motivo))) {
    return tt('não foi dada permissão para ler os emails. Tenta outra vez e, no ecrã do Google, marca a caixa "Ver as suas mensagens de email".');
  }
  return tt('o Gmail respondeu com {0}{1}', [codigo, mensagem ? `: ${mensagem}` : '']);
}

/* ==========================================================================
   Registo da análise: cada passo aparece com o estado (a decorrer, feito, aviso, erro).
   O passo a decorrer fica sempre em baixo; as descobertas (empresas) aparecem por cima dele.
   ========================================================================== */
const registo = {
  linhas: [],
  maxEmpresas: 25,
  comecar() {
    this.linhas = [];
    this.empresasVistas = 0;
    this.desenhar();
  },
  linha(id) {
    return this.linhas.find((l) => l.id === id);
  },
  // Novo passo: o anterior que ainda estivesse a decorrer fica feito
  passo(id, texto, extra = '') {
    this.linhas.forEach((l) => { if (l.estado === 'ativo') l.estado = 'feito'; });
    this.linhas.push({ id, texto, extra, estado: 'ativo' });
    this.desenhar();
  },
  atualizar(id, mudancas) {
    const l = this.linha(id);
    if (l) Object.assign(l, mudancas);
    this.desenhar();
  },
  feito(id, texto, extra = '') {
    const l = this.linha(id);
    if (l) Object.assign(l, { estado: 'feito', texto: texto || l.texto, extra });
    else this.linhas.push({ id, texto, extra, estado: 'feito' });
    this.desenhar();
  },
  // Empresas encontradas enquanto se leem os emails (as primeiras uma a uma, depois só a contagem)
  empresa(nome, area) {
    this.empresasVistas += 1;
    if (this.empresasVistas <= this.maxEmpresas) this.linhas.push({ id: `e${this.empresasVistas}`, texto: nome, extra: area, estado: 'nota' });
    else {
      const resto = this.linha('mais-empresas');
      const texto = tt('e mais {0} {1}', [this.empresasVistas - this.maxEmpresas, plural(this.empresasVistas - this.maxEmpresas, tt('empresa'), tt('empresas'))]);
      if (resto) resto.texto = texto;
      else this.linhas.push({ id: 'mais-empresas', texto, extra: '', estado: 'nota' });
    }
    this.desenhar();
  },
  aviso(id, texto) {
    const l = this.linha(id);
    if (l) l.texto = texto;
    else this.linhas.push({ id, texto, extra: '', estado: 'aviso' });
    this.desenhar();
  },
  remover(id) {
    this.linhas = this.linhas.filter((l) => l.id !== id);
    this.desenhar();
  },
  // O passo a decorrer passa a erro, com a explicação no lugar do texto
  erro(texto) {
    const ativo = this.linhas.find((l) => l.estado === 'ativo');
    if (ativo) Object.assign(ativo, { estado: 'erro', texto, extra: '' });
    else this.linhas.push({ id: 'erro', texto, extra: '', estado: 'erro' });
    this.desenhar();
  },
  desenhar() {
    const lista = document.getElementById('analysis-log');
    if (!lista) return;
    lista.classList.toggle('hidden', this.linhas.length === 0);
    const icones = {
      ativo: '<svg viewBox="0 0 16 16" class="h-3.5 w-3.5 animate-spin text-lime" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-opacity="0.25" stroke-width="2"/><path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      feito: '<svg viewBox="0 0 16 16" class="h-3.5 w-3.5 text-lime" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>',
      nota: '<span class="mx-auto block h-1 w-1 rounded-full bg-slate-500"></span>',
      aviso: '<svg viewBox="0 0 16 16" class="h-3.5 w-3.5 text-amber-300" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8.5l2 1.3"/></svg>',
      erro: '<svg viewBox="0 0 16 16" class="h-3.5 w-3.5 text-rose-300" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7"/></svg>'
    };
    // O passo a decorrer e os avisos ficam no fim, à vista
    const ordem = [...this.linhas.filter((l) => !['ativo', 'aviso'].includes(l.estado)), ...this.linhas.filter((l) => l.estado === 'ativo'), ...this.linhas.filter((l) => l.estado === 'aviso')];
    lista.innerHTML = ordem.map((l) => {
      const nota = l.estado === 'nota';
      const erro = l.estado === 'erro';
      return `<li class="flex ${erro ? 'items-start' : 'items-center'} gap-2 py-0.5 ${nota ? 'pl-5' : ''}">
        <span class="flex h-5 w-3.5 shrink-0 items-center justify-center">${icones[l.estado] || ''}</span>
        <span class="min-w-0 flex-1 ${erro ? 'text-rose-200' : 'truncate'} ${l.estado === 'ativo' ? 'font-semibold text-white' : nota ? 'text-slate-400' : erro ? '' : 'text-slate-300'}">${esc(l.texto)}</span>
        ${l.extra ? `<span class="shrink-0 tabular-nums text-mist">${esc(l.extra)}</span>` : ''}
      </li>`;
    }).join('');
    lista.scrollTop = lista.scrollHeight;
  }
};

function mostrarProgresso(fracao) {
  const barra = document.getElementById('analysis-progress');
  barra.classList.toggle('hidden', fracao === null);
  if (fracao !== null) barra.firstElementChild.style.width = `${Math.round(fracao * 100)}%`;
}

function classificarEmail(assunto, temListUnsubscribe) {
  const regra = SUBJECT_RULES.find((item) => item.re.test(assunto || ''));
  if (regra) return { kind: regra.kind, reason: regra.reason };
  if (temListUnsubscribe) return { kind: 'newsletter', reason: tt('Só emails de marketing') };
  return { kind: 'unknown', reason: 'Nenhuma regra correspondeu' };
}

function estimarSetor(dominio, nome) {
  const texto = `${dominio} ${nome}`;
  return SECTOR_ORDER.find((chave) => SECTORS[chave].re && SECTORS[chave].re.test(texto)) || 'outros';
}

// Só o remetente (From) identifica a empresa. O List-Unsubscribe serve apenas
// de sinal de newsletter: os domínios lá dentro são muitas vezes de plataformas de envio.
function analisarRemetente(valor) {
  const email = (valor.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) || [])[0];
  if (!email) return null;
  const domain = normalizarDominio(email.split('@')[1]);
  if (!domain || isProviderDomain(domain)) return null;
  const nome = valor.replace(/<[^>]*>/g, '').replace(/["']/g, '').trim();
  // Nomes genéricos ("Newsletter", "noreply"…) não identificam a empresa: usa-se o domínio.
  const generico = /^(news(letter)?|no-?reply|info|team|equipa|suporte|support|marketing|notifica\w*|alertas?)$/i.test(nome);
  return { domain, name: nome && !generico && nome.length <= 40 && !nome.includes('@') ? nome : '' };
}

function normalizarDominio(domain) {
  return domain.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
}

function isProviderDomain(domain) {
  return ignoredDomains.has(domain) || [...ignoredDomains].some((provider) => domain.endsWith(`.${provider}`));
}

function obterDominioEmpresa(domain) {
  const alias = COMPANY_DOMAIN_ALIASES.get(domain);
  if (alias) return alias;
  const conhecido = [...knownCompanies.keys()].find((companyDomain) => (
    domain === companyDomain || domain.endsWith(`.${companyDomain}`)
  ));
  if (conhecido) return conhecido;

  const partes = domain.split('.');
  const suffixSize = multiPartPublicSuffixes.has(partes.slice(-2).join('.')) ? 2 : 1;
  return partes.slice(-(suffixSize + 1)).join('.');
}

function criarEmpresaLocal(agregado) {
  const evidence = {
    count: agregado.count, recentCount: agregado.recentCount ?? 0, firstDate: agregado.firstDate, lastDate: agregado.lastDate, sampleSubject: agregado.sampleSubject, sampleDate: agregado.sampleDate || null, reason: agregado.reason, kinds: agregado.kinds ? [...agregado.kinds] : [],
    totalRecebidos: agregado.totalRecebidos ?? agregado.count, enviados: agregado.enviados ?? 0
  };
  const unsubscribe = agregado.unsubscribe || '';
  const unsubscribeOneClick = Boolean(unsubscribe && agregado.unsubscribeOneClick);
  if (knownCompanies.has(agregado.domain)) {
    const conhecida = knownCompanies.get(agregado.domain);
    return {
      ...conhecida, id: agregado.domain, domains: agregado.domains ? [...agregado.domains] : [agregado.domain], kind: agregado.kind, evidence, unsubscribe, unsubscribeOneClick, sectorEstimated: false,
      dpo_email: conhecida.dpo_email || contactoDeExemplo(agregado.domain), contactExample: true
    };
  }
  const label = agregado.domain.split('.')[0].replace(/[-_]/g, ' ');
  const nomeDominio = label.replace(/\b\w/g, (letter) => letter.toUpperCase());
  const name = agregado.senderName || nomeDominio;
  return {
    id: agregado.domain, name, domain: agregado.domain, domains: agregado.domains ? [...agregado.domains] : [agregado.domain], sector: estimarSetor(agregado.domain, name), sectorEstimated: true,
    kind: agregado.kind, icon: (name[0] || '?').toUpperCase(), dpo_email: contactoDeExemplo(agregado.domain), contactExample: true, evidence, unsubscribe, unsubscribeOneClick
  };
}

// Contacto de exemplo para o protótipo: o endereço de privacidade mais comum.
function contactoDeExemplo(dominio) {
  return `privacy@${dominio}`;
}

// A mesma empresa em duas contas: mostra a subscrição que ainda está por cancelar (cada conta tem a sua)
function subscricaoJunta(a, b) {
  const campos = (empresa) => ({ unsubscribe: empresa.unsubscribe || '', unsubscribeOneClick: Boolean(empresa.unsubscribeOneClick), unsubscribedAt: empresa.unsubscribedAt || null, unsubscribeVia: empresa.unsubscribeVia || null });
  const porCancelar = (empresa) => empresa.unsubscribe && !empresa.unsubscribedAt;
  if (porCancelar(a)) return campos(a);
  if (porCancelar(b)) return campos(b);
  return a.unsubscribe ? campos(a) : campos(b);
}

function juntarEmpresasDasContas(contas) {
  const porId = new Map();
  contas.flatMap((conta) => conta.empresas || []).forEach((empresa) => {
    const anterior = porId.get(empresa.id);
    if (!anterior) {
      porId.set(empresa.id, { ...empresa, evidence: empresa.evidence ? { ...empresa.evidence, kinds: [...(empresa.evidence.kinds || [])] } : null });
      return;
    }
    const evidence = anterior.evidence && empresa.evidence ? {
      ...anterior.evidence,
      count: (anterior.evidence.count || 0) + (empresa.evidence.count || 0),
      recentCount: (anterior.evidence.recentCount || 0) + (empresa.evidence.recentCount || 0),
      totalRecebidos: (anterior.evidence.totalRecebidos || 0) + (empresa.evidence.totalRecebidos || 0),
      enviados: (anterior.evidence.enviados || 0) + (empresa.evidence.enviados || 0),
      kinds: [...new Set([...(anterior.evidence.kinds || []), ...(empresa.evidence.kinds || [])])],
      firstDate: !anterior.evidence.firstDate || (empresa.evidence.firstDate && empresa.evidence.firstDate < anterior.evidence.firstDate) ? empresa.evidence.firstDate : anterior.evidence.firstDate,
      lastDate: !anterior.evidence.lastDate || (empresa.evidence.lastDate && empresa.evidence.lastDate > anterior.evidence.lastDate) ? empresa.evidence.lastDate : anterior.evidence.lastDate
    } : anterior.evidence || empresa.evidence;
    porId.set(empresa.id, { ...anterior, evidence, ...subscricaoJunta(anterior, empresa) });
  });
  return [...porId.values()];
}

function substituirEmpresas(novas, demoAtivo, email = '') {
  if (!demoAtivo) estado.pedidos = estado.pedidos.filter((pedido) => !pedido.demo);
  renderResumo.novaAnalise = false;
  filtroSetor = 'todos';
  filtroTipo = 'todas';
  const conta = {
    email: email || '',
    empresas: novas.map((empresa) => ({ ...empresa, dismissed: false })),
    analisadoEm: new Date().toISOString(),
    emailsAnalisados: estado.emailsAnalisados || 0
  };
  const indiceEncontrado = contasAtivas().findIndex((existente) => existente.email && email && existente.email.toLowerCase() === email.toLowerCase());
  const indice = indiceEncontrado >= 0
    ? indiceEncontrado
    : (email && contasAtivas().length === 1 && !contasAtivas()[0].email ? 0 : -1);
  if (indice >= 0) estado.contas[indice] = conta;
  else estado.contas.push(conta);
  estado.contaSelecionada = email || 'todas';
  estado.empresas = conta.empresas;
  estado.analisadoEm = new Date().toISOString();
  estado.demo = demoAtivo;
  if (demoAtivo) estado.emailsAnalisados = 0;
  registarAnaliseNova();
  guardarEstado();
  associarContaRemota(email).catch((error) => {
    console.error('Não foi possível associar a conta Gmail ao utilizador:', error);
    mostrarToast(tt('A conta foi analisada, mas não ficou registada no Veto+. Tenta novamente.'));
  });
  renderTudo();
}

async function adicionarConta() {
  if (!temPlus()) {
    abrirPlus('adicionar_conta');
    return;
  }
  if (contasAtivas().length >= limiteDeContas()) {
    mostrarToast(tt('Atingiste o limite de {0} contas.', [limiteDeContas()]));
    return;
  }
  try {
    if (!await contaDisponivelRemota()) {
      mostrarToast(tt('Atingiste o limite de {0} contas.', [PLUS.MAX_CONTAS]));
      return;
    }
  } catch (error) {
    console.error('Não foi possível confirmar o limite remoto:', error);
    mostrarToast(tt('Não foi possível confirmar o limite de contas. Tenta novamente.'));
    return;
  }
  fecharFolha();
  renderResumo.novaAnalise = true;
  location.hash = '#inicio';
  renderTudo();
  ligarGmail({ adicionar: true });
}

/* ==========================================================================
   Remover uma conta: apaga deste dispositivo tudo o que veio só dela
   ========================================================================== */
// O que sai e o que fica. Usado pela confirmação (para mostrar números) e pela remoção (para apagar),
// por isso nunca se desencontram.
function planoDeRemocao(email) {
  const alvo = String(email || '').toLowerCase();
  const conta = contasAtivas().find((item) => String(item.email || '').toLowerCase() === alvo);
  if (!conta) return null;
  const restantes = contasAtivas().filter((item) => item !== conta);
  const idsNasOutras = new Set(restantes.flatMap((item) => (item.empresas || []).map((empresa) => empresa.id)));
  // Empresas encontradas exclusivamente nesta conta
  const exclusivas = new Set((conta.empresas || []).map((empresa) => empresa.id).filter((id) => !idsNasOutras.has(id)));
  // Pedidos enviados a partir desta conta. Os antigos, sem conta, saem se a empresa era só desta conta.
  const pedidos = estado.pedidos.filter((pedido) => (pedido.contaEmail
    ? pedido.contaEmail.toLowerCase() === alvo
    : exclusivas.has(pedido.companyId)));
  return { conta, restantes, exclusivas, pedidos };
}

function removerConta(email) {
  const plano = planoDeRemocao(email);
  if (!plano) return;
  const nome = plano.conta.email || tt('Conta Gmail');
  const nEmpresas = plano.exclusivas.size;
  const nPedidos = plano.pedidos.length;
  abrirFolha({
    titulo: tt('Remover {0}?', [nome]),
    texto: tt('Apagamos deste dispositivo tudo o que veio desta conta: {0} {1} encontradas só nela e {2} {3} feitos a partir dela. As empresas que também aparecem noutras contas ficam.',
      [nEmpresas, plural(nEmpresas, tt('empresa'), tt('empresas')), nPedidos, plural(nPedidos, tt('pedido'), tt('pedidos'))]),
    nota: tt('Os pedidos que já enviaste continuam no teu email enviado. O Veto não guarda nenhuma permissão de acesso ao teu Gmail.'),
    opcoes: [
      { label: tt('Remover conta e apagar dados'), estilo: 'primary', acao: () => apagarDadosDaConta(plano.conta.email) },
      { label: tt('Cancelar'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

function apagarDadosDaConta(email) {
  const plano = planoDeRemocao(email);
  if (!plano) return;
  const { conta, restantes, pedidos } = plano;
  const nome = conta.email || tt('Conta Gmail');
  const mesmaConta = (outro) => String(outro || '').toLowerCase() === String(conta.email || '').toLowerCase();

  // 1. Pedidos e empresas desta conta (as empresas vivem dentro da conta: sair a conta leva-as consigo)
  const idsPedidos = new Set(pedidos.map((pedido) => pedido.id));
  estado.pedidos = estado.pedidos.filter((pedido) => !idsPedidos.has(pedido.id));
  estado.contas = restantes;

  // 2. O que o resto da app mostra passa a ser só o das contas que ficam
  const selecionada = String(estado.contaSelecionada || 'todas');
  if (selecionada.toLowerCase() !== 'todas' && !restantes.some((outra) => String(outra.email || '').toLowerCase() === selecionada.toLowerCase())) {
    estado.contaSelecionada = 'todas';
  }
  estado.empresas = String(estado.contaSelecionada).toLowerCase() === 'todas'
    ? juntarEmpresasDasContas(restantes)
    : (restantes.find((outra) => String(outra.email || '').toLowerCase() === String(estado.contaSelecionada).toLowerCase())?.empresas || []);
  if (mesmaConta(estado.contaEmail)) {
    const ultima = restantes.filter((outra) => outra.email).pop();
    if (ultima) estado.contaEmail = ultima.email;
    else delete estado.contaEmail;
  }
  estado.emailsAnalisados = restantes.reduce((soma, outra) => soma + (outra.emailsAnalisados || 0), 0);
  estado.analisadoEm = restantes.map((outra) => outra.analisadoEm).filter(Boolean).sort().pop() || null;

  // 3. Estado do ecrã e novidades sem rasto da conta
  renderResumo.novaAnalise = false;
  selecaoMapa = null;
  filtroSetor = 'todos';
  filtroTipo = 'todas';
  zoomMapa = { k: 1, x: 0, y: 0, assinatura: '' };
  limparMonitorizacaoDeContaRemovida(juntarEmpresasDasContas(restantes));

  guardarEstado();
  renderTudo();
  registarEvento('conta_removida', { contasRestantes: restantes.length });

  // 4. No servidor, desassocia a conta; senão voltava a aparecer (vazia) no próximo arranque
  desassociarContaRemota(conta.email)
    .then(() => mostrarToast(tt('{0} removida. Os dados desta conta foram apagados deste dispositivo.', [nome])))
    .catch((error) => {
      console.error('Não foi possível desassociar a conta no servidor:', error);
      mostrarToast(tt('Os dados foram apagados deste dispositivo, mas não conseguimos desassociar a conta no Veto+. Tenta outra vez mais tarde.'));
    });
}

/* ==========================================================================
   Pedidos
   ========================================================================== */
function prepararPedido(empresaId, right, contaEscolhida = '') {
  const empresa = obterEmpresa(empresaId);
  if (!empresa) return;
  if (!empresa.dpo_email) {
    mostrarToast(tt('Ainda não temos um contacto de privacidade verificado para esta empresa.'));
    return;
  }
  if (!temPedidoDisponivelHoje()) {
    mostrarLimitePedidosAtingido();
    return;
  }
  // O pedido tem de sair da conta onde a empresa foi descoberta: é a esse endereço que ela associa os dados.
  let conta = contaEscolhida && contasAtivas().some((item) => String(item.email || '').toLowerCase() === contaEscolhida.toLowerCase()) ? contaEscolhida : '';
  if (!conta) conta = contaProvavel(empresa.id);
  if (!conta) {
    const candidatas = contasDaEmpresa(empresa.id);
    if (candidatas.length > 1) {
      // Encontrada em várias contas e nenhuma escolhida: pergunta de qual sai
      escolherContaDoPedido(empresa, candidatas, (email) => prepararPedido(empresaId, right, email));
      return;
    }
    conta = contaUnica();
  }
  // Se há um pedido por confirmar, pergunta uma vez; clicar fora da janela segue com o pedido novo
  const pendente = !prepararPedido.semPergunta && estado.pedidos.find((pedido) => pedido.status === 'awaiting_confirmation' && !pedido.perguntaAdiada);
  if (pendente) {
    perguntarSeEnviou(pendente, () => {
      pendente.perguntaAdiada = true;
      guardarEstado();
      prepararPedido(empresaId, right, conta);
    });
    return;
  }
  const aberto = estado.pedidos.find((pedido) => pedido.companyId === empresaId && pedido.right === right && pedido.status !== 'closed'
    && (!conta || !pedido.contaEmail || pedido.contaEmail.toLowerCase() === conta.toLowerCase()));
  if (aberto) mostrarToast(tt('Já tens um pedido de {0} aberto para {1}.', [RIGHTS[right].short.toLowerCase(), empresa.name]));
  // O email é escrito aqui, dentro da app: a pessoa vê-o completo e escolhe se o Veto o envia
  // pelo Gmail dela ou se o abre no email dela para o enviar ela.
  abrirPedidoUnico(empresa, right, conta);
}

// O caminho manual: abre o pedido no email da pessoa e pergunta depois se o enviou
function prepararPedidoManual(empresa, right, conta = '', para = '', jaRegistado = false) {
  const agora = new Date().toISOString();
  const pedido = {
    id: gerarId(), companyId: empresa.id, companyName: empresa.name, companySector: empresa.sector, domain: empresa.domain, email: para || empresa.dpo_email, contaEmail: conta,
    right, status: 'awaiting_confirmation', createdAt: agora, sentAt: null, dueDate: null,
    replyAt: null, closedAt: null, closeReason: null, outcome: null, holdsData: null, followUpAt: null,
    demo: estado.demo, sentDates: [], timeline: [{ to: 'awaiting_confirmation', at: agora }]
  };
  estado.pedidos.push(pedido);
  // Quem veio do ecrã de revisão já contou como pedido preparado
  if (!jaRegistado) registarEvento('pedido_preparado', { demo: pedido.demo, direito: right, area: empresa.sector, gravidade: gravidadeDe(empresa).chave });
  // Guardado ANTES de abrir a app de email, para a pergunta "Enviaste?" sobreviver se o browser fechar a página.
  guardarEstado();
  abrirEmail(pedido.email, RIGHTS[right].subject, RIGHTS[right].body(empresa.name), () => marcarNaoEnviado(pedido.id), conta);
  renderTudo();
}

// De onde veio o contacto usado: catálogo da equipa, escrito pela pessoa ou ainda por verificar
function origemDoContacto(empresa) {
  if (empresa.contactUser) return 'utilizador';
  if (empresa.contactExample) return 'exemplo';
  return 'veto';
}

/* ==========================================================================
   Pedir pelo Veto: o email escreve-se aqui, dentro da app
   - Uma empresa: vês o email completo e escolhes entre deixar o Veto enviá-lo pelo teu Gmail
     ou abri-lo no teu email para o enviares tu.
   - Várias empresas: o mesmo direito, um email a cada empresa, depois de veres o que sai.
   O Google só pede autorização no clique em «Aceitar e enviar»; o Veto cancela-a logo a seguir.
   ========================================================================== */
// Um endereço que ninguém confirmou: o Veto estima-o a partir do domínio da empresa
function contactoEstimado(empresa) {
  return Boolean(empresa?.contactExample && !empresa?.contactUser);
}

function enderecoValido(email) {
  return EMAIL_SEGURO.test(String(email || '').trim());
}

// Guarda o endereço que a pessoa confirmou ou corrigiu, em todas as contas onde a empresa aparece
function definirContacto(empresaId, email) {
  const aplicar = (empresa) => {
    if (!empresa || empresa.id !== empresaId) return;
    empresa.dpo_email = email;
    empresa.contactUser = true;
    empresa.contactExample = false;
  };
  estado.empresas.forEach(aplicar);
  contasAtivas().forEach((conta) => (conta.empresas || []).forEach(aplicar));
  guardarEstado();
}

// A conta de onde saem os pedidos a várias empresas: a escolhida no ecrã ou a única que existe
function contaDoLote() {
  const escolhida = String(estado.contaSelecionada || 'todas');
  return escolhida.toLowerCase() !== 'todas' ? escolhida : contaUnica();
}

// Empresas que podem entrar num envio a várias, com o motivo por que algumas ficam de fora
function empresasParaLote(right, conta = '') {
  const daConta = (email) => !conta || String(email || '').toLowerCase() === conta.toLowerCase();
  return visiveis()
    .filter((empresa) => !conta || contasDaEmpresa(empresa.id).some(daConta))
    .map((empresa) => {
      const aberto = estado.pedidos.some((pedido) => pedido.companyId === empresa.id && pedido.right === right && pedido.status !== 'closed'
        && (!pedido.contaEmail || daConta(pedido.contaEmail)));
      let fora = '';
      if (aberto) fora = 'aberto';
      else if (empresa.privacyForm) fora = 'formulario';
      else if (!empresa.dpo_email) fora = 'sem_contacto';
      return { empresa, fora, gravidade: gravidadeDe(empresa).chave, estimado: contactoEstimado(empresa) };
    })
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.gravidade) - SEVERITY_ORDER.indexOf(b.gravidade) || a.empresa.name.localeCompare(b.empresa.name));
}

function abrirLote(onde = 'pedidos', right = 'access') {
  if (!temPedidoDisponivelHoje()) {
    mostrarLimitePedidosAtingido();
    return;
  }
  lote = { passo: 'escolher', tipo: 'novo', right, selecionadas: new Set(), envios: [], erro: '', onde, unica: false, conta: contaDoLote(), confirmado: false, editar: '', editarValor: '' };
  registarEvento('lote_aberto', { onde });
  mostrarLote();
}

function mostrarLote() {
  esconderAvisoAutomatico();
  const caixa = document.getElementById('lote');
  caixa.classList.remove('hidden');
  caixa.classList.add('flex');
  renderLote();
  document.getElementById('lote-painel').focus({ preventScroll: true });
}

function fecharLote() {
  if (!lote || lote.passo === 'enviar') return; // a meio do envio, a janela fica aberta
  const acabou = lote.passo === 'fim';
  lote = null;
  const caixa = document.getElementById('lote');
  caixa.classList.add('hidden');
  caixa.classList.remove('flex');
  document.getElementById('lote-painel').innerHTML = '';
  if (acabou) renderTudo();
  retomarVerificacao();
}

// Peças comuns a todos os passos da janela
function pecasDoLote() {
  const fechar = lote.passo === 'enviar' ? '' : `<button data-action="lote-fechar" type="button" aria-label="${tt('Fechar')}" class="-mr-1 -mt-1 shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"><svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
  return {
    topo: (titulo, texto) => `
      <div class="flex items-start justify-between gap-3 px-5 pt-5 lg:px-7 lg:pt-7">
        <div class="min-w-0">
          <h2 id="lote-titulo" class="font-display text-lg font-semibold leading-snug">${titulo}</h2>
          ${texto ? `<p class="mt-1 text-sm leading-5 text-mist">${texto}</p>` : ''}
        </div>
        ${fechar}
      </div>`,
    rodape: (botoes) => `<div class="flex flex-col-reverse gap-2 border-t border-slate-800 px-5 py-4 lg:flex-row lg:justify-end lg:px-7">${botoes}</div>`,
    botao: (acao, texto, estilo, extra = '') => `<button data-action="${acao}" type="button" ${extra} class="rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 ${estilo === 'primary' ? 'bg-white text-ink' : estilo === 'secondary' ? 'bg-slate-800 text-slate-100' : 'text-slate-400'}">${texto}</button>`,
    erro: lote.erro ? `<p role="alert" class="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-2.5 text-xs leading-5 text-rose-100">${esc(lote.erro)}</p>` : '',
    contar: (n, um, varios) => `${n} ${plural(n, um, varios)}`
  };
}

function renderLote() {
  if (!lote) return;
  const painel = document.getElementById('lote-painel');
  const pecas = pecasDoLote();
  if (lote.modo === 'cancelar') {
    painel.innerHTML = renderCancelamentos(pecas);
    return;
  }
  if (lote.passo === 'escolher') painel.innerHTML = loteEscolher(pecas, painel);
  else if (lote.passo === 'rever') painel.innerHTML = loteRever(pecas);
  else if (lote.passo === 'enviar') painel.innerHTML = loteEnviar(pecas);
  else painel.innerHTML = loteFim(pecas);
  atualizarEstadoDoLote();
}

// Passo 1 (só no envio a várias): que direito e a que empresas
function loteEscolher({ topo, rodape, botao, erro, contar }, painel) {
  const direito = RIGHTS[lote.right];
  const contas = contasAtivas().filter((item) => item.email);
  const precisaConta = !lote.conta && contas.length > 1;
  const todas = precisaConta ? [] : empresasParaLote(lote.right, lote.conta);
  const prontas = todas.filter((item) => !item.fora);
  const fora = todas.filter((item) => item.fora);
  const restantes = pedidosRestantesHoje();
  // Sai da seleção quem deixou de poder ir (por exemplo, ao mudar de direito) e o que passar do limite grátis
  lote.selecionadas.forEach((id) => { if (!prontas.some((item) => item.empresa.id === id)) lote.selecionadas.delete(id); });
  [...lote.selecionadas].slice(Number.isFinite(restantes) ? restantes : lote.selecionadas.size).forEach((id) => lote.selecionadas.delete(id));
  const n = lote.selecionadas.size;
  // "Fora deste envio" e "Ver o texto" ficam como estavam
  const detalhesFora = painel.querySelector('details[data-lote-fora]');
  const foraAberto = detalhesFora ? detalhesFora.open : !prontas.length;
  const textoAberto = Boolean(painel.querySelector('details[data-lote-texto]')?.open);

  const linha = ({ empresa, gravidade, estimado }) => {
    if (lote.editar === empresa.id) {
      return `<div class="border-b border-slate-800 py-3 last:border-b-0">
        <label class="block text-xs font-semibold text-slate-300" for="lote-email-novo">${tt('Email de privacidade da {0}', [esc(empresa.name)])}</label>
        <input id="lote-email-novo" data-lote-editar="${esc(empresa.id)}" type="email" value="${esc(lote.editarValor)}" inputmode="email" autocomplete="off" spellcheck="false"
          class="mt-1.5 w-full rounded-lg border border-slate-700 bg-ink px-3 py-2 text-sm outline-none focus:border-lime">
        <p class="mt-1 text-[11px] leading-4 text-mist">${tt('Costuma estar na política de privacidade da empresa.')}</p>
        <div class="mt-2 flex gap-2">
          <button data-action="lote-guardar-email" type="button" class="rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-ink">${tt('Guardar')}</button>
          <button data-action="lote-cancelar-email" type="button" class="rounded-lg px-3 py-1.5 text-[11px] font-semibold text-slate-400">${tt('Cancelar')}</button>
        </div>
      </div>`;
    }
    const marcada = lote.selecionadas.has(empresa.id);
    const bloqueada = !marcada && n >= restantes;
    return `<div class="flex items-center gap-3 border-b border-slate-800 py-2.5 last:border-b-0 ${bloqueada ? 'opacity-40' : ''}">
      <label class="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
        <input type="checkbox" data-lote-empresa="${esc(empresa.id)}" class="h-4 w-4 shrink-0 accent-lime"${marcada ? ' checked' : ''}${bloqueada ? ' disabled' : ''}>
        <span class="min-w-0 flex-1">
          <span class="flex items-center gap-1.5 text-sm font-semibold"><span class="truncate">${esc(empresa.name)}</span><span class="text-slate-500" title="${esc((SECTORS[empresa.sector] || SECTORS.outros).label)}">${icone(empresa.sector || 'outros', 'h-3.5 w-3.5')}</span></span>
          <span class="mt-0.5 flex items-center gap-1.5 text-xs text-mist">${iconeGravidade(gravidade, 8)}<span class="truncate">${esc(empresa.dpo_email)}</span>${estimado ? `<span class="shrink-0 rounded-full bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">${tt('por confirmar')}</span>` : ''}</span>
        </span>
      </label>
      <button data-action="lote-indicar" data-id="${esc(empresa.id)}" type="button" class="shrink-0 text-[11px] font-semibold text-slate-400 underline decoration-slate-700 underline-offset-4">${tt('Mudar email')}</button>
    </div>`;
  };
  const motivos = {
    aberto: tt('Já tens um pedido de {0} aberto', [direito.short.toLowerCase()]),
    formulario: tt('Só aceita o formulário dela: pede-lhe no mapa'),
    sem_contacto: tt('Sem contacto de privacidade')
  };
  const linhaFora = ({ empresa, fora: motivo }) => `
    <div class="flex items-center gap-3 border-b border-slate-800 py-2.5 last:border-b-0">
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold text-slate-300">${esc(empresa.name)}</span>
        <span class="mt-0.5 block text-xs text-mist">${motivos[motivo]}</span>
      </span>
      ${motivo === 'sem_contacto' ? `<button data-action="lote-indicar" data-id="${esc(empresa.id)}" type="button" class="shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200">${tt('Indicar email')}</button>` : ''}
    </div>`;

  const limite = !temPlus() ? (restantes > 0
    ? `<p class="mt-5 rounded-xl bg-ink/70 px-3 py-2.5 text-xs leading-5 text-slate-300">${tt('No plano grátis podes enviar mais {0} {1} hoje.', [restantes, plural(restantes, tt('pedido'), tt('pedidos'))])}</p>`
    : `<p class="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-xs leading-5 text-amber-100">${tt('Já usaste os pedidos grátis de hoje. {0}', [textoLimitePedidos()])}</p>`) : '';
  const escolhaDeConta = contas.length > 1 ? `
    <p class="mt-5 text-xs font-semibold text-slate-400">${tt('De que conta?')}</p>
    <div class="mt-2 flex flex-wrap gap-2">
      ${contas.map((item) => `<button data-action="lote-conta" data-account="${esc(item.email)}" type="button" aria-pressed="${item.email.toLowerCase() === (lote.conta || '').toLowerCase()}"
        class="rounded-lg px-3 py-2 text-xs font-semibold ${item.email.toLowerCase() === (lote.conta || '').toLowerCase() ? 'bg-lime text-ink' : 'border border-slate-700 text-slate-300'}">${esc(item.email)}</button>`).join('')}
    </div>
    <p class="mt-2 text-[11px] leading-4 text-mist">${tt('O pedido tem de sair da conta onde a empresa foi encontrada.')}</p>` : '';

  return `
    ${topo(tt('Pedir a várias empresas'), lote.conta
      ? tt('O mesmo pedido, um email a cada empresa, enviado do teu Gmail ({0}). Antes de sair, vês tudo o que vai ser enviado.', [esc(lote.conta)])
      : tt('O mesmo pedido, um email a cada empresa, enviado do teu Gmail. Antes de sair, vês tudo o que vai ser enviado.'))}
    <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-7">
      ${erro}
      ${limite}
      ${escolhaDeConta}
      <p class="mt-5 text-xs font-semibold text-slate-400">${tt('O que pedes')}</p>
      <div class="mt-2 grid grid-cols-2 gap-2">
        ${DIREITOS_NO_MAPA.map(({ right, titulo, frase }) => `
          <button data-action="lote-direito" data-right="${right}" type="button" aria-pressed="${right === lote.right}"
            class="flex flex-col rounded-xl border p-3 text-left transition ${right === lote.right ? 'border-lime bg-lime/10' : 'border-slate-800 bg-ink/60 hover:border-slate-600'}">
            <span class="text-sm font-semibold">${titulo}</span>
            <span class="mt-1 text-xs leading-4 text-mist">${frase}</span>
          </button>`).join('')}
      </div>
      <details data-lote-texto class="mt-3 rounded-xl border border-slate-800 px-3"${textoAberto ? ' open' : ''}>
        <summary class="cursor-pointer py-2.5 text-xs font-semibold text-slate-300">${tt('Ver o texto do email')}</summary>
        <p class="text-xs leading-4 text-mist">${tt('Assunto:')} ${esc(direito.subject)}</p>
        <div class="mb-3 mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg bg-ink/70 p-3 text-xs leading-5 text-slate-200">${esc(direito.body(tt('[nome da empresa]')))}</div>
      </details>
      <div class="mt-6 flex items-end justify-between gap-3">
        <p class="text-xs font-semibold text-slate-400">${tt('A quem')} · ${contar(prontas.length, tt('empresa com email'), tt('empresas com email'))}</p>
        ${prontas.length && restantes > 1 ? `<button data-action="lote-todas" type="button" class="shrink-0 text-xs font-semibold text-lime">${n === Math.min(prontas.length, restantes) ? tt('Limpar a seleção') : tt('Selecionar todas')}</button>` : ''}
      </div>
      <div class="mt-1">${prontas.length ? prontas.map(linha).join('') : `<p class="py-4 text-center text-xs text-mist">${precisaConta ? tt('Escolhe a conta para veres as empresas.') : tt('Nenhuma empresa com email para este pedido.')}</p>`}</div>
      ${fora.length ? `
        <details data-lote-fora class="mt-5 rounded-xl border border-slate-800 px-3"${foraAberto ? ' open' : ''}>
          <summary class="cursor-pointer py-2.5 text-xs font-semibold text-slate-400">${tt('Fora deste envio')} · ${fora.length}</summary>
          <div class="pb-1">${fora.map(linhaFora).join('')}</div>
        </details>` : ''}
    </div>
    ${rodape(!temPlus() && restantes === 0
      ? botao('lote-plus', tt('Conhecer o Veto+'), 'primary')
      : botao('lote-rever', n ? tt('Rever {0}', [contar(n, tt('pedido'), tt('pedidos'))]) : tt('Escolhe as empresas'), 'primary', n ? '' : 'disabled'))}`;
}

// O endereço de um envio conta como "por confirmar" enquanto for o que o Veto estimou e ninguém o mexeu
function estimadoNoLote(envio) {
  return Boolean(envio.estimado) && envio.email === envio.original;
}

// Passo 2: o email completo, como vai sair. Com uma só empresa, tem aqui a escolha entre o Veto o enviar ou a pessoa o enviar.
function loteRever({ topo, rodape, botao, erro, contar }) {
  const direito = RIGHTS[lote.right];
  const envios = lote.envios;
  const primeira = envios[0];
  const unica = Boolean(lote.unica);
  const tipo = lote.tipo || 'novo';
  const email = textoDoEmail(lote, primeira.nome);
  const conta = lote.conta;
  const estimados = envios.filter(estimadoNoLote);
  const nEmails = envios.length === 1 ? tt('este email') : tt('estes {0} emails', [envios.length]);
  const linhaDoEmail = (rotulo, conteudo, ultima = false) => `
    <div class="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-2 px-4 ${ultima ? '' : 'border-b border-slate-800'} py-2.5 text-sm">
      <span class="text-xs text-mist">${rotulo}</span>${conteudo}
    </div>`;
  const campoPara = unica
    ? `<input data-lote-para type="email" value="${esc(primeira.email)}" inputmode="email" autocomplete="off" spellcheck="false" aria-label="${tt('Email da empresa')}"
        class="w-full min-w-0 rounded-lg border border-slate-700 bg-ink px-2.5 py-1.5 text-sm font-semibold outline-none focus:border-lime">`
    : `<ul class="max-h-36 overflow-y-auto">
        ${envios.map((envio) => `<li class="flex items-baseline justify-between gap-3 py-1"><span class="truncate font-semibold">${esc(envio.nome)}</span><span class="truncate text-xs text-mist">${esc(envio.email)}${estimadoNoLote(envio) ? ` · ${tt('por confirmar')}` : ''}</span></li>`).join('')}
      </ul>`;
  const aviso = estimados.length ? `
    <div data-lote-confirmar class="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-3 text-xs leading-5 text-amber-100">
      <p><span class="font-semibold">${unica ? tt('Endereço estimado pelo Veto.') : tt('{0} endereços estimados pelo Veto.', [estimados.length])}</span> ${tt('Ainda não o(s) verificámos. Confirma na política de privacidade da empresa e corrige o que for preciso.')}</p>
      <label class="mt-2.5 flex cursor-pointer items-start gap-2.5 font-semibold text-slate-100">
        <input type="checkbox" data-lote-confirmo class="mt-0.5 h-4 w-4 shrink-0 accent-lime"${lote.confirmado ? ' checked' : ''}>
        <span>${unica ? tt('Confirmo que este é o email de privacidade da {0}', [esc(primeira.nome)]) : tt('Confirmo que estes endereços são os emails de privacidade das empresas')}</span>
      </label>
    </div>` : '';
  const apagamento = lote.right === 'erasure' && tipo !== 'insistencia' ? `<p class="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-xs leading-5 text-amber-100">${unica
    ? tt('Se ainda usas a tua conta na {0}, pensa bem: o apagamento pode fechá-la.', [esc(primeira.nome)])
    : tt('Se ainda usas alguma destas contas, volta atrás e tira-a da lista: o apagamento pode fechá-la.')}</p>` : '';
  return `
    ${unica
      ? topo(tipo === 'insistencia' ? tt('Insistência à {0}', [esc(primeira.nome)])
        : tipo === 'reenvio' ? tt('Enviar outra vez o pedido de {0} à {1}', [esc(direito.short.toLowerCase()), esc(primeira.nome)])
        : tt('Pedido de {0} à {1}', [esc(direito.short.toLowerCase()), esc(primeira.nome)]), tt('Vê o email completo antes de sair. O Veto envia-o pelo teu Gmail ou, se preferires, abres no teu email e envias tu.'))
      : topo(tt('Confirma o que vai ser enviado'), tt('Depois de aceitares, o Veto envia {0} pelo teu Gmail, sem mais perguntas.', [nEmails]))}
    <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-7">
      ${erro}
      <div class="mt-4 overflow-hidden rounded-2xl border border-slate-700 bg-ink/50">
        ${linhaDoEmail(tt('De'), `<span class="truncate font-semibold">${conta ? esc(conta) : tt('A conta que escolheres no Google')}</span>`)}
        ${linhaDoEmail(tt('Para'), campoPara)}
        ${linhaDoEmail(tt('Assunto'), `<span class="font-semibold leading-5">${esc(email.assunto)}</span>`)}
        <div class="max-h-64 overflow-y-auto whitespace-pre-wrap px-4 py-3.5 text-[13px] leading-6 text-slate-200">${esc(email.corpo)}</div>
      </div>
      ${envios.length > 1 ? `<p class="mt-2 text-xs leading-4 text-mist">${tt('Texto do email à {0}. Em cada email muda só o nome da empresa.', [esc(primeira.nome)])}</p>` : ''}
      ${aviso}
      ${apagamento}
      <p class="mt-4 flex gap-2.5 rounded-xl bg-ink/70 px-3 py-2.5 text-xs leading-5 text-slate-300"><span class="mt-0.5 text-lime">${icone('cadeado', 'h-4 w-4')}</span><span>${tt('O Google vai pedir-te autorização para enviar emails em teu nome. O Veto usa-a só para {0} e cancela-a logo a seguir. As cópias ficam na tua pasta Enviados e as respostas chegam à tua caixa de entrada.', [nEmails])}</span></p>
    </div>
    ${rodape(unica
      ? `${botao('lote-manual', tt('Abrir no meu email'), 'secondary')}${botao('lote-enviar', tt('Aceitar e enviar'), 'primary')}`
      : `${botao('lote-voltar', tt('Voltar'), 'ghost')}${botao('lote-enviar', tt('Aceitar e enviar {0}', [contar(envios.length, tt('pedido'), tt('pedidos'))]), 'primary')}`)}`;
}

// Estado dos botões do passo 2 (sem redesenhar, para não perder o cursor no campo do email)
function atualizarEstadoDoLote() {
  if (!lote || lote.modo === 'cancelar' || lote.passo !== 'rever') return;
  const painel = document.getElementById('lote-painel');
  const faltaConfirmar = lote.envios.some(estimadoNoLote) && !lote.confirmado;
  const semEndereco = lote.envios.some((envio) => !String(envio.email || '').trim());
  const enviar = painel.querySelector('[data-action="lote-enviar"]');
  if (enviar) {
    // Sem confirmação o botão fica mais apagado mas continua a responder: ao tocar nele, mostramos o que falta
    enviar.disabled = semEndereco;
    enviar.setAttribute('aria-disabled', String(faltaConfirmar || semEndereco));
    enviar.classList.toggle('opacity-50', faltaConfirmar && !semEndereco);
  }
  const manual = painel.querySelector('[data-action="lote-manual"]');
  if (manual) manual.disabled = semEndereco;
  const aviso = painel.querySelector('[data-lote-confirmar]');
  if (aviso) aviso.classList.toggle('hidden', !lote.envios.some(estimadoNoLote));
  const caixa = painel.querySelector('[data-lote-confirmo]');
  if (caixa) caixa.checked = lote.confirmado;
}

// Passo 3: a enviar, uma linha por empresa
function listaDeEnvios() {
  const estadoDoEnvio = {
    espera: `<span class="text-xs text-slate-500">${tt('Na fila')}</span>`,
    a_enviar: `<span class="text-xs font-semibold text-slate-200"><span class="animate-pulse">${tt('A enviar')}</span></span>`,
    enviado: `<span class="flex items-center gap-1 text-xs font-semibold text-lime"><svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>${tt('Enviado')}</span>`,
    falhou: `<span class="text-xs font-semibold text-rose-200">${tt('Não enviado')}</span>`
  };
  return `<ul class="mt-4 rounded-xl border border-slate-800 px-3" aria-live="polite">
    ${lote.envios.map((envio) => `<li class="border-b border-slate-800 py-2.5 last:border-b-0">
      <div class="flex items-center justify-between gap-3"><span class="truncate text-sm font-semibold">${esc(envio.nome)}</span>${estadoDoEnvio[envio.estado]}</div>
      ${envio.motivo ? `<p class="mt-1 text-xs leading-4 text-rose-100/80">${esc(envio.motivo)}</p>` : ''}
    </li>`).join('')}
  </ul>`;
}

function loteEnviar({ topo }) {
  const feitos = lote.envios.filter((envio) => ['enviado', 'falhou'].includes(envio.estado)).length;
  return `
    ${lote.unica
      ? topo(tt('A enviar o pedido'), tt('Não feches esta página até terminar.'))
      : topo(tt('A enviar os pedidos'), tt('{0} de {1}. Não feches esta página até terminar.', [feitos, lote.envios.length]))}
    <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-6 lg:px-7">${listaDeEnvios()}</div>`;
}

// Passo 4: o que aconteceu com cada pedido
function loteFim({ topo, rodape, botao, contar }) {
  const enviados = lote.envios.filter((envio) => envio.estado === 'enviado').length;
  const falhados = lote.envios.filter((envio) => envio.estado === 'falhou');
  const prazo = (lote.pedidoId ? obterPedido(lote.pedidoId) : estado.pedidos.find((pedido) => pedido.lote === lote.id))?.dueDate;
  if (lote.unica) {
    const nome = esc(lote.envios[0].nome);
    const insistencia = lote.tipo === 'insistencia';
    return `
      ${topo(enviados ? (insistencia ? tt('Insistência enviada à {0}', [nome]) : lote.tipo === 'reenvio' ? tt('Pedido enviado outra vez à {0}', [nome]) : tt('Pedido enviado à {0}', [nome])) : tt('O pedido não saiu'),
        enviados ? (insistencia ? tt('Acompanha a resposta na página Pedidos.') : tt('A {0} tem até {1} para responder. Acompanha-o na página Pedidos.', [nome, formatarData(prazo)])) : tt('Vê o motivo abaixo. Podes tentar de novo ou abri-lo no teu email.'))}
      <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-7">
        ${listaDeEnvios()}
        ${enviados ? `<button data-action="lote-gmail" type="button" class="mt-4 text-xs font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4">${tt('Ver o email enviado no Gmail')}</button>` : ''}
      </div>
      ${rodape(enviados
        ? `${botao('lote-fechar', tt('Continuar aqui'), 'secondary')}${botao('lote-pedidos', tt('Ver os pedidos'), 'primary')}`
        : `${botao('lote-manual', tt('Abrir no meu email'), 'ghost')}${botao('lote-repetir', tt('Tentar de novo'), 'primary')}`)}`;
  }
  return `
    ${topo(enviados === lote.envios.length ? contar(enviados, tt('pedido enviado'), tt('pedidos enviados')) : tt('{0} de {1} pedidos enviados', [enviados, lote.envios.length]),
      enviados ? tt('As empresas têm até {0} para responder. Acompanha-os na página Pedidos.', [formatarData(prazo)]) : tt('Nenhum pedido saiu. Vê o motivo abaixo.'))}
    <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-7">
      ${listaDeEnvios()}
      ${enviados ? `<button data-action="lote-gmail" type="button" class="mt-4 text-xs font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4">${tt('Ver os emails enviados no Gmail')}</button>` : ''}
    </div>
    ${rodape(`${falhados.length ? botao('lote-repetir', falhados.length === 1 ? tt('Tentar de novo o que falhou') : tt('Tentar de novo os {0} que falharam', [falhados.length]), 'ghost') : ''}${enviados ? botao('lote-pedidos', tt('Ver os pedidos'), 'primary') : botao('lote-fechar', tt('Fechar'), 'primary')}`)}`;
}

function envioDaEmpresa(empresa, email) {
  return { id: empresa.id, nome: empresa.name, email, original: email, estimado: contactoEstimado(empresa), estado: 'espera', motivo: '' };
}

// Pedido a uma empresa: o mesmo ecrã de confirmação do envio a várias, com o email completo
function abrirPedidoUnico(empresa, right, conta) {
  lote = {
    passo: 'rever', tipo: 'novo', right, selecionadas: new Set([empresa.id]), erro: '', onde: 'empresa', unica: true, conta: conta || '',
    confirmado: false, editar: '', editarValor: '', envios: [envioDaEmpresa(empresa, empresa.dpo_email)]
  };
  registarEvento('pedido_preparado', { demo: false, direito: right, area: empresa.sector, gravidade: gravidadeDe(empresa).chave, canal: 'email', contacto: origemDoContacto(empresa), vista: vistaAtual() });
  mostrarLote();
}

// Um pedido que já existe e vai sair outra vez («Enviar novamente») ou levar uma insistência (a empresa não respondeu).
// É o mesmo ecrã: o email escreve-se aqui e a pessoa escolhe se o Veto o envia ou se o envia ela.
function abrirPedidoExistente(pedido, tipo) {
  const empresa = obterEmpresa(pedido.companyId) || { id: pedido.companyId, name: pedido.companyName };
  const email = String(pedido.email || empresa.dpo_email || '').trim();
  lote = {
    passo: 'rever', tipo, pedidoId: pedido.id, right: pedido.right, selecionadas: new Set([pedido.companyId]), erro: '', onde: 'pedidos', unica: true,
    conta: contaDoPedido(pedido) || '', confirmado: false, editar: '', editarValor: '', envios: [envioDaEmpresa(empresa, email)]
  };
  mostrarLote();
}

function corpoDaInsistencia(pedido) {
  return tt('Exmos. Senhores da {0},\n\nNo dia {1}, enviei-vos, a partir deste endereço de email, um pedido ao abrigo do {2} do RGPD. O prazo de um mês previsto no artigo 12.º, n.º 3, do RGPD terminou sem resposta.\n\nSolicito resposta com a maior brevidade. Na falta dela, reservo-me o direito de apresentar queixa à Comissão Nacional de Proteção de Dados (CNPD).\n\nCom os melhores cumprimentos.', [pedido.companyName, formatarData(pedido.sentAt), RIGHTS[pedido.right].article]);
}

// Assunto e texto do email do compositor: o pedido (novo ou outra vez) ou a insistência
function textoDoEmail(alvo, nome) {
  const direito = RIGHTS[alvo.right];
  const pedido = alvo.pedidoId ? obterPedido(alvo.pedidoId) : null;
  if (alvo.tipo === 'insistencia' && pedido) return { assunto: `${tt('Insistência:')} ${direito.subject}`, corpo: corpoDaInsistencia(pedido) };
  return { assunto: direito.subject, corpo: direito.body(nome) };
}

// O que fica registado num pedido que já existia quando o email volta a sair (pelo Veto, ou pela pessoa)
function registarSaidaDoPedido(pedidoId, tipo, { email = '', conta = '', thread = '', via = 'veto' } = {}) {
  const pedido = obterPedido(pedidoId);
  if (!pedido) return;
  const agora = new Date().toISOString();
  if (email) pedido.email = email;
  if (conta && !pedido.contaEmail) pedido.contaEmail = conta;
  if (thread) {
    // Guarda também a conversa anterior: a resposta da empresa pode chegar a qualquer uma
    pedido.conversas = [...new Set([...(pedido.conversas || []), pedido.gmailThreadId, thread].filter(Boolean))];
    pedido.gmailThreadId = thread;
  }
  // Saiu outra vez (talvez com o endereço corrigido): o aviso de email devolvido deixa de valer
  delete pedido.devolvidoEm;
  if (via === 'veto') pedido.via = 'veto';
  if (tipo === 'insistencia') {
    pedido.followUpAt = agora;
    pedido.timeline.push({ to: 'follow_up', at: agora });
  } else if (pedido.status === 'awaiting_confirmation') {
    // O pedido que estava por confirmar acabou de sair: o prazo começa agora
    pedido.status = 'sent';
    pedido.sentAt = agora;
    pedido.dueDate = estimarPrazo(agora);
    pedido.sentDates = [agora];
    pedido.timeline.push({ to: 'sent', at: agora });
    registarEvento('pedido_enviado', { demo: false, direito: pedido.right, area: pedido.companySector, canal: 'email', app: via, contacto: origemDoContacto(obterEmpresa(pedido.companyId) || {}) });
  } else {
    pedido.sentDates = [...new Set([...(pedido.sentDates || []), agora])];
    registarEvento('pedido_reenviado', { direito: pedido.right, area: pedido.companySector });
  }
  guardarEstado();
}

function reverLote(empresasIds = [...lote.selecionadas]) {
  lote.envios = empresasIds.map(obterEmpresa).filter((empresa) => empresa?.dpo_email).map((empresa) => envioDaEmpresa(empresa, empresa.dpo_email));
  if (!lote.envios.length) return;
  lote.passo = 'rever';
  lote.erro = '';
  lote.confirmado = false;
  registarEvento('lote_revisto', { direito: lote.right, pedidos: lote.envios.length });
  renderLote();
}

// Chamado no clique em «Aceitar e enviar»: o Google só abre a janela de autorização num clique
function aceitarLote() {
  if (!lote || lote.passo !== 'rever') return;
  const invalido = lote.envios.find((envio) => !enderecoValido(envio.email));
  if (invalido) {
    lote.erro = tt('O email da {0} não parece válido. Corrige-o e tenta outra vez.', [invalido.nome]);
    renderLote();
    return;
  }
  if (lote.envios.some(estimadoNoLote) && !lote.confirmado) {
    // Leva a pessoa à caixa que falta marcar, em vez de só dizer que falta alguma coisa
    const aviso = document.querySelector('#lote-painel [data-lote-confirmar]');
    aviso?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    aviso?.classList.add('ring-2', 'ring-amber-300');
    setTimeout(() => aviso?.classList.remove('ring-2', 'ring-amber-300'), 1800);
    return;
  }
  if (lote.tipo !== 'insistencia' && pedidosRestantesHoje() < lote.envios.length) {
    lote.erro = tt('Já usaste os pedidos grátis de hoje. {0}', [textoLimitePedidos()]);
    renderLote();
    return;
  }
  lote.erro = '';
  const atual = lote;
  autorizarGmail([GMAIL_SEND_SCOPE, EMAIL_SCOPE], lote.conta, (token) => enviarLote(token, atual), (mensagem) => {
    if (lote !== atual) return;
    atual.erro = `${mensagem} ${tt('Nenhum pedido foi enviado.')}`;
    registarEvento('lote_interrompido', { motivo: 'autorizacao' });
    renderLote();
  });
}

async function enviarLote(token, atual) {
  let conta = '';
  try {
    conta = await confirmarConta(token, atual.conta);
  } catch (erro) {
    acessoGmail.revogar();
    atual.erro = `${erro.message} ${tt('Nenhum pedido foi enviado.')}`;
    registarEvento('lote_interrompido', { motivo: 'conta' });
    if (lote === atual) renderLote();
    return;
  }
  atual.id = gerarId();
  atual.passo = 'enviar';
  renderLote();
  // Um de cada vez: cada email só sai depois de o anterior estar confirmado
  for (const envio of atual.envios) {
    envio.estado = 'a_enviar';
    envio.motivo = '';
    renderLote();
    const empresa = obterEmpresa(envio.id);
    try {
      const { assunto, corpo } = textoDoEmail(atual, envio.nome);
      const resposta = await gmailFetch('/messages/send', token, GMAIL_QUOTA.CUSTO_SEND, 0, {
        corpo: { raw: mensagemRaw(envio.email, assunto, corpo) },
        repetirSeFalhar: false
      });
      // O endereço que a pessoa confirmou ou corrigiu fica guardado para os próximos pedidos
      if (estimadoNoLote(envio) || envio.email !== envio.original) definirContacto(envio.id, envio.email);
      if (atual.tipo === 'reenvio' || atual.tipo === 'insistencia') {
        registarSaidaDoPedido(atual.pedidoId, atual.tipo, { email: envio.email, conta, thread: resposta.threadId || '' });
      } else {
        criarPedidoEnviado(empresa || { id: envio.id, name: envio.nome, sector: 'outros', domain: envio.id }, atual.right, envio.email,
          { lote: atual.id, contaEmail: conta, gmailThreadId: resposta.threadId || '' }, atual.unica ? 'veto' : 'veto_lote');
      }
      envio.estado = 'enviado';
    } catch (erro) {
      envio.estado = 'falhou';
      const semPermissao = erro.estado === 403 && /permiss/i.test(erro.message);
      envio.motivo = tt('Não foi enviado: {0}.', [semPermissao ? tt('o Google não deu permissão para enviar emails. Tenta outra vez e marca a caixa «Enviar emails em seu nome».') : erro.message]);
    }
  }
  acessoGmail.revogar();
  const enviados = atual.envios.filter((envio) => envio.estado === 'enviado').length;
  if (!atual.unica) registarEvento('lote_enviado', { direito: atual.right, pedidos: enviados, falhados: atual.envios.length - enviados, onde: atual.onde });
  atual.passo = 'fim';
  if (lote === atual) renderLote();
  renderTudo(); // a página por trás já mostra os pedidos novos
}

// Um pedido que saiu pelo Gmail: já está enviado e o prazo começa a contar
function criarPedidoEnviado(empresa, right, email, extra = {}, app = 'veto_lote') {
  const agora = new Date().toISOString();
  const pedido = {
    id: gerarId(), companyId: empresa.id, companyName: empresa.name, companySector: empresa.sector, domain: empresa.domain,
    channel: 'email', email, contaEmail: '', right, status: 'sent', createdAt: agora, sentAt: agora, dueDate: estimarPrazo(agora),
    replyAt: null, closedAt: null, closeReason: null, outcome: null, holdsData: null, followUpAt: null,
    demo: false, via: 'veto', sentDates: [agora], ...extra, timeline: [{ to: 'sent', at: agora }]
  };
  estado.pedidos.push(pedido);
  guardarEstado(); // guardado logo, para não se perder se a página fechar a meio
  registarEvento('pedido_enviado', { demo: false, direito: right, area: empresa.sector, canal: 'email', app, contacto: origemDoContacto(empresa) });
  return pedido;
}

function tratarCliqueLote(acao, alvo) {
  if (!lote) return;
  if (lote.modo === 'cancelar') {
    tratarCliqueCancelamento(acao, alvo);
    return;
  }
  switch (acao) {
    case 'lote-fechar': fecharLote(); break;
    case 'lote-plus': fecharLote(); abrirPlus('limite_pedidos'); break;
    case 'lote-direito': lote.right = alvo.dataset.right; renderLote(); break;
    case 'lote-conta': lote.conta = alvo.dataset.account; lote.selecionadas = new Set(); renderLote(); break;
    case 'lote-todas': {
      const prontas = empresasParaLote(lote.right, lote.conta).filter((item) => !item.fora).map((item) => item.empresa.id);
      const restantes = pedidosRestantesHoje();
      const quantas = Math.min(prontas.length, Number.isFinite(restantes) ? restantes : prontas.length);
      lote.selecionadas = lote.selecionadas.size === quantas ? new Set() : new Set(prontas.slice(0, quantas));
      renderLote();
      break;
    }
    case 'lote-indicar': {
      const empresa = obterEmpresa(alvo.dataset.id);
      if (!empresa) break;
      lote.editar = empresa.id;
      lote.editarValor = contactoEstimado(empresa) ? '' : (empresa.dpo_email || '');
      renderLote();
      document.getElementById('lote-email-novo')?.focus();
      break;
    }
    case 'lote-cancelar-email': lote.editar = ''; renderLote(); break;
    case 'lote-guardar-email': {
      const email = String(document.getElementById('lote-email-novo')?.value || '').trim();
      if (!enderecoValido(email)) {
        mostrarToast(tt('Esse email não parece válido.'));
        break;
      }
      const id = lote.editar;
      definirContacto(id, email);
      registarEvento('contacto_indicado', { area: obterEmpresa(id)?.sector || 'outros', onde: 'lote' });
      lote.editar = '';
      if (!empresasParaLote(lote.right, lote.conta).find((item) => item.empresa.id === id)?.fora && pedidosRestantesHoje() > lote.selecionadas.size) lote.selecionadas.add(id);
      renderLote();
      break;
    }
    case 'lote-rever': reverLote(); break;
    case 'lote-voltar': lote.passo = 'escolher'; lote.erro = ''; renderLote(); break;
    case 'lote-enviar': aceitarLote(); break;
    case 'lote-manual': {
      // A pessoa prefere enviar ela: o pedido abre no email dela
      const envio = lote.envios[0];
      const empresa = obterEmpresa(envio?.id);
      if (!String(envio?.email || '').trim()) break;
      const { right, conta, tipo, pedidoId } = lote;
      const email = envio.email.trim();
      if (empresa && email !== envio.original && enderecoValido(email)) definirContacto(empresa.id, email);
      if (tipo === 'reenvio' || tipo === 'insistencia') {
        // Um pedido que já existe: abre-se o email e só se regista o que mudou (o pedido por confirmar continua por confirmar)
        const pedido = obterPedido(pedidoId);
        const { assunto, corpo } = textoDoEmail(lote, envio.nome);
        lote.passo = 'rever';
        fecharLote();
        if (pedido && (tipo === 'insistencia' || pedido.status === 'sent')) registarSaidaDoPedido(pedido.id, tipo, { email, via: 'manual' });
        else if (pedido) { pedido.email = email; guardarEstado(); }
        abrirEmail(email, assunto, corpo, () => {}, conta);
        renderTudo();
        break;
      }
      if (!empresa) break;
      lote.passo = 'rever';
      fecharLote();
      prepararPedidoManual(empresa, right, conta, email, true);
      break;
    }
    case 'lote-repetir': {
      const falhados = lote.envios.filter((envio) => envio.estado === 'falhou');
      lote.selecionadas = new Set(falhados.map((envio) => envio.id));
      lote.envios = falhados.map((envio) => ({ ...envio, estado: 'espera', motivo: '' }));
      lote.passo = 'rever';
      lote.erro = '';
      renderLote();
      break;
    }
    case 'lote-gmail': abrirSeparador(urlPesquisaGmail(lote.conta, `in:sent subject:"${RIGHTS[lote.right].subject}"`)); break; // a insistência também leva este assunto
    case 'lote-pedidos': fecharLote(); location.hash = '#pedidos'; renderTudo(); break;
    default: break;
  }
}

/* --- Autorização do Google e envio pela API do Gmail ----------------------- */
function googlePronto() {
  return Boolean(window.google?.accounts?.oauth2);
}

// Tem de correr no próprio clique: senão, o browser bloqueia a janela do Google.
// "conta" é o email de onde o pedido tem de sair (o Google abre nela).
function autorizarGmail(scopes, conta, aoAutorizar, aoFalhar) {
  const clientId = document.getElementById('google-client-id').value.trim() || GOOGLE_CLIENT_ID;
  if (!clientId || location.protocol === 'file:') {
    aoFalhar(tt('A autorização do Google não está disponível. Recarrega a página e tenta outra vez.'));
    return;
  }
  if (!googlePronto()) {
    aoFalhar(tt('O login do Google ainda está a carregar. Tenta outra vez daqui a uns segundos.'));
    return;
  }
  const cliente = google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: scopes.join(' '),
    include_granted_scopes: false,
    ...(conta ? { login_hint: conta } : {}),
    error_callback: (erro) => aoFalhar(erro?.type === 'popup_failed_to_open'
      ? tt('O browser bloqueou a janela do Google. Permite pop-ups para este site e tenta outra vez.')
      : tt('A janela do Google fechou antes de terminares.')),
    callback: (resposta) => {
      if (resposta.error) {
        aoFalhar(resposta.error === 'access_denied' ? tt('Não deste autorização no Google.') : tt('O Google recusou a autorização ({0}).', [resposta.error]));
        return;
      }
      // O acesso vive só em memória e é cancelado logo que o envio acaba (ou ao sair da página)
      acessoGmail.definir(resposta.access_token);
      if (google.accounts.oauth2.hasGrantedAllScopes?.(resposta, ...scopes) === false) {
        acessoGmail.revogar();
        aoFalhar(tt('No ecrã do Google, a permissão ficou por marcar. Tenta outra vez e marca a caixa.'));
        return;
      }
      aoAutorizar(resposta.access_token);
    }
  });
  cliente.requestAccessToken();
}

// O pedido sai da conta onde a empresa foi encontrada: é a esse endereço que ela associa os dados.
async function confirmarConta(token, esperada = '') {
  const resposta = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  const conta = resposta?.ok ? ((await resposta.json().catch(() => ({}))).email || '') : '';
  if (!conta) throw new Error(tt('Não conseguimos confirmar a tua conta Google. Tenta outra vez.'));
  if (esperada && conta.toLowerCase() !== esperada.toLowerCase()) {
    throw new Error(tt('Escolheste {0} no Google, mas este pedido tem de sair de {1}. Tenta outra vez com {1}.', [conta, esperada]));
  }
  return conta;
}

function abrirSeparador(url) {
  const janela = window.open(url, '_blank');
  if (janela) janela.opener = null;
  else window.location.href = url;
}

function urlPesquisaGmail(conta, pesquisa) {
  return `https://mail.google.com/mail/${conta ? `?authuser=${encodeURIComponent(conta)}` : 'u/0/'}#search/${encodeURIComponent(pesquisa)}`;
}

// Email em texto simples, no formato que o Gmail espera (RFC 2822, em base64url).
// O assunto e o texto vão em UTF-8 (base64), para os acentos chegarem certos.
function base64Utf8(texto) {
  const bytes = new TextEncoder().encode(texto);
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

function cabecalhoUtf8(texto) {
  // Palavras codificadas com até 75 caracteres cada (RFC 2047)
  const partes = [];
  let atual = '';
  for (const letra of texto) {
    if (new TextEncoder().encode(atual + letra).length > 45) {
      partes.push(atual);
      atual = '';
    }
    atual += letra;
  }
  if (atual) partes.push(atual);
  return partes.map((parte) => `=?UTF-8?B?${base64Utf8(parte)}?=`).join('\r\n ');
}

function mensagemRaw(para, assunto, corpo) {
  if (!EMAIL_SEGURO.test(para)) throw new Error(tt('o endereço da empresa não é válido'));
  const mensagem = [
    `To: ${para}`,
    `Subject: ${cabecalhoUtf8(assunto)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    base64Utf8(corpo.replace(/\r?\n/g, '\r\n')).replace(/.{76}/g, '$&\r\n')
  ].join('\r\n');
  return base64Utf8(mensagem).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/* ==========================================================================
   Conta de origem: o pedido sai do email onde a empresa foi descoberta
   ========================================================================== */
// Contas (com endereço) em que a empresa foi encontrada
function contasDaEmpresa(empresaId) {
  return contasAtivas()
    .filter((conta) => conta.email && (conta.empresas || []).some((empresa) => empresa.id === empresaId && !empresa.dismissed))
    .map((conta) => conta.email);
}

// A conta só existe uma (com endereço)? Devolve-a; senão, ''.
function contaUnica() {
  const comEmail = contasAtivas().filter((conta) => conta.email);
  return comEmail.length === 1 ? comEmail[0].email : '';
}

// A conta de onde sai o pedido, quando não há dúvidas: a escolhida no ecrã, ou a única que tem a empresa.
function contaProvavel(empresaId) {
  const candidatas = contasDaEmpresa(empresaId);
  const escolhida = String(estado.contaSelecionada || 'todas').toLowerCase();
  return candidatas.find((email) => email.toLowerCase() === escolhida) || (candidatas.length === 1 ? candidatas[0] : '');
}

function contaDoPedido(pedido) {
  return pedido.contaEmail || contaUnica();
}

function escolherContaDoPedido(empresa, candidatas, depois) {
  abrirFolha({
    titulo: tt('De que conta enviar o pedido?'),
    texto: tt('Encontrámos a {0} em mais do que uma das tuas contas. O pedido tem de sair da conta que a empresa conhece, ou ela não o liga aos teus dados. Escolhe a que usaste para te registares.', [empresa.name]),
    opcoes: [
      ...candidatas.map((email, indice) => ({ label: email, estilo: indice === 0 ? 'primary' : 'secondary', acao: () => depois(email) })),
      { label: tt('Cancelar'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

/* ==========================================================================
   App de email: Gmail, Outlook ou a app predefinida do dispositivo
   O pedido deve sair do mesmo endereço que foi analisado, porque é a esse
   endereço que a empresa associa os dados.
   ========================================================================== */
const APPS_EMAIL = {
  gmail: {
    get label() { return tt('Gmail'); },
    // "conta" é o endereço de onde o pedido tem de sair (o Gmail abre nessa conta)
    url: (para, assunto, corpo, conta = '') => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(para)}&su=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}${conta ? `&authuser=${encodeURIComponent(conta)}` : ''}`
  },
  outlook: {
    get label() { return tt('Outlook ou Hotmail'); },
    url: (para, assunto, corpo) => `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(para)}&subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`
  },
  sistema: {
    get label() { return tt('App de email do dispositivo'); },
    url: (para, assunto, corpo) => `mailto:${para}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`
  }
};

function abrirEmail(destinatario, assunto, corpo, aoCancelar = () => {}, conta = '') {
  // Com conta definida, abre sempre no Gmail dessa conta: o Outlook e a app do dispositivo
  // não deixam escolher o remetente, e o pedido tem de sair do endereço certo.
  const chave = conta ? 'gmail' : estado.appEmail;
  if (!APPS_EMAIL[chave]) {
    escolherAppEmail(() => abrirEmail(destinatario, assunto, corpo, aoCancelar, conta), aoCancelar);
    return;
  }
  const app = APPS_EMAIL[chave];
  const url = app.url(destinatario, assunto, corpo, conta);
  mostrarToast(conta ? tt('A abrir o pedido no Gmail, a partir de {0}…', [conta]) : tt('A abrir o pedido no {0}…', [app.label]));
  if (chave === 'sistema') {
    window.location.href = url;
  } else {
    // Gmail e Outlook abrem num separador novo, já com o email escrito
    const janela = window.open(url, '_blank');
    if (janela) janela.opener = null;
    else window.location.href = url;
  }
  // Ao voltar à app (ou passados uns segundos), pergunta se o pedido foi enviado
  setTimeout(() => {
    if (document.visibilityState === 'visible') verificarPendente();
  }, 2500);
}

function escolherAppEmail(depois, aoCancelar) {
  const conta = estado.contaEmail || '';
  const sugerida = /@(hotmail|outlook|live|msn)\./i.test(conta) ? 'outlook' : 'gmail';
  abrirFolha({
    titulo: tt('Onde queres escrever o pedido?'),
    texto: conta
      ? tt('Envia-o a partir de {0}, o email que analisámos: é a esse endereço que a empresa associa os teus dados.', [conta])
      : tt('Envia-o a partir do email que a empresa tem associado aos teus dados.'),
    opcoes: [
      ...['gmail', 'outlook', 'sistema'].map((chave) => ({
        label: APPS_EMAIL[chave].label,
        estilo: chave === sugerida ? 'primary' : 'secondary',
        acao: () => {
          estado.appEmail = chave;
          guardarEstado();
          depois();
        }
      })),
      { label: tt('Cancelar'), estilo: 'ghost', acao: aoCancelar }
    ]
  });
}

function verificarPendente() {
  if (folhaAberta || lote || !autenticado()) return; // sem sessão, os pedidos não aparecem
  const pendente = estado.pedidos.find((pedido) => pedido.status === 'awaiting_confirmation');
  if (pendente) perguntarSeEnviou(pendente);
}

function perguntarSeEnviou(pedido, aoFecharFora = null) {
  abrirFolha({
    aoFecharFora,
    titulo: tt('Enviaste o pedido à {0}?', [pedido.companyName]),
    texto: tt('Só tu sabes: o Veto não tem acesso ao teu email enviado. Se disseres que sim, começamos a contar o prazo de resposta.'),
    nota: pedido.contaEmail ? tt('Tem de ter saído de {0}, o email onde descobrimos esta empresa.', [pedido.contaEmail]) : '',
    opcoes: [
      { label: tt('Sim, enviei'), estilo: 'primary', acao: () => confirmarEnvio(pedido.id) },
      { label: tt('Ainda não'), estilo: 'secondary', acao: () => marcarNaoEnviado(pedido.id) },
      contaDoPedido(pedido)
        ? {
          label: tt('Abrir outra vez no Gmail ({0})', [contaDoPedido(pedido)]),
          estilo: 'ghost',
          acao: () => abrirEmail(pedido.email, RIGHTS[pedido.right].subject, RIGHTS[pedido.right].body(pedido.companyName), () => marcarNaoEnviado(pedido.id), contaDoPedido(pedido))
        }
        : {
          label: estado.appEmail
            ? tt('Abrir noutra app (agora: {0})', [APPS_EMAIL[estado.appEmail]?.label || tt('nenhuma')])
            : tt('Abrir noutra app de email'),
          estilo: 'ghost',
          acao: () => {
            estado.appEmail = null;
            abrirEmail(pedido.email, RIGHTS[pedido.right].subject, RIGHTS[pedido.right].body(pedido.companyName), () => marcarNaoEnviado(pedido.id));
          }
        }
    ]
  });
}

function confirmarEnvio(pedidoId) {
  const pedido = obterPedido(pedidoId);
  if (!pedido) return;
  const agora = new Date().toISOString();
  pedido.sentAt = agora;
  pedido.sentDates = [...new Set([...(pedido.sentDates || []), agora])];
  pedido.dueDate = estimarPrazo(pedido.sentAt);
  mudarEstado(pedido, 'sent');
  registarEvento('pedido_enviado', { demo: pedido.demo, direito: pedido.right, area: pedido.companySector, app: estado.appEmail || '' });
  // Depois de enviar, o próximo sítio natural é a página de pedidos; o mapa fica nos Resultados.
  abrirFolha({
    titulo: tt('Pedido enviado'),
    texto: tt('A {0} tem até {1} para responder. Acompanha-o na página Pedidos.', [pedido.companyName, formatarData(pedido.dueDate)]),
    opcoes: vistaAtual() === 'pedidos'
      ? [
        { label: tt('OK'), estilo: 'primary', acao: () => {} },
        { label: tt('Ver no mapa'), estilo: 'secondary', acao: () => abrirMapa({ empresaId: pedido.companyId }) }
      ]
      : [
        { label: tt('Ver os pedidos'), estilo: 'primary', acao: () => { location.hash = '#pedidos'; } },
        { label: tt('Ver no mapa'), estilo: 'secondary', acao: () => abrirMapa({ empresaId: pedido.companyId }) },
        { label: tt('Continuar aqui'), estilo: 'ghost', acao: () => {} }
      ]
  });
}

// "Ainda não": o pedido não saiu, por isso deixa de existir. Não ficam rascunhos para apagar;
// para o pedir outra vez, basta voltar a escolher a empresa no mapa.
function marcarNaoEnviado(pedidoId) {
  const pedido = obterPedido(pedidoId);
  if (!pedido || pedido.status !== 'awaiting_confirmation') return;
  estado.pedidos = estado.pedidos.filter((item) => item.id !== pedidoId);
  guardarEstado();
  renderTudo();
  mostrarToast(tt('Pedido não enviado. Podes voltar a pedi-lo quando quiseres.'));
}

function registarResposta(pedidoId) {
  const pedido = obterPedido(pedidoId);
  if (!pedido) return;
  abrirFolha({
    titulo: tt('O que respondeu a {0}?', [pedido.companyName]),
    texto: tt('Escolhe a opção que melhor descreve a resposta. Isto atualiza o teu mapa de exposição.'),
    opcoes: [
      ...OUTCOMES_BY_RIGHT[pedido.right].map((chave, indice) => ({
        label: OUTCOMES[chave].label, estilo: indice === 0 ? 'primary' : 'secondary', acao: () => aplicarResultado(pedido.id, chave)
      })),
      { label: tt('Cancelar'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

function aplicarResultado(pedidoId, chave) {
  const pedido = obterPedido(pedidoId);
  const resultado = OUTCOMES[chave];
  if (!pedido || !resultado) return;
  const agora = new Date().toISOString();
  pedido.outcome = chave;
  pedido.holdsData = resultado.holdsData;
  delete pedido.sugestao;
  delete pedido.perguntaFimPrazo;
  registarEvento('resposta_registada', { demo: pedido.demo, direito: pedido.right, area: pedido.companySector, resultado: chave });
  if (!pedido.replyAt && chave !== 'no_reply') pedido.replyAt = agora;
  if (resultado.closeReason) {
    pedido.closedAt = agora;
    pedido.closeReason = resultado.closeReason;
    mudarEstado(pedido, 'closed');
  } else {
    mudarEstado(pedido, 'reply_received');
  }
}

// A empresa não respondeu no prazo: o email de insistência escreve-se no compositor, como os outros pedidos
function enviarInsistencia(pedidoId) {
  const pedido = obterPedido(pedidoId);
  if (pedido) abrirPedidoExistente(pedido, 'insistencia');
}

function mudarEstado(pedido, novo) {
  pedido.status = novo;
  pedido.timeline.push({ to: novo, at: new Date().toISOString() });
  guardarEstado();
  renderTudo();
}

/* Prazo: um mês de calendário (artigo 12.º, n.º 3) + 3 dias de margem, na data local. */
function estimarPrazo(dataEnvioISO) {
  // Prazo de resposta: 30 dias depois do envio (um mês, artigo 12.º do RGPD)
  const prazo = new Date(dataEnvioISO);
  prazo.setDate(prazo.getDate() + 30);
  return dataLocalISO(prazo);
}

function diasAte(dataISO) {
  if (!dataISO) return null;
  const [ano, mes, dia] = dataISO.slice(0, 10).split('-').map(Number);
  const alvo = new Date(ano, mes - 1, dia);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.round((alvo - hoje) / 86400000);
}

/* ==========================================================================
   Página de pedidos: em que estado está cada empresa a quem enviaste pedidos
   ========================================================================== */
function baldeDoPedido(pedido) {
  if (pedido.status === 'awaiting_confirmation') return 'espera';
  if (pedido.status === 'sent') return diasAte(pedido.dueDate) < 0 ? 'atraso' : 'espera';
  if (pedido.status === 'reply_received') {
    if (pedido.holdsData === true) return 'confirmado';
    if (pedido.holdsData === false) return 'resolvido';
    return 'espera';
  }
  if (pedido.status === 'closed') {
    if (pedido.closeReason === 'no_reply') return 'atraso';
    if (pedido.holdsData === true) return 'confirmado';
    return 'resolvido';
  }
  return null;
}

// Empresas a quem se pediu alguma coisa (enviado ou à espera de confirmação), com o estado do pedido mais recente
function empresasComPedidos() {
  const mapa = new Map();
  pedidosDaContaSelecionada()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .forEach((pedido) => {
      if (!mapa.has(pedido.companyId)) {
        mapa.set(pedido.companyId, { id: pedido.companyId, name: pedido.companyName, sector: pedido.companySector || 'outros', balde: baldeDoPedido(pedido), ultimo: pedido });
      }
    });
  return [...mapa.values()];
}

function precisaDeAtencao(pedido) {
  return pedido.status === 'awaiting_confirmation'
    || (pedido.status === 'sent' && diasAte(pedido.dueDate) < 0)
    || (pedido.status === 'reply_received' && pedido.holdsData === null);
}

/* ==========================================================================
   Renderização
   ========================================================================== */
function vistaAtual() {
  const vista = location.hash.replace('#', '');
  return ['inicio', 'resultados', 'pedidos', 'noticias', 'definicoes'].includes(vista) ? vista : 'inicio';
}

// Versão carregada: ajuda a confirmar que os ficheiros novos estão mesmo a ser usados
function textoDaVersao() {
  const conjunto = document.querySelector('meta[name="veto-versao"]')?.content || '?';
  const versoes = window.VETO_VERSOES || {};
  return `${conjunto} (app ${VERSAO_APP} · plus ${versoes.plus || '?'} · textos ${versoes.i18n || '?'})`;
}

function renderVersao() {
  const el = document.getElementById('versao-app');
  if (el) el.textContent = textoDaVersao();
}

function renderTudo() {
  const vista = vistaAtual();
  document.querySelectorAll('[data-view]').forEach((secao) => secao.classList.toggle('hidden', secao.dataset.view !== vista));
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const ativo = link.dataset.nav === vista;
    link.classList.toggle('text-oliva', ativo);
    link.classList.toggle('text-slate-500', !ativo);
  });
  if (renderTudo.ultimaVista !== vista) {
    window.scrollTo(0, 0);
    if (vista === 'resultados') animarMapa = true;
  }
  renderTudo.ultimaVista = vista;

  renderSessaoSupabase();
  renderVersao();
  renderResumo();
  renderContasCard();
  renderPlus(visiveis().reduce((soma, empresa) => soma + tempoPerdidoS(empresa), 0));
  renderPainel();
  renderEmpresas();
  renderPedidos();
  renderNovidades();
  renderNoticias();
  atualizarEstadoTema();
  atualizarEstadoDaltonismo();
  if (vista === 'inicio') registarPlusVisto();
  // Quem veio «ver o mapa» ou «ver o pedido» de outro sítio é levado ao que pediu
  if (vista === 'resultados' && modoResultados === 'mapa' && rolarParaMapa) {
    rolarParaMapa = false;
    requestAnimationFrame(() => {
      const alvo = document.getElementById(selecaoMapa && !ecraGrande() ? 'map-detail' : 'results-map');
      alvo?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  if (vista === 'pedidos' && pedidoParaMostrar) {
    const id = pedidoParaMostrar;
    pedidoParaMostrar = null;
    requestAnimationFrame(() => mostrarPedido(id));
  }
}

function ecraGrande() {
  return window.matchMedia('(min-width: 1024px)').matches;
}


// Empresas dos resultados (e dos pedidos) a que uma notícia diz respeito
function empresasDaNoticia(noticia) {
  const dominios = new Set(noticia.dominios || []);
  return visiveis().filter((empresa) => dominios.has(empresa.domain)
    || [...dominios].some((dominio) => empresa.domain.endsWith(`.${dominio}`)));
}

function renderNoticias() {
  const minhas = NOTICIAS.filter((noticia) => empresasDaNoticia(noticia).length);
  document.getElementById('news-mine').innerHTML = minhas.length
    ? `<span class="mt-0.5 text-slate-300">${icone('marcador')}</span><span><span class="font-semibold text-white">${minhas.length} ${plural(minhas.length, tt('notícia é'), tt('notícias são'))} ${tt('sobre empresas que tens:')}</span> ${esc([...new Set(minhas.map((noticia) => noticia.empresa))].join(', '))}.</span>`
    : `<span>${tt('Depois de analisares o teu email, marcamos aqui as notícias sobre empresas que têm os teus dados.')}</span>`;

  // O guia: cada pergunta abre a resposta (fica aberta entre desenhos)
  const abertas = new Set([...document.querySelectorAll('#news-guide details[open]')].map((d) => d.dataset.guia));
  document.getElementById('news-guide').innerHTML = GUIA.map((item) => `
    <details data-guia="${item.id}" class="guia rounded-2xl border border-slate-800 bg-slate-900/60"${abertas.has(item.id) ? ' open' : ''}>
      <summary class="flex cursor-pointer items-center gap-3 px-4 py-3">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-slate-200">${icone(item.icone, 'h-5 w-5')}</span>
        <span class="flex-1 text-sm font-semibold leading-5">${esc(item.pergunta)}</span>
        <svg viewBox="0 0 16 16" class="guia-seta h-4 w-4 shrink-0 text-slate-500 transition" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
      </summary>
      <div class="flex flex-col gap-2.5 px-4 pb-4 text-[13px] leading-5 text-slate-300">
        ${item.blocos.map((bloco) => (Array.isArray(bloco)
          ? `<ul class="flex flex-col gap-1.5">${bloco.map((linha) => `<li class="flex gap-2"><span class="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-500"></span><span>${esc(tt(linha))}</span></li>`).join('')}</ul>`
          : `<p>${esc(tt(bloco))}</p>`)).join('')}
        ${item.acao ? `<p class="font-semibold text-lime">${esc(item.acao)}</p>` : ''}
        ${item.filtro ? `<button data-action="ver-casos" data-filter="${item.filtro[0]}" type="button" class="self-start text-xs font-semibold text-slate-200 underline decoration-slate-600 underline-offset-4">${esc(tt(item.filtro[1]))}</button>` : ''}
      </div>
    </details>`).join('');

  const filtros = [['todas', tt('Todas')], ['minhas', tt('As minhas empresas · {0}', [minhas.length])], ['fuga', tt('Fugas de dados')], ['multa', tt('Multas')], ['fraude', tt('Burlas')]];
  document.getElementById('news-filters').innerHTML = filtros.map(([chave, texto]) => `
    <button data-action="filtro-noticias" data-filter="${chave}" type="button" class="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${filtroNoticias === chave ? 'border-oliva bg-oliva text-ink' : 'border-slate-700 text-slate-300'}">${esc(texto)}</button>`).join('');

  const lista = NOTICIAS
    .filter((noticia) => filtroNoticias === 'todas' || (filtroNoticias === 'minhas' ? empresasDaNoticia(noticia).length : noticia.tipo === filtroNoticias))
    .sort((a, b) => b.data.localeCompare(a.data));
  document.getElementById('news-list').innerHTML = lista.length ? lista.map(criarCartaoNoticia).join('')
    : `<p class="rounded-xl border border-dashed border-slate-800 px-4 py-6 text-center text-xs text-mist">${tt('Nenhuma notícia sobre as tuas empresas, por agora.')}</p>`;
  document.getElementById('news-updated').textContent = tt('Atualizado a {0}. Resumos da equipa Veto: lê sempre a fonte.', [formatarData(NOTICIAS_ATUALIZADAS)]);
}

function criarCartaoNoticia(noticia) {
  const tipo = TIPOS_NOTICIA[noticia.tipo];
  const afetadas = empresasDaNoticia(noticia);
  // Sem a empresa exata, ainda pode tocar-te pela área (por exemplo, outras apps de encontros)
  const areaComum = !afetadas.length && (noticia.setores || []).find((setor) => visiveis().some((empresa) => empresa.sector === setor));
  const dominio = noticia.fonte.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  return `<article class="rounded-2xl border ${afetadas.length ? 'border-rose-400/40 bg-rose-400/5' : 'border-slate-800 bg-slate-900/60'} p-4">
    <div class="flex flex-wrap items-center gap-2 text-[11px]">
      <span class="rounded-full px-2 py-0.5 font-bold ${tipo.style}">${tipo.label}</span>
      ${noticia.estado === 'por_confirmar' ? `<span class="rounded-full bg-slate-700/60 px-2 py-0.5 font-bold text-slate-300">${tt('Por confirmar')}</span>` : ''}
      <span class="text-mist">${esc(noticia.empresa)} · ${formatarData(noticia.data)}</span>
    </div>
    <h3 class="mt-2 font-semibold leading-snug">${esc(tt(noticia.titulo))}</h3>
    <p class="mt-1.5 text-xs leading-5 text-slate-300">${esc(tt(noticia.resumo))}</p>
    <p class="mt-2 text-xs leading-5 text-mist"><span class="font-semibold text-slate-200">${tt('Porque importa:')}</span> ${esc(tt(noticia.importa))}</p>
    ${afetadas.length ? `
      <div class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-ink/60 px-3 py-2">
        <span class="text-[11px] font-semibold text-rose-200">${tt('Tens dados nesta empresa')}</span>
        <button data-action="gerir" data-id="${esc(afetadas[0].id)}" type="button" class="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-ink">${tt('Gerir no mapa →')}</button>
      </div>` : ''}
    ${areaComum ? `
      <div class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-ink/60 px-3 py-2">
        <span class="text-[11px] font-semibold text-amber-100">${tt('Tens empresas na área')} ${esc(SECTORS[areaComum].label)}</span>
        <button data-action="ver-area" data-sector="${areaComum}" type="button" class="shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-[11px] font-bold text-slate-200">${tt('Ver no mapa →')}</button>
      </div>` : ''}
    <a href="${esc(noticia.fonte.url)}" target="_blank" rel="noopener noreferrer" data-action="abrir-fonte" data-id="${esc(noticia.id)}" class="mt-3 inline-block text-[11px] font-semibold text-lime underline decoration-lime/40 underline-offset-4">${tt('Ler em')} ${esc(noticia.fonte.nome)} (${esc(dominio)}) ↗</a>
  </article>`;
}

function visiveis() {
  return estado.empresas.filter((empresa) => !empresa.dismissed);
}

function renderResumo() {
  renderTeste();
  // Sem sessão iniciada, o estado não tem dados da conta (ficam na reserva da conta, neste dispositivo):
  // por isso nada da análise aparece aqui até a pessoa voltar a entrar.
  const lista = visiveis();
  const sensiveis = lista.filter((empresa) => SECTORS[empresa.sector]?.sensitive).length;
  const pedidosVisiveis = pedidosDaContaSelecionada();
  const enviados = pedidosVisiveis.length;
  const atencao = pedidosVisiveis.filter(precisaDeAtencao).length;

  document.getElementById('service-count').textContent = lista.length;
  document.getElementById('service-noun').textContent = plural(lista.length, tt('empresa'), tt('empresas'));
  document.getElementById('service-verb').textContent = (lista.length === 1 ? tt('tem provavelmente os teus dados') : tt('têm provavelmente os teus dados'));
  document.getElementById('risk-count').textContent = sensiveis;
  document.getElementById('analysis-date').textContent = estado.analisadoEm ? tt('analisado {0}', [descreverDia(estado.analisadoEm)]) : tt('ainda não analisado');

  const analisado = Boolean(estado.analisadoEm);
  // No arranque, enquanto não se sabe se há sessão, não se mostra nem a introdução nem os resultados
  const aEsperarPelaSessao = Boolean(supabaseClient) && !sessaoConhecida;
  document.getElementById('intro-panel').classList.toggle('hidden', aEsperarPelaSessao || (analisado && !renderResumo.novaAnalise));
  document.getElementById('home-summary').classList.toggle('hidden', !analisado || renderResumo.novaAnalise);
  document.getElementById('next-steps').classList.toggle('hidden', !analisado || renderResumo.novaAnalise);
  document.getElementById('novidades-card').classList.toggle('hidden', !analisado || renderResumo.novaAnalise);
  document.getElementById('next-steps-requests').textContent = enviados ? `(${enviados})` : '';

  // Terceiros e fugas nas empresas encontradas (o mapa mostra-os ao tocar numa empresa)
  document.getElementById('relations-info').classList.toggle('hidden', !analisado || renderResumo.novaAnalise);
  if (analisado) {
    const rede = construirRede(nosDoMapa());
    document.getElementById('relations-terceiros').textContent = rede.terceiros.length ? tt('· {0} nas tuas empresas', [rede.terceiros.length]) : tt('· nenhum encontrado');
    document.getElementById('relations-fugas').textContent = rede.incidentes.length ? tt('· {0} nas tuas empresas', [rede.incidentes.length]) : tt('· nenhuma conhecida');
  }

  const badge = document.getElementById('nav-badge');
  badge.textContent = atencao;
  badge.classList.toggle('hidden', atencao === 0);
}

function renderPainel() {
  const lista = visiveis();
  const temEmpresas = estado.empresas.length > 0;
  // Sem dados, a página explica o que falta: analisar (com sessão) ou entrar (sem sessão). Enquanto não se sabe, não diz nada.
  document.getElementById('results-empty').classList.toggle('hidden', temEmpresas || !sessaoConhecida);
  document.getElementById('results-empty-conta').classList.toggle('hidden', !autenticado());
  document.getElementById('results-empty-sem-sessao').classList.toggle('hidden', autenticado());
  document.getElementById('results-content').classList.toggle('hidden', !temEmpresas);
  if (!temEmpresas) return;

  const listaEl = document.getElementById('res-lista');
  const areasEl = document.getElementById('res-areas');
  const mapaEl = document.getElementById('results-map');
  listaEl.classList.toggle('hidden', modoResultados !== 'lista');
  areasEl.classList.toggle('hidden', modoResultados !== 'areas');
  mapaEl.classList.toggle('hidden', modoResultados !== 'mapa');
  document.querySelectorAll('[data-action="modo-resultados"]').forEach((botao) => {
    const ativo = botao.dataset.modo === modoResultados;
    botao.classList.toggle('bg-lime', ativo);
    botao.classList.toggle('text-ink', ativo);
    botao.classList.toggle('font-bold', ativo);
    botao.classList.toggle('border', !ativo);
    botao.classList.toggle('border-slate-700', !ativo);
    botao.classList.toggle('text-slate-300', !ativo);
  });

  // Total e áreas sensíveis
  document.getElementById('dash-total').textContent = lista.length;
  document.getElementById('dash-source').textContent = estado.demo || !estado.emailsAnalisados
    ? tt('provavelmente têm os teus dados.')
    : tt('provavelmente têm os teus dados, segundo os teus últimos {0} emails.', [estado.emailsAnalisados]);
  const sensiveis = SECTOR_ORDER.filter((chave) => SECTORS[chave].sensitive)
    .map((chave) => ({ chave, n: lista.filter((empresa) => empresa.sector === chave).length }))
    .filter((item) => item.n > 0);
  const totalSensiveis = sensiveis.reduce((soma, item) => soma + item.n, 0);
  document.getElementById('dash-sensitive').innerHTML = totalSensiveis
    ? `${icone('alerta')}<span>${totalSensiveis} ${tt('em áreas sensíveis:')} ${sensiveis.map((item) => esc(SECTORS[item.chave].short.toLowerCase())).join(', ')}</span>`
    : `<span>${tt('Nenhuma em áreas sensíveis.')}</span>`;

  // Gravidade se os dados se perderem
  const porGravidade = SEVERITY_ORDER.map((chave) => ({ chave, n: lista.filter((empresa) => gravidadeDe(empresa).chave === chave).length }));
  document.getElementById('severity-bar').innerHTML = porGravidade.filter((item) => item.n)
    .map((item) => `<div class="h-full rounded-[3px]" style="width:${(item.n / Math.max(lista.length, 1)) * 100}%;background:${SEVERITY[item.chave].hex}" title="${SEVERITY[item.chave].label}: ${item.n}"></div>`).join('');
  document.getElementById('severity-legend').innerHTML = porGravidade
    .map((item) => `<span class="flex items-center gap-1.5 ${item.n ? '' : 'opacity-40'}">${iconeGravidade(item.chave)}<span class="text-slate-300">${SEVERITY[item.chave].label}</span><span class="font-display text-sm font-semibold text-white">${item.n}</span></span>`).join('');

  renderFrequencia(lista);

  // Grelha por área (sensíveis primeiro, depois por número de empresas)
  const areas = SECTOR_ORDER
    .map((chave) => ({ chave, empresas: lista.filter((empresa) => empresa.sector === chave) }))
    .filter((area) => area.empresas.length)
    .sort((a, b) => SEVERITY_ORDER.indexOf(SECTORS[a.chave].gravidade) - SEVERITY_ORDER.indexOf(SECTORS[b.chave].gravidade) || (b.empresas.length - a.empresas.length));
  document.getElementById('sector-grid').innerHTML = areas.map(({ chave, empresas }) => {
    const setor = SECTORS[chave];
    const ativo = filtroSetor === chave;
    return `<button data-action="setor" data-sector="${chave}" type="button"
      aria-label="${tt('{0}: {1} {2}, gravidade {3}', [setor.label, empresas.length, plural(empresas.length, tt('empresa'), tt('empresas')), SEVERITY[setor.gravidade].label.toLowerCase()])}"
      class="flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition ${ativo ? 'border-lime bg-lime/10' : setor.sensitive ? 'border-rose-400/30 bg-rose-400/5' : 'border-slate-800 bg-slate-900/60'}">
      <span class="text-slate-300">${icone(chave, 'h-5 w-5')}</span>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold">${esc(setor.short)}</span>
        <span class="block">${seloGravidade(setor.gravidade, '')}</span>
      </span>
      <span class="font-display text-xl font-semibold">${empresas.length}</span>
    </button>`;
  }).join('');
  document.getElementById('sector-reset').classList.toggle('hidden', filtroSetor === 'todos');

  // Filtros pelo que os emails indicam
  const naArea = lista.filter((empresa) => filtroSetor === 'todos' || empresa.sector === filtroSetor);
  const filtros = [['todas', tt('Todas · {0}', [naArea.length])], ...KIND_ORDER.map((chave) => [chave, `${KINDS[chave].filtro} · ${naArea.filter((empresa) => tiposDe(empresa).includes(chave)).length}`])];
  document.getElementById('kind-filters').innerHTML = filtros.map(([chave, texto]) => `
    <button data-action="filtro" data-kind="${chave}" type="button" class="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${filtroTipo === chave ? 'border-oliva bg-oliva text-ink' : 'border-slate-700 text-slate-300'}">${esc(texto)}</button>`).join('');

  // Explicação
  document.getElementById('kind-legend').innerHTML = `
    <p>${tt('Olhamos só para quem te enviou emails, o assunto e a data. Cada empresa fica numa área (estimada pelo nome, quando não está no nosso catálogo) e numa de quatro categorias:')}</p>
    ${KIND_ORDER.map((chave) => `<p><span class="mr-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${KINDS[chave].style}">${KINDS[chave].label}</span>${esc(KINDS[chave].help)}</p>`).join('')}
    <p>${tt('Se uma empresa não for tua, abre "Porquê esta empresa?" e escolhe "Não tenho dados aqui".')}</p>`;

  // O envio a várias empresas só faz sentido com duas ou mais
  document.getElementById('res-lote').classList.toggle('hidden', modoResultados !== 'lista' || lista.length < 2);
  const porCancelar = subscricoesPorCancelar(contaDoLote()).length;
  document.getElementById('res-lote').innerHTML = lista.length >= 2 ? `<div class="flex flex-wrap justify-center gap-x-5 gap-y-2">
    <button data-action="lote" data-onde="resultados" type="button" class="text-xs font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4">${tt('Pedir o mesmo a várias empresas de uma vez')}</button>
    ${porCancelar >= 2 ? `<button data-action="cancelar-varias" data-onde="resultados" type="button" class="text-xs font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4">${temPlus() ? tt('Cancelar várias subscrições de uma vez') : tt('Cancelar várias subscrições de uma vez (Veto+)')}</button>` : ''}
  </div>` : '';
  if (modoResultados === 'mapa' && vistaAtual() === 'resultados') renderMapa();
}

// Abre o mapa de exposição. Fica sempre nos Resultados: nunca muda para a página Pedidos.
// "empresaId" ou "setor" deixam já escolhida uma empresa ou uma área.
function abrirMapa({ empresaId = '', setor = '' } = {}) {
  if (empresaId) selecaoMapa = { tipo: 'empresa', chave: empresaId };
  else if (setor) selecaoMapa = { tipo: 'setor', chave: setor };
  if (modoResultados !== 'mapa') animarMapa = true;
  modoResultados = 'mapa';
  rolarParaMapa = true;
  if (vistaAtual() !== 'resultados') location.hash = '#resultados'; // o hashchange desenha tudo
  else renderTudo();
}

// Abre a página Pedidos, já no cartão desse pedido
function irParaPedido(pedidoId) {
  pedidoParaMostrar = pedidoId;
  if (vistaAtual() !== 'pedidos') location.hash = '#pedidos';
  else renderTudo();
}

// O mapa só se desenha quando está à vista (precisa da largura real do ecrã)
function renderMapa() {
  const nos = nosDoMapa();
  if (!nos.length) return;
  const rede = construirRede(nos);
  // A escolha pode deixar de existir (empresa descartada, análise nova...)
  if (selecaoMapa) {
    const existe = {
      empresa: () => nos.some((no) => no.id === selecaoMapa.chave),
      setor: () => nos.some((no) => no.sector === selecaoMapa.chave),
      terceiro: () => rede.terceiros.some((t) => t.id === selecaoMapa.chave)
    }[selecaoMapa.tipo];
    if (!existe || !existe()) selecaoMapa = null;
  }
  document.getElementById('dot-map').innerHTML = desenharRede(rede);
  aplicarZoom();
  animarMapa = false;
  document.getElementById('map-legend').innerHTML = legendaDaRede(rede);
  document.getElementById('map-detail').innerHTML = detalheDoMapa(nos, rede);
}

function emailsUltimos30Dias(empresa) {
  const ev = empresa.evidence || {};
  const count = Number(ev.recentCount || 0);
  return count;
}

function renderFrequencia(lista) {
  const section = document.getElementById('frequency-section');
  const container = document.getElementById('frequency-list');
  const contagens = lista
    .map((empresa) => ({ empresa, contagem: emailsUltimos30Dias(empresa) }))
    .sort((a, b) => b.contagem - a.contagem);
  const frequentes = contagens.filter((item) => item.contagem > 0).slice(0, 5);
  const semInformacao = frequentes.length === 0 ? contagens : [];
  section.classList.toggle('hidden', contagens.length === 0);
  const ranking = frequentes.map(({ empresa, contagem }, indice) => `
    <div class="flex items-center gap-3 rounded-xl bg-ink/60 px-3 py-2">
      <span class="w-4 text-center text-xs font-bold text-mist">${indice + 1}</span>
      <span class="min-w-0 flex-1 truncate text-sm font-semibold">${esc(empresa.name)}</span>
      <span class="shrink-0 text-xs text-lime">${contagem} ${contagem === 1 ? tt('email') : tt('emails')}</span>
    </div>`).join('');
  const semInformacaoTexto = semInformacao.length
    ? `<div class="rounded-xl bg-ink/60 px-3 py-2 text-xs leading-4 text-mist">
        <span class="font-semibold text-slate-200">${tt('Sem informação nos últimos 30 dias:')}</span>
        ${esc(semInformacao.slice(0, 5).map(({ empresa }) => empresa.name).join(', '))}
        ${semInformacao.length > 5 ? tt(' e mais {0}.', [semInformacao.length - 5]) : '.'}
      </div>`
    : '';
  container.innerHTML = ranking + semInformacaoTexto;
}

function renderEmpresas() {
  if (!estado.empresas.length) return;
  const container = document.getElementById('companies-container');
  const query = document.getElementById('search-input').value.toLowerCase();
  const lista = visiveis();
  const filtradas = lista
    .filter((empresa) => filtroSetor === 'todos' || empresa.sector === filtroSetor)
    .filter((empresa) => filtroTipo === 'todas' || tiposDe(empresa).includes(filtroTipo))
    .filter((empresa) => `${empresa.name} ${empresa.domain} ${SECTORS[empresa.sector]?.label || ''}`.toLowerCase().includes(query))
    .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || (b.evidence?.count || 0) - (a.evidence?.count || 0));

  document.getElementById('list-title').textContent = filtroSetor === 'todos' ? tt('Todas as empresas') : SECTORS[filtroSetor].label;
  document.getElementById('service-total').textContent = tt('{0} de {1}{2}', [filtradas.length, lista.length, estado.demo ? ' · ' + tt('exemplo') : '']);

  if (!filtradas.length) {
    container.innerHTML = `<p class="py-8 text-center text-sm text-mist lg:col-span-full">${tt('Nenhuma empresa encontrada.')}</p>`;
  } else if (filtroSetor === 'todos' && !query && filtroTipo === 'todas') {
    // Sem filtros: agrupar por área, sensíveis primeiro.
    const grupos = SECTOR_ORDER
      .map((chave) => ({ chave, empresas: filtradas.filter((empresa) => empresa.sector === chave) }))
      .filter((grupo) => grupo.empresas.length)
      .sort((a, b) => (SECTORS[b.chave].sensitive - SECTORS[a.chave].sensitive) || (b.empresas.length - a.empresas.length));
    container.innerHTML = grupos.map((grupo) => `
      <h3 class="mt-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] lg:col-span-full lg:mt-4 ${SECTORS[grupo.chave].sensitive ? 'text-rose-200' : 'text-slate-400'}">
        ${icone(grupo.chave, 'h-4 w-4')}${esc(SECTORS[grupo.chave].label)} · ${grupo.empresas.length}
      </h3>
      ${grupo.empresas.map(criarCard).join('')}`).join('');
  } else {
    container.innerHTML = filtradas.map(criarCard).join('');
  }

  const descartadas = estado.empresas.length - lista.length;
  const linha = document.getElementById('dismissed-row');
  linha.classList.toggle('hidden', descartadas === 0);
  linha.innerHTML = descartadas ? `<button data-action="repor-descartadas" type="button" class="text-xs font-semibold text-slate-500 underline decoration-slate-700 underline-offset-4">Repor ${descartadas} ${descartadas === 1 ? tt('empresa descartada') : tt('empresas descartadas')}</button>` : '';
}

function criarCard(empresa) {
  const tipo = KINDS[empresa.kind] || KINDS.unknown;
  const setor = SECTORS[empresa.sector] || SECTORS.outros;
  const ev = empresa.evidence || {};
  const recebidos = ev.totalRecebidos ?? ev.count ?? 0;

  const gravidade = gravidadeDe(empresa).chave;
  
  const ultimo = pedidosDaContaSelecionada()
    .filter((pedido) => pedido.companyId === empresa.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  // O estado do último pedido: toca para ver esse pedido na página Pedidos
  const estadoPedido = ultimo ? `
    <a href="#pedidos" data-action="ver-pedido" data-id="${esc(ultimo.id)}" class="mt-3 flex items-center gap-2 rounded-xl border border-slate-800 px-3 py-2 text-[11px] text-slate-300">
      <span class="inline-block h-2 w-2 rounded-full ${BUCKETS[baldeDoPedido(ultimo)]?.dot || 'bg-slate-500'}"></span><span class="min-w-0 flex-1 truncate">${esc(RIGHTS[ultimo.right].short)}: ${esc(descreverPedido(ultimo))}</span><span class="shrink-0 text-slate-500">${tt('Ver pedido')} →</span>
    </a>` : '';

  const cancelada = empresa.unsubscribedAt ? `
    <p class="mt-3 rounded-xl bg-amber-400/10 px-3 py-2 text-[11px] leading-4 text-amber-100">${tt('Subscrição cancelada. A')} ${esc(empresa.name)} ${tt('continua a guardar os teus dados.')}</p>` : '';

  // O essencial à vista; o porquê fica um toque abaixo
  return `<article class="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
    <div class="flex items-center gap-3">
      <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-base font-bold text-ink">${esc(empresa.icon)}</div>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1"><h4 class="truncate font-semibold">${esc(empresa.name)}</h4>${tiposDe(empresa).map((chave) => `<span class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${KINDS[chave].style}">${KINDS[chave].label}</span>`).join('')}</div>
        <p class="mt-0.5 truncate text-xs text-mist">${tt('≈ {0} emails · {1} gastos', [recebidos, duracaoCurta(tempoPerdidoS(empresa))])}</p>
      </div>
      <span class="mt-1 shrink-0" title="${tt('Gravidade {0}', [SEVERITY[gravidade].label.toLowerCase()])}" aria-label="${tt('Gravidade {0}', [SEVERITY[gravidade].label.toLowerCase()])}" role="img">${iconeGravidade(gravidade)}</span>
    </div>
    ${estadoPedido}
    ${cancelada}
    <div class="mt-3 flex gap-2">
      <button data-action="gerir" data-id="${esc(empresa.id)}" type="button" class="flex-1 rounded-lg bg-white py-2.5 text-xs font-bold text-ink">${tt('Gerir os meus dados')}</button>
      ${empresa.unsubscribe && !empresa.unsubscribedAt ? `<button data-action="cancelar-subscricao" data-id="${esc(empresa.id)}" type="button" class="rounded-lg bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-200">${tt('Cancelar subscrição')}</button>` : ''}
    </div>
    ${!estado.demo ? `<button data-action="apagar-emails" data-id="${esc(empresa.id)}" type="button" class="mt-3 block text-[11px] font-semibold text-rose-200/90 underline decoration-rose-300/30 underline-offset-4">${tt('Apagar os emails desta empresa no Gmail')}</button>` : ''}
    <details class="mt-2 text-xs leading-5 text-mist">
      <summary class="cursor-pointer font-semibold text-slate-500">${tt('Porquê esta empresa?')}</summary>
      ${porqueEstaEmpresa(empresa)}
      <button data-action="descartar" data-id="${esc(empresa.id)}" type="button" class="mt-2 font-semibold text-slate-400 underline decoration-slate-700 underline-offset-4">${tt('Não tenho dados aqui')}</button>
    </details>
  </article>`;
}

// "Porquê esta empresa?": o que encontrámos na caixa, o que estas empresas costumam guardar e a área.
// O assunto do email só existe logo a seguir à análise (não fica guardado); a data fica.
function ocultarCodigos(texto) {
  return String(texto).replace(/\d[\d\s-]{2,}\d/g, '•••');
}

// Uma empresa pode ser de vários tipos ao mesmo tempo (conta, compras e newsletter)
function tiposDe(empresa) {
  const tipos = empresa.evidence?.kinds?.length ? empresa.evidence.kinds : [empresa.kind || 'unknown'];
  return KIND_ORDER.filter((chave) => tipos.includes(chave));
}

function porqueEstaEmpresa(empresa) {
  const ev = empresa.evidence || {};
  const setor = SECTORS[empresa.sector] || SECTORS.outros;
  const recebidos = ev.totalRecebidos ?? ev.count ?? 0;
  const dominios = (empresa.domains?.length ? empresa.domains : [empresa.domain]).join(', ');
  // Se o email que deu a pista for o último, não se repete a data
  const eOUltimo = ev.sampleDate && ev.lastDate && formatarData(ev.sampleDate) === formatarData(ev.lastDate);
  const qual = eOUltimo ? tt('O último') : tt('Um deles');
  const exemplo = `${ev.sampleSubject ? `: «${esc(ocultarCodigos(ev.sampleSubject))}»` : ''}${ev.sampleDate && !eOUltimo ? tt(', de {0}', [formatarData(ev.sampleDate)]) : ''}`;
  const sinal = {
    likely_account: tt('{0} é de boas-vindas, registo ou palavra-passe{1}. Por isso, deves ter conta.', [qual, exemplo]),
    purchase: tt('{0} é um recibo, fatura ou encomenda{1}. Por isso, deves ter comprado lá.', [qual, exemplo]),
    newsletter: tt('Trazem um link para cancelar a subscrição: estás na lista de marketing.'),
    unknown: tt('Nenhum indica conta, compra ou marketing. Confirma se a empresa é tua.')
  }[empresa.kind] || '';
  const linha = (titulo, texto) => `<div><dt class="font-semibold text-slate-300">${titulo}</dt><dd class="mt-0.5">${texto}</dd></div>`;
  return `<dl class="mt-2 space-y-2">
    ${linha(tt('O que encontrámos'), tt('Recebeste ≈ {0} {1} de {2}{3}.{4} {5}', [recebidos, plural(recebidos, tt('email'), tt('emails')), esc(dominios), ev.lastDate ? tt(', o último a {0}', [formatarData(ev.lastDate)]) : '', ev.enviados ? tt(' Escreveste-lhes {0} {1}.', [ev.enviados, plural(ev.enviados, tt('vez'), tt('vezes'))]) : '', sinal]))}
    ${linha(tt('O que costumam guardar'), O_QUE_GUARDAM[empresa.kind] || O_QUE_GUARDAM.unknown)}
    ${linha(tt('Área'), `${esc(setor.label)}${empresa.sectorEstimated ? ' ' + tt('(estimada pelo nome)') : ''}. ${esc(setor.porque || '')}`)}
  </dl>`;
}

function irParaMapa(empresaId) {
  abrirMapa({ empresaId });
}

// Cancelar a subscrição não apaga os dados: a app diz isso antes e depois.
function cancelarSubscricao(empresaId) {
  const empresa = obterEmpresa(empresaId);
  if (!empresa?.unsubscribe) return;
  const varias = subscricoesPorCancelar(contaProvavel(empresa.id) || contaDoLote()).length >= 2;
  abrirFolha({
    titulo: tt('Cancelar a subscrição da {0}?', [empresa.name]),
    texto: tt('Deixas de receber os emails de marketing, mas a {0} continua a guardar os teus dados. Para os apagar, faz um pedido de apagamento no mapa de exposição.', [empresa.name]),
    opcoes: [
      { label: tt('Cancelar subscrição'), estilo: 'primary', acao: () => abrirCancelamento(empresa) },
      ...(varias ? [{ label: temPlus() ? tt('Cancelar várias de uma vez') : tt('Cancelar várias de uma vez (Veto+)'), estilo: 'secondary', acao: () => abrirCancelamentos('empresa') }] : []),
      { label: tt('Gerir os meus dados no mapa'), estilo: 'secondary', acao: () => irParaMapa(empresa.id) },
      { label: tt('Agora não'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

function abrirCancelamento(empresa) {
  const link = empresa.unsubscribe;
  const porEmail = /^mailto:/i.test(link);
  if (/^https:\/\//i.test(link)) {
    const janela = window.open(link, '_blank');
    if (janela) janela.opener = null;
  } else if (porEmail) {
    const [para, consulta] = link.slice(7).split('?');
    const parametros = new URLSearchParams(consulta || '');
    abrirEmail(decodeURIComponent(para), parametros.get('subject') || 'Unsubscribe', parametros.get('body') || 'Unsubscribe', () => {}, contaProvavel(empresa.id));
  } else if (link === 'exemplo') {
    mostrarToast(tt('No exemplo não abrimos nenhum link de cancelamento.'));
  }
  marcarCancelada(empresa.id, contaProvavel(empresa.id), link === 'exemplo' ? 'exemplo' : porEmail ? 'email_manual' : 'pagina');
  renderTudo();
  registarEvento('subscricao_cancelada', { area: empresa.sector, demo: estado.demo });
  if (porEmail) return; // a escolha da app de email já está no ecrã
  abrirFolha({
    titulo: tt('Subscrição cancelada'),
    texto: tt('A {0} deixa de te enviar marketing, mas os teus dados continuam lá. Queres pedir que os apague?', [empresa.name]),
    opcoes: [
      { label: tt('Pedir apagamento no mapa'), estilo: 'primary', acao: () => irParaMapa(empresa.id) },
      { label: tt('Agora não'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

// A subscrição de uma empresa foi cancelada (e como): fica na empresa, em cada conta onde ela aparece.
// "conta" vazia: em todas as contas.
function marcarCancelada(empresaId, conta, via) {
  const agora = new Date().toISOString();
  const aplicar = (empresa) => {
    if (!empresa || empresa.id !== empresaId) return;
    empresa.unsubscribedAt = agora;
    empresa.unsubscribeVia = via;
  };
  estado.empresas.forEach(aplicar);
  contasAtivas()
    .filter((item) => !conta || !item.email || String(item.email).toLowerCase() === conta.toLowerCase())
    .forEach((item) => (item.empresas || []).forEach(aplicar));
  guardarEstado();
}

/* ==========================================================================
   Cancelar várias subscrições de uma vez (Veto+)
   - A pessoa escolhe as empresas que lhe enviam marketing e confirma uma só vez.
   - Só se usam os links https: e mailto: do cabeçalho List-Unsubscribe, guardados na análise.
   - Num clique (RFC 8058, quando o email trazia «List-Unsubscribe-Post: List-Unsubscribe=One-Click»):
     o browser envia «List-Unsubscribe=One-Click» por POST para esse link https, sem cookies nem
     referrer. A resposta vem de outro site e o browser não a deixa ler: o resultado é «pedido enviado».
   - Por email (mailto:): depois da revisão, o Veto envia o email de cancelamento pelo Gmail da conta
     que recebe o marketing, com a mesma autorização de envio dos pedidos (cancelada logo a seguir).
   - Link https sem clique único: o browser só abre um separador por clique, por isso no fim a pessoa
     abre a página de cada uma.
   Cancelar não apaga os dados: o ecrã diz isso e, no fim, oferece o pedido de apagamento.
   Usa a janela de «Pedir a várias empresas» (#lote), com lote.modo = 'cancelar'.
   ========================================================================== */
const CANCELAR_ESPERA_MS = 15000;

function recebidosDe(empresa) {
  return empresa?.evidence?.totalRecebidos ?? empresa?.evidence?.count ?? 0;
}

// mailto:endereco?subject=...&body=... (RFC 6068). Fica só o primeiro endereço válido e o assunto numa linha.
function destinoDoMailto(link) {
  const texto = String(link || '');
  if (!/^mailto:/i.test(texto)) return null;
  const [enderecos, consulta = ''] = texto.slice(7).split('?');
  const decodificar = (valor) => {
    try { return decodeURIComponent(valor); } catch (erro) { return ''; }
  };
  const para = enderecos.split(',').map((valor) => decodificar(valor).trim()).find(enderecoValido);
  if (!para) return null;
  const campos = {};
  consulta.split('&').forEach((par) => {
    const [chave, ...resto] = par.split('=');
    const nome = decodificar(chave || '').toLowerCase();
    if (nome && !(nome in campos)) campos[nome] = decodificar(resto.join('='));
  });
  const assunto = String(campos.subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 200) || 'Unsubscribe';
  const corpo = String(campos.body || '').slice(0, 2000).trim() || 'Unsubscribe';
  return { para, assunto, corpo };
}

function metodoDeCancelamento(empresa) {
  const link = String(empresa?.unsubscribe || '');
  if (link === 'exemplo') return 'exemplo';
  if (/^https:\/\//i.test(link)) return empresa.unsubscribeOneClick ? 'um_clique' : 'pagina';
  if (destinoDoMailto(link)) return 'email';
  return '';
}

function rotuloDoMetodo(metodo) {
  return {
    um_clique: tt('Num clique'),
    email: tt('Por email'),
    pagina: tt('Na página da empresa'),
    exemplo: tt('Exemplo')
  }[metodo] || '';
}

function explicacaoDoMetodo(metodo) {
  return {
    um_clique: tt('O teu browser envia o pedido de cancelamento para o endereço que a empresa pôs nos emails (norma RFC 8058). Não sai nenhum email do teu Gmail.'),
    email: tt('O Veto envia, pelo teu Gmail, o email de cancelamento que a empresa indica nos emails: um a cada empresa.'),
    pagina: tt('Estas empresas só aceitam o cancelamento na página delas. No fim, abres a página de cada uma: o browser só deixa abrir uma de cada vez.'),
    exemplo: tt('Dados de exemplo: nada é enviado.')
  }[metodo] || '';
}

// As empresas da conta com um link de cancelamento por usar (as que mandam mais emails primeiro)
function subscricoesPorCancelar(conta = '') {
  const contas = contasAtivas();
  const escolhidas = conta ? contas.filter((item) => String(item.email || '').toLowerCase() === conta.toLowerCase()) : contas;
  const empresas = escolhidas.length ? escolhidas.flatMap((item) => item.empresas || []) : estado.empresas;
  const descartadas = new Set(estado.empresas.filter((empresa) => empresa.dismissed).map((empresa) => empresa.id));
  const vistas = new Set();
  return empresas
    .filter((empresa) => !empresa.dismissed && !descartadas.has(empresa.id) && !empresa.unsubscribedAt && metodoDeCancelamento(empresa))
    .filter((empresa) => (vistas.has(empresa.id) ? false : Boolean(vistas.add(empresa.id))))
    .sort((a, b) => recebidosDe(b) - recebidosDe(a) || a.name.localeCompare(b.name));
}

function abrirCancelamentos(onde = 'resultados') {
  if (!temPlus()) {
    abrirPlus('cancelar_varias');
    return;
  }
  lote = { modo: 'cancelar', passo: 'escolher', onde, conta: contaDoLote(), selecionadas: new Set(), itens: [], erro: '' };
  registarEvento('cancelamentos_abertos', { onde });
  mostrarLote();
}

function avisoDosDados(texto) {
  return `<p class="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-xs leading-5 text-amber-100">${texto}</p>`;
}

function renderCancelamentos(pecas) {
  if (lote.passo === 'escolher') return cancelarEscolher(pecas);
  if (lote.passo === 'rever') return cancelarRever(pecas);
  if (lote.passo === 'enviar') return cancelarEnviar(pecas);
  return cancelarFim(pecas);
}

// Passo 1: que empresas
function cancelarEscolher({ topo, rodape, botao, erro, contar }) {
  const contas = contasAtivas().filter((item) => item.email);
  const precisaConta = !lote.conta && contas.length > 1;
  const todas = precisaConta ? [] : subscricoesPorCancelar(lote.conta);
  lote.selecionadas.forEach((id) => { if (!todas.some((empresa) => empresa.id === id)) lote.selecionadas.delete(id); });
  const n = lote.selecionadas.size;
  const linha = (empresa) => {
    const recebidos = recebidosDe(empresa);
    return `<label class="flex cursor-pointer items-center gap-3 border-b border-slate-800 py-3 last:border-b-0">
      <input type="checkbox" data-lote-empresa="${esc(empresa.id)}" class="h-4 w-4 shrink-0 accent-lime"${lote.selecionadas.has(empresa.id) ? ' checked' : ''}>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold">${esc(empresa.name)}</span>
        <span class="block truncate text-xs text-mist">≈ ${recebidos} ${plural(recebidos, tt('email'), tt('emails'))} · ${rotuloDoMetodo(metodoDeCancelamento(empresa))}</span>
      </span>
    </label>`;
  };
  const escolherConta = precisaConta ? `
    <div class="mt-4">
      <p class="text-xs font-semibold text-slate-300">${tt('De que conta?')}</p>
      <div class="mt-2 flex flex-wrap gap-2">
        ${contas.map((item) => `<button data-action="lote-conta" data-account="${esc(item.email)}" type="button" class="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200">${esc(item.email)}</button>`).join('')}
      </div>
      <p class="mt-2 text-xs leading-5 text-mist">${tt('Cada subscrição está ligada ao endereço que recebe os emails, por isso cancela-se uma conta de cada vez.')}</p>
    </div>` : '';
  const lista = precisaConta ? '' : todas.length ? `
    <div class="mt-4 flex items-center justify-between gap-3">
      <p class="text-xs text-mist">${contar(todas.length, tt('empresa com link de cancelamento'), tt('empresas com link de cancelamento'))}</p>
      <button data-action="lote-todas" type="button" class="text-xs font-semibold text-lime">${n === todas.length ? tt('Desmarcar todas') : tt('Selecionar todas')}</button>
    </div>
    <div class="mt-2 rounded-xl border border-slate-800 px-3">${todas.map(linha).join('')}</div>`
    : `<p class="mt-4 rounded-xl border border-slate-800 px-3 py-3 text-sm leading-5 text-mist">${tt('Não há subscrições por cancelar nesta conta. As que já cancelaste não aparecem aqui.')}</p>`;
  return `
    ${topo(tt('Cancelar várias subscrições'), lote.conta
      ? tt('Escolhe as empresas que enviam marketing para {0}. Antes de cancelar, vês como vai ser cancelada cada uma.', [esc(lote.conta)])
      : tt('Escolhe as empresas que te enviam marketing. Antes de cancelar, vês como vai ser cancelada cada uma.'))}
    <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-7">
      ${erro}
      ${escolherConta}
      ${lista}
      ${avisoDosDados(tt('Cancelar a subscrição só pára o marketing. A empresa continua a guardar os teus dados: no fim, podes pedir-lhe que os apague.'))}
    </div>
    ${rodape(`${botao('lote-fechar', tt('Fechar'), 'ghost')}${botao('lote-rever', n ? tt('Rever {0}', [contar(n, tt('cancelamento'), tt('cancelamentos'))]) : tt('Rever'), 'primary', n ? '' : 'disabled')}`)}`;
}

function itensDoCancelamento(ids) {
  const porId = new Map(subscricoesPorCancelar(lote.conta).map((empresa) => [empresa.id, empresa]));
  return ids.map((id) => porId.get(id)).filter(Boolean).map((empresa) => {
    const metodo = metodoDeCancelamento(empresa);
    return { id: empresa.id, nome: empresa.name, link: empresa.unsubscribe, metodo, email: metodo === 'email' ? destinoDoMailto(empresa.unsubscribe) : null, estado: 'espera', motivo: '' };
  });
}

// Passo 2: cada empresa e como vai ser cancelada. Nada sai antes de aceitar.
function cancelarRever({ topo, rodape, botao, erro, contar }) {
  const grupos = ['um_clique', 'email', 'exemplo', 'pagina']
    .map((metodo) => ({ metodo, itens: lote.itens.filter((item) => item.metodo === metodo) }))
    .filter((grupo) => grupo.itens.length);
  const automaticos = lote.itens.filter((item) => item.metodo !== 'pagina').length;
  const comEmail = lote.itens.some((item) => item.metodo === 'email');
  const bloco = ({ metodo, itens }) => `
    <section class="mt-4 rounded-2xl border border-slate-800 bg-ink/50 p-4">
      <h3 class="text-sm font-semibold">${rotuloDoMetodo(metodo)} · ${itens.length}</h3>
      <p class="mt-1 text-xs leading-5 text-mist">${explicacaoDoMetodo(metodo)}</p>
      <ul class="mt-2">
        ${itens.map((item) => `<li class="flex items-baseline justify-between gap-3 py-1"><span class="truncate text-sm font-semibold">${esc(item.nome)}</span>${item.email ? `<span class="truncate text-xs text-mist">${tt('para')} ${esc(item.email.para)}</span>` : ''}</li>`).join('')}
      </ul>
    </section>`;
  const nAuto = contar(automaticos, tt('subscrição'), tt('subscrições'));
  return `
    ${topo(tt('Confirma os cancelamentos'), automaticos
      ? tt('Depois de aceitares, o Veto cancela {0} sem mais perguntas.', [nAuto])
      : tt('Estas empresas não aceitam o cancelamento automático. No passo seguinte, abres a página de cada uma.'))}
    <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-7">
      ${erro}
      ${grupos.map(bloco).join('')}
      ${comEmail ? `<p class="mt-4 flex gap-2.5 rounded-xl bg-ink/70 px-3 py-2.5 text-xs leading-5 text-slate-300"><span class="mt-0.5 text-lime">${icone('cadeado', 'h-4 w-4')}</span><span>${lote.conta
        ? tt('O Google vai pedir-te autorização para enviar emails em teu nome, a partir de {0}. O Veto usa-a só para estes emails de cancelamento e cancela-a logo a seguir. As cópias ficam na tua pasta Enviados.', [esc(lote.conta)])
        : tt('O Google vai pedir-te autorização para enviar emails em teu nome. O Veto usa-a só para estes emails de cancelamento e cancela-a logo a seguir. As cópias ficam na tua pasta Enviados.')}</span></p>` : ''}
      ${avisoDosDados(tt('Cancelar não apaga os teus dados: estas empresas continuam a guardá-los. No fim, podes pedir-lhes que os apaguem.'))}
    </div>
    ${rodape(`${botao('lote-voltar', tt('Voltar'), 'ghost')}${botao('lote-enviar', automaticos ? tt('Aceitar e cancelar {0}', [nAuto]) : tt('Continuar'), 'primary')}`)}`;
}

function seloDoCancelamento(item) {
  const certo = (texto) => `<span class="flex shrink-0 items-center gap-1 text-xs font-semibold text-lime"><svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>${texto}</span>`;
  const acao = (nome, texto) => `<button data-action="${nome}" data-id="${esc(item.id)}" type="button" class="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-ink">${texto}</button>`;
  if (item.estado === 'espera') return `<span class="shrink-0 text-xs text-slate-500">${tt('Na fila')}</span>`;
  if (item.estado === 'a_enviar') return `<span class="shrink-0 text-xs font-semibold text-slate-200"><span class="animate-pulse">${tt('A cancelar')}</span></span>`;
  if (item.estado === 'abrir') return acao('lote-abrir-pagina', tt('Abrir página'));
  if (item.estado === 'aberta') return certo(tt('Página aberta'));
  if (item.estado === 'falhou') {
    if (/^https:\/\//i.test(item.link)) return acao('lote-abrir-pagina', tt('Abrir página'));
    if (item.email) return acao('lote-abrir-email', tt('Abrir no meu email'));
    return `<span class="shrink-0 text-xs font-semibold text-rose-200">${tt('Não cancelada')}</span>`;
  }
  if (item.metodo === 'email') return certo(tt('Email enviado'));
  if (item.metodo === 'exemplo') return certo(tt('Exemplo: nada enviado'));
  if (item.metodo === 'email_manual') return certo(tt('Aberto no teu email'));
  return certo(tt('Pedido enviado'));
}

function listaDeCancelamentos() {
  return `<ul class="mt-4 rounded-xl border border-slate-800 px-3" aria-live="polite">
    ${lote.itens.map((item) => `<li class="border-b border-slate-800 py-2.5 last:border-b-0">
      <div class="flex items-center justify-between gap-3"><span class="min-w-0 truncate text-sm font-semibold">${esc(item.nome)}</span>${seloDoCancelamento(item)}</div>
      ${item.motivo ? `<p class="mt-1 text-xs leading-4 text-rose-100/80">${esc(tt('Não foi cancelada: {0}.', [item.motivo]))}</p>` : ''}
    </li>`).join('')}
  </ul>`;
}

// Passo 3: a cancelar, uma linha por empresa
function cancelarEnviar({ topo }) {
  const feitos = lote.itens.filter((item) => !['espera', 'a_enviar'].includes(item.estado)).length;
  return `
    ${topo(tt('A cancelar as subscrições'), tt('{0} de {1}. Não feches esta página até terminar.', [feitos, lote.itens.length]))}
    <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-6 lg:px-7">${listaDeCancelamentos()}</div>`;
}

// Passo 4: o resultado de cada empresa e o pedido de apagamento
function cancelarFim({ topo, rodape, botao, contar }) {
  const total = lote.itens.length;
  const feitos = lote.itens.filter((item) => ['feito', 'aberta'].includes(item.estado)).length;
  const porAbrir = lote.itens.filter((item) => item.estado === 'abrir').length;
  const falhados = lote.itens.filter((item) => item.estado === 'falhou').length;
  const umClique = lote.itens.some((item) => item.metodo === 'um_clique' && item.estado === 'feito');
  const titulo = feitos === total ? contar(feitos, tt('subscrição cancelada'), tt('subscrições canceladas')) : tt('{0} de {1} subscrições canceladas', [feitos, total]);
  const texto = porAbrir
    ? tt('Falta abrires a página de cancelamento de {0}: carrega em «Abrir página» em cada uma.', [contar(porAbrir, tt('empresa'), tt('empresas'))])
    : falhados
      ? tt('Algumas não foram canceladas. Podes cancelá-las tu, na página ou no teu email.')
      : tt('As empresas podem demorar alguns dias a deixar de enviar emails.');
  return `
    ${topo(titulo, texto)}
    <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-7">
      ${listaDeCancelamentos()}
      ${umClique ? `<p class="mt-3 text-xs leading-5 text-mist">${tt('Nos cancelamentos num clique, o serviço da empresa não confirma o resultado ao Veto. Se os emails continuarem daqui a uns dias, cancela na página da empresa.')}</p>` : ''}
      <div class="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-3 text-xs leading-5 text-amber-100">
        <p><span class="font-semibold">${tt('Os teus dados continuam lá.')}</span> ${tt('Cancelar a subscrição não apaga nada. Podes pedir a estas empresas que apaguem os teus dados, com um pedido de apagamento ao abrigo do RGPD.')}</p>
        <button data-action="lote-apagamento" type="button" class="mt-2.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-ink">${tt('Pedir apagamento a {0}', [contar(total, tt('empresa'), tt('empresas'))])}</button>
      </div>
    </div>
    ${rodape(`${falhados ? botao('lote-repetir', tt('Tentar de novo o que falhou'), 'ghost') : ''}${botao('lote-fechar', tt('Fechar'), 'primary')}`)}`;
}

// Chamado no clique em «Aceitar e cancelar»: o Google só abre a janela de autorização num clique
function aceitarCancelamentos() {
  if (!lote || lote.modo !== 'cancelar' || lote.passo !== 'rever') return;
  lote.erro = '';
  const atual = lote;
  if (!atual.itens.some((item) => item.metodo === 'email')) {
    executarCancelamentos('', atual);
    return;
  }
  autorizarGmail([GMAIL_SEND_SCOPE, EMAIL_SCOPE], atual.conta, (token) => executarCancelamentos(token, atual), (mensagem) => {
    if (lote !== atual) return;
    atual.erro = `${mensagem} ${tt('Nenhuma subscrição foi cancelada.')}`;
    registarEvento('cancelamentos_interrompidos', { motivo: 'autorizacao' });
    renderLote();
  });
}

// RFC 8058: POST com «List-Unsubscribe=One-Click» para o link https do email, sem cookies nem referrer.
// O pedido vai para outro site (modo no-cors): o browser envia-o mas não deixa ler a resposta.
async function pedirCancelamentoNumClique(link) {
  let url;
  try { url = new URL(link); } catch (erro) { throw new Error(tt('o link de cancelamento não é válido')); }
  if (url.protocol !== 'https:') throw new Error(tt('o link de cancelamento não é válido'));
  const controlo = new AbortController();
  const limite = setTimeout(() => controlo.abort(), CANCELAR_ESPERA_MS);
  try {
    await fetch(url.href, {
      method: 'POST', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      body: new URLSearchParams({ 'List-Unsubscribe': 'One-Click' }), signal: controlo.signal
    });
  } catch (erro) {
    throw new Error(erro.name === 'AbortError' ? tt('o serviço da empresa não respondeu a tempo') : tt('não foi possível contactar o serviço da empresa'));
  } finally {
    clearTimeout(limite);
  }
}

async function executarCancelamentos(token, atual) {
  let conta = atual.conta;
  if (token) {
    try {
      conta = await confirmarConta(token, atual.conta);
    } catch (erro) {
      acessoGmail.revogar();
      atual.erro = `${erro.message} ${tt('Nenhuma subscrição foi cancelada.')}`;
      registarEvento('cancelamentos_interrompidos', { motivo: 'conta' });
      if (lote === atual) renderLote();
      return;
    }
  }
  atual.passo = 'enviar';
  if (lote === atual) renderLote();
  // Um de cada vez, pela ordem da lista
  for (const item of atual.itens) {
    if (item.metodo === 'pagina') {
      item.estado = 'abrir';
      continue;
    }
    item.estado = 'a_enviar';
    item.motivo = '';
    if (lote === atual) renderLote();
    try {
      if (item.metodo === 'um_clique') {
        await pedirCancelamentoNumClique(item.link);
      } else if (item.metodo === 'email') {
        await gmailFetch('/messages/send', token, GMAIL_QUOTA.CUSTO_SEND, 0, {
          corpo: { raw: mensagemRaw(item.email.para, item.email.assunto, item.email.corpo) },
          repetirSeFalhar: false
        });
      } else {
        await new Promise((resolver) => setTimeout(resolver, 200)); // exemplo: nada sai
      }
      item.estado = 'feito';
      marcarCancelada(item.id, conta, item.metodo);
    } catch (erro) {
      item.estado = 'falhou';
      const semPermissao = erro.estado === 403 && /permiss/i.test(erro.message || '');
      item.motivo = semPermissao ? tt('o Google não deu permissão para enviar emails') : (erro.message || tt('erro desconhecido'));
    }
  }
  if (token) acessoGmail.revogar();
  const quantos = (metodo) => atual.itens.filter((item) => item.metodo === metodo && item.estado === 'feito').length;
  registarEvento('cancelamentos_feitos', {
    umClique: quantos('um_clique'), email: quantos('email'), pagina: atual.itens.filter((item) => item.metodo === 'pagina').length,
    falhados: atual.itens.filter((item) => item.estado === 'falhou').length, demo: estado.demo
  });
  atual.passo = 'fim';
  if (lote === atual) renderLote();
  renderTudo();
}

function tratarCliqueCancelamento(acao, alvo) {
  const item = alvo?.dataset?.id ? lote.itens.find((existente) => existente.id === alvo.dataset.id) : null;
  switch (acao) {
    case 'lote-fechar': fecharLote(); break;
    case 'lote-conta': lote.conta = alvo.dataset.account; lote.selecionadas = new Set(); renderLote(); break;
    case 'lote-todas': {
      const todas = subscricoesPorCancelar(lote.conta).map((empresa) => empresa.id);
      lote.selecionadas = lote.selecionadas.size === todas.length ? new Set() : new Set(todas);
      renderLote();
      break;
    }
    case 'lote-rever': {
      lote.itens = itensDoCancelamento([...lote.selecionadas]);
      if (!lote.itens.length) break;
      lote.passo = 'rever';
      lote.erro = '';
      renderLote();
      break;
    }
    case 'lote-voltar': lote.passo = 'escolher'; lote.erro = ''; renderLote(); break;
    case 'lote-enviar': aceitarCancelamentos(); break;
    case 'lote-abrir-pagina': {
      // Um separador por clique: é o que o browser deixa abrir
      if (!item || !/^https:\/\//i.test(item.link)) break;
      const janela = window.open(item.link, '_blank');
      if (janela) janela.opener = null;
      item.estado = 'aberta';
      item.motivo = '';
      marcarCancelada(item.id, lote.conta, 'pagina');
      renderLote();
      break;
    }
    case 'lote-abrir-email': {
      if (!item?.email) break;
      abrirEmail(item.email.para, item.email.assunto, item.email.corpo, () => {}, lote.conta);
      item.estado = 'feito';
      item.metodo = 'email_manual';
      item.motivo = '';
      marcarCancelada(item.id, lote.conta, 'email_manual');
      renderLote();
      break;
    }
    case 'lote-repetir': {
      lote.itens = lote.itens.filter((existente) => existente.estado === 'falhou').map((existente) => ({ ...existente, estado: 'espera', motivo: '' }));
      lote.passo = 'rever';
      lote.erro = '';
      renderLote();
      break;
    }
    case 'lote-apagamento': {
      // O mesmo «Pedir a várias empresas», já com o apagamento e estas empresas escolhidas
      const ids = lote.itens.map((existente) => existente.id);
      const conta = lote.conta;
      fecharLote();
      abrirLote('cancelamentos', 'erasure');
      if (!lote) break;
      if (conta) lote.conta = conta;
      const prontas = new Set(empresasParaLote('erasure', lote.conta).filter((existente) => !existente.fora).map((existente) => existente.empresa.id));
      lote.selecionadas = new Set(ids.filter((id) => prontas.has(id)));
      renderLote();
      break;
    }
    default: break;
  }
}

function mostrarMaisOpcoes(empresaId) {
  const empresa = obterEmpresa(empresaId);
  if (!empresa) return;
  abrirFolha({
    titulo: empresa.name,
    texto: (!empresa.dpo_email ? tt('Ainda não temos um contacto de privacidade para esta empresa.')
      : empresa.contactExample ? tt('Contacto de exemplo: {0}. Na versão final, o contacto vem de um catálogo verificado.', [empresa.dpo_email])
      : tt('Contacto de privacidade: {0}', [empresa.dpo_email]))
      + (empresa.privacyForm ? tt(' Esta empresa recebe pedidos no formulário oficial: {0}', [empresa.privacyForm.replace(/^https?:\/\/(www\.)?/, '')]) : ''),
    opcoes: [
      { label: RIGHTS.erasure.label, estilo: 'secondary', acao: () => prepararPedido(empresa.id, 'erasure') },
      { label: RIGHTS.objection.label, estilo: 'secondary', acao: () => prepararPedido(empresa.id, 'objection') },
      { label: tt('Não tenho dados aqui'), estilo: 'secondary', acao: () => definirDescartada(empresa.id, true) },
      { label: tt('Cancelar'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

// A página Pedidos: só os pedidos (o mapa está nos Resultados)
function renderPedidos() {
  const listaPedidos = pedidosDaContaSelecionada();
  const temPedidos = listaPedidos.length > 0;
  const variasEmpresas = visiveis().length >= 2;
  renderLimitePedidos();
  // O envio a várias empresas só faz sentido com duas ou mais
  document.getElementById('lote-entrada').classList.toggle('hidden', !variasEmpresas);
  document.getElementById('lote-entrada').classList.toggle('inline-flex', variasEmpresas);
  document.getElementById('no-requests-lote').classList.toggle('hidden', !variasEmpresas);
  document.getElementById('no-requests').classList.toggle('hidden', temPedidos || !sessaoConhecida);
  document.getElementById('no-requests-conta').classList.toggle('hidden', !autenticado());
  document.getElementById('no-requests-sem-sessao').classList.toggle('hidden', autenticado());
  document.getElementById('requests-section').classList.toggle('hidden', !temPedidos);
  document.getElementById('pedidos-acompanhamento').classList.toggle('hidden', !temPedidos);
  renderAcompanhamento();
  if (!temPedidos) return;

  const pedidos = [...listaPedidos];
  const concluido = (pedido) => pedido.status === 'closed' || (pedido.status === 'reply_received' && pedido.holdsData !== null);
  // À espera: os que precisam de uma ação tua primeiro, depois pelo prazo
  const espera = pedidos.filter((pedido) => !concluido(pedido))
    .sort((a, b) => precisaDeAtencao(b) - precisaDeAtencao(a) || (a.dueDate || '9').localeCompare(b.dueDate || '9'));
  const concluidos = pedidos.filter((pedido) => pedido.status === 'closed' || (pedido.status === 'reply_received' && pedido.holdsData !== null))
    .sort((a, b) => (b.closedAt || b.replyAt || '').localeCompare(a.closedAt || a.replyAt || ''));

  preencherGrupo('group-waiting', espera, tt('Nenhum pedido à espera de resposta.'));
  preencherGrupo('group-done', concluidos, tt('Ainda nenhum pedido concluído.'));
}

/* ==========================================================================
   Monitorização contínua dos pedidos (grátis, sempre ligada: não há nada para ativar)
   Enquanto a app está aberta, o Veto volta a olhar para os prazos de tempos a tempos e sempre que
   regressas à app. Quando um pedido está a 3 dias do prazo, ou passa os 30 dias sem resposta,
   avisa uma vez (na app e, se deixares, no dispositivo). Tudo corre neste dispositivo.
   ========================================================================== */
const ACOMPANHAR_CADA_MS = 15 * 60 * 1000;
const AVISO_DIAS_ANTES = 3;

// Os pedidos que ainda precisam de ti ou de uma resposta da empresa
function pedidosEmCurso() {
  return pedidosDaContaSelecionada().filter((pedido) => ['sent', 'awaiting_confirmation'].includes(pedido.status)
    || (pedido.status === 'reply_received' && pedido.holdsData === null));
}

function verificarPrazos() {
  // Com uma janela aberta (compositor, pergunta...) o aviso ficaria por cima dela: fica para a próxima verificação.
  // Sem sessão iniciada, não se avisa de pedidos que não se veem.
  if (lote || folhaAberta || !autenticado()) return;
  const agora = new Date().toISOString();
  const avisos = [];
  estado.pedidos.forEach((pedido) => {
    if (pedido.status !== 'sent' || !pedido.dueDate || pedido.devolvidoEm) return;
    const dias = diasAte(pedido.dueDate);
    const direito = RIGHTS[pedido.right].short.toLowerCase();
    if (dias < 0 && !pedido.avisoAtraso) {
      pedido.avisoAtraso = agora;
      avisos.push(tt('A {0} não respondeu ao pedido de {1} dentro do prazo. Já podes enviar uma insistência.', [pedido.companyName, direito]));
    } else if (dias >= 0 && dias <= AVISO_DIAS_ANTES && !pedido.avisoPrazo) {
      pedido.avisoPrazo = agora;
      avisos.push(dias === 0
        ? tt('O prazo da {0} ({1}) termina hoje.', [pedido.companyName, direito])
        : tt('O prazo da {0} ({1}) termina em {2} {3}.', [pedido.companyName, direito, dias, plural(dias, tt('dia'), tt('dias'))]));
    }
  });
  estado.acompanhadoEm = agora;
  guardarEstado();
  // Concluído por uma resposta vista no Gmail, sem resultado indicado e o prazo já passou: pergunta uma vez
  const porConfirmar = estado.pedidos.find((pedido) => pedido.outcome === 'replied' && pedido.dueDate && diasAte(pedido.dueDate) < 0
    && !pedido.perguntaFimPrazo && (!pedido.perguntaAdiadaAte || pedido.perguntaAdiadaAte < agora));
  if (porConfirmar && !avisos.length) {
    perguntarSeResolveu(porConfirmar);
    return;
  }
  if (avisos.length) {
    renderTudo();
    const texto = avisos.length === 1 ? avisos[0] : tt('{0} pedidos com o prazo a terminar ou ultrapassado.', [avisos.length]);
    if (document.visibilityState === 'visible') mostrarToast(texto, 6500, true);
    else if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Veto', { body: texto }); } catch (erro) { /* este browser só deixa avisar a partir do service worker */ }
    }
  } else {
    renderAcompanhamento();
  }
}

// Sempre ligada: ao abrir a app, ao voltar a ela e de 15 em 15 minutos enquanto está aberta
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') verificarPrazos();
});
setInterval(verificarPrazos, ACOMPANHAR_CADA_MS);
setTimeout(verificarPrazos, 1500);

/* ==========================================================================
   Respostas aos pedidos: só nas conversas que o próprio Veto enviou
   Com o acesso de leitura que a pessoa dá (numa análise, ou em «Ver se responderam»), o Veto abre a conversa
   de cada pedido que enviou. De cada mensagem da empresa lê o remetente, a data, o cabeçalho Auto-Submitted e o
   excerto que o Gmail mostra na lista (o «snippet», cerca de 200 caracteres). Nunca o email inteiro nem os anexos.
   O excerto é classificado aqui, em memória, e descartado logo: só fica a categoria (por exemplo «pediu mais
   informação»). Nada sai do dispositivo, e o acesso é revogado logo a seguir.
   ========================================================================== */
const JANELA_CONFIRMACAO_MS = 48 * 60 * 60 * 1000; // respostas mais rápidas costumam ser confirmações de receção

// Pedidos enviados pelo Veto (têm conversa no Gmail) que ainda esperam resposta
function pedidosComConversa(contaEmail = '') {
  const conta = String(contaEmail || '').toLowerCase();
  return estado.pedidos.filter((pedido) => pedido.status === 'sent' && pedido.gmailThreadId
    && (!conta || !pedido.contaEmail || pedido.contaEmail.toLowerCase() === conta));
}

function cabecalhoDe(mensagem, nome) {
  return (mensagem.payload?.headers || []).find((cabecalho) => cabecalho.name.toLowerCase() === nome.toLowerCase())?.value || '';
}

// O excerto vem com entidades HTML e acentos: fica em minúsculas, sem acentos, para comparar com as listas
function normalizarExcerto(texto) {
  return String(texto || '')
    .replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/\s+/g, ' ');
}

// O que a resposta parece dizer, pela ordem em que conta (a primeira que encaixa ganha).
// Português, inglês, espanhol, francês e alemão: as línguas mais comuns nas respostas a pedidos RGPD.
const CATEGORIAS_DO_EXCERTO = [
  ['informacao', /identidade|identificacao|documento de identifica|copia do (cc|cartao|documento|bi)|comprovativo|confirmar a sua identidade|verificar a sua identidade|mais informac|informacao adicional|verify your identity|confirm your identity|proof of (identity|id)|identity verification|photo id|identification document|more information|additional information|further information|verificar su identidad|documento de identidad|informacion adicional|justificatif d'identite|piece d'identite|verifier votre identite|identitatsnachweis|ausweis|ihre identitat/],
  ['recusa', /nao (podemos|e possivel) (dar seguimento|satisfazer|cumprir|aceder)|recusamos|indeferid|unable to (comply|process|fulfil|fulfill|action)|cannot (comply|process|fulfil|fulfill)|we (must|have to) (decline|refuse)|not able to (comply|process)|no podemos (atender|tramitar)|ne pouvons pas (donner suite|traiter)|konnen ihrem antrag nicht/],
  ['semDados', /nao (temos|possuimos|encontramos|detemos) (quaisquer |nenhuns |qualquer )?(dados|registo|conta)|no (personal )?(data|records?|account) (associated|found|held|linked)|(do not|don't|does not) hold any|could not (find|locate) any (account|data|record)|no tenemos (datos|ninguna cuenta)|aucune donnee|keine (daten|personenbezogenen)/],
  ['apagado', /(foram|foi) (eliminad|apagad|removid|suprimid)|(eliminamos|apagamos|removemos) (os seus|a sua|todos)|ha(ve|s) been (deleted|erased|removed|anonymi[sz]ed)|we (have )?(deleted|erased)|account (has been )?(deleted|closed)|hemos (eliminado|suprimido)|han sido (eliminados|suprimidos)|ont ete (supprimees|effacees)|wurden geloscht/],
  ['oposicao', /(removid|retirad)[oa]s? (da|das) (lista|comunica)|deixara de receber|nao voltara a receber|(unsubscribed|opted out)|no longer (receive|be contacted|use your data for marketing)|removed (you )?from (our|the) (mailing|marketing)|dado de baja|ne recevrez plus|keine werbung mehr/],
  ['dados', /em anexo|seguem? (em anexo|os seus dados)|anexamos|anexo (encontra|segue)|please find attached|attached (is|are|you will find|please find|to this)|copy of your (personal )?data|your data (export|is ready|file)|download your (data|information)|descarregar os (seus )?dados|link para (descarregar|transferir)|adjunto (encontrara|le enviamos)|ci-joint|im anhang|datenauskunft/],
  ['recebido', /recebemos o seu|recebemos a sua|(o seu|seu) pedido foi recebido|acusamos a rece|we (have )?received your|we've received your|thank you for (your|contacting)|your request has been received|has been (logged|registered|submitted)|ticket|numero de (pedido|processo|referencia)|request (number|id|reference)|case (number|id)|hemos recibido|nous avons (bien )?recu|wir haben ihre (anfrage|nachricht) erhalten|eingangsbestatigung/]
];

function classificarExcerto(excerto) {
  const texto = normalizarExcerto(excerto);
  if (!texto) return '';
  return CATEGORIAS_DO_EXCERTO.find(([, padrao]) => padrao.test(texto))?.[0] || '';
}

// Que resultado a categoria sugere, se fizer sentido para o direito pedido
const SUGESTAO_DA_CATEGORIA = { recusa: 'company_refused', semDados: 'no_data', apagado: 'data_erased', oposicao: 'objection_accepted', dados: 'data_received' };
function sugestaoPara(pedido, categoria) {
  const chave = SUGESTAO_DA_CATEGORIA[categoria];
  return chave && (OUTCOMES_BY_RIGHT[pedido.right] || []).includes(chave) ? chave : '';
}

// O que diz a conversa depois do envio. Conta a mensagem mais recente que diga alguma coisa; uma simples
// confirmação de receção não apaga uma mensagem anterior mais importante.
//   'resposta' (com categoria) · 'informacao' (pediu mais informação) · 'recebido' · 'devolvido' · '' (nada)
function lerConversa(conversa, desdeISO, enviadoEm, contarDevolvidos) {
  const desde = new Date(desdeISO).getTime() - 60 * 1000;
  const envio = new Date(enviadoEm).getTime();
  let achado = { tipo: '', em: null, categoria: '' };
  for (const mensagem of (conversa?.messages || []).slice().sort((a, b) => Number(a.internalDate) - Number(b.internalDate))) {
    const quando = Number(mensagem.internalDate || 0);
    if (!quando || quando < desde || (mensagem.labelIds || []).includes('SENT')) continue;
    let tipo;
    let categoria = '';
    if (/mailer-daemon|postmaster/i.test(cabecalhoDe(mensagem, 'From'))) {
      tipo = contarDevolvidos ? 'devolvido' : '';
    } else {
      categoria = classificarExcerto(mensagem.snippet); // o excerto não sai daqui
      const automatico = cabecalhoDe(mensagem, 'Auto-Submitted').trim().toLowerCase();
      if (categoria === 'informacao') tipo = 'informacao';
      else if (SUGESTAO_DA_CATEGORIA[categoria]) tipo = 'resposta';
      else if (categoria === 'recebido' || (automatico && automatico !== 'no')) tipo = 'recebido';
      else tipo = quando - envio < JANELA_CONFIRMACAO_MS ? 'recebido' : 'resposta';
    }
    if (!tipo) continue;
    if (tipo === 'recebido' && achado.tipo && achado.tipo !== 'recebido') continue;
    if (tipo === 'recebido' && achado.tipo === 'recebido') continue; // fica a primeira confirmação
    achado = { tipo, em: new Date(quando).toISOString(), categoria };
  }
  return achado;
}

async function verificarRespostas(accessToken) {
  const perfil = await gmailFetch('/profile', accessToken, GMAIL_QUOTA.CUSTO_LIST).catch(() => null);
  const resumo = { verificados: 0, respostas: [], automaticas: [], devolvidos: [], informacao: [] };
  for (const pedido of pedidosComConversa(perfil?.emailAddress)) {
    const conversas = [...new Set([...(pedido.conversas || []), pedido.gmailThreadId].filter(Boolean))];
    const desde = [pedido.sentAt, pedido.respostaIgnoradaAte].filter(Boolean).sort().pop();
    let achado = { tipo: '', em: null, categoria: '' };
    for (const id of conversas) {
      let conversa;
      try {
        conversa = await gmailFetch(`/threads/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=Auto-Submitted&fields=messages(internalDate,labelIds,snippet,payload/headers)`, accessToken, CUSTO_CONVERSA);
      } catch (erro) {
        if (erro.estado === 404) continue; // a conversa foi apagada no Gmail
        throw erro;
      }
      // Um email devolvido só conta na conversa do último envio (antes, o endereço pode ter sido corrigido)
      const daConversa = lerConversa(conversa, desde, pedido.sentAt, id === pedido.gmailThreadId);
      conversa = null; // os excertos não ficam em memória
      if (!daConversa.tipo) continue;
      const maisRecente = !achado.em || daConversa.em > achado.em;
      if (achado.tipo === '' || (daConversa.tipo !== 'recebido' && (achado.tipo === 'recebido' || maisRecente))) achado = daConversa;
    }
    resumo.verificados += 1;
    if (achado.tipo === 'resposta') {
      // Respondeu: o pedido fica concluído. Se o excerto sugerir o resultado, a pessoa confirma-o com um toque.
      const agora = new Date().toISOString();
      pedido.respostaVistaEm = achado.em;
      pedido.replyAt = achado.em;
      pedido.outcome = 'replied';
      pedido.holdsData = null;
      pedido.status = 'closed';
      pedido.closedAt = agora;
      pedido.closeReason = 'replied';
      const sugestao = sugestaoPara(pedido, achado.categoria);
      if (sugestao) pedido.sugestao = sugestao; else delete pedido.sugestao;
      pedido.timeline.push({ to: 'closed', at: agora, visto: 'gmail' });
      delete pedido.devolvidoEm;
      delete pedido.informacaoPedidaEm;
      resumo.respostas.push(pedido.companyName);
    } else if (achado.tipo === 'informacao' && achado.em !== pedido.informacaoPedidaEm) {
      // Pediu mais informação (por exemplo, prova de identidade): continua em curso, o prazo continua
      pedido.informacaoPedidaEm = achado.em;
      delete pedido.devolvidoEm;
      resumo.informacao.push(pedido.companyName);
    } else if (achado.tipo === 'devolvido' && !pedido.devolvidoEm) {
      pedido.devolvidoEm = achado.em;
      resumo.devolvidos.push(pedido.companyName);
    } else if (achado.tipo === 'recebido' && !pedido.recebidoEm) {
      pedido.recebidoEm = achado.em;
      resumo.automaticas.push(pedido.companyName);
    }
  }
  estado.respostasVistasEm = new Date().toISOString();
  guardarEstado();
  return resumo;
}

function textoDasRespostas(resumo, mesmoSemNada = true) {
  const frases = [];
  const r = resumo.respostas, d = resumo.devolvidos, a = resumo.automaticas, i = resumo.informacao || [];
  if (r.length) frases.push(r.length === 1 ? tt('A {0} respondeu ao teu pedido.', [r[0]]) : tt('{0} empresas responderam aos teus pedidos.', [r.length]));
  if (i.length) frases.push(i.length === 1 ? tt('A {0} pediu-te mais informação.', [i[0]]) : tt('{0} empresas pediram-te mais informação.', [i.length]));
  if (d.length) frases.push(d.length === 1 ? tt('O pedido à {0} não foi entregue: confirma o endereço.', [d[0]]) : tt('{0} pedidos não foram entregues: confirma os endereços.', [d.length]));
  if (a.length) frases.push(a.length === 1 ? tt('A {0} confirmou que recebeu o pedido.', [a[0]]) : tt('{0} empresas confirmaram que receberam o pedido.', [a.length]));
  if (!frases.length && mesmoSemNada) frases.push(resumo.verificados === 1 ? tt('Ainda não há resposta ao pedido verificado.') : tt('Ainda não há respostas nos {0} pedidos verificados.', [resumo.verificados]));
  return frases.join(' ');
}

// Botão «Ver se responderam»: acesso de leitura só para isto, revogado logo a seguir
function verRespostasAgora() {
  if (verificandoRespostas) return;
  if (!autenticado()) { abrirAuthModal(); return; }
  const pedidos = pedidosComConversa();
  if (!pedidos.length) { mostrarToast(tt('Não há pedidos enviados pelo Veto à espera de resposta.')); return; }
  const clientId = document.getElementById('google-client-id').value.trim();
  if (!clientId || !window.google?.accounts?.oauth2) { mostrarToast(tt('A ligação ao Google ainda não está pronta. Tenta daqui a pouco.')); return; }
  const conta = pedidos.find((pedido) => pedido.contaEmail)?.contaEmail || '';
  const terminar = () => { verificandoRespostas = false; renderTudo(); };
  verificandoRespostas = true;
  renderAcompanhamento();
  const tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: GMAIL_READ_SCOPE,
    ...(conta ? { login_hint: conta } : {}),
    error_callback: () => terminar(),
    callback: async (response) => {
      if (response.error) {
        terminar();
        mostrarToast(tt('O Google não deu acesso, por isso não foi possível ver as respostas.'));
        return;
      }
      acessoGmail.definir(response.access_token);
      if (google.accounts.oauth2.hasGrantedAllScopes?.(response, GMAIL_READ_SCOPE) === false) {
        acessoGmail.revogar();
        terminar();
        mostrarToast(tt('Para ver as respostas, marca no ecrã do Google a caixa «Ver as suas mensagens de email».'));
        return;
      }
      try {
        mostrarToast(textoDasRespostas(await verificarRespostas(response.access_token)), 7000, true);
      } catch (erro) {
        mostrarToast(tt('Não foi possível ver as respostas: {0}', [erro.message]));
      } finally {
        acessoGmail.revogar();
        terminar();
      }
    }
  });
  tokenClient.requestAccessToken({ prompt: '' });
}

function perguntarSeResolveu(pedido) {
  abrirFolha({
    titulo: tt('A resposta da {0} resolveu o pedido?', [pedido.companyName]),
    texto: tt('A {0} respondeu a {1} e o prazo de 30 dias já terminou. Se a resposta só pedia mais informação, o pedido continua por cumprir.', [pedido.companyName, formatarData(pedido.respostaVistaEm || pedido.replyAt)]),
    opcoes: [
      { label: tt('Sim, resolveu'), estilo: 'primary', acao: () => { pedido.perguntaFimPrazo = new Date().toISOString(); guardarEstado(); registarResposta(pedido.id); } },
      { label: tt('Não, só pediu mais informação'), estilo: 'secondary', acao: () => reabrirPedido(pedido.id) },
      { label: tt('Perguntar amanhã'), estilo: 'ghost', acao: () => { pedido.perguntaAdiadaAte = new Date(Date.now() + 86400000).toISOString(); guardarEstado(); } }
    ]
  });
}

// «Ainda não está resolvido»: volta a estar em curso, com o prazo de antes.
// A resposta já vista deixa de contar; só uma resposta nova o volta a concluir.
function reabrirPedido(pedidoId) {
  const pedido = obterPedido(pedidoId);
  if (!pedido || pedido.outcome !== 'replied') return;
  pedido.respostaIgnoradaAte = new Date(new Date(pedido.respostaVistaEm || Date.now()).getTime() + 61 * 1000).toISOString();
  delete pedido.respostaVistaEm;
  delete pedido.sugestao;
  delete pedido.perguntaFimPrazo;
  pedido.outcome = null;
  pedido.replyAt = null;
  pedido.closedAt = null;
  pedido.closeReason = null;
  // Foi a própria pessoa que decidiu: não precisa do aviso genérico de «não respondeu» (o cartão já mostra a insistência)
  if (pedido.dueDate && diasAte(pedido.dueDate) < 0) pedido.avisoAtraso = new Date().toISOString();
  mudarEstado(pedido, 'sent');
}

// Link para a conversa do pedido no Gmail (na conta de onde saiu)
function urlDaConversa(pedido) {
  const id = encodeURIComponent(pedido.gmailThreadId || '');
  return pedido.contaEmail
    ? `https://mail.google.com/mail/?authuser=${encodeURIComponent(pedido.contaEmail)}#all/${id}`
    : `https://mail.google.com/mail/u/0/#all/${id}`;
}

// Se havia uma janela aberta, a verificação ficou à espera: retoma-se logo que ela fecha
function retomarVerificacao() {
  setTimeout(verificarPrazos, 800);
}

async function ativarAvisosNoDispositivo() {
  if (!('Notification' in window)) return;
  try {
    const permissao = await Notification.requestPermission();
    if (permissao === 'granted') mostrarToast(tt('Avisos ligados. Mesmo com a app noutro separador, o Veto avisa-te.'));
    else if (permissao === 'denied') mostrarToast(tt('O browser bloqueou os avisos. Podes mudar isto nas definições do site.'));
  } catch (erro) { /* sem avisos neste browser */ }
  renderAcompanhamento();
}

function renderAcompanhamento() {
  const caixa = document.getElementById('pedidos-acompanhamento');
  if (!caixa) return;
  const emCurso = pedidosEmCurso();
  const enviados = emCurso.filter((pedido) => pedido.status === 'sent');
  const atrasados = enviados.filter((pedido) => diasAte(pedido.dueDate) < 0 && !pedido.devolvidoEm);
  const porConfirmar = emCurso.filter((pedido) => pedido.status === 'awaiting_confirmation');
  const devolvidos = enviados.filter((pedido) => pedido.devolvidoEm);
  const pedemInformacao = enviados.filter((pedido) => pedido.informacaoPedidaEm);
  const comConversa = pedidosComConversa();
  const semConversa = enviados.filter((pedido) => !pedido.gmailThreadId);
  const proximo = enviados.filter((pedido) => diasAte(pedido.dueDate) >= 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const dias = proximo ? diasAte(proximo.dueDate) : null;
  const linha = (cor, texto) => `<li class="flex items-start gap-2.5"><span class="mt-1.5 h-2 w-2 shrink-0 rounded-full ${cor}"></span><span>${texto}</span></li>`;
  const itens = [
    emCurso.length
      ? linha('bg-amber-200', tt('{0} {1} a acompanhar', [emCurso.length, plural(emCurso.length, tt('pedido'), tt('pedidos'))]))
      : linha('bg-slate-600', tt('Não tens pedidos à espera de resposta.')),
    proximo ? linha('bg-slate-500', tt('Próximo prazo: {0}, {1} ({2})', [`<span class="font-semibold text-slate-100">${esc(proximo.companyName)}</span>`, formatarData(proximo.dueDate), dias === 0 ? tt('termina hoje') : tt('faltam {0} {1}', [dias, plural(dias, tt('dia'), tt('dias'))])])) : '',
    atrasados.length ? linha('bg-orange-400', `<span class="font-semibold text-orange-300">${tt('{0} {1} sem resposta no prazo', [atrasados.length, plural(atrasados.length, tt('pedido'), tt('pedidos'))])}</span>`) : '',
    porConfirmar.length ? linha('bg-rose-400', tt('{0} {1} por confirmares', [porConfirmar.length, plural(porConfirmar.length, tt('envio'), tt('envios'))])) : '',
    pedemInformacao.length ? linha('bg-amber-300', `<span class="font-semibold text-amber-200">${tt('{0} {1} mais informação', [pedemInformacao.length, plural(pedemInformacao.length, tt('empresa pediu-te'), tt('empresas pediram-te'))])}</span>`) : '',
    devolvidos.length ? linha('bg-rose-400', `<span class="font-semibold text-rose-200">${tt('{0} {1} pelo Gmail: confirma o endereço', [devolvidos.length, plural(devolvidos.length, tt('pedido devolvido'), tt('pedidos devolvidos'))])}</span>`) : ''
  ].filter(Boolean).join('');
  const respostasHtml = comConversa.length ? `
    <div class="rounded-xl border border-slate-800 bg-ink/40 p-3">
      <button data-action="ver-respostas" type="button" ${verificandoRespostas ? 'disabled' : ''} class="rounded-lg bg-white px-3 py-2 text-xs font-bold text-ink disabled:opacity-60">${verificandoRespostas ? tt('A ver as respostas…') : tt('Ver se responderam')}</button>
      <p class="mt-2 text-[11px] leading-4 text-slate-400">${tt('O Google pede acesso de leitura. O Veto abre só as conversas dos pedidos que enviou e lê quem respondeu, quando e o início da resposta, para perceber o que diz. Nada é guardado nem sai do dispositivo, e o acesso é cancelado logo a seguir.')}</p>
      ${estado.respostasVistasEm ? `<p class="mt-1 text-[11px] text-slate-500">${tt('Respostas vistas pela última vez: {0}', [new Date(estado.respostasVistasEm).toLocaleString(dateLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })])}</p>` : ''}
    </div>` : '';
  const semConversaHtml = semConversa.length
    ? `<p class="mt-2 text-[11px] leading-4 text-slate-500">${tt('Os pedidos que enviaste pela tua app de email não são verificados: marca a resposta à mão.')}</p>`
    : '';
  const avisos = 'Notification' in window ? Notification.permission : 'indisponivel';
  const avisosHtml = {
    default: `<button data-action="ativar-avisos" type="button" class="rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 hover:border-slate-500">${tt('Receber avisos no dispositivo')}</button>`,
    granted: `<p class="text-xs text-slate-400">${tt('Avisos no dispositivo: ligados.')}</p>`,
    denied: `<p class="text-xs text-slate-400">${tt('Avisos no dispositivo: bloqueados nas definições do browser.')}</p>`,
    indisponivel: ''
  }[avisos];
  // Em ecrãs largos ocupa a largura da página: o estado dos prazos à esquerda, as respostas e os avisos à direita
  caixa.innerHTML = `
    <div class="flex items-center justify-between gap-3">
      <h2 class="font-display text-base font-semibold">${tt('Monitorização contínua')}</h2>
      <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lime/10 px-2.5 py-1 text-[11px] font-bold text-lime"><span class="h-1.5 w-1.5 rounded-full bg-lime"></span>${tt('Ligada')}</span>
    </div>
    <div class="mt-2 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8">
      <div class="min-w-0">
        <p class="text-xs leading-5 text-mist">${tt('O Veto vigia os prazos dos teus pedidos enquanto a app está aberta e avisa-te quando uma empresa passa os 30 dias sem responder. É grátis e não tens de ligar nada.')}</p>
        <ul class="mt-3 flex flex-col gap-1.5 text-xs leading-5 text-slate-300">${itens}</ul>
        ${semConversaHtml}
      </div>
      <div class="flex min-w-0 flex-col gap-3">
        ${respostasHtml}
        <div class="flex flex-wrap items-center justify-between gap-3 ${respostasHtml ? '' : 'lg:mt-auto'}">
          ${avisosHtml}
          <p class="text-[11px] text-slate-500">${estado.acompanhadoEm ? tt('Última verificação: {0}', [new Date(estado.acompanhadoEm).toLocaleString(dateLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })]) : ''}</p>
        </div>
      </div>
    </div>`;
}

function preencherGrupo(id, pedidos, vazio) {
  const lista = document.querySelector(`#${id} > div`);
  lista.innerHTML = pedidos.length ? pedidos.map(criarCartaoPedido).join('') : `<p class="rounded-xl border border-dashed border-slate-800 px-4 py-4 text-center text-xs text-mist">${vazio}</p>`;
}

/* ==========================================================================
   Mapa de exposição: as empresas agrupadas por área, cada área em espiral.
   Cabe qualquer número de empresas; com zoom aparecem os nomes.
   Ao tocar numa empresa, aparecem à volta dela:
   - Terceiros: serviços que tratam os teus dados por conta da empresa (por exemplo, o
     Mailchimp, que lhe envia os emails). Vêm do link de cancelamento dos emails.
   - Fugas e burlas conhecidas que a envolvem (das Notícias)
   ========================================================================== */
function dominioRegistavel(host) {
  const partes = String(host || '').toLowerCase().replace(/^www\./, '').replace(/\.$/, '').split('.').filter(Boolean);
  if (partes.length < 2) return partes.join('.');
  const duplos = ['com.pt', 'org.pt', 'gov.pt', 'co.uk', 'org.uk', 'com.br', 'com.es', 'com.au', 'co.jp'];
  return partes.length >= 3 && duplos.includes(partes.slice(-2).join('.')) ? partes.slice(-3).join('.') : partes.slice(-2).join('.');
}

// Se o link de cancelamento for de outro domínio, é esse serviço que envia os emails pela empresa
function terceiroDe(empresa) {
  const link = empresa?.unsubscribe || '';
  let host = '';
  if (/^https:\/\//i.test(link)) {
    try { host = new URL(link).hostname; } catch (erro) { return null; }
  } else if (/^mailto:/i.test(link)) {
    host = link.slice(7).split('?')[0].split('@')[1] || '';
  }
  const dominio = dominioRegistavel(host);
  const proprio = dominioRegistavel(empresa.domain);
  if (!dominio.includes('.') || dominio === proprio) return null;
  // A mesma marca noutro domínio (vinted.pt e vinted.com) não é um terceiro
  if (dominio.split('.')[0] === proprio.split('.')[0]) return null;
  return { id: `t:${dominio}`, dominio, nome: TERCEIROS[dominio] || dominio };
}

// Fugas e burlas das Notícias que envolvem a empresa (as multas ficam de fora)
function incidentesDe(empresa) {
  if (!empresa?.domain) return [];
  return NOTICIAS.filter((noticia) => ['fuga', 'fraude'].includes(noticia.tipo)
    && (noticia.dominios || []).some((dominio) => empresa.domain === dominio || empresa.domain.endsWith(`.${dominio}`)));
}

function nomeDoIncidente(noticia) {
  return `${noticia.tipo === 'fuga' ? tt('Fuga') : tt('Burla')} ${noticia.data.slice(0, 4)}`;
}

function construirRede(nos) {
  const terceiros = new Map();
  const incidentes = new Map();
  const ligacoes = [];
  nos.forEach((no) => {
    const terceiro = no.empresa ? terceiroDe(no.empresa) : null;
    if (terceiro) {
      if (!terceiros.has(terceiro.id)) terceiros.set(terceiro.id, { ...terceiro, tipo: 'terceiro', ligados: [] });
      terceiros.get(terceiro.id).ligados.push(no);
      ligacoes.push({ de: no.id, para: terceiro.id, tipo: 'terceiro' });
    }
    incidentesDe(no.empresa).forEach((noticia) => {
      const id = `i:${noticia.id}`;
      if (!incidentes.has(id)) incidentes.set(id, { id, tipo: 'incidente', noticia, nome: nomeDoIncidente(noticia), ligados: [] });
      incidentes.get(id).ligados.push(no);
      ligacoes.push({ de: no.id, para: id, tipo: 'incidente' });
    });
  });
  return { empresas: nos, terceiros: [...terceiros.values()], incidentes: [...incidentes.values()], ligacoes };
}

function desenharRede(rede) {
  const r1 = (n) => Math.round(n * 10) / 10;
  const sel = selecaoMapa || {};
  const pos = new Map();
  const raios = new Map();

  // 1. Cada área é um grupo. As empresas ficam em espiral à volta do centro da área
  //    (espiral de Vogel: vizinhas sempre à mesma distância, quantas forem),
  //    as mais graves e com mais emails mais perto do centro.
  const c = REDE.PASSO / 1.8;
  const i0 = ((REDE.PASSO * 1.1) / c) ** 2;
  const ouro = Math.PI * (3 - Math.sqrt(5));
  const grupos = SECTOR_ORDER.map((chave) => ({
    chave,
    nos: rede.empresas.filter((no) => no.sector === chave).sort((a, b) => SEVERITY_ORDER.indexOf(a.gravidade) - SEVERITY_ORDER.indexOf(b.gravidade)
      || (b.empresa?.evidence?.totalRecebidos ?? 0) - (a.empresa?.evidence?.totalRecebidos ?? 0) || a.name.localeCompare(b.name))
  })).filter((g) => g.nos.length);
  grupos.forEach((g) => {
    g.pontos = g.nos.map((no, i) => {
      const r = c * Math.sqrt(i + i0);
      const a = i * ouro - Math.PI / 2;
      return { no, dx: r * Math.cos(a), dy: r * Math.sin(a) };
    });
    g.raio = c * Math.sqrt(g.nos.length - 1 + i0) + 6;
  });

  // O espaço disponível: largura real do mapa e, no computador, a altura do ecrã
  const caixa = document.getElementById('dot-map');
  const computador = window.matchMedia('(min-width: 1024px)').matches;
  const larguraPx = caixa?.clientWidth || 330;
  const proporcaoMax = computador ? Math.min(1.2, Math.max(0.3, (window.innerHeight - 230) / larguraPx)) : 1.3;
  const proporcaoMin = computador ? 0.2 : 0.8;
  const pesoX = Math.min(1.05, Math.max(0.6, proporcaoMax * 0.85));
  const letra = computador ? 12 : REDE.LETRA;

  // 2. As áreas arrumam-se lado a lado, as mais sensíveis primeiro (ao centro).
  //    Cada nova área encosta-se às que já estão, no sítio livre mais perto do centro.
  const ordem = [...grupos].sort((a, b) => SEVERITY_ORDER.indexOf(SECTORS[a.chave].gravidade) - SEVERITY_ORDER.indexOf(SECTORS[b.chave].gravidade)
    || b.nos.length - a.nos.length);
  const colocados = [];
  ordem.forEach((g) => {
    if (!colocados.length) {
      Object.assign(g, { x: 0, y: 0 });
      colocados.push(g);
      return;
    }
    let melhor = null;
    colocados.forEach((p) => {
      for (let passo = 0; passo < 48; passo++) {
        const angulo = (passo / 48) * 2 * Math.PI;
        const d = p.raio + g.raio + REDE.FOLGA;
        const x = p.x + d * Math.cos(angulo);
        const y = p.y + d * Math.sin(angulo);
        if (colocados.some((q) => Math.hypot(x - q.x, y - q.y) < q.raio + g.raio + REDE.FOLGA - 0.5)) continue;
        const custo = Math.hypot(x * pesoX, y); // no telemóvel, mais alto do que largo; no computador, mais largo
        if (!melhor || custo < melhor.custo) melhor = { x, y, custo };
      }
    });
    Object.assign(g, { x: melhor.x, y: melhor.y });
    colocados.push(g);
  });

  // 3. O desenho fica centrado em (0, 0), nem muito achatado nem muito comprido
  const limites = grupos.reduce((l, g) => ({
    x1: Math.min(l.x1, g.x - g.raio), x2: Math.max(l.x2, g.x + g.raio),
    y1: Math.min(l.y1, g.y - g.raio), y2: Math.max(l.y2, g.y + g.raio)
  }), { x1: Infinity, x2: -Infinity, y1: Infinity, y2: -Infinity });
  const cx = (limites.x1 + limites.x2) / 2;
  // Com poucas empresas, os pontos não crescem demasiado num ecrã grande
  let W = Math.max(220, larguraPx * (computador ? 0.3 : 0.6), limites.x2 - limites.x1 + 16);
  // Na vertical só sobra o espaço do nome da área (em cima) e uma folga pequena (em baixo), contados em píxeis do ecrã:
  // assim o mapa ocupa só a altura de que precisa, com qualquer zoom do browser, e o texto à volta cabe no ecrã.
  let H = 0;
  let cy = 0;
  for (let volta = 0; volta < 4; volta++) {
    const unidade = W / larguraPx;
    const cima = (letra + 10) * unidade;
    const baixo = 8 * unidade;
    cy = (limites.y1 - cima + limites.y2 + baixo) / 2;
    H = limites.y2 - limites.y1 + cima + baixo;
    if (H < W * proporcaoMin) H = W * proporcaoMin;
    if (H <= W * proporcaoMax + 0.5) break;
    W = H / proporcaoMax;
  }
  // "u" converte píxeis em unidades do desenho: os nomes e as linhas ficam sempre
  // do mesmo tamanho no ecrã, com 5 ou 500 empresas, no telemóvel ou no computador
  const u = W / larguraPx;
  grupos.forEach((g) => {
    pos.set(`s:${g.chave}`, { x: g.x - cx, y: g.y - cy });
    raios.set(`s:${g.chave}`, 2.6);
    g.pontos.forEach(({ no, dx, dy }) => {
      pos.set(no.id, { x: g.x - cx + dx, y: g.y - cy + dy, grupo: g.chave });
      raios.set(no.id, (RAIO_EMPRESA[no.gravidade] || 3.5) + (no.balde !== 'sempedido' ? 2.2 : 0));
    });
  });

  // Zoom: até as vizinhas ficarem a ~40 px; os nomes aparecem quando ficam a ~22 px
  const zoomMax = Math.max(6, (40 * u) / REDE.PASSO);
  const zoomNomes = Math.max(1.5, (22 * u) / REDE.PASSO);
  const assinatura = `${rede.empresas.length}:${grupos.length}:${Math.round(W)}`;
  if (zoomMapa.assinatura !== assinatura) zoomMapa = { k: 1, x: 0, y: 0, assinatura };

  // 4. O que se escolhe: uma empresa mostra os seus terceiros à volta dela;
  //    um terceiro mostra todas as empresas que o usam. O resto esbate-se.
  //    As fugas e burlas não entram no mapa: aparecem só no bloco da empresa.
  let acesos = null;
  const satelites = [];
  const relacoes = [];
  const direcao = (id) => {
    const p = pos.get(id);
    const centro = pos.get(`s:${p.grupo}`);
    return Math.atan2(p.y - centro.y, p.x - centro.x) || -Math.PI / 2;
  };
  if (sel.tipo === 'empresa' && pos.has(sel.chave)) {
    acesos = new Set([sel.chave]);
    const ligadas = rede.ligacoes.filter((l) => l.de === sel.chave && l.tipo === 'terceiro');
    const base = direcao(sel.chave);
    ligadas.forEach((l, i) => {
      satelites.push({ id: l.para, tipo: l.tipo, rel: { de: sel.chave, angulo: base + (i - (ligadas.length - 1) / 2) * 0.95 } });
      relacoes.push(l);
      acesos.add(l.para);
    });
  } else if (sel.tipo === 'terceiro') {
    const item = rede.terceiros.find((x) => x.id === sel.chave);
    if (item) {
      acesos = new Set([item.id, ...item.ligados.map((no) => no.id)]);
      if (item.ligados.length === 1) {
        satelites.push({ id: item.id, tipo: sel.tipo, rel: { de: item.ligados[0].id, angulo: direcao(item.ligados[0].id) } });
      } else {
        const x = item.ligados.reduce((soma, no) => soma + pos.get(no.id).x, 0) / item.ligados.length;
        const y = item.ligados.reduce((soma, no) => soma + pos.get(no.id).y, 0) / item.ligados.length;
        satelites.push({ id: item.id, tipo: sel.tipo, abs: { x, y } });
      }
      item.ligados.forEach((no) => relacoes.push({ de: no.id, para: item.id, tipo: sel.tipo }));
    }
  } else if (sel.tipo === 'setor') {
    acesos = new Set([`s:${sel.chave}`, ...rede.empresas.filter((no) => no.sector === sel.chave).map((no) => no.id)]);
  }
  satelites.forEach((s) => {
    pos.set(s.id, s.abs || { rel: s.rel });
    raios.set(s.id, 4.6);
  });
  const aceso = (id) => !acesos || acesos.has(id);

  // Com zoom, se o escolhido ficou fora do ecrã, o mapa centra-se nele
  const escolhido = sel.chave && (pos.get(sel.chave)?.rel ? pos.get(pos.get(sel.chave).rel.de) : pos.get(sel.chave));
  if (escolhido && !escolhido.rel && zoomMapa.k > 1) {
    const { k } = zoomMapa;
    if (Math.abs(escolhido.x * k + zoomMapa.x) > (W / 2) * 0.85 || Math.abs(escolhido.y * k + zoomMapa.y) > (H / 2) * 0.85) {
      const mx = (W / 2) * (k - 1);
      const my = (H / 2) * (k - 1);
      zoomMapa = { ...zoomMapa, x: Math.max(-mx, Math.min(mx, -escolhido.x * k)), y: Math.max(-my, Math.min(my, -escolhido.y * k)) };
    }
  }

  // 5. Desenho. As posições no ecrã são postas por aplicarZoom(), logo a seguir.
  const linha = (de, para, cor, largura, opacidade, tracejado) => `<line data-de="${esc(de)}" data-para="${esc(para)}" stroke="${cor}" stroke-width="${r1(largura * u)}" stroke-opacity="${opacidade}" stroke-linecap="round"${tracejado ? ` stroke-dasharray="${r1(2.5 * u)} ${r1(3 * u)}"` : ''}/>`;
  // As áreas são manchas suaves: tocar numa escolhe a área. Sem linhas ao centro: o nome da área chega.
  const fundos = grupos.map((g) => {
    const escolhida = sel.tipo === 'setor' && sel.chave === g.chave;
    const clara = aceso(`s:${g.chave}`) || (acesos && g.nos.some((no) => acesos.has(no.id)));
    return `<circle data-grupo="${g.chave}" data-raio="${r1(g.raio)}" data-action="mapa-setor" data-sector="${g.chave}" fill="#2c2330" fill-opacity="${clara ? 0.45 : 0.2}"${escolhida ? ' class="mapa-sel-area cursor-pointer"' : ' class="cursor-pointer"'}><title>${esc(SECTORS[g.chave].label)}</title></circle>`;
  }).join('');
  const linhasRel = relacoes.map((l) => linha(l.de, l.para, REDE.TERCEIRO, 1, 0.9, true)).join('');

  let ordem2 = 0;
  // Gravidade = cor, tamanho e forma (a crítica é um losango; com «Cores para daltonismo», cada uma tem a sua forma).
  // Estado do pedido = anel à volta.
  // A empresa escolhida leva um anel fino, azul, afastado do ponto.
  const folga = Math.max(1.6, 2.4 * u);
  const ponto = ({ id, r, cor, brilho, acao, titulo, anel, forma = 'circulo' }) => {
    const ligado = aceso(id);
    const entrada = animarMapa ? ` class="dot-in" style="animation-delay:${Math.min(ordem2++ * 6, 700)}ms"` : '';
    const { R, svg: corpo } = corpoDoPonto(forma, r, cor, { traco: Math.max(0.6, u), extra: ' pointer-events="none"' });
    return `<g data-no="${esc(id)}" opacity="${ligado ? 1 : 0.22}"><g${entrada}>
      ${brilho ? `<circle r="${r1(r * 2.6)}" fill="url(#${brilho})" pointer-events="none"/>` : ''}
      ${anelDoPonto(anel, R + folga, { folgaDupla: Math.max(1.4, 1.8 * u), extra: ' pointer-events="none"' })}
      ${corpo}
      ${sel.chave === id ? `<circle r="${r1(R + folga + Math.max(1.5, 2 * u))}" class="mapa-sel" pointer-events="none"/>` : ''}
      <circle ${acao} r="${r1(Math.max(R + 3, 7 * u))}" fill="transparent" class="cursor-pointer"><title>${esc(titulo)}</title></circle>
    </g></g>`;
  };
  const pontosEmpresas = grupos.flatMap((g) => g.nos).map((no) => ponto({
    id: no.id, r: RAIO_EMPRESA[no.gravidade] || 3.5, cor: SEVERITY[no.gravidade].hex, brilho: `brilho-${no.gravidade}`,
    acao: `data-action="mapa-empresa" data-id="${esc(no.id)}"`,
    titulo: `${tt('{0}: gravidade {1}', [no.name, SEVERITY[no.gravidade].label.toLowerCase()])} · ${textoDoEstado(no)}`,
    anel: anelDoNo(no), forma: formaDaGravidade(no.gravidade)
  })).join('');
  const nomeDe = (s) => rede.terceiros.find((x) => x.id === s.id);
  const pontosSatelites = satelites.map((s) => ponto({
    id: s.id, r: 4.6, cor: REDE.TERCEIRO, brilho: 'brilho-terceiro',
    acao: `data-action="mapa-terceiro" data-id="${esc(s.id)}"`, titulo: tt('{0}: terceiro', [nomeDe(s).nome])
  })).join('');

  // 6. Nomes. Os das áreas veem-se sempre; os das empresas só com zoom (ou ligadas ao que escolheste),
  //    por ordem de importância e sem taparem nada. O escolhido e os seus terceiros, sempre.
  const ordemClasse = { fixa: 0, setor: 1, ligada: 2, normal: 3 };
  const etiquetas = [
    ...satelites.map((s) => ({ id: s.id, texto: nomeDe(s).nome, cor: '#d9cdfb', classe: 'fixa', peso: 0 })),
    ...grupos.map((g) => ({ id: `s:${g.chave}`, texto: `${SECTORS[g.chave].short} · ${g.nos.length}`, cor: sel.tipo === 'setor' && sel.chave === g.chave ? '#ffffff' : '#a39ca7', classe: 'setor', setor: g.chave, peso: 0 })),
    ...grupos.flatMap((g) => g.nos).map((no, i) => ({
      id: no.id, texto: no.name, cor: '#e4e0e6', peso: i, esbatido: !aceso(no.id),
      classe: no.id === sel.chave ? 'fixa' : acesos?.has(no.id) ? 'ligada' : 'normal'
    }))
  ].map((et) => ({ ...et, texto: et.texto.length > 20 ? `${et.texto.slice(0, 19)}…` : et.texto }))
    .sort((a, b) => ordemClasse[a.classe] - ordemClasse[b.classe] || a.peso - b.peso);
  const textos = etiquetas.map((et, i) => `<text data-et="${i}" display="none" font-size="${r1(letra * u)}" font-weight="600" fill="${et.cor}"${et.esbatido ? ' opacity="0.3"' : ''}
    stroke="#19131b" stroke-width="${r1(3 * u)}" stroke-linejoin="round" paint-order="stroke"
    ${et.setor ? `pointer-events="auto" data-action="mapa-setor" data-sector="${et.setor}" class="cursor-pointer"` : 'pointer-events="none"'}>${esc(et.texto)}</text>`).join('');

  redeDesenhada = { pos, raios, W, H, u, letra, larguraPx, alturaPx: window.innerHeight, etiquetas, zoomMax, zoomNomes, grupos: new Map(grupos.map((g) => [g.chave, g.raio])) };

  const gradiente = (id, cor) => `<radialGradient id="${id}"><stop offset="0" stop-color="${cor}" stop-opacity="0.45"/><stop offset="0.45" stop-color="${cor}" stop-opacity="0.14"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>`;
  const botao = (zoom, rotulo, conteudo) => `<button data-action="mapa-zoom" data-zoom="${zoom}" type="button" aria-label="${rotulo}" title="${rotulo}"
    class="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 text-slate-200 transition hover:border-slate-500 disabled:opacity-30">${conteudo}</button>`;
  const traco = (d) => `<svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  return `<svg data-rede viewBox="${r1(-W / 2)} ${r1(-H / 2)} ${r1(W)} ${r1(H)}" class="block h-auto w-full select-none" role="group" aria-label="${tt('Mapa das empresas que têm os teus dados, por área')}">
      <defs>${SEVERITY_ORDER.map((chave) => gradiente(`brilho-${chave}`, SEVERITY[chave].hex)).join('')}${gradiente('brilho-empresa', REDE.EMPRESA)}${gradiente('brilho-terceiro', REDE.TERCEIRO)}</defs>
      <rect data-action="mapa-limpar" x="${r1(-W / 2)}" y="${r1(-H / 2)}" width="${r1(W)}" height="${r1(H)}" fill="transparent"/>
      ${fundos}${linhasRel}${pontosEmpresas}${pontosSatelites}
      <g>${textos}</g>
    </svg>
    <div class="mt-2 flex items-center justify-between gap-3">
      <p id="map-zoom-hint" class="text-[11px] leading-4 text-mist">${tt('Aproxima para veres os nomes.')}</p>
      <div class="flex shrink-0 gap-1.5">
        ${botao('menos', 'Afastar', traco('M4 8h8'))}
        ${botao('mais', 'Aproximar', traco('M4 8h8M8 4v8'))}
        ${botao('repor', tt('Ver o mapa todo'), traco('M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10'))}
      </div>
    </div>`;
}

// Põe no ecrã cada ponto, linha e nome, conforme o zoom. Corre a cada gesto (no máximo uma vez por imagem).
function aplicarZoom() {
  const caixa = document.getElementById('dot-map');
  const svg = caixa?.querySelector('svg[data-rede]');
  if (!svg || !redeDesenhada) return;
  const { pos, raios, W, H, u, letra: letraPx, etiquetas, zoomMax, zoomNomes, grupos } = redeDesenhada;
  const { k, x: tx, y: ty } = zoomMapa;
  const mx = W / 2;
  const my = H / 2;
  const r1 = (n) => Math.round(n * 10) / 10;
  // Os pontos crescem um pouco com o zoom, mas muito menos do que as distâncias
  const s = Math.min(1 + (k - 1) * 0.3, 2.2);
  // Os terceiros de uma empresa ficam a uma distância fixa dela, no ecrã
  const ecra = (id) => {
    const p = pos.get(id);
    if (p.rel) {
      const base = ecra(p.rel.de);
      const d = REDE.SATELITE * u + (raios.get(p.rel.de) || 4) * s;
      return { x: base.x + d * Math.cos(p.rel.angulo), y: base.y + d * Math.sin(p.rel.angulo), angulo: p.rel.angulo };
    }
    return { x: p.x * k + tx, y: p.y * k + ty };
  };
  const posicoes = new Map([...pos.keys()].map((id) => [id, ecra(id)]));

  svg.querySelectorAll('circle[data-grupo]').forEach((circulo) => {
    const p = posicoes.get(`s:${circulo.dataset.grupo}`);
    circulo.setAttribute('cx', r1(p.x));
    circulo.setAttribute('cy', r1(p.y));
    circulo.setAttribute('r', r1(Number(circulo.dataset.raio) * k));
  });
  svg.querySelectorAll('line[data-de]').forEach((l) => {
    const a = posicoes.get(l.dataset.de);
    const b = posicoes.get(l.dataset.para);
    l.setAttribute('x1', r1(a.x)); l.setAttribute('y1', r1(a.y));
    l.setAttribute('x2', r1(b.x)); l.setAttribute('y2', r1(b.y));
  });
  svg.querySelectorAll('g[data-no]').forEach((g) => {
    const p = posicoes.get(g.dataset.no);
    g.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)}) scale(${Math.round(s * 100) / 100})`);
  });

  // Nomes: os mais importantes primeiro; um nome que tape outro (ou um ponto) fica escondido
  const letra = letraPx * u;
  const comNomes = k >= zoomNomes;
  const toca = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
  const naMoldura = (p) => Math.abs(p.x) <= mx && Math.abs(p.y) <= my;
  const ocupadas = [];
  const pontos = [];
  posicoes.forEach((p, id) => {
    if (id.startsWith('s:') || !naMoldura(p)) return; // o centro de uma área já não tem ponto
    const r = (raios.get(id) || 3) * s + u;
    pontos.push({ id, x1: p.x - r, x2: p.x + r, y1: p.y - r, y2: p.y + r });
  });
  const textos = svg.querySelectorAll('text[data-et]');
  etiquetas.forEach((et, i) => {
    const el = textos[i];
    if (!el) return;
    const esconder = () => el.setAttribute('display', 'none');
    if (et.classe === 'normal' && !comNomes) return esconder();
    const p = posicoes.get(et.id);
    const largura = et.texto.length * letra * 0.56;
    const caixaDe = (x1, y) => ({ x1: x1 - u, x2: x1 + largura + u, y1: y - letra * 0.8, y2: y + 2 * u });
    const dentro = (c) => c.x1 >= -mx && c.x2 <= mx && c.y1 >= -my && c.y2 <= my;
    let lugares;
    if (et.classe === 'setor') {
      // O nome da área fica por cima do grupo, encostado para dentro da moldura
      const y = p.y - (grupos.get(et.setor) || 10) * k - 3 * u;
      const x1 = Math.max(-mx + 2 * u, Math.min(mx - 2 * u - largura, p.x - largura / 2));
      lugares = [{ x: x1 + largura / 2, y, ancora: 'middle', caixa: caixaDe(x1, y) }];
    } else {
      if (!naMoldura(p) && et.classe !== 'fixa') return esconder();
      const r = (raios.get(et.id) || 3) * s;
      // Tenta: para fora do grupo (ou do lado com mais espaço), do outro lado, por cima e por baixo
      const fora = p.angulo !== undefined ? (Math.cos(p.angulo) >= 0 ? 'start' : 'end') : (p.x > 0 ? 'end' : 'start');
      lugares = [fora, fora === 'end' ? 'start' : 'end', 'cima', 'baixo'].map((lado) => {
        const lateral = lado === 'start' || lado === 'end';
        const y = lateral ? p.y + letra * 0.35 : lado === 'cima' ? p.y - r - 3 * u : p.y + r + letra + 2 * u;
        const x1 = lado === 'start' ? p.x + r + 3 * u : lado === 'end' ? p.x - r - 3 * u - largura
          : Math.max(-mx + 2 * u, Math.min(mx - 2 * u - largura, p.x - largura / 2));
        const ancora = lateral ? lado : 'middle';
        return { x: ancora === 'start' ? x1 : ancora === 'end' ? x1 + largura : x1 + largura / 2, y, ancora, caixa: caixaDe(x1, y) };
      });
    }
    const livre = (c) => !ocupadas.some((o) => toca(c, o)) && (et.classe !== 'normal' || !pontos.some((o) => o.id !== et.id && toca(c, o)));
    const lugar = et.classe === 'fixa'
      ? lugares.find((l) => dentro(l.caixa) && livre(l.caixa)) || lugares.find((l) => dentro(l.caixa)) || lugares[0]
      : lugares.find((l) => dentro(l.caixa) && livre(l.caixa));
    if (!lugar) return esconder();
    ocupadas.push(lugar.caixa);
    el.removeAttribute('display');
    el.setAttribute('x', r1(lugar.x));
    el.setAttribute('y', r1(lugar.y));
    el.setAttribute('text-anchor', lugar.ancora);
    return null;
  });

  // Sem zoom, um dedo faz scroll à página; com zoom, arrasta o mapa
  caixa.style.touchAction = k > 1 ? 'none' : 'pan-y';
  const dica = document.getElementById('map-zoom-hint');
  if (dica) dica.textContent = comNomes ? tt('Arrasta para percorrer o mapa.') : tt('Aproxima para veres os nomes.');
  caixa.querySelector('[data-zoom="menos"]')?.toggleAttribute('disabled', k <= 1);
  caixa.querySelector('[data-zoom="repor"]')?.toggleAttribute('disabled', k <= 1);
  caixa.querySelector('[data-zoom="mais"]')?.toggleAttribute('disabled', k >= zoomMax - 0.01);
}

function pedirZoom() {
  if (!pedidoDeZoom) pedidoDeZoom = requestAnimationFrame(() => { pedidoDeZoom = 0; aplicarZoom(); });
}

// O mapa nunca sai da moldura: com zoom k, pode deslocar-se no máximo metade × (k − 1) para cada lado
function limitarZoom(k, x, y) {
  const { W = 0, H = 0, zoomMax = 6 } = redeDesenhada || {};
  const kk = Math.min(zoomMax, Math.max(1, k));
  const mx = (W / 2) * (kk - 1);
  const my = (H / 2) * (kk - 1);
  return { ...zoomMapa, k: kk, x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
}

// Zoom à volta de um ponto do desenho (px, py): esse ponto fica no mesmo sítio do ecrã
function zoomEm(k, px = 0, py = 0) {
  const z = zoomMapa;
  const novo = Math.min(redeDesenhada?.zoomMax || 6, Math.max(1, k));
  return limitarZoom(novo, px - ((px - z.x) / z.k) * novo, py - ((py - z.y) / z.k) * novo);
}

// Os botões mudam o zoom com uma pequena animação
function animarZoomPara(alvo) {
  cancelAnimationFrame(animacaoDeZoom);
  const inicio = { ...zoomMapa };
  const t0 = performance.now();
  const passo = (agora) => {
    const t = Math.min(1, (agora - t0) / 220);
    const e = 1 - (1 - t) ** 3;
    zoomMapa = {
      ...zoomMapa,
      k: Math.exp(Math.log(inicio.k) + (Math.log(alvo.k) - Math.log(inicio.k)) * e),
      x: inicio.x + (alvo.x - inicio.x) * e,
      y: inicio.y + (alvo.y - inicio.y) * e
    };
    aplicarZoom();
    if (t < 1) animacaoDeZoom = requestAnimationFrame(passo);
  };
  animacaoDeZoom = requestAnimationFrame(passo);
}

function botaoDeZoom(tipo) {
  // Com um ponto escolhido, aproxima à volta dele; sem nada escolhido, à volta do centro do ecrã
  const p = selecaoMapa?.chave && redeDesenhada?.pos.get(selecaoMapa.chave);
  const escolhido = p?.rel ? redeDesenhada.pos.get(p.rel.de) : p;
  const px = escolhido ? escolhido.x * zoomMapa.k + zoomMapa.x : 0;
  const py = escolhido ? escolhido.y * zoomMapa.k + zoomMapa.y : 0;
  if (tipo === 'mais') animarZoomPara(zoomEm(zoomMapa.k * 1.8, px, py));
  else if (tipo === 'menos') animarZoomPara(zoomEm(zoomMapa.k / 1.8, px, py));
  else animarZoomPara({ k: 1, x: 0, y: 0 });
}

// Gestos no mapa: dois dedos para aproximar, um dedo (ou o rato) para arrastar quando há zoom,
// e Ctrl + roda (ou o gesto de pinça do trackpad) no computador.
function ligarZoomDoMapa() {
  const caixa = document.getElementById('dot-map');
  if (!caixa) return;
  const dedos = new Map();
  let gesto = null;
  let arrastou = false;
  const noDesenho = (clientX, clientY) => {
    const m = caixa.querySelector('svg[data-rede]')?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const comecar = () => {
    const v = [...dedos.values()];
    gesto = {
      zoom: { ...zoomMapa },
      inicio: new Map(dedos),
      dist: v.length >= 2 ? Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) : 0,
      meio: v.length >= 2 ? { x: (v[0].x + v[1].x) / 2, y: (v[0].y + v[1].y) / 2 } : null
    };
  };

  caixa.addEventListener('pointerdown', (evento) => {
    if (!caixa.querySelector('svg[data-rede]') || evento.target.closest('button')) return;
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    dedos.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });
    if (dedos.size === 1) arrastou = false;
    comecar();
  });
  caixa.addEventListener('pointermove', (evento) => {
    if (!gesto || !dedos.has(evento.pointerId)) return;
    dedos.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });
    if (dedos.size >= 2 && gesto.dist) {
      const v = [...dedos.values()];
      const dist = Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y);
      const meio = { x: (v[0].x + v[1].x) / 2, y: (v[0].y + v[1].y) / 2 };
      const a = noDesenho(gesto.meio.x, gesto.meio.y);
      const b = noDesenho(meio.x, meio.y);
      const z = gesto.zoom;
      const k = Math.min(redeDesenhada?.zoomMax || 6, Math.max(1, z.k * (dist / gesto.dist)));
      zoomMapa = limitarZoom(k, b.x - ((a.x - z.x) / z.k) * k, b.y - ((a.y - z.y) / z.k) * k);
      arrastou = true;
      pedirZoom();
      return;
    }
    const inicio = gesto.inicio.get(evento.pointerId);
    if (!inicio || gesto.zoom.k <= 1) return;
    if (!arrastou && Math.hypot(evento.clientX - inicio.x, evento.clientY - inicio.y) < 6) return;
    if (!arrastou) {
      arrastou = true;
      caixa.setPointerCapture?.(evento.pointerId);
    }
    const a = noDesenho(inicio.x, inicio.y);
    const b = noDesenho(evento.clientX, evento.clientY);
    zoomMapa = limitarZoom(gesto.zoom.k, gesto.zoom.x + (b.x - a.x), gesto.zoom.y + (b.y - a.y));
    pedirZoom();
  });
  const largar = (evento) => {
    if (!dedos.delete(evento.pointerId)) return;
    if (dedos.size) comecar();
    else gesto = null;
  };
  caixa.addEventListener('pointerup', largar);
  caixa.addEventListener('pointercancel', largar);
  // Depois de arrastar ou aproximar, o toque não escolhe nenhum ponto
  caixa.addEventListener('click', (evento) => {
    if (!arrastou) return;
    arrastou = false;
    evento.stopPropagation();
    evento.preventDefault();
  }, true);
  caixa.addEventListener('wheel', (evento) => {
    if (!evento.ctrlKey && !evento.metaKey) return;
    evento.preventDefault();
    const p = noDesenho(evento.clientX, evento.clientY);
    zoomMapa = zoomEm(zoomMapa.k * Math.exp(-evento.deltaY * 0.01), p.x, p.y);
    pedirZoom();
  }, { passive: false });
}

/* --------------------------------------------------------------------------
   Como se lê o mapa (a legenda e o desenho usam as mesmas peças):
   - Cor, tamanho e forma = gravidade (a crítica é um losango vermelho, maior)
   - Anel à volta = estado do pedido; sem anel = ainda sem pedido
   - Contorno azul fino = o que escolheste
   -------------------------------------------------------------------------- */
const ANEIS = {
  confirmar: { classe: 'mapa-anel', tracejado: true },           // pedido pendente: falta confirmar o envio
  espera: { classe: 'mapa-anel' },                               // pedido enviado: à espera de resposta
  atraso: { classe: 'mapa-anel mapa-anel-atraso', grosso: true }, // o prazo passou sem resposta (mais grosso com o modo)
  respondeu: { classe: 'mapa-anel mapa-anel-ok', duplo: true }     // a empresa já respondeu (duplo com o modo)
};

// Em que estado está o pedido de uma empresa (ou '' se ainda não há pedido)
function estadoDoNo(no) {
  if (!no.ultimo || no.balde === 'sempedido') return '';
  if (no.ultimo.status === 'awaiting_confirmation') return 'confirmar';
  if (no.ultimo.status === 'reply_received') return 'respondeu';
  if (no.balde === 'atraso') return 'atraso';
  if (no.balde === 'espera') return 'espera';
  return 'respondeu';
}

function anelDoNo(no) {
  return ANEIS[estadoDoNo(no)] || null;
}

function textoDoEstado(no) {
  return {
    confirmar: tt('pedido pendente: falta confirmares o envio'),
    espera: tt('pedido enviado: à espera de resposta'),
    atraso: tt('sem resposta no prazo'),
    respondeu: tt('já respondeu ao pedido'),
    '': tt('ainda sem pedido')
  }[estadoDoNo(no)];
}

// Um ponto do mapa em ponto pequeno (legenda, listas): mesma cor, forma e anel que no desenho
function marcaDoMapa({ gravidade = 'media', anel = null, escolhida = false, tamanho = 22, neutra = false } = {}) {
  const r = (RAIO_EMPRESA[gravidade] || 3.5) * 1.25;
  const cor = neutra ? '#807785' : SEVERITY[gravidade].hex; // neutra: só interessa o anel, não a gravidade
  const { R, svg: corpo } = corpoDoPonto(neutra ? 'circulo' : formaDaGravidade(gravidade), r, cor);
  return `<svg viewBox="-11 -11 22 22" width="${tamanho}" height="${tamanho}" aria-hidden="true" class="shrink-0 overflow-visible">
    ${anelDoPonto(anel, R + 2.6, { tracejado: '2.6 2.2', folgaDupla: 1.9 })}${corpo}
    ${escolhida ? `<circle r="${R + 5}" class="mapa-sel"/>` : ''}
  </svg>`;
}

function legendaDaRede(rede) {
  const nos = rede.empresas;
  const areas = new Set(nos.map((no) => no.sector)).size;
  const comPedido = nos.filter((no) => estadoDoNo(no)).length;
  const contagem = (n) => `<span class="ml-auto shrink-0 pl-2 font-display text-sm font-semibold ${n ? 'text-white' : 'text-slate-600'}">${n}</span>`;
  const porGravidade = SEVERITY_ORDER.map((chave) => ({ chave, n: nos.filter((no) => no.gravidade === chave).length }));
  const estados = [
    { chave: 'confirmar', titulo: tt('Pedido pendente'), texto: tt('Abriste o email, mas ainda não confirmaste o envio.') },
    { chave: 'espera', titulo: tt('Pedido enviado'), texto: tt('À espera de resposta: a empresa tem 30 dias.') },
    { chave: 'atraso', titulo: tt('Sem resposta'), texto: tt('O prazo de 30 dias já passou.') },
    { chave: 'respondeu', titulo: tt('Respondeu'), texto: tt('A empresa respondeu: visto no Gmail ou indicado por ti.') }
  ].map((item) => ({ ...item, n: nos.filter((no) => estadoDoNo(no) === item.chave).length }));
  const semPedido = nos.length - comPedido;
  const gravidades = {
    critica: tt('Crítica: muito grave'), alta: tt('Alta'), media: tt('Média'), baixa: tt('Baixa')
  };
  return `
    <p class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
      <span><span class="font-semibold text-white">${nos.length}</span> ${plural(nos.length, tt('empresa'), tt('empresas'))} ${tt('em')} <span class="font-semibold text-white">${areas}</span> ${plural(areas, tt('área'), tt('áreas'))}</span>
      <span><span class="font-semibold text-white">${comPedido}</span> ${tt('com pedido')}</span>
    </p>
    <details class="mt-3 rounded-2xl border border-slate-800"${legendaAberta ? ' open' : ''}>
      <summary class="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-100">
        ${tt('Como ler o mapa')}
        <svg viewBox="0 0 16 16" class="legenda-seta h-4 w-4 shrink-0 text-slate-500 transition" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
      </summary>
      <div class="grid gap-5 border-t border-slate-800 px-4 pb-4 pt-3 sm:grid-cols-2">
        <section>
          <h3 class="text-xs font-bold text-slate-200">${tt('Cor, tamanho e forma: gravidade')}</h3>
          <p class="mt-1 text-[11px] leading-4 text-mist">${modoDaltonismo()
            ? tt('Quão grave seria se os dados desta empresa se perdessem. Laranja e maior = mais grave; azul e menor = menos grave. Cada gravidade tem a sua forma.')
            : tt('Quão grave seria se os dados desta empresa se perdessem. Mais vermelho e maior = mais grave.')}</p>
          <ul class="mt-2 flex flex-col">
            ${porGravidade.map(({ chave, n }) => `<li class="flex items-center gap-2.5 py-1 text-xs text-slate-300">${marcaDoMapa({ gravidade: chave })}<span>${gravidades[chave]}</span>${contagem(n)}</li>`).join('')}
          </ul>
        </section>
        <section>
          <h3 class="text-xs font-bold text-slate-200">${tt('Anel à volta: estado do pedido')}</h3>
          <p class="mt-1 text-[11px] leading-4 text-mist">${modoDaltonismo()
            ? tt('Sem anel, ainda não pediste nada a essa empresa. Tracejado: pendente. Grosso: sem resposta. Duplo: respondeu.')
            : tt('Sem anel, ainda não pediste nada a essa empresa.')}</p>
          <ul class="mt-2 flex flex-col">
            ${estados.map(({ chave, titulo, texto, n }) => `<li class="flex items-center gap-2.5 py-1 text-xs text-slate-300">${marcaDoMapa({ gravidade: 'baixa', anel: ANEIS[chave], neutra: true })}<span class="min-w-0"><span class="block font-semibold text-slate-100">${titulo}</span><span class="block text-[11px] leading-4 text-mist">${texto}</span></span>${contagem(n)}</li>`).join('')}
            <li class="flex items-center gap-2.5 py-1 text-xs text-slate-300">${marcaDoMapa({ gravidade: 'baixa', neutra: true })}<span class="font-semibold text-slate-100">${tt('Ainda sem pedido')}</span>${contagem(semPedido)}</li>
          </ul>
        </section>
        <p class="flex items-center gap-2.5 text-[11px] leading-4 text-mist sm:col-span-2">
          ${marcaDoMapa({ gravidade: 'baixa', escolhida: true, neutra: true })}
          <span>${modoDaltonismo()
            ? tt('Contorno azul fino: a empresa ou a área que escolheste. Os pontos cinzentos são serviços que enviam emails em nome de uma empresa (aparecem quando a escolhes).')
            : tt('Contorno azul fino: a empresa ou a área que escolheste. Os pontos lilás são serviços que enviam emails em nome de uma empresa (aparecem quando a escolhes).')}</span>
        </p>
        <p class="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-800 pt-3 text-[11px] leading-4 text-mist sm:col-span-2">
          <span>${modoDaltonismo() ? tt('Cores para daltonismo ligadas.') : tt('Custa-te distinguir as cores?')}</span>
          <button data-action="alternar-daltonismo" type="button" aria-pressed="${modoDaltonismo()}" class="font-semibold text-slate-200 underline decoration-slate-600 underline-offset-4 hover:decoration-lime">${modoDaltonismo() ? tt('Voltar às cores normais') : tt('Usar cores para daltonismo')}</button>
        </p>
      </div>
    </details>`;
}

// Todas as empresas da análise, mais as que têm pedidos mas já não estão na lista.
function nosDoMapa() {
  const comPedidos = new Map(empresasComPedidos().map((item) => [item.id, item]));
  const nos = visiveis().map((empresa) => {
    const item = comPedidos.get(empresa.id);
    comPedidos.delete(empresa.id);
    const gravidade = gravidadeDe(empresa);
    return {
      id: empresa.id, name: empresa.name, sector: empresa.sector || 'outros', balde: item?.balde || 'sempedido',
      ultimo: item?.ultimo || null, empresa, gravidade: gravidade.chave, motivo: gravidade.motivo
    };
  });
  comPedidos.forEach((item) => {
    const empresa = obterEmpresa(item.id) || null;
    const gravidade = gravidadeDe(empresa || { sector: item.sector || 'outros' });
    nos.push({ ...item, sector: item.sector || 'outros', empresa, gravidade: gravidade.chave, motivo: gravidade.motivo });
  });
  return nos;
}

function detalheDoMapa(nos, rede) {
  const sel = selecaoMapa;
  const fechar = `<button data-action="mapa-limpar" type="button" class="shrink-0 text-xs font-semibold text-slate-400">${tt('Fechar')}</button>`;
 
  const cabecalho = (marca, titulo, subtitulo) => `
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="flex items-center gap-2 font-semibold">${marca}${titulo}</p>
        ${subtitulo ? `<p class="mt-0.5 text-xs text-mist">${subtitulo}</p>` : ''}
      </div>
      ${sel ? fechar : ''}
    </div>`;
  const bola = (cor) => `<span class="h-2.5 w-2.5 shrink-0 rounded-full" style="background:${cor};box-shadow:0 0 8px ${cor}"></span>`;
  const porque = (chave, texto) => `
    <div class="mt-3 flex gap-2.5 rounded-xl bg-ink/60 px-3 py-2.5 text-xs leading-5 text-slate-300">
      <span class="mt-1">${iconeGravidade(chave)}</span>
      <p><span class="font-semibold text-white">${tt('Gravidade {0}.', [SEVERITY[chave].label.toLowerCase()])}</span> ${esc(texto)}</p>
    </div>`;
  const ordenar = (lista) => [...lista].sort((a, b) => SEVERITY_ORDER.indexOf(a.gravidade) - SEVERITY_ORDER.indexOf(b.gravidade)
    || MAP_ORDER.indexOf(a.balde) - MAP_ORDER.indexOf(b.balde) || a.name.localeCompare(b.name));
  const linhas = (lista, mostrarArea) => `<div class="mt-2">${ordenar(lista).map((no) => linhaDoMapa(no, mostrarArea)).join('')}</div>`;
  const contar = (n) => `${n} ${plural(n, tt('empresa'), tt('empresas'))}`;
  const nomes = (lista) => {
    const n = lista.map((no) => no.name);
    return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}` : n[0];
  
  };

  // Nada escolhido: uma frase e as três empresas mais graves
  if (!sel) {
    const primeiras = ordenar(nos).slice(0, 3);
    return `<p class="text-sm text-slate-300"><span class="lg:hidden">${tt('Toca')}</span><span class="hidden lg:inline">${tt('Clica')}</span> ${tt('num ponto ou numa área para veres o que podes fazer.')}</p>
      ${primeiras.length ? `<p class="mt-3 text-xs font-semibold text-slate-400">${tt('Começa pelas mais graves')}</p>${linhas(primeiras, true)}` : ''}
      ${nos.length >= 2 ? `<button data-action="lote" data-onde="mapa" type="button" class="mt-3 text-xs font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4">${tt('Pedir o mesmo a várias empresas de uma vez')}</button>` : ''}`;
  }

  if (sel.tipo === 'terceiro') {
    const t = rede.terceiros.find((item) => item.id === sel.chave);
    const uma = t.ligados.length === 1;
    return `${cabecalho(bola(REDE.TERCEIRO), esc(t.nome), `${tt('Terceiro')} · ${esc(t.dominio)}`)}
      <p class="mt-3 text-sm leading-5 text-slate-300">${esc(nomes(t.ligados))} ${uma ? tt('usa') : tt('usam')} ${tt('o')} ${esc(t.nome)} ${tt('para te enviar emails. O')} ${esc(t.nome)} ${tt('recebe o teu endereço em nome')} ${uma ? tt('dela') : tt('delas')} ${tt('e pode registar quando abres as mensagens.')}</p>
      <p class="mt-2 text-xs leading-5 text-mist">${tt('Não comprou os teus dados: trabalha por conta')} ${uma ? tt('da empresa') : tt('das empresas')}${tt('. Se pedires o apagamento,')} ${uma ? tt('ela tem') : tt('elas têm')} ${tt('de avisar o')} ${esc(t.nome)} ${tt('(artigo 19.º do RGPD).')}</p>
      ${linhas(t.ligados, true)}`;
  }

  if (sel.tipo === 'setor') {
    const setor = SECTORS[sel.chave];
    const daArea = nos.filter((no) => no.sector === sel.chave);
    return `${cabecalho(`<span class="text-slate-300">${icone(sel.chave, 'h-5 w-5')}</span>`, esc(setor.label), contar(daArea.length))}
      ${porque(setor.gravidade, setor.porque)}
      ${linhas(daArea, false)}`;
  }

  // Uma empresa
  const no = nos.find((item) => item.id === sel.chave);
  const setor = SECTORS[no.sector] || SECTORS.outros;
  const ev = no.empresa?.evidence;
  const pedidosDaEmpresa = pedidosDaContaSelecionada()
    .filter((pedido) => pedido.companyId === no.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const historico = pedidosDaEmpresa.map((pedido) => `
    <div class="flex items-center justify-between gap-3 border-b border-slate-800 py-2 last:border-b-0">
      <span class="text-xs text-slate-300">${esc(RIGHTS[pedido.right].short)}: ${esc(descreverPedido(pedido))}</span>
      <button data-action="ver-pedido" data-id="${esc(pedido.id)}" type="button" class="shrink-0 text-[11px] font-bold text-lime">${tt('Ver pedido')}</button>
    </div>`).join('');
  const semContacto = !no.empresa?.dpo_email;
  // Com quem partilha e onde já houve problemas, só se houver
  const terceiro = no.empresa ? terceiroDe(no.empresa) : null;
  const incidentes = incidentesDe(no.empresa);
  const ligacoes = terceiro || incidentes.length ? `
    <p class="mt-4 text-xs font-semibold text-slate-400">${terceiro && incidentes.length ? tt('Terceiros e fugas') : terceiro ? tt('Terceiros') : tt('Fugas conhecidas')}</p>
    <div class="mt-2 flex flex-col gap-1.5">
      ${terceiro ? `<button data-action="mapa-terceiro" data-id="${esc(terceiro.id)}" type="button" class="flex items-center gap-2 text-left text-xs text-slate-300">${bola(REDE.TERCEIRO)}${tt('Usa o')} ${esc(terceiro.nome)} ${tt('para te enviar emails')}</button>` : ''}
      ${incidentes.map((n) => `<p class="flex items-center gap-2 text-xs text-slate-300"><span class="text-slate-400">${icone('alerta', 'h-3.5 w-3.5')}</span>${n.tipo === 'fuga' ? tt('Teve uma fuga de dados') : tt('Foi usada numa burla')} ${tt('em')} ${n.data.slice(0, 4)} · <a href="${esc(n.fonte.url)}" target="_blank" rel="noopener noreferrer" data-action="abrir-fonte" data-id="${esc(n.id)}" class="text-slate-400 underline underline-offset-2">${tt('notícia')}</a></p>`).join('')}
    </div>` : '';
  // Os quatro direitos: cada um mostra se já há um pedido aberto
  const direitos = no.empresa ? `
    <p class="mt-4 text-xs font-semibold text-slate-400">${tt('O que podes pedir')}</p>
    <div class="mt-2 grid grid-cols-2 gap-2">
      ${DIREITOS_NO_MAPA.map(({ right, titulo, frase }) => {
        const aberto = pedidosDaEmpresa.find((pedido) => pedido.right === right && pedido.status !== 'closed');
        return `<button data-action="pedido" data-id="${esc(no.id)}" data-right="${right}" type="button" ${semContacto ? 'disabled' : ''}
          class="flex flex-col rounded-xl border p-3 text-left transition ${aberto ? 'border-lime/40 bg-lime/5' : 'border-slate-800 bg-ink/60 hover:border-slate-600'} ${semContacto ? 'opacity-40' : ''}">
          <span class="text-sm font-semibold">${titulo}</span>
          <span class="mt-1 text-[11px] leading-4 text-mist">${frase}</span>
          ${aberto ? `<span class="mt-2 text-[10px] font-bold text-lime">${esc(descreverPedido(aberto))}</span>` : ''}
        </button>`;
      }).join('')}
    </div>` : '';
  const situacao = textoDoEstado(no);
  return `${cabecalho(marcaDoMapa({ gravidade: no.gravidade, anel: anelDoNo(no), tamanho: 24 }), esc(no.name), `${esc(setor.label)}${ev ? tt(' · ≈ {0} emails', [ev.totalRecebidos ?? ev.count]) : ''}`)}
    <p class="mt-3 flex items-center gap-2 rounded-xl border border-slate-800 px-3 py-2 text-xs font-semibold text-slate-200">${marcaDoMapa({ gravidade: 'baixa', neutra: true, anel: anelDoNo(no), tamanho: 18 })}<span>${esc(situacao.charAt(0).toUpperCase() + situacao.slice(1))}</span></p>
    ${porque(no.gravidade, no.motivo)}
    ${ligacoes}
    ${direitos}
    ${no.empresa?.dpo_email ? `<p class="mt-2 truncate text-[11px] text-slate-500">${no.empresa.contactExample ? tt('Contacto por verificar') : tt('Contacto')}: ${esc(no.empresa.dpo_email)}</p>` : ''}
    ${historico ? `<p class="mt-4 text-xs font-semibold text-slate-400">${tt('Os teus pedidos')}</p><div class="mt-1">${historico}</div>` : ''}`;
}

function linhaDoMapa(no, mostrarArea) {
  const setor = SECTORS[no.sector] || SECTORS.outros;
  const semContacto = !no.empresa?.dpo_email;
  const texto = no.ultimo
    ? `${RIGHTS[no.ultimo.right].short}: ${descreverPedido(no.ultimo)}`
    : semContacto ? tt('Ainda sem pedido · contacto por verificar') : tt('Ainda sem pedido');
  let acao = '';
  if (no.ultimo) {
    acao = `<button data-action="ver-pedido" data-id="${esc(no.ultimo.id)}" type="button" class="shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-[11px] font-bold text-slate-200">${tt('Ver pedido')}</button>`;
  } else if (no.empresa && !semContacto) {
    acao = `<button data-action="mapa-empresa" data-id="${esc(no.id)}" type="button" class="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-ink">${tt('Ver opções')}</button>`;
  }
  return `<div class="flex items-center gap-3 border-b border-slate-800 py-2.5 last:border-b-0">
    ${marcaDoMapa({ gravidade: no.gravidade, anel: anelDoNo(no), tamanho: 20 })}
    <button data-action="mapa-empresa" data-id="${esc(no.id)}" type="button" class="min-w-0 flex-1 text-left">
      <span class="flex items-center gap-1.5 truncate text-sm font-semibold">${esc(no.name)}${mostrarArea ? `<span class="text-slate-500" title="${esc(setor.label)}">${icone(no.sector, 'h-3.5 w-3.5')}</span>` : ''}</span>
      <span class="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-mist">${iconeGravidade(no.gravidade, 8)}<span>${SEVERITY[no.gravidade].label}</span><span>·</span><span class="truncate">${esc(texto)}</span></span>
    </button>
    ${acao}
  </div>`;
}

function alternarSelecao(tipo, chave) {
  const igual = selecaoMapa && selecaoMapa.tipo === tipo && selecaoMapa.chave === chave;
  selecaoMapa = igual ? null : { tipo, chave };
  renderMapa();
  if (selecaoMapa) document.getElementById('map-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function mostrarPedido(pedidoId) {
  const cartao = document.getElementById(`pedido-${pedidoId}`);
  if (!cartao) return;
  cartao.scrollIntoView({ behavior: 'smooth', block: 'center' });
  cartao.classList.add('ring-2', 'ring-lime');
  setTimeout(() => cartao.classList.remove('ring-2', 'ring-lime'), 1800);
}

function plural(n, um, varios) {
  return n === 1 ? um : varios;
}

function criarCartaoPedido(pedido) {
  const direito = RIGHTS[pedido.right];
  const balde = baldeDoPedido(pedido);
  const setor = SECTORS[pedido.companySector] || SECTORS.outros;
  const prazo = pedido.dueDate ? diasAte(pedido.dueDate) : null;
  let linhaPrazo = '';
  if (pedido.status === 'sent' && prazo !== null && !pedido.devolvidoEm) {
    linhaPrazo = prazo >= 0
      ? `<span class="text-slate-300">${tt('Prazo:')} ${formatarData(pedido.dueDate)} · ${prazo === 0 ? tt('termina hoje') : tt('faltam {0} {1}', [prazo, prazo === 1 ? tt('dia') : tt('dias')])}</span>`
      : `<span class="font-semibold text-orange-300">${tt('Prazo terminou a {0} · há {1} {2}', [formatarData(pedido.dueDate), -prazo, prazo === -1 ? tt('dia') : tt('dias')])}</span>`;
  }

  const acoes = [];
  if (pedido.status === 'awaiting_confirmation') {
    acoes.push(botao('confirmar-envio', pedido.id, tt('Sim, enviei'), 'primary'), botao('nao-enviado', pedido.id, tt('Ainda não'), 'secondary'));
  } else if (pedido.status === 'sent' && pedido.devolvidoEm) {
    acoes.push(botao('enviar-novamente', pedido.id, tt('Corrigir o endereço e enviar'), 'primary'));
  } else if (pedido.status === 'sent') {
    acoes.push(botao('resposta', pedido.id, tt('Registar resposta'), 'primary'));
    if (prazo !== null && prazo < 0) {
      acoes.push(botao('insistir', pedido.id, pedido.followUpAt ? tt('Insistir de novo') : tt('Enviar insistência'), 'secondary'), botao('sem-resposta', pedido.id, tt('Marcar sem resposta'), 'ghost'));
    }
  } else if (pedido.status === 'reply_received' && pedido.holdsData === null) {
    acoes.push(botao('resposta', pedido.id, tt('Registar o resultado'), 'primary'));
  } else if (pedido.outcome === 'replied') {
    if (pedido.sugestao && OUTCOMES[pedido.sugestao]) {
      acoes.push(`<button data-action="confirmar-sugestao" data-id="${esc(pedido.id)}" type="button" class="rounded-lg bg-white px-3 py-2 text-xs font-bold text-ink">${tt('Confirmar: {0}', [esc(OUTCOMES[pedido.sugestao].label)])}</button>`,
        botao('resposta', pedido.id, tt('Outro resultado'), 'secondary'));
    } else {
      acoes.push(botao('resposta', pedido.id, tt('Indicar o resultado'), 'secondary'));
    }
    acoes.push(botao('reabrir-pedido', pedido.id, tt('Ainda não está resolvido'), 'ghost'));
  }
  if (pedido.gmailThreadId && (pedido.respostaVistaEm || pedido.recebidoEm || pedido.devolvidoEm || pedido.informacaoPedidaEm)) {
    acoes.push(`<a href="${esc(urlDaConversa(pedido))}" target="_blank" rel="noopener" class="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200">${tt('Abrir no Gmail')}</a>`);
  }
  if (balde === 'confirmado' && pedido.right !== 'erasure' && obterEmpresa(pedido.companyId)) {
    acoes.push(`<button data-action="pedido" data-id="${esc(pedido.companyId)}" data-right="erasure" data-account="${esc(pedido.contaEmail || '')}" type="button" class="rounded-lg bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200">${tt('Pedir apagamento')}</button>`);
  }

  const resultado = pedido.outcome ? `<span class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${balde === 'confirmado' ? 'bg-rose-400/10 text-rose-200' : balde === 'atraso' ? 'bg-orange-400/10 text-orange-200' : 'bg-lime/10 text-lime'}">${esc(OUTCOMES[pedido.outcome].badge)}</span>` : '';

  return `<article id="pedido-${esc(pedido.id)}" class="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 transition">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="flex items-center gap-2 font-semibold"><span class="h-2 w-2 shrink-0 rounded-full ${balde ? BUCKETS[balde].dot : 'bg-slate-500'}"></span>${esc(pedido.companyName)} <span class="text-slate-500" title="${esc(setor.label)}">${icone(pedido.companySector || 'outros', 'h-3.5 w-3.5')}</span></p>
        <p class="mt-0.5 text-xs text-mist">${esc(direito.short)} · ${esc(direito.article)}</p>
      </div>
      ${resultado || (['sent', 'awaiting_confirmation'].includes(pedido.status) && pedido.email && !pedido.devolvidoEm ? `<button data-action="enviar-novamente" data-id="${esc(pedido.id)}" type="button" class="shrink-0 rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-slate-500">${tt('Enviar novamente')}</button>` : '')}
    </div>
    <div class="mt-3 flex flex-col gap-1 text-[11px] text-mist">
      <span>${esc(rotuloDoEstado(pedido))}</span>
      ${pedido.sentAt ? `<span>${tt('Enviado a')} ${formatarData(pedido.sentAt)}${pedido.followUpAt ? tt(' · insistência a {0}', [formatarData(pedido.followUpAt)]) : ''}</span>` : ''}
      ${linhaPrazo}
      ${pedido.replyAt && pedido.outcome !== 'no_reply' ? `<span>${tt('Resposta a')} ${formatarData(pedido.replyAt)}${pedido.respostaVistaEm ? ` · ${tt('vista no Gmail')}` : ''}</span>` : ''}
      ${pedido.status === 'sent' && pedido.recebidoEm ? `<span class="text-slate-300">${tt('A empresa confirmou a receção a {0} (resposta automática). O prazo continua a contar.', [formatarData(pedido.recebidoEm)])}</span>` : ''}
      ${pedido.status === 'sent' && pedido.devolvidoEm ? `<span class="font-semibold text-rose-200">${tt('O Gmail devolveu este pedido a {0}: o endereço {1} pode estar errado. Confirma-o na política de privacidade da empresa e envia de novo.', [formatarData(pedido.devolvidoEm), esc(pedido.email || '')])}</span>` : ''}
      ${pedido.outcome === 'replied' && pedido.sugestao && OUTCOMES[pedido.sugestao] ? `<span class="text-slate-300">${tt('Concluído porque a empresa respondeu. Pelo início da resposta, parece que: {0}. Confirma ou corrige.', [`<strong class="text-slate-100">${esc(OUTCOMES[pedido.sugestao].label)}</strong>`])}</span>` : ''}
      ${pedido.outcome === 'replied' && !pedido.sugestao ? `<span class="text-slate-300">${tt('Concluído porque a empresa respondeu. Se quiseres, indica o que respondeu; se só te pediu mais informação, carrega em «Ainda não está resolvido».')}</span>` : ''}
      ${pedido.status === 'sent' && pedido.informacaoPedidaEm ? `<span class="font-semibold text-amber-200">${tt('A empresa pediu-te mais informação a {0} (por exemplo, uma prova de identidade). Responde-lhe no Gmail. O prazo continua a contar.', [formatarData(pedido.informacaoPedidaEm)])}</span>` : ''}
    </div>
    ${acoes.length ? `<div class="mt-3 flex flex-wrap gap-2">${acoes.join('')}</div>` : ''}
  </article>`;
}

// O que diz a linha de estado: distingue o que o Veto fez ou viu do que a pessoa indicou
function rotuloDoEstado(pedido) {
  if (pedido.status === 'sent' && pedido.via === 'veto' && pedido.gmailThreadId) return tt('Enviado pelo Veto');
  if (pedido.outcome === 'replied') return tt('Resposta recebida (vista no Gmail)');
  return STATUS_LABELS[pedido.status];
}

function botao(acao, id, texto, estilo) {
  const estilos = {
    primary: 'bg-white text-ink',
    secondary: 'bg-slate-800 text-slate-200',
    ghost: 'text-slate-400 underline decoration-slate-700 underline-offset-4'
  };
  return `<button data-action="${acao}" data-id="${esc(id)}" type="button" class="rounded-lg px-3 py-2 text-xs font-bold ${estilos[estilo]}">${esc(texto)}</button>`;
}

function descreverPedido(pedido) {
  if (pedido.status === 'awaiting_confirmation') return tt('à espera de confirmação');
  if (pedido.status === 'sent') {
    const dias = diasAte(pedido.dueDate);
    return dias < 0 ? tt('em atraso há {0} {1}', [-dias, dias === -1 ? tt('dia') : tt('dias')]) : tt('enviado, prazo a {0}', [formatarData(pedido.dueDate)]);
  }
  if (pedido.outcome) return OUTCOMES[pedido.outcome].badge.toLowerCase();
  return STATUS_LABELS[pedido.status].toLowerCase();
}

/* ==========================================================================
   Folha (pergunta no fundo do ecrã)
   ========================================================================== */
function abrirFolha({ titulo, texto, lista = [], nota = '', opcoes, aoFecharFora = null }) {
  opcoesFolha = opcoes;
  abrirFolha.aoFecharFora = aoFecharFora;
  folhaAberta = true;
  esconderAvisoAutomatico();
  document.getElementById('sheet-title').textContent = titulo;
  document.getElementById('sheet-text').textContent = texto;
  // Lista opcional de pontos [título, texto] e uma nota antes dos botões
  const elLista = document.getElementById('sheet-list');
  elLista.innerHTML = lista.map(([nome, descricao]) => `
    <li class="flex gap-3">
      <svg viewBox="0 0 24 24" class="mt-0.5 h-4 w-4 shrink-0 text-lime" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>
      <span class="text-sm leading-5"><span class="font-semibold text-white">${esc(nome)}</span><span class="block text-xs leading-5 text-mist">${esc(descricao)}</span></span>
    </li>`).join('');
  elLista.classList.toggle('hidden', !lista.length);
  elLista.classList.toggle('flex', lista.length > 0);
  const elNota = document.getElementById('sheet-note');
  elNota.textContent = nota;
  elNota.classList.toggle('hidden', !nota);
  const estilos = {
    primary: 'bg-white text-ink',
    secondary: 'bg-slate-800 text-slate-100',
    ghost: 'text-slate-400'
  };
  document.getElementById('sheet-options').innerHTML = opcoes.map((opcao, indice) => `
    <button data-action="opcao-folha" data-index="${indice}" type="button" class="w-full rounded-xl py-3 text-sm font-bold ${estilos[opcao.estilo] || estilos.secondary}">${esc(opcao.label)}</button>`).join('');
  const folha = document.getElementById('sheet');
  folha.classList.remove('hidden');
  folha.classList.add('flex');
}

function fecharFolha() {
  const folha = document.getElementById('sheet');
  folha.classList.add('hidden');
  folha.classList.remove('flex');
  folhaAberta = false;
  opcoesFolha = [];
  retomarVerificacao();
}

/* ==========================================================================
   Cliques
   ========================================================================== */
function tratarClique(evento) {
  const alvo = evento.target.closest('[data-action]');
  if (alvo) {
    const { action, id, right, kind, sector, bucket, index } = alvo.dataset;
    switch (action) {
      case 'analisar-ou-entrar': if (autenticado()) ligarGmail(); else abrirAuthModal(); break;
      case 'associar-email': associarEmail(); break;
      case 'analisar-email': ligarGmail(); break;
      case 'fechar-auth': fecharAuthModal(); break;
      case 'login-google-auth': loginGoogleAuth().catch((error) => mostrarToast(error.message || tt('Não foi possível iniciar sessão.'))); break;
      case 'entrar-supabase': abrirAuthModal(); break;
      case 'sair-supabase': confirmarSair(); break;
      case 'perfil-supabase': abrirPerfilSupabase(); break;
      case 'plus': abrirPlus(alvo.dataset.onde); break;
      default: tratarAcaoClique(alvo, action, { id, right, kind, sector, bucket, index }); break;
    }
    return;
  }
}

function tratarAcaoClique(alvo, action, dados) {
  const { id, right, kind, sector, bucket, index } = dados;
  if (action.startsWith('lote-')) {
    tratarCliqueLote(action, alvo);
    return;
  }
  switch (action) {
    case 'lote': abrirLote(alvo.dataset.onde || 'pedidos'); break;
    case 'setor':
      filtroSetor = filtroSetor === sector ? 'todos' : sector;
      filtroTipo = 'todas';
      renderPainel();
      renderEmpresas();
      if (filtroSetor !== 'todos') document.getElementById('list-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    case 'filtro': filtroTipo = kind; renderPainel(); renderEmpresas(); break;
    case 'pedido': prepararPedido(id, right, alvo.dataset.account || ''); break;
    case 'mais': mostrarMaisOpcoes(id); break;
    case 'gerir': irParaMapa(id); break;
    case 'ver-area': abrirMapa({ setor: sector }); break;
    case 'abrir-mapa': abrirMapa(); break; // o link (se for um <a>) fica nos Resultados: não muda de página
    case 'entrar-teste': entrarNoTeste(); break;
    case 'recusar-teste': recusarTeste(); break;
    case 'saber-mais-teste': mostrarOQueEEnviado(); break;
    case 'alternar-estatisticas': if (estado.teste?.consentimento) sairDoTeste(); else entrarNoTeste(); break;
    case 'sair-teste': sairDoTeste(); break;
    case 'filtro-noticias': filtroNoticias = alvo.dataset.filter; renderNoticias(); break;
    case 'ver-casos':
      filtroNoticias = alvo.dataset.filter;
      renderNoticias();
      document.getElementById('news-real').scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    case 'abrir-fonte': registarEvento('noticia_aberta', { noticia: id }); break; // o link abre normalmente
    case 'cancelar-subscricao': cancelarSubscricao(id); break;
    case 'cancelar-varias': abrirCancelamentos(alvo.dataset.onde || 'resultados'); break;
    case 'apagar-emails': apagarEmailsEmpresa(id); break;
    case 'mapa-zoom': botaoDeZoom(alvo.dataset.zoom); break;
    case 'modo-resultados':
      // «Mapa» é só mais uma forma de ver as empresas: continua nos Resultados
      modoResultados = ['lista', 'areas', 'mapa'].includes(alvo.dataset.modo) ? alvo.dataset.modo : 'lista';
      if (modoResultados === 'mapa') animarMapa = true;
      renderPainel();
      break;
    case 'descartar': definirDescartada(id, true); break;
    case 'repor-descartadas': estado.empresas.forEach((empresa) => { empresa.dismissed = false; }); guardarEstado(); renderTudo(); break;
    case 'confirmar-envio': confirmarEnvio(id); break;
    case 'nao-enviado': marcarNaoEnviado(id); break;
    case 'resposta': registarResposta(id); break;
    case 'insistir': enviarInsistencia(id); break;
    case 'sem-resposta': aplicarResultado(id, 'no_reply'); break;
    case 'reabrir-pedido': reabrirPedido(id); break;
    case 'confirmar-sugestao': { const pedido = obterPedido(id); if (pedido?.sugestao) aplicarResultado(id, pedido.sugestao); break; }
    case 'apagar-tudo': confirmarApagarTudo(); break;
    case 'alternar-menu': alternarMenu(); break;
    case 'alternar-tema': alternarTema(); break;
    case 'alternar-daltonismo': alternarDaltonismo(); break;
    case 'enviar-novamente': {
      const pedido = obterPedido(id);
      if (!pedido) break;
      if (pedido.status === 'sent' && !temPedidoDisponivelHoje()) {
        mostrarLimitePedidosAtingido();
        break;
      }
      abrirPedidoExistente(pedido, 'reenvio');
      break;
    }
    case 'pedir-acesso': pedirAcessoAoTeste(); break;
    case 'adicionar-conta': adicionarConta(); break;
    case 'selecionar-conta': selecionarConta(alvo.dataset.account); break;
    case 'remover-conta': removerConta(alvo.dataset.account); break;
    case 'nova-analise': renderResumo.novaAnalise = true; renderResumo(); break;
    case 'mapa-setor': alternarSelecao('setor', sector); break;
    case 'mapa-empresa': alternarSelecao('empresa', id); break;
    case 'mapa-terceiro': alternarSelecao('terceiro', id); break;
    case 'mapa-limpar': selecaoMapa = null; renderMapa(); break;
    case 'ver-pedido': irParaPedido(id); break;
    case 'opcao-folha': {
      const opcao = opcoesFolha[Number(index)];
      fecharFolha();
      if (opcao) opcao.acao();
      break;
    }
    case 'ativar-avisos': ativarAvisosNoDispositivo(); break;
    case 'ver-respostas': verRespostasAgora(); break;
    default: break;
  }
}

function definirDescartada(empresaId, valor) {
  const empresa = obterEmpresa(empresaId);
  if (!empresa) return;
  empresa.dismissed = valor;
  guardarEstado();
  renderTudo();
  mostrarToast(tt('{0} saiu da lista.', [empresa.name]));
}

function confirmarApagarTudo() {
  abrirFolha({
    titulo: tt('Apagar tudo deste dispositivo?'),
    texto: tt('Apaga as empresas encontradas e o histórico de pedidos. Os pedidos que já enviaste continuam no teu email enviado.'),
    opcoes: [
      { label: tt('Apagar tudo'), estilo: 'primary', acao: () => { limparTudo(); mostrarToast(tt('Tudo apagado deste dispositivo.')); } },
      { label: tt('Cancelar'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

// Apaga os dados do antigo modo exemplo: os pedidos reais nunca são tocados.
function limparExemplo() {
  selecaoMapa = null;
  estado.pedidos = estado.pedidos.filter((pedido) => !pedido.demo);
  if (estado.demo) {
    estado.empresas = [];
    estado.analisadoEm = null;
    estado.demo = false;
  }
  guardarEstado();
  renderTudo();
}

function limparTudo() {
  const { teste, filaEnvio, enviadosTotal, decisaoTeste } = estado;
  estado = { empresas: [], pedidos: [], contas: [], contaSelecionada: 'todas', analisadoEm: null, demo: false, teste, filaEnvio, enviadosTotal, decisaoTeste };
  limparMonitorizacaoDeContaRemovida([]);
  renderResumo.novaAnalise = false;
  selecaoMapa = null;
  apagarTodasAsReservas(); // «tudo deste dispositivo» inclui os dados guardados de contas que já saíram
  try { localStorage.removeItem(STORAGE_KEY); } catch (erro) { /* sem armazenamento */ }
  if (autenticado()) garantirDonoDosDados(); // a conta continua a ser a mesma, agora sem dados
  renderTudo();
}

/* ==========================================================================
   Sessão: de quem são os dados guardados neste dispositivo
   --------------------------------------------------------------------------
   Os resultados da análise ficam só neste dispositivo, mas são da conta que os criou.
   - Com a sessão iniciada, as páginas mostram os dados dessa conta.
   - Ao sair, os dados vão para uma «reserva» da conta (neste dispositivo) e as páginas ficam
     vazias, mas continuam todas acessíveis.
   - Ao voltar a entrar com a mesma conta, os dados regressam: não é preciso analisar outra vez.
   - Quem entra com outra conta nunca vê os dados da anterior (ficam na reserva dela).
   - «Apagar» apaga mesmo: dados à vista e reservas.
   ========================================================================== */

function temDadosNesteDispositivo() {
  return estado.empresas.length > 0 || estado.pedidos.length > 0
    || contasAtivas().some((conta) => conta.analisadoEm || (conta.empresas || []).length > 0);
}

// A conta de quem tem a sessão iniciada: o email identifica-a mesmo que entre por outro caminho (Google, palavra-passe)
function donoDaSessao(sessao = supabaseSession) {
  const utilizador = sessao?.user;
  if (!utilizador) return null;
  return { id: String(utilizador.id || ''), email: String(utilizador.email || '').trim().toLowerCase() };
}

function estadoTemDono() {
  return Boolean(estado.donoVeto || estado.donoEmail);
}

function estadoPertenceA(dono) {
  if (!dono) return false;
  const mesmoId = Boolean(dono.id && estado.donoVeto && dono.id === estado.donoVeto);
  const mesmoEmail = Boolean(dono.email && estado.donoEmail && dono.email === estado.donoEmail);
  return mesmoId || mesmoEmail;
}

function chaveDaReservaDoEstado() {
  if (!estadoTemDono()) return RESERVA_SEM_DONO;
  return PREFIXO_RESERVA + (estado.donoEmail || `id-${estado.donoVeto}`);
}

function chaveDaReservaDe(dono) {
  return PREFIXO_RESERVA + (dono.email || `id-${dono.id}`);
}

function lerReserva(chave) {
  if (reservasEmMemoria.has(chave)) return reservasEmMemoria.get(chave);
  try { return JSON.parse(localStorage.getItem(chave) || 'null'); } catch (erro) { return null; }
}

function guardarReserva(chave) {
  const completo = estadoSerializavel();
  const reserva = { versao: 1, guardadoEm: new Date().toISOString(), estado: {}, monitorizacao: JSON.parse(JSON.stringify(monitorizacao)) };
  CAMPOS_DA_CONTA.forEach((campo) => { if (completo[campo] !== undefined) reserva.estado[campo] = completo[campo]; });
  reservasEmMemoria.set(chave, reserva);
  try { localStorage.setItem(chave, JSON.stringify(reserva)); } catch (erro) { /* fica só em memória */ }
}

function apagarReserva(chave) {
  reservasEmMemoria.delete(chave);
  try { localStorage.removeItem(chave); } catch (erro) { /* sem armazenamento */ }
}

function apagarTodasAsReservas() {
  reservasEmMemoria.clear();
  try {
    Object.keys(localStorage).filter((chave) => chave.startsWith(PREFIXO_RESERVA)).forEach((chave) => localStorage.removeItem(chave));
  } catch (erro) { /* sem armazenamento */ }
}

// Deixa as páginas sem dados da conta e mantém o que é do dispositivo
function esvaziarDadosDaConta() {
  CAMPOS_DA_CONTA.forEach((campo) => { delete estado[campo]; });
  Object.assign(estado, { empresas: [], pedidos: [], contas: [], contaSelecionada: 'todas', analisadoEm: null, demo: false });
  monitorizacao = { verificadaEm: null, empresasConhecidas: [], noticiasConhecidas: [], novasEmpresas: [], novasNoticias: [] };
  guardarMonitorizacao();
  // O que estava escolhido ou aberto era dos dados que saíram
  selecaoMapa = null;
  filtroSetor = 'todos';
  filtroTipo = 'todas';
  modoResultados = 'lista';
  pedidoParaMostrar = null;
  renderResumo.novaAnalise = false;
  if (lote && lote.passo !== 'enviar') fecharLote();
  if (folhaAberta) fecharFolha();
  guardarEstado();
}

function aplicarReserva(reserva) {
  if (!reserva?.estado) return false;
  CAMPOS_DA_CONTA.forEach((campo) => { delete estado[campo]; });
  if (!aplicarEstadoGuardado({ empresas: [], pedidos: [], ...reserva.estado })) return false;
  monitorizacao = { ...monitorizacao, ...(reserva.monitorizacao || {}) };
  guardarMonitorizacao();
  return true;
}

// Há sessão (arranque, login, renovação): as páginas passam a mostrar os dados DESTA conta
function garantirDonoDosDados() {
  const dono = donoDaSessao();
  if (!dono) return;
  if (estadoPertenceA(dono)) {
    if (estado.donoVeto !== dono.id || estado.donoEmail !== dono.email) {
      estado.donoVeto = dono.id;
      estado.donoEmail = dono.email;
      guardarEstado();
    }
    return;
  }
  const dadosDeOutraConta = estadoTemDono() && temDadosNesteDispositivo();
  const dadosSemDono = !estadoTemDono() && temDadosNesteDispositivo(); // de antes de haver contas: passam a ser desta
  if (dadosDeOutraConta) guardarReserva(chaveDaReservaDoEstado()); // a outra conta fica com os dela, na reserva
  if (!dadosSemDono) {
    // A reserva desta conta: pelo email; ou pelo id, se foi guardada por uma versão que só conhecia o id; ou a dos dados antigos sem dono
    const chave = [chaveDaReservaDe(dono), `${PREFIXO_RESERVA}id-${dono.id}`, RESERVA_SEM_DONO].find((candidata) => lerReserva(candidata)) || '';
    const reserva = chave ? lerReserva(chave) : null;
    esvaziarDadosDaConta();
    if (reserva && aplicarReserva(reserva)) apagarReserva(chave); // voltam os dados desta conta: não é preciso analisar outra vez
  }
  estado.donoVeto = dono.id;
  estado.donoEmail = dono.email;
  guardarEstado();
}

// Não há sessão (saída, ou arranque sem sessão): os dados da conta vão para a reserva e as páginas ficam vazias
function guardarDadosDaConta() {
  const comDados = temDadosNesteDispositivo();
  if (comDados) guardarReserva(chaveDaReservaDoEstado());
  if (comDados || estadoTemDono()) esvaziarDadosDaConta();
}

// As contas de Gmail associadas à conta Veto (no servidor) aparecem, ainda sem análise, em qualquer dispositivo
async function sincronizarContasRemotas() {
  const dono = donoDaSessao();
  if (!dono) return;
  try {
    const emails = await contasRemotas();
    const agora = donoDaSessao();
    if (!agora || !estadoPertenceA(agora) || agora.id !== dono.id) return; // a sessão mudou enquanto esperávamos
    let mudou = false;
    emails.forEach((email) => {
      if (!contasAtivas().some((conta) => conta.email?.toLowerCase() === email.toLowerCase())) {
        estado.contas.push({ email, empresas: [], analisadoEm: null, emailsAnalisados: 0 });
        mudou = true;
      }
    });
    if (mudou) guardarEstado();
    renderTudo();
  } catch (erro) {
    console.error('Não foi possível carregar as contas associadas:', erro);
  }
}

// Ao saber que há sessão (arranque ou login): retoma o que estava à espera dela
function aoEntrarNaConta() {
  retomarVerificacao();
  setTimeout(verificarPendente, 600);
  sincronizarContasRemotas();
}

// Sair da conta: o que ficou guardado neste dispositivo deixa de aparecer. Quem tem dados escolhe se também os apaga.
function confirmarSair() {
  const sair = (apagar) => terminarSessao(apagar).catch((erro) => mostrarToast(erro.message || tt('Não foi possível terminar sessão.')));
  if (!temDadosNesteDispositivo()) {
    sair(false);
    return;
  }
  abrirFolha({
    titulo: tt('Sair da conta?'),
    texto: tt('Os resultados da análise e os teus pedidos ficam guardados só neste dispositivo. Depois de saíres, deixas de os ver até voltares a entrar com esta conta.'),
    nota: tt('Se este dispositivo for partilhado, apaga os dados antes de sair.'),
    opcoes: [
      { label: tt('Sair'), estilo: 'primary', acao: () => sair(false) },
      { label: tt('Sair e apagar os dados deste dispositivo'), estilo: 'secondary', acao: () => sair(true) },
      { label: tt('Cancelar'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

async function terminarSessao(apagarDados) {
  await sairSupabase(); // termina a sessão: os dados vão para a reserva da conta e as páginas ficam vazias
  if (apagarDados) limparTudo(); // apaga os dados e as reservas deste dispositivo
  else renderTudo();
  mostrarToast(apagarDados ? tt('Sessão terminada e dados apagados deste dispositivo.') : tt('Sessão terminada.'));
}

/* ==========================================================================
   Programa de teste e opinião
   ========================================================================== */
// Só contagens: nunca endereços, nomes de empresas, assuntos ou conteúdo.
function resumoParaEventos(empresas) {
  const contar = (chaves, chaveDe) => Object.fromEntries(chaves.map((chave) => [chave, empresas.filter((empresa) => chaveDe(empresa) === chave).length]).filter(([, n]) => n));
  return {
    empresas: empresas.length,
    porGravidade: contar(SEVERITY_ORDER, (empresa) => gravidadeDe(empresa).chave),
    porArea: contar(SECTOR_ORDER, (empresa) => empresa.sector),
    comCancelamento: empresas.filter((empresa) => empresa.unsubscribe).length
  };
}

function registarEvento(evento, detalhes = {}) {
  if (!estado.teste?.consentimento) return;
  porNaFila({ codigo: estado.teste.codigo, dispositivo: estado.teste.dispositivo, evento, detalhes: { ...detalhes, origem: estado.teste.origem || undefined } });
}

function enviosConfirmadosHoje() {
  const hoje = dataLocalISO(new Date());
  return estado.pedidos.reduce((total, pedido) => {
    const datas = pedido.sentDates?.length ? pedido.sentDates : (pedido.sentAt ? [pedido.sentAt] : []);
    return total + datas.filter((data) => dataLocalISO(new Date(data)) === hoje).length;
  }, 0);
}

function pedidosRestantesHoje() {
  if (temPlus()) return Infinity; // O limite não existe nos planos Veto+
  return Math.max(0, PEDIDOS_GRATIS_POR_DIA - enviosConfirmadosHoje());
}

function temPedidoDisponivelHoje() {
  return temPlus() || pedidosRestantesHoje() > 0;
}

function proximoDiaLocal() {
  const amanha = new Date();
  amanha.setHours(0, 0, 0, 0);
  amanha.setDate(amanha.getDate() + 1);
  return amanha;
}

function textoLimitePedidos() {
  return tt('Podes enviar novamente amanhã, {0}.', [proximoDiaLocal().toLocaleDateString(dateLocale(), { day: '2-digit', month: '2-digit' })]);
}

function mostrarLimitePedidosAtingido() {
  registarEvento('limite_atingido', {
    limite: PEDIDOS_GRATIS_POR_DIA,
    enviadosHoje: enviosConfirmadosHoje()
  });
  abrirFolha({
    titulo: tt('Limite grátis atingido'),
    texto: tt('Já confirmaste o envio de {0} pedidos hoje. {1}', [PEDIDOS_GRATIS_POR_DIA, textoLimitePedidos()]),
    nota: tt('Com o plano Veto+, este limite desaparece e podes enviar pedidos ilimitados.'),
    opcoes: [
      { label: tt('Conhecer o Veto+'), estilo: 'primary', acao: () => abrirPlus('limite_pedidos') },
      { label: tt('Mais tarde'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

function renderLimitePedidos() {
  const el = document.getElementById('requests-limit');
  if (!el) return;

  if (!autenticado()) {
    el.textContent = '';
    return;
  }

  if (temPlus()) {
    el.textContent = tt('Pedidos ilimitados (Veto+)');
    el.classList.add('text-slate-500');
    el.classList.remove('text-rose-200');
    return;
  }

  const restantes = pedidosRestantesHoje();
  el.textContent = restantes
    ? tt('{0} de {1} pedidos hoje', [restantes, PEDIDOS_GRATIS_POR_DIA])
    : tt('0 de {0} pedidos hoje · {1}', [PEDIDOS_GRATIS_POR_DIA, textoLimitePedidos()]);
  el.classList.toggle('text-rose-200', restantes === 0);
  el.classList.toggle('text-slate-500', restantes > 0);
}

function porNaFila(registo) {
  estado.filaEnvio = [...(estado.filaEnvio || []), { ...registo, quando: new Date().toISOString(), versao: VERSAO }].slice(-TESTE.MAX_FILA);
  guardarEstado();
  enviarFila();
}

async function enviarFila() {
  const fila = estado.filaEnvio || [];
  if (!TESTE.URL || !fila.length || enviarFila.aEnviar) return;
  enviarFila.aEnviar = true;
  const lote = [...fila];
  let enviou = false;
  try {
    // O Apps Script não responde com CORS: envia-se em modo "no-cors" e texto simples.
    await fetch(TESTE.URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ eventos: lote }) });
    estado.filaEnvio = (estado.filaEnvio || []).slice(lote.length);
    estado.enviadosTotal = (estado.enviadosTotal || 0) + lote.length;
    guardarEstado();
    enviou = true;
  } catch (erro) {
    // Sem rede: fica na fila e segue na próxima vez
  }
  enviarFila.aEnviar = false;
  if (vistaAtual() === 'inicio') renderTeste();
  // O que entrou na fila enquanto se enviava segue logo a seguir
  if (enviou && (estado.filaEnvio || []).length) enviarFila();
}

// Enquanto a app está em teste no Google, só contas na lista de testadores podem ligar o Gmail.
// Quem quer entrar deixa o email; a equipa acrescenta-o na Google Cloud. É o único email que o Veto recebe.
// Menu lateral (computador): aberto ou só com ícones; a escolha fica neste browser
function alternarMenu(fechado = !document.body.classList.contains('menu-fechado')) {
  document.body.classList.toggle('menu-fechado', fechado);
  const botao = document.querySelector('[data-action="alternar-menu"]');
  if (botao) {
    const texto = fechado ? tt('Mostrar o menu') : tt('Esconder o menu');
    botao.setAttribute('aria-label', texto);
    botao.title = texto;
  }
  try { localStorage.setItem('veto-menu-fechado', fechado ? '1' : '0'); } catch (erro) { /* sem armazenamento: só vale nesta visita */ }
  if (vistaAtual() === 'pedidos') setTimeout(renderPedidos, 50); // o mapa ocupa o espaço novo
}
try { if (localStorage.getItem('veto-menu-fechado') === '1') alternarMenu(true); } catch (erro) { /* ignora */ }

function pedirAcessoAoTeste() {
  abrirFolha({
    titulo: tt('Pedir acesso ao teste'),
    texto: tt('Enquanto o Veto está em teste, o Google só deixa entrar contas que a equipa acrescenta à mão. Deixa o teu endereço Gmail e avisamos-te quando estiver pronto (normalmente no próprio dia).'),
    nota: tt('O endereço fica numa folha de cálculo só da equipa, serve apenas para te dar acesso ao teste e é apagado no fim do ano letivo. Não fica ligado às tuas estatísticas.'),
    opcoes: [
      { label: tt('Continuar'), estilo: 'primary', acao: () => setTimeout(pedirEmailDeAcesso, 50) },
      { label: tt('Agora não'), estilo: 'ghost', acao: () => {} }
    ]
  });
}

function alternarTema() {
  const claro = document.documentElement.classList.toggle('light');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', claro ? '#f1ecf6' : '#211923');
  try {
    localStorage.setItem('veto-tema', claro ? 'claro' : 'escuro');
  } catch (erro) { /* sem armazenamento: só vale nesta visita */ }
  atualizarEstadoTema();
  // As cores para daltonismo têm um tom para cada tema: desenha de novo com as do tema novo
  if (modoDaltonismo()) renderTudo();
}

// «Cores para daltonismo»: laranja → azul em vez de vermelho → verde, uma forma por gravidade no mapa
// e anéis que não dependem da cor. Fica guardado só neste browser (não é enviado a ninguém).
function alternarDaltonismo() {
  const ligado = document.documentElement.classList.toggle('daltonismo');
  try {
    localStorage.setItem('veto-cores', ligado ? 'daltonismo' : 'normais');
  } catch (erro) { /* sem armazenamento: só vale nesta visita */ }
  renderTudo();
  mostrarToast(ligado ? tt('Cores para daltonismo ligadas.') : tt('Cores normais.'));
}

function atualizarEstadoDaltonismo() {
  const ligado = modoDaltonismo();
  const botao = document.getElementById('daltonismo-definicoes');
  if (!botao) return;
  botao.setAttribute('aria-checked', String(ligado));
  document.getElementById('daltonismo-definicoes-estado').textContent = ligado
    ? tt('Ligadas: laranja → azul, com formas no mapa')
    : tt('Desligadas: vermelho → verde');
  document.getElementById('daltonismo-definicoes-botao').textContent = ligado ? tt('Desligar') : tt('Ligar');
  const amostra = document.getElementById('daltonismo-amostra');
  if (amostra) amostra.innerHTML = SEVERITY_ORDER.map((chave) => `<span class="flex items-center gap-1.5">${marcaDoMapa({ gravidade: chave, tamanho: 18 })}<span>${SEVERITY[chave].label}</span></span>`).join('');
}

function atualizarEstadoTema() {
  const el = document.getElementById('tema-definicoes-estado');
  if (!el) return;
  const claro = document.documentElement.classList.contains('light');
  el.textContent = claro ? tt('Tema claro') : tt('Tema escuro');
}

async function pedirEmailDeAcesso() {
  const email = (window.prompt(tt('O teu endereço Gmail:')) || '').trim().toLowerCase();
  if (!email) return;
  if (!/^[^\s@]+@(gmail|googlemail)\.com$/.test(email)) {
    mostrarToast(tt('Escreve um endereço Gmail (termina em @gmail.com).'));
    return;
  }
  if (!TESTE.URL) {
    mostrarToast(tt('O pedido de acesso ainda não está configurado.'));
    return;
  }
  try {
    await fetch(TESTE.URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pedidoAcesso: { email, quando: new Date().toISOString(), versao: VERSAO } }) });
    mostrarToast(tt('Pedido enviado. Avisamos-te por email quando tiveres acesso.'));
  } catch (erro) {
    mostrarToast(tt('Não foi possível enviar. Verifica a ligação e tenta outra vez.'));
  }
}

function registarAbertura() {
  const hoje = dataLocalISO(new Date());
  if (estado.teste?.consentimento && estado.teste.ultimoDia !== hoje) {
    estado.teste.ultimoDia = hoje;
    registarEvento('app_aberta', { vista: vistaAtual() });
  } else {
    enviarFila();
  }
}

function entrarNoTeste() {
  // Sem código por pessoa: um identificador aleatório deste dispositivo e, se existir, o código e a origem do link.
  estado.teste = {
    codigo: conviteNoLink ? conviteNoLink.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40) : 'ANONIMO',
    origem: origemDoLink,
    consentimento: true,
    dispositivo: gerarId(),
    desde: new Date().toISOString(),
    ultimoDia: dataLocalISO(new Date())
  };
  estado.decisaoTeste = 'aceite';
  registarEvento('adesao', { vista: vistaAtual(), origem: origemDoLink });
  guardarEstado();
  esconderPerguntaConsentimento();
  renderTeste();
  mostrarToast(tt('Obrigado! Estás a ajudar no teste do Veto.'));
}

function recusarTeste() {
  estado.decisaoTeste = 'recusado';
  guardarEstado();
  esconderPerguntaConsentimento();
  renderTeste();
}

// Pergunta curta, uma só vez, sem bloquear a app
function mostrarPerguntaConsentimento() {
  const faixa = document.getElementById('consent-banner');
  faixa.classList.toggle('hidden', Boolean(estado.decisaoTeste || estado.teste));
}

function esconderPerguntaConsentimento() {
  document.getElementById('consent-banner').classList.add('hidden');
}

function sairDoTeste() {
  registarEvento('saida', {});
  estado.teste = null;
  estado.decisaoTeste = 'recusado';
  guardarEstado();
  renderTeste();
  mostrarToast(tt('Estatísticas anónimas desligadas. Não enviamos mais nada.'));
}

// Estado das estatísticas anónimas, na linha da secção de privacidade do Início
function renderTeste() {
  const ligadas = Boolean(estado.teste?.consentimento);
  document.getElementById('stats-state').textContent = ligadas ? tt('ligadas') : tt('desligadas');
  document.getElementById('stats-toggle').textContent = ligadas ? tt('Deixar de participar') : tt('Ligar');
}

// "O que é enviado?": a lista completa numa folha, com a decisão logo ali
function mostrarOQueEEnviado() {
  const ligadas = Boolean(estado.teste?.consentimento);
  abrirFolha({
    titulo: tt('Estatísticas anónimas'),
    texto: tt('Para sabermos se o Veto é útil, contamos de forma anónima o que fazes na app. Podes mudar de ideias quando quiseres, no fim do Início.'),
    lista: [
      [tt('Um identificador aleatório'), tt('Um código deste dispositivo, que não te identifica, e de onde vieste (por exemplo, LinkedIn).')],
      [tt('A análise'), tt('Quantos emails e quantas empresas encontrámos, por área e por gravidade.')],
      [tt('Os pedidos'), tt('O tipo de pedido que preparas, envias ou registas, e a área da empresa.')],
      [tt('Outras ações'), tt('Quando abres a app, cancelas uma subscrição, abres uma notícia ou uma pergunta do guia, ou vês o Veto+.')]
    ],
    nota: tt('Nunca enviamos o teu endereço de email, os nomes das empresas, os assuntos nem o conteúdo dos emails.'),
    opcoes: ligadas
      ? [
        { label: tt('Fechar'), estilo: 'primary', acao: () => {} },
        { label: tt('Deixar de participar'), estilo: 'ghost', acao: () => sairDoTeste() }
      ]
      : [
        // Os dois botões com o mesmo peso: o consentimento tem de ser livre
        { label: tt('Aceitar'), estilo: 'secondary', acao: () => entrarNoTeste() },
        { label: tt('Não, obrigado'), estilo: 'secondary', acao: () => recusarTeste() }
      ]
  });
}

/* ==========================================================================
   Utilitários
   ========================================================================== */
function obterEmpresa(id) {
  return estado.empresas.find((empresa) => empresa.id === id);
}

function obterPedido(id) {
  return estado.pedidos.find((pedido) => pedido.id === id);
}

function gerarId() {
  return window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function diasAtras(dias) {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  return data.toISOString();
}

function dataLocalISO(data) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
}

function formatarData(iso) {
  if (!iso) return '';
  const data = iso.length === 10 ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return data.toLocaleDateString(dateLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function descreverDia(iso) {
  const dias = -diasAte(dataLocalISO(new Date(iso)));
  if (dias <= 0) return tt('hoje');
  if (dias === 1) return tt('ontem');
  return tt('há {0} dias', [dias]);
}

function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function atualizarStatus(mensagem, isError = false) {
  status.classList.remove('hidden', 'text-rose-300');
  if (isError) status.classList.add('text-rose-300');
  status.textContent = mensagem;
}

function mostrarToast(mensagem, duracao = 2800, automatico = false) {
  const toast = document.getElementById('toast');
  toast.textContent = mensagem;
  toast.classList.remove('hidden');
  mostrarToast.automatico = automatico;
  clearTimeout(mostrarToast.timer);
  mostrarToast.timer = setTimeout(() => toast.classList.add('hidden'), duracao);
}

// Os avisos que a app dá sozinha (prazos a acabar) saem do caminho quando abres uma janela:
// já os viste e não devem tapar os botões.
function esconderAvisoAutomatico() {
  if (!mostrarToast.automatico) return;
  clearTimeout(mostrarToast.timer);
  document.getElementById('toast').classList.add('hidden');
  mostrarToast.automatico = false;
}
