// Para rodar liso: prepara tudo antes de começar, mede o tempo de cada quadro e ajusta o capricho.
import { Matrix4 } from 'three';
const toque = matchMedia('(pointer:coarse)').matches;
export const nivelInicial = (salvo) => salvo == null ? (toque ? 1 : 2) : salvo;
export const NITIDEZ = [.85, 1.2, 1.6];
// ───── tela preta nos gráficos bonitos (Evandro, 31/12/2026, 04h11) ─────
// Um pontinho com conta impossível na armadura do herói ("não é um número"), espalhado pelo brilho, apaga a tela inteira em algumas placas de vídeo. Agora o ponto ruim vira preto e não se espalha.
const RUIM9 = 'bool ruim9(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return b.x==0x7f800000u||b.y==0x7f800000u||b.z==0x7f800000u;}';
export function limpa9(T, bloom, saida) {
  const C = T.ShaderChunk; if (!C.opaque_fragment.includes('b9')) C.opaque_fragment = '{uvec3 b9=floatBitsToUint(outgoingLight)&uvec3(0x7f800000u);if(any(equal(b9,uvec3(0x7f800000u))))outgoingLight=vec3(0.);}\n' + C.opaque_fragment;
  const m = bloom.materialHighPassFilter; m.fragmentShader = RUIM9 + m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); if(ruim9(texel.rgb))texel=vec4(0.); texel=min(texel,vec4(60.));');
  const o = saida.material; if (o) o.fragmentShader = o.fragmentShader.replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = texture2D( tDiffuse, vUv ); if(!(dot(gl_FragColor.rgb,gl_FragColor.rgb)<1e9))gl_FragColor=vec4(0.,0.,0.,1.);');
}
// e o jogo olha a própria tela: se ficou preta e sem os efeitos ela aparece, desliga só o efeito que não funciona nesta placa e mantém o resto bonito
export const corta = { v: 0, n: 40, p: 300, nv: 1 };
export function confere9(E, desenha, aoCortar) {
  const { rend, comp, bloom } = E, g = rend.getContext(), px = new Uint8Array(4), preta = () => { rend.setRenderTarget(null); const w = g.drawingBufferWidth, h = g.drawingBufferHeight; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.readPixels(Math.floor(w * (i + .5) / 5), Math.floor(h * (j + .5) / 5), 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (px[0] + px[1] + px[2] > 9) return false; } return true; };
  if (E.qual < 1 || g.isContextLost() || !preta()) return; const de = corta.v; for (const v of [3, 1, 2]) { corta.v = de | v; aplicaNivel(E.qual, E); rend.shadowMap.needsUpdate = true; desenha(.016); const p = preta(); if (v === 3 && p) { corta.v = de; aplicaNivel(E.qual, E); return; } /* está escuro de verdade */ if (v !== 3 && !p) { aoCortar(corta.v); return; } } corta.v = 3; aplicaNivel(E.qual, E); aoCortar(3);
}
/* alisamento das bordas: na cidade gastava dois terços do tempo de desenho (medido em 31/12/2026, 15h27). No automático começa em 2 e é a primeira coisa que sai se o aparelho sofrer; no modo bonito é 4 */
export const alisa = { v: 2 };
export function aplicaNivel(q, { rend, comp, bloom, sol }) {
  bloom.enabled = q > 0 && !(corta.v & 2); const t = q > 1 ? 2048 : 1024; if (sol.shadow.mapSize.x !== t) { sol.shadow.mapSize.set(t, t); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } } sol.shadow.needsUpdate = true;
  const s = corta.v & 1 ? 0 : q ? alisa.v : 0; for (const a of [comp.renderTarget1, comp.renderTarget2]) if (a.samples !== s) { a.samples = s; a.dispose(); }
}
export function prepara({ rend, bloom, sol }) { rend.shadowMap.autoUpdate = false; const f = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => f(Math.ceil(w / 2), Math.ceil(h / 2)); }
let n = 0; export const sombras = (rend, k = 2) => { if (++n % k === 1) rend.shadowMap.needsUpdate = true; };
// tempo do quadro sem tremedeira
let m = 0; export function suave(d) { if (!m || Math.abs(d - m) > .012) m = d; else m += (d - m) * .15; return m; }
let l = [], pulo = 1.5; export const descansa = () => { l = []; pulo = 1.2; };
export function pesado(d) { if (document.hidden || window.SEMVIGIA) return false; if (pulo > 0) { pulo -= d; return false; } l.push(d); if (l.length < 60) { /* muito lento: não espera a conta toda */ if (l.length < 20 || l.slice(-20).some((v) => v < .045)) return false; l = []; return 2; } const o = [...l].sort((a, b) => a - b); l = []; return o[30] > .034 ? 2 : o[30] > .0205 || o[53] > .03 ? 1 : 0; }
// desenha uma vez cada tipo de objeto na frente da câmera, para o celular não preparar no meio do jogo
export function aquece(mundo, cam, comp, extra = []) {
  const M = new Matrix4; cam.position.set(0, 3, 6); cam.lookAt(0, 2, -10); cam.updateMatrixWorld(); for (const k in mundo.lote) { M.makeTranslation(0, 1, -12); mundo.lote[k].n = 0; mundo.poe(k, M); } mundo.fecha();
  const v = mundo.telhados.map((t) => t.visible); mundo.telhado(-5, -25); const av = extra.map((o) => o.visible); extra.forEach((o, i) => { o.visible = true; o.position.set(i - 1, 0, -6); }); comp.render(.016); comp.render(.016); mundo.telhados.forEach((t, i) => { t.visible = v[i]; }); extra.forEach((o, i) => { o.visible = av[i]; }); mundo.limpa(); mundo.fecha();
}
