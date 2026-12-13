// Nota de serviço pelo Realyz (bonificação do prestador).
// Serviço fechado e pago pelo Realyz (taxa de 10% normal) + nota de serviço (NFS-e) registrada aqui =
// o prestador ganha, sem desconto em dinheiro para ninguém:
//  - selo "Nota emitida" no perfil e nos resultados;
//  - mais posição no ranking da região, proporcional a quantos serviços dele têm nota (até +0,10,
//    sem passar por cima da avaliação: um prestador mal avaliado não fura a fila só por emitir nota);
//  - 1 hora de boost grátis por nota (no topo das indicações) e pontos para trocar por mais boosts.
// A nota é do MEI do prestador (Emissor Nacional da NFS-e, entrando com o gov.br). Aqui ele registra a
// chave de acesso de 50 dígitos (ou o número da nota municipal).
export const NOTA_BONUS = { points: 150, boostHours: 1, rankMax: 0.1 };
export const EMISSOR_NACIONAL_URL = 'https://www.nfse.gov.br/EmissorNacional';

// Chave de acesso da NFS-e nacional: 50 dígitos. Nota municipal: número com 1 a 15 dígitos.
export function validarNota(txt) {
  const d = String(txt || '').replace(/\D/g, '');
  if (d.length === 50) return { ok: true, chave: d, tipo: 'nacional' };
  if (d.length >= 1 && d.length <= 15) return { ok: true, chave: d, tipo: 'municipal' };
  return { ok: false, why: 'Digite a chave de acesso da NFS-e (50 números) ou o número da nota.' };
}

// Bônus no ranking: parte dos serviços finalizados que têm nota registrada.
export function notaRankBonus(p, done90) {
  const notas = (p && p.notas90) || 0;
  if (!notas) return 0;
  return NOTA_BONUS.rankMax * Math.min(1, notas / Math.max(1, done90 || notas));
}
// Desconto do prestador: quem registrou nota de serviço nos últimos 90 dias ganha 10% nas compras das
// lojas do Realyz. Regra para os lojistas: o desconto sai da parte da loja (ela ganha o fluxo de compras
// dos prestadores); a taxa do Realyz continua sobre o preço cheio.
export const DESCONTO_PRESTADOR_PCT = 10;
export const temDescontoPrestador = (state) => !!(state && state.myProvider && state.myProvider.notas90 > 0);
export const temSeloNota = (p) => !!(p && p.notas90 > 0);
