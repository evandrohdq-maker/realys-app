// Pontos Realyz: o cliente ganha pontos a cada avaliação e troca por créditos promocionais
// fechados em parceria com as empresas, restaurantes, fornecedores e prestadores do app.
//
// - Cada nota dada (loja, restaurante, motoboy, prestador): +10 pontos.
// - Com comentário de pelo menos 15 letras: +5 pontos a mais.
// - Também ganha assistindo lives e clipes (com limite por dia) e comprando.
// - Os pontos são trocados só por serviços do Realyz: boosts e anúncios (POINT_SHOP abaixo).

export const POINTS_PER_RATING = 10;
export const POINTS_COMMENT_BONUS = 5;

// ───────── Equivalência dos pontos (a plataforma nunca empata) ─────────
// 1 ponto vale R$ 0,01 em serviços do Realyz (100 pontos = R$ 1). Boosts e anúncios custam em
// pontos exatamente o que custam em reais. Mas quem gasta ganha de volta só EARN_PCT% do valor
// em pontos (5%): gastou R$ 79,60 em presentes, ganha 398 pontos (R$ 3,98 em boosts e anúncios);
// a cada 1.000 pontos, R$ 10 para anúncios. Um anúncio de 30 s (1.990 pontos) pede uns R$ 400 gastos.
export const POINT_VALUE = 0.01;
export const EARN_PCT = 5; // metade da taxa do presente (10%): o Realyz sempre fica com margem
export const pointsFromSpend = (amount) => Math.max(0, Math.floor((amount * EARN_PCT) / 100 / POINT_VALUE));
export const pointsToReais = (pts) => +(pts * POINT_VALUE).toFixed(2);

// Quem manda presentes ganha EARN_PCT% do valor em pontos a cada presente e, a cada
// GIFT_STREAK_EVERY presentes enviados, um bônus pequeno de repetição.
export const GIFT_STREAK_EVERY = 10;
export const GIFT_STREAK_BONUS = 50; // = R$ 0,50 em serviços
export function giftPoints(amount, sentBefore) {
  const base = Math.max(1, pointsFromSpend(amount));
  const bonus = (sentBefore + 1) % GIFT_STREAK_EVERY === 0 ? GIFT_STREAK_BONUS : 0;
  return { base, bonus, total: base + bonus };
}

export const pointsFor = (items) =>
  items.filter((it) => it.stars > 0).reduce((n, it) => n + POINTS_PER_RATING + ((it.text || '').trim().length >= 15 ? POINTS_COMMENT_BONUS : 0), 0);

// Pontos Realyz valem SÓ em serviços da própria plataforma (boosts e anúncios), para não sair
// dinheiro do caixa: não viram saldo, não sacam, não transferem e não pagam produtos, serviços
// de terceiros, taxas ou presentes. Quem quiser, paga o mesmo boost em dinheiro (R$, do saldo).
// O boost pago tem prioridade; o boost com pontos entra no espaço que sobra (não tira venda).
export const POINT_RULES = {
  watchDailyCap: 100, // máximo de pontos por dia assistindo lives e clipes (anti-farm)
  validityMonths: 12, // pontos vencem 12 meses depois de ganhos
};

// target: onde o boost age. hours: quanto tempo dura (anúncio passa por análise antes de ir ao ar).
export const POINT_SHOP = [
  { id: 'bp1', target: 'prestador', icon: '⚡', title: 'Boost de prestador 1 h', desc: 'Seu perfil no topo das indicações da sua região', hours: 1, points: 300, money: 4.9 },
  { id: 'bp2', target: 'prestador', icon: '🌅', title: 'Boost de prestador 4 h', desc: 'A manhã inteira no topo para pegar mais trabalho', hours: 4, points: 900, money: 14.9 },
  { id: 'bd1', target: 'date', icon: '💘', title: 'Boost no Date 30 min', desc: 'Seu perfil aparece primeiro para quem está perto', hours: 0.5, points: 250, money: 3.9 },
  { id: 'bd2', target: 'date', icon: '✨', title: '+3 charmes hoje', desc: 'A pessoa vê que você curtiu antes de decidir', hours: 0, points: 150, money: 2.9 },
  { id: 'bv1', target: 'produto', icon: '🛍️', title: 'Boost de produto 24 h', desc: 'Seu produto em destaque na Loja e nas buscas', hours: 24, points: 600, money: 9.9 },
  { id: 'bv2', target: 'produto', icon: '🚀', title: 'Boost de produto 7 dias', desc: 'Destaque contínuo na vitrine da categoria', hours: 168, points: 3000, money: 49.9 },
  { id: 'bc1', target: 'post', icon: '📣', title: 'Boost de publicação 24 h', desc: 'Sua publicação aparece para mais gente no Início', hours: 24, points: 200, money: 2.9 },
  { id: 'bl1', target: 'live', icon: '🔴', title: 'Boost de transmissão 30 min', desc: 'Sua live no "Em destaque" do assunto', hours: 0.5, points: 300, money: 4.9 },
  { id: 'ba1', target: 'anuncio', icon: '📺', title: 'Anúncio de 30 s · horário padrão', desc: 'Entre os clipes da Loja e da Comida, horário comercial', hours: 24, points: 1000, money: 19.9 },
  { id: 'ba2', target: 'anuncio', icon: '🌟', title: 'Anúncio de 30 s · horário nobre', desc: 'Das 18h às 22h, quando mais gente está no app', hours: 24, points: 2500, money: 49.9 },
  // Vitrine de shows do artista (src/artistShows.js): primeiro em Artistas e nas buscas por show.
  { id: 'bh1', target: 'artista', icon: '🎤', title: 'Vitrine de shows em destaque · 24 h', desc: 'Primeiro em Artistas › Contrate para o seu evento e nas buscas por show', hours: 24, points: 990, money: 9.9 },
  { id: 'bh2', target: 'artista', icon: '🌟', title: 'Vitrine de shows em destaque · 7 dias', desc: 'A semana inteira no topo, com o selo Em destaque', hours: 168, points: 4990, money: 49.9 },
  { id: 'bh3', target: 'artista', icon: '⭕', title: 'Registro patrocinado do show · 24 h', desc: 'A arte do seu show na faixa de registros do Início, com o botão Contratar', hours: 24, points: 990, money: 9.9 },
  // Espaços de publicidade (valores definidos em 14/11/2026; referências em src/taxas.js › publicidade).
  { id: 'bs1', target: 'anuncio', icon: '⭕', title: 'Registro patrocinado · 24 h', desc: 'Seu registro na faixa do Início, com botão de oferta', hours: 24, points: 990, money: 9.9 },
  { id: 'bb1', target: 'anuncio', icon: '🔎', title: 'Patrocinado nas buscas · 24 h', desc: 'Sua loja em primeiro lugar nas buscas e na lista da categoria', hours: 24, points: 1490, money: 14.9 },
  { id: 'bb2', target: 'anuncio', icon: '🔝', title: 'Patrocinado nas buscas · 7 dias', desc: 'A semana inteira em primeiro lugar nas buscas', hours: 168, points: 7990, money: 79.9 },
  { id: 'bn1', target: 'anuncio', icon: '🖼️', title: 'Banner da vitrine · 24 h', desc: 'Banner grande no topo da Loja ou da Comida', hours: 24, points: 3990, money: 39.9 },
  { id: 'bn2', target: 'anuncio', icon: '🏆', title: 'Banner da vitrine · 7 dias', desc: 'A semana inteira no topo da Loja ou da Comida', hours: 168, points: 19990, money: 199.9 },
];
// Preço em pontos = preço em reais convertido (sem desconto): 1 anúncio de R$ 19,90 = 1.990 pontos.
POINT_SHOP.forEach((o) => {
  o.points = Math.round(o.money / POINT_VALUE);
});
export const BOOST_TARGETS = {
  prestador: 'Prestador de serviço',
  date: 'Date',
  produto: 'Empresas e produtos',
  post: 'Início',
  live: 'Ao vivo',
  anuncio: 'Anúncios',
  artista: 'Vitrine de shows',
};
export const pointOffer = (id) => POINT_SHOP.find((o) => o.id === id);
// Boost ainda valendo para este alvo (o mais longo).
export const activeBoost = (state, target) =>
  (state.boosts || []).filter((b) => b.target === target && b.until && b.until > Date.now()).sort((a, b) => b.until - a.until)[0] || null;
// Pontos ganhos hoje assistindo (lives e clipes), para o limite diário.
export const watchedToday = (log) => {
  const d = new Date();
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return (log || []).filter((l) => l.at >= start && l.points > 0 && (l.desc || '').startsWith('Assistiu')).reduce((n, l) => n + l.points, 0);
};

export const initialPoints = 60; // pontos de avaliações anteriores (demonstração)

// Quanto dos créditos promocionais vale no carrinho agora: { off, used: { [creditId]: valor } }.
import { descontoPrestador } from './notaServico';

export function promoDiscount(state, lines) {
  const used = {};
  let off = 0;
  const left = {};
  lines.forEach((l) => (left[l.product.storeId] = (left[l.product.storeId] || 0) + l.product.price * l.qty));
  (state.promoCredits || [])
    .filter((pc) => pc.kind === 'loja' && !pc.used)
    .forEach((pc) => {
      const v = Math.min(pc.value, left[pc.partnerId] || 0);
      if (v > 0) {
        used[pc.id] = v;
        left[pc.partnerId] -= v;
        off += v;
      }
    });
  // Prestador com nota de serviço pelo Realyz: 10% bancados pela loja (src/notaServico.js).
  // Só nas lojas parceiras (a loja escolhe de 5% a 10%) e até o limite de R$ 100 no mês.
  let prestador = 0;
  const dp = descontoPrestador(state);
  if (dp.ativo && dp.restante > 0) {
    let resta = dp.restante;
    Object.keys(left).forEach((sid) => {
      const st = (state.stores || []).find((x) => x.id === sid);
      const pct = (st && st.descontoPrestador) || 0;
      if (!pct || resta <= 0) return;
      const v = +Math.min(resta, (left[sid] * pct) / 100).toFixed(2);
      left[sid] -= v;
      resta -= v;
      prestador += v;
    });
    off += prestador;
  }
  // Cupom do Clube Realyz (vale em qualquer parceiro): um por pedido, depois dos créditos de loja.
  const rest = Object.values(left).reduce((a, b) => a + b, 0);
  const cupom = (state.promoCredits || []).find((pc) => pc.kind === 'cupom' && !pc.used);
  if (cupom && rest >= (cupom.minOrder || 0)) {
    const v = +Math.min(cupom.cap, (rest * cupom.pct) / 100).toFixed(2);
    if (v > 0) {
      used[cupom.id] = v;
      off += v;
    }
  }
  return { off: +off.toFixed(2), used, prestador: +prestador.toFixed(2) };
}
