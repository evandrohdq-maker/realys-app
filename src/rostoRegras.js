// Regras do scan facial, iguais no celular (ScanFacial.js) e no computador (ScanFacial.web.js).
// Tudo aqui trabalha em coordenadas da ÁREA VISÍVEL da câmera (em pé, 3 × 4):
//   x de 0 a 1 (largura), y de 0 a 1 (altura). Assim o celular e o navegador medem igual.
//
// O que é conferido antes de bater cada foto:
//   1) um rosto só, de pé (não deitado nem de ponta-cabeça), de frente;
//   2) o rosto encaixado na moldura em formato de rosto (tamanho e posição da etapa);
//   3) nada cobrindo o rosto: boné/chapéu/capuz (testa ou em cima da cabeça), óculos de qualquer tipo, máscara/mão (nariz).
// O servidor confere tudo de novo: o app só ajuda a pessoa a acertar.

export const PROPORCAO = 3 / 4; // largura / altura da área visível

// Tamanho da moldura em cada etapa (1 = a moldura ocupa a caixa toda).
// perto: rosto grande, de perto. longe: com o celular mais afastado do rosto.
export const ESCALA_MOLDURA = { perto: 0.84, longe: 0.46 };

export const ETAPAS = [
  { fase: 'perto', titulo: 'Foto 1 de 2 · de perto', pedido: 'Enquadre o seu rosto na moldura' },
  { fase: 'longe', titulo: 'Foto 2 de 2 · mais de longe', pedido: 'Afaste o celular do rosto' },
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
  if (d < 0.02) return { ok: false, dica: 'Enquadre o seu rosto na moldura', encaixe: 0 };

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

  if (rosto.olhosAbertos != null && rosto.olhosAbertos < 0.15) return { ok: false, dica: 'Abra bem os olhos (sem óculos)', encaixe: 0.4 };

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

// ---------- Nada cobrindo o rosto (boné, óculos, máscara, mão) ----------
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

// Pouca luz: abaixo disso as cores não dão para conferir. A culpa é da luz, nunca do rosto da pessoa.
// Não existe um "padrão de cor de pele": tudo é comparado com a pele da própria pessoa (as bochechas),
// para funcionar igual em qualquer tom de pele.
export const LUZ_MINIMA = 30;
// Bochechas tingidas de um jeito que pele nenhuma tem (pano de máscara azul, preto, branco…).
// Bem folgado de propósito: pele clara ou escura sempre puxa um pouco para o vermelho.
const pareceRealPele = (ref) => ref.Cr >= 125 && ref.Cr - ref.Cb >= 2;

function luz(px, W, x, y) {
  const i = (y * W + x) * 4;
  return 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
}

function ehPele(px, W, x, y, ref) {
  const i = (y * W + x) * 4;
  const r = px[i], g = px[i + 1], b = px[i + 2];
  const Y = 0.299 * r + 0.587 * g + 0.114 * b;
  const Cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b, Cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
  return Math.hypot(Cb - ref.Cb, Cr - ref.Cr) < 13 && Y > ref.Y * 0.5 && Y < ref.Y * 1.7 + 10;
}

// Óculos de grau ou de sol: a ponte da armação, entre os olhos, faz uma linha fina
// (mais escura ou mais clara) que a pele do nariz não tem. Olha a forma, não a cor da pele.
function temPonteDeOculos(px, W, H, base, ux, uy, vx, vy, d, refY) {
  const k = Math.max(2, Math.round(0.05 * d)); // distância para comparar com o que está em volta
  const larg = Math.max(3, Math.round(0.18 * d));
  const linhas = [];
  for (let t = Math.round(-0.2 * d); t <= Math.round(0.12 * d); t++) {
    let soma = 0, n = 0;
    for (let o = -larg / 2; o <= larg / 2; o++) {
      const x = Math.round(base.x + ux * o + vx * t), y = Math.round(base.y + uy * o + vy * t);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      soma += luz(px, W, x, y); n += 1;
    }
    linhas.push(n ? soma / n : null);
  }
  const limite = Math.max(8, 0.15 * refY);
  for (let i = k; i < linhas.length - k; i++) {
    const m = linhas[i], a = linhas[i - k], b = linhas[i + k];
    if (m == null || a == null || b == null) continue;
    if (Math.min(a, b) - m > limite || m - Math.max(a, b) > limite) return true;
  }
  return false;
}

// Boné em cima da cabeça (mesmo com a testa aparecendo): a aba corta o alto da testa numa linha
// bem reta e com a borda marcada. A linha do cabelo é curva e mais suave.
// Olha a forma, não a cor (cabelo escuro e boné escuro têm a mesma cor).
function temAbaDeBone(px, W, H, meio, ux, uy, vx, vy, d, ref) {
  const fim = [];
  const pega = (ao, t) => ({ x: Math.round(meio.x + ux * ao * d - vx * t), y: Math.round(meio.y + uy * ao * d - vy * t) });
  for (const ao of [-0.5, -0.25, 0, 0.25, 0.5]) {
    let achou = null, fora = 0;
    for (let t = Math.round(0.55 * d); t <= Math.round(1.9 * d); t++) {
      let pele = 0, n = 0;
      for (let o = -0.04; o <= 0.04; o += 1 / d) {
        const q = pega(ao + o, t);
        if (q.x < 0 || q.y < 0 || q.x >= W || q.y >= H) return false; // a foto acaba antes: não dá para saber
        n += 1; if (ehPele(px, W, q.x, q.y, ref)) pele += 1;
      }
      if (pele / n < 0.5) { fora += 1; if (fora >= 2) { achou = t - 1; break; } } else fora = 0;
    }
    if (achou == null) return false; // pele até lá em cima (testa alta, careca): sem boné
    fim.push(achou);
  }
  const centro = fim[2] / d;
  if (centro < 0.85 || centro > 1.7) return false;
  if ((Math.max(...fim) - Math.min(...fim)) / d > 0.05) return false; // linha curva: cabelo
  // borda marcada: logo abaixo e logo acima da linha a claridade muda de uma vez
  let salto = 0;
  for (const ao of [-0.25, 0, 0.25]) {
    const t = fim[[-0.25, 0, 0.25].indexOf(ao) + 1];
    const de = pega(ao, t - 2), pa = pega(ao, t + 3);
    if (pa.y < 0) return false;
    salto += Math.abs(luz(px, W, de.x, de.y) - luz(px, W, pa.x, pa.y)) / 3;
  }
  return salto > Math.max(20, 0.3 * ref.Y);
}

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

  // Escuro demais para conferir: pede luz (nunca diz que a pessoa está de máscara).
  if (ref.Y < LUZ_MINIMA) return { motivo: 'luz', dica: 'Procure um lugar mais iluminado' };

  // Bochechas com uma cor que pele nenhuma tem: máscara (ou rosto coberto).
  if (!pareceRealPele(ref)) return { motivo: 'mascara', dica: 'Tire a máscara ou o que cobre o rosto' };

  // Nariz: máscara ou mão na frente.
  const narizP = ponto(meio, 0, 0.55);
  const nz = mediaYCbCr(px, W, H, narizP.x, narizP.y, 0.3 * d, 0.22 * d);
  if (parecidoComPele(nz, ref) < 0.3) return { motivo: 'mascara', dica: 'Deixe o nariz e a boca à mostra (sem máscara ou mão)' };

  // Olhos: óculos escuros deixam a região dos olhos bem mais escura que a pele.
  const oE = mediaYCbCr(px, W, H, e1.x, e1.y, 0.32 * d, 0.18 * d);
  const oD = mediaYCbCr(px, W, H, e2.x, e2.y, 0.32 * d, 0.18 * d);
  if (oE && oD && (oE.Y + oD.Y) / 2 < ref.Y * 0.42) return { motivo: 'oculos', dica: 'Tire os óculos' };
  // Qualquer óculos (de grau também): a ponte da armação entre os olhos.
  if (temPonteDeOculos(px, W, H, meio, ux, uy, vx, vy, d, ref.Y)) return { motivo: 'oculos', dica: 'Tire os óculos' };

  // Testa: boné, chapéu, capuz ou cabelo tampando. A testa fica acima das sobrancelhas.
  const testaP = ponto(meio, 0, -0.75);
  if (testaP.y - 0.12 * d < 0) return { motivo: 'testa', dica: 'Abaixe um pouco o celular: a testa precisa aparecer' };
  const ts = mediaYCbCr(px, W, H, testaP.x, testaP.y, 0.6 * d, 0.24 * d);
  if (parecidoComPele(ts, ref) < 0.5) return { motivo: 'testa', dica: 'Tire o boné, chapéu ou o que cobre a testa' };
  // Boné em cima da cabeça, com a testa aparecendo.
  if (temAbaDeBone(px, W, H, meio, ux, uy, vx, vy, d, ref)) return { motivo: 'testa', dica: 'Tire o boné ou chapéu' };
  return null;
}
