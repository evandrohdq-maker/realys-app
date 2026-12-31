// Lendas: como cada magia é mirada. ['l', alcance, largura] = em linha; ['p', raio] = numa área do chão.
// O que não está aqui acontece em volta do próprio herói (ou na equipe) e sai na hora.
export const MIRA_MAX = 12;
export const MIRA = { salto: ['p', 3.8], gelo: ['l', 13, 1.8], chuva: ['p', 3.1], leque: ['l', 11, 6], bola: ['l', 12, 2], meteoro: ['p', 4.6], raiz: ['l', 9.5, 5.7, 1], nova: ['l', 9.5, 5.7, 1], veneno: ['l', 11, 3], titan: ['p', 6], cometa: ['l', 16, 3], lua: ['l', 15, 6], fenix9: ['l', 18, 5], sugar: ['p', 5], peste: ['p', 9.2], ceifador: ['p', 8], legiao: ['p', 9.5], runa9: ['p', 2.9] };
/** Mira automática das magias em área (Evandro, 29/12/2026): acha o ponto que pega mais criaturas.
 *  l = criaturas à vista; eu = herói; alvo = a escolhida pelo jogador, que só desempata. Devolve { x, z, n } ou null. */
export function grupo9(id, l, eu, alvo = null) {
  const M = MIRA[id]; if (!M || id === 'salto' || !l.length) return null;
  const linha = M[0] === 'l', mx = linha ? M[1] : MIRA_MAX, /* vale o número de criaturas (Evandro, 31/12/2026, 15h03); chefe conta por duas e a especial só desempata */ peso = (e) => e.chefe ? 2 : e.elite ? 1.2 : 1, d = (e) => Math.hypot(e.x - eu.x, e.z - eu.z);
  const pega = (p) => { if (!linha) return l.filter((e) => Math.hypot(e.x - p.x, e.z - p.z) < M[1] + e.raio * .5); const h = Math.hypot(p.x - eu.x, p.z - eu.z) || 1, sx = (p.x - eu.x) / h, sz = (p.z - eu.z) / h; return l.filter((e) => { const x = e.x - eu.x, z = e.z - eu.z, f = x * sx + z * sz; return f > 0 && f < mx + e.raio && Math.abs(x * sz - z * sx) < (M[3] && f < M[1] / 2 ? M[2] / 6 : M[2] / 2) + e.raio * (M[3] ? .8 : 1); }); }; /* M[3] = onda: estreita na primeira metade e três vezes mais larga na segunda, igual ao desenho que fere */
  const perto = l.filter((e) => d(e) < mx + e.raio), pts = [...perto]; let m = null;
  for (const e of perto) { const g = pega(e); if (g.length > 1) { const c = { x: g.reduce((a, q) => a + q.x, 0) / g.length, z: g.reduce((a, q) => a + q.z, 0) / g.length }; if (d(c) < mx) pts.push(c); } }
  if (linha) for (let i = 0; i < 48; i++) { const a = i * .1309; pts.push({ x: eu.x + Math.sin(a) * mx * .6, z: eu.z + Math.cos(a) * mx * .6 }); } /* olha em toda a volta, não só na direção de cada criatura */
  for (const p of pts) { const g = pega(p), v = g.reduce((a, e) => a + peso(e), 0) + (g.includes(alvo) ? .5 : 0) - d(p) * .01; if (g.length && (!m || v > m.v)) m = { x: p.x, z: p.z, n: g.length, v }; }
  return m;
}
