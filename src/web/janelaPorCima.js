// Janelinha por cima de tudo (só no computador, Chrome e Edge): o player sai do site e fica
// flutuando por cima de qualquer aba, outro site ou programa (Document Picture-in-Picture).
// O navegador só deixa abrir com um clique da pessoa (botão "Destacar").
import { Platform } from 'react-native';

const web = Platform.OS === 'web' && typeof window !== 'undefined';
let aberta = null; // { win, fechar, tipo }

export const podeDestacar = () => web && 'documentPictureInPicture' in window;
export const destacada = (tipo) => !!(aberta && aberta.win && !aberta.win.closed && (!tipo || aberta.tipo === tipo));

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;background:#0B1124;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden}
.topo{display:flex;align-items:center;gap:6px;padding:6px 10px;height:34px;background:#000}
.marca{color:#F5C331;font-weight:800;font-size:13px}
.nome{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;color:#ddd}
.b{background:none;border:0;color:#fff;font-size:16px;cursor:pointer;width:30px;height:28px;border-radius:8px}
.b:hover{background:rgba(255,255,255,.12)}
.b.ouro{color:#F5C331}
.play{background:#F5C331;color:#0B1124;width:40px;height:40px;border-radius:20px;font-size:18px}
.play:hover{background:#ffd75a}
.musica{display:flex;align-items:center;gap:12px;padding:12px}
.capa{width:72px;height:72px;border-radius:10px;object-fit:cover;background:#1B2340;border:2px solid #F5C331;flex:none}
.info{flex:1;min-width:0}
.t{font-weight:800;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a{color:#F5C331;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.ctrl{display:flex;align-items:center;gap:8px;margin-top:8px}
.video{position:absolute;top:34px;left:0;right:0;bottom:0;background:#000}
.video iframe{border:0;width:100%;height:100%}
`;

// montar(doc, win) desenha dentro da janelinha e devolve a função de limpar.
// aoFechar() roda quando a janelinha fecha (pelo X dela, pelo nosso botão ou pelo navegador).
export async function destacar({ tipo, largura, altura, montar, aoFechar }) {
  if (!podeDestacar()) return false;
  fecharDestaque();
  let win;
  try {
    win = await window.documentPictureInPicture.requestWindow({ width: largura, height: altura });
  } catch (e) {
    return false;
  }
  const doc = win.document;
  doc.title = 'Realyz';
  const st = doc.createElement('style');
  st.textContent = CSS;
  doc.head.appendChild(st);
  let limpar = null;
  try {
    limpar = montar(doc, win);
  } catch (e) {}
  const fim = () => {
    if (!aberta || aberta.win !== win) return;
    aberta = null;
    try {
      limpar && limpar();
    } catch (e) {}
    try {
      aoFechar && aoFechar();
    } catch (e) {}
  };
  win.addEventListener('pagehide', fim);
  aberta = { win, fechar: fim, tipo };
  return true;
}

// tipo ('musica' | 'clipe'): fecha só se a janelinha aberta for desse tipo.
export function fecharDestaque(tipo) {
  if (!aberta || (tipo && aberta.tipo !== tipo)) return;
  const { win, fechar } = aberta;
  fechar();
  try {
    win.close();
  } catch (e) {}
}

// Atalho: cria um elemento com classe e texto.
export const el = (doc, tag, cls, texto) => {
  const e = doc.createElement(tag);
  if (cls) e.className = cls;
  if (texto != null) e.textContent = texto;
  return e;
};
