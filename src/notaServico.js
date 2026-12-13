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
// (o CNPJ dentro da chave pode ter letras; o servidor confere se a nota é do próprio prestador)
export function validarNota(txt) {
  const d = String(txt || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^NFS(?=.{50}$)/, '');
  if (d.length === 50 && /^\d{9}[0-9A-Z]{14}\d{27}$/.test(d)) return { ok: true, chave: d, tipo: 'nacional' };
  if (/^\d{1,15}$/.test(d)) return { ok: true, chave: d, tipo: 'municipal' };
  return { ok: false, why: 'Digite a chave de acesso da NFS-e (50 posições) ou o número da nota.' };
}

// Bônus no ranking: parte dos serviços finalizados que têm nota registrada.
export function notaRankBonus(p, done90) {
  const notas = (p && p.notas90) || 0;
  if (!notas) return 0;
  return NOTA_BONUS.rankMax * Math.min(1, notas / Math.max(1, done90 || notas));
}
// Desconto do prestador (lojas parceiras):
// 1. A loja escolhe participar ("Parceira do prestador") e o desconto, de 5% a 10%.
// 2. Sai da parte da loja; a taxa do Realyz continua sobre o preço cheio.
// 3. Limite de R$ 100 de desconto por mês para cada prestador (evita revenda).
// 4. Mercado e comida ficam de fora, a não ser que a própria loja ligue.
// Vale por 90 dias depois da última nota de serviço registrada.
export const DESCONTO = { min: 5, max: 10, limiteMes: 100 };
export const DESCONTO_PRESTADOR_PCT = DESCONTO.max;
const mesAtual = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}`; };
// Situação do desconto: com o servidor, a que ele mandou; na demonstração, pela nota e pelo uso do mês.
export function descontoPrestador(state) {
  if (state && state.user && state.user.serverId) {
    const s = state.descontoPrestadorSrv;
    return s ? { ativo: !!s.ativo, restante: s.restante || 0, usado: s.usadoMes || 0 } : { ativo: false, restante: 0, usado: 0 };
  }
  const ativo = !!(state && state.myProvider && state.myProvider.notas90 > 0);
  const u = state && state.descontoPrestadorUsado;
  const usado = u && u.mes === mesAtual() ? u.valor : 0;
  return { ativo, restante: ativo ? Math.max(0, DESCONTO.limiteMes - usado) : 0, usado };
}
export const temDescontoPrestador = (state) => descontoPrestador(state).ativo;
export const usoDoMes = (state, valor) => {
  const u = state.descontoPrestadorUsado;
  const base = u && u.mes === mesAtual() ? u.valor : 0;
  return { mes: mesAtual(), valor: +(base + valor).toFixed(2) };
};
export const temSeloNota = (p) => !!(p && (p.notas90 > 0 || p.seloNota));
