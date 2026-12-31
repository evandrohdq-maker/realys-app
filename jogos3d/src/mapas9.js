// MAPAS CONHECIDOS (Evandro, 31/12/2026, 14h54: "quando o usuário abrir o mapa uma vez, esse mapa fica salvo").
// 1) Cada masmorra das ilhas passa a ter sempre o mesmo desenho (antes era sorteado a cada entrada, e o mapa aberto não valia na vez seguinte).
// 2) Por onde o herói e a equipe passaram fica guardado no herói (S.map9), andar por andar, e volta aberto na próxima vez, em qualquer aparelho.
// O desenho fixo só começa em INICIO9, quando todos já receberam a versão nova: com versões diferentes, dois amigos veriam paredes diferentes.
export const INICIO9 = Date.parse('2026-12-31T15:25:00-03:00'); const L = 55, M = 27;
export const desenhoDe = (f, sem, TOTAL) => f <= TOTAL && Date.now() >= INICIO9 ? 1000003 + f * 7919 : sem;
const b64 = (u) => btoa(String.fromCharCode(...u)), un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** pontos "x,z" (de 4 em 4 metros) -> um texto curto por andar */
export function guarda9(rastro, n, LONGE) { const and = Array.from({ length: n }, () => new Uint8Array(L * 7)); for (const q of rastro || []) { const [x, z] = q.split(',').map(Number), k = Math.round(x / LONGE), i = Math.round((x - k * LONGE) / 4) + M, j = Math.round(z / 4) + M; if (and[k] && i >= 0 && j >= 0 && i < L && j < L) and[k][j * 7 + (i >> 3)] |= 1 << (i & 7); }
  return and.map((u) => { let a = 0, b = L; while (a < b && u.subarray(a * 7, a * 7 + 7).every((v) => !v)) a++; while (b > a && u.subarray(b * 7 - 7, b * 7).every((v) => !v)) b--; return a < b ? a + ':' + b64(u.subarray(a * 7, b * 7)) : ''; }); }
export function abre9(l, LONGE) { const o = []; (Array.isArray(l) ? l : []).forEach((t, k) => { try { const [a, s] = String(t).split(':'); if (!s) return; un(s).forEach((v, p) => { for (let b = 0; b < 8; b++) if (v >> b & 1) o.push({ x: k * LONGE + ((p % 7) * 8 + b - M) * 4, z: (+a + Math.floor(p / 7) - M) * 4 }); }); } catch (e) { /* anotação estragada: esse andar começa fechado */ } }); return o; }
