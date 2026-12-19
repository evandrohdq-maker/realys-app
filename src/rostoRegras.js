// Regras do scan facial, iguais no celular (ScanFacial.js) e no computador (ScanFacial.web.js).
// Tudo aqui trabalha em coordenadas da ÁREA VISÍVEL da câmera (em pé, 3 × 4):
//   x de 0 a 1 (largura), y de 0 a 1 (altura). Assim o celular e o navegador medem igual.
//
// O que é conferido antes de bater cada foto:
//   1) um rosto só, de pé (não deitado nem de ponta-cabeça), de frente;
//   2) o rosto encaixado na moldura em formato de rosto (tamanho e posição da etapa);
//   3) nada cobrindo o rosto: boné/chapéu/capuz (testa), óculos escuros (olhos), máscara/mão (nariz).
// O servidor confere tudo de novo: o app só ajuda a pessoa a acertar.

export const PROPORCAO = 3 / 4; // largura / altura da área visível

// Tamanho da moldura em cada etapa (1 = a moldura ocupa a caixa toda).
// perto: rosto grande, de perto. longe: com o celular mais afastado do rosto.
export const ESCALA_MOLDURA = { perto: 0.84, longe: 0.46 };

export const ETAPAS = [
  { fase: 'perto', titulo: 'Foto 1 de 2 · de perto', pedido: 'Encaixe seu rosto na moldura' },
  { fase: 'longe', titulo: 'Foto 2 de 2 · mais de longe', pedido: 'Agora afaste o celular do rosto e encaixe o rosto na moldura menor' },
];

export const ACERTOS_SEGUIDOS = 3; // checagens certas seguidas antes de bater a foto (a moldura vai fechando)

// Moldura (desenho de rosto numa caixa 100 × 130) em coordenadas da área visível.
// Mesma conta do FaceGuide: a caixa 100 × 130 é encaixada no meio e reduzida pela escala.
export function moldura(fase) {
  const s = ESCALA_MOLDURA[fase];
  const H = 1 / PROPORCAO; // altura da caixa em "larguras"
  const k = Math.min(1 / 100, H / 130) * s;
  const oy = H / 2 - 65 * k - (fase === 'longe' ? 4 : 2) * k;
  return {
    largura: 80 * k, // contorno vai de x=10 a x=90
    cx: 0.5,
    topo: (oy + 3 * k) / H,
    queixo: (oy + 125.5 * k) / H,
    olhosY: (oy + 58 * k) / H, // altura em que os olhos ficam num rosto encaixado
  };
}

const graus = (r) => (r * 180) / Math.PI;

// rosto = { olhoA, olhoB, nariz, boca?, rotY?, rotZ?, olhosAbertos? }
//   pontos em coordenadas da área visível; rotY/rotZ em graus (quando o detector dá);
//   olhosAbertos: chance (0 a 1) do olho mais aberto, quando o detector dá.
// Retorna { ok, dica, encaixe } — encaixe de 0 a 1 diz o quanto falta para encaixar (para a moldura).
export function avaliarRosto(rosto, fase) {
  const m = moldura(fase);
  const [e1, e2] = [rosto.olhoA, rosto.olhoB].sort((a, b) => a.x - b.x);
  // tudo em "larguras" para não distorcer
  const toW = (p) => ({ x: p.x, y: p.y / PROPORCAO });
  const a = toW(e1), b = toW(e2), n = toW(rosto.nariz);
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy); // distância entre os olhos
  const meio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  if (d < 0.02) return { ok: false, dica: 'Encaixe seu rosto na moldura', encaixe: 0 };

  // De pé: olhos lado a lado e o nariz ABAIXO dos olhos (pega rosto deitado e de ponta-cabeça).
  const inclinacao = graus(Math.atan2(dy, dx));
  const nariz = ((n.x - meio.x) * -dy + (n.y - meio.y) * dx) / (d * d); // nariz "para baixo" dos olhos, em distâncias de olho
  if (nariz < 0.2 || Math.abs(inclinacao) > 60) return { ok: false, dica: 'Segure o celular em pé, com o rosto de pé', encaixe: 0 };
  if (Math.abs(inclinacao) > 10 || Math.abs(rosto.rotZ || 0) > 12) return { ok: false, dica: 'Deixe a cabeça reta, sem inclinar', encaixe: 0.3 };

  // De frente: nariz no meio dos olhos (ou o giro que o detector informa).
  const lado = ((n.x - meio.x) * dx + (n.y - meio.y) * dy) / (d * d);
  if (Math.abs(lado) > 0.22 || Math.abs(rosto.rotY || 0) > 14) return { ok: false, dica: 'Olhe de frente para a câmera', encaixe: 0.3 };
  if (nariz < 0.35) return { ok: false, dica: 'Abaixe um pouco o queixo', encaixe: 0.3 };
  if (nariz > 1.0) return { ok: false, dica: 'Levante um pouco o queixo', encaixe: 0.3 };

  if (rosto.olhosAbertos != null && rosto.olhosAbertos < 0.15) return { ok: false, dica: 'Abra bem os olhos (sem óculos escuros)', encaixe: 0.4 };

  // Tamanho: num rosto que preenche a moldura, a distância entre os olhos é ~38% da largura da moldura.
  const tam = d / m.largura;
  const longe = fase === 'longe';
  if (tam < 0.3) return { ok: false, dica: longe ? 'Chegue o celular um pouquinho mais perto' : 'Aproxime o rosto da câmera', encaixe: 0.5 };
  if (tam > 0.47) return { ok: false, dica: longe ? 'Afaste mais o celular do rosto' : 'Afaste um pouquinho o celular', encaixe: 0.5 };

  // Posição: olhos no meio da moldura, na altura certa.
  const desvioX = (meio.x - m.cx) / m.largura;
  const desvioY = (meio.y * PROPORCAO - m.olhosY) / ((m.queixo - m.topo) || 1);
  if (Math.abs(desvioX) > 0.12) return { ok: false, dica: 'Centralize o rosto na moldura', encaixe: 0.6 };
  if (desvioY < -0.1) return { ok: false, dica: 'Abaixe um pouco o celular', encaixe: 0.6 };
  if (desvioY > 0.1) return { ok: false, dica: 'Levante um pouco o celular', encaixe: 0.6 };
  return { ok: true, dica: 'Perfeito! Segure assim…', encaixe: 1 };
}

// ---------- Nada cobrindo o rosto (boné, óculos escuros, máscara, mão) ----------
// Olha a cor de pedaços do rosto numa imagem pequena (RGBA). A pele de referência é a das
// bochechas, logo abaixo dos olhos: ela aparece com boné e com óculos escuros.
// px: Uint8Array/Uint8ClampedArray RGBA; W, H: tamanho da imagem; pontos em pixels dessa imagem.
function mediaYCbCr(px, W, H, cx, cy, rw, rh) {
  const x0 = Math.max(0, Math.round(cx - rw / 2)), x1 = Math.min(W - 1, Math.round(cx + rw / 2));
  const y0 = Math.max(0, Math.round(cy - rh / 2)), y1 = Math.min(H - 1, Math.round(cy + rh / 2));
  if (x1 - x0 < 2 || y1 - y0 < 2) return null;
  const amostra = [];
  const passo = Math.max(1, Math.floor(Math.min(x1 - x0, y1 - y0) / 12));
  for (let y = y0; y <= y1; y += passo) {
    for (let x = x0; x <= x1; x += passo) {
      const i = (y * W + x) * 4;
      const r = px[i], g = px[i + 1], b = px[i + 2];
      amostra.push([0.299 * r + 0.587 * g + 0.114 * b, 128 - 0.1687 * r - 0.3313 * g + 0.5 * b, 128 + 0.5 * r - 0.4187 * g - 0.0813 * b]);
    }
  }
  const n = amostra.length;
  const m = [0, 0, 0];
  for (const p of amostra) { m[0] += p[0] / n; m[1] += p[1] / n; m[2] += p[2] / n; }
  return { Y: m[0], Cb: m[1], Cr: m[2], amostra };
}

// Quanto do pedaço tem a mesma cor da pele de referência (0 a 1).
function parecidoComPele(p, ref) {
  if (!p) return 0;
  let bons = 0;
  for (const [Y, Cb, Cr] of p.amostra) {
    const dc = Math.hypot(Cb - ref.Cb, Cr - ref.Cr);
    if (dc < 13 && Y > ref.Y * 0.5 && Y < ref.Y * 1.7 + 10) bons += 1;
  }
  return bons / p.amostra.length;
}

const pareceRealPele = (ref) => ref && ref.Cr >= 128 && ref.Cr - ref.Cb >= 6 && ref.Y > 35;

// pts = { olhoA, olhoB, nariz } em pixels da imagem px (W × H).
// Retorna null se está tudo à mostra, ou { motivo, dica }.
export function checarCobertura(px, W, H, pts) {
  if (!px || !pts) return null;
  const [e1, e2] = [pts.olhoA, pts.olhoB].sort((a, b) => a.x - b.x);
  const d = Math.hypot(e2.x - e1.x, e2.y - e1.y);
  if (d < 12) return null; // rosto pequeno demais para conferir: o tamanho já é cobrado antes
  const ux = (e2.x - e1.x) / d, uy = (e2.y - e1.y) / d; // direção dos olhos
  const vx = -uy, vy = ux; // "para baixo" do rosto
  const meio = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2 };
  const ponto = (base, ao, ab) => ({ x: base.x + ux * ao * d + vx * ab * d, y: base.y + uy * ao * d + vy * ab * d });

  const bochE = ponto(e1, 0, 0.55), bochD = ponto(e2, 0, 0.55);
  const pE = mediaYCbCr(px, W, H, bochE.x, bochE.y, 0.22 * d, 0.2 * d);
  const pD = mediaYCbCr(px, W, H, bochD.x, bochD.y, 0.22 * d, 0.2 * d);
  if (!pE || !pD) return null;
  const ref = { Y: (pE.Y + pD.Y) / 2, Cb: (pE.Cb + pD.Cb) / 2, Cr: (pE.Cr + pD.Cr) / 2 };

  // Bochechas sem cor de pele: máscara (ou rosto coberto).
  if (!pareceRealPele(ref)) return { motivo: 'mascara', dica: 'Tire a máscara ou o que cobre o rosto' };

  // Nariz: máscara ou mão na frente.
  const narizP = ponto(meio, 0, 0.55);
  const nz = mediaYCbCr(px, W, H, narizP.x, narizP.y, 0.3 * d, 0.22 * d);
  if (parecidoComPele(nz, ref) < 0.3) return { motivo: 'mascara', dica: 'Deixe o nariz e a boca à mostra (sem máscara ou mão)' };

  // Olhos: óculos escuros deixam a região dos olhos bem mais escura que a pele.
  const oE = mediaYCbCr(px, W, H, e1.x, e1.y, 0.32 * d, 0.18 * d);
  const oD = mediaYCbCr(px, W, H, e2.x, e2.y, 0.32 * d, 0.18 * d);
  if (oE && oD && (oE.Y + oD.Y) / 2 < ref.Y * 0.42) return { motivo: 'oculos', dica: 'Tire os óculos escuros' };

  // Testa: boné, chapéu, capuz ou cabelo tampando. A testa fica acima das sobrancelhas.
  const testaP = ponto(meio, 0, -0.75);
  if (testaP.y - 0.12 * d < 0) return { motivo: 'testa', dica: 'Abaixe um pouco o celular: a testa precisa aparecer' };
  const ts = mediaYCbCr(px, W, H, testaP.x, testaP.y, 0.6 * d, 0.24 * d);
  if (parecidoComPele(ts, ref) < 0.5) return { motivo: 'testa', dica: 'Tire o boné, chapéu ou o que cobre a testa' };
  return null;
}
