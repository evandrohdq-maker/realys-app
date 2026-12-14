// Taxas do Realyz Cursos (cursos, apostilas, e-books, treinos e mentorias).
//
// ALTERAR OS VALORES AQUI. É o único lugar: o servidor calcula com eles e o app mostra o que vier
// do servidor (GET /cursos/taxas), sem precisar de APK novo.
//
// Regra do Realyz: a taxa do Realyz fica inteira para o Realyz (servidor, custos, propostas aos
// usuários e lucro). A tarifa do meio de pagamento (GetNet) NUNCA sai da taxa: é somada ao valor
// que o aluno paga, e aparece separada antes de ele confirmar.
//
// Referência (dez/2026): Hotmart 9,9% + R$ 2,49; Kiwify 8,99% + R$ 2,49. O Realyz fica um pouco abaixo.
export const TAXAS_CURSOS = {
  // Taxa por venda aprovada, descontada do criador.
  pct: 8.9,
  fixaCents: 199,
  // Criador grande (faturou mais que isso nos últimos 12 meses no Realyz Cursos).
  grandeAcimaCents: 500000_00,
  grandePct: 7.9,
  // Produto barato (até R$ 10): só porcentagem, sem a parte fixa.
  microAteCents: 1000,
  microPct: 15,
  // Preço mínimo de um produto.
  precoMinCents: 500,
  // Tarifas do meio de pagamento (GetNet), somadas ao valor que o aluno paga.
  // Pix: sem custo. Cartão e link de pagamento: preencher com os valores do plano da GetNet.
  meios: {
    pix: { pct: 0, fixaCents: 0, nome: 'Pix' },
    saldo: { pct: 0, fixaCents: 0, nome: 'Saldo Realyz' },
    // cartao: { pct: 0, fixaCents: 0, nome: 'Cartão' },  // a definir com o plano da GetNet
    // link: { pct: 0, fixaCents: 0, nome: 'Link de pagamento' }, // a definir
  },
  // Garantia: dias para o aluno pedir reembolso; o dinheiro fica retido até acabar.
  garantiaDias: 7,
  // Quem pede muitos reembolsos seguidos fica sem poder comprar cursos.
  reembolsosMax: 3,
  reembolsosJanelaDias: 90,
};

// Taxa do Realyz numa venda (em centavos).
export function taxaCurso(precoCents, { faturamento12mCents = 0 } = {}, T = TAXAS_CURSOS) {
  if (precoCents <= T.microAteCents) return Math.round((precoCents * T.microPct) / 100);
  const pct = faturamento12mCents > T.grandeAcimaCents ? T.grandePct : T.pct;
  return Math.min(precoCents, Math.round((precoCents * pct) / 100) + T.fixaCents);
}

// Tarifa do meio de pagamento (somada ao preço que o aluno paga).
export function tarifaMeio(precoCents, meio = 'saldo', T = TAXAS_CURSOS) {
  const m = T.meios[meio] || T.meios.saldo;
  return Math.round((precoCents * m.pct) / 100) + m.fixaCents;
}

// Resumo para o app (simulador do criador e tela de compra).
export function tabelaPublica(T = TAXAS_CURSOS) {
  return {
    pct: T.pct, fixa: T.fixaCents / 100,
    grandePct: T.grandePct, grandeAcima: T.grandeAcimaCents / 100,
    microAte: T.microAteCents / 100, microPct: T.microPct,
    precoMin: T.precoMinCents / 100,
    garantiaDias: T.garantiaDias,
    meios: Object.fromEntries(Object.entries(T.meios).map(([k, m]) => [k, { nome: m.nome, pct: m.pct, fixa: m.fixaCents / 100 }])),
    // Média do mercado (sem nomes de marcas: regra do app), para o criador comparar.
    mercado: { pct: 9.9, fixa: 2.49 },
  };
}
