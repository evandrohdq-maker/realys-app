// Realyz Lendas: relevo de verdade nas terras compridas (Evandro, 01/01/2027, 21h43: "eu pedi cânions", "desnível real no mapa", "igualmente nas montanhas").
// Nada de bloco de pedra em cima da areia: é o próprio chão do mapa que sobe. Deserto = cânions em degraus, com desfiladeiros e rampas; Gelo = serras com picos.
// As estradas, masmorras, campos de caça, rios e cidades viram o fundo do vale: nenhum lugar do mapa mudou. Não sorteia nada: é igual em todos os aparelhos.
const C = 3, li = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a))), sua = (a, b, v) => { const t = li(a, b, v); return t * t * (3 - 2 * t); };
/** caminhos = [[pontos, folga]]; folga(x, z) = metros livres até os outros lugares; fb = ruído de 0 a 1 */
export function criaRelevo({ LADO, caminhos, folga, fb, gelo }) {
  const N = Math.ceil(LADO * 2 / C) + 1, D = new Float32Array(N * N).fill(1e6), sx = new Float32Array(N * N), sz = new Float32Array(N * N), sf = new Float32Array(N * N);
  const W = (i) => i * C - LADO, testa = (o, x, z, a, b, f) => { const d = Math.hypot(a - x, b - z) - f; if (d < D[o]) { D[o] = d; sx[o] = a; sz[o] = b; sf[o] = f; } };
  for (const [l, f] of caminhos) for (const [a, b] of l) { const i = Math.round((a + LADO) / C), j = Math.round((b + LADO) / C); if (i >= 0 && j >= 0 && i < N && j < N) testa(j * N + i, W(i), W(j), a, b, f); }
  // cada casa herda da vizinha o ponto de estrada mais perto (ida e volta)
  const passa = (i, j, q) => { const o = j * N + i; for (const [u, v] of q) { const a = i + u, b = j + v; if (a < 0 || b < 0 || a >= N || b >= N) continue; const k = b * N + a; if (D[k] < 1e5) testa(o, W(i), W(j), sx[k], sz[k], sf[k]); } };
  const ida = [[-1, 0], [0, -1], [-1, -1], [1, -1]], volta = [[1, 0], [0, 1], [1, 1], [-1, 1]];
  for (let n = 0; n < 2; n++) { for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) passa(i, j, ida); for (let i = N - 1; i >= 0; i--) passa(i, j, [[1, 0]]); } for (let j = N - 1; j >= 0; j--) { for (let i = N - 1; i >= 0; i--) passa(i, j, volta); for (let i = 0; i < N; i++) passa(i, j, [[-1, 0]]); } }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; if (D[o] > 0) D[o] = Math.min(D[o], folga(W(i), W(j))); }
  const livre = (x, z) => { const u = Math.max(0, Math.min(N - 1.001, (x + LADO) / C)), v = Math.max(0, Math.min(N - 1.001, (z + LADO) / C)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * N + i; return (D[o] * (1 - a) + D[o + 1] * a) * (1 - b) + (D[o + N] * (1 - a) + D[o + N + 1] * a) * b; };
  const degraus = (m) => 10 * li(0, 7.5, m) + sua(7.5, 13, m) + 10 * li(13, 20.5, m) + sua(20.5, 28, m) + 9 * li(28, 35, m) /* a subida ocupa mais de uma malha do chão: borda lisa, sem dentes */;
  return (x, z) => { let m = livre(x, z); if (m <= 0) return 0;
    if (gelo) { m = Math.min(m, (fb(x * .0085 + 3, z * .0085 + 7) - .4) * 260); if (m <= 0) return 0; const cr = 1 - Math.abs(fb(x * .027 + 5, z * .027 + 1) * 2 - 1), ca = fb(x * .085 + 2, z * .085 + 9), q = Math.min(m, 30 + m * .35); return Math.max(0, Math.min(q, 46) * sua(0, 18, m) * (.42 + cr * cr * .8) + (ca - .5) * 9 * sua(6, 20, m)); }
    const t = fb(x * .0075 + 21, z * .0075 + 4) + .1 * Math.exp(-(((z + 395) / 120) ** 2)); /* terra de cânion ou de duna */ m = Math.min(m, (t - .385) * 320, Math.abs(fb(x * .0125 + 40, z * .0125 + 8) - .5) * 260 - 6); /* desfiladeiros que cortam a pedra */ if (m <= 0) return 0;
    m -= fb(x * .045 + 6, z * .045 + 13) * 5; if (m <= 0) return 0; const r = sua(.56, .63, fb(x * .019 + 17, z * .019 + 33)) /* rampas */, al = .8 + fb(x * .006 + 1, z * .006 + 2) * .5; return al * (degraus(m) * (1 - r) + Math.min(29, m * .5) * sua(0, 4, m) * r) + (fb(x * .05, z * .05) - .5) * 1.4 * sua(3, 9, m); };
}
