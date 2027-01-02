// PORTO DAS MARÉS e a entrada escondida da Cidade Perdida (Evandro, 01/01/2027, 21h49 a 21h50): o barco só chega ao porto, lá em cima.
// A cidade fica no fundo: quem mergulha do lado oeste acha, entre ruínas, uma rampa que desce. Ela não aparece no mapa nem na lista do barco.
import * as T from 'three'; import { S as L, pc, cx, cil, junta, pedraG } from './medieval.js'; import { portaLuz } from './masmorra.js';
/** boca da rampa e para que lado ela desce (x, z, giro) */ export const PORTOM = { i: 21, x: -106, z: -26, a: -.08 };
const C = Math.cos(PORTOM.a), S = Math.sin(PORTOM.a), FD = 7, CP = 17, LG = 4.2;
const sua = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** v = metros para dentro da rampa, u = para o lado */ export const emRampa = (x, z) => { const p = x - PORTOM.x, q = z - PORTOM.z; return [p * C - q * S, p * S + q * C]; };
export const daRampa = (u, v) => [PORTOM.x + u * C + v * S, PORTOM.z - u * S + v * C];
/** quanto o fundo do mar afunda neste ponto */ export function rampaAlt(x, z) { if (Math.abs(x - PORTOM.x) > 32 || Math.abs(z - PORTOM.z) > 32) return 0; const [u, v] = emRampa(x, z); return FD * Math.min(1, Math.max(0, v / CP)) * (1 - sua(LG, LG + 2.6, Math.abs(u))) * (1 - sua(CP + 4, CP + 7, v)); }
export const PORTAO9 = daRampa(0, CP + 2.4);
/** ruínas, paredes da rampa e o portal; y(x, z) = altura do fundo fora da rampa */
export function rampaG(y0) { const G = new T.Group, l = [], c = [0x9ab8b0, 0x86a89e, 0xb4ccc0]; const ang = Math.atan2(FD, CP), cp = Math.hypot(FD, CP);
  for (let i = 0; i < 18; i++) { const v = (i + .5) / 18 * CP; l.push(pc(cx(LG * 2, .5, CP / 18 + .1, 0, -FD * v / CP - .42, v), L.piso, 1.6, c[i % 3])); } l.push(pc(cx(LG * 2, .5, 6, 0, -FD - .42, CP + 2.6), L.piso, 1.6, c[0]));
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { const v = i * 3.2, f = Math.min(FD, FD * (v + 1.6) / CP); l.push(pc(cx(1.1, f + 1.3 + (i % 3) * .35, 3.15, s * (LG + .5), -f - .4, v + 1.5), L.muro, 2, c[(i + 1) % 3], .5)); } /* colunas quebradas na boca */ for (let i = 0; i < 4; i++) { const h = [5.4, 2.1, 4.2, 1.3][(i + (s > 0 ? 1 : 0)) % 4]; l.push(pc(cil(.5, .62, h, 12, s * (LG + 2.3), -.3, -4.5 + i * 4.6), L.muro, 1.4, c[2]), pc(cil(.8, .8, .4, 12, s * (LG + 2.3), -.3, -4.5 + i * 4.6), L.muro, 1.2, c[0])); } l.push(pc(new T.CylinderGeometry(.5, .5, 4.6, 12).rotateZ(1.5708).rotateY(.5 * s).translate(s * (LG + 5), .3, -2), L.muro, 1.4, c[1])); }
  // arco do portal, com a cabeça de pedra de um guardião
  l.push(pc(cx(LG * 2 + 2, 2.2, 2, 0, -FD + 5.2, CP + 5.4), L.muro, 2, c[2]), ...[-1, 1].map((s) => pc(cx(1.7, 5.6, 2, s * (LG - .4), -FD - .4, CP + 5.4), L.muro, 2, c[1])), pc(pedraG(1.5, 5, 1).scale(1, 1.2, .8).translate(0, -FD + 8, CP + 5.4), L.muro, 1.4, c[2]), ...[-1, 1].map((s) => pc(new T.SphereGeometry(.22, 8, 6).translate(s * .5, -FD + 8.3, CP + 4.3), L.luz, 1, 0x6ff0ff)));
  for (let i = 0; i < 9; i++) { const a = i * 2.3, r = 9 + (i * 5 % 7); l.push(pc(pedraG(.9 + (i % 4) * .4, i + 2, 1).translate(Math.cos(a) * r * 1.1, .1, 4 + Math.sin(a) * r), L.rocha, 1.6, 0x8aa49c)); }
  const o = junta(l), p = portaLuz(0x4af0e0, LG * 2 - 2.4, 5); p.position.set(0, -FD + 2.4, CP + 5); p.rotation.y = Math.PI; const q = new T.Group; q.add(p); G.add(q); G.position.set(PORTOM.x, y0, PORTOM.z); G.rotation.y = PORTOM.a; return { G, geo: o, p }; }
