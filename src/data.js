import { catalogTypes } from './professionsData';
import { forClients } from './providerName';
// Dados de demonstração do Realyz. Tudo aqui é fictício, para apresentação.
// Fotos vêm do picsum.photos (precisam de internet no celular).

const photo = (seed, w = 600, h = 400) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

export const MY_COMPANY_ID = 'e1';
export const MY_SUPPLIER_ID = 's1';

export const stores = [
  {
    id: 'e1',
    name: 'Mercadinho Bom Preço',
    category: 'Mercado',
    city: 'São Paulo - SP',
    rating: 4.8,
    recommended: true,
    sponsored: false,
    shipsBrazil: false,
    cover: photo('realys-mercado'),
    logo: '🛒',
  },
  {
    id: 'e2',
    name: 'Pizzaria da Praça',
    category: 'Alimentação',
    reserva: true, // tem salão: aceita reserva de mesa
    teleGratis: true,
    teleGratisMin: 40,
    city: 'São Paulo - SP',
    rating: 4.9,
    recommended: true,
    sponsored: true,
    shipsBrazil: false,
    cover: photo('realys-pizza'),
    logo: '🍕',
  },
  {
    id: 'e3',
    name: 'Moda Brasil',
    descontoPrestador: 10, // Parceira do prestador (exemplo)
    category: 'Roupas',
    city: 'Belo Horizonte - MG',
    rating: 4.6,
    recommended: false,
    sponsored: true,
    shipsBrazil: true,
    cover: photo('realys-moda'),
    logo: '👕',
  },
  {
    id: 'e4',
    name: 'Tech Center',
    descontoPrestador: 5, // Parceira do prestador (exemplo)
    category: 'Eletrônicos',
    city: 'Curitiba - PR',
    rating: 4.7,
    recommended: true,
    sponsored: false,
    shipsBrazil: true,
    cover: photo('realys-tech'),
    logo: '📱',
  },
  {
    id: 'e5',
    name: 'Burguer do Zé',
    category: 'Alimentação',
    city: 'São Paulo - SP',
    rating: 4.5,
    recommended: false,
    sponsored: false,
    shipsBrazil: false,
    cover: photo('realys-burger'),
    logo: '🍔',
  },
  {
    id: 'e6',
    name: 'Boteco do Alemão',
    category: 'Bares',
    city: 'São Paulo - SP',
    rating: 4.8,
    recommended: true,
    sponsored: true,
    shipsBrazil: false,
    cover: photo('realys-boteco'),
    logo: '🍺',
  },
  {
    id: 'e7',
    name: 'Sushi Kento',
    category: 'Alimentação',
    reserva: true, // rodízio no salão: aceita reserva de mesa
    city: 'São Paulo - SP',
    rating: 4.7,
    recommended: true,
    sponsored: false,
    shipsBrazil: false,
    cover: photo('realys-sushi'),
    logo: '🍣',
  },
  {
    id: 'e8',
    name: 'Doce Encanto Café',
    category: 'Doces e cafés',
    reserva: true, // tem salão: aceita reserva de mesa
    city: 'São Paulo - SP',
    rating: 4.9,
    recommended: false,
    sponsored: false,
    shipsBrazil: false,
    cover: photo('realys-doceria'),
    logo: '🧁',
  },
  {
    id: 'e9',
    name: 'Nexa IA & Robótica',
    category: 'Eletrônicos',
    city: 'Curitiba - PR',
    rating: 4.9,
    recommended: true,
    sponsored: false,
    shipsBrazil: true,
    cover: photo('realys-nexa'),
    logo: '🤖',
  },
  {
    id: 'e10',
    name: 'Fazenda Serra Verde',
    category: 'Mercado',
    city: 'Varginha - MG',
    rating: 4.8,
    recommended: false,
    sponsored: false,
    shipsBrazil: true,
    cover: photo('realys-serraverde'),
    logo: '☕',
  },
];

// Categorias de comida e bebida: são as que aparecem na aba Food.
// Tudo que é comida e bebida fica no Food (inclusive Mercado), nunca no Shop.
export const FOOD_CATEGORIES = ['Alimentação', 'Bares', 'Doces e cafés', 'Mercado'];
export const isFoodStore = (s) => !!s && FOOD_CATEGORIES.includes(s.category);

export const products = [
  { id: 'p1', storeId: 'e1', name: 'Arroz Tipo 1 - 5kg', price: 27.9, cost: 21.0, stock: 42, minStock: 10, emoji: '🍚', tint: '#FFF4D6', featured: true },
  { id: 'p2', storeId: 'e1', name: 'Feijão Carioca - 1kg', price: 8.49, cost: 6.1, stock: 8, minStock: 15, emoji: '🫘', tint: '#F6E7DA', featured: false },
  { id: 'p3', storeId: 'e1', name: 'Café Torrado 500g', price: 18.9, cost: 13.5, stock: 25, minStock: 10, emoji: '☕', tint: '#EADBCF', featured: true },
  { id: 'p4', storeId: 'e1', name: 'Leite Integral 1L', price: 5.29, cost: 3.9, stock: 60, minStock: 24, emoji: '🥛', tint: '#EEF5FB', featured: false },
  { id: 'p5', storeId: 'e1', name: 'Farinha de Trigo 1kg', price: 6.5, cost: 4.4, stock: 5, minStock: 12, emoji: '🌾', tint: '#FBF1DC', featured: false },
  { id: 'p6', storeId: 'e2', name: 'Pizza Calabresa Grande', price: 54.9, cost: 22.0, stock: 99, minStock: 0, emoji: '🍕', tint: '#FFE3D6', featured: true },
  { id: 'p7', storeId: 'e2', name: 'Pizza Margherita Grande', price: 52.9, cost: 21.0, stock: 99, minStock: 0, emoji: '🍅', tint: '#FFE0E0', featured: false },
  { id: 'p8', photos: ['https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=800&q=80&auto=format&fit=crop'], description: 'Camiseta lisa de malha penteada, caimento regular, costura dupla na barra e gola em ribana que não deforma.', specs: [{ k: 'Tecido', v: '100% algodão penteado, fio 30.1' }, { k: 'Gramatura', v: '160 g/m²' }, { k: 'Tamanhos', v: 'P, M, G, GG' }, { k: 'Cores', v: 'Branco, preto, cinza mescla' }, { k: 'Lavagem', v: 'Máquina, até 30 °C' }], storeId: 'e3', name: 'Camiseta Básica Gola Redonda 100% Algodão', price: 0, cost: 28.0, stock: 120, minStock: 20, emoji: '👕', tint: '#E3ECFF', featured: true },
  { id: 'p9', photos: ['https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=800&q=80&auto=format&fit=crop'], description: 'Tênis de cano baixo com cabedal em lona, palmilha acolchoada removível e solado de borracha antiderrapante.', specs: [{ k: 'Cabedal', v: 'Lona de algodão' }, { k: 'Solado', v: 'Borracha vulcanizada' }, { k: 'Palmilha', v: 'EVA acolchoada, removível' }, { k: 'Numeração', v: '34 ao 44' }, { k: 'Peso', v: 'Cerca de 320 g (nº 39)' }], storeId: 'e3', name: 'Tênis Casual Unissex em Lona', price: 0, cost: 95.0, stock: 34, minStock: 10, emoji: '👟', tint: '#E8E8F5', featured: false },
  { id: 'p10', photos: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80&auto=format&fit=crop'], description: 'Fone sem fio dobrável, com cancelamento ativo de ruído, microfone para chamadas e almofadas macias.', specs: [{ k: 'Conexão', v: 'Bluetooth 5.3, alcance de 10 m' }, { k: 'Bateria', v: 'Até 30 h (com cancelamento ligado)' }, { k: 'Recarga', v: 'USB-C, 10 min = 4 h de uso' }, { k: 'Cancelamento de ruído', v: 'Ativo (ANC) e modo ambiente' }, { k: 'Peso', v: '250 g' }], storeId: 'e4', name: 'Fone de Ouvido Bluetooth Over-Ear com Cancelamento de Ruído', price: 0, cost: 70.0, stock: 18, minStock: 5, emoji: '🎧', tint: '#E2F1F7', featured: true },
  { id: 'p11', photos: ['https://images.unsplash.com/photo-1770417999831-1c070eb628e6?w=800&q=80&auto=format&fit=crop'], description: 'Carregador de tomada com entrega de energia (Power Delivery) e cabo USB-C de 1 m incluso.', specs: [{ k: 'Potência', v: '30 W' }, { k: 'Saída', v: 'USB-C Power Delivery 3.0' }, { k: 'Entrada', v: 'Bivolt 100–240 V' }, { k: 'Cabo', v: 'USB-C para USB-C, 1 m' }, { k: 'Proteções', v: 'Sobrecarga, curto e superaquecimento' }], storeId: 'e4', name: 'Carregador Rápido USB-C 30W com Cabo', price: 0, cost: 32.0, stock: 50, minStock: 10, emoji: '🔌', tint: '#EDEDED', featured: false },
  { id: 'p12', storeId: 'e5', name: 'Combo X-Burguer + Fritas', price: 34.9, cost: 14.0, stock: 99, minStock: 0, emoji: '🍔', tint: '#FFF0D9', featured: true },
  // Lançamentos: produtos novos que as lojas apresentam no Shop (o que mais chama a atenção do cliente).
  { id: 'p13', photos: ['https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&q=80&auto=format&fit=crop'], description: 'Relógio inteligente à prova d\'água, com GPS integrado, mais de 100 modos de esporte e notificações do celular.', specs: [{ k: 'Tela', v: 'AMOLED 1,6", sempre ligada' }, { k: 'Sensores', v: 'Frequência cardíaca, oxigênio no sangue (SpO2), sono' }, { k: 'GPS', v: 'Integrado' }, { k: 'Bateria', v: 'Até 10 dias' }, { k: 'Resistência à água', v: '5 ATM' }], storeId: 'e4', name: 'Smartwatch com GPS e Monitor Cardíaco', price: 0, cost: 160.0, stock: 25, minStock: 5, emoji: '⌚', tint: '#E2F1F7', featured: false, launch: { note: 'Chegou hoje · pré-venda com frete grátis', at: 'Hoje' } },
  { id: 'p14', photos: ['https://images.unsplash.com/photo-1543076447-215ad9ba6923?w=800&q=80&auto=format&fit=crop'], description: 'Jaqueta jeans clássica com botões de metal, dois bolsos frontais com lapela e punhos ajustáveis.', specs: [{ k: 'Tecido', v: 'Jeans 98% algodão, 2% elastano' }, { k: 'Gramatura', v: '12 oz' }, { k: 'Fechamento', v: 'Botões de metal' }, { k: 'Bolsos', v: '2 no peito, 2 laterais' }, { k: 'Tamanhos', v: 'P ao GG' }], storeId: 'e3', name: 'Jaqueta Jeans Masculina Lavagem Média', price: 0, cost: 82.0, stock: 40, minStock: 8, emoji: '🧥', tint: '#E3ECFF', featured: false, launch: { note: 'Nova coleção · tamanhos P ao GG', at: 'Ontem' } },
  { id: 'p15', storeId: 'e2', name: 'Pizza de Costela com Catupiry', price: 64.9, cost: 26.0, stock: 99, minStock: 0, emoji: '🍕', tint: '#FFE3D6', featured: false, launch: { note: 'Sabor novo da casa', at: 'Hoje' } },
  { id: 'p16', storeId: 'e1', name: 'Café Especial Torra Média 250g', price: 24.9, cost: 15.0, stock: 30, minStock: 6, emoji: '☕', tint: '#EADBCF', featured: false, launch: { note: 'Grãos do Sul de Minas, lote limitado', at: 'Há 2 dias' } },
  { id: 'p17', storeId: 'e6', name: 'Porção de Bolinho de Bacalhau (12 un.)', price: 49.9, cost: 18.0, stock: 99, minStock: 0, emoji: '🧆', tint: '#FFF0D9', featured: false },
  { id: 'p18', storeId: 'e6', name: 'Balde com 5 Long Necks', price: 39.9, cost: 22.0, stock: 99, minStock: 0, emoji: '🍺', tint: '#FFF4D6', featured: false },
  { id: 'p19', storeId: 'e6', name: 'Picanha na Chapa para 2', price: 89.9, cost: 42.0, stock: 99, minStock: 0, emoji: '🥩', tint: '#FFE3D6', featured: false },
  { id: 'p20', storeId: 'e7', name: 'Combinado 30 peças', price: 79.9, cost: 34.0, stock: 99, minStock: 0, emoji: '🍣', tint: '#FFE0E0', featured: false },
  { id: 'p21', storeId: 'e7', name: 'Temaki Salmão Completo', price: 32.9, cost: 13.0, stock: 99, minStock: 0, emoji: '🍙', tint: '#FFE0E0', featured: false, launch: { note: 'Novo no cardápio', at: 'Hoje' } },
  { id: 'p22', storeId: 'e8', name: 'Bolo de Pote Ninho com Morango', price: 16.9, cost: 6.0, stock: 40, minStock: 5, emoji: '🍰', tint: '#FCE7F1', featured: false },
  { id: 'p24', photos: ['https://images.unsplash.com/photo-1652662700928-5a4685e87d64?w=800&q=80&auto=format&fit=crop'], description: 'Chuveiro com 4 temperaturas, espalhador de 18 cm e resistência de troca fácil.', specs: [{ k: 'Potência', v: '7500 W' }, { k: 'Tensão', v: '220 V' }, { k: 'Temperaturas', v: '4 (desligado, morno, quente, superquente)' }, { k: 'Espalhador', v: '18 cm' }, { k: 'Pressão de água', v: 'Mínima 10 kPa' }], storeId: 'e4', name: 'Chuveiro Elétrico 7500W com Controle de Temperatura', price: 0, cost: 98.0, stock: 22, minStock: 5, emoji: '🚿', tint: '#E2F1F7', featured: false },
  { id: 'p25', photos: ['https://images.unsplash.com/photo-1560169897-fc0cdbdfa4d5?w=800&q=80&auto=format&fit=crop'], description: 'Televisão 4K com HDR, Wi-Fi, aplicativos de streaming e comando de voz no controle remoto.', specs: [{ k: 'Tela', v: '50" LED, 3840 × 2160 (4K UHD)' }, { k: 'HDR', v: 'HDR10' }, { k: 'Conexões', v: '3 HDMI, 2 USB, Wi-Fi e Bluetooth' }, { k: 'Som', v: '20 W' }, { k: 'Consumo', v: 'Cerca de 120 W' }], storeId: 'e4', name: 'Smart TV LED 50" 4K', price: 0, cost: 1650.0, stock: 9, minStock: 2, emoji: '📺', tint: '#E2F1F7', featured: true },
  { id: 'p23', storeId: 'e8', name: 'Cappuccino Cremoso + Pão de Queijo', price: 14.9, cost: 5.5, stock: 99, minStock: 0, emoji: '☕', tint: '#EADBCF', featured: false },
  { id: 'p26', photos: ['https://images.unsplash.com/photo-1678225867994-e7a5b071ebfd?w=800&q=80&auto=format&fit=crop'], description: 'Kit para montar e programar um carrinho robô: sensores, motores e placa programável por blocos ou código.', specs: [{ k: 'Idade', v: 'A partir de 10 anos' }, { k: 'Programação', v: 'Blocos (arrastar) e Python' }, { k: 'Sensores', v: 'Ultrassom, linha e luz' }, { k: 'Alimentação', v: 'Bateria recarregável USB' }, { k: 'Peças', v: 'Mais de 80' }], storeId: 'e9', name: 'Kit de Robótica Educacional com Carrinho Programável', price: 0, cost: 160.0, stock: 30, minStock: 5, emoji: '🤖', tint: '#E2F1F7', featured: true },
  { id: 'p27', photos: ['https://images.unsplash.com/photo-1549109926-58f039549485?w=800&q=80&auto=format&fit=crop'], description: 'Câmera para área externa com visão noturna, detecção de pessoas e aviso no celular.', specs: [{ k: 'Resolução', v: 'Full HD 1080p' }, { k: 'Visão noturna', v: 'Até 20 m' }, { k: 'Detecção', v: 'Pessoas e movimento, com aviso no celular' }, { k: 'Proteção', v: 'IP66 (chuva e poeira)' }, { k: 'Gravação', v: 'Cartão microSD até 128 GB e nuvem' }], storeId: 'e9', name: 'Câmera de Segurança Wi-Fi com Detecção de Pessoas', price: 0, cost: 120.0, stock: 40, minStock: 8, emoji: '📷', tint: '#E2F1F7', featured: false, launch: { note: 'Reconhece pessoas e avisa no celular', at: 'Hoje' } },
  { id: 'p28', storeId: 'e10', name: 'Café Especial em Grãos 1kg', price: 69.9, cost: 32.0, stock: 80, minStock: 10, emoji: '☕', tint: '#EADBCF', featured: true },
  // Mercado por seção (ver grocerySections.js): não perecíveis, perecíveis e demais.
  { id: 'p29', storeId: 'e1', name: 'Tomate Italiano 1kg', price: 7.9, cost: 4.8, stock: 35, minStock: 8, emoji: '🍅', tint: '#FFE0E0', featured: false },
  { id: 'p30', storeId: 'e1', name: 'Banana Prata 1kg', price: 4.5, cost: 2.6, stock: 40, minStock: 8, emoji: '🍌', tint: '#FFF8D6', featured: false },
  { id: 'p31', storeId: 'e1', name: 'Frango Inteiro Resfriado 1kg', price: 16.9, cost: 12.0, stock: 20, minStock: 5, emoji: '🍗', tint: '#FFE3D6', featured: false },
  { id: 'p32', storeId: 'e1', name: 'Queijo Mussarela Fatiado 500g', price: 29.9, cost: 21.0, stock: 18, minStock: 5, emoji: '🧀', tint: '#FFF4D6', featured: true },
  { id: 'p33', storeId: 'e1', name: 'Presunto Fatiado 200g', price: 11.9, cost: 7.8, stock: 22, minStock: 6, emoji: '🥓', tint: '#FCE7F1', featured: false },
  { id: 'p34', storeId: 'e1', name: 'Pão Francês 1kg', price: 14.9, cost: 9.0, stock: 30, minStock: 10, emoji: '🥖', tint: '#FBF1DC', featured: false },
  { id: 'p35', storeId: 'e1', name: 'Macarrão Espaguete 500g', price: 4.9, cost: 3.1, stock: 55, minStock: 12, emoji: '🍝', tint: '#FBF1DC', featured: false },
  { id: 'p36', storeId: 'e1', name: 'Sardinha em Lata 125g', price: 6.5, cost: 4.2, stock: 40, minStock: 10, emoji: '🐟', tint: '#E2F1F7', featured: false },
  { id: 'p37', storeId: 'e1', name: 'Pizza Congelada Mussarela 460g', price: 19.9, cost: 13.0, stock: 12, minStock: 4, emoji: '🍕', tint: '#FFE3D6', featured: false },
  { id: 'p38', storeId: 'e1', name: 'Refrigerante Cola 2L', price: 9.9, cost: 6.5, stock: 48, minStock: 12, emoji: '🥤', tint: '#EDEDED', featured: false },
  { id: 'p39', storeId: 'e1', name: 'Detergente Neutro 500ml', price: 3.5, cost: 2.1, stock: 60, minStock: 15, emoji: '🧴', tint: '#E8E8F5', featured: false },
];

export const posts = [
  {
    id: 'f1',
    storeId: 'e2',
    author: 'Pizzaria da Praça',
    verified: true,
    sponsored: true,
    image: photo('realys-post-pizza', 800, 800),
    text: 'Terça da Pizza! Peça pelo Realyz e ganhe refrigerante 2L. 🍕',
    video: require('../assets/reels/clip-f1.mp4'),
    productId: 'p6',
    likes: 1284,
    comments: 96,
    type: 'video',
  },
  {
    id: 'f2',
    storeId: 'e3',
    author: 'Moda Brasil',
    verified: true,
    sponsored: false,
    image: photo('realys-post-moda', 800, 800),
    text: 'Nova coleção chegou. Enviamos para todo o Brasil com pagamento protegido.',
    productId: 'p8',
    likes: 842,
    comments: 41,
    type: 'foto',
  },
  {
    id: 'f3',
    storeId: null,
    author: 'Ana Souza',
    verified: true,
    sponsored: false,
    image: photo('realys-post-ana', 800, 800),
    text: 'Final de semana no parque com a família. Aqui todo mundo é gente de verdade! 💚',
    productId: null,
    likes: 213,
    comments: 18,
    type: 'foto',
  },
  {
    id: 'f4',
    storeId: 'e4',
    author: 'Tech Center',
    verified: true,
    sponsored: false,
    image: photo('realys-post-tech', 800, 800),
    text: 'Fone Bluetooth Pro com 30h de bateria. Garantia de 1 ano.',
    video: require('../assets/reels/clip-s1.mp4'),
    productId: 'p10',
    likes: 530,
    comments: 27,
    type: 'video',
  },
];

// Tipos de serviço. O assistente de voz reconhece qualquer um pelas palavras-chave.
// A ordem importa: os mais específicos vêm antes (ex.: "carro quebrou" = mecânico, não corrida).
const baseServiceTypes = [
  { key: 'mecanico', label: 'Mecânico', icon: '🔧', ion: 'construct-outline', group: 'Veículos', words: ['mecanico', 'oficina', 'pneu', 'carro quebrou', 'carro nao liga', 'carro parou', 'bateria do carro', 'guincho', 'problema no motor'] },
  { key: 'eletricista', label: 'Eletricista', icon: '💡', ion: 'flash-outline', group: 'Casa e reparos', words: ['eletricista', 'eletrica', 'tomada', 'chuveiro', 'disjuntor', 'fiacao', 'curto', 'sem luz'] },
  { key: 'encanador', label: 'Encanador', icon: '🚰', ion: 'water-outline', group: 'Casa e reparos', words: ['encanador', 'vazamento', 'vazando', 'cano', 'torneira', 'esgoto', 'entupi', 'descarga'] },
  { key: 'diarista', label: 'Diarista', icon: '🧹', ion: 'sparkles-outline', group: 'Casa e reparos', words: ['diarista', 'faxina', 'limpeza', 'limpar'] },
  { key: 'pintor', label: 'Pintor', icon: '🎨', ion: 'color-palette-outline', group: 'Casa e reparos', words: ['pintor', 'pintar', 'pintura'] },
  { key: 'chaveiro', label: 'Chaveiro', icon: '🔑', ion: 'key-outline', group: 'Casa e reparos', words: ['chaveiro', 'chave', 'fechadura', 'tranquei'] },
  { key: 'agronomo', label: 'Agrônomo e técnico agrícola', icon: '👩‍🌾', ion: 'leaf-outline', group: 'Agro', words: ['agronomo', 'agronoma', 'tecnico agricola', 'engenheiro agronomo', 'engenheira agronoma', 'analise de solo', 'praga na lavoura', 'praga na plantacao', 'doenca na lavoura', 'plano de safra'] },
  { key: 'veterinario', label: 'Veterinário rural', icon: '🐄', ion: 'medkit-outline', group: 'Agro', words: ['veterinario', 'veterinaria', 'vacinar o gado', 'vacinacao do gado', 'vaca doente', 'boi doente', 'gado doente', 'rebanho'] },
  { key: 'droneagro', label: 'Drone agrícola', icon: '🚁', ion: 'airplane-outline', group: 'Agro', words: ['drone agricola', 'pulverizacao', 'pulverizar', 'piloto de drone', 'mapeamento com drone'] },
  { key: 'dev', label: 'Desenvolvedor de apps e IA', icon: '👨‍💻', ion: 'code-slash-outline', group: 'Tecnologia', words: ['desenvolvedor', 'programador', 'programadora', 'criar um app', 'criar app', 'criar aplicativo', 'fazer um app', 'fazer um aplicativo', 'criar um site', 'automacao com ia', 'chatbot'] },
  { key: 'tecnico', label: 'Técnico de informática', icon: '💻', ion: 'laptop-outline', group: 'Tecnologia', words: ['tecnico', 'computador', 'notebook', 'informatica', 'celular quebrado', 'internet'] },
  { key: 'dj', label: 'DJ e som', icon: '🎧', ion: 'musical-notes-outline', group: 'Festas e eventos', words: ['dj', 'som para festa', 'musica para festa', 'sonorizacao'] },
  { key: 'fotografo', label: 'Fotógrafo', icon: '📷', ion: 'camera-outline', group: 'Festas e eventos', words: ['fotografo', 'fotografia', 'filmagem', 'ensaio'] },
  { key: 'buffet', label: 'Buffet e garçom', icon: '🍽️', ion: 'wine-outline', group: 'Festas e eventos', words: ['buffet', 'garcom', 'salgadinho', 'churrasqueiro', 'bartender'] },
  { key: 'decoracao', label: 'Decoração de festa', icon: '🎈', ion: 'balloon-outline', group: 'Festas e eventos', words: ['decoracao', 'decorar', 'baloes', 'balao'] },
  { key: 'professor', label: 'Professor particular', icon: '📚', ion: 'school-outline', group: 'Aulas', words: ['professor', 'aula particular', 'reforco', 'aula de', 'explicador'] },
  { key: 'personal', label: 'Personal trainer', icon: '🏋️', ion: 'barbell-outline', group: 'Aulas', words: ['personal', 'treino', 'academia', 'treinador'] },
  // Atendimento online (chamada de vídeo pelo Realyz): não tem visita nem GPS.
  { key: 'psicologo', label: 'Psicólogo', icon: '🧠', ion: 'heart-circle-outline', group: 'Saúde e bem-estar', mode: 'online', words: ['psicologo', 'psicologa', 'terapia', 'terapeuta', 'ansiedade', 'depressao', 'saude mental'] },
  { key: 'nutricionista', label: 'Nutricionista', icon: '🥗', ion: 'nutrition-outline', group: 'Saúde e bem-estar', mode: 'online', words: ['nutricionista', 'nutri', 'dieta', 'reeducacao alimentar', 'plano alimentar'] },
  { key: 'advogado', label: 'Advogado', icon: '⚖️', ion: 'briefcase-outline', group: 'Jurídico e finanças', mode: 'online', words: ['advogado', 'advogada', 'juridico', 'processo', 'contrato', 'direito do consumidor', 'trabalhista'] },
  { key: 'contador', label: 'Contador', icon: '📊', ion: 'calculator-outline', group: 'Jurídico e finanças', mode: 'online', words: ['contador', 'contadora', 'contabilidade', 'imposto de renda', 'abrir mei', 'abrir empresa'] },
  { key: 'consultor', label: 'Consultor e mentor', icon: '🎯', ion: 'trending-up-outline', group: 'Jurídico e finanças', mode: 'online', words: ['consultor', 'consultoria', 'mentor', 'mentoria', 'coach', 'plano de negocios', 'carreira'] },
  { key: 'frete', label: 'Frete e mudança', icon: '🚚', ion: 'cube-outline', group: 'Transporte', words: ['frete', 'mudanca', 'carreto'] },
  { key: 'motoboy', label: 'Motoboy', icon: '🛵', ion: 'bicycle-outline', group: 'Transporte', words: ['motoboy', 'moto boy', 'entregador', 'encomenda'] },
  { key: 'motorista', label: 'Motorista', icon: '🚗', ion: 'car-sport-outline', group: 'Transporte', words: ['uber', 'carro', 'motorista', 'corrida', 'taxi', 'carona'] },
];

// Catálogo completo de profissões (classes e subclasses): src/professionsData.js
export const serviceTypes = [...baseServiceTypes, ...catalogTypes(baseServiceTypes)];

const PROVIDERS_CADASTRO = [
  { id: 'v1', name: 'Carlos Lima', service: 'motorista', rating: 4.9, distanceKm: 0.8, vehicle: 'Chevrolet Onix prata', plate: 'BRA2E19', functions: ['Corridas na cidade', 'Aeroporto', 'Viagens intermunicipais'], car: { year: 2022, seats: 4, ar: true, portaMalas: true }, price: 8, priceUnit: 'corrida + R$ 2,50/km', photo: photo('realys-carlos', 200, 200) },
  { id: 'v3', name: 'Juliana Rocha', service: 'motorista', rating: 4.7, distanceKm: 2.1, vehicle: 'Hyundai HB20 branco', plate: 'QWE7C31', functions: ['Corridas na cidade', 'Carro com cadeirinha infantil', 'Buscar crianças na escola'], car: { year: 2021, seats: 4, cadeirinha: true, elevacao: true, bebeConforto: true, ar: true, mulher: true }, price: 8, priceUnit: 'corrida + R$ 2,50/km', photo: photo('realys-juliana', 200, 200) },
  { id: 'v2', name: 'Marcos Silva', service: 'motoboy', rating: 4.8, distanceKm: 1.2, vehicle: 'Honda CG 160 preta', plate: 'RLY4A22', functions: ['Entregas rápidas', 'Documentos', 'Compras no mercado'], price: 7, priceUnit: 'entrega + R$ 1,50/km', photo: photo('realys-marcos', 200, 200) },
  { id: 'v5', name: 'Rafael Costa', service: 'motoboy', rating: 4.6, distanceKm: 3.9, vehicle: 'Yamaha Factor azul', plate: 'MTO1B08', functions: ['Entregas rápidas', 'Delivery de restaurantes'], price: 7, priceUnit: 'entrega + R$ 1,50/km', photo: photo('realys-rafael', 200, 200) },
  { id: 'v4', teamId: 'eq-luzforca', name: 'Pedro Alves', service: 'eletricista', rating: 4.9, distanceKm: 3.4, vehicle: 'Fiat Fiorino branca', plate: 'ELT3D45', functions: ['Instalação de chuveiro', 'Tomadas e interruptores', 'Quadro de luz e disjuntores', 'Fiação nova'], price: 80, priceUnit: 'hora', photo: photo('realys-pedro', 200, 200) },
  { id: 'v13', teamId: 'eq-luzforca', name: 'Marcelo Teixeira', service: 'eletricista', rating: 4.7, distanceKm: 5.8, vehicle: null, plate: null, functions: ['Instalação de ventilador de teto', 'Padrão de energia', 'Iluminação de LED'], price: 150, priceUnit: 'visita', photo: photo('realys-marcelo', 200, 200) },
  { id: 'v14', name: 'Paulo Henrique', service: 'encanador', rating: 4.9, distanceKm: 4.2, vehicle: null, plate: null, functions: ['Caça-vazamento', 'Aquecedor a gás', 'Desentupimento'], price: 120, priceUnit: 'serviço', photo: photo('realys-paulo', 200, 200) },
  { id: 'v15', name: 'Oficina do Beto (socorro)', service: 'mecanico', rating: 4.6, distanceKm: 4.8, vehicle: 'Guincho plataforma', plate: 'GCH6M21', functions: ['Guincho 24h', 'Troca de pneu na rua', 'Carga de bateria'], price: 180, priceUnit: 'serviço', photo: photo('realys-beto', 200, 200) },
  { id: 'v7', name: 'Roberto Nunes', service: 'mecanico', rating: 4.8, distanceKm: 2.6, vehicle: 'Oficina móvel - Strada vermelha', plate: 'MEC8F12', functions: ['Mecânica geral', 'Troca de óleo', 'Bateria e pneu', 'Atendimento na rua (socorro)'], price: 120, priceUnit: 'hora', photo: photo('realys-roberto', 200, 200) },
  { id: 'v8', name: 'Antônio Ferreira', service: 'encanador', rating: 4.7, distanceKm: 1.9, vehicle: 'VW Saveiro prata', plate: 'HID5K77', functions: ['Vazamentos', 'Desentupimento', 'Instalação de torneiras e caixa d\'água'], price: 90, priceUnit: 'hora', photo: photo('realys-antonio', 200, 200) },
  { id: 'v6', name: 'Fernanda Dias', service: 'diarista', rating: 5.0, distanceKm: 4.5, vehicle: null, plate: null, functions: ['Faxina completa', 'Limpeza pós-obra', 'Passar roupa'], price: 180, priceUnit: 'diária (8h)', photo: photo('realys-fernanda', 200, 200) },
  { id: 'v9', name: 'Lucas Pinheiro', service: 'pintor', rating: 4.6, distanceKm: 5.2, vehicle: null, plate: null, functions: ['Pintura interna e externa', 'Textura', 'Massa corrida'], price: 35, priceUnit: 'm²', photo: photo('realys-lucas', 200, 200) },
  { id: 'v10', name: 'Sandra Melo', service: 'chaveiro', rating: 4.9, distanceKm: 1.5, vehicle: 'Moto Honda Biz', plate: 'CHV2A90', functions: ['Abertura de portas', 'Cópia de chaves', 'Troca de fechadura'], price: 60, priceUnit: 'serviço', photo: photo('realys-sandra', 200, 200) },
  { id: 'v11', online: true, slots: ['Agora', 'Hoje 17h', 'Amanhã 9h'], name: 'Thiago Ramos', service: 'tecnico', rating: 4.8, distanceKm: 3.0, vehicle: null, plate: null, functions: ['Formatação', 'Rede e Wi-Fi', 'Conserto de notebook e celular'], price: 100, priceUnit: 'hora', photo: photo('realys-thiago', 200, 200) },
  { id: 'v12', name: 'José Carreto', service: 'frete', rating: 4.5, distanceKm: 6.1, vehicle: 'Caminhão baú 3/4', plate: 'FRT9J03', functions: ['Fretes', 'Mudanças pequenas', 'Entregas de móveis'], price: 150, priceUnit: 'frete (até 10 km)', photo: photo('realys-jose', 200, 200) },
  { id: 'v16', name: 'DJ Bruno Beats', service: 'dj', rating: 4.9, distanceKm: 3.2, vehicle: null, plate: null, functions: ['Som e iluminação', 'Casamentos e aniversários', 'Festas em casa noturna'], price: 900, priceUnit: 'evento (até 5h)', photo: photo('realys-dj', 200, 200) },
  { id: 'v17', name: 'Carla Fotografia', service: 'fotografo', rating: 5.0, distanceKm: 2.8, vehicle: null, plate: null, functions: ['Fotos de eventos', 'Ensaios', 'Filmagem com drone'], price: 250, priceUnit: 'hora', photo: photo('realys-foto', 200, 200) },
  { id: 'v18', name: 'Buffet Sabor & Festa', service: 'buffet', rating: 4.8, distanceKm: 4.1, vehicle: null, plate: null, functions: ['Salgados e doces', 'Garçons e bartender', 'Churrasco no local'], price: 65, priceUnit: 'convidado', photo: photo('realys-buffet', 200, 200) },
  { id: 'v19', name: 'Encanto Decorações', service: 'decoracao', rating: 4.7, distanceKm: 5.0, vehicle: null, plate: null, functions: ['Arco de balões', 'Mesa temática', 'Decoração de casamento'], price: 450, priceUnit: 'festa', photo: photo('realys-decor', 200, 200) },
  { id: 'v30', online: true, slots: ['Amanhã 8h', 'Sexta 14h'], name: 'Eng. Agr. Mariana Campos', service: 'agronomo', rating: 4.9, distanceKm: 6.5, vehicle: 'Toyota Hilux branca', plate: 'AGR3C55', functions: ['Visita técnica na propriedade', 'Análise de solo e adubação', 'Controle de pragas e doenças', 'Plano de safra'], price: 250, priceUnit: 'visita', photo: photo('realys-agronoma', 200, 200) },
  { id: 'v31', name: 'Técnico Agrícola João Prado', service: 'agronomo', rating: 4.7, distanceKm: 9.2, vehicle: 'Fiat Strada vermelha', plate: 'TEC4G18', functions: ['Monitoramento de lavoura', 'Regulagem de pulverizador', 'Horta e pomar'], price: 90, priceUnit: 'hora', photo: photo('realys-joaoagro', 200, 200) },
  { id: 'v34', name: 'Dr. Henrique Alves · CRMV', service: 'veterinario', rating: 4.9, distanceKm: 8.7, vehicle: 'Ford Ranger prata', plate: 'VET5H20', functions: ['Vacinação e vermifugação do rebanho', 'Reprodução e inseminação', 'Atendimento a gado de leite e de corte'], price: 200, priceUnit: 'visita', photo: photo('realys-vet', 200, 200) },
  { id: 'v35', name: 'Dra. Paula Rezende · CRMV', service: 'veterinario', rating: 4.8, distanceKm: 14.1, vehicle: 'Fiat Toro branca', plate: 'VET2P81', functions: ['Qualidade do leite e mastite', 'Ultrassom reprodutivo', 'Plano sanitário da fazenda'], price: 160, priceUnit: 'hora', photo: photo('realys-vet2', 200, 200) },
  { id: 'v32', name: 'Céu Verde Drones', service: 'droneagro', rating: 4.8, distanceKm: 12.4, vehicle: 'Drone de pulverização 40 L', plate: null, functions: ['Pulverização por drone', 'Mapeamento e contagem de plantas', 'Imagem NDVI da lavoura'], price: 90, priceUnit: 'hectare', photo: photo('realys-drone', 200, 200) },
  { id: 'v33', online: true, slots: ['Amanhã 10h', 'Amanhã 15h'], name: 'Diego Martins · Dev', service: 'dev', rating: 4.9, distanceKm: 2.3, vehicle: null, plate: null, functions: ['Apps Android e iPhone', 'Sites e lojas virtuais', 'Chatbot e automação com IA', 'Integração com robôs e sensores'], price: 120, priceUnit: 'hora', photo: photo('realys-dev', 200, 200) },
  { id: 'v20', online: true, slots: ['Hoje 18h', 'Hoje 20h', 'Amanhã 9h'], name: 'Profa. Helena Matos', service: 'professor', rating: 4.9, distanceKm: 1.4, vehicle: null, plate: null, functions: ['Matemática e física', 'Reforço escolar', 'Preparação para o Enem', 'Aula online ou presencial'], price: 70, priceUnit: 'hora', photo: photo('realys-helena', 200, 200) },
  { id: 'v21', online: true, slots: ['Hoje 19h', 'Amanhã 7h', 'Amanhã 19h'], name: 'Prof. Rafael Inglês', service: 'professor', rating: 4.8, distanceKm: 3.6, vehicle: null, plate: null, functions: ['Inglês para conversação', 'Inglês para negócios', 'Aula online ao vivo'], price: 60, priceUnit: 'hora', photo: photo('realys-rafaelp', 200, 200) },
  { id: 'v22', online: true, slots: ['Amanhã 6h', 'Amanhã 18h'], name: 'Thais Personal', service: 'personal', rating: 4.9, distanceKm: 2.0, vehicle: null, plate: null, functions: ['Treino funcional', 'Emagrecimento', 'Treino em casa ou no parque'], price: 90, priceUnit: 'aula', photo: photo('realys-thais', 200, 200) },
  // Profissionais que atendem só online, por chamada de vídeo (registro no conselho verificado).
  { id: 'v40', online: true, slots: ['Hoje 19h', 'Amanhã 10h', 'Amanhã 16h'], name: 'Dra. Camila Reis · CRP', service: 'psicologo', rating: 5.0, distanceKm: 4.1, vehicle: null, plate: null, functions: ['Ansiedade e estresse', 'Terapia para adultos', 'Orientação de pais'], price: 150, priceUnit: 'sessão (50 min)', photo: photo('realys-camila', 200, 200) },
  { id: 'v41', online: true, slots: ['Hoje 21h', 'Amanhã 8h'], name: 'Dr. André Lopes · CRP', service: 'psicologo', rating: 4.8, distanceKm: 7.3, vehicle: null, plate: null, functions: ['Terapia de casal', 'Luto e perdas', 'Atendimento em português e espanhol'], price: 130, priceUnit: 'sessão (50 min)', photo: photo('realys-andre', 200, 200) },
  { id: 'v42', online: true, slots: ['Amanhã 9h', 'Amanhã 14h'], name: 'Nutri Beatriz Costa · CRN', service: 'nutricionista', rating: 4.9, distanceKm: 3.3, vehicle: null, plate: null, functions: ['Reeducação alimentar', 'Nutrição esportiva', 'Plano alimentar no app'], price: 120, priceUnit: 'consulta', photo: photo('realys-beatriz', 200, 200) },
  { id: 'v43', online: true, slots: ['Hoje 17h', 'Amanhã 11h'], name: 'Dr. Felipe Andrade · OAB', service: 'advogado', rating: 4.8, distanceKm: 5.6, vehicle: null, plate: null, functions: ['Direito do consumidor', 'Trabalhista', 'Contratos e aluguel'], price: 200, priceUnit: 'consulta (40 min)', photo: photo('realys-felipe', 200, 200) },
  { id: 'v44', online: true, slots: ['Amanhã 9h', 'Amanhã 15h', 'Sexta 10h'], name: 'Renata Lima · Contadora CRC', service: 'contador', rating: 4.9, distanceKm: 2.7, vehicle: null, plate: null, functions: ['Abertura de MEI e empresa', 'Imposto de renda', 'Folha e impostos do mês'], price: 100, priceUnit: 'consulta', photo: photo('realys-renata', 200, 200) },
  { id: 'v45', online: true, slots: ['Hoje 20h', 'Sábado 10h'], name: 'Marcos Vieira · Mentor de negócios', service: 'consultor', rating: 4.7, distanceKm: 6.0, vehicle: null, plate: null, functions: ['Plano de negócios', 'Vendas no Realyz', 'Carreira e currículo'], price: 180, priceUnit: 'sessão (1h)', photo: photo('realys-marcosv', 200, 200) },
  // Catálogo novo de profissões (classes e subclasses) — alguns prestadores de exemplo.
  { id: 'v50', name: 'Sérgio Ramos', service: 'motorista', rating: 4.8, distanceKm: 1.7, vehicle: 'Chevrolet Spin cinza', plate: 'SPN6K40', functions: ['Corridas na cidade', 'Família com crianças', 'Aceita pet'], car: { year: 2020, seats: 6, cadeirinha: true, elevacao: true, pet: true, portaMalas: true, ar: true }, price: 9, priceUnit: 'corrida + R$ 2,70/km', photo: photo('realys-sergio', 200, 200) },
  { id: 'v51', name: 'Adriana Lopes', service: 'motorista', rating: 4.9, distanceKm: 3.0, vehicle: 'Renault Kwid E-Tech branco', plate: 'ELE3T77', functions: ['Corridas na cidade', 'Motorista mulher'], car: { year: 2024, seats: 4, ar: true, mulher: true, eletrico: true }, price: 8, priceUnit: 'corrida + R$ 2,50/km', photo: photo('realys-adriana', 200, 200) },
  { id: 'v52', name: 'Van Acessível Mobilidade', service: 'acessivel', rating: 4.9, distanceKm: 5.4, vehicle: 'Fiat Ducato adaptada', plate: 'ACS1V22', functions: ['Rampa para cadeira de rodas', 'Consultas e hemodiálise', 'Acompanhante incluso'], car: { year: 2021, seats: 8, acessivel: true, ar: true, portaMalas: true }, price: 25, priceUnit: 'corrida + R$ 3,50/km', photo: photo('realys-van', 200, 200) },
  { id: 'v53', name: 'Tio Márcio Escolar', service: 'escolar', rating: 5.0, distanceKm: 2.2, vehicle: 'Renault Master escolar', plate: 'ESC8M15', functions: ['Ida e volta da escola', 'Monitora no veículo', 'Cadeirinhas para os pequenos'], car: { year: 2019, seats: 15, cadeirinha: true, elevacao: true, ar: true }, price: 320, priceUnit: 'mês', photo: photo('realys-marcio', 200, 200) },
  { id: 'v54', name: 'Lia Cabeleireira', service: 'cabeleireiro', rating: 4.9, distanceKm: 1.1, vehicle: null, plate: null, functions: ['Corte e escova', 'Progressiva', 'Atende em casa'], price: 70, priceUnit: 'serviço', photo: photo('realys-lia', 200, 200) },
  { id: 'v55', name: 'Bia Unhas', service: 'manicure', rating: 4.8, distanceKm: 0.9, vehicle: null, plate: null, functions: ['Mão e pé', 'Unha em gel', 'Atende em casa'], price: 45, priceUnit: 'serviço', photo: photo('realys-bia', 200, 200) },
  { id: 'v56', name: 'Dona Rosa · Babá', service: 'baba', rating: 5.0, distanceKm: 2.4, vehicle: null, plate: null, functions: ['Bebês e crianças', 'Noites e fins de semana', 'Primeiros socorros'], price: 30, priceUnit: 'hora', photo: photo('realys-rosa', 200, 200) },
  { id: 'v57', name: 'Cláudia · Cuidadora', service: 'cuidadoridoso', rating: 4.9, distanceKm: 3.1, vehicle: null, plate: null, functions: ['Acompanhamento diurno', 'Medicação nos horários', 'Plantão 12h'], price: 180, priceUnit: 'diária (8h)', photo: photo('realys-claudia', 200, 200) },
  { id: 'v58', name: 'Zé Pedreiro', service: 'pedreiro', rating: 4.7, distanceKm: 4.0, vehicle: 'Fiat Strada branca', plate: 'OBR4Z61', functions: ['Reformas', 'Piso e revestimento', 'Muros'], price: 220, priceUnit: 'diária (8h)', photo: photo('realys-ze', 200, 200) },
  { id: 'v59', name: 'Pet Spa Focinho', service: 'banhotosa', rating: 4.8, distanceKm: 1.9, vehicle: 'Van leva e traz', plate: 'PET2F09', functions: ['Banho e tosa', 'Busca e entrega o pet', 'Hidratação'], price: 60, priceUnit: 'serviço', photo: photo('realys-focinho', 200, 200) },
  { id: 'v60', name: 'Montagem Express', service: 'montador', rating: 4.7, distanceKm: 3.3, vehicle: null, plate: null, functions: ['Guarda-roupa', 'Cozinha', 'Painel de TV'], price: 90, priceUnit: 'serviço', photo: photo('realys-montagem', 200, 200) },
  { id: 'v61', name: 'Ateliê da Neide', service: 'costureira', rating: 4.9, distanceKm: 1.6, vehicle: null, plate: null, functions: ['Barras e ajustes', 'Zíper', 'Roupas sob medida'], price: 25, priceUnit: 'serviço', photo: photo('realys-neide', 200, 200) },
  // Equipe Luz & Força: 5 eletricistas, cada um com o próprio MEI (selo de Equipe, src/teams.js).
  { id: 'v62', teamId: 'eq-luzforca', name: 'Rafael Nunes', service: 'eletricista', rating: 4.8, distanceKm: 2.6, vehicle: 'Fiat Strada prata', plate: 'LUZ5R12', functions: ['Chuveiro e torneira elétrica', 'Tomadas 20A', 'Aterramento'], price: 85, priceUnit: 'hora', photo: photo('realys-rafael', 200, 200) },
  { id: 'v63', teamId: 'eq-luzforca', name: 'Júlio Barros', service: 'eletricista', rating: 4.9, distanceKm: 4.4, vehicle: null, plate: null, functions: ['Quadro de distribuição', 'Disjuntor DR', 'Laudo elétrico simples'], price: 140, priceUnit: 'visita', photo: photo('realys-julio', 200, 200) },
  { id: 'v64', teamId: 'eq-luzforca', name: 'Sandra Melo', service: 'eletricista', rating: 5.0, distanceKm: 3.0, vehicle: 'Renault Kangoo branca', plate: 'LUZ7S30', functions: ['Iluminação de LED', 'Instalação de lustres', 'Automação de luzes'], price: 90, priceUnit: 'hora', photo: photo('realys-sandra', 200, 200) },
  // Novos serviços: turismo, meio ambiente e reciclagem, e acessibilidade.
  { id: 'v65', name: 'Lúcia Guia · Cadastur', service: 'guiaturismo', rating: 4.9, distanceKm: 2.2, vehicle: null, plate: null, functions: ['Roteiro histórico a pé', 'Passeio gastronômico', 'Atendimento em inglês e espanhol'], price: 70, priceUnit: 'pessoa', photo: photo('realys-lucia', 200, 200) },
  { id: 'v66', name: 'Trilhas Serra Viva', service: 'ecoturismo', rating: 4.8, distanceKm: 18.0, vehicle: 'Van 15 lugares', plate: 'ECO2T88', functions: ['Trilha com cachoeira', 'Rapel com equipamento', 'Seguro incluso'], price: 120, priceUnit: 'pessoa', photo: photo('realys-trilhas', 200, 200) },
  { id: 'v67', name: 'Caçamba Já', service: 'cacamba', rating: 4.7, distanceKm: 5.1, vehicle: 'Caminhão poliguindaste', plate: 'CAC4J21', functions: ['Caçamba de 4 m³', 'Retirada em até 7 dias', 'Destino licenciado (CTR)'], price: 280, priceUnit: 'caçamba', photo: photo('realys-cacamba', 200, 200) },
  { id: 'v68', name: 'Coopera Recicla', service: 'reciclaveis', rating: 4.9, distanceKm: 2.9, vehicle: 'Caminhão baú', plate: 'REC1C05', functions: ['Coleta de papel, plástico e metal', 'Óleo de cozinha usado', 'Cooperativa de catadores'], price: 0, priceUnit: 'coleta (grátis)', photo: photo('realys-recicla', 200, 200) },
  { id: 'v69', name: 'E-Lixo Certo', service: 'eletronicodescarte', rating: 4.8, distanceKm: 6.3, vehicle: 'Fiorino', plate: 'ELX3C77', functions: ['Celulares, pilhas e baterias', 'Computadores e TVs', 'Certificado de descarte'], price: 30, priceUnit: 'coleta', photo: photo('realys-elixo', 200, 200) },
  { id: 'v70', online: true, slots: ['Hoje 15h', 'Amanhã 9h', 'Amanhã 14h'], name: 'Mariana · Intérprete de Libras', service: 'libras', rating: 5.0, distanceKm: 3.7, vehicle: null, plate: null, functions: ['Consultas e reuniões', 'Atendimento em órgãos públicos', 'Chamada de vídeo ou presencial'], price: 90, priceUnit: 'hora', photo: photo('realys-mariana', 200, 200) },
];

// Nomes de marca ou apelidos profissionais (não são nome + sobrenome de pessoa): aparecem como estão.
const BRAND_NAMES = new Set(['v12', 'v15', 'v16', 'v17', 'v18', 'v19', 'v21', 'v22', 'v32', 'v52', 'v53', 'v54', 'v55', 'v58', 'v59', 'v60', 'v61', 'v65', 'v66', 'v67', 'v68', 'v69']);
// O cliente vê só o primeiro nome e a inicial do sobrenome (src/providerName.js).
export const providers = PROVIDERS_CADASTRO.map((p) => forClients(BRAND_NAMES.has(p.id) ? { ...p, brand: true } : p));

export const suppliers = [
  {
    id: 's1', name: 'Distribuidora Real Alimentos', city: 'Campinas - SP', rating: 4.8, logo: '🚚',
    cover: photo('realys-distribuidora', 900, 500),
    tagline: 'Alimentos de mercearia direto do produtor para a sua empresa',
    about: 'Há 18 anos abastecendo mercados, restaurantes e padarias. Entrega própria em 24 h na região, nota fiscal em todas as vendas e preço de atacado de verdade.',
    segments: ['Mercearia', 'Grãos', 'Laticínios', 'Óleos'],
    perks: ['Entrega em 24 h', 'Frete grátis acima de R$ 800', 'Nota fiscal', 'Pagamento retido pelo Realyz'],
    since: 2008, deals: 1240,
  },
  {
    id: 's2', name: 'Atacadão do Café', city: 'Franca - SP', rating: 4.6, logo: '☕',
    cover: photo('realys-cafezal', 900, 500),
    tagline: 'Café torrado da fazenda, lote fresco toda semana',
    about: 'Torrefação própria no Sul de Minas. Atendemos cafeterias, padarias e mercados com torra média e escura.',
    segments: ['Café', 'Cafeterias'],
    perks: ['Torra da semana', 'Amostra grátis', 'Nota fiscal'],
    since: 2014, deals: 610,
  },
];

// Catálogo atacado (B2B). Só empresas com CNPJ verificado veem estes preços.
export const supplierItems = [
  { id: 'si1', supplierId: 's1', name: 'Feijão Carioca - 1kg', unitPrice: 5.6, minQty: 30, tiers: [{ qty: 50, off: 5 }, { qty: 200, off: 10 }], emoji: '🫘', photos: [photo('realys-feijao'), photo('realys-feijao2')], desc: 'Feijão carioca tipo 1, safra nova, fardo com 10 pacotes.', promo: { off: 12, until: 'sexta' } },
  { id: 'si2', supplierId: 's1', name: 'Farinha de Trigo 1kg', unitPrice: 3.9, minQty: 20, tiers: [{ qty: 50, off: 5 }, { qty: 200, off: 12 }], emoji: '🌾', featured: true, photos: [photo('realys-farinha'), photo('realys-farinha2')], desc: 'Farinha de trigo tipo 1 para panificação e confeitaria.' },
  { id: 'si3', supplierId: 's1', name: 'Arroz Tipo 1 - 5kg', unitPrice: 19.5, minQty: 20, tiers: [{ qty: 100, off: 6 }], emoji: '🍚', photos: [photo('realys-arroz')], desc: 'Arroz agulhinha tipo 1, fardo com 6 pacotes de 5 kg.' },
  { id: 'si4', supplierId: 's2', name: 'Café Torrado 500g', unitPrice: 12.2, minQty: 24, tiers: [{ qty: 96, off: 8 }], emoji: '☕', featured: true, photos: [photo('realys-cafe'), photo('realys-cafe2')], desc: 'Torra média, moído na hora do pedido. Lote da semana.', promo: { off: 10, until: '7 dias' } },
  { id: 'si5', supplierId: 's1', name: 'Óleo de Soja 900ml', unitPrice: 6.8, minQty: 24, tiers: [{ qty: 120, off: 7 }], emoji: '🫗', photos: [photo('realys-oleo')], desc: 'Óleo de soja refinado, caixa com 20 garrafas.' },
  { id: 'si6', supplierId: 's1', name: 'Queijo Muçarela (kg)', unitPrice: 32.9, minQty: 10, tiers: [{ qty: 40, off: 6 }], emoji: '🧀', featured: true, photos: [photo('realys-mucarela'), photo('realys-mucarela2')], desc: 'Muçarela em peça para fatiar, ideal para pizzarias.' },
];

// Propostas que o FORNECEDOR envia direto para as empresas (oferta ativa).
// status: pendente → aceita / recusada / contraproposta (a empresa pede outro desconto).
export const initialOffers = [
  { id: 'of1', itemId: 'si4', companyId: 'e1', qty: 48, discount: 10, note: 'Lote novo, torra da semana. Frete grátis acima de 48 un.', validUntil: 'sexta', status: 'pendente', counter: null, createdAt: 'Hoje 10:30' },
  { id: 'of2', itemId: 'si6', companyId: 'e2', qty: 20, discount: 8, note: 'Muçarela para pizzaria, entrega em 24 h.', validUntil: 'domingo', status: 'aceita', counter: null, createdAt: 'Ontem 14:05' },
  { id: 'of3', itemId: 'si3', companyId: 'e1', qty: 40, discount: 5, note: 'Preço especial para quem é cliente Realyz.', validUntil: 'amanhã', status: 'contraproposta', counter: 9, createdAt: 'Ontem 09:20' },
];

export const salesByDay = [
  { label: 'Qua', value: 1840 },
  { label: 'Qui', value: 2210 },
  { label: 'Sex', value: 3120 },
  { label: 'Sáb', value: 3980 },
  { label: 'Dom', value: 2650 },
  { label: 'Seg', value: 1720 },
  { label: 'Hoje', value: 1290 },
];

export const finance = [
  { id: 'm1', date: '03/11', desc: 'Vendas no app Realyz', type: 'entrada', value: 1290.4 },
  { id: 'm2', date: '03/11', desc: 'Vendas no balcão', type: 'entrada', value: 640.0 },
  { id: 'm3', date: '02/11', desc: 'Fornecedor - Distribuidora Real', type: 'saida', value: 980.0 },
  { id: 'm4', date: '01/11', desc: 'Aluguel da loja', type: 'saida', value: 2500.0 },
  { id: 'm5', date: '01/11', desc: 'Vídeo patrocinado no Realyz', type: 'saida', value: 49.9 },
  { id: 'm6', date: '31/10', desc: 'Vendas no app Realyz', type: 'entrada', value: 2650.2 },
];

export const upcomingBills = [
  { id: 'b1', due: '10/11', desc: 'Energia elétrica', value: 420.0 },
  { id: 'b2', due: '15/11', desc: 'Salários (2 funcionários)', value: 3600.0 },
  { id: 'b3', due: '20/11', desc: 'Plano mensal Realyz Empresas', value: 89.9 },
];

export const initialProposals = [
  { id: 'pr1', itemId: 'si2', qty: 60, discount: 8, status: 'pendente', counter: null, buyer: 'Mercadinho Bom Preço', createdAt: 'Hoje 09:12' },
  { id: 'pr2', itemId: 'si1', qty: 40, discount: 4, status: 'aceita', counter: null, buyer: 'Mercadinho Bom Preço', createdAt: 'Ontem 16:40' },
];

export const initialOrders = [
  { id: 'o1', items: [{ name: 'Pizza Calabresa Grande', qty: 1, price: 54.9 }], total: 54.9, status: 'Entregue', store: 'Pizzaria da Praça', courier: 'Marcos S.', courierId: 'v2', food: true, requestedBy: 'Pizzaria da Praça' },
];

// Pedidos que chegam para o prestador (no perfil Prestador da demonstração).
export const rideRequests = [
  { id: 'r1', client: 'Beatriz M.', service: 'Corrida', from: 'Rua Augusta, 1200', to: 'Av. Paulista, 900', price: 18.5, distanceKm: 3.2 },
  // Entregas com o ponto no mapa (fromGeo/toGeo): é com eles que a rota inteligente cruza os caminhos.
  { id: 'r2', client: 'Mercadinho Bom Preço', service: 'Entrega', from: 'Av. Brasil, 450 (Centro)', to: 'Rua Teixeira Soares, 1200', price: 9.9, distanceKm: 3.2, fromGeo: { lat: -28.2628, lng: -52.4067 }, toGeo: { lat: -28.242, lng: -52.385 } },
  { id: 'r5', client: 'Farmácia Central', service: 'Entrega', from: 'Rua Morom, 1100 (Centro)', to: 'Rua Paissandu, 1800', price: 9.9, distanceKm: 2.6, fromGeo: { lat: -28.26, lng: -52.404 }, toGeo: { lat: -28.245, lng: -52.388 } },
  { id: 'r6', client: 'Pizzaria Bella Massa', service: 'Entrega', from: 'Rua Independência, 300', to: 'Rua Uruguai, 2500 (São Cristóvão)', price: 11.5, distanceKm: 3.4, fromGeo: { lat: -28.261, lng: -52.406 }, toGeo: { lat: -28.285, lng: -52.43 } },
  { id: 'r3', client: 'Cláudia R.', service: 'Eletricista: trocar chuveiro', from: 'Rua Tamandaré, 310', to: null, price: 120, distanceKm: 1.8 },
  { id: 'r4', client: 'Pizzaria da Praça', service: 'Encanador: vazamento na cozinha', from: 'Praça da Sé, 12', to: null, price: 150, distanceKm: 2.9 },
];

// ---------- Administração (demonstração) ----------
// Na versão real, o login de administrador fica no servidor, com senha criptografada e verificação em duas etapas.
// Administrador e analista: nenhuma senha fica no app. Eles entram pelo servidor (ADMIN_USERNAME/
// ADMIN_PASSWORD e ANALISTA_USERNAME/ANALISTA_PASSWORD no .env), com o Google Authenticator obrigatório.
// Aqui ficam só os nomes de usuário que levam para essa entrada.
export const ADMIN_LOGIN = { users: ['admin', 'evandrohdq'] };
// Analista: abaixo do administrador. Vê e analisa todo o painel, mas não aprova, bloqueia, remove nem muda nada.
export const ANALYST_LOGIN = { user: 'analista' };

export const platformStats = {
  users: 12840,
  companies: 486,
  providers: 1312,
  suppliers: 74,
  ordersToday: 1932,
  gmvToday: 87450.9,
  revenueMonth: 41280.0,
  blockedFakes: 213,
};

export const reports = [
  { id: 'rp1', kind: 'Fake news', target: 'Perfil "Notícias Já"', claim: 'A gasolina vai a R$ 15 amanhã', detail: 'Post diz que a gasolina vai a R$ 15 amanhã. A IA não achou nenhuma reportagem que confirme.', aiScore: 94, status: 'aberta', count: 37 },
  { id: 'rp2', kind: 'Golpe', target: 'Loja "iPhone Barato SP"', detail: 'Anuncia iPhone por R$ 900 e pede pagamento fora do Realyz.', aiScore: 98, status: 'aberta', count: 12 },
  { id: 'rp3', kind: 'Prestador', target: 'Rafael Costa (motoboy)', detail: 'Cliente relata atraso de 40 minutos na entrega.', aiScore: 20, status: 'aberta', count: 1 },
  { id: 'rp4', kind: 'Conteúdo ofensivo', target: 'Comentário em post da Moda Brasil', detail: 'Ofensa a outro usuário.', aiScore: 81, status: 'aberta', count: 4 },
];

export const pendingSignups = [
  { id: 'sg1', name: 'Padaria Pão Quente', type: 'Empresa', doc: 'CNPJ 45.987.123/0001-08', biometria: true, receita: 'Ativa', status: 'pendente' },
  { id: 'sg2', name: 'Gustavo Prado', type: 'Prestador · Eletricista', doc: 'MEI 38.221.904/0001-50', biometria: true, receita: 'Ativa', status: 'pendente' },
  { id: 'sg3', name: 'Atacado Sul Bebidas', type: 'Fornecedor', doc: 'CNPJ 11.234.567/0001-99', biometria: true, receita: 'Ativa', status: 'pendente' },
  { id: 'sg4', name: 'Loja Mega Ofertas', type: 'Empresa', doc: 'CNPJ 00.000.000/0000-00', biometria: false, receita: 'Não encontrada', status: 'pendente' },
];
