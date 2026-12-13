// Nota de serviço do prestador e desconto do prestador nas lojas parceiras.
// 1. O prestador conclui um serviço pelo Realyz e registra a NFS-e do MEI (chave de 50 números do
//    Emissor Nacional, ou número da nota municipal). Ganha selo "Nota emitida", 1 h no topo da lista
//    de próximos e o desconto nas lojas parceiras por 90 dias.
// 2. A loja escolhe participar ("Parceira do prestador") e o desconto: 5% a 10%. O desconto sai da
//    parte da loja; a comissão do Realyz continua sobre o preço cheio.
// 3. Limite de desconto por prestador: R$ 100 por mês (corta revenda), contado no horário de Brasília.
export const NOTA = { boostMs: 60 * 60 * 1000, validadeMs: 90 * 86400000, limiteMesCents: 10000, pctMin: 5, pctMax: 10 };

export function validarNota(txt) {
  const d = String(txt || '').replace(/\D/g, '');
  if (d.length === 50) return { chave: d, tipo: 'nacional' };
  if (d.length >= 1 && d.length <= 15) return { chave: d, tipo: 'municipal' };
  return null;
}

// Início do mês de Brasília (UTC-3, sem horário de verão).
export function inicioMes(at = Date.now()) {
  const d = new Date(at - 3 * 3600000);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) + 3 * 3600000;
}

export function makeNotaServico(db) {
  const notas90 = (userId, at = Date.now()) => db.prepare('SELECT COUNT(*) n FROM service_notas WHERE provider_id = ? AND created_at > ?').get(userId, at - NOTA.validadeMs).n;
  const usadoMes = (userId, at = Date.now()) => db.prepare("SELECT COALESCE(SUM(desconto_prestador),0) s FROM orders WHERE buyer_id = ? AND created_at >= ? AND status != 'Cancelado'").get(userId, inicioMes(at)).s;
  const situacao = (userId, at = Date.now()) => {
    const n = notas90(userId, at);
    const usado = usadoMes(userId, at);
    return { ativo: n > 0, notas90: n, usadoMesCents: usado, limiteMesCents: NOTA.limiteMesCents, restanteCents: n > 0 ? Math.max(0, NOTA.limiteMesCents - usado) : 0 };
  };
  return { notas90, usadoMes, situacao };
}
