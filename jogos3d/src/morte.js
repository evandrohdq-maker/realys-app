// O que o herói perde ao cair, a bênção do templo e o Amuleto da Guarda.
// Sem bênção: perde nível (mais ou menos 2 no 128, e mais para quem tem mais nível), um pouco do treino e a mochila cai no lugar.
// Com bênção: perde só 20% disso e nada cai. O amuleto só segura a mochila. Os dois gastam quando salvam o herói.
import { precisa } from './classes.js'; import { pedeHab, minHab, potes, POTES, COMIDAS } from './treino.js'; import { PESO_RUNA, RUNA_MAX, cabeCom } from './runas.js';
export const NV_LIVRE = 20, POR_NIVEL = 2 / 128, TREINO = .025, COM_BENCAO = .2;
export const perdaNv = (nv, bless) => nv <= NV_LIVRE ? 0 : nv * POR_NIVEL * (bless ? COM_BENCAO : 1);
export const precoBencao = (S) => 200 + S.nivel * 60, precoAmuleto = (S) => 150 + S.nivel * 40;
export const novoAmuleto = () => ({ id: Date.now().toString(36) + 'am' + Math.floor(Math.random() * 1e4).toString(36), s: 'amuleto', r: 2, lv: 1, n: 'Amuleto da Guarda', b: {} });
/** tira nível e treino. O XP total ganho (xpT) não muda: é ele que diz qual aparelho está mais adiantado. */
export function perde(S, bless) {
  const antes = S.nivel, sk0 = {}; S.nvP = Math.max(S.nvP || 0, S.nivel); if (S.nivel <= NV_LIVRE) return { nv: 0, antes, sk: [] };
  const p = Math.max(NV_LIVRE, S.nivel + Math.min(.999, S.xp / precisa(S.nivel)) - perdaNv(S.nivel, bless)); S.nivel = Math.floor(p + 1e-9); S.xp = Math.max(0, Math.round((p - S.nivel) * precisa(S.nivel)));
  const sk = []; for (const k in S.sk || {}) { const h = S.sk[k], m = minHab(k); sk0[k] = h[0]; let t = h[1]; const F = { ...S, sk: { ...S.sk } }; const pede = (n) => { F.sk[k] = [n, 0]; return pedeHab(F, k); }; for (let n = m; n < h[0]; n++) t += pede(n);
    let f = t * TREINO * (bless ? COM_BENCAO : 1); while (f > h[1] && h[0] > m) { f -= h[1]; h[0]--; h[1] = pede(h[0]); } h[1] = Math.max(0, Math.round((h[1] - f) * 10) / 10); if (h[0] < sk0[k]) sk.push([k, sk0[k], h[0]]); }
  return { nv: antes - S.nivel, antes, sk };
}
const soma = (o) => Object.values(o || {}).reduce((a, n) => a + (n || 0), 0);
export const temMochila = (S) => S.itens.length + soma(S.run) + soma(S.com) + potes(S, 'v').reduce((a, n) => a + n, 0) + potes(S, 'm').reduce((a, n) => a + n, 0) > 0;
/** esvazia a mochila (o que está vestido, o ouro, a corda e as penas ficam) e devolve o que caiu */
export function esvazia(S) { const c = { itens: S.itens, v: potes(S, 'v'), m: potes(S, 'm'), run: { ...S.run }, com: { ...S.com } }; S.itens = []; S.poc = S.pocm = 0; S.pot = { v: c.v.slice(1).map(() => 0), m: c.m.slice(1).map(() => 0) }; S.run = {}; S.com = {}; return c; }
/** pega de volta o que couber na capacidade; devolve true quando não sobrou nada */
export function recolhe(S, c, { cabe, livre }) {
  c.itens = c.itens.filter((i) => !cabe(S, i) || (S.itens.push(i), false)); const quantos = (n, peso) => Math.max(0, Math.min(n, Math.floor(livre(S) / peso + .001)));
  for (const t of ['v', 'm']) for (let i = c[t].length; i--;) { const n = quantos(c[t][i], POTES[i][4]); if (!n) continue; c[t][i] -= n; if (i) { S.pot = S.pot || { v: [0, 0, 0], m: [0, 0, 0] }; S.pot[t][i - 1] = (S.pot[t][i - 1] || 0) + n; } else S[t === 'v' ? 'poc' : 'pocm'] = (S[t === 'v' ? 'poc' : 'pocm'] || 0) + n; }
  S.run = S.run || {}; for (const k in c.run) { const n = Math.min(RUNA_MAX - (S.run[k] || 0), quantos(c.run[k], PESO_RUNA)); if (n > 0) { c.run[k] -= n; S.run[k] = (S.run[k] || 0) + n; } }
  S.com = S.com || {}; for (const k in c.com) if (COMIDAS[k]) while (c.com[k] > 0 && livre(S) >= COMIDAS[k][3] && cabeCom(S, k)) { c.com[k]--; S.com[k] = (S.com[k] || 0) + 1; }
  return !(c.itens.length + soma(c.v) + soma(c.m) + soma(c.run) + soma(c.com));
}
