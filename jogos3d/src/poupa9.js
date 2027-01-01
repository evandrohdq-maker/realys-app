// Memória curta (Evandro, 01/01/2027, 04h22): fica na memória só o que está perto de quem joga. O que ficou para trás sai
// da placa de vídeo e volta sozinho quando a pessoa chega perto de novo (o arquivo já está no aparelho, não baixa outra vez).
// Em aparelho fraco as pinturas grandes ainda entram pela metade do tamanho.
import * as T from 'three';
export const poupa = { fraco: false, seg: 90, vistas: 0, soltas: 0 };
const visto = new Map; let rel = 0, ultI = null;
export function preparaPoupa(rend) {
  const d = Object.getOwnPropertyDescriptor(T.Texture.prototype, 'image'), c = rend.capabilities, teto = c.maxTextureSize; if (!d) return;
  Object.defineProperty(T.Texture.prototype, 'image', { configurable: true, get() { return ultI = d.get.call(this); }, set(v) { d.set.call(this, v); if (v instanceof HTMLImageElement) v.onload = null; /* o aviso de "chegou" segurava o arquivo inteiro na memória */ } });
  // o desenhista pergunta o maior tamanho logo depois de olhar a imagem que vai entrar
  Object.defineProperty(c, 'maxTextureSize', { configurable: true, get() { const i = ultI; ultI = null; const im = i instanceof HTMLImageElement; if (!poupa.fraco || !i || !im && !(i instanceof HTMLCanvasElement && Math.min(i.width, i.height) >= 1000) /* placa com letras fica como está */) return teto; const m = im ? Math.max(i.naturalWidth, i.naturalHeight) : Math.max(i.width, i.height); return m < 700 ? teto : m <= 1024 ? 512 : Math.round(m / 2); } });
}
const marca = (o, t) => { const g = o.geometry; if (!g || o.isPoints || o.isSprite) return; visto.set(g, t); for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) visto.set(m[k], t); };
/** placa fraca: coisinha longe (uns poucos pontos na tela) não é desenhada, e gente ou bicho longe não faz sombra. Usa a camada, para não brigar com quem liga e desliga `visible` */
let mi = 0; const q9 = new T.Vector3;
function miudos(cena, x, z) { cena.traverseVisible((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.fica) return; const e = o.matrixWorld.elements, u = o.userData; if (o.isSkinnedMesh) { const l = Math.hypot(e[12] - x, e[14] - z) > 12; if (l && o.castShadow) { o.castShadow = false; u.cs9 = 1; } else if (!l && u.cs9) { o.castShadow = true; u.cs9 = 0; } return; }
  const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); q9.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(), l = Math.hypot(q9.x - x, q9.z - z), some = l > 15 && r < l * .014; if (some && !u.mi9) { u.mi9 = 1; o.layers.disable(0); } else if (!some && u.mi9) { u.mi9 = 0; o.layers.enable(0); } }); }
/** a cada 6 s: marca o que está à vista ou perto e solta o que não aparece há algum tempo */
export function poupaAnda(d, cena, x, z, raio) {
  if (poupa.fraco && (mi -= d) < 0) { mi = 1.2; miudos(cena, x, z); }
  if ((rel -= d) > 0) return; rel = 6; const t = performance.now() / 1000, p = new T.Vector3;
  cena.traverseVisible((o) => { if (!o.isMesh) return; if (!o.isInstancedMesh && !o.isSkinnedMesh) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); p.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); if (Math.hypot(p.x - x, p.z - z) - g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() > raio) return; } marca(o, t); });
  poupa.vistas = visto.size; for (const [q, u] of visto) if (t - u > poupa.seg) { visto.delete(q); q.dispose(); poupa.soltas++; }
}
