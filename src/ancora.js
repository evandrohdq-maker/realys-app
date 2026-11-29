// Onde está um botão na tela (para abrir um menu flutuante colado nele).
// No site usa a posição real do elemento na página (getBoundingClientRect), que não falha;
// no celular, o measureInWindow. Sem conseguir medir, devolve null (o menu abre no meio).
import { Platform } from 'react-native';

export function medirAncora(ref, cb, extra = {}) {
  const n = ref && ref.current;
  if (!n) return cb(null);
  if (Platform.OS === 'web' && typeof n.getBoundingClientRect === 'function') {
    const r = n.getBoundingClientRect();
    if (r && (r.width || r.height)) return cb({ x: r.left, y: r.top, w: r.width, h: r.height, ...extra });
  }
  if (typeof n.measureInWindow === 'function') {
    let feito = false;
    const t = setTimeout(() => !feito && ((feito = true), cb(null)), 300);
    return n.measureInWindow((x, y, w, h) => {
      if (feito) return;
      feito = true;
      clearTimeout(t);
      cb(w || h ? { x, y, w, h, ...extra } : null);
    });
  }
  return cb(null);
}
