// Memória curta (Evandro, 01/01/2027, 04h22): fica na memória só o que está perto de quem joga. O que ficou para trás sai
// da placa de vídeo e volta sozinho quando a pessoa chega perto de novo (o arquivo já está no aparelho, não baixa outra vez).
// Em aparelho fraco as pinturas grandes ainda entram pela metade do tamanho.
import * as T from 'three';
export const poupa = { fraco: false, seg: 90, vistas: 0, soltas: 0, simples: 0 };
const visto = new Map; let rel = 0, ultI = null;
export function preparaPoupa(rend) {
  const d = Object.getOwnPropertyDescriptor(T.Texture.prototype, 'image'), c = rend.capabilities, teto = c.maxTextureSize; if (!d) return;
  Object.defineProperty(T.Texture.prototype, 'image', { configurable: true, get() { return ultI = d.get.call(this); }, set(v) { d.set.call(this, v); if (v instanceof HTMLImageElement) v.onload = null; /* o aviso de "chegou" segurava o arquivo inteiro na memória */ } });
  // o desenhista pergunta o maior tamanho logo depois de olhar a imagem que vai entrar
  Object.defineProperty(c, 'maxTextureSize', { configurable: true, get() { const i = ultI; ultI = null; const im = i instanceof HTMLImageElement; if (!poupa.fraco || !i || !im && !(i instanceof HTMLCanvasElement && Math.min(i.width, i.height) >= 1000) /* placa com letras fica como está */) return teto; const m = im ? Math.max(i.naturalWidth, i.naturalHeight) : Math.max(i.width, i.height); return m < 700 ? teto : m <= 1024 ? 512 : Math.round(m / 2); } });
}
const marca = (o, t) => { const g = o.geometry; if (!g || o.isPoints || o.isSprite) return; visto.set(g, t); const f = FAM.get(g); if (f) for (const q of f.l) visto.set(q, t); for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) visto.set(m[k], t); };
/** Modelo simplificado para o que está longe: junta os pontos que cairiam quase no mesmo lugar da tela. Usa os mesmos dados do modelo cheio (só a lista de triângulos é nova) */
const FAM = new WeakMap; let vez = 0;
function familia(g) { let f = FAM.get(g); if (!f) { f = { cheio: g, n: [g], l: [g] }; FAM.set(g, f); } return f; }
/* dividem os dados: saem da placa juntos. Fica fora de `simples` para não segurar o rascunho da conta na memória */
function saemJuntos(f) { const real = T.BufferGeometry.prototype.dispose, sai = () => f.l.forEach((q) => real.call(q)); for (const q of f.l) q.dispose = sai; }
function simples(f, k, cel) { if (f.n[k]) return f.n[k]; if (performance.now() > vez) return null; /* poucos milésimos por vez, para não dar engasgo */ const g = f.cheio, A = g.attributes, P = A.position, N = A.normal, U = A.uv, I = g.index, n = I ? I.count : P.count, uq = k > 1 ? 5 : 9, rep = new Int32Array(P.count).fill(-1), M = new Map, s = [];
  const de = (i) => { if (rep[i] >= 0) return rep[i]; let c = Math.round(P.getX(i) / cel) + ',' + Math.round(P.getY(i) / cel) + ',' + Math.round(P.getZ(i) / cel); if (N) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), a = Math.abs(x), b = Math.abs(y), d = Math.abs(z); c += a > b && a > d ? x > 0 ? 'a' : 'b' : b > d ? y > 0 ? 'c' : 'd' : z > 0 ? 'e' : 'f'; } if (U) c += Math.floor(U.getX(i) * uq) + ':' + Math.floor(U.getY(i) * uq); const q = M.get(c); if (q === undefined) { M.set(c, i); return rep[i] = i; } return rep[i] = q; };
  for (let i = 0; i + 2 < n; i += 3) { const a = de(I ? I.getX(i) : i), b = de(I ? I.getX(i + 1) : i + 1), c = de(I ? I.getX(i + 2) : i + 2); if (a !== b && b !== c && a !== c) s.push(a, b, c); }
  if (s.length > n * .75) return f.n[k] = f.n[k - 1] || g; /* não compensou */ const l = new T.BufferGeometry; for (const q in A) l.setAttribute(q, A[q]); l.setIndex(P.count > 65535 ? new T.BufferAttribute(new Uint32Array(s), 1) : new T.BufferAttribute(new Uint16Array(s), 1)); l.boundingSphere = g.boundingSphere; l.boundingBox = g.boundingBox; l.userData = g.userData; FAM.set(l, f); f.l.push(l);
  saemJuntos(f); return f.n[k] = l; }
const podeS = (o) => { const u = o.userData; if (u.ps9 !== undefined) return u.ps9; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3, m = o.material; return u.ps9 = n > 1500 && !Array.isArray(m) && !m.transparent && !g.morphAttributes.position && g.drawRange.count === Infinity && !g.attributes.position.isInterleavedBufferAttribute && g.attributes.position.usage === T.StaticDrawUsage; };
function troca(o, l, r, esc) { if (!podeS(o)) return; const u = o.userData, f = familia(o.geometry), mn = !o.isSkinnedMesh && r < .4 /* livro, joia, enfeite de mão: miúdo mesmo de perto */, k = l < 13 ? mn ? 1 : 0 : l < 30 ? 1 : 2; if (k === (u.ns9 || 0) && o.geometry === f.n[k]) return; if (!k) { o.geometry = f.cheio; u.ns9 = 0; return; } const g = simples(f, k, o.isSkinnedMesh ? r * [0, .016, .034][k] : mn ? r * [0, .035, .09][k] / esc : [0, .1, .32][k] / esc); if (g) { o.geometry = g; u.ns9 = k; poupa.simples++; } }
/** placa fraca: coisinha longe (uns poucos pontos na tela) não é desenhada, e gente ou bicho longe não faz sombra. Usa a camada, para não brigar com quem liga e desliga `visible` */
let mi = 0; const q9 = new T.Vector3;
function miudos(cena, x, z) { vez = performance.now() + 5; cena.traverseVisible((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return; const e = o.matrixWorld.elements, u = o.userData; if (o.isSkinnedMesh) { const l = Math.hypot(e[12] - x, e[14] - z) > 12; if (l && o.castShadow) { o.castShadow = false; u.cs9 = 1; } else if (!l && u.cs9) { o.castShadow = true; u.cs9 = 0; } if (Math.hypot(e[12] - x, e[14] - z) > 12 || u.ns9) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; troca(o, Math.hypot(e[12] - x, e[14] - z), Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), 1); } return; }
  const g = o.geometry, esc = o.matrixWorld.getMaxScaleOnAxis(); if (!g.boundingSphere) g.computeBoundingSphere(); q9.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const r = g.boundingSphere.radius * esc, l = Math.hypot(q9.x - x, q9.z - z); troca(o, l - r, r, esc); if (u.fica) return; const some = l > 15 && r < l * .014; if (some && !u.mi9) { u.mi9 = 1; o.layers.disable(0); } else if (!some && u.mi9) { u.mi9 = 0; o.layers.enable(0); } }); }
/** a cada 6 s: marca o que está à vista ou perto e solta o que não aparece há algum tempo */
export function poupaAnda(d, cena, x, z, raio) {
  if (poupa.fraco && (mi -= d) < 0) { mi = .6; miudos(cena, x, z); }
  if ((rel -= d) > 0) return; rel = 6; const t = performance.now() / 1000, p = new T.Vector3;
  cena.traverseVisible((o) => { if (!o.isMesh) return; if (!o.isInstancedMesh && !o.isSkinnedMesh) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); p.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); if (Math.hypot(p.x - x, p.z - z) - g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() > raio) return; } marca(o, t); });
  poupa.vistas = visto.size; const usa = new Set; for (const [q, u] of visto) if (q.attributes && t - u <= poupa.seg) for (const k in q.attributes) usa.add(q.attributes[k]);
  for (const [q, u] of visto) if (t - u > poupa.seg) { /* dados divididos com alguém à vista ficam */ if (q.attributes && Object.values(q.attributes).some((a) => usa.has(a))) continue; visto.delete(q); q.dispose(); poupa.soltas++; }
}
