// Montanhas de verdade nas vilas (Evandro, 01/01/2027, 21h51): o mosteiro dos monges no alto de um pico, com o caminho subindo em volta da pedra, e a serra dos anões.
// É o próprio chão do mapa que sobe. Cada pico guarda o centro (x, z), o lado da estrada (a) e a vila (p).
const PI2 = Math.PI * 2, sua = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, li = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
export const ALTM = 30 /* altura do mosteiro */, RM = [25.5, 30.4, 38.6, 44] /* pátio, parede de dentro, caminho, parede de fora */, RAIO9 = { mon: 46, ana: 80 };
const INI = .22, FIM = PI2 - .5; /* o caminho dá quase uma volta inteira */
export const noCaminho = (t) => INI + (FIM - INI) * t, altCam = (g) => ALTM * li(INI + .05, FIM - .05, g);
/** altura do pico no ponto, contada do chão liso em volta; null = fora dele */
export function altPico(p, x, z, fb) { const u = x - p.x, v = z - p.z, d = Math.hypot(u, v); if (d > RAIO9[p.tp]) return null; const g = ((Math.atan2(u, v) - p.a) % PI2 + PI2) % PI2;
  if (p.tp === 'mon') { if (d <= RM[0]) return ALTM; const aqui = g < INI ? 0 : g > FIM ? ALTM : altCam(g), chega = sua(FIM - .02, FIM + .1, g) * (1 - sua(PI2 - .16, PI2 - .06, g)); /* no fim, o caminho entra no pátio */
    const base = g > PI2 - .1 ? ALTM * (1 - sua(PI2 - .1, PI2, g)) : aqui; if (d < RM[1]) return base + (ALTM - base) * (1 - li(RM[0], RM[1], d)) * (1 - chega) + (ALTM - base) * chega * 0; if (d < RM[2]) return base; return base * (1 - li(RM[2], RM[3], d + (fb(x * .11, z * .11) - .5) * 1.6)); }
  // anões: meia-lua de montanhas atrás do pátio, aberta para a estrada
  const ab = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))), A = sua(1.2, 1.75, ab); if (!A) return 0; const cr = 1 - Math.abs(fb(x * .045 + 7, z * .045 + 3) * 2 - 1), ca = fb(x * .12 + 2, z * .12 + 5); return Math.max(0, A * sua(p.r + 6.5, p.r + 15, d) * (1 - sua(50, 79, d)) * (16 + cr * cr * 46 + ca * 9)); }
/** pontos do caminho do mosteiro, da estrada até o meio do pátio */ export function trilhaMon(p) { const l = [], R = (RM[1] + RM[2]) / 2 + .6, em = (g, r) => [p.x + Math.sin(p.a + g) * r, p.z + Math.cos(p.a + g) * r]; l.push(em(.03, RM[3] + 1), em(.05, RM[2] + 1.6), em(.07, RM[2] - .4), em(.1, R + 1.4)); const n = Math.ceil((FIM + .14 - .16) * R / 1.7); for (let k = 0; k <= n; k++) l.push(em(.16 + (FIM + .14 - .16) * k / n, R)); for (let r = R - 1.7; r > 12; r -= 1.7) l.push(em(FIM + .16, r)); return l; }
