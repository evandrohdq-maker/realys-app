// Nota de serviço do prestador e desconto do prestador nas lojas parceiras.
// 1. O prestador conclui um serviço pelo Realyz e registra a NFS-e do MEI (chave de 50 números do
//    Emissor Nacional, ou número da nota municipal). Ganha selo "Nota emitida", 1 h no topo da lista
//    de próximos e o desconto nas lojas parceiras por 90 dias.
// 2. A loja escolhe participar ("Parceira do prestador") e o desconto: 5% a 10%. O desconto sai da
//    parte da loja; a comissão do Realyz continua sobre o preço cheio.
// 3. Limite de desconto por prestador: R$ 100 por mês (corta revenda), contado no horário de Brasília.
export const NOTA = { boostMs: 60 * 60 * 1000, validadeMs: 90 * 86400000, limiteMesCents: 10000, pctMin: 5, pctMax: 10 };

// Chave de acesso da NFS-e nacional (50 posições): município (7) + ambiente gerador (1) + tipo de
// inscrição (1: CPF, 2: CNPJ) + inscrição federal (14; o CNPJ pode ter letras) + número (13) +
// ano e mês de emissão (4) + código numérico (9) + DV (1). Nota municipal: só o número (1 a 15).
// Quando o servidor sabe os documentos do prestador (CPF e CNPJ do perfil de trabalho), a nota tem
// de ter sido emitida por um deles; e não pode ser de mês futuro nem de antes do serviço.
export function validarNota(txt, { docs = [], desde = 0, at = Date.now() } = {}) {
  const raw = String(txt || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^NFS(?=.{50}$)/, '');
  if (/^\d{1,15}$/.test(raw)) return { chave: raw, tipo: 'municipal' };
  if (raw.length !== 50) return null;
  if (!/^\d{9}[0-9A-Z]{14}\d{27}$/.test(raw)) return null;
  const tpInsc = raw[8];
  if (tpInsc !== '1' && tpInsc !== '2') return null;
  const insc = raw.slice(9, 23);
  const aa = +raw.slice(36, 38);
  const mm = +raw.slice(38, 40);
  if (mm < 1 || mm > 12) return null;
  const mesNota = (2000 + aa) * 12 + (mm - 1);
  const mesDe = (t) => { const d = new Date(t - 3 * 3600000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
  if (mesNota > mesDe(at)) return { erro: 'A data da nota está no futuro.' };
  if (desde && mesNota < mesDe(desde)) return { erro: 'A nota é de antes deste serviço.' };
  const meus = docs.filter(Boolean).map((d) => String(d).toUpperCase().replace(/[^0-9A-Z]/g, '').padStart(14, '0'));
  if (meus.length && !meus.includes(insc)) return { erro: 'A nota precisa ser emitida no seu CPF ou no CNPJ do seu perfil de trabalho.' };
  return { chave: raw, tipo: 'nacional' };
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
