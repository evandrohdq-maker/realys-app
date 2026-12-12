// Viagens › Inspire-se: destinos, aventuras e motivos para viajar (textos do Realyz).
// As fotos vêm do servidor (/viagens/fotos), pelo mesmo id, da Wikipédia/Commons com o crédito.
// Sem foto (sem internet ou sem licença livre): o cartão mostra o ícone, sem quebrar a tela.
import { api } from './api';

export const DESTINOS = [
  {
    id: 'aparados',
    nome: 'Cânions de Cambará do Sul',
    lugar: 'Cambará do Sul, RS',
    regiao: 'Sul',
    tags: ['Serra', 'Trilhas', 'Cânions'],
    icone: 'triangle-outline',
    chamada: 'Paredões gigantes, nuvens passando lá embaixo e cachoeiras caindo no vazio.',
    resumo:
      'Os cânions Itaimbezinho e Fortaleza ficam nos Parques Nacionais de Aparados da Serra e da Serra Geral, na divisa do RS com SC. É um dos cenários mais impressionantes do Brasil e fica pertinho de casa para quem é do Rio Grande do Sul.',
    fazer: [
      'Trilhas do Vértice e do Cotovelo, na borda do Itaimbezinho (leves a moderadas)',
      'Mirantes do Cânion Fortaleza, com a vista do mar nos dias limpos',
      'Trilha do Rio do Boi, por dentro do cânion (com guia)',
      'Cavalgadas e queijo serrano nas fazendas da região',
    ],
    epoca: 'O ano todo. Dias secos e de céu limpo dão as melhores vistas; no inverno faz muito frio e a neblina é comum.',
    dica: 'Vá cedo, confira a previsão do tempo e leve casaco mesmo no verão: a serra muda rápido.',
    cidade: 'Cambará do Sul',
  },
  {
    id: 'canela',
    nome: 'Gramado e Canela',
    lugar: 'Serra Gaúcha, RS',
    regiao: 'Sul',
    tags: ['Serra', 'Família', 'Gastronomia'],
    icone: 'snow-outline',
    chamada: 'Clima de montanha, chocolate quente, fondue e a Cascata do Caracol.',
    resumo:
      'As duas cidades vizinhas são o destino de serra mais procurado do Sul: arquitetura de inspiração europeia, ruas floridas, parques temáticos e muita comida boa. No fim do ano, as luzes do Natal tomam conta de tudo.',
    fazer: [
      'Cascata do Caracol e o Parque do Caracol, em Canela',
      'Lago Negro e a Rua Coberta, em Gramado',
      'Fábricas de chocolate e uma noite de fondue',
      'Natal Luz (fim do ano) e Festival de Cinema (agosto)',
    ],
    epoca: 'Inverno para o frio e o fondue; novembro a janeiro para as luzes de Natal.',
    dica: 'Nas férias de julho e no Natal a cidade lota: reserve a hospedagem com antecedência.',
    cidade: 'Gramado',
  },
  {
    id: 'vinhedos',
    nome: 'Vale dos Vinhedos',
    lugar: 'Bento Gonçalves, RS',
    regiao: 'Sul',
    tags: ['Gastronomia', 'Casal', 'Serra'],
    icone: 'wine-outline',
    chamada: 'Parreirais, vinícolas de família e a mesa farta da imigração italiana.',
    resumo:
      'A região de Bento Gonçalves, Garibaldi e Carlos Barbosa é o coração do vinho brasileiro. Dá para passar o dia de vinícola em vinícola, almoçar galeto com massa e voltar de trem a vapor.',
    fazer: [
      'Degustação em vinícolas pequenas e grandes',
      'Passeio de Maria Fumaça entre Bento, Garibaldi e Carlos Barbosa',
      'Caminhos de Pedra, com casas dos primeiros imigrantes',
      'Espumantes em Garibaldi',
    ],
    epoca: 'De janeiro a março é a vindima, a época da colheita da uva, com festas e colheita aberta ao público.',
    dica: 'Quem vai degustar não dirige: vá de passeio com transfer ou chame um motorista.',
    cidade: 'Bento Gonçalves',
  },
  {
    id: 'rastro',
    nome: 'Serra Catarinense',
    lugar: 'Urubici e Serra do Rio do Rastro, SC',
    regiao: 'Sul',
    tags: ['Serra', 'Trilhas', 'Frio'],
    icone: 'car-sport-outline',
    chamada: 'A estrada mais bonita do Brasil, geada no inverno e mirantes no alto da serra.',
    resumo:
      'A Serra do Rio do Rastro é aquela estrada cheia de curvas que aparece em todas as fotos. Lá em cima, Urubici guarda a Pedra Furada do Morro da Igreja, cachoeiras e as madrugadas mais frias do país.',
    fazer: [
      'Mirante da Serra do Rio do Rastro (no pôr do sol)',
      'Pedra Furada no Morro da Igreja',
      'Cascata Véu de Noiva e outras cachoeiras de Urubici',
      'Vinícolas de altitude e trutas da serra',
    ],
    epoca: 'Inverno para geada (e quem sabe neve); primavera e verão para cachoeiras e céu aberto.',
    dica: 'A estrada tem neblina e curvas fechadas: dirija de dia e com calma.',
    cidade: 'Urubici',
  },
  {
    id: 'floripa',
    nome: 'Florianópolis',
    lugar: 'Ilha de Santa Catarina, SC',
    regiao: 'Sul',
    tags: ['Praias', 'Trilhas', 'Família'],
    icone: 'sunny-outline',
    chamada: 'Uma ilha inteira de praias, lagoa, trilhas e ostras fresquinhas.',
    resumo:
      'Tem praia para cada gosto: agitada, deserta, de surfe ou de criança. Entre uma e outra, trilhas que levam a praias escondidas e a Lagoa da Conceição para o fim de tarde.',
    fazer: [
      'Trilha até a Lagoinha do Leste, uma das praias mais bonitas da ilha',
      'Sandboard nas dunas da Joaquina',
      'Ostras no Ribeirão da Ilha',
      'Pôr do sol na Lagoa da Conceição',
    ],
    epoca: 'Verão para praia; outono e primavera para trilhas com menos gente e preços menores.',
    dica: 'No verão o trânsito na ilha é pesado: fique perto das praias que quer conhecer.',
    cidade: 'Florianópolis',
  },
  {
    id: 'iguacu',
    nome: 'Cataratas do Iguaçu',
    lugar: 'Foz do Iguaçu, PR',
    regiao: 'Sul',
    tags: ['Cachoeiras', 'Família', 'Natureza'],
    icone: 'water-outline',
    chamada: 'Centenas de quedas d’água juntas, com arco-íris e o barulho que se sente no peito.',
    resumo:
      'Uma das maravilhas naturais do mundo, na fronteira com a Argentina. O lado brasileiro mostra o panorama inteiro; o argentino leva você para perto da Garganta do Diabo.',
    fazer: [
      'Passarelas do lado brasileiro e o mirante da Garganta do Diabo',
      'Passeio de barco até perto das quedas (prepare-se para se molhar)',
      'Parque das Aves, com espécies da Mata Atlântica',
      'Usina de Itaipu e o Marco das Três Fronteiras',
    ],
    epoca: 'O ano todo. No verão as quedas costumam ter mais água; no inverno, o passeio é mais fresco.',
    dica: 'Leve capa de chuva e documento com foto para cruzar para o lado argentino.',
    cidade: 'Foz do Iguaçu',
  },
  {
    id: 'bonito',
    nome: 'Bonito',
    lugar: 'Mato Grosso do Sul',
    regiao: 'Centro-Oeste',
    tags: ['Mergulho', 'Natureza', 'Família'],
    icone: 'fish-outline',
    chamada: 'Rios tão transparentes que você flutua no meio dos peixes.',
    resumo:
      'Bonito virou exemplo de turismo que cuida da natureza: os passeios têm número de vagas por dia e tudo é feito com guia. O resultado são rios cristalinos, grutas e cachoeiras preservados.',
    fazer: [
      'Flutuação em rio de água cristalina, no meio dos peixes',
      'Gruta do Lago Azul',
      'Buraco das Araras, com as araras-vermelhas voando no paredão',
      'Cachoeiras e trilhas na mata',
    ],
    epoca: 'O ano todo. Na época de chuva alguns rios ficam menos transparentes.',
    dica: 'Os passeios têm vagas limitadas por dia: reserve pela agência antes de chegar.',
    cidade: 'Bonito',
  },
  {
    id: 'chapada',
    nome: 'Chapada Diamantina',
    lugar: 'Bahia',
    regiao: 'Nordeste',
    tags: ['Trilhas', 'Cachoeiras', 'Aventura'],
    icone: 'trail-sign-outline',
    chamada: 'Cachoeiras enormes, poços azuis dentro de cavernas e travessias de vários dias.',
    resumo:
      'Um paraíso para quem gosta de caminhar: chapadões, vales e mais cachoeiras do que dá para contar. A cidade de Lençóis é a base mais tradicional.',
    fazer: [
      'Cachoeira da Fumaça, vista de cima do paredão',
      'Pôr do sol no Morro do Pai Inácio',
      'Poço Encantado e Poço Azul, com a luz entrando na água',
      'Travessia do Vale do Pati, para quem quer vários dias de trilha',
    ],
    epoca: 'De abril a outubro chove menos e as trilhas ficam mais fáceis.',
    dica: 'As trilhas mais longas são feitas com guia local: é mais seguro e ajuda quem vive lá.',
    cidade: 'Lençóis',
  },
  {
    id: 'lencois',
    nome: 'Lençóis Maranhenses',
    lugar: 'Barreirinhas, MA',
    regiao: 'Nordeste',
    tags: ['Dunas', 'Natureza', 'Aventura'],
    icone: 'partly-sunny-outline',
    chamada: 'Um deserto de dunas brancas cheio de lagoas azuis de água da chuva.',
    resumo:
      'As chuvas do começo do ano enchem as lagoas entre as dunas e criam uma paisagem que não existe em nenhum outro lugar do mundo do mesmo jeito.',
    fazer: [
      'Lagoa Azul e Lagoa Bonita, com passeio de 4x4',
      'Passeio de barco pelo Rio Preguiças até os vilarejos',
      'Atins, para kitesurf e camarão fresco',
      'Voo panorâmico sobre as dunas',
    ],
    epoca: 'De junho a setembro as lagoas costumam estar mais cheias.',
    dica: 'Vá com guia credenciado, leve muita água e protetor solar: na duna não tem sombra.',
    cidade: 'Barreirinhas',
  },
  {
    id: 'jalapao',
    nome: 'Jalapão',
    lugar: 'Tocantins',
    regiao: 'Norte',
    tags: ['Aventura', 'Dunas', 'Natureza'],
    icone: 'compass-outline',
    chamada: 'Fervedouros onde ninguém afunda, dunas douradas e o capim que vira artesanato.',
    resumo:
      'Sertão bruto e lindo, com estradas de areia e paisagens enormes. É destino de aventura de verdade, para ir com tempo e com guia.',
    fazer: [
      'Fervedouros: nascentes onde a água empurra você para cima',
      'Dunas do Jalapão no fim da tarde',
      'Cachoeira da Velha e Cachoeira do Formiga',
      'Artesanato de capim-dourado nas comunidades',
    ],
    epoca: 'De maio a setembro, na seca, as estradas ficam melhores.',
    dica: 'Estradas de areia e distâncias longas: vá de 4x4 com guia da região.',
    cidade: 'Mateiros',
  },
  {
    id: 'noronha',
    nome: 'Fernando de Noronha',
    lugar: 'Pernambuco',
    regiao: 'Nordeste',
    tags: ['Praias', 'Mergulho', 'Casal'],
    icone: 'boat-outline',
    chamada: 'Mar verde-azulado, golfinhos e algumas das praias mais bonitas do planeta.',
    resumo:
      'Arquipélago protegido, com número controlado de visitantes. Mergulhar com tartarugas e ver os golfinhos rodopiando é programa do dia a dia.',
    fazer: [
      'Baía do Sancho, descendo pela escadinha na pedra',
      'Mergulho de batismo ou snorkel com tartarugas',
      'Mirante dos golfinhos pela manhã',
      'Pôr do sol no Forte do Boldró',
    ],
    epoca: 'O ano todo.',
    dica: 'Há uma taxa ambiental cobrada por dia de estadia e o ingresso do parque: coloque no orçamento.',
    cidade: 'Fernando de Noronha',
  },
  {
    id: 'rio',
    nome: 'Rio de Janeiro',
    lugar: 'Rio de Janeiro, RJ',
    regiao: 'Sudeste',
    tags: ['Praias', 'Trilhas', 'Aventura'],
    icone: 'business-outline',
    chamada: 'Mar e montanha na mesma cidade: trilha de manhã, praia à tarde.',
    resumo:
      'Além dos cartões-postais, o Rio é uma das cidades com mais trilhas urbanas do mundo, com vistas que valem cada degrau.',
    fazer: [
      'Bondinho do Pão de Açúcar e o Cristo Redentor',
      'Trilha do Morro Dois Irmãos (vista de Ipanema e Leblon)',
      'Voo duplo de parapente ou asa-delta na Pedra Bonita',
      'Pôr do sol no Arpoador',
    ],
    epoca: 'O ano todo; o inverno é mais seco e bom para trilhas.',
    dica: 'Faça as trilhas com guia ou em grupo e volte antes de escurecer.',
    cidade: 'Rio de Janeiro',
  },
];

export const AVENTURAS = [
  {
    id: 'trilha',
    nome: 'Trilhas',
    icone: 'walk-outline',
    chamada: 'O jeito mais barato e completo de conhecer a natureza.',
    porque: [
      'É exercício que nem parece exercício: perna, fôlego e coração trabalhando no meio do verde',
      'Desliga a cabeça do celular e baixa o estresse',
      'Leva a lugares onde carro nenhum chega: cachoeiras, mirantes, praias escondidas',
      'Dá para começar com trilhas curtas e ir aumentando, sozinho, em família ou com amigos',
    ],
    onde: ['Cânions de Cambará do Sul (RS)', 'Lagoinha do Leste, Florianópolis (SC)', 'Chapada Diamantina (BA)', 'Morro Dois Irmãos, Rio de Janeiro (RJ)'],
    seguranca: [
      'Avise alguém do roteiro e do horário de volta',
      'Leve água, lanche, capa de chuva e lanterna',
      'Tênis ou bota firme; nada de chinelo',
      'Trilha longa ou desconhecida: vá com guia',
      'Volte antes de escurecer e traga o seu lixo',
    ],
  },
  {
    id: 'bungee',
    nome: 'Bungee jump',
    icone: 'arrow-down-circle-outline',
    chamada: 'Alguns segundos de queda livre que você nunca mais esquece.',
    porque: [
      'Adrenalina pura: o salto dura segundos, a história dura a vida inteira',
      'É um jeito de enfrentar o medo de frente e sair mais confiante',
      'Feito por operadora séria, é uma aventura controlada, com equipamento e equipe',
    ],
    onde: ['Operadoras fixas e parques de aventura em várias regiões do país', 'Pergunte no Realyz por guias e empresas de turismo de aventura da cidade'],
    seguranca: [
      'Só salte com operadora que mostra equipamento certificado e equipe treinada',
      'Respeite os limites de peso e idade da operadora',
      'Problema de coração, pressão, coluna, olhos ou gravidez: não salte',
      'Preste atenção no briefing e nunca salte em estrutura improvisada',
    ],
  },
  {
    id: 'rafting',
    nome: 'Rafting',
    icone: 'boat-outline',
    chamada: 'Descer corredeiras em bote, remando junto com a equipe.',
    porque: [
      'Trabalho em equipe de verdade: todo mundo rema e todo mundo comemora',
      'Iniciante pode ir, com guia e nos trechos certos para o seu nível',
      'Mistura natureza, risada e um pouco de frio na barriga',
    ],
    onde: ['Três Coroas, no Rio Paranhana (RS)', 'Brotas (SP)', 'Rios de serra em SC e no PR'],
    seguranca: [
      'Colete salva-vidas e capacete o tempo todo',
      'Só com guia credenciado e bote em bom estado',
      'Pergunte o nível das corredeiras antes de ir',
      'Saiba nadar ou avise o guia que não sabe',
    ],
  },
  {
    id: 'parapente',
    nome: 'Parapente',
    icone: 'paper-plane-outline',
    chamada: 'Voar sem motor, vendo a paisagem de cima como um pássaro.',
    porque: [
      'No voo duplo, você não precisa saber nada: o piloto conduz e você aproveita',
      'É silencioso, calmo e a vista é inesquecível',
      'Quem gostar pode fazer curso e virar piloto',
    ],
    onde: ['Pedra Bonita, Rio de Janeiro (RJ)', 'Pico da Ibituruna, Governador Valadares (MG)', 'Rampas de voo na serra do RS e de SC'],
    seguranca: [
      'Voo duplo só com piloto habilitado e instrutor credenciado',
      'Quem manda é o vento: se o piloto cancelar, aceite',
      'Equipamento revisado e paraquedas reserva',
    ],
  },
  {
    id: 'rapel',
    nome: 'Rapel e cachoeirismo',
    icone: 'git-pull-request-outline',
    chamada: 'Descer paredões e cachoeiras pendurado na corda.',
    porque: [
      'Dá uma sensação enorme de conquista ao chegar lá embaixo',
      'Mostra a cachoeira de um ângulo que pouca gente vê',
      'Aprende-se em poucos minutos com o instrutor',
    ],
    onde: ['Cachoeiras da Serra Gaúcha e da Serra Catarinense', 'Chapada Diamantina (BA)'],
    seguranca: [
      'Só com instrutor e equipamento de escalada certificado',
      'Capacete sempre',
      'Depois de chuva forte, cachoeira pode ter cabeça d’água: não desça',
    ],
  },
  {
    id: 'mergulho',
    nome: 'Mergulho',
    icone: 'fish-outline',
    chamada: 'Um mundo inteiro embaixo d’água: peixes, tartarugas e corais.',
    porque: [
      'Com snorkel, qualquer um que sabe boiar já pode ver muita coisa',
      'O batismo com cilindro é feito com instrutor, sem precisar de curso antes',
      'Ensina a cuidar do mar: quem mergulha passa a proteger',
    ],
    onde: ['Fernando de Noronha (PE)', 'Flutuação nos rios de Bonito (MS)', 'Arraial do Cabo (RJ)'],
    seguranca: [
      'Cilindro só com instrutor credenciado; nunca mergulhe sozinho',
      'Não toque nos corais nem nos animais',
      'Depois de mergulho com cilindro, espere pelo menos 18 a 24 horas para voar de avião',
    ],
  },
  {
    id: 'tirolesa',
    nome: 'Tirolesa',
    icone: 'swap-horizontal-outline',
    chamada: 'Atravessar vales e rios pendurado num cabo de aço.',
    porque: [
      'Adrenalina para todas as idades (respeitando os limites do parque)',
      'Vista de cima da mata, dos rios e dos cânions',
      'É um bom primeiro passo para quem ainda tem medo de altura',
    ],
    onde: ['Parques de aventura da Serra Gaúcha e de SC', 'Destinos de natureza como Bonito e Foz do Iguaçu'],
    seguranca: [
      'Cinto, capacete e dois pontos de segurança no cabo',
      'Siga a orientação da equipe na saída e na chegada',
    ],
  },
  {
    id: 'bike',
    nome: 'Pedal e mountain bike',
    icone: 'bicycle-outline',
    chamada: 'Estradas do interior, serra e trilhas sobre duas rodas.',
    porque: [
      'Você vê muito mais do que de carro e cansa menos do que a pé',
      'Dá para fazer em grupo, no fim de semana, perto de casa',
      'Cicloturismo une viagem, exercício e economia',
    ],
    onde: ['Estradas do interior do RS e de SC', 'Caminhos de Pedra e roteiros da Serra Gaúcha'],
    seguranca: ['Capacete sempre', 'Bike revisada, luz e roupa visível', 'Água e ferramentas básicas para furo de pneu'],
  },
];

export const MOTIVOS = [
  { icone: 'battery-charging-outline', titulo: 'Recarregar de verdade', texto: 'A rotina cansa. Mudar de paisagem descansa a cabeça de um jeito que o fim de semana no sofá não consegue.' },
  { icone: 'heart-outline', titulo: 'Memórias valem mais que coisas', texto: 'A gente esquece o que comprou, mas lembra para sempre do pôr do sol, da trilha difícil e da risada no caminho.' },
  { icone: 'people-outline', titulo: 'Tempo de qualidade em família', texto: 'Criança aprende vendo: geografia, história e natureza ao vivo ensinam mais do que qualquer livro.' },
  { icone: 'earth-outline', titulo: 'Conhecer gente e culturas', texto: 'Comida nova, sotaque novo, jeito novo de viver. Viajar abre a cabeça e diminui o preconceito.' },
  { icone: 'barbell-outline', titulo: 'Corpo em movimento', texto: 'Trilha, praia, pedal e cachoeira: em viagem a gente se exercita sem nem perceber.' },
  { icone: 'shield-checkmark-outline', titulo: 'Coragem e confiança', texto: 'Resolver coisas fora do lugar de sempre deixa você mais seguro para os desafios do dia a dia.' },
  { icone: 'storefront-outline', titulo: 'Ajuda quem vive do turismo', texto: 'Cada pousada, guia, restaurante e artesão local que você escolhe leva oportunidade para outra família.' },
  { icone: 'navigate-outline', titulo: 'Não precisa ser longe', texto: 'Para quem é do Sul, serra, cânions e vinícolas ficam a poucas horas de carro. Às vezes o melhor destino é o mais perto.' },
];

export const DICAS = [
  'Defina quanto quer gastar e separe também um valor para imprevistos',
  'Reserve hospedagem e passeios com antecedência nas férias e feriados',
  'Faça seguro viagem, principalmente em viagens de aventura',
  'Leve documento com foto e, para o exterior, confira o que é exigido',
  'Contrate guias e empresas locais e cuide da natureza: não deixe nada além de pegadas',
];

// Fotos do servidor (Wikipédia/Commons com crédito). Guardadas no aparelho durante o uso do app.
let fotosGuardadas = null;
export async function fotosViagens() {
  if (fotosGuardadas) return fotosGuardadas;
  try {
    const r = await api('GET', '/viagens/fotos', undefined, {});
    if (r && typeof r === 'object' && Object.values(r).some(Boolean)) fotosGuardadas = r;
    return r || {};
  } catch (e) {
    return {};
  }
}
