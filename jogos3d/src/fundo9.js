// FUNDO DO MAR (Evandro, 01/01/2027, 23h21 a 23h22): o último mundo. Um mapa inteiro embaixo da água, com montanhas, cânions, abismo, áreas de caça e cavernas
// em que se entra nadando, sem porta e sem tela de masmorra. Não sorteia nada: é igual em todos os aparelhos. Norte = z negativo.
const S = Math.sin, C = Math.cos, cl = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const RMAR = 660, TETO9 = 31; /* até onde se sobe, contado do chão da cidade */
// regiões: [nome, centro x, centro z, cor do chão, povo que passeia, nível]
export const REG9 = [
  ['Jardim de Coral', 0, 0, [184, 168, 132], ['caranguejo', 'cavalomar', 'tubarao', 'tartaruga'], 400],
  ['Floresta de Algas', 400, -130, [122, 138, 96], ['moreia', 'moreia', 'tritao', 'cavalomar'], 480],
  ['Cemitério de Navios', 260, 380, [126, 124, 116], ['afogado', 'afogado', 'tubarao', 'caranguejo'], 560],
  ['Campos de Fogo', -300, 400, [104, 74, 66], ['caranguejo', 'aguaviva', 'moreia'], 650],
  ['Cânions Azuis', -430, -60, [124, 146, 164], ['arraia', 'arraia', 'tubarao', 'sereia'], 730],
  ['Abismo', 40, -500, [58, 66, 92], ['tamboril', 'tamboril', 'kraken', 'serpabis'], 860]];
/** região do ponto: [número, quanto ela manda (0 a 1)] */
export function regMar9(x, z) { if (Math.hypot(x, z) < 205) return 0; let b = 0, m = 1e9; for (let i = 1; i < REG9.length; i++) { const q = Math.hypot(x - REG9[i][1], z - REG9[i][2]); if (q < m) { m = q; b = i; } } return b; }
export const nvAgua9 = (x, z) => { const r = Math.hypot(x, z); return r < 205 ? 400 + Math.round(r * .15) : REG9[regMar9(x, z)][5]; };
// ── relevo que se passa por cima nadando: montes [x, z, raio, altura], rasgos [pontos, meia largura, fundo] e o grande buraco do abismo
const MONTES = [[205, -50, 62, 15], [-215, -160, 70, 19], [150, 205, 60, 14], [-120, 300, 72, 18], [455, 190, 84, 23], [-520, 190, 86, 24], [560, -250, 70, 20], [-470, -330, 84, 23], [-130, -330, 66, 18], [420, -400, 76, 21], [90, 540, 78, 20], [-420, 500, 70, 20], [215, -255, 54, 15], [470, 420, 76, 20], [-560, -120, 62, 18], [-250, 190, 52, 13]];
const RASGOS = [[[[-300, -40], [-360, -75], [-410, -60], [-455, -105], [-520, -40], [-575, -75]], 13, 17], [[[-350, 40], [-405, 30], [-440, -20], [-430, -60]], 11, 14], [[[330, -60], [365, -130], [430, -160], [470, -230]], 11, 12], [[[-20, -270], [10, -330], [-5, -390], [40, -440]], 14, 20]];
const dSeg = (x, z, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = cl(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v), 0, 1); return [Math.hypot(x - a[0] - u * t, z - a[1] - v * t), t]; };
function macro(x, z, fb) { const n = (fb(x * .021 + 7, z * .021 + 3) - .5) * 34, r0 = sua(74, 130, Math.hypot(x, z)); let h = 0; if (!r0) return 0;
  for (const [a, b, r, q] of MONTES) { const d = Math.hypot(a - x, b - z) + n; if (d < r) h = Math.max(h, q * sua(r, r * .22, d) * (.86 + .28 * fb(x * .05 + 2, z * .05))); }
  let f = 0; for (const [l, w, q] of RASGOS) { let m = 1e9; for (let i = 1; i < l.length; i++) m = Math.min(m, dSeg(x, z, l[i - 1], l[i])[0]); m += n * .25; if (m < w + 24) f = Math.max(f, q * sua(w + 24, w * .6, m)); }
  const ab = Math.hypot((x - 40) * .72, z + 505) + n * .9; f = Math.max(f, 30 * sua(150, 66, ab)); return (h - f) * r0; }
// ── cavernas: caminho [x, z, meia largura, fundo]. A rocha em volta sobe até perto da superfície: não se passa por cima, só por dentro ──
const MODELO = [[0, 14, 7, 0], [0, 0, 6.5, 0], [3, -20, 6, -1.5], [-6, -46, 16, -4], [0, -70, 6, -6], [18, -86, 6, -8], [30, -112, 18, -11], [20, -142, 6, -8], [2, -160, 6.5, -4], [-6, -182, 7, 0], [-6, -196, 7, 0]];
const MODELOB = [[0, 14, 7, 0], [0, 0, 6.5, 0], [-4, -20, 6, -2], [10, -46, 17, -5], [34, -58, 6, -7], [48, -78, 6, -9], [44, -108, 19, -12]];
// [nome, boca x, boca z, giro (para onde se entra; 0 = norte), espelho, modelo, [caça da 1ª sala, nível], [caça da 2ª sala, nível], cor da luz]
const LISTA = [
  ['Gruta dos Cristais', 130, 130, 2.2, 1, MODELOB, [['caranguejo', 'cavalomar'], 430, 'Salão das Garras'], [['tartaruga', 'cavalomar'], 450, 'Lago dos Cristais'], 0x5af0e0],
  ['Túnel das Moreias', 300, -215, -1.3, -1, MODELO, [['moreia'], 500, 'Toca das Moreias'], [['moreia', 'tritao'], 520, 'Ninho Grande'], 0xa8f05a],
  ['Garganta dos Afogados', 345, 285, -2.1, 1, MODELOB, [['afogado'], 580, 'Porão de Pedra'], [['afogado', 'kraken'], 610, 'Coral dos Ossos'], 0x7ab8ff],
  ['Forno do Mar', -235, 330, 2.5, -1, MODELOB, [['aguaviva', 'caranguejo'], 670, 'Sala das Brasas'], [['aguaviva', 'moreia'], 700, 'Coração do Vulcão'], 0xff7a2a],
  ['Gruta das Pérolas', -330, -190, 1.05, 1, MODELO, [['sereia', 'tritao'], 750, 'Coro das Sereias'], [['arraia', 'sereia'], 780, 'Salão das Pérolas'], 0xff9ae0],
  ['Olho do Abismo', 185, -455, -.75, -1, MODELOB, [['tamboril', 'kraken'], 890, 'Antessala Escura'], [['serpabis', 'tamboril'], 950, 'Ninho das Serpentes'], 0xb07aff]];
export const CAV9 = LISTA.map(([nome, x, z, g, e, mod, a, b, cor], i) => { const s = S(g), c = C(g), l = mod.map(([u, v, w, y]) => [x + u * e * c + v * s, z - u * e * s + v * c, w, y]), xs = l.map((q) => q[0]), zs = l.map((q) => q[1]); return { i, nome, x, z, g, l, a, b, cor, dois: mod === MODELO, y0: null, cx: (Math.min(...xs) + Math.max(...xs)) / 2, cz: (Math.min(...zs) + Math.max(...zs)) / 2, R: Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 58 }; });
const ROCHA = 19, ALTO = 47;
/** lugar do ponto na caverna: d = distância do meio do caminho, w = meia largura, y = fundo, p = parte (0 no começo, 1 em cada ponto) */
function noCam(c, x, z) { let b = null, m = 1e9; for (let i = 1; i < c.l.length; i++) { const A = c.l[i - 1], B = c.l[i], [d, t] = dSeg(x, z, A, B), k = t * t * (3 - 2 * t), w = A[2] + (B[2] - A[2]) * k, q = d - w; if (q < m) { m = q; b = { d, w, y: A[3] + (B[3] - A[3]) * t, p: i - 1 + t }; } } return b; }
let fbU = null; const base0 = (c) => c.y0 ??= macro(c.x, c.z, fbU);
/** quanto de rocha há ali: 0 fora, 1 no meio do paredão. Nas bocas a rocha acaba */
const casca = (c, q, x, z) => { const n = (fbU(x * .07 + c.i * 5, z * .07) - .5) * 9, e = q.d - q.w, fim = c.l.length - 1, bo = sua(1, 1.25, q.p) * (c.dois ? sua(fim - 1, fim - 1.25, q.p) : 1); return e <= 0 ? [0, bo] : [sua(0, 3.6, e) * sua(ROCHA + 13, ROCHA, e + n), bo]; };
/** altura do fundo do mar. duna = ondinha da areia naquele ponto */
export function altFundo(x, z, duna, fb) { fbU = fb; let h = macro(x, z, fb), du = duna; for (const c of CAV9) { if (!(Math.hypot(c.cx - x, c.cz - z) < c.R)) continue; const q = noCam(c, x, z), e = q.d - q.w, y0 = base0(c), k = sua(46, 20, e); if (k <= 0) continue; du *= 1 - k; h += (y0 - h) * k; const [ro, bo] = casca(c, q, x, z); const den = sua(3, 0, e) * k; h += (y0 + q.y + (fb(x * .16, z * .16) - .5) * 1.1 - h) * den * (q.p > 1 ? 1 : sua(.2, 1, q.p)); h = h + (Math.max(h, y0 + ALTO * (.8 + .35 * fb(x * .06 + 4, z * .06 + 9))) - h) * ro * bo; /* pé da montanha */ h += 13 * sua(ROCHA + 36, ROCHA + 9, e) * (1 - ro) * bo * sua(ROCHA, ROCHA + 9, e); } return h + du; }
/** paredão de caverna: só ele tranca a passagem no fundo do mar */
export function rochaC9(x, z, fb) { fbU = fb; for (const c of CAV9) if (Math.hypot(c.cx - x, c.cz - z) < c.R) { const q = noCam(c, x, z), [ro, bo] = casca(c, q, x, z); if (ro * bo > .004) return true; } return false; }
/** em qual caverna o ponto está: { c, teto } (teto na altura do mundo) ou null */
export function naCav9(x, z, f = 0) { for (const c of CAV9) if (Math.hypot(c.cx - x, c.cz - z) < c.R) { const q = noCam(c, x, z), fim = c.l.length - 1; if (q.d < q.w + 2.5 + f && q.p > 1.05 && (!c.dois || q.p < fim - 1.05)) return { c, q, teto: (c.y0 || 0) + q.y + arco(q.w, q.d / (q.w + 2.5)) }; } return null; }
/** altura da abóbada: w = meia largura, u = 0 no meio e 1 na parede */
const arco = (w, u) => (4.7 + w * .27) * (.42 + .6 * Math.sqrt(Math.max(0, 1 - u * u * .96)));
/** perto de caverna (nada é plantado ou posto na boca) */ export const juntoCav9 = (x, z, f = 4) => CAV9.some((c) => { if (Math.hypot(c.cx - x, c.cz - z) > c.R + f) return false; const q = noCam(c, x, z); return q.d < q.w + f; });
export const perfil9 = (c, t) => { const i = Math.min(c.l.length - 2, Math.floor(t)), k = t - i, A = c.l[i], B = c.l[i + 1], s = k * k * (3 - 2 * k); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * s, (c.y0 || 0) + A[3] + (B[3] - A[3]) * k]; };
export { arco as arco9 };
// ── áreas de caça: [x, z, raio, bichos, nome, 0, 1 = caça, nível] ──
const sala = (c, k) => { const q = c.l[k === 0 ? 3 : 6]; return [Math.round(q[0]), Math.round(q[1]), q[2] - 2, (k ? c.b : c.a)[0], (k ? c.b : c.a)[2], 0, 1, (k ? c.b : c.a)[1]]; };
export const CACAS9 = [[130, -128, 19, ['caranguejo', 'cavalomar'], 'Jardim das Anêmonas', 0, 1, 400], [-165, 95, 20, ['tartaruga', 'tartaruga', 'cavalomar'], 'Pasto das Tartarugas', 0, 1, 415], [375, -30, 20, ['moreia', 'moreia', 'cavalomar'], 'Ninho das Moreias', 0, 1, 480], [520, -110, 19, ['tritao', 'moreia'], 'Posto dos Tritões', 0, 1, 510], [225, 420, 22, ['afogado'], 'Cemitério de Navios', 0, 1, 560], [20, 420, 20, ['tubarao', 'tubarao', 'arraia'], 'Roda dos Tubarões', 0, 1, 590], [-330, 500, 20, ['caranguejo', 'aguaviva'], 'Chaminés do Mar', 0, 1, 650], [-460, 330, 20, ['aguaviva'], 'Campo Elétrico', 0, 1, 680], [-445, -62, 19, ['arraia', 'arraia', 'tubarao'], 'Cânion das Arraias', 0, 1, 730], [-380, -430, 20, ['sereia', 'sereia', 'tritao'], 'Recife das Sereias', 0, 1, 770], [-20, -490, 22, ['tamboril'], 'Boca do Abismo', 0, 1, 860], [330, -530, 20, ['kraken', 'tamboril'], 'Berço das Lulas', 0, 1, 900], ...CAV9.flatMap((c) => [sala(c, 0), sala(c, 1)])];
/** onde a âncora do barco toca o fundo. De que lado da ilha o barco está decide em qual delas se desce: [nome, x, z] */
export const ANC20 = [['Âncora do Norte', 70, -255], ['Âncora do Leste', 285, 45], ['Âncora do Sul', 60, 275], ['Âncora do Oeste', -290, 75]], ancDe9 = (x, z) => Math.abs(z) > Math.abs(x) ? z < 0 ? 0 : 2 : x > 0 ? 1 : 3;
export const juntoAnc9 = (x, z, f = 17) => ANC20.some(([, a, b]) => Math.hypot(a - x, b - z) < f);
/** caminhos que ninguém vê, para a rota automática: uma malha larga no mar aberto e o meio de cada caverna, da boca até o último salão */
export function raias9(costa) { const l = [], P9 = 60, R9 = 600; for (const eixo of [0, 1]) for (let a = -R9; a <= R9; a += P9) { let c = []; for (let t = -R9; t <= R9; t += 5) { const x = eixo ? a : t, z = eixo ? t : a; if (Math.hypot(x, z) < 92 || costa(x, z) < 20 || fora9(x, z)) { if (c.length > 1) l.push(c); c = []; } else c.push([x, z]); } if (c.length > 1) l.push(c); }
  for (let k = 0, c = []; k <= 120; k++) { const a = k / 120 * 6.2832; c.push([S(a) * 95, C(a) * 95]); if (k === 120) l.push(c); }
  for (const c of CAV9) { const n = c.l.length - 1, q = []; const fuga = (A, B) => { const d = Math.hypot(A[0] - B[0], A[1] - B[1]), e = []; for (let t = 2.5; t <= 110; t += 2.5) e.push([A[0] + (A[0] - B[0]) / d * t, A[1] + (A[1] - B[1]) / d * t]); return e; }; q.push(...fuga(c.l[0], c.l[1]).reverse()); for (let i = 0; i < n; i++) { const L = Math.hypot(c.l[i + 1][0] - c.l[i][0], c.l[i + 1][1] - c.l[i][1]), m = Math.ceil(L / 2.5); for (let k = 0; k < m; k++) { const p = perfil9(c, i + k / m); q.push([p[0], p[1]]); } } q.push(c.l[n].slice(0, 2)); if (c.dois) q.push(...fuga(c.l[n], c.l[n - 1])); l.push(q); } return l; }
const fora9 = (x, z) => CAV9.some((c) => Math.hypot(c.cx - x, c.cz - z) < c.R && noCam(c, x, z).d < noCam(c, x, z).w + 33);
/** em cima da malha da rota só vai planta de passar por dentro: pedra, ruína e chaminé ficam fora dela */ export const naRaia9 = (x, z) => Math.abs(x - 60 * Math.round(x / 60)) < 3.6 || Math.abs(z - 60 * Math.round(z / 60)) < 3.6 || BOCAS9.some(([A, B]) => dSeg(x, z, A, B)[0] < 3.8);
/** reta de 110 passos na frente de cada boca */ const BOCAS9 = CAV9.flatMap((c) => { const n = c.l.length - 1, f = (A, B) => { const d = Math.hypot(A[0] - B[0], A[1] - B[1]); return [A, [A[0] + (A[0] - B[0]) / d * 112, A[1] + (A[1] - B[1]) / d * 112]]; }; return c.dois ? [f(c.l[0], c.l[1]), f(c.l[n], c.l[n - 1])] : [f(c.l[0], c.l[1])]; });
