// Navegação por voz da Lotus: "me leva pro Agro", "abre o Food", "volta pros Stories", "voltar".
// Em vez de só mostrar resultados, a Lotus fecha a caixa e abre a página pedida.
// Sem dependências do React Native, para poder ser testado no computador.
import { norm, soundKey } from './wakeMatch';

// Cada destino: nome falado pela Lotus, para onde vai (go) e jeitos de falar.
// O reconhecimento de voz escreve nomes em inglês de vários jeitos ("Stories" vira
// "histories", "estórias", "istóris"...), por isso as listas são generosas.
const T = (label, go, words) => ({ label, go, words });

export const NAV_TARGETS = [
  // Barra de baixo (Usuário)
  T('Início', { tab: 'stories' }, ['inicio', 'home', 'pagina inicial', 'tela inicial', 'comeco', 'principal']),
  T('Loja', { tab: 'home', top: 'shop', seg: 'vitrine' }, ['shop', 'shopping', 'xop', 'chop', 'shope', 'shopi', 'loja realyz', 'aba loja', 'vitrine']),
  T('Início', { tab: 'stories' }, ['community', 'registros', 'registro', 'comunity', 'comuniti', 'comiuniti', 'kamiuniti', 'stories', 'storys', 'story', 'storis', 'stori', 'historias', 'historia', 'histories', 'history', 'historys', 'estorias', 'estoria', 'estoris', 'istoris', 'istori', 'storie', 'stores', 'status']),
  T('Páginas', { tab: 'paginas' }, ['paginas', 'paginas de usuarios', 'paginas dos usuarios', 'paginas da comunidade']),
  T('Criar página', { tab: 'paginas', seg: 'minhas', create: true }, ['criar pagina', 'criar uma pagina', 'nova pagina', 'fazer uma pagina']),
  T('Date', { tab: 'encontros' }, ['date', 'deite', 'deit', 'deiti', 'deyt', 'dates', 'encontros', 'encontro', 'namoro', 'namorar', 'match', 'relacionamentos', 'relacionamento', 'paquera']),
  T('Comida', { tab: 'food', cat: 'Todos', q: '' }, ['food', 'fud', 'fudi', 'fude', 'fuud', 'foods', 'comida', 'comidas', 'restaurante', 'restaurantes', 'alimentacao', 'delivery']),
  // Setor de Promoções dentro do Shop e do Food (ofertas relâmpago, cupons e combos).
  T('Promoções da Loja', { tab: 'home', seg: 'promo' }, ['promocoes do shop', 'promocao do shop', 'ofertas do shop', 'ofertas relampago', 'oferta relampago', 'cupons', 'cupom', 'cupons de desconto', 'combos', 'leve mais pague menos']),
  T('Promoções da Comida', { tab: 'food', cat: 'Todos', q: '', seg: 'promo' }, ['promocoes do food', 'promocao do food', 'ofertas do food', 'promocoes de comida', 'ofertas de comida', 'promocoes de restaurante', 'promocoes dos restaurantes', 'promocoes de restaurantes', 'cupons de comida', 'combos de comida']),
  T('Delivery', { tab: 'food', cat: 'Todos', q: '', mode: 'delivery' }, ['delivery', 'deliveri', 'tele entrega', 'teleentrega', 'pedir comida', 'entrega de comida', 'comida em casa']),
  T('Reservas', { tab: 'food', cat: 'Todos', q: '', mode: 'reservas' }, ['reservas', 'reserva', 'reservar mesa', 'reservar uma mesa', 'reserva de mesa', 'mesa em restaurante']),
  T('Serviços', { tab: 'servicos' }, ['servicos', 'servico', 'prestadores', 'prestador de servico', 'prestadores de servico']),
  T('Pedidos', { tab: 'pedidos' }, ['pedidos', 'pedido', 'meus pedidos', 'minhas compras', 'compras', 'entregas']),
  T('Perfil', { tab: 'perfil' }, ['perfil', 'meu perfil', 'minha conta', 'conta', 'configuracoes', 'ajustes']),
  T('Estúdio', { tab: 'perfil' }, ['estudio', 'meu estudio', 'portfolio', 'meu portfolio', 'minhas criacoes', 'criacoes']),
  T('Privacidade do perfil', { tab: 'perfil' }, ['privacidade', 'editar perfil', 'editar meu perfil']),
  T('Carteira', { tab: 'perfil', wallet: true }, ['carteira', 'minha carteira', 'carteira digital', 'extrato']),
  // Carrinho é uma janela (não uma aba): a Lotus abre a janela sobre a tela atual
  T('Carrinho', { tab: 'home', cart: true }, ['carrinho', 'meu carrinho', 'cesta', 'minha cesta', 'sacola', 'minha sacola']),
  T('Biometria facial', { tab: 'perfil', biometria: true }, ['biometria', 'biometria facial', 'reconhecimento facial', 'minha biometria', 'fazer biometria', 'fazer minha biometria', 'gerenciar biometria']),
  T('Feed', { tab: 'stories' }, ['feed', 'meu feed', 'feeds']),
  T('Visão geral', { tab: 'geral' }, ['visao geral', 'painel geral', 'resumo do sistema']),
  T('Mercado admin', { tab: 'mercado' }, ['mercado admin', 'gestao do mercado', 'painel do mercado']),

  // Abas do topo do Início
  T('Eventos', { tab: 'home', top: 'eventos' }, ['eventos', 'evento', 'festas', 'baladas', 'balada']),
  T('Negócios', { tab: 'bens' }, ['negocios', 'negocio', 'aba negocios', 'imoveis e veiculos']),
  T('Veículos à venda', { tab: 'bens', kind: 'veiculo-venda' }, ['veiculos', 'veiculo', 'veiculos a venda', 'carros a venda', 'carro a venda', 'comprar carro', 'comprar um carro', 'motos a venda', 'comprar moto', 'comprar uma moto', 'automoveis', 'seminovos']),
  T('Anuncie no Realyz', { tab: 'anuncie' }, ['anunciar', 'anuncie', 'quero anunciar', 'fazer propaganda', 'propaganda', 'publicidade', 'comprar anuncio', 'patrocinar']),
  T('Promoções', { tab: 'home', top: 'promo' }, ['promocoes', 'promocao', 'ofertas', 'oferta']),
  T('Anúncios', { tab: 'home', top: 'anuncios' }, ['anuncios', 'anuncio', 'classificados']),
  T('Ao vivo', { tab: 'home', top: 'lives' }, ['lives', 'live', 'laive', 'laives', 'ao vivo', 'transmissoes', 'transmissao']),
  // Assuntos das lives
  T('Transmissões de gamers', { tab: 'home', top: 'lives', live: 'gamers' }, ['lives de games', 'live de games', 'lives de jogos', 'live de jogo', 'lives gamer', 'gameplay', 'campeonato de games']),
  T('Transmissões de artistas', { tab: 'home', top: 'lives', live: 'artistas' }, ['lives de artistas', 'live de artista', 'show ao vivo', 'shows ao vivo', 'artistas ao vivo']),
  T('Transmissões de cursos', { tab: 'home', top: 'lives', live: 'cursos' }, ['lives de cursos', 'live de curso', 'aula ao vivo', 'aulas ao vivo', 'cursos ao vivo']),
  T('Transmissões de faculdades', { tab: 'home', top: 'lives', live: 'faculdades' }, ['lives de faculdades', 'live de faculdade', 'aula aberta', 'faculdades ao vivo']),
  T('Transmissões de tecnologia', { tab: 'home', top: 'lives', live: 'tecnologia' }, ['lives de tecnologia', 'live de tecnologia', 'tecnologia ao vivo']),
  T('Noticiários', { tab: 'home', top: 'lives', live: 'noticias' }, ['noticiarios', 'noticiario', 'noticias ao vivo', 'jornal ao vivo', 'telejornal', 'lives de noticias']),
  T('Podcasts', { tab: 'home', top: 'lives', live: 'podcasts' }, ['podcasts', 'podcast', 'podcasts ao vivo', 'lives de podcast', 'podicast', 'podcaste']),
  T('Transmissões de compras', { tab: 'home', top: 'lives', live: 'compras' }, ['lives de compras', 'compras ao vivo', 'live de compras', 'lives de lojas']),
  T('Transmissões de esportes', { tab: 'home', top: 'lives', live: 'esportes' }, ['lives de esportes', 'live de esporte', 'esporte ao vivo', 'esportes ao vivo', 'varzea ao vivo', 'futebol de varzea']),
  T('Transmissões de saúde e bem-estar', { tab: 'home', top: 'lives', live: 'saude' }, ['lives de saude', 'lives de treino', 'treino ao vivo', 'yoga ao vivo', 'lives de bem estar']),
  T('Transmissões de fé', { tab: 'home', top: 'lives', live: 'fe' }, ['lives de fe', 'culto ao vivo', 'cultos ao vivo', 'missa ao vivo', 'louvor ao vivo', 'oracao ao vivo', 'lives de igreja']),
  T('Transmissões do agro', { tab: 'home', top: 'lives', live: 'agro' }, ['lives do agro', 'lives de agro', 'agro ao vivo', 'leilao ao vivo', 'leilao de gado', 'leiloes ao vivo']),
  T('Transmissões de negócios', { tab: 'home', top: 'lives', live: 'negocios' }, ['lives de negocios', 'negocios ao vivo', 'rodada de negocios', 'lives de empreendedorismo']),
  T('Transmissões de culinária', { tab: 'home', top: 'lives', live: 'culinaria' }, ['lives de culinaria', 'culinaria ao vivo', 'receita ao vivo', 'churrasco ao vivo', 'lives de receita']),
  T('Transmissões de beleza e moda', { tab: 'home', top: 'lives', live: 'beleza' }, ['lives de beleza', 'lives de moda', 'maquiagem ao vivo', 'beleza ao vivo']),
  T('Transmissões de arte', { tab: 'home', top: 'lives', live: 'arte' }, ['lives de arte', 'arte ao vivo', 'tatuagem ao vivo', 'pintura ao vivo', 'lives de artesanato']),
  T('Transmissões de humor', { tab: 'home', top: 'lives', live: 'humor' }, ['lives de humor', 'humor ao vivo', 'stand up ao vivo', 'standup ao vivo', 'lives de comedia']),
  T('Transmissões de noite e eventos', { tab: 'home', top: 'lives', live: 'noite' }, ['lives de festa', 'festa ao vivo', 'balada ao vivo', 'lives de balada']),
  T('Transmissões da comunidade', { tab: 'home', top: 'lives', live: 'comunidade' }, ['lives da comunidade', 'bate papo ao vivo', 'comunidade ao vivo']),
  T('Meus ingressos', { tab: 'pedidos', seg: 'ingressos' }, ['meus ingressos', 'ingressos comprados', 'meu ingresso', 'minhas passagens', 'minha passagem']),
  T('Minhas assinaturas', { tab: 'pedidos', seg: 'assinaturas' }, ['assinaturas', 'minhas assinaturas', 'assinar gas', 'assinatura de agua', 'assinar diarista', 'marmita da semana']),
  T('Pedir propostas', { tab: 'pedidos', seg: 'propostas' }, ['pedir propostas', 'pedido ao contrario', 'quero propostas', 'receber orcamentos', 'pedir orcamento']),
  T('Score Realyz', { tab: 'perfil' }, ['score', 'meu score', 'score realys', 'minha reputacao']),
  T('Reels', { tab: 'reels' }, ['reels', 'reel', 'videos curtos', 'ver videos', 'videos das lojas']),
  T('Compra coletiva', { tab: 'negocios' }, ['compra coletiva', 'compras coletivas', 'comprar junto']),
  T('Trends', { tab: 'stories', top: 'trends' }, ['trends', 'trend', 'tendencias', 'em alta', 'o que ta bombando', 'o que esta bombando', 'viral', 'virais', 'conteudo de ia', 'videos de ia', 'animes de ia']),
  T('Notícias', { tab: 'stories', top: 'noticias' }, ['news', 'nius', 'nils', 'noticias', 'noticia', 'jornal', 'ultimas noticias', 'o que esta acontecendo']),
  T('Alertas', { tab: 'stories', top: 'noticias', cat: 'alertas' }, ['alertas', 'alerta', 'defesa civil', 'alerta de chuva', 'catastrofe', 'enchente', 'deslizamento', 'alagamento']),
  T('Atrasos de voos e trânsito', { tab: 'transporte' }, ['voos atrasados', 'atraso de voo', 'meu voo', 'aeroporto', 'estrada interditada', 'transito', 'rodovia']),
  T('Imóveis à venda', { tab: 'home', top: 'anuncios', kind: 'imovel-venda' }, ['imoveis', 'imovel', 'imobiliaria', 'imoveis a venda']),
  T('Imóveis para alugar', { tab: 'home', top: 'anuncios', kind: 'imovel-aluguel' }, ['aluguel de imoveis', 'imoveis para alugar', 'locacao de imoveis']),
  T('Aluguel de carros', { tab: 'home', top: 'anuncios', kind: 'carro-aluguel' }, ['aluguel de carros', 'aluguel de carro', 'alugar carro', 'alugar um carro', 'locadora']),
  T('Máquinas à venda', { tab: 'bens', kind: 'maquina-venda' }, ['maquinas a venda', 'maquina a venda', 'comprar maquina', 'comprar uma maquina', 'comprar trator', 'comprar um trator', 'tratores a venda']),
  T('Aluguel de máquinas', { tab: 'home', top: 'anuncios', kind: 'maquina-aluguel' }, ['aluguel de maquinas', 'aluguel de maquina', 'locacao de maquinas']),
  T('Cursos', { tab: 'servicos', seg: 'cursos' }, ['cursos', 'curso', 'cursos online', 'faculdade', 'faculdades', 'faculdade online']),
  T('Atendimento online', { tab: 'servicos', seg: 'online' }, ['atendimento online', 'atendimentos online', 'consulta online', 'consultas online', 'servicos online', 'aba online', 'chamada de video com profissional']),
  T('Visita técnica', { tab: 'servicos', seg: 'visitas' }, ['visita tecnica', 'visitas tecnicas', 'aba visitas', 'aba de visitas']),
  T('Aulas', { tab: 'servicos', seg: 'aulas' }, ['aulas particulares', 'aba aulas', 'aba de aulas']),

  // Comunidade (dentro dos Stories)
  T('Início', { tab: 'stories', seg: 'posts' }, ['comunidade', 'posts', 'postagens', 'feed', 'depoimentos']),
  T('Mensagens', { tab: 'stories', seg: 'msgs' }, ['mensagens', 'mensagem', 'conversas', 'chat', 'bate papo', 'inbox', 'direct']),
  T('Contatos', { tab: 'stories', seg: 'contatos' }, ['contatos', 'contato', 'amigos', 'meus amigos']),

  // Menu ⋮
  T('Agro', { tab: 'agro' }, ['agro', 'agronomia', 'agronegocio', 'agricultura', 'agropecuaria', 'campo']),
  T('Grãos', { tab: 'agro', chain: 'graos' }, ['graos', 'soja', 'milho']),
  T('Café', { tab: 'agro', chain: 'cafe' }, ['cafe', 'cafes', 'cafeicultura']),
  T('Pecuária', { tab: 'agro', chain: 'pecuaria' }, ['pecuaria', 'gado']),
  T('Hortifrúti', { tab: 'agro', chain: 'horti' }, ['hortifruti', 'horti fruti', 'horta']),
  T('Leite', { tab: 'agro', chain: 'leite' }, ['leite', 'laticinios']),
  T('Máquinas agrícolas', { tab: 'agro', seg: 'maquinas' }, ['maquinas agricolas', 'tratores', 'trator']),
  T('Sementes e insumos', { tab: 'agro', seg: 'insumos' }, ['sementes', 'insumos', 'adubo']),
  T('Tecnologia', { tab: 'tecnologia' }, ['tecnologia', 'tech', 'tec', 'tecnologias']),
  T('Inteligência artificial', { tab: 'tecnologia', seg: 'ia' }, ['inteligencia artificial', 'ia']),
  T('Robótica', { tab: 'tecnologia', seg: 'robotica' }, ['robotica', 'robos', 'robo']),
  T('Viagens', { tab: 'hospedagem' }, ['viagens', 'hospedagem', 'hotel', 'hoteis', 'hotelaria', 'pousada', 'pousadas', 'hostel', 'temporada', 'aluguel por temporada', 'reservar quarto', 'minhas reservas', 'passeios', 'turismo']),
  T('Transporte público', { tab: 'transporte' }, ['transporte', 'transporte publico', 'metro', 'transportes']),
  T('Socorro e saúde', { tab: 'socorro' }, ['socorro e saude', 'saude', 'emergencias', 'pagina de socorro']),
  T('Hospitais', { tab: 'socorro', seg: 'hospitais' }, ['hospitais', 'hospital', 'upa', 'pronto socorro']),
  T('Especialistas médicos', { tab: 'socorro', seg: 'especialistas' }, ['medicos', 'medico', 'especialistas', 'especialistas medicos', 'consultas']),
  T('Artistas', { tab: 'artistas', art: 'todos' }, ['artistas', 'artista', 'arte']),
  T('Músicas', { tab: 'artistas', art: 'musica' }, ['musicas', 'musica', 'mp3']),
  T('Empregos', { tab: 'vagas', area: 'todas', seg: 'vagas' }, ['empregos', 'emprego', 'vagas', 'vaga', 'vagas de emprego', 'trabalho']),
  T('Todas as lojas', { tab: 'loja', cat: 'Todos', q: '' }, ['loja', 'lojas', 'todas as lojas']),
  T('Mercado', { tab: 'food', cat: 'Mercado', q: '', seg: 'mercado' }, ['mercado', 'supermercado', 'mercadinho', 'compras do mes', 'feira']),
  T('Bares', { tab: 'food', cat: 'Bares', q: '' }, ['bares', 'bar', 'happy hour', 'barzinho']),
  T('Pizzarias', { tab: 'food', cat: 'Alimentação', q: 'pizza' }, ['pizzaria', 'pizzarias', 'pizza', 'pizzas']),
  T('Hambúrguer', { tab: 'food', cat: 'Alimentação', q: 'burguer' }, ['hamburguer', 'hamburgueria', 'lanches', 'lanche']),
  T('Comida japonesa', { tab: 'food', cat: 'Alimentação', q: 'sushi' }, ['japonesa', 'comida japonesa', 'sushi']),
  T('Doces e cafés', { tab: 'food', cat: 'Doces e cafés', q: '' }, ['doces', 'docerias', 'cafeterias', 'sobremesas']),

  // Setores do Shop e subgrupos
  T('Eletrônicos', { tab: 'eletronicos', group: 'todos' }, ['eletronicos', 'eletronico']),
  T('Celulares', { tab: 'eletronicos', group: 'celulares' }, ['celulares', 'celular', 'smartphones']),
  T('Informática', { tab: 'eletronicos', group: 'informatica' }, ['informatica', 'notebooks', 'computadores']),
  T('Games', { tab: 'eletronicos', group: 'games' }, ['games', 'videogames', 'videogame', 'loja de games', 'jogos de videogame']),
  T('TV e áudio', { tab: 'eletronicos', group: 'tvaudio' }, ['televisoes', 'tv e audio', 'tvs']),
  T('Vestuário', { tab: 'vestuario', group: 'todos' }, ['vestuario', 'roupas', 'roupa', 'moda']),
  T('Moda feminina', { tab: 'vestuario', group: 'feminino' }, ['feminino', 'moda feminina', 'roupas femininas']),
  T('Moda masculina', { tab: 'vestuario', group: 'masculino' }, ['masculino', 'moda masculina', 'roupas masculinas']),
  T('Moda infantil', { tab: 'vestuario', group: 'infantil' }, ['infantil', 'moda infantil', 'roupas infantis']),
  T('Calçados', { tab: 'vestuario', group: 'calcados' }, ['calcados', 'sapatos', 'tenis']),
  T('Utensílios domésticos', { tab: 'casa', group: 'todos' }, ['utensilios', 'utensilios domesticos', 'utilidades domesticas']),
  T('Eletrodomésticos', { tab: 'eletrodomesticos', group: 'todos' }, ['eletrodomesticos', 'eletrodomestico']),
  T('Geladeiras', { tab: 'eletrodomesticos', group: 'geladeiras' }, ['geladeiras', 'geladeira']),
  T('Móveis e decoração', { tab: 'moveis', group: 'todos' }, ['moveis', 'movel', 'moveis e decoracao', 'decoracao']),
  T('Vários', { tab: 'varios', group: 'todos' }, ['varios', 'diversos', 'outros']),
  T('Desapego', { tab: 'desapego' }, ['desapego', 'desapegos', 'usados', 'coisas usadas', 'vender usado', 'brecho']),
  T('Arena Gamer', { tab: 'arena' }, ['arena', 'gamer', 'gamers', 'arena gamer', 'arena gamers', 'arena games', 'arena game', 'arena de games', 'arena de jogos', 'arena geimer', 'arena gueimer', 'meus servidores', 'discord', 'servidor de jogo', 'servidores gamer', 'canal de voz', 'chamar o squad', 'jogar com a galera']),
  T('Hub de Negócios', { tab: 'salas' }, ['hub de negocios', 'hub negocios', 'rub de negocios', 'negocios online', 'salas de negocios', 'sala de negocios', 'salas de atendimento', 'atendimento ao vivo', 'reuniao', 'reunioes', 'sala de reuniao', 'falar com a empresa', 'suporte tecnico ao vivo', 'visita virtual']),
  T('Play', { tab: 'home', top: 'stream' }, ['play', 'plei', 'stream', 'streaming', 'strim', 'estrim', 'radios e tv', 'radio e tv']),
  T('Rádios', { tab: 'home', top: 'stream', stream: 'radios' }, ['radio', 'radios', 'ouvir radio', 'ouvir a radio', 'ouvir uma radio', 'escutar radio', 'escutar a radio', 'radio ao vivo']),
  T('TV online', { tab: 'home', top: 'stream', stream: 'tv' }, ['tv online', 'tv ao vivo', 'televisao online', 'televisao ao vivo', 'canais de tv', 'canal de tv', 'assistir tv', 'assistir televisao']),
  T('Jogos', { tab: 'home', top: 'stream', stream: 'jogos' }, ['jogos', 'joguinhos', 'mini jogos', 'minijogos', 'quero jogar', 'jogar', 'jogo do dia', 'realyz jogos', 'aba jogos']),
  // Partes do menu que a Lotus ainda não conhecia (conferidas uma a uma com o menu em server/test/lotus-caminhos.test.js)
  T('Internet para casa', { tab: 'internet' }, ['internet para casa', 'internet em casa', 'planos de internet', 'plano de internet', 'internet']),
  T('Comida brasileira', { tab: 'food', cat: 'Alimentação', q: '' }, ['brasileira', 'comida brasileira']),
  T('Doces e cafés', { tab: 'food', cat: 'Doces e cafés', q: '' }, ['doces e cafes', 'doces e cafe']),
  T('Apps e sistemas', { tab: 'tecnologia', seg: 'apps' }, ['apps e sistemas', 'criar aplicativo']),
  T('Cursos e eventos de tecnologia', { tab: 'tecnologia', seg: 'cursos' }, ['cursos e eventos', 'cursos de tecnologia']),
  T('Agro é tech', { tab: 'agro', seg: 'agrotech' }, ['agro e tech', 'agrotech', 'tecnologia no agro']),
  T('Máquinas agrícolas', { tab: 'agro', seg: 'maquinas' }, ['maquinas', 'maquinas do agro']),
  T('Direto do produtor', { tab: 'agro', seg: 'producao' }, ['direto do produtor', 'produtor rural']),
  T('Emergência SOS', { tab: 'socorro', seg: 'emergencia' }, ['sos', 'emergencia sos', 'telefones de emergencia']),
  T('Ambulâncias e socorristas', { tab: 'socorro', seg: 'socorristas' }, ['ambulancias e socorristas', 'ambulancias', 'ambulancia', 'socorristas']),
  T('Hotéis e pousadas', { tab: 'hospedagem', tipo: 'hotel' }, ['hoteis e pousadas']),
  T('Casa por temporada', { tab: 'hospedagem', tipo: 'temporada' }, ['casa por temporada', 'casas por temporada', 'casa de temporada']),
  T('Quarto mensal', { tab: 'hospedagem', tipo: 'quarto' }, ['quarto mensal', 'quartos mensais', 'quarto por mes']),
  T('Ônibus da cidade', { tab: 'transporte', scope: 'municipal' }, ['onibus', 'na cidade', 'onibus da cidade', 'onibus municipal']),
  T('Ônibus entre cidades', { tab: 'transporte', scope: 'intermunicipal' }, ['entre cidades', 'onibus entre cidades', 'intermunicipal']),
  T('Ônibus entre estados', { tab: 'transporte', scope: 'interestadual' }, ['entre estados', 'onibus entre estados', 'interestadual']),
  T('Aluguel de carros', { tab: 'home', top: 'anuncios', kind: 'carro-aluguel' }, ['carros e vans', 'aluguel de vans']),
  T('Aluguel de máquinas', { tab: 'home', top: 'anuncios', kind: 'maquina-aluguel' }, ['maquinas e equipamentos']),
  T('Festas promocionais', { tab: 'home', top: 'eventos', group: 'festa-promo' }, ['festas promocionais', 'festa promocional']),
  T('Promoções da noite', { tab: 'home', top: 'eventos', group: 'promo-anuncio' }, ['promocoes da noite']),
  T('Casas noturnas e shows', { tab: 'home', top: 'eventos', group: 'shows' }, ['casas noturnas e shows', 'casas noturnas', 'casa noturna', 'shows']),
  T('Salões e espaços', { tab: 'home', top: 'eventos', group: 'espacos' }, ['saloes e espacos', 'salao de festas', 'saloes de festa']),
  T('Transmissões da noite', { tab: 'home', top: 'lives', live: 'noite' }, ['transmissoes da noite']),
  T('Transmissões de games', { tab: 'home', top: 'lives', live: 'gamers' }, ['transmissoes de games', 'transmissoes de jogos', 'transmissoes gamer']),
  T('Vídeos de artistas', { tab: 'artistas', art: 'video' }, ['videos', 'videos de artistas']),
  T('Obras e exposições', { tab: 'artistas', art: 'obra' }, ['obras e exposicoes', 'obras de arte', 'exposicoes']),
  T('Publicar meu trabalho', { tab: 'pagina' }, ['publicar meu trabalho']),
  T('Vagas no comércio', { tab: 'vagas', area: 'Comércio', seg: 'vagas' }, ['vagas no comercio', 'vagas de comercio']),
  T('Minhas candidaturas', { tab: 'vagas', seg: 'minhas' }, ['minhas candidaturas', 'candidaturas']),
  T('Anunciar vaga', { tab: 'rh' }, ['anunciar vaga', 'anunciar vaga rh', 'rh e vagas']),
  T('Campanhas das ONGs', { tab: 'ongs' }, ['ongs', 'ong', 'campanhas do mes', 'campanhas', 'doacoes', 'doacao', 'criar perfil de ong']),
  T('Desapego', { tab: 'desapego' }, ['anunciar um desapego', 'anunciar desapego', 'ver desapegos']),
  T('Empresas atendendo agora', { tab: 'salas' }, ['empresas atendendo agora', 'empresas atendendo']),
  T('Minhas páginas', { tab: 'paginas', seg: 'minhas' }, ['minhas paginas']),
  T('Minha rádio', { tab: 'radios' }, ['minha radio', 'indexar radio', 'cadastrar radio']),
  T('Pet shop', { tab: 'pet', group: 'todos' }, ['pet', 'pet shop', 'petshop']),
  T('Brinquedos', { tab: 'brinquedos', group: 'todos' }, ['brinquedos', 'brinquedo']),
  T('Beleza e saúde', { tab: 'beleza', group: 'todos' }, ['beleza', 'beleza e saude', 'perfumaria', 'maquiagem', 'cosmeticos']),
  T('Esporte e lazer', { tab: 'esporte', group: 'todos' }, ['esporte', 'esportes', 'artigos esportivos']),
  T('Bebês', { tab: 'bebes', group: 'todos' }, ['bebes', 'bebe', 'enxoval', 'coisas de bebe']),
  T('Auto e moto', { tab: 'automotivo', group: 'todos' }, ['auto e moto', 'autopecas', 'pecas de carro', 'pecas de moto', 'automotivo']),
  T('Construção e ferramentas', { tab: 'construcao', group: 'todos' }, ['construcao', 'material de construcao', 'ferramentas']),
  T('Livros e papelaria', { tab: 'livros', group: 'todos' }, ['livros', 'livraria', 'papelaria', 'material escolar']),
  T('Instrumentos musicais', { tab: 'musica', group: 'todos' }, ['instrumentos', 'instrumentos musicais', 'loja de musica']),
  T('Joias e relógios', { tab: 'joias', group: 'todos' }, ['joias', 'joalheria', 'relogios', 'aliancas']),
  T('Presentes', { tab: 'varios', group: 'presentes' }, ['presentes', 'presente']),

  // Área empresarial (CNPJ)
  T('Painel da empresa', { tab: 'painel' }, ['painel', 'dashboard', 'painel da empresa']),
  T('Estoque', { tab: 'estoque' }, ['estoque', 'meu estoque']),
  T('Caixa', { tab: 'caixa' }, ['caixa', 'fluxo de caixa', 'financeiro']),
  T('Negociações entre empresas', { tab: 'negocios' }, ['negociacoes', 'negociacao', 'b2b', 'negocios b2b', 'negocios entre empresas']),
  T('RH', { tab: 'rh' }, ['rh', 'recursos humanos', 'agaga', 'erre aga']),
  T('Página da empresa', { tab: 'pagina' }, ['pagina da empresa', 'pagina da minha empresa']),
  // Prestador, fornecedor e administrador
  T('Trabalhar', { tab: 'prestar' }, ['trabalhar', 'ficar disponivel', 'corridas']),
  // Cadastro de prestador, empresa com funcionários e mandados de serviço (ficam dentro do painel Trabalhar)
  T('Prestação de serviço', { tab: 'prestar' }, ['prestacao de servico', 'prestacao', 'cadastro de prestador', 'cadastrar prestador', 'cadastrar servico', 'cadastrar meu servico', 'cadastrar meu servico de encanador', 'cadastrar meu servico de eletricista', 'cadastrar meu servico de motorista', 'cadastrar meu servico de motoboy', 'cadastrar meu servico de carro', 'cadastrar meu servico de van', 'cadastrar meu servico de moto', 'cadastrar meu servico de frete', 'mandados', 'mandado', 'mandado de servico', 'mandados de servico', 'funcionarios', 'minha empresa de servico']),
  T('Agenda', { tab: 'agenda' }, ['agenda', 'minha agenda', 'ajenda', 'agendas', 'meus horarios', 'horarios', 'compromissos', 'meus compromissos', 'proximos trabalhos', 'proximos servicos', 'trabalhos feitos', 'servicos feitos', 'calendario']),
  T('Propostas', { tab: 'propostas' }, ['propostas', 'proposta']),
  T('Sistema', { tab: 'sistema' }, ['sistema', 'mapa do sistema']),
  T('Moderação', { tab: 'moderacao' }, ['moderacao', 'denuncias']),
  T('Cadastros', { tab: 'cadastros' }, ['cadastros', 'cadastro', 'aprovacoes', 'aprovacao']),
];

// Palavras que pedem para ir a algum lugar.
const VERBS = new Set([
  'abrir', 'abre', 'abra', 'abri', 'abrindo', 'ir', 'vai', 'va', 'vamos', 'vou', 'leva', 'leve', 'levar', 'levo', 'mostra', 'mostre', 'mostrar',
  'entra', 'entre', 'entrar', 'acessa', 'acesse', 'acessar', 'navega', 'navegue', 'navegar', 'ver', 've', 'exibe', 'exibir', 'abrir', 'editar', 'edita', 'cadastrar', 'cadastra', 'mexer', 'mudar', 'conferir', 'confere', 'fazer', 'faz', 'bora',
  'volta', 'voltar', 'volte', 'retorna', 'retornar', 'retorne', 'pagina', 'aba', 'tela', 'area', 'secao', 'passa', 'passar', 'troca', 'trocar', 'joga', 'bota', 'coloca',
]);
const BACK = new Set(['volta', 'voltar', 'volte', 'retorna', 'retornar', 'retorne', 'anterior', 'atras']);
const WANT = new Set(['quero', 'preciso', 'gostaria', 'queria', 'querendo', 'to', 'agora', 'onde', 'estava']);

// Palavras que não mudam o pedido ("me leva PRA página DO agro, POR FAVOR").
// "quero", "preciso" e "tem" ficam de fora: "quero um hotel" é pedido de busca, com resposta falada.
const FILLER = new Set([
  'a', 'o', 'as', 'os', 'de', 'do', 'da', 'dos', 'das', 'pra', 'pro', 'pras', 'pros', 'para', 'na', 'no', 'nas', 'nos', 'em', 'ao', 'aos', 'ate',
  'me', 'mim', 'eu', 'poderia', 'pode', 'podia', 'por', 'favor', 'agora', 'ai', 'la', 'aqui', 'ali', 'ja', 'logo',
  'minha', 'meu', 'minhas', 'meus', 'uma', 'um', 'e', 'parte', 'app', 'aplicativo', 'realys', 'lotus', 'voce', 'consegue', 'com', 'so', 'rapido',
  'oi', 'ola', 'ei', 'por', 'gentileza', 'direto', 'diretamente', 'pagina', 'aba', 'tela', 'area', 'secao', 'menu', 'categoria', 'sessao', 'que',
]);

const words = (s) => norm(s).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean);
const ALIASES = NAV_TARGETS.flatMap((t, i) => t.words.map((w) => ({ i, w: words(w) })));

// Procura o destino com o nome mais longo que aparece na frase.
function bestTarget(ws) {
  let best = null;
  for (const a of ALIASES) {
    const n = a.w.length;
    for (let s = 0; s + n <= ws.length; s++) {
      let ok = true;
      for (let k = 0; k < n && ok; k++) {
        const heard = ws[s + k];
        const want = a.w[k];
        // Palavras longas também contam pelo som ("istóris" ≈ "stories").
        ok = heard === want || (want.length >= 5 && heard.length >= 4 && soundKey(heard) === soundKey(want));
      }
      if (!ok) continue;
      const score = n * 100 + a.w.join(' ').length;
      if (!best || score > best.score) best = { score, i: a.i, start: s, n };
    }
  }
  return best;
}

// Devolve { target, go, label } para ir a uma página, { back: true } para voltar, ou null.
export function findNavigation(text) {
  const ws = words(text);
  if (!ws.length) return null;
  const hit = bestTarget(ws);
  const rest = hit ? ws.filter((_, k) => k < hit.start || k >= hit.start + hit.n) : ws;
  // O verbo pode estar dentro do próprio nome do destino ("editar meu perfil"), então olha a frase inteira.
  const hasVerb = ws.some((w) => VERBS.has(w)) || /\b(me leva|vai para|vai pra|ir para|ir pra)\b/.test(ws.join(' '));
  // "quero ver...", "preciso voltar...": o pedido de ação já está no verbo, então "quero" não é assunto.
  const pedidoDeAcao = rest.some((w) => VERBS.has(w) || BACK.has(w));
  const leftover = rest.filter((w) => !VERBS.has(w) && !FILLER.has(w) && !BACK.has(w) && !(pedidoDeAcao && WANT.has(w)));

  if (hit) {
    // Só navega quando a frase é um pedido de ir ("abre o Food") ou só o nome ("Agro").
    // "Tem hotel em Campos do Jordão?" continua sendo uma busca.
    if ((hasVerb && leftover.length <= 1) || leftover.length === 0) {
      const t = NAV_TARGETS[hit.i];
      // exato: sobrou só o nome da página ("ver Arena Gamer"), sem outro assunto junto.
      return { target: t, go: t.go, label: t.label, exato: leftover.length === 0 };
    }
    return null;
  }
  // "Voltar", "volta", "tela anterior": volta para onde estava.
  if (rest.some((w) => BACK.has(w)) && leftover.length === 0) return { back: true };
  return null;
}

// Página citada no meio de outro pedido ("tem cadeira na arena gamer?"): não abre sozinha, mas a Lotus
// mostra o atalho para ela junto com os resultados. Só nomes de duas palavras ou mais, para não confundir.
export function paginaCitada(text) {
  const hit = bestTarget(words(text));
  if (!hit || hit.n < 2) return null;
  const t = NAV_TARGETS[hit.i];
  return { target: t, go: t.go, label: t.label };
}

// O que a Lotus fala ao abrir.
export const navReply = (nav) => (nav.back ? 'Voltando.' : `Abrindo ${nav.label}.`);
