// Links de compartilhar fora do Realyz e o desenho do QR Code.
//  - Link do post: <base>/p/<id>   · Link do perfil: <base>/u/<usuario>
//  - A base vem de app.json › extra › shareUrl. Sem ela, usa o endereço do servidor (api.realyz.com.br),
//    que já abre a página com a prévia. Com o site realyz.com.br no servidor (deploy/ligar-compartilhar.sh),
//    é só pôr "shareUrl": "https://realyz.com.br" para os links ficarem mais curtos.
import Constants from 'expo-constants';
import qrcode from 'qrcode-generator';
import { API_URL } from './api';

const extra = (Constants.expoConfig && Constants.expoConfig.extra) || {};
export const SHARE_BASE = String(extra.shareUrl || API_URL || 'https://realyz.com.br').replace(/\/$/, '');

export const linkPost = (id) => (id ? `${SHARE_BASE}/p/${encodeURIComponent(String(id))}` : null);
export const linkPerfil = (usuario) => (usuario ? `${SHARE_BASE}/u/${encodeURIComponent(String(usuario).replace(/^[@*]/, ''))}` : null);

// Matriz do QR Code (true = quadradinho preto). Nível M: aguenta um pouco de sujeira ou reflexo.
export function qrMatriz(texto) {
  const qr = qrcode(0, 'M');
  qr.addData(String(texto));
  qr.make();
  const n = qr.getModuleCount();
  const m = [];
  for (let r = 0; r < n; r++) {
    const linha = [];
    for (let c = 0; c < n; c++) linha.push(qr.isDark(r, c));
    m.push(linha);
  }
  return m;
}

// O mesmo QR em SVG, para o PDF (imprimir e colar no balcão, no cartão de visita, no evento).
export function qrSvg(texto, tamanho = 320) {
  const m = qrMatriz(texto);
  const n = m.length;
  const borda = 4;
  let d = '';
  m.forEach((linha, r) => linha.forEach((on, c) => (on ? (d += `M${c + borda} ${r + borda}h1v1h-1z`) : null)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamanho}" height="${tamanho}" viewBox="0 0 ${n + borda * 2} ${n + borda * 2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#14120E"/></svg>`;
}
