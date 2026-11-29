// Transporte de verdade (servidor): linhas da cidade e viagens das empresas de ônibus no Realyz.
// Enquanto nenhuma empresa cadastrou nada, o app mostra os dados de EXEMPLO (src/extraData.js).
import { useEffect, useState } from 'react';
import { api, serverOn } from './api';
import { transitLines, trips, transitCompanies } from './extraData';

let real = null; // { linhas, viagens, empresas } do servidor
const subs = new Set();
let pedido = null;
export function loadTransit(force = false) {
  if (!serverOn()) return Promise.resolve(null);
  if (pedido && !force) return pedido;
  pedido = api('GET', '/transporte')
    .then((r) => {
      real = r && (r.linhas.length || r.viagens.length) ? r : null;
      subs.forEach((fn) => fn());
      return real;
    })
    .catch(() => null)
    .finally(() => setTimeout(() => (pedido = null), 60000));
  return pedido;
}

// { linhas, viagens, empresa(id) → nome, exemplo: true se ainda são os dados de exemplo }
export function transitData() {
  if (real) {
    const nomes = Object.fromEntries(real.empresas.map((e) => [e.id, e.name]));
    return { linhas: real.linhas, viagens: real.viagens, empresa: (id) => nomes[id] || '', exemplo: false };
  }
  return { linhas: transitLines, viagens: trips, empresa: (id) => (transitCompanies.find((c) => c.id === id) || {}).name || '', exemplo: true };
}

export function useTransit() {
  const [, tick] = useState(0);
  useEffect(() => {
    const fn = () => tick((n) => n + 1);
    subs.add(fn);
    loadTransit();
    return () => subs.delete(fn);
  }, []);
  return transitData();
}

// Painel da empresa de ônibus.
export const meuTransporte = () => api('GET', '/transporte/meus');
export const salvarLinha = (l) => (l.id ? api('PUT', `/transporte/linhas/${l.id}`, l) : api('POST', '/transporte/linhas', l)).then((x) => (loadTransit(true), x));
export const removerLinha = (id) => api('DELETE', `/transporte/linhas/${id}`).then((x) => (loadTransit(true), x));
export const salvarViagem = (v) => (v.id ? api('PUT', `/transporte/viagens/${v.id}`, v) : api('POST', '/transporte/viagens', v)).then((x) => (loadTransit(true), x));
export const removerViagem = (id) => api('DELETE', `/transporte/viagens/${id}`).then((x) => (loadTransit(true), x));
