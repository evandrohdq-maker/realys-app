// Corpo inteiro no ar (29/12/2026, pedido do Evandro): rolagem, mortais e o giro do Monge agarrado no bastão.
// O herói gira em volta do próprio meio, nunca em volta dos pés, e o ponto mais baixo do corpo encosta no chão: nada passa por baixo da terra.
import * as T from 'three';
const PONTAS = ['C_Head', 'C_UpperChest', 'C_Spine', 'C_Hips', 'L_LowerLeg', 'R_LowerLeg', 'L_Foot', 'R_Foot', 'L_Hand', 'R_Hand', 'L_LowerArm', 'R_LowerArm'], v = new T.Vector3, m = new T.Vector3;
// deixa o meio do corpo em (x, z) e o ponto mais baixo a `alto` do chão
function assenta(h, x, z, chao, alto) { const o = h.osso; h.raiz.updateMatrixWorld(true); let b = 1e9; for (const k of PONTAS) if (o[k]) { o[k].getWorldPosition(v); const f = /Head/.test(k) ? .17 : /Chest|Spine|Hips/.test(k) ? .15 : .08; if (v.y - f < b) b = v.y - f; } o.C_Hips.getWorldPosition(m); o.C_UpperChest && m.lerp(o.C_UpperChest.getWorldPosition(v), .4); const p = h.raiz.position; p.x += x - m.x; p.z += z - m.z; p.y += chao + alto - b; h.raiz.updateMatrixWorld(true); }
export function rolagem(h, k, x, z, rot, chao) { h.raiz.rotation.set(-6.283 * k, rot + Math.PI, 0, 'YXZ'); assenta(h, x, z, chao, .02); }
export const NOAR = /^(poste9|mortalT|mortalF|girofaca|mergulho)$/;
// golpes em que o corpo sai do chão; p = de 0 a 1. Vale para o próprio herói e para os amigos vendo
export function noAr(h, n, p, dur, x, z, rot, chao) { const r = h.raiz, e = r.scale.x || 1;
  if (n === 'poste9') { const s = Math.min(1, p * 7, (1 - p) * 7), a = rot + p * dur * 9.6, L = 2.05 * e * s + .3; r.rotation.set(-1.32 * s, a + Math.PI, 0, 'YXZ'); r.position.set(x - Math.sin(a) * L, chao + (.55 + Math.sin(p * dur * 6) * .22) * s * e, z - Math.cos(a) * L); return a; }
  // Assassino: volta completa no ar com as lâminas abertas; e a subida com mergulho de cabeça
  if (n === 'girofaca') { const v = Math.max(1, Math.round(dur / .45)); r.rotation.set(-.25 * Math.sin(p * 3.1416), rot + Math.PI + 6.283 * v * p, 0, 'YXZ'); assenta(h, x, z, chao, Math.sin(p * 3.1416) * .75); return rot; }
  if (n === 'mergulho') { const k = p < .38 ? 1 - (1 - p / .38) ** 2 : p < .62 ? 1 - ((p - .38) / .24) ** 2 : 0, y = 5.6 * k; r.rotation.set(p < .38 ? 0 : p < .62 ? .95 * Math.min(1, (p - .38) / .1) : .95 * Math.max(0, 1 - (p - .62) / .12), rot + Math.PI, 0, 'YXZ'); assenta(h, x, z, chao, y); return rot; }
  const f = n === 'mortalF' ? -1 : 1, k = p < .5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p); r.rotation.set(f * 6.283 * k, rot + Math.PI, 0, 'YXZ'); assenta(h, x, z, chao, Math.sin(p * 3.1416) * 1.5); return rot; }
// pernas batendo enquanto gira no bastão
export function posePoste(t) { const s = Math.sin(t * 15), c = Math.max(0, s), b = Math.max(0, -s); return { C_Spine: [.15, 0, 0], C_Head: [.45, 0, 0], R_UpperArm: [0, .25, 1.25], R_LowerArm: [0, .25, 0], L_UpperArm: [0, -.25, -1.25], L_LowerArm: [0, -.25, 0], R_UpperLeg: [-.2 + b * 1.5, 0, .25], R_LowerLeg: [-.05 - b * 1.7, 0, 0], L_UpperLeg: [-.2 + c * 1.5, 0, -.25], L_LowerLeg: [-.05 - c * 1.7, 0, 0], R_Foot: [-.3, 0, 0], L_Foot: [-.3, 0, 0] }; }
