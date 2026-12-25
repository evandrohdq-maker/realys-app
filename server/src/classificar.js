// Setor da Loja de cada produto, pelo nome (ex.: "Fone Bluetooth" → Eletrônicos › TV e áudio).
// Usado quando os produtos chegam de fora (Bling do fornecedor) e nos que foram cadastrados sem setor.
// A lista é a mesma do app (src/productClass.js): mudou lá, mude aqui (o teste confere).
export const PRODUCT_CLASSES = [
  // Eletrônicos
  ['eletronicos', 'celulares', 'celular smartphone iphone galaxy motorola xiaomi redmi telefone'],
  ['eletronicos', 'informatica', 'notebook computador pc monitor teclado mouse impressora tablet ipad ssd hd processador placa webcam roteador'],
  ['eletronicos', 'tvaudio', 'tv televisão televisor smart caixa de som fone headphone headset soundbar rádio projetor home theater'],
  ['eletronicos', 'games', 'videogame console playstation ps5 xbox nintendo switch controle jogo game'],
  ['eletronicos', 'smarthome', 'alexa echo câmera de segurança wi-fi tomada inteligente lâmpada inteligente fechadura digital'],
  ['eletronicos', 'acessorios', 'carregador cabo usb capinha capa película power bank adaptador pendrive cartão de memória smartwatch'],
  // Vestuário
  ['vestuario', 'calcados', 'tênis sapato sandália chinelo bota sapatênis rasteira salto scarpin mocassim chuteira crocs tamanco'],
  ['vestuario', 'feminino', 'vestido saia blusa feminina cropped feminino lingerie sutiã calcinha body macaquinho'],
  ['vestuario', 'masculino', 'camisa masculina bermuda calça jeans polo terno gravata cueca masculino camiseta moletom jaqueta casaco blazer'],
  ['vestuario', 'infantil', 'infantil criança kids menino menina juvenil'],
  ['vestuario', 'fitness', 'legging top esportivo shorts de corrida dry fit roupa de academia regata fitness'],
  ['vestuario', 'acessorios', 'boné bolsa mochila cinto óculos de sol carteira chapéu lenço'],
  // Utensílios domésticos
  ['casa', 'cozinha', 'panela frigideira faqueiro talheres assadeira tábua escorredor garrafa térmica pote'],
  ['casa', 'mesa', 'pratos copos taças jogo de jantar xícaras toalha de mesa sousplat'],
  ['casa', 'eletroportateis', 'air fryer liquidificador batedeira cafeteira sanduicheira mixer ferro de passar aspirador panela elétrica processador de alimentos'],
  ['casa', 'cama', 'lençol edredom travesseiro toalha jogo de cama cobertor manta fronha roupão'],
  ['casa', 'limpeza', 'vassoura rodo balde detergente lixeira pano mop'],
  ['casa', 'organizacao', 'organizador cesto caixa organizadora cabide prateleira sapateira'],
  // Eletrodomésticos
  ['eletrodomesticos', 'geladeiras', 'geladeira refrigerador freezer frigobar adega'],
  ['eletrodomesticos', 'lavadoras', 'máquina de lavar lavadora lava e seca secadora tanquinho'],
  ['eletrodomesticos', 'lavaloucas', 'lava-louças lava louças'],
  ['eletrodomesticos', 'fogoes', 'fogão cooktop coifa depurador'],
  ['eletrodomesticos', 'fornos', 'forno micro-ondas microondas forno elétrico'],
  ['eletrodomesticos', 'climatizacao', 'ar-condicionado ar condicionado ventilador climatizador aquecedor purificador'],
  // Móveis e decoração
  ['moveis', 'sala', 'sofá rack estante poltrona mesa de centro painel puff'],
  ['moveis', 'quarto', 'cama box guarda-roupa colchão cômoda criado-mudo cabeceira beliche'],
  ['moveis', 'cozinhamov', 'mesa de jantar armário de cozinha banqueta balcão'],
  ['moveis', 'escritorio', 'escrivaninha cadeira gamer escritório gaveteiro'],
  ['moveis', 'decoracao', 'quadro cortina espelho vaso almofada persiana'],
  ['moveis', 'iluminacao', 'luminária lustre abajur pendente arandela'],
  ['moveis', 'tapetes', 'tapete passadeira capacho'],
  ['moveis', 'externa', 'varanda espreguiçadeira cadeira de piscina ombrelone'],
  // Beleza e saúde
  ['beleza', 'perfumes', 'perfume colônia eau de parfum body splash desodorante'],
  ['beleza', 'maquiagem', 'maquiagem batom base rímel máscara de cílios sombra blush pó corretivo delineador'],
  ['beleza', 'cabelos', 'shampoo condicionador máscara capilar secador de cabelo chapinha prancha babyliss tintura escova'],
  ['beleza', 'pele', 'hidratante protetor solar sabonete creme sérum esfoliante loção'],
  ['beleza', 'barbearia', 'barbeador máquina de cortar cabelo aparador barba pomada óleo de barba barbear'],
  ['beleza', 'unhas', 'esmalte alicate de unha lixa cabine led unhas'],
  ['beleza', 'farmacia', 'termômetro medidor de pressão curativo máscara cirúrgica inalador oxímetro'],
  ['beleza', 'suplementos', 'whey proteína creatina vitamina colágeno suplemento'],
  // Esporte e lazer
  ['esporte', 'academia', 'halter haltere halteres anilha barra esteira ergométrica colchonete elástico kettlebell'],
  ['esporte', 'bike', 'bicicleta bike pedal câmara de ar ciclismo'],
  ['esporte', 'futebol', 'bola de futebol trave caneleira luva de goleiro uniforme de time'],
  ['esporte', 'quadra', 'raquete bola de tênis vôlei basquete beach tennis rede'],
  ['esporte', 'camping', 'barraca saco de dormir lanterna cooler mochila de trilha'],
  ['esporte', 'pesca', 'vara de pesca molinete carretilha anzol isca linha de pesca'],
  ['esporte', 'aquaticos', 'piscina inflável boia óculos de natação prancha guarda-sol'],
  ['esporte', 'radicais', 'skate patins patinete longboard'],
  ['esporte', 'lutas', 'luva de boxe saco de pancada kimono protetor bucal'],
  // Bebês
  ['bebes', 'passeio', 'carrinho de bebê bebê-conforto canguru sling'],
  ['bebes', 'quarto', 'berço móbile trocador cômoda de bebê'],
  ['bebes', 'enxoval', 'body de bebê macacão de bebê manta de bebê enxoval saída de maternidade'],
  ['bebes', 'higiene', 'fralda lenço umedecido banheira pomada de assadura'],
  ['bebes', 'alimentacao', 'mamadeira chupeta bico babador cadeira de alimentação esterilizador'],
  ['bebes', 'seguranca', 'cadeirinha de carro babá eletrônica protetor de tomada'],
  ['bebes', 'brincar', 'tapete de atividades chocalho mordedor andador'],
  // Pet
  ['pet', 'racao', 'ração petisco sachê bifinho'],
  ['pet', 'caes', 'cachorro cão canino'],
  ['pet', 'gatos', 'gato felino arranhador areia de gato'],
  ['pet', 'aves', 'gaiola alpiste calopsita pássaro'],
  ['pet', 'peixes', 'aquário filtro de aquário peixe'],
  ['pet', 'roedores', 'hamster porquinho-da-índia coelho roedor'],
  ['pet', 'higienepet', 'tapete higiênico shampoo pet antipulgas vermífugo'],
  ['pet', 'acessoriospet', 'coleira guia caminha pet comedouro bebedouro casinha'],
  // Auto e moto
  ['automotivo', 'pecas', 'pastilha de freio amortecedor filtro de ar vela correia bateria automotiva'],
  ['automotivo', 'pneus', 'pneu roda calota'],
  ['automotivo', 'som', 'som automotivo multimídia alto-falante módulo central multimídia'],
  ['automotivo', 'acessoriosauto', 'capa de banco tapete automotivo suporte veicular aspirador automotivo câmera de ré'],
  ['automotivo', 'moto', 'moto relação escapamento retrovisor de moto baú de moto'],
  ['automotivo', 'capacetes', 'capacete jaqueta de moto luva de moto viseira'],
  ['automotivo', 'oleos', 'óleo de motor fluido aditivo lubrificante'],
  // Construção e ferramentas
  ['construcao', 'eletricas', 'furadeira parafusadeira serra elétrica esmerilhadeira lixadeira tupia martelete'],
  ['construcao', 'manuais', 'martelo chave de fenda alicate trena nível serrote jogo de chaves'],
  ['construcao', 'materiais', 'cimento argamassa tijolo bloco piso porcelanato azulejo telha areia'],
  ['construcao', 'eletrica', 'fio cabo elétrico disjuntor tomada interruptor lâmpada led'],
  ['construcao', 'hidraulica', 'torneira chuveiro registro cano tubo pvc vaso sanitário pia caixa d’água'],
  ['construcao', 'pintura', 'tinta rolo pincel massa corrida verniz'],
  ['construcao', 'jardim', 'mangueira cortador de grama vaso de planta terra adubo regador tesoura de poda'],
  ['construcao', 'seguranca', 'luva de proteção capacete de obra óculos de proteção bota de segurança'],
  // Livros e papelaria
  ['livros', 'livros', 'livro romance biografia autoajuda'],
  ['livros', 'biblias', 'bíblia devocional'],
  ['livros', 'religiosos', 'livro cristão evangélico católico'],
  ['livros', 'escolar', 'caderno lápis caneta borracha estojo mochila escolar apontador'],
  ['livros', 'escritorio', 'agenda grampeador pasta fichário papel sulfite calculadora'],
  ['livros', 'arte', 'tela pincel tinta guache lápis de cor aquarela'],
  // Brinquedos
  ['brinquedos', 'bonecas', 'boneca barbie casinha de boneca'],
  ['brinquedos', 'carrinhos', 'carrinho hot wheels pista controle remoto drone de brinquedo'],
  ['brinquedos', 'educativos', 'lego blocos de montar quebra-cabeça educativo'],
  ['brinquedos', 'tabuleiro', 'jogo de tabuleiro dominó xadrez baralho uno'],
  ['brinquedos', 'pelucias', 'pelúcia urso de pelúcia'],
  ['brinquedos', 'arlivre', 'escorregador balanço piscina de bolinha bicicleta infantil'],
  ['brinquedos', 'colecionaveis', 'action figure miniatura colecionável boneco'],
  // Instrumentos musicais
  ['musica', 'cordas', 'violão guitarra baixo ukulele cavaquinho violino'],
  ['musica', 'teclas', 'teclado piano teclas arranjador sintetizador'],
  ['musica', 'percussao', 'bateria pandeiro cajón surdo tambor'],
  ['musica', 'sopro', 'flauta saxofone trompete gaita'],
  ['musica', 'audio', 'microfone mesa de som caixa amplificada amplificador'],
  ['musica', 'acessoriosmus', 'corda de violão palheta afinador estante de partitura capotraste'],
  // Joias e relógios
  ['joias', 'aneis', 'anel aliança solitário'],
  ['joias', 'colares', 'colar corrente gargantilha pingente'],
  ['joias', 'brincos', 'brinco argola'],
  ['joias', 'pulseiras', 'pulseira bracelete tornozeleira'],
  ['joias', 'relogios', 'relógio'],
  ['joias', 'bijuterias', 'bijuteria semijoia folheado'],
  // Vários
  ['varios', 'presentes', 'presente cesta caneca personalizada'],
  ['varios', 'festas', 'balão bexiga decoração de festa vela de aniversário descartáveis'],
];

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const palavras = (s) => norm(s).split(/[^a-z0-9-]+/).filter((w) => w.length > 2 || w === 'tv' || w === 'pc');
const igual = (a, b) => a === b || a === b + 's' || b === a + 's' || a === b + 'es' || b === a + 'es';
// Palavras que sozinhas não dizem o setor ("jogo de panelas" não é videogame; "preto", "kit"...).
const VAGAS = new Set(['jogo', 'mesa', 'capa', 'base', 'smart', 'maquina', 'caixa', 'mascara', 'agua', 'som', 'kit', 'para', 'com', 'sem', 'casa', 'controle', 'suporte', 'corrida', 'luva', 'tela', 'cabo', 'sol']);
const EXPRESSOES = [
  [/caixa de som|soundbar|fone|headset/, 'eletronicos', 'tvaudio'], [/air ?fryer|fritadeira/, 'casa', 'eletroportateis'], [/jogo de (cama|lencol)/, 'casa', 'cama'],
  [/jogo de (panelas?|facas?|talheres)/, 'casa', 'cozinha'], [/toalha de mesa|jogo de jantar/, 'casa', 'mesa'], [/maquina de lavar|lava e seca/, 'eletrodomesticos', 'lavadoras'],
  [/lava[- ]loucas?/, 'eletrodomesticos', 'lavaloucas'], [/micro-?ondas/, 'eletrodomesticos', 'fornos'], [/ar[- ]condicionado/, 'eletrodomesticos', 'climatizacao'],
  [/mesa de jantar/, 'moveis', 'cozinhamov'], [/cama box|guarda-roupa/, 'moveis', 'quarto'], [/(capa|capinha|pelicula|suporte|cabo|carregador).*(celular|iphone|samsung|galaxy|usb|tipo[- ]c)/, 'eletronicos', 'acessorios'],
  [/smart ?watch|relogio inteligente|power ?bank/, 'eletronicos', 'acessorios'], [/smart ?tv/, 'eletronicos', 'tvaudio'], [/camera.*(seguranca|wi-?fi|ip)/, 'eletronicos', 'smarthome'],
  [/controle.*(ps[345]|xbox|playstation|switch)/, 'eletronicos', 'games'], [/maquina de cortar|aparador de (pelos|barba)/, 'beleza', 'barbearia'], [/secador de cabelo|chapinha|babyliss/, 'beleza', 'cabelos'],
  [/protetor solar/, 'beleza', 'pele'], [/carrinho de bebe|bebe conforto/, 'bebes', 'passeio'], [/controle remoto.*(carro|carrinho)|(carro|carrinho).*controle remoto/, 'brinquedos', 'carrinhos'],
  [/quebra-?cabeca|blocos? de montar/, 'brinquedos', 'educativos'], [/som automotivo|central multimidia/, 'automotivo', 'som'], [/tapete higienico|areia (de|para) gato/, 'pet', 'higienepet'],
  [/bola de (futebol|campo|futsal)/, 'esporte', 'futebol'], [/vara de pesca|molinete/, 'esporte', 'pesca'], [/lampada (de )?led/, 'construcao', 'eletrica'],
];
const PREPARADAS = PRODUCT_CLASSES.map(([setor, grupo, ex]) => ({ setor, grupo, w: palavras(ex) }));
export const SETORES = Object.fromEntries(PRODUCT_CLASSES.map(([s]) => [s, [...new Set(PRODUCT_CLASSES.filter((x) => x[0] === s).map((x) => x[1]))]]));

// Devolve { setor, grupo } ou null (aí o produto fica em "Vários" e a loja pode escolher).
export function classificar(nome, descricao = '') {
  const n = norm(nome);
  for (const [re, setor, grupo] of EXPRESSOES) if (re.test(n)) return { setor, grupo };
  const nw = palavras(nome);
  const dw = palavras(descricao).slice(0, 60);
  let melhor = null;
  for (const c of PREPARADAS) {
    let p = 0;
    nw.forEach((w, i) => !VAGAS.has(w) && c.w.some((e) => igual(w, e)) && (p += i === 0 ? 4 : 2));
    if (p) new Set(dw).forEach((w) => !VAGAS.has(w) && c.w.some((e) => igual(w, e)) && (p += 0.5));
    if (p > 0 && (!melhor || p > melhor.p)) melhor = { setor: c.setor, grupo: c.grupo, p };
  }
  return melhor ? { setor: melhor.setor, grupo: melhor.grupo } : null;
}
export const semAcento = norm;

// Setor e subgrupo escolhidos pela loja (confere se existem). Vazio = deixa o Realyz descobrir.
export function setorValido(setor, grupo) {
  if (!setor || !SETORES[setor]) return null;
  return { setor, grupo: SETORES[setor].includes(grupo) ? grupo : null };
}

// Produtos ainda sem setor (cadastrados antes desta função ou vindos do fornecedor). Comida não entra.
export function classificarPendentes(db, max = 5000) {
  const lista = db.prepare("SELECT id, name, description FROM products WHERE setor IS NULL AND classe IS NULL AND secao IS NULL LIMIT ?").all(max);
  const up = db.prepare('UPDATE products SET setor = ?, grupo = ? WHERE id = ?');
  for (const p of lista) {
    const c = classificar(p.name, p.description) || { setor: 'varios', grupo: null };
    up.run(c.setor, c.grupo, p.id);
  }
  return lista.length;
}
