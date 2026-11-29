// Trabalhar para uma empresa no Realyz (o lado do app de server/src/routes/equipe.js).
// - A pessoa recebe o convite, lê o termo ("trabalho para a empresa, não para o Realyz") e aceita.
// - Ganha o perfil "Setor · Empresa" (aba Trabalho na empresa, botão da maleta no topo).
// - Trabalhando pela empresa, as chamadas vão com o cabeçalho X-Realyz-Empresa: o servidor responde
//   como a empresa, só no que ela liberou (conversas, clientes, atendente IA).
import { useEffect, useState } from 'react';
import { api, serverOn, connectEvents } from './api';

let estado = { termo: null, convites: [], empresas: [], carregado: false };
const subs = new Set();
const emit = () => subs.forEach((fn) => fn(estado));
let ouvindo = null;

export function carregarEquipe() {
  if (!serverOn()) return Promise.resolve(estado);
  if (!ouvindo) ouvindo = connectEvents((e) => /^equipe-(convite|removido|decisao)$/.test(e.type) && carregarEquipe());
  return api('GET', '/equipe/minhas', undefined, { 'Cache-Control': 'no-cache' })
    .then((d) => {
      estado = { ...d, carregado: true };
      emit();
      return estado;
    })
    .catch(() => estado);
}
export function useEquipe() {
  const [e, setE] = useState(estado);
  useEffect(() => {
    subs.add(setE);
    if (!estado.carregado) carregarEquipe();
    return () => subs.delete(setE);
  }, []);
  return e;
}

export const aceitarConvite = (id) => api('POST', `/equipe/convites/${id}/aceitar`, { termo: estado.termo && estado.termo.versao }).then((x) => (carregarEquipe(), x));
export const recusarConvite = (id) => api('POST', `/equipe/convites/${id}/recusar`, {}).then((x) => (carregarEquipe(), x));
export const sairDaEmpresa = (companyId) => api('POST', `/equipe/${companyId}/sair`, {}).then((x) => (carregarEquipe(), x));

// Chamadas em nome da empresa (só as liberadas pelo servidor).
// (Leituras levam ?empresa= no endereço: a cópia guardada no aparelho fica separada da conta pessoal.)
export const comoEmpresa = (companyId) => (method, path, body) =>
  api(method, method === 'GET' ? `${path}${path.includes('?') ? '&' : '?'}empresa=${encodeURIComponent(companyId)}` : path, body, { 'X-Realyz-Empresa': companyId });
export const marcarAtivo = (companyId, on = true) => api('POST', `/equipe/${companyId}/ativo`, { on }).catch(() => null);
export const pedirFechar = (companyId, dados) => api('POST', `/equipe/${companyId}/fechar`, dados);
export const aprovacoes = (companyId) => api('GET', `/equipe/${companyId}/aprovacoes`, undefined, { 'Cache-Control': 'no-cache' });
export const decidir = (id, aprovar, motivo) => api('POST', `/equipe/aprovacoes/${id}/${aprovar ? 'aprovar' : 'recusar'}`, aprovar ? {} : { motivo });

// Empresa: a equipe dela.
export const minhaEquipe = () => api('GET', '/empresa/equipe', undefined, { 'Cache-Control': 'no-cache' });
export const convidar = (dados) => api('POST', '/empresa/equipe', dados);
export const mudarFuncionario = (id, dados) => api('PUT', `/empresa/equipe/${id}`, dados);
export const tirarAcesso = (id) => api('DELETE', `/empresa/equipe/${id}`);
export const registroEquipe = () => api('GET', '/empresa/equipe/registro', undefined, { 'Cache-Control': 'no-cache' });
