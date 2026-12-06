// Hospedagem (servidor): hotéis, pousadas, hostels, temporada e quartos mensais.
// Sem anúncios de exemplo: enquanto ninguém anunciou, a tela mostra o cartão "Sua hospedagem aqui".
// Servidor: server/src/routes/hospedagem.js (reserva, Garantia Realyz e envio direto à FNRH).
import { api, serverOn } from './api';

export const hospedagemOn = serverOn;

// Cliente
export const buscarHospedagem = ({ cidade, tipo, entrada, saida, pessoas } = {}) => {
  const q = Object.entries({ cidade, tipo, entrada, saida, pessoas })
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  return api('GET', '/hospedagem' + (q ? '?' + q : ''));
};
export const verHospedagem = (id) => api('GET', `/hospedagem/anuncios/${encodeURIComponent(id)}`);
export const opcoesHospedagem = () => api('GET', '/hospedagem/opcoes');
export const reservarHospedagem = (dados) => api('POST', '/hospedagem/reservas', dados);
export const minhasReservas = () => api('GET', '/hospedagem/reservas/minhas');
export const cancelarReserva = (id) => api('POST', `/hospedagem/reservas/${id}/cancelar`);

// Anfitrião (conta de empresa)
export const minhaHospedagem = () => api('GET', '/hospedagem/meus');
export const salvarAnuncio = (a) => (a.id ? api('PUT', `/hospedagem/anuncios/${a.id}`, a) : api('POST', '/hospedagem/anuncios', a));
export const removerAnuncio = (id) => api('DELETE', `/hospedagem/anuncios/${id}`);
export const bloquearDatas = (id, datas, abrir = false) => api('PUT', `/hospedagem/anuncios/${id}/bloqueios`, { datas, abrir });
export const fazerCheckin = (id) => api('POST', `/hospedagem/reservas/${id}/checkin`);
export const fazerCheckout = (id) => api('POST', `/hospedagem/reservas/${id}/checkout`);
export const marcarNoShow = (id) => api('POST', `/hospedagem/reservas/${id}/noshow`);
export const enviarFichaFnrh = (id) => api('POST', `/hospedagem/reservas/${id}/fnrh`);
export const salvarFnrh = (cfg) => api('PUT', '/hospedagem/fnrh', cfg);
export const testarFnrh = () => api('POST', '/hospedagem/fnrh/testar');
export const desligarFnrh = () => api('DELETE', '/hospedagem/fnrh');

// CEP → cidade, UF e código IBGE (a ficha do hóspede pede o código da cidade). Consulta pública do ViaCEP.
export async function buscarCep(cep) {
  const so = String(cep || '').replace(/\D/g, '');
  if (so.length !== 8) return null;
  try {
    const r = await fetch(`https://viacep.com.br/ws/${so}/json/`);
    const d = await r.json();
    if (!d || d.erro) return null;
    return { cep: so, cidade: d.localidade || '', uf: d.uf || '', cidadeIbge: d.ibge || '', logradouro: d.logradouro || '', bairro: d.bairro || '' };
  } catch (e) {
    return null;
  }
}

// Datas: AAAA-MM-DD ⇄ "20/12".
export const hojeISO = () => {
  const d = new Date(Date.now() - 3 * 3600000);
  return d.toISOString().slice(0, 10);
};
export const somarDias = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10);
};
export const diasEntre = (a, b) => {
  const t = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((t(b) - t(a)) / 86400000);
};
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const dataCurta = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${SEMANA[w]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
};
// "20/12/2026" ou "20/12" → AAAA-MM-DD
export const lerData = (txt) => {
  const m = String(txt || '').trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if (!m) return /^\d{4}-\d{2}-\d{2}$/.test(String(txt || '').trim()) ? String(txt).trim() : null;
  let ano = m[3] ? Number(m[3]) : Number(hojeISO().slice(0, 4));
  if (ano < 100) ano += 2000;
  const iso = `${ano}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
  if (!m[3] && iso < hojeISO()) return `${ano + 1}${iso.slice(4)}`;
  return iso;
};
export const STATUS_RESERVA = {
  confirmada: 'Confirmada',
  hospedado: 'Hospedado',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
  noshow: 'Não compareceu',
};
export const STATUS_FNRH = {
  nao_se_aplica: null,
  manual: 'Ficha pronta para a recepção enviar',
  pendente: 'Enviando para a FNRH…',
  enviada: 'Ficha entregue na FNRH',
  erro: 'A FNRH recusou: confira e reenvie',
};
