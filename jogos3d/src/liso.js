// Para rodar liso: prepara tudo antes de começar, mede o tempo de cada quadro e ajusta o capricho.
import { Matrix4 } from 'three';
const toque = matchMedia('(pointer:coarse)').matches;
export const nivelInicial = (salvo) => salvo == null ? (toque ? 1 : 2) : salvo;
export const NITIDEZ = [.85, 1.2, 1.6];
export function aplicaNivel(q, { rend, comp, bloom, sol }) {
  bloom.enabled = q > 0; const t = q > 1 ? 2048 : 1024; if (sol.shadow.mapSize.x !== t) { sol.shadow.mapSize.set(t, t); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } } sol.shadow.needsUpdate = true;
  const s = [0, 2, 4][q]; for (const a of [comp.renderTarget1, comp.renderTarget2]) if (a.samples !== s) { a.samples = s; a.dispose(); }
}
export function prepara({ rend, bloom, sol }) { rend.shadowMap.autoUpdate = false; const f = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => f(Math.ceil(w / 2), Math.ceil(h / 2)); }
let n = 0; export const sombras = (rend) => { if (++n % 2) rend.shadowMap.needsUpdate = true; };
// tempo do quadro sem tremedeira
let m = 0; export function suave(d) { if (!m || Math.abs(d - m) > .012) m = d; else m += (d - m) * .15; return m; }
let l = [], pulo = 1.5; export const descansa = () => { l = []; pulo = 1.2; };
export function pesado(d) { if (document.hidden || window.SEMVIGIA) return false; if (pulo > 0) { pulo -= d; return false; } l.push(d); if (l.length < 90) return false; const o = [...l].sort((a, b) => a - b); l = []; return o[45] > .0205 || o[80] > .03; }
// desenha uma vez cada tipo de objeto na frente da câmera, para o celular não preparar no meio do jogo
export function aquece(mundo, cam, comp, extra = []) {
  const M = new Matrix4; cam.position.set(0, 3, 6); cam.lookAt(0, 2, -10); cam.updateMatrixWorld(); for (const k in mundo.lote) { M.makeTranslation(0, 1, -12); mundo.lote[k].n = 0; mundo.poe(k, M); } mundo.fecha();
  const v = mundo.telhados.map((t) => t.visible); mundo.telhado(-5, -25); const av = extra.map((o) => o.visible); extra.forEach((o, i) => { o.visible = true; o.position.set(i - 1, 0, -6); }); comp.render(.016); comp.render(.016); mundo.telhados.forEach((t, i) => { t.visible = v[i]; }); extra.forEach((o, i) => { o.visible = av[i]; }); mundo.limpa(); mundo.fecha();
}
