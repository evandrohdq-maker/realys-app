// CIDADES NOVAS DAS ILHAS (Evandro, 31/12/2026: "os novos mapas, as novas cidades"). Cada uma com castelo aberto, casas de entrar e morar, portões e praça no estilo do povo dela.
// Plantas calculadas (nenhuma casa na rua, em cima de outra ou tampando porta). As 5 primeiras são as lojas; as 9 seguintes são as casas de sempre, na mesma ordem: quem já comprou continua dono.
// casa: [x, z, largura, fundo, piso, piso de cima, semente, loja, giro, tamanho, estilo]
export const CID9 = {
  1: { CIDADE: 74, MURO: 78, tema: 'trolls', castelo: [-30.5, -52.83, 0.524], igreja: [44, 31, 1.08], aneis: [[52]], casa: 't', portao: ['c_tportao', 20], cast: ['c_tcastelo', 39.8], tinta: 0xffffff, CASAS: [
    [-18.8, -10.42, 7.2, 5.8, 2.8, 2.5, 31, 'arma', 1.065],
    [19.32, 9.42, 7, 5.8, 2.8, 2.6, 33, 'arm', -2.025],
    [-9.76, 19.16, 7, 5.6, 2.7, 2.5, 35, 'poc', 2.67],
    [-19.93, 8.05, 6.8, 5.6, 2.7, 2.7, 37, 'anel', 1.955],
    [9.76, 19.16, 6.8, 5.6, 2.7, 2.5, 39, 'depo', -2.67],
    [-10.04, 66.45, 10.68, 9.0, 3.3, 3.4, 11, undefined, 2.992, 1, 't'],
    [59.4, -30.11, 12.36, 11.04, 3.3, 4.4, 14, undefined, -1.102, 2, 't'],
    [-66.81, 7.21, 10.68, 9.0, 3.3, 3.4, 17, undefined, 1.678, 1, 't'],
    [43.63, 51.11, 10.68, 9.0, 3.3, 3.4, 20, undefined, -2.435, 1, 't'],
    [13.55, -65.21, 12.36, 11.04, 3.3, 4.4, 23, undefined, -0.205, 2, 't'],
    [-35.75, 56.19, 12.36, 11.04, 3.3, 4.4, 26, undefined, 2.575, 2, 't'],
    [67.09, 3.86, 10.68, 9.0, 3.3, 3.4, 29, undefined, -1.628, 1, 't'],
    [-62.63, 24.36, 10.68, 9.0, 3.3, 3.4, 32, undefined, 1.942, 1, 't'],
    [22.84, 62.56, 12.36, 11.04, 3.3, 4.4, 35, undefined, -2.791, 2, 't'],
    [57.94, 33.24, 20.52, 11.28, 3.3, 4.6, 38, undefined, -2.092, 3, 't'],
    [45.12, -49.26, 20.52, 11.28, 3.3, 4.6, 41, undefined, -0.742, 3, 't'],
    [-56.51, -35.62, 20.52, 11.28, 3.3, 4.6, 44, undefined, 1.008, 3, 't'],
    [-12.59, -66.01, 10.68, 9.0, 3.3, 3.4, 47, undefined, 0.188, 1, 't'],
    [-53.11, 40.18, 12.36, 11.04, 3.3, 4.4, 50, undefined, 2.218, 2, 't'],
    [38.74, 12.15, 10.68, 9.0, 3.3, 3.4, 53, undefined, 1.267, 1, 't'],
    [-28.41, -29.0, 10.68, 9.0, 3.3, 3.4, 56, undefined, -2.366, 1, 't'],
    [-13.79, 38.19, 10.68, 9.0, 3.3, 3.4, 59, undefined, -0.346, 1, 't'],
    [15.74, -37.43, 10.68, 9.0, 3.3, 3.4, 62, undefined, 2.744, 1, 't'],
    [-40.2, 5.71, 10.68, 9.0, 3.3, 3.4, 65, undefined, -1.43, 1, 't'],
    [26.16, 31.05, 10.68, 9.0, 3.3, 3.4, 68, undefined, 0.7, 1, 't'],
    [-34.23, 21.83, 10.68, 9.0, 3.3, 3.4, 71, undefined, -1.003, 1, 't'],
    [9.93, 39.37, 10.68, 9.0, 3.3, 3.4, 74, undefined, 0.247, 1, 't']] },
};
import * as T from 'three';
const S = Math.sin, C = Math.cos;
/** pedra de runas: laje alta com sinais acesos */
const runaG = (k, { pc, L, cx, pedraG }, luz = 0x5ad8ff) => { const h = 2.1 + (k % 3) * .35, g = new T.CylinderGeometry(.3, .52, h, 7, 5).scale(1.25, 1, .62), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), q = 1 + S(y * 3.1 + k * 2 + p.getX(i) * 4) * .07; p.setX(i, p.getX(i) * q + (y > 0 ? S(k) * .08 : 0)); p.setZ(i, p.getZ(i) * q); } g.computeVertexNormals(); const l = [pc(g.translate(0, h / 2 - .1, 0), L.rocha, 1.6, 0xb4bcc6, 1), pc(pedraG(.42, k + 3).translate(.4, .1, .3), L.rocha, 1.4, 0xa8b0b8, 1)]; const risco = (x, y, a, c = .34) => l.push(pc(new T.BoxGeometry(.045, c, .05).rotateZ(a).translate(x, y, .37 - y * .055), L.luz, 1, luz)); for (let i = 0; i < 3; i++) { const y = .7 + i * .52, f = (k * 3 + i * 5) % 4; risco(0, y, 0, .4); if (f === 0) { risco(.09, y + .1, .8, .2); risco(.09, y - .06, .8, .2); } else if (f === 1) { risco(.08, y + .12, -.8, .22); risco(-.08, y + .12, .8, .22); } else if (f === 2) { risco(.09, y + .08, -.8, .2); risco(.09, y - .08, .8, .2); } else risco(0, y, .9, .34); } return l; };
/** totem com cabeça de dragão entalhada e escudos */
const totemG = (k, { pc, L, cx, cil }) => { const l = [pc(cil(.3, .42, 4.4, 9), L.madeira, 1.4, 0x7a5232), pc(cil(.5, .56, .3, 9), L.muro, 1.2, 0xb8c0c8)]; for (let i = 0; i < 4; i++) l.push(pc(new T.TorusGeometry(.37 - i * .02, .06, 6, 14).rotateX(1.571).translate(0, .9 + i * .85, 0), L.ouro, 1, 0xe0b860)); const q = (g, c, m = L.madeira) => l.push(pc(g, m, 1.2, c)); q(new T.SphereGeometry(.46, 12, 9).scale(.8, .85, 1.1).translate(0, 4.6, .12), 0x8a5a34); q(new T.ConeGeometry(.3, .95, 8).rotateX(1.571).scale(.8, .75, 1).translate(0, 4.52, .8), 0x8a5a34); for (const s of [-1, 1]) { q(new T.ConeGeometry(.1, .8, 6).rotateX(-1).translate(s * .22, 5.05, -.3), 0xe8dcc0, L.osso); q(new T.OctahedronGeometry(.085).translate(s * .3, 4.74, .42), 0xffc840, L.luz); q(new T.ConeGeometry(.045, .16, 5).rotateX(3.14).translate(s * .12, 4.3, 1), 0xf4ecd8, L.osso); } for (const [a, c] of [[0, 0x2c5a72], [2.1, 0x9a3a2a], [4.2, 0xd8a83a]]) { const y = 1.75 + a * .3; l.push(pc(new T.CylinderGeometry(.42, .42, .07, 18).rotateX(1.571).translate(0, y, .43).rotateY(a), L.pano, 1, c), pc(new T.TorusGeometry(.42, .04, 6, 20).translate(0, y, .46).rotateY(a), L.ferro, 1, 0xb8bcc8), pc(new T.SphereGeometry(.1, 9, 7).translate(0, y, .48).rotateY(a), L.ouro, 1, 0xe8c070)); } return l; };
/** a praça dos trolls: fogueira grande no meio, roda de pedras de runas, bancos de tronco, totens e o caldeirão da festa */
export function pracaT9(K) { const { ob, bloq, fogo, junta, pc, cx, cil, L, pedraG } = K, l = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; l.push(pc(pedraG(.46 + (i % 3) * .1, i + 1).scale(1, .8, 1).translate(S(a) * 2.15, .16, C(a) * 2.15), L.rocha, 1.5, 0xaab2bc, 1)); } l.push(pc(new T.CylinderGeometry(1.95, 1.95, .08, 24).translate(0, .06, 0), L.cinza || L.rocha, 1.2, 0x2c2622)); for (let i = 0; i < 7; i++) { const a = i * .9; l.push(pc(cil(.14, .17, 2.3, 7).rotateZ(1.05).translate(1.02, .1, 0).rotateY(a), L.casca, 1.2, 0x6a4a34)); } for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .3 + (i % 5) * .28; l.push(pc(new T.IcosahedronGeometry(.13, 0).translate(S(a) * r, .14, C(a) * r), L.luz, 1, i % 3 ? 0xff5a18 : 0xffb040)); } for (const [x, y, z, h, c] of [[0, .2, 0, 2.1, 0xffb040], [.45, .15, .2, 1.4, 0xff7a20], [-.4, .15, .3, 1.5, 0xff8a28], [.1, .15, -.5, 1.3, 0xff6a18]]) l.push(pc(new T.ConeGeometry(.42, h, 7, 3).translate(x, y + h / 2, z), L.luz, 1, c));
  ob(junta(l), 0, 0); bloq(0, 0, 2.5); fogo(0, 1.4, 0, 3.2); fogo(.5, .9, .4, 2); fogo(-.6, .9, -.3, 2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52, x = S(a) * 8.6, z = C(a) * 8.6; ob(junta(runaG(i, K, i % 2 ? 0x5ad8ff : 0x9affc0)), x, z, a + 3.1416); bloq(x, z, .75); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, x = S(a) * 4.7, z = C(a) * 4.7; ob(junta([pc(cil(.3, .32, 2.3, 9).rotateZ(1.571).translate(1.15, .34, 0), L.casca, 1.3, 0x8a6444), ...[-.7, .7].map((s) => pc(pedraG(.24, i + 2).translate(s, .1, 0), L.rocha, 1.2, 0xa8b0b8, 1)), pc(cx(1.7, .05, .5, 0, .62, 0), L.pano, 1, [0x9a3a2a, 0x2c5a72, 0xd8a83a, 0x4a6a3a][i])]), x, z, a, .75); }
  for (const s of [-1, 1]) { const x = s * 7.2, z = -7.4; ob(junta(totemG(s, K)), x, z, Math.atan2(-x, -z)); bloq(x, z, .7); }
}
/** árvores, pedras e tochas nos cantos livres da cidade, sem tampar rua nem casa */
export function bosque9({ ci, vg9, bloq, lamp, pinheiroG, pedraG, junta, pc, cx, cil, L, MURO, fogo }) { const p = [pinheiroG(0xffffff, 0), pinheiroG(0xe8f4ea, 1)], K = { pc, L, cx, cil, pedraG }, r9 = [0, 1, 2].map((k) => junta(runaG(k + 7, K, [0x5ad8ff, 0x9affc0, 0xffd070][k]))), pd = [0, 1].map((k) => junta([0, 1, 2].map((i) => pc(pedraG(.55 - i * .12, k * 4 + i, 1).translate(i * .6 - .5, .2, (i % 2) * .5), L.rocha, 1.6, 0xb0b8c0, 1)))), tt = junta(totemG(3, K)), fe = []; let n = 0; const livre = (x, z, f) => vg9(x, z, f) && Math.hypot(x, z) < MURO - 3.4 && Math.hypot(x, z) > 13 && !fe.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + f);
  for (let t = 0; t < 900 && n < 74; t++) { const a = t * 2.39996, r = 13 + (MURO - 17) * Math.sqrt((t * .618034) % 1), x = S(a) * r, z = C(a) * r, k = n % 9; if (!livre(x, z, k < 5 ? 1.5 : 1)) continue; const e = .7 + ((t * 7) % 10) * .055; if (k < 5) { ci.poe(p[n % 2], x, 0, z, t, e); bloq(x, z, .5); fe.push([x, z, 2.2]); } else if (k === 5) { ci.poe(r9[n % 3], x, 0, z, Math.atan2(-x, -z), 1); bloq(x, z, .7); fe.push([x, z, 2]); } else if (k === 6) { lamp(x, z, t); fe.push([x, z, 5]); } else if (k === 7) { ci.poe(tt, x, 0, z, Math.atan2(-x, -z), .85); bloq(x, z, .6); fe.push([x, z, 3]); } else { ci.poe(pd[n % 2], x, 0, z, t, e * 1.3); bloq(x, z, .7); fe.push([x, z, 2]); } n++; } }
