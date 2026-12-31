// CARGA DO PORÃO (Evandro, 31/12/2026, 18h20 a 18h36): o que os piratas e as ilhas do tesouro deixam só vende em outra cidade e só viaja no barco dos jogadores.
// Um monte por ilha: { ilha: [[origem, tipo, quantos, valor de cada], ...] }. Quem viaja sem o barco deixa a carga guardada no porto, sem perder nada.
export const CABE = 30, TIPOS = [
  ['Trigo dourado', 'Queijo curado', 'Mel do campo'], ['Pele de urso', 'Marfim entalhado', 'Pérola de gelo'], ['Especiarias', 'Seda tingida', 'Ouro das dunas'], ['Sal grosso', 'Peixe defumado', 'Coral raro'], ['Ervas do pântano', 'Poção antiga', 'Essência de bruxa'], ['Carvão negro', 'Ferro forjado', 'Rubi bruto'], ['Madeira nobre', 'Vinho velho', 'Estátua de prata'], ['Osso polido', 'Pergaminho', 'Coroa esquecida']];
export const nomeC = (o, k) => TIPOS[o % TIPOS.length][k] || 'Carga', RARA = ['comum', 'fina', 'rara'], BASE = [28, 60, 140];
const acaso = (...l) => { let h = 2166136261; for (const c of l.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
/** quanto esta cidade paga hoje por aquela mercadoria: de 80% a 170%; 0 = é daqui mesmo, não compra */
export const paga = (ilha, o, k, dia) => (ilha === o ? 0 : Math.round((.8 + .9 * acaso(ilha, o, k, dia)) * 100) / 100);
export const total = (l) => (l || []).reduce((a, q) => a + q[2], 0);
export const limpa = (c) => { const o = {}; if (c && typeof c === 'object') for (const [i, l] of Object.entries(c)) { const q = (Array.isArray(l) ? l : []).filter((x) => Array.isArray(x) && x.length === 4 && x.every((v) => Number.isFinite(v) && v >= 0) && x[1] < 3 && x[2] > 0).slice(0, 60); if (q.length) o[i] = q; } return o; };
/** guarda n volumes; devolve quantos couberam */
export function poe(c, ilha, o, k, v, n = 1) { const l = c[ilha] ||= [], m = Math.min(n, CABE - total(l)); if (m <= 0) { if (!l.length) delete c[ilha]; return 0; } const q = l.find((x) => x[0] === o && x[1] === k); if (q) { q[3] = Math.round((q[3] * q[2] + v * m) / (q[2] + m)); q[2] += m; } else l.push([o, k, m, Math.round(v)]); return m; }
/** o barco dos jogadores leva a carga para a outra ilha (o que não couber fica) */
export function leva(c, de, para) { const l = c[de]; if (!l || de === para) return 0; let n = 0; for (const q of l) { const m = poe(c, para, q[0], q[1], q[3], q[2]); q[2] -= m; n += m; } c[de] = l.filter((q) => q[2] > 0); if (!c[de].length) delete c[de]; return n; }
/** vende tudo de um tipo; devolve o ouro */
export function vende(c, ilha, o, k, dia) { const l = c[ilha] || [], q = l.find((x) => x[0] === o && x[1] === k), p = q ? paga(ilha, o, k, dia) : 0; if (!p) return 0; c[ilha] = l.filter((x) => x !== q); if (!c[ilha].length) delete c[ilha]; return Math.round(q[2] * q[3] * p); }
