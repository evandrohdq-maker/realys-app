// Estúdio Vitrine, a parte do desenho: cenas, modelos, animações, trocas de cena e legendas.
// Tudo é função do tempo: o quadro 100 sai igual em qualquer aparelho, na prévia e no vídeo final.
'use strict';
const FORM = { registro: ['Reels e Registros', 1080, 1920], post: ['Publicação', 1080, 1350], quad: ['Quadrado', 1080, 1080], faixa: ['Deitado (TV)', 1920, 1080] };
// cores: fundo, fundo 2, letra, destaque, letra do destaque
const PALETAS = [['#d7261e', '#8f0f12', '#ffffff', '#ffd52e', '#1a1200'], ['#ffd52e', '#ffb300', '#1a1200', '#d7261e', '#ffffff'], ['#0b6e4f', '#063f2e', '#ffffff', '#ffe08a', '#1a1200'], ['#1745b8', '#0b2566', '#ffffff', '#ffd52e', '#1a1200'], ['#f7efe3', '#ead9c0', '#3a2414', '#a8512b', '#ffffff'], ['#ffffff', '#eceaf5', '#17122b', '#4b2fc4', '#ffffff'], ['#e0480a', '#a82c00', '#ffffff', '#fff3d6', '#8a2a00'], ['#fbd3e0', '#f6a9c4', '#5b1033', '#b3155a', '#ffffff'], ['#5a2ec9', '#2f1580', '#ffffff', '#ffe05c', '#1a1200'], ['#1b1a1f', '#3a3330', '#ffffff', '#e6b54a', '#1a1200']];
const MODELOS = { oferta: ['Oferta', 0, 'Anton'], novidade: ['Novidade', 3, 'Manrope'], elegante: ['Elegante', 4, 'Playfair'], cardapio: ['Cardápio', 6, 'Anton'], feira: ['Mercado', 1, 'Anton'], delicado: ['Delicado', 7, 'Lobster'], foto: ['Foto cheia', 9, 'Oswald'], aviso: ['Limpo', 5, 'Manrope'] };
const LETRAS = { Anton: 'Forte', Bebas: 'Cartaz', Oswald: 'Firme', Manrope: 'Limpa', Playfair: 'Clássica', Lobster: 'Charmosa', Pacifico: 'À mão' };
const CENAS = { abertura: 'Abertura', produto: 'Produto', lista: 'Vários produtos', final: 'Final' };
const TROCAS = { corte: 'Direto', fade: 'Suave', desliza: 'Deslizar', zoom: 'Zoom', cortina: 'Cortina', varre: 'Faixa de cor' };
const PT = { corte: 0, fade: .5, desliza: .55, zoom: .5, cortina: .6, varre: .75 };
const MID = new Map(); // fotos, vídeos e sons abertos agora
const cores = () => P.cor || PALETAS[P.p] || PALETAS[0];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (a) => '#' + a.map((v) => Math.round(lim(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const luz = (h) => { const [r, g, b] = rgb(h).map((v) => ((v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const letraPara = (f) => (contraste(f, '#ffffff') >= 4 || contraste(f, '#ffffff') > contraste(f, '#17122b') ? '#ffffff' : '#17122b');
const suasCores = (a, b) => [a, hex(rgb(a).map((v) => v * .68)), letraPara(a), b, letraPara(b)];

// ───── ferramentas de desenho ─────
const FAM = { Anton: '400 {}px Anton', Bebas: '400 {}px Bebas', Oswald: '700 {}px Oswald', Manrope: '800 {}px Manrope', Playfair: '700 {}px Playfair', Pacifico: '400 {}px Pacifico', Lobster: '400 {}px Lobster' };
const ALTA = { Anton: 1.16, Bebas: 1, Oswald: 1.18, Manrope: 1.14, Playfair: 1.16, Pacifico: 1.45, Lobster: 1.22 }, MAIUS = { Anton: 1, Bebas: 1, Oswald: 1 };
const fonte = (g, l, s) => (g.font = (FAM[l] || FAM.Manrope).replace('{}', s));
const suave = (t) => 1 - (1 - lim(t, 0, 1)) ** 3, vaivem = (t) => { t = lim(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const mola = (t) => { t = lim(t, 0, 1); return t === 0 ? 0 : t === 1 ? 1 : 1 + 2 ** (-9 * t) * Math.sin((t * 7 - .75) * 2.1); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
const lado = (i) => [i.videoWidth || i.width, i.videoHeight || i.height];
function linhas(g, t, w) { const o = []; for (const p of String(t).split('\n')) { let l = ''; for (const q of p.split(/\s+/)) { const n = l ? l + ' ' + q : q; if (g.measureText(n).width > w && l) { o.push(l); l = q; } else l = n; } o.push(l); } return o; }
// Escreve cabendo na caixa (diminui a letra até caber). pt: segundos desde que o texto entrou; cada linha sobe de trás de uma borda.
function escreve(g, t, x, y, w, h, l, cor, max, { al = 'center', pt = 99, atraso = .09, vai = .55 } = {}) {
  if (!t) return 0;
  const alt = ALTA[l] || 1.15; let s = max, ls;
  for (; s > 12; s *= .95) { fonte(g, l, s); ls = linhas(g, t, w); if (ls.length * s * alt <= h && ls.every((q) => g.measureText(q).width <= w)) break; }
  g.fillStyle = cor; g.textAlign = al; g.textBaseline = 'middle';
  const H = ls.length * s * alt, px = al === 'center' ? x + w / 2 : al === 'right' ? x + w : x, dy = MAIUS[l] ? s * .035 : 0;
  ls.forEach((q, i) => {
    const cy = y + h / 2 - H / 2 + (i + .5) * s * alt, e = suave((pt - i * atraso) / vai);
    if (e <= 0) return;
    if (e >= 1) return g.fillText(q, px, cy + dy);
    g.save(); g.beginPath(); g.rect(x - w, cy - s * alt * .62, w * 3, s * alt * 1.24); g.clip(); g.globalAlpha *= Math.min(1, e * 1.5); g.fillText(q, px, cy + dy + (1 - e) * s * 1.1); g.restore();
  });
  return s;
}
function cobre(g, i, x, y, w, h, z = 1, dx = 0, dy = 0) { const [a, b] = lado(i), k = Math.max(w / a, h / b) * z; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(i, x + (w - a * k) / 2 + dx * w, y + (h - b * k) / 2 + dy * h, a * k, b * k); g.restore(); }
// Foto dentro de um quadro, ou solta com sombra quando o fundo foi tirado.
function cabe(g, m, x, y, w, h, r, z = 1) {
  const i = m.el, [a, b] = lado(i);
  if (m.recorte) { const k = Math.min(w / a, h / b); g.save(); g.shadowColor = '#00000050'; g.shadowBlur = w * .035; g.shadowOffsetY = w * .02; g.drawImage(i, x + (w - a * k) / 2, y + (h - b * k) / 2, a * k, b * k); g.restore(); return; }
  const ra = lim(a / b, w / h * .72, w / h * 1.4), W = ra > w / h ? w : h * ra, H = ra > w / h ? w / ra : h, X = x + (w - W) / 2, Y = y + (h - H) / 2;
  g.save(); g.shadowColor = '#00000045'; g.shadowBlur = w * .045; g.shadowOffsetY = w * .018; g.fillStyle = '#fff'; rr(g, X, Y, W, H, r); g.fill(); g.restore();
  g.save(); rr(g, X, Y, W, H, r); g.clip(); cobre(g, i, X, Y, W, H, z); g.restore();
}
const pr = (v) => { const s = String(v ?? '').trim(); if (!/^[R$\s\d.,]+$/.test(s) || !/\d/.test(s)) return s; const q = numero(s); return q == null ? s : 'R$ ' + q.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
function numero(v) { let n = String(v ?? '').replace(/[R$\s]/g, ''); if (!/^[\d.,]+$/.test(n)) return null; if (n.includes(',')) n = n.replace(/\./g, '').replace(',', '.'); else if (/\.\d{3}$/.test(n)) n = n.replace(/\./g, ''); const q = parseFloat(n); return isNaN(q) ? null : q; }
// Preço no estilo de cartaz: R$ e centavos pequenos no alto.
function preco(g, v, x, y, w, h, l, cor, al = 'center') {
  const p = pr(v), n = p.match(/^R\$\s?([\d.]+),(\d\d)$/); if (l === 'Pacifico' || l === 'Playfair' || l === 'Lobster') l = 'Manrope';
  if (!n) return void escreve(g, p, x, y, w, h, l, cor, h * .8, { al });
  let s = h * .86, a1, a2, a3, tot;
  for (; ; s *= .95) { fonte(g, l, s * .36); a1 = g.measureText('R$').width; fonte(g, l, s); a2 = g.measureText(n[1]).width; fonte(g, l, s * .48); a3 = g.measureText(',' + n[2]).width; tot = a1 + a2 + a3 + s * .14; if (tot <= w || s < 14) break; }
  let q = al === 'left' ? x : x + (w - tot) / 2; g.fillStyle = cor; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; fonte(g, l, s); const at = g.measureText('0').actualBoundingBoxAscent, by = y + h / 2 + at / 2;
  fonte(g, l, s * .36); g.fillText('R$', q, by - at + at * .36); q += a1 + s * .1; fonte(g, l, s); g.fillText(n[1], q, by); q += a2 + s * .02; fonte(g, l, s * .48); g.fillText(',' + n[2], q, by - at + at * .48);
}

// ───── lugar de cada peça, em partes da tela: [x, y, largura, altura] ─────
// No formato em pé, o alto e o pé ficam livres: ali o aplicativo põe o nome, a legenda e o botão.
function lugares(c, f) {
  const L = f === 'faixa', A = f === 'registro', Q = f === 'quad', foto = !!c.ms.length && P.m !== 'foto', leg = P.leg.on;
  if (c.tipo === 'abertura') {
    if (L) return foto ? { loja: [.04, .07, .5, .1], titulo: [.04, .2, .5, .4], nome: [.04, .63, .5, .16], foto: [.57, .1, .39, .72] } : { loja: [.2, .08, .6, .1], titulo: [.08, .22, .84, .38], nome: [.12, .63, .76, .14] };
    if (A) return foto ? { loja: [.08, .095, .84, .055], titulo: [.07, .165, .86, .18], nome: [.08, .355, .84, .065], foto: [.09, .44, .82, .3] } : { loja: [.08, .12, .84, .06], titulo: [.07, .25, .86, .26], nome: [.08, .53, .84, .09] };
    return foto ? { loja: [.06, .045, .88, .07], titulo: [.07, .13, .86, .25], nome: [.08, .39, .84, .08], foto: [.12, .49, .76, .33] } : { loja: [.06, .06, .88, .08], titulo: [.07, .2, .86, .4], nome: [.08, .62, .84, .14] };
  }
  const pe = { extra: L ? [.04, .77, .5, .08] : A ? [.06, .757, .88, .034] : [.06, Q ? .82 : .842, .88, .05], loja: L ? [.04, .875, .92, .085] : A ? [.06, .797, .88, .05] : [.06, .905, .88, .065] };
  if (c.tipo === 'lista') return { titulo: L ? [.04, .05, .92, .15] : A ? [.06, .09, .88, .085] : [.06, .045, .88, .115], itens: L ? [.04, .22, .92, .6] : A ? [.05, .185, .9, .565] : [.05, .175, .9, .655], loja: pe.loja };
  if (c.tipo === 'final') {
    if (L) return { loja: [.05, .1, .4, .62], titulo: [.5, .1, .45, .24], nome: [.5, .36, .45, .2], botao: [.52, .6, .41, .14], cond: [.05, .775, .9, leg ? .06 : .17] };
    if (A) return { loja: [.2, .1, .6, .2], titulo: [.07, .315, .86, .12], nome: [.08, .445, .84, .1], botao: [.14, .565, .72, .065], cond: [.07, .65, .86, leg ? .095 : .15] };
    return { loja: [.2, .05, .6, .27], titulo: [.07, .335, .86, .155], nome: [.08, .5, .84, .13], botao: [.15, .65, .7, .09], cond: [.06, .76, .88, leg ? .08 : .19] };
  }
  if (L) return { titulo: [.04, .08, .5, .25], nome: [.04, .34, .5, .14], preco: [.04, .5, .5, .25], foto: [.57, .1, .39, .72], selo: [.82, .02, .15, 0], ...pe };
  if (P.m === 'foto') return A ? { titulo: [.06, .095, .88, .12], selo: [.68, .22, .26, 0], nome: [.06, .56, .88, .075], preco: [.06, .64, .88, .11], foto: [.2, .25, .6, .3], ...pe } : { titulo: [.06, .05, .88, .15], selo: [.68, .21, .26, 0], nome: [.06, .58, .88, .1], preco: [.06, .69, .88, .13], foto: [.2, .25, .6, .3], ...pe };
  if (A) return { titulo: [.06, .09, .88, .11], foto: [.1, .212, .8, .325], selo: [.69, .2, .25, 0], nome: [.06, .55, .88, .075], preco: [.08, .635, .84, .112], ...pe };
  return { titulo: [.06, .045, .88, .16], foto: [.1, Q ? .21 : .215, .8, Q ? .36 : .385], selo: [.68, .19, .25, 0], nome: [.06, Q ? .58 : .61, .88, .09], preco: [.08, Q ? .68 : .705, .84, .13], ...pe };
}
const LEGENDA = { faixa: [.1, .845, .8, .12], registro: [.06, .757, .88, .085], post: [.05, .85, .9, .115], quad: [.05, .85, .9, .12] };
const PECAS = ['foto', 'itens', 'titulo', 'selo', 'nome', 'preco', 'botao', 'extra', 'cond', 'loja'];
const ENTRA = { abertura: { loja: .1, titulo: .25, nome: .75, foto: .45 }, produto: { titulo: .1, foto: .3, selo: .95, nome: .7, preco: 1.1, extra: 1.5, loja: 1.6 }, lista: { titulo: .1, itens: .4, loja: 1.4 }, final: { loja: .1, titulo: .45, nome: .8, botao: 1.1, cond: 1.3 } };
const ROTULOS = { comprar: 'Comprar agora', saiba: 'Saiba mais', atendente: 'Fale conosco', loja: 'Ver loja' };
const midiaDe = (c, t) => { const l = c.ms.map((k) => MID.get(k)).filter((m) => m && m.el); return l.length ? l[t == null ? 0 : Math.min(l.length - 1, Math.floor(t / (c.seg / l.length)))] : null; };

function fundo(g, W, H, c, t, C) {
  const m = P.m, T = t || 0, G = g.createLinearGradient(0, 0, W * .3, H); G.addColorStop(0, C[0]); G.addColorStop(1, C[1]); g.fillStyle = G; g.fillRect(0, 0, W, H);
  const M = midiaDe(c, t);
  if (m === 'foto' && M && c.tipo !== 'lista') {
    const src = M.orig && MID.get(M.orig) ? MID.get(M.orig).el : M.el; cobre(g, src, 0, 0, W, H, 1.02 + (t == null ? 0 : T * .012));
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#000000a8'); s.addColorStop(.3, '#00000020'); s.addColorStop(.48, '#00000028'); s.addColorStop(1, '#000000dc'); g.fillStyle = s; g.fillRect(0, 0, W, H); return true;
  }
  g.save();
  if (m === 'oferta') { g.globalAlpha = .13; g.fillStyle = C[3]; const cx = W / 2, cy = H * .42, R = Math.hypot(W, H), a0 = T * .06; for (let i = 0; i < 18; i++) { const a = a0 + i * Math.PI / 9; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a, a + Math.PI / 18); g.fill(); } }
  else if (m === 'feira' && c.tipo !== 'final' && c.tipo !== 'abertura') { const y = H * (P.f === 'registro' ? .195 : P.f === 'faixa' ? .33 : c.tipo === 'lista' ? .16 : .2), n = 14, w = (P.f === 'faixa' ? W * .55 : W) / n; g.fillStyle = C[3]; g.fillRect(0, 0, w * n, y); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? C[4] : C[3]; g.beginPath(); g.ellipse(w * (i + .5), y, w / 2, w * (.42 + .05 * Math.sin(T * 2 + i * .7)), 0, 0, Math.PI); g.fill(); } }
  else if (m === 'feira') { g.globalAlpha = .3; g.fillStyle = C[3]; const w = W / 10; for (let i = -1; i < 24; i++) { g.save(); g.translate(i * w * 1.6 - H * .5 + (T * 26) % (w * 1.6), 0); g.transform(1, 0, -.5, 1, H * .5, 0); g.globalAlpha = .1; g.fillRect(0, 0, w * .8, H); g.restore(); } }
  else if (m === 'cardapio') { g.globalAlpha = .15; g.fillStyle = C[2]; const p = W / 13, d = (T * 12) % (2 * p); for (const y of [0, 1]) for (let i = -2; i < 14; i++) { if ((i + y) % 2) g.fillRect(i * p + d, y * p * .5, p, p * .5); if ((i + y) % 2) g.fillRect(i * p + d, H - (y + 1) * p * .5, p, p * .5); } }
  else if (m === 'novidade') { g.fillStyle = C[3]; g.globalAlpha = .26; g.beginPath(); g.arc(W * (.92 + .02 * Math.sin(T * .8)), H * (.08 + .015 * Math.cos(T * .7)), Math.min(W, H) * .3, 0, 7); g.fill(); g.globalAlpha = .1; g.beginPath(); g.arc(W * (.03 + .03 * Math.cos(T * .5)), H * .88, Math.min(W, H) * .45, 0, 7); g.fill(); }
  else if (m === 'elegante') { g.strokeStyle = C[3]; g.lineWidth = Math.min(W, H) * .003; const b = Math.min(W, H) * .03, e = t == null ? 1 : vaivem(T / 1.1), w = W - 2 * b, h = H - 2 * b; g.setLineDash([(w + h) * 2]); g.lineDashOffset = (1 - e) * (w + h) * 2; g.strokeRect(b, b, w, h); }
  else if (m === 'delicado') { g.globalAlpha = .33; g.fillStyle = '#fff'; [[.05, .05, .26], [.97, .3, .2], [.02, .74, .2], [.9, .95, .28]].forEach(([x, y, r], i) => { g.beginPath(); g.ellipse((x + .012 * Math.sin(T * .7 + i)) * W, (y + .008 * Math.cos(T * .6 + i * 2)) * H, r * W, r * W * .82, x * 3 + T * .05, 0, 7); g.fill(); }); }
  else if (m === 'aviso') { const e = t == null ? 1 : suave(T / .7); g.fillStyle = C[3]; g.fillRect(0, 0, W * e, H * .02); g.fillRect(W * (1 - e), H * .98, W * e, H * .02); }
  g.restore(); return false;
}
function selo(g, w, tx, C, l) { g.fillStyle = C[3]; if (['elegante', 'delicado', 'novidade', 'aviso'].includes(P.m)) { g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, 7); g.fill(); } else { g.beginPath(); for (let i = 0; i < 32; i++) { const r = w / 2 * (i % 2 ? .86 : 1), an = i * Math.PI / 16; g.lineTo(w / 2 + Math.cos(an) * r, w / 2 + Math.sin(an) * r); } g.fill(); } escreve(g, tx, w * .13, w * .2, w * .74, w * .6, l === 'Pacifico' ? 'Manrope' : l, C[4], w * .32); }
function itens(g, w, h, c, t, C, fc) {
  const l = c.itens, n = l.length; if (!n) return; const foto = l.some((i) => i.k && MID.get(i.k)), larg = P.f === 'faixa', u = Math.min(w, h);
  if (!foto) { const hl = Math.min(h / n, u * .19), y0 = (h - hl * n) / 2; l.forEach((it, i) => { const e = t == null ? 1 : suave((t - .4 - i * .16) / .5); if (e <= 0) return; g.save(); g.globalAlpha *= e; g.translate((1 - e) * w * .08, y0 + i * hl); const s = escreve(g, it.nome, w * .02, 0, w * .6, hl, 'Manrope', fc, hl * .36, { al: 'left' }); g.fillStyle = C[3]; rr(g, w * .68, hl * .14, w * .3, hl * .72, hl * .2); g.fill(); preco(g, it.preco, w * .7, hl * .14, w * .26, hl * .72, P.lt, C[4]); g.strokeStyle = fc; g.globalAlpha *= .3; g.lineWidth = u * .003; g.setLineDash([u * .008, u * .012]); g.beginPath(); g.moveTo(w * .02, hl); g.lineTo(w * .98, hl); if (i < n - 1) g.stroke(); g.restore(); void s; }); return; }
  const col = larg ? Math.min(n, 4) : n < 3 ? 1 : 2, lin = Math.ceil(n / col), gp = u * .03, cw = (w - gp * (col - 1)) / col, ch = (h - gp * (lin - 1)) / lin;
  l.forEach((it, i) => { const r = (i / col) | 0, k = i % col, sob = r === lin - 1 && n % col ? (w - (n % col) * cw - (n % col - 1) * gp) / 2 : 0, e = t == null ? 1 : mola((t - .35 - i * .22) / .75); if (e <= 0) return; g.save(); g.translate(sob + k * (cw + gp) + cw / 2, r * (ch + gp) + ch / 2); g.scale(e, e); g.translate(-cw / 2, -ch / 2); g.save(); g.shadowColor = '#00000038'; g.shadowBlur = u * .025; g.shadowOffsetY = u * .008; g.fillStyle = '#ffffff'; rr(g, 0, 0, cw, ch, u * .035); g.fill(); g.restore(); const m = it.k && MID.get(it.k), deit = cw > ch * 1.5, p = u * .018, fw = deit ? cw * .42 : cw - 2 * p, fh = deit ? ch - 2 * p : ch * .56; if (m && m.el) { if (m.recorte) cabe(g, m, p, p, fw, fh, 0); else { g.save(); rr(g, p, p, fw, fh, u * .025); g.clip(); cobre(g, m.el, p, p, fw, fh); g.restore(); } } const tx = deit ? fw + p * 2.5 : p * 1.5, tw = cw - tx - p * 1.5, ty = deit ? p : fh + p * 1.4, th = deit ? ch - 2 * p : ch - ty - p; escreve(g, it.nome, tx, ty, tw, th * .46, 'Manrope', '#17122b', u * .048); g.fillStyle = C[3]; rr(g, tx, ty + th * .5, tw, th * .48, u * .02); g.fill(); preco(g, it.preco, tx + tw * .05, ty + th * .5, tw * .9, th * .48, P.lt, C[4]); g.restore(); });
}
function marca(g, w, h, fc, grande) {
  const lg = P.logo && MID.get(P.logo), nome = P.loja || ''; g.save();
  if (grande) { const s = lg ? Math.min(w, h * .66) : 0; if (lg) { g.save(); g.shadowColor = '#00000040'; g.shadowBlur = s * .08; g.beginPath(); g.arc(w / 2, s / 2, s / 2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore(); g.save(); g.beginPath(); g.arc(w / 2, s / 2, s / 2 - s * .02, 0, 7); g.clip(); cobre(g, lg.el, w / 2 - s / 2, 0, s, s); g.restore(); } escreve(g, nome, -w * .15, s + (lg ? h * .06 : 0), w * 1.3, h - s - (lg ? h * .06 : 0), P.lt, fc, lg ? h * .2 : h * .42); }
  else { const s = Math.min(h, w * .13); fonte(g, 'Manrope', s * .5); const mw = w - (lg ? s * 1.25 : 0), tw = Math.min(mw, g.measureText(nome).width); let q = (w - tw - (lg ? s * (nome ? 1.25 : 1) : 0)) / 2; if (lg) { g.save(); g.beginPath(); g.arc(q + s / 2, h / 2, s / 2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip(); cobre(g, lg.el, q, h / 2 - s / 2, s, s); g.restore(); q += s * 1.25; } g.fillStyle = fc; g.textAlign = 'left'; g.textBaseline = 'middle'; fonte(g, 'Manrope', s * .5); g.fillText(nome, q, h / 2, mw); }
  g.restore();
}
const condDe = () => [P.cond, P.alcool ? 'Beba com moderação. Venda proibida para menores de 18 anos.' : ''].filter(Boolean).join(' ');

// Uma cena. t: segundos dentro dela (null = parada, com tudo no lugar). Devolve onde cada peça ficou.
function desenhaCena(g, W, H, c, t = null, { sel = null, dica = false } = {}) {
  const C = cores(), x = c.tx, L = lugares(c, P.f), E = ENTRA[c.tipo], cx = {}; g.save(); g.globalAlpha = 1; const cheia = fundo(g, W, H, c, t, C), fc = cheia ? '#ffffff' : C[2], u = Math.min(W, H), dest = cheia || contraste(C[3], C[0]) < 3 ? fc : C[3], Mi = midiaDe(c, t), som = t == null ? 99 : t;
  for (const k of PECAS) {
    if (!L[k] || (P.leg.on && c.tipo !== 'final' && (k === 'extra' || (k === 'loja' && c.tipo !== 'abertura')))) continue;
    let [a, b, w, h] = L[k]; a *= W; b *= H; w *= k === 'selo' ? u : W; h = k === 'selo' ? w : h * H; if (k === 'selo') a = Math.min(a, W - w - u * .03);
    const j = c.aj[P.f + k] || [0, 0, 1], X = a + j[0] * W, Y = b + j[1] * H, cond = k === 'cond' ? condDe() : '';
    const vazio = k === 'foto' ? cheia || !Mi : k === 'preco' ? !x.por && !x.de : k === 'loja' ? !P.loja && !P.logo : k === 'itens' ? !c.itens.length : k === 'botao' ? !ROTULOS[P.botao] : k === 'cond' ? !cond : !x[k];
    if (vazio) { if (dica && ((k === 'foto' && !cheia) || k === 'itens')) { g.save(); g.setLineDash([14, 12]); g.lineWidth = 4; g.strokeStyle = fc; g.globalAlpha = .55; rr(g, X, Y, w, h, 30); g.stroke(); g.restore(); escreve(g, k === 'itens' ? 'Escolha os produtos da loja' : 'Escolha um produto ou ponha uma foto', X + w * .12, Y, w * .76, h, 'Manrope', fc, u * .042); cx[k] = [X, Y, w, h]; } continue; }
    const pt = som - E[k]; if (pt <= 0) continue; const e = suave(pt / .6);
    g.save(); g.translate(X + w / 2, Y + h / 2); let z = j[2];
    if (t != null) { if (k === 'foto' || k === 'preco' || k === 'selo' || k === 'botao') { z *= Math.max(.01, mola(pt / .8)); g.globalAlpha = Math.min(1, e * 1.6); } else if (k === 'extra' || k === 'cond' || k === 'loja') { g.globalAlpha = Math.min(1, e * 1.4); g.translate(0, (1 - e) * H * .03); } if (k === 'preco' && pt > 1.6) z *= 1 + .04 * Math.max(0, Math.sin((pt - 1.6) * 2.6)) ** 8; if (k === 'botao' && pt > 1) z *= 1 + .035 * Math.max(0, Math.sin((pt - 1) * 4)) ** 3; if (k === 'foto') { z *= 1 + .012 * Math.sin(t * 1.2); g.translate(0, H * .004 * Math.sin(t * 1.6)); } }
    g.scale(z, z); if (k === 'selo') g.rotate(-.13 + (t == null ? 0 : .05 * Math.sin(t * 2.2))); g.translate(-w / 2, -h / 2);
    const up = (s) => (MAIUS[P.lt] ? s.toUpperCase() : s), tam = P.lt === 'Manrope' ? .115 : .165;
    if (k === 'foto') cabe(g, Mi, 0, 0, w, h, u * .04, 1 + (t == null ? 0 : t * .008));
    else if (k === 'titulo') { const faixaF = P.m === 'feira' && (c.tipo === 'produto' || c.tipo === 'lista'); if (cheia) { g.shadowColor = '#000000a0'; g.shadowBlur = 18; } escreve(g, up(x.titulo), 0, 0, w, h * (faixaF ? .95 : 1), P.lt, faixaF ? C[4] : ['aviso', 'elegante', 'delicado'].includes(P.m) || c.tipo === 'abertura' ? dest : fc, u * tam * (c.tipo === 'abertura' ? 1.35 : 1), { pt }); }
    else if (k === 'nome') escreve(g, x.nome, 0, 0, w, h, 'Manrope', fc, u * (c.tipo === 'final' ? .052 : .064), { pt });
    else if (k === 'extra') escreve(g, x.extra, 0, 0, w, h, 'Manrope', fc, u * .037);
    else if (k === 'cond') escreve(g, cond, 0, 0, w, h, 'Manrope', fc, u * .027);
    else if (k === 'selo') selo(g, w, x.selo, C, P.lt);
    else if (k === 'loja') marca(g, w, h, fc, c.tipo === 'final');
    else if (k === 'itens') itens(g, w, h, c, t, C, fc);
    else if (k === 'botao') { g.save(); g.shadowColor = '#00000040'; g.shadowBlur = u * .02; g.shadowOffsetY = u * .006; g.fillStyle = C[3]; rr(g, 0, 0, w, h, h); g.fill(); g.restore(); escreve(g, ROTULOS[P.botao], w * .08, 0, w * .84, h, 'Manrope', C[4], h * .46); }
    else if (k === 'preco') { let hp = h, y0 = 0; if (x.de) { hp = h * .74; y0 = h * .26; fonte(g, 'Manrope', h * .19); const s = `de ${pr(x.de)}`, q = g.measureText(s).width, d = g.measureText('de ').width; g.fillStyle = fc; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h * .11); g.strokeStyle = fc; g.lineWidth = h * .02; g.beginPath(); g.moveTo(w / 2 - q / 2 + d, h * .115); g.lineTo(w / 2 - q / 2 + d + (q - d) * suave((pt - .5) / .4), h * .115); g.stroke(); } if (x.por) { g.fillStyle = C[3]; rr(g, 0, y0, w, hp, hp * .22); g.fill(); if (t != null) { const br = (pt - 1.1) / .7; if (br > 0 && br < 1) { g.save(); rr(g, 0, y0, w, hp, hp * .22); g.clip(); const G = g.createLinearGradient(w * (br * 1.5 - .4), 0, w * (br * 1.5 - .1), hp * .4); G.addColorStop(0, '#ffffff00'); G.addColorStop(.5, '#ffffffb0'); G.addColorStop(1, '#ffffff00'); g.fillStyle = G; g.fillRect(0, y0, w, hp); g.restore(); } } preco(g, x.por, w * .05, y0, w * .9, hp, P.lt, C[4]); } }
    g.restore(); cx[k] = [X + w / 2 - w * j[2] / 2, Y + h / 2 - h * j[2] / 2, w * j[2], h * j[2]];
    if (sel === k && t == null) { g.save(); g.strokeStyle = '#7b5cf6'; g.lineWidth = 5; g.setLineDash([16, 10]); g.strokeRect(...cx[k]); g.restore(); }
  }
  g.restore(); return cx;
}

// ───── a propaganda inteira no tempo ─────
const total = () => (P.modo === 'radio' ? P.dur : P.cenas.reduce((a, c) => a + c.seg, 0));
const inicioDe = (i) => P.cenas.slice(0, i).reduce((a, c) => a + c.seg, 0);
function cenaEm(T) { let a = 0; for (let i = 0; i < P.cenas.length; i++) { const s = P.cenas[i].seg; if (T < a + s || i === P.cenas.length - 1) return [i, T - a]; a += s; } return [0, 0]; }
const folha = [0, 1].map(() => document.createElement('canvas'));
function quadro(g, W, H, T) {
  const [i, t] = cenaEm(T), c = P.cenas[i], tr = i ? c.troca || 'fade' : 'corte', d = Math.min(PT[tr] || 0, c.seg * .4);
  if (!d || t >= d) { desenhaCena(g, W, H, c, t); }
  else {
    const [A, B] = folha; for (const f of folha) if (f.width !== W || f.height !== H) { f.width = W; f.height = H; } const a = P.cenas[i - 1]; desenhaCena(A.getContext('2d'), W, H, a, a.seg + t); desenhaCena(B.getContext('2d'), W, H, c, t); const e = vaivem(t / d); g.save();
    if (tr === 'fade') { g.drawImage(A, 0, 0); g.globalAlpha = e; g.drawImage(B, 0, 0); }
    else if (tr === 'desliza') { g.drawImage(A, -e * W, 0); g.drawImage(B, (1 - e) * W, 0); }
    else if (tr === 'zoom') { const z = 1 + e * .5; g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.drawImage(A, -W / 2, -H / 2); g.restore(); g.globalAlpha = suave((t / d - .3) / .7); const y = 1.25 - .25 * e; g.translate(W / 2, H / 2); g.scale(y, y); g.drawImage(B, -W / 2, -H / 2); }
    else if (tr === 'cortina') { g.drawImage(A, 0, 0); g.beginPath(); g.arc(W / 2, H / 2, Math.max(.1, e * Math.hypot(W, H) / 2), 0, 7); g.clip(); g.drawImage(B, 0, 0); }
    else { const C = cores(), p = t / d, w = W * 1.25, q = (o) => -w + vaivem((p - o) / .86) * (W + w); g.drawImage(A, 0, 0); g.save(); g.beginPath(); g.rect(0, 0, Math.max(0, q(.07) + w * .5), H); g.clip(); g.drawImage(B, 0, 0); g.restore(); g.fillStyle = C[3]; const f = (x0, l, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(x0 + W * .12, 0); g.lineTo(x0 + l + W * .12, 0); g.lineTo(x0 + l, H); g.lineTo(x0, H); g.fill(); }; f(q(.07) + w * .3, w * .42, C[3]); f(q(.07) + w * .56, w * .16, C[1]); }
    g.restore();
  }
  legendaEm(g, W, H, T);
}
// Legenda do que é falado: a palavra de agora fica na cor de destaque.
function legendaEm(g, W, H, T) {
  if (!P.leg.on) return; const l = legendas().find((q) => T >= q.a && T < q.b); if (!l) return; let [x, y, w, h] = LEGENDA[P.f]; x *= W; y *= H; w *= W; h *= H; const u = Math.min(W, H); let s = u * .056, ls; for (; s > 14; s *= .95) { fonte(g, 'Manrope', s); ls = linhas(g, l.t, w * .92); if (ls.length * s * 1.22 <= h * .92) break; }
  const H2 = ls.length * s * 1.22, mw = Math.max(...ls.map((q) => g.measureText(q).width)), e = suave((T - l.a) / .16); g.save(); g.globalAlpha = e; g.fillStyle = '#120e22d9'; rr(g, x + w / 2 - mw / 2 - s * .45, y + h / 2 - H2 / 2 - s * .18, mw + s * .9, H2 + s * .36, s * .4); g.fill(); g.textAlign = 'left'; g.textBaseline = 'middle';
  const ps = l.t.split(/\s+/), tot = ps.reduce((a, p) => a + p.length + 1, 0), at = (T - l.a) / (l.b - l.a) * tot; let n = 0; ls.forEach((q, i) => { let px = x + w / 2 - g.measureText(q).width / 2; const py = y + h / 2 - H2 / 2 + (i + .5) * s * 1.22; for (const p of q.split(' ')) { g.fillStyle = at >= n && at < n + p.length + 1 ? '#ffd84a' : '#ffffff'; g.fillText(p, px, py); px += g.measureText(p + ' ').width; n += p.length + 1; } }); g.restore();
}
