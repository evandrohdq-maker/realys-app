// A arma pintada na mão do herói e nos quadros da mochila. Usa a folha feita por corta_armas.py.
import * as T from 'three'; import FOLHA from '../mod/armas.webp'; import M9 from './armas-folha.json'; import { ARMAS, DESENHO } from './armas.js';
let url, tx; const img = () => url || (url = URL.createObjectURL(new Blob([FOLHA], { type: 'image/webp' }))); const geos = new Map;
const textura = () => { if (tx) return tx; const t = tx = new T.Texture; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const i = new Image; i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = img(); return t; };
const ARCO = { caca: 1, selva: 1, arcosol: -1, geada: -1, vazio: -1 }, FIXA = new Set(['machado', 'colheita', 'ceifa', 'corrente', 'escleao']);
function geo(id, len, p) { if (geos.has(id)) return geos.get(id); const [x, y, w, h, ex] = M9.r[id], e = len / h, P = [], U = [], N = [], I = [], a = ARCO[id], esp = id === 'escleao' ? .03 : .022, n = 7;
  for (let k = 0; k < n; k++) { const d = (k / (n - 1) - .5) * esp, b = P.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const l = (u * w - ex) * e * (id === 'machado' ? -1 : 1) /* a lâmina grande fica virada para o inimigo */, t = v * len - p * len; if (a) { P.push(d, t, a * l); N.push(k < n / 2 ? -1 : 1, 0, 0); } else { P.push(l, d, -t); N.push(0, k < n / 2 ? -.6 : .6, 0); } U.push((x + u * w) / M9.w, 1 - (y + (1 - v) * h) / M9.h); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); geos.set(id, g); return g; }
const c9 = new T.Vector3, i9 = new T.Matrix4, r9 = new T.Matrix4;
export function peca(id, len, p, r = 0) { id = DESENHO[id] || id; const m = new T.Mesh(geo(id, len, p), new T.MeshStandardMaterial({ map: textura(), emissiveMap: textura(), emissive: 0xffffff, emissiveIntensity: [.28, .3, .4, .55, .8][r], alphaTest: .42, side: T.DoubleSide, roughness: .5, metalness: .15, envMapIntensity: .7 })); m.castShadow = true; m.frustumCulled = false;
  if (!FIXA.has(id) && !ARCO[id]) m.onBeforeRender = (_, __, cam) => { m.updateMatrixWorld(); c9.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(i9.copy(m.matrixWorld).invert()); m.matrixWorld.multiply(r9.makeRotationZ(Math.atan2(c9.y, c9.x) - Math.PI / 2)); }; // gira no próprio eixo para mostrar o desenho
  return m; }
/** arma na mão certa; h = herói. Devolve o grupo com .fx (cor e tamanho do brilho) */
export function armaNaMao(id, h, r, esc) { const a = ARMAS[id], g = new T.Group, arco = !!ARCO[id]; g.add(peca(id, a[3], a[4], r)); g.fx = r > 1 ? { cor: a[8], len: a[3] * (1 - a[4]), arco, r } : null; g.arco = arco; g.position.set(arco ? -.07 : .075, 0, 0); h.osso[arco ? 'L_Hand' : 'R_Hand'].add(g);
  if ((a[1] === 'ladrao' || a[1] === 'assassino')) { const e = new T.Group; e.add(peca(id, a[3], a[4], r)); e.position.set(-.075, 0, 0); h.osso.L_Hand.add(e); }
  if (esc && !arco) { const e = new T.Group, m = peca('escleao', .82, .5, 0); m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.set(Math.PI / 2, 0, 0); e.add(m); e.position.set(.04, .0, -.09); h.osso.L_Hand.add(e); g.esc = e; }
  return g; }
/** quadradinho com a pintura da arma */
export function quadro(id, t = 52) { id = DESENHO[id] || id; if (!M9.r[id]) return ''; const [x, y, w, h] = M9.r[id], larga = w / h > .55, e = larga ? t * .88 / Math.max(w, h) : t * 1.18 / (h + w * .8); return `<i class="qa" style="width:${t}px;height:${t}px"><i style="width:${w}px;height:${h}px;background:url(${img()}) -${x}px -${y}px;transform:translate(-50%,-50%) rotate(${larga ? 0 : 42}deg) scale(${e.toFixed(3)})"></i></i>`; }
