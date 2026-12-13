// Viagens › Inspire-se: destinos, aventuras e motivos para viajar (textos do Realyz).
// As fotos vêm do servidor (/viagens/fotos), pelo mesmo id: tiradas do Commons com o crédito e guardadas no servidor do Realyz.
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'Quem chega pela primeira vez à borda do Itaimbezinho costuma ficar em silêncio. O chão simplesmente acaba, e lá embaixo corre o Rio do Boi, entre paredões de rocha vulcânica que se formaram há milhões de anos. Em dias de neblina, as nuvens entram no cânion e parecem um mar branco; quando abrem, aparecem as cachoeiras caindo direto no vazio.',
      'Cambará do Sul é a porta de entrada. A cidade é pequena, fria e acolhedora, com pousadas de lareira, comida campeira e queijo serrano. Do centro, estradas de chão levam ao Parque Nacional de Aparados da Serra (Itaimbezinho) e ao Parque Nacional da Serra Geral (Fortaleza), onde o mirante, em dia limpo, deixa ver o litoral lá longe.',
      'O passeio combina com quem gosta de caminhar sem pressa. As trilhas da borda são tranquilas e bem marcadas; a do Rio do Boi, por dentro do cânion, é mais puxada, atravessa o rio várias vezes e é feita com guia. Para quem é do Rio Grande do Sul, é uma das viagens mais bonitas que dá para fazer de carro num fim de semana.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'Gramado e Canela vivem do encanto da serra: casas de madeira com jeito europeu, canteiros de hortênsias, cheiro de chocolate pelas ruas e noites frias que pedem fondue. As duas cidades ficam a poucos minutos uma da outra e se completam: Gramado é mais charmosa e movimentada; Canela, mais ligada à natureza.',
      'Em Canela, a estrela é a Cascata do Caracol, que despenca no meio da mata e pode ser vista de mirantes e de uma escadaria para quem tem fôlego. Em Gramado, o passeio clássico é a volta pelo Lago Negro, a Rua Coberta e as lojas do centro, com parada obrigatória nas fábricas de chocolate e cafés coloniais.',
      'O calendário ajuda a escolher a data. No inverno o frio é o grande atrativo; em agosto acontece o Festival de Cinema; e do fim do ano até janeiro o Natal Luz enche as ruas de luzes e espetáculos. Nessas épocas a procura é enorme, então vale garantir a hospedagem cedo.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'O Vale dos Vinhedos, entre Bento Gonçalves, Garibaldi e Monte Belo do Sul, é a paisagem da imigração italiana no Sul: morros cobertos de parreiras, cantinas de pedra e famílias que fazem vinho há gerações. Foi a primeira região do Brasil a ganhar indicação de procedência para os seus vinhos.',
      'O passeio é feito devagar, de vinícola em vinícola, com degustações, conversa com os produtores e almoço farto de comida italiana: sopa de capeletti, galeto, polenta e massas caseiras. Há opções para todos os bolsos, das grandes vinícolas às pequenas cantinas familiares.',
      'Na época da vindima, a colheita da uva, as vinícolas fazem festas e algumas deixam o visitante participar da pisa. Uma dica importante: quem vai degustar não dirige. Vale combinar um motorista, um passeio guiado ou ficar hospedado no próprio vale.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'A Serra Catarinense tem algumas das paisagens mais altas e frias do Brasil. Urubici é a base para conhecer a região: dali saem os caminhos para o Morro da Igreja, a Pedra Furada, cachoeiras escondidas no campo e a famosa Serra do Rio do Rastro, com sua estrada de curvas descendo a encosta.',
      'No inverno, as madrugadas podem ter geada forte e, em alguns anos, até neve, o que atrai gente de todo o país. No resto do ano, o que encanta são os campos de altitude, o céu muito limpo à noite e o silêncio. O mirante da Serra do Rio do Rastro, ao entardecer, é um espetáculo à parte.',
      'As estradas de serra pedem atenção: neblina, pista molhada e curvas fechadas são comuns. Viaje com calma, de dia, e leve roupa de frio de verdade, mesmo fora do inverno. A região também é ótima para cavalgadas, trilhas e para provar a culinária serrana com pinhão.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'Florianópolis é uma ilha com mais de quarenta praias, e cada canto tem um jeito: praias de onda para o surfe, enseadas calmas para crianças, dunas, lagoas e trilhas que levam a praias que só se alcançam a pé ou de barco.',
      'No norte ficam as praias mais agitadas e de água mais morna; no leste, Joaquina e Mole são famosas pelo surfe e pelas dunas, onde se pratica sandboard; a Lagoa da Conceição concentra bares, restaurantes e esportes na água; e o sul guarda a parte mais tranquila, com o Ribeirão da Ilha e suas ostras, herança dos açorianos.',
      'A ilha é ótima no verão, mas fica cheia e o trânsito pesa. Na primavera e no outono o clima ainda é bom, os preços caem e as trilhas ficam mais agradáveis. Escolher a hospedagem perto das praias que você quer conhecer economiza muito tempo.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'As Cataratas do Iguaçu são um conjunto de centenas de quedas d\'água na divisa do Brasil com a Argentina, cercadas de mata atlântica. O barulho, o vento e a névoa da água chegam antes da vista, e a Garganta do Diabo, o ponto onde o rio despenca com mais força, é inesquecível.',
      'Do lado brasileiro, o Parque Nacional do Iguaçu oferece a vista panorâmica, com uma trilha que termina numa passarela sobre a água. Do lado argentino, as passarelas passam por cima e por dentro das quedas, numa experiência mais próxima. Vale reservar um dia para cada lado.',
      'Foz do Iguaçu tem ainda o passeio de barco que chega perto das quedas, o Parque das Aves e a Usina de Itaipu. Leve capa de chuva ou roupa que possa molhar, e documento de identidade para cruzar a fronteira.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'Bonito ficou famosa pela água tão transparente que parece não existir. Nos rios da região, cheios de peixes, a flutuação com máscara e snorkel deixa a sensação de voar sobre o fundo. Grutas, cachoeiras e lagos azuis completam o roteiro.',
      'Um destaque é a Gruta do Lago Azul, com um lago de cor intensa no fundo da caverna, iluminado pelo sol em certas épocas do ano. Há também o Abismo Anhumas, para quem encara descer de rapel até um lago subterrâneo, e várias cachoeiras com trilhas fáceis.',
      'Bonito é um exemplo de turismo organizado: os passeios têm número limitado de visitantes e são feitos com guias credenciados, o que protege a natureza. Por isso é preciso reservar com antecedência e seguir as regras, como não usar protetor solar antes de entrar nos rios.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'A Chapada Diamantina, no coração da Bahia, é um paraíso para quem gosta de caminhar. Serras, cânions, cachoeiras, poços de água azul e cavernas se espalham por uma região enorme, e as cidades históricas lembram o tempo do garimpo de diamantes.',
      'Lençóis é a cidade mais procurada para se hospedar. Entre os passeios mais conhecidos estão o Morro do Pai Inácio, com o pôr do sol mais famoso da região, a Cachoeira da Fumaça, o Poço Encantado e o Poço Azul, além de travessias de vários dias como a do Vale do Pati.',
      'As distâncias entre os atrativos são grandes e muitas trilhas exigem preparo. O ideal é ficar pelo menos alguns dias e contratar guias locais, que conhecem os caminhos, as condições dos rios e as histórias da região.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'Os Lençóis Maranhenses parecem outro planeta: dunas brancas até onde a vista alcança e, entre elas, lagoas de água doce verde e azul que se formam com a chuva. A paisagem muda ao longo do ano, porque as lagoas enchem na estação chuvosa e vão secando depois.',
      'Barreirinhas é a principal porta de entrada. De lá saem os passeios de veículo 4x4 até as lagoas mais famosas, como a Lagoa Azul e a Lagoa Bonita, e os passeios de barco pelo Rio Preguiças até a vila de Caburé e o farol de Mandacaru.',
      'A melhor época para ver as lagoas cheias costuma ser do meio para o fim do ano, depois das chuvas. Não há sombra nas dunas: leve água, chapéu e protetor solar, e respeite as regras do parque, que protege um ambiente muito frágil.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'O Jalapão, no leste do Tocantins, é uma das regiões mais isoladas e surpreendentes do Brasil. Areia dourada, chapadas, rios de água cristalina e um cerrado imenso formam uma paisagem para quem gosta de aventura de verdade.',
      'Os fervedouros são a grande atração: nascentes onde a água sobe com tanta força que ninguém afunda, por mais que tente. O roteiro inclui ainda as Dunas do Jalapão, a Cachoeira da Velha, a Serra do Espírito Santo e as comunidades que fazem artesanato com o capim-dourado.',
      'As estradas são de areia e cascalho, então o passeio é feito em veículo 4x4, quase sempre com agência e guia. A estrutura é simples, as distâncias são longas e o sinal de celular é raro: planejar bem faz toda a diferença.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'Fernando de Noronha é um arquipélago no meio do Atlântico, com algumas das praias mais bonitas do mundo e uma vida marinha impressionante. Golfinhos, tartarugas e peixes coloridos fazem parte do dia a dia de quem mergulha ou faz snorkel.',
      'A Baía do Sancho, cercada por falésias, é sempre citada entre as praias mais lindas do planeta. O Mirante dos Golfinhos, a Baía dos Porcos e o Morro Dois Irmãos estão entre os cenários mais fotografados. Há passeios de barco, trilhas guiadas e mergulho com cilindro para todos os níveis.',
      'Por ser área protegida, a ilha cobra uma taxa diária de preservação de cada visitante, além do ingresso do parque nacional. O número de visitantes é controlado e a hospedagem é concorrida: reserve com antecedência e coloque essas taxas na conta da viagem.',
    ],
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
    // Reportagem do Realyz (texto próprio).
    materia: [
      'O Rio de Janeiro junta, numa só cidade, praia, montanha, floresta e muita história. Poucos lugares do mundo têm uma paisagem tão marcante, e quase todo passeio termina com uma vista de cartão-postal.',
      'Os clássicos não decepcionam: o bondinho do Pão de Açúcar ao entardecer, o Cristo Redentor no alto do Corcovado, as praias de Copacabana e Ipanema e a Floresta da Tijuca, uma das maiores florestas urbanas do mundo. Para quem gosta de trilha, morros como o Dois Irmãos e a Pedra da Gávea oferecem vistas incríveis.',
      'No centro, a cidade mostra o lado histórico, com o Theatro Municipal, a Escadaria Selarón e a região do Porto Maravilha. Como em qualquer cidade grande, vale andar atento, usar transporte de confiança e preferir passeios guiados nas trilhas.',
    ],
  },
  {
    id: 'missoes',
    nome: 'Ruínas de São Miguel das Missões',
    lugar: 'São Miguel das Missões, RS',
    regiao: 'Sul',
    tags: ['História', 'Família', 'Cultura'],
    icone: 'library-outline',
    chamada: 'As ruínas de pedra de um povo guarani-jesuíta, sob o céu do Noroeste gaúcho.',
    resumo:
      'O Sítio Arqueológico de São Miguel Arcanjo é Patrimônio Mundial da Unesco e guarda o que restou de uma das reduções jesuítico-guaranis dos séculos XVII e XVIII. Fica a poucas horas de Passo Fundo, perfeito para um fim de semana.',
    fazer: [
      'Caminhar pelas ruínas da igreja de pedra e pelo sítio arqueológico',
      'Assistir ao espetáculo de som e luz, à noite, entre as ruínas',
      'Visitar o museu com as imagens sacras esculpidas pelos guaranis',
      'Conhecer a Rota Missões, com outros sítios da região',
    ],
    epoca: 'O ano todo. Primavera e outono são mais agradáveis; no verão o calor aperta no meio do dia.',
    dica: 'Fique para a noite: o espetáculo de som e luz é a melhor parte da visita.',
    cidade: 'São Miguel das Missões',
    materia: [
      'No meio do campo, no Noroeste do Rio Grande do Sul, a fachada de pedra de uma igreja de mais de trezentos anos aparece de repente na paisagem. É o que sobrou de São Miguel Arcanjo, uma das reduções onde guaranis e padres jesuítas viveram e construíram juntos, num dos capítulos mais marcantes da história do Sul.',
      'Andar pelas ruínas é andar por uma cidade inteira: a praça, a igreja, o lugar das casas e das oficinas. O museu ao lado guarda santos de madeira esculpidos pelas mãos dos guaranis, com traços que misturam as duas culturas. À noite, o espetáculo de som e luz conta essa história projetada nas próprias pedras.',
      'Para quem é de Passo Fundo e da região, é uma viagem curta, de carro, que serve para família, escola e casal. Dá para juntar com outras cidades da Rota Missões e com a culinária campeira da região num roteiro de dois dias.',
    ],
  },
  {
    id: 'torres',
    nome: 'Torres',
    lugar: 'Torres, RS',
    regiao: 'Sul',
    tags: ['Praias', 'Trilhas', 'Família'],
    icone: 'boat-outline',
    chamada: 'A praia gaúcha com falésias, ilha e balão colorido no céu.',
    resumo:
      'Torres é a praia mais diferente do litoral gaúcho: em vez de areia sem fim, tem morros de rocha que entram no mar, mirantes e a Ilha dos Lobos logo em frente. Em maio, o festival de balonismo enche o céu de cores.',
    fazer: [
      'Parque Estadual da Guarita, com as torres de pedra e a Praia da Guarita',
      'Subir o Morro do Farol para ver a cidade e o mar',
      'Passeio de barco pelo Rio Mampituba até o mar',
      'Festival Internacional de Balonismo, no outono',
    ],
    epoca: 'Verão para praia; outono para o festival de balões e para fugir do movimento.',
    dica: 'Chegue cedo ao Parque da Guarita nos fins de semana de verão: o estacionamento lota.',
    cidade: 'Torres',
    materia: [
      'O litoral gaúcho é conhecido pelas praias retas e pelo vento, mas Torres quebra a regra. Ali, paredões de rocha vulcânica avançam sobre o mar e formam as "torres" que dão nome à cidade, com mirantes de onde se vê a areia, as ondas e, ao longe, a Ilha dos Lobos.',
      'O Parque Estadual da Guarita é o cartão-postal: trilhas curtas levam ao alto das pedras e a prainhas escondidas entre elas. O Morro do Farol e o Morro das Furnas completam o roteiro de vistas, e o Rio Mampituba, na divisa com Santa Catarina, rende passeios de barco tranquilos.',
      'No outono, quando a temporada acaba, a cidade ganha outra cara com o festival de balonismo, que reúne pilotos de vários países. É uma boa época para quem quer praia sem lotação e um céu cheio de balões.',
    ],
  },
  {
    id: 'pomerode',
    nome: 'Pomerode e o Vale Europeu',
    lugar: 'Pomerode, SC',
    regiao: 'Sul',
    tags: ['Família', 'Gastronomia', 'Cultura'],
    icone: 'home-outline',
    chamada: 'Casas enxaimel, cuca, chope artesanal e um jeitinho de Alemanha no Brasil.',
    resumo:
      'Pomerode é conhecida como a cidade mais alemã do Brasil. Faz parte do Vale Europeu catarinense, junto com Blumenau, e encanta pela arquitetura enxaimel, pelos jardins floridos e pela comida típica.',
    fazer: [
      'Rota do Enxaimel, com as casas antigas no meio do verde',
      'Zoológico de Pomerode, um dos mais antigos do Sul',
      'Cervejarias artesanais e cafés coloniais do Vale',
      'Festas típicas, como a Oktoberfest de Blumenau, em outubro',
    ],
    epoca: 'O ano todo. Outubro tem as festas típicas; a primavera deixa os jardins floridos.',
    dica: 'Reserve um dia só para a Rota do Enxaimel de carro ou bicicleta, sem pressa.',
    cidade: 'Pomerode',
    materia: [
      'Chegar a Pomerode é como entrar num livro de histórias: casas com madeira aparente cruzando as paredes brancas, jardins caprichados e placas com nomes alemães. A cidade foi colonizada por imigrantes pomeranos e ainda guarda a língua, as festas e os costumes deles.',
      'O melhor programa é a Rota do Enxaimel, uma estrada rural com dezenas dessas construções, muitas ainda com famílias morando. Depois, a mesa farta: cuca, linguiça, marreco recheado e café colonial, com cerveja artesanal das fábricas da região.',
      'Pomerode fica a poucos minutos de Blumenau, e juntas formam o Vale Europeu, um roteiro ótimo para família. Em outubro, as festas típicas tomam conta das cidades, com música, dança e desfiles.',
    ],
  },
  {
    id: 'ouropreto',
    nome: 'Ouro Preto',
    lugar: 'Ouro Preto, MG',
    regiao: 'Sudeste',
    tags: ['História', 'Cultura', 'Casal'],
    icone: 'business-outline',
    chamada: 'Ladeiras de pedra, igrejas douradas e a história do Brasil em cada esquina.',
    resumo:
      'Ouro Preto foi uma das cidades mais ricas do país na época do ouro e hoje é Patrimônio Mundial da Unesco. O centro histórico parece parado no tempo, com igrejas barrocas, casarões e obras de Aleijadinho.',
    fazer: [
      'Igrejas de São Francisco de Assis e do Pilar',
      'Museu da Inconfidência, na Praça Tiradentes',
      'Descer numa mina de ouro antiga',
      'Esticar até Mariana e outras cidades históricas da Estrada Real',
    ],
    epoca: 'De abril a setembro, com menos chuva. O Carnaval e a Semana Santa são famosos, mas lotam.',
    dica: 'Use tênis confortável: as ladeiras de pedra são muito íngremes.',
    cidade: 'Ouro Preto',
    materia: [
      'Em Ouro Preto, o melhor jeito de passear é se perder. As ruas de pedra sobem e descem entre casarões coloniais, e a cada curva aparece mais uma igreja, com a torre recortada contra as montanhas de Minas Gerais.',
      'Por dentro, as igrejas impressionam pelo ouro e pela arte barroca de mestres como Aleijadinho e Mestre Ataíde. A Praça Tiradentes é o coração da cidade e lembra a Inconfidência Mineira, um dos episódios mais conhecidos da história do Brasil.',
      'A cidade também é universitária e animada, com repúblicas de estudantes, bares e festas. Com dois ou três dias, dá para juntar Ouro Preto, Mariana e outros pontos da Estrada Real, numa viagem que mistura história, comida mineira e paisagem.',
    ],
  },
  {
    id: 'paraty',
    nome: 'Paraty',
    lugar: 'Paraty, RJ',
    regiao: 'Sudeste',
    tags: ['Praias', 'Cultura', 'Casal'],
    icone: 'boat-outline',
    chamada: 'Centro histórico colonial, mar verde-esmeralda e passeio de escuna entre ilhas.',
    resumo:
      'Paraty junta um dos centros históricos mais bem conservados do Brasil com uma baía cheia de ilhas e praias. O entorno, com a Mata Atlântica e as cachoeiras da serra, completa o roteiro.',
    fazer: [
      'Passear a pé pelo centro histórico, sem carros',
      'Passeio de escuna pelas ilhas e praias da baía',
      'Cachoeiras e alambiques no caminho da serra',
      'Trindade e as piscinas naturais, um pouco mais ao sul',
    ],
    epoca: 'O ano todo. O inverno é mais seco; o verão é a época das praias.',
    dica: 'Na maré cheia, algumas ruas do centro alagam de propósito: é o jeito antigo de limpá-las.',
    cidade: 'Paraty',
    materia: [
      'As ruas de pedra irregular de Paraty foram feitas para carroças e pés descalços, e até hoje o centro histórico é só de pedestres. Casarões brancos com portas e janelas coloridas, igrejas simples e lojinhas de artesanato fazem da cidade um passeio a cada passo.',
      'O mar é a outra metade da viagem. Escunas saem do cais todos os dias para uma volta pela baía, com paradas em ilhas e praias de água calma, boas para nadar e mergulhar. Mais ao sul, a vila de Trindade tem praias de onda e piscinas naturais entre as pedras.',
      'Na serra, estradas antigas levam a cachoeiras e a alambiques de cachaça, uma tradição da região. É um destino que agrada casal e família, e que combina bem com Angra dos Reis e Ilha Grande num roteiro maior.',
    ],
  },
  {
    id: 'jeri',
    nome: 'Jericoacoara',
    lugar: 'Jijoca de Jericoacoara, CE',
    regiao: 'Nordeste',
    tags: ['Praias', 'Dunas', 'Aventura'],
    icone: 'sunny-outline',
    chamada: 'Vila de areia, lagoas de água morna e o pôr do sol mais aplaudido do Brasil.',
    resumo:
      'Jericoacoara é uma vila de ruas de areia dentro de um parque nacional, no litoral oeste do Ceará. É famosa pelo vento (ótimo para kitesurf), pelas lagoas e pelo pôr do sol na duna.',
    fazer: [
      'Pôr do sol na Duna do Pôr do Sol',
      'Caminhar até a Pedra Furada na maré baixa',
      'Lagoa do Paraíso e Lagoa Azul, com redes dentro da água',
      'Aulas de kitesurf e windsurf',
    ],
    epoca: 'De julho a dezembro é a época do vento; de janeiro a junho as lagoas ficam mais cheias.',
    dica: 'Confira a tábua de marés antes de ir à Pedra Furada: com a maré alta, o caminho fecha.',
    cidade: 'Jijoca de Jericoacoara',
    materia: [
      'Em Jericoacoara, ninguém anda de sapato. As ruas são de areia, as pousadas ficam entre coqueiros e o dia gira em torno do mar, do vento e das lagoas. Chegar já é uma aventura: o último trecho é feito em veículos próprios para andar nas dunas.',
      'No fim da tarde, quase todo mundo sobe a Duna do Pôr do Sol para ver o sol sumir no mar, e é comum o público aplaudir. Durante o dia, os passeios levam à Pedra Furada, um arco de rocha na beira da praia, e às lagoas da região, onde as redes ficam penduradas dentro da água morna.',
      'O vento constante transformou Jeri num dos lugares preferidos do mundo para kitesurf. Para quem nunca praticou, há escolas na vila. À noite, a praça e as ruas se enchem de restaurantes, música e forró.',
    ],
  },
  {
    id: 'maragogi',
    nome: 'Maragogi e a Rota Ecológica',
    lugar: 'Maragogi, AL',
    regiao: 'Nordeste',
    tags: ['Praias', 'Mergulho', 'Família'],
    icone: 'fish-outline',
    chamada: 'Piscinas naturais no meio do mar, água transparente e peixinhos em volta.',
    resumo:
      'No litoral norte de Alagoas, Maragogi é famosa pelas galés, piscinas naturais formadas pelos recifes a alguns quilômetros da costa. Perto dali, a Rota Ecológica dos Milagres tem praias calmas e vilas de pescadores.',
    fazer: [
      'Passeio de barco até as piscinas naturais (galés), na maré baixa',
      'Snorkel entre os recifes e os peixes coloridos',
      'Praias de Antunes e Barra Grande',
      'Rota Ecológica de São Miguel dos Milagres e o peixe-boi de Porto de Pedras',
    ],
    epoca: 'De setembro a março, com menos chuva. Os passeios dependem da maré baixa.',
    dica: 'Use protetor solar que não agride os corais e não pise nem toque nos recifes.',
    cidade: 'Maragogi',
    materia: [
      'O mar de Maragogi muda de cor ao longo do dia, do verde ao azul-turquesa. A alguns quilômetros da praia, quando a maré baixa, os recifes formam piscinas naturais de água clara e morna, cheias de peixes, que dá para ver só de máscara e snorkel.',
      'Os barcos saem cedo e voltam antes de a maré subir. Em terra, as praias de Antunes e Barra Grande são tranquilas, com coqueirais e bancos de areia. Um pouco ao sul, a Rota Ecológica de São Miguel dos Milagres reúne pousadas charmosas e vilas de pescadores.',
      'Em Porto de Pedras, um projeto de conservação cuida do peixe-boi-marinho, um dos animais mais ameaçados do litoral brasileiro, e é possível conhecer o trabalho. É um destino para descansar, ideal para família e casal.',
    ],
  },
  {
    id: 'pantanal',
    nome: 'Pantanal',
    lugar: 'Poconé, MT e Miranda, MS',
    regiao: 'Centro-Oeste',
    tags: ['Natureza', 'Aventura', 'Família'],
    icone: 'paw-outline',
    chamada: 'A maior planície alagada do mundo e a melhor chance de ver uma onça-pintada.',
    resumo:
      'O Pantanal se espalha por Mato Grosso e Mato Grosso do Sul e é um dos lugares do planeta com mais vida selvagem à vista: jacarés, capivaras, araras, tuiuiús e, com sorte, a onça-pintada.',
    fazer: [
      'Safári fotográfico pela Estrada Transpantaneira (MT)',
      'Passeio de barco para ver onças às margens dos rios',
      'Cavalgada e pesca esportiva nas fazendas pantaneiras',
      'Focagem noturna para ver os animais da noite',
    ],
    epoca: 'De julho a outubro, na seca, os animais se juntam perto da água e são mais fáceis de ver.',
    dica: 'Vá com guia local credenciado e respeite a distância dos animais.',
    cidade: 'Poconé',
    materia: [
      'No Pantanal, a natureza não se esconde. Logo nas primeiras horas é comum cruzar com jacarés tomando sol, capivaras em família e bandos de araras e tuiuiús, a ave símbolo da região. A planície, que enche na época das chuvas e seca no inverno, reúne uma das maiores concentrações de animais das Américas.',
      'A grande estrela é a onça-pintada. Nos rios da região de Porto Jofre, no fim da Transpantaneira, barcos com guias experientes encontram as onças com frequência na beira d\'água, numa experiência que atrai fotógrafos do mundo todo.',
      'A hospedagem fica em fazendas e pousadas pantaneiras, com comida caseira, cavalgadas e passeios ao amanhecer e ao anoitecer, quando os bichos estão mais ativos. É uma viagem de natureza para todas as idades, desde que feita com respeito e com guia.',
    ],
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

// Fotos do servidor (Wikipédia/Commons com crédito, salvas no servidor do Realyz). Guardadas no
// aparelho por 10 min: o servidor vai somando fotos novas na galeria e as que faltavam chegam depois.
let fotosGuardadas = null;
let fotosAte = 0;
export async function fotosViagens() {
  if (fotosGuardadas && Date.now() < fotosAte) return fotosGuardadas;
  try {
    const r = await api('GET', '/viagens/fotos', undefined, {});
    if (r && typeof r === 'object' && Object.values(r).some(Boolean)) (fotosGuardadas = r), (fotosAte = Date.now() + 10 * 60000);
    return r || {};
  } catch (e) {
    return {};
  }
}
