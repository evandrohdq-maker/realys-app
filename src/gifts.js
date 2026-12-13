// Presentes em créditos Realyz: de cliente para cliente, de cliente para prestador de serviço e
// de empresa para cliente.
//
// Como funciona:
// - Quem presenteia paga só o valor do presente. A taxa do Realyz (10%) sai de dentro do presente:
//   num presente de R$ 500, quem dá paga R$ 500, quem recebe fica com R$ 450 e o Realyz com R$ 50.
// - Quem recebe não precisa aceitar: é presente, entra na hora como "créditos de presente".
// - Créditos de presente NÃO podem ser sacados. Servem só para comprar produtos dentro do Realyz
//   (lojas, Food, Shop, Tecnologia e Agro) e contratar serviços (taxa de visita). São usados primeiro, antes do saldo.
// - A taxa do Realyz (10%) fica retida no Realyz; o valor do presente já está no caixa, por isso pode virar compra.

export const GIFT_FEE_PCT = 10; // taxa do Realyz sobre o valor do presente (fica retida no Realyz)
export const GIFT_FEE_MIN = 0; // sempre 10%, sem valor mínimo
export const GIFT_MIN = 5;
export const GIFT_MAX = 2000;
export const GIFT_AMOUNTS = [10, 20, 50, 100];

// Quanto chega para quem recebe (valor menos a taxa).
export const giftNet = (amount) => +(amount - giftFee(amount)).toFixed(2);
export const giftFee = (amount) => (amount > 0 ? +Math.max(GIFT_FEE_MIN, (amount * GIFT_FEE_PCT) / 100).toFixed(2) : 0);

export const OCCASIONS = {
  pessoa: ['Aniversário', 'Obrigado', 'Parabéns', 'Só porque sim'],
  prestador: ['Obrigado pelo serviço', 'Caixinha', 'Trabalho caprichado', 'Boas festas'],
  empresa: ['Cliente fiel', 'Boas-vindas', 'Desculpe o atraso', 'Aniversário'],
  gorjeta: ['Gorjeta pela entrega', 'Entrega rápida', 'Comida quentinha', 'Obrigado'],
};

// Créditos de presente que o usuário da demonstração já recebeu.
const daysAgo = (d) => Date.now() - d * 86400000;
export const initialGifts = [
  { id: 'gf1', dir: 'recebido', from: { name: 'Mercadinho Bom Preço', kind: 'empresa', logo: '🛒' }, amount: 20, occasion: 'Cliente fiel', message: 'Obrigado por comprar com a gente todo mês! 💛', at: daysAgo(3) },
  { id: 'gf2', dir: 'recebido', from: { name: 'Ana Paula', kind: 'pessoa', id: 'u1' }, amount: 15, occasion: 'Obrigado', message: 'Valeu pela indicação do eletricista!', at: daysAgo(6) },
];
export const initialGiftCredits = 35;

// ── Presentes nas lives ────────────────────────────────────────────────────────────────────
// Quem assiste envia presentes animados para quem está transmitindo (usuário, artista, empresa,
// prestador, fornecedor). Paga com o saldo da carteira: valor do presente + a mesma taxa do Realyz.
// Quem transmite junta "créditos de live" e pode convertê-los em moeda Realyz (RLS) na carteira,
// 1 crédito = 1 RLS. Depois de convertido, vira saldo normal: compra, presenteia e segue as regras
// de saque da carteira.
export const LIVE_GIFTS = [
  { key: 'rosa', emoji: '🌹', name: 'Rosa', value: 1 },
  { key: 'coracao', emoji: '💛', name: 'Coração', value: 2 },
  { key: 'aplauso', emoji: '👏', name: 'Aplausos', value: 5 },
  { key: 'estrela', emoji: '🌟', name: 'Estrela', value: 10 },
  { key: 'coroa', emoji: '👑', name: 'Coroa', value: 50 },
  { key: 'foguete', emoji: '🚀', name: 'Foguete', value: 100 },
  { key: 'diamante', emoji: '💎', name: 'Diamante', value: 300 },
  // A Flor de Lótus é a própria flor dourada da Lotus (imagem). O emoji 🌸 só aparece em textos.
  { key: 'lotus', emoji: '🌸', image: 'lotus', name: 'Flor de Lótus', value: 500 },
];
export const LIVE_GIFT_QTY = [1, 5, 10];
export const LIVE_CONVERT_MIN = 10; // mínimo de créditos de live para converter em moeda Realyz

// Saque do que a pessoa RECEBEU de presente (créditos de presente + créditos de live), mostrado em reais.
// O fã paga o presente; o Realyz retém 10% no envio. No saque, o criador fica com 75% do que os fãs pagaram.
//   - pagamento mensal automático: o que entrou até o fim do mês é pago por Pix no dia 15 do mês seguinte,
//     sem pedir; abaixo de R$ 50 acumula para o mês seguinte;
//   - saque antecipado, a partir de R$ 1.000 em presentes recebidos: saca na hora e perde 15% (63,75%).
// O Pix vai para a chave cadastrada ou, sem chave, para o CNPJ (receber presentes exige CNPJ).
// Pontos que a PLATAFORMA dá (avaliar, assistir, comprar, mandar presente) nunca viram saque.
export const CASHOUT_KEEP_PCT = 75; // do valor dos presentes, no pagamento mensal
export const CASHOUT_EARLY_LOSS_PCT = 15;
export const CASHOUT_EARLY_KEEP_PCT = +((CASHOUT_KEEP_PCT * (100 - CASHOUT_EARLY_LOSS_PCT)) / 100).toFixed(2); // 63,75
export const CASHOUT_MONTHLY_MIN = 50; // R$ líquidos para o pagamento do dia 15
export const CASHOUT_EARLY_MIN = 1000; // R$ em presentes recebidos para antecipar
export const CASHOUT_PAY_DAY = 15;
export const receivedPool = (state) => +((state.giftCredits || 0) + (state.liveCredits || 0)).toFixed(2);
export const cashoutQuote = (state, early = false) => {
  const gross = receivedPool(state); // créditos (90% do que os fãs pagaram)
  const giftValue = gross / (1 - GIFT_FEE_PCT / 100); // o que os fãs pagaram nos presentes
  const keep = early ? CASHOUT_EARLY_KEEP_PCT : CASHOUT_KEEP_PCT;
  const net = +((giftValue * keep) / 100).toFixed(2);
  const ok = early ? giftValue >= CASHOUT_EARLY_MIN : net >= CASHOUT_MONTHLY_MIN;
  return { gross, giftValue: +giftValue.toFixed(2), keep, fee: +(gross - net).toFixed(2), net, early, ok };
};
export const liveGiftOf = (key) => LIVE_GIFTS.find((g) => g.key === key) || LIVE_GIFTS[0];
export const liveGiftCost = (gift, qty = 1) => {
  const value = +(gift.value * qty).toFixed(2);
  const fee = giftFee(value);
  // total = o que sai de quem envia (só o valor); net = o que chega para quem recebe.
  return { value, fee, total: value, net: +(value - fee).toFixed(2) };
};

// Créditos de live que o usuário da demonstração já ganhou em lives anteriores.
// Presentes de live: começam zerados; só entram os que chegam de verdade nas minhas lives.
export const initialLiveCredits = 0;
export const initialLiveGifts = [];
