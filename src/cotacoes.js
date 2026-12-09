// Cotações do servidor (server/src/cotacoes.js): moedas, petróleo, metais, bolsas agrícolas e insumos.
// Guardadas por 10 minutos no app. Sem servidor (demonstração), não há cotações de verdade.
import { useEffect, useState } from 'react';
import { api, serverOn } from './api';

let mem = null;
let quando = 0;
let pendente = null;
const subs = new Set();

export function carregarCotacoes(force) {
  if (!serverOn()) return Promise.resolve(null);
  if (!force && mem && Date.now() - quando < 10 * 60 * 1000) return Promise.resolve(mem);
  if (!pendente) {
    pendente = api('GET', '/cotacoes')
      .then((c) => {
        if (c) {
          mem = c;
          quando = Date.now();
          subs.forEach((fn) => fn(c));
        }
        return mem;
      })
      .catch(() => mem)
      .finally(() => (pendente = null));
  }
  return pendente;
}

export function useCotacoes() {
  const [c, setC] = useState(mem);
  useEffect(() => {
    subs.add(setC);
    carregarCotacoes(false).then((x) => setC(x || false));
    return () => subs.delete(setC);
  }, []);
  return c;
}

export const num = (v, casas = 2) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }));
export const quandoFoi = (t) => {
  if (!t) return '';
  const d = new Date(t);
  const hoje = new Date().toDateString() === d.toDateString();
  return hoje ? `hoje, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : d.toLocaleDateString('pt-BR');
};
