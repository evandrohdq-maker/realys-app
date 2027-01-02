// PORTÃO DO DESENHO (Evandro, 01/01/2027, 20h06: "travou a imagem, página sem resposta"). Cada tipo de material novo precisa ser preparado pela placa de vídeo,
// e o navegador ficava parado esperando (no Acer dele, um segundo ou mais cada um). Agora o preparo corre por trás: enquanto não fica pronto, só aquela peça não aparece e o jogo segue.
const ESPERA = { espera9: 1 };
export const portao = { on: false, esp: 0, ult: -1e9, max: 30000, anda: 0 };
const vigiaLista = (rend) => { const l = rend.info.programs; if (!l || l.porta9) return; l.porta9 = 1; const pp = l.push, feito = (p) => { const u = p.getUniforms; portao.anda = performance.now(); p.getUniforms = function () { const t = performance.now(); /* só desiste de esperar se nada ficou pronto há muito tempo */ if (portao.on && !p.isReady() && t - portao.anda < portao.max) { portao.esp++; portao.ult = t; throw ESPERA; } portao.anda = t; p.getUniforms = u; return u.call(p); }; }; l.forEach(feito); l.push = function (p) { feito(p); return pp.call(l, p); }; };
export function ligaPortao(rend) {
  vigiaLista(rend); const d = rend.renderBufferDirect; rend.renderBufferDirect = function (...a) { if (!portao.on) return d.apply(rend, a); try { return d.apply(rend, a); } catch (e) { if (e !== ESPERA) throw e; } };
  rend.domElement.addEventListener('webglcontextrestored', () => vigiaLista(rend));
}
/** ainda tem peça esperando? (para a tela de entrada e para quem confere a imagem) */
export const esperando = (ms = 400) => performance.now() - portao.ult < ms;
