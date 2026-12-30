// COZINHA DO ACAMPAMENTO (Evandro, 30/12/2026): na fogueira a caça vira comida melhor. Cada receita: o que gasta, quanto rende e quantos segundos leva. "carne" aceita qualquer caça.
import { COMIDAS } from './treino.js'; import { cabeCom, ocupa, sacola, sacolaMax } from './runas.js';
export const CARNES = ['carne', 'ave', 'coelho', 'cervo', 'javali'];
export const RECEITAS = { seca: { g: { caca: 1 }, n: 1, t: 10, d: 'Carne salgada e defumada. Pesa pouco e aguenta viagem longa.' }, espeto: { g: { caca: 1, cogu: 1 }, n: 1, t: 8, d: 'Caça e cogumelos no espeto, direto na brasa.' }, folha: { g: { peixe: 1, maca: 1 }, n: 1, t: 8, d: 'Peixe com maçã, embrulhado em folhas.' }, ensopado: { g: { caca: 2, cogu: 2 }, n: 1, t: 14, d: 'Panela cheia. É o que mais alimenta.' } };
const tem = (S, k) => (S.com || {})[k] || 0, soma = (S) => CARNES.reduce((a, k) => a + tem(S, k), 0);
export const ingr = (S, k) => Object.entries(RECEITAS[k].g).map(([q, n]) => ({ k: q, n, tem: q === 'caca' ? soma(S) : tem(S, q), nome: q === 'caca' ? 'carne de caça' : COMIDAS[q][0].toLowerCase() }));
/** quais carnes saem: as mais simples primeiro */
const gasta = (S, k) => { const l = []; for (const [q, n] of Object.entries(RECEITAS[k].g)) if (q !== 'caca') l.push([q, n]); else { let f = n; for (const c of CARNES.slice().sort((a, b) => COMIDAS[a][1] - COMIDAS[b][1])) { const x = Math.min(f, tem(S, c)); if (x) { l.push([c, x]); f -= x; } } } return l; };
export const quantas = (S, k) => Math.min(...ingr(S, k).map((q) => Math.floor(q.tem / q.n)));
export const cabeP = (S, k) => sacola(S) - gasta(S, k).reduce((a, [q, n]) => a + ocupa(q) * n, 0) + ocupa(k) * RECEITAS[k].n <= sacolaMax(S);
export const cozinha = (S, k) => { if (quantas(S, k) < 1 || !cabeP(S, k)) return false; for (const [q, n] of gasta(S, k)) S.com[q] -= n; S.com[k] = tem(S, k) + RECEITAS[k].n; return true; };
void cabeCom;
