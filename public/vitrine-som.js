// Estúdio Vitrine, a parte do som: locução tratada, música que abaixa sozinha quando alguém fala, efeitos e volume final.
// Usa os mesmos canais do Estúdio Leão (estudio-motor.js). O que se ouve na prévia é o mesmo som do arquivo final.
'use strict';
const TX9 = 48000, db2g = (d) => 10 ** (d / 20);
// Locução: tira o grave que embola, realça a clareza, doma o "s" e segura o volume, como em comercial de rádio.
const FX_VOZ = (barulho) => ({ hp: 85, eq: [{ f: 160, g: 1.2, q: .7 }, { f: 320, g: -2.8, q: 1 }, { f: 3400, g: 2.8, q: .8 }, { f: 9500, g: 2.2, q: .7 }], gate: { on: true, th: barulho ? -36 : -46, fundo: barulho ? .04 : .12 }, dess: 45, comp: { on: true, th: -26, ra: 4, at: 5, re: 110, mk: 5 }, calor: 14, rev: 0, eco: 0 });
const M_FINAL = { hp: 28, eq: [{ f: 100, g: 0, q: .7 }, { f: 400, g: 0, q: 1 }, { f: 2800, g: 0, q: 1 }, { f: 9000, g: .8, q: .7 }], cola: 22, multi: 12, larg: 104, alvo: -14 };
const pico = (b) => { let p = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const x of b.getChannelData(c)) if (Math.abs(x) > p) p = Math.abs(x); return p; };
const fora = (seg, ch = 2) => new OfflineAudioContext(ch, Math.max(1, Math.ceil(seg * TX9)), TX9);

// Onde tem fala: volume a cada 10 ms, comparado com o fundo da própria gravação.
function vozAtiva(b) {
  const d = b.getChannelData(0), n = Math.round(b.sampleRate * .01), N = Math.floor(d.length / n), e = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let k = i * n; k < (i + 1) * n; k++) s += d[k] * d[k]; e[i] = 10 * Math.log10(s / n + 1e-10); }
  const o = [...e].sort((a, q) => a - q), chao = o[Math.floor(N * .1)] ?? -90, alto = o[Math.floor(N * .92)] ?? -90, lim9 = Math.max(chao + (alto - chao) * .35, alto - 32, -62), v = new Uint8Array(N); let q = 0;
  for (let i = 0; i < N; i++) { if (e[i] > lim9) q = 12; if (q > 0) { v[i] = 1; q--; } } for (let i = N - 1, r = 0; i >= 0; i--) { if (e[i] > lim9) r = 5; if (r > 0) { v[i] = 1; r--; } }
  return { v, forte: alto, chao };
}
// Corta o silêncio do começo e do fim da gravação.
function apara(b) { const { v } = vozAtiva(b), a = v.indexOf(1), z = v.lastIndexOf(1); if (a < 0) return b; const n = Math.round(b.sampleRate * .01), i0 = Math.max(0, a * n - n * 4), i1 = Math.min(b.length, (z + 1) * n + n * 12), o = new AudioBuffer({ length: i1 - i0, numberOfChannels: 1, sampleRate: b.sampleRate }), d = o.getChannelData(0), chs = b.numberOfChannels; for (let c = 0; c < chs; c++) { const x = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] += x[i0 + i] / chs; } const f = Math.min(d.length >> 1, Math.round(b.sampleRate * .008)); for (let i = 0; i < f; i++) { d[i] *= i / f; d[d.length - 1 - i] *= i / f; } return o; }

// ───── músicas prontas, feitas no tamanho exato da propaganda (a batida final cai no último segundo) ─────
const MUS = { animada: ['Animada', 122, [0, 7, 9, 5], 1], festa: ['Festa', 128, [9, 5, 0, 7], 2], moderna: ['Moderna', 100, [9, 5, 7, 4], 5], elegante: ['Elegante', 92, [9, 2, 7, 0], 4], calma: ['Calma', 80, [0, 5, 9, 7], 0], vaneira: ['Gaúcha', 118, [0, 0, 7, 7], 3] };
function compoe(cx, dst, k, seg) {
  const [, bpm0, ac, es] = MUS[k], fim = Math.max(1, seg - 1.5), bat = Math.max(4, Math.round(fim * bpm0 / 60 / 2) * 2), b = fim / bat, f = (n) => 261.63 * 2 ** (n / 12), men = new Set([2, 4, 9]);
  const g = cx.createGain(), ec = cx.createConvolver(), eg = cx.createGain(), rb = cx.createBuffer(1, cx.sampleRate, cx.sampleRate), rd = rb.getChannelData(0); let sm = 7; const alea = () => ((sm = (sm * 16807) % 2147483647) / 2147483647) * 2 - 1; for (let i = 0; i < rd.length; i++) rd[i] = alea(); g.gain.value = .5; ec.normalize = false; ec.buffer = ambiente9(cx, 'sala', 120, 12); eg.gain.value = .35; g.connect(dst); eg.connect(ec).connect(dst);
  const liga = (n, p, r) => { const q = cx.createStereoPanner(); q.pan.value = p; n.connect(q); q.connect(g); if (r) { const x = cx.createGain(); x.gain.value = r; q.connect(x).connect(eg); } };
  const nota = (t, n, d, v, tp, fc = 4000, p = 0, r = .3, at = .008) => { const o = cx.createOscillator(), q = cx.createGain(), l = cx.createBiquadFilter(); l.frequency.setValueAtTime(fc * 1.5, t); l.frequency.exponentialRampToValueAtTime(fc * .6, t + d); o.type = tp; o.frequency.value = f(n); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v, t + at); q.gain.setTargetAtTime(0, t + d * .55, d * .16); o.connect(l).connect(q); liga(q, p, r); o.start(t); o.stop(t + d * 1.6); };
  const acorde = (t, l, d, v, fc) => l.forEach((n, i) => { for (const s of [-1, 1]) nota(t, n + s * .06, d, v, 'sawtooth', fc, s * (.35 + i * .12), .5, .01); });
  const rui = (t, d, v, tp, fr, q = .7, p = 0, r = .1) => { const s = cx.createBufferSource(), e = cx.createGain(), l = cx.createBiquadFilter(); s.buffer = rb; l.type = tp; l.frequency.value = fr; l.Q.value = q; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(l).connect(e); liga(e, p, r); s.start(t, (t * 7.3) % .5); s.stop(t + d); };
  const bum = (t, v = .85) => { const o = cx.createOscillator(), q = cx.createGain(); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(48, t + .09); q.gain.setValueAtTime(v, t); q.gain.setTargetAtTime(0, t + .09, .07); o.connect(q); liga(q, 0, 0); o.start(t); o.stop(t + .5); rui(t, .012, v * .35, 'lowpass', 3500, .7, 0, 0); };
  const caixa = (t, v = .5) => { nota(t, -5, .11, v * .5, 'triangle', 1500, 0, .2, .001); rui(t, .17, v, 'highpass', 1700, .6, 0, .35); }, palma = (t, v = .4) => { for (const d of [0, .011, .022]) rui(t + d, d === .022 ? .16 : .02, v, 'bandpass', 1500, 1.2, .1, .4); }, prato = (t, d = .045, v = .14) => rui(t, d, v, 'highpass', 8200, .7, .28, 0);
  for (let q = 0; q < bat * 2; q++) {
    const t = q * b / 2, i = q % 8, c = Math.floor(q / 8), r = ac[c % 4], me = men.has(r), tr = [0, me ? 3 : 4, 7], ult = q >= bat * 2 - 4, abre = c === 0 && bat > 12;
    if (es === 1) { if (i % 2) acorde(t, tr.map((x) => r + x), b * .4, .05, 3200); if (!abre) { if (i % 2 === 0) bum(t, i % 4 ? .6 : .85); if (i === 2 || i === 6) palma(t); prato(t, .04, i % 2 ? .16 : .08); } nota(t, r - 24, b * .42, .34, 'triangle', 900, 0, 0); nota(t, r + 12 + [0, 4, 7, 12, 7, 4, 7, 2][i] - (me && [1, 5].includes(i) ? 1 : 0), b * .5, .09, 'square', 2800, i % 2 ? .3 : -.3, .6); }
    else if (es === 2) { if (i % 2 === 0) bum(t, .9); else { prato(t, .12, .16); nota(t, r - 24, b * .4, .36, 'sawtooth', 620, 0, 0); } if (i === 2 || i === 6) palma(t, .42); if (!abre || i % 2) acorde(t + (i % 2 ? 0 : b * .001), tr.map((x) => r + x), b * .34, i % 2 ? .06 : .025, 2600); if (c % 2) nota(t + b * .25, r + 12 + tr[q % 3], b * .3, .07, 'square', 3200, q % 2 ? .4 : -.4, .7); }
    else if (es === 5) { if (i === 0 || i === 3 || i === 5) bum(t, i ? .7 : .95); if (i === 2 || i === 6) caixa(t, .5); prato(t, .03, .13); if (i % 2) prato(t + b * .25, .03, .08); nota(t, r - 24 + (i === 7 ? 12 : 0), b * .5, i % 2 ? .18 : .36, 'triangle', 700, 0, 0); if (i === 0 || i === 3) acorde(t, tr.map((x) => r + x), b * 1.1, .045, 1900); if ([1, 4, 6].includes(i)) nota(t, r + 12 + tr[(q * 2) % 3], b * .7, .085, 'triangle', 3600, .25, .9); }
    else if (es === 3) { if ([0, 3, 4, 7].includes(i)) bum(t, i % 4 ? .55 : .8); if (i % 4 === 2) caixa(t, .42); prato(t, .035, i % 2 ? .13 : .08); if (i % 2) acorde(t, tr.map((x) => r + x), b * .3, .045, 2300); if (i % 4 === 0) nota(t, r - 24 + (i === 4 ? 7 : 0), b * .8, .38, 'triangle', 800, 0, 0); for (const s of [-1, 1]) nota(t, r + 12 + [0, 2, 4, 7, 4, 2, 0, -5][i] + s * .08, b * .46, .055, 'sawtooth', 2500, s * .2, .4, .02); }
    else if (es === 4) { if (i % 4 === 0) { nota(t, r - 24, b * 1.8, .3, 'sine', 900, 0, 0); tr.concat(me ? 10 : 11).forEach((x, j) => nota(t, r + x, b * 1.9, .07, 'triangle', 2200, (j - 1.5) * .22, .7, .015)); } if (i % 4 === 3 || i === 6) nota(t, r + 12 + tr[q % 3], b, .085, 'sine', 5000, .3, 1); prato(t, .03, i % 2 ? .08 : .03); if (i === 0 || i === 5) bum(t, .5); if (i === 4) rui(t, .12, .16, 'bandpass', 2400, 1.4, .1, .3); }
    else { nota(t, r + [0, 7, 12, tr[1] + 12, 7, 12, tr[1] + 12, 7][i], b * 1.3, .15, 'triangle', 2600, (i % 3 - 1) * .3, .9); if (i === 0) { tr.forEach((x, j) => nota(t, r + x, b * 4, .05, 'sine', 3000, (j - 1) * .4, 1, .25)); nota(t, r - 24, b * 3.4, .3, 'sine', 900, 0, 0); } if (c > 1 && i % 4 === 0) bum(t, .35); }
    if (ult && es) caixa(t + b * .25, .18);
  }
  // última batida: acorde aberto, prato e grave, sumindo até o fim exato
  const r = ac[0]; bum(fim, .95); rui(fim, 1.3, .22, 'highpass', 5200, .6, 0, .3); acorde(fim, [r, r + (men.has(r) ? 3 : 4), r + 7, r + 12], 1.35, .06, 3000); nota(fim, r - 24, 1.3, .4, 'triangle', 800, 0, 0);
}
// Trecho mais animado da música: maior volume médio no tamanho da propaganda, começando numa batida forte.
function melhorParte(b, seg) { const d = b.getChannelData(0), n = Math.round(b.sampleRate * .05), N = Math.floor(d.length / n), e = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let k = i * n; k < (i + 1) * n; k += 4) s += d[k] * d[k]; e[i] = Math.sqrt(s / n * 4); } const w = Math.min(N, Math.round(seg / .05)); if (N <= w) return 0; let s = 0, m = -1, a = 0; for (let i = 0; i < N; i++) { s += e[i]; if (i >= w) s -= e[i - w]; if (i >= w - 1 && s > m) { m = s; a = i - w + 1; } } let q = a, x = -1; for (let i = Math.max(1, a - 20); i < Math.min(N - w, a + 21); i++) if (e[i] - e[i - 1] > x) { x = e[i] - e[i - 1]; q = i; } const alvo = Math.max(0, q * n - Math.round(n * .3)); return alvo / b.sampleRate; }

// ───── locução tratada (fica guardada enquanto a gravação for a mesma) ─────
let vozP = { ch: null, b: null };
async function vozPronta() {
  const v = P.som.voz, m = v.k && MID.get(v.k); if (!m || !m.buf) return null; const ch = v.k + (v.barulho ? 1 : 0); if (vozP.ch === ch) return vozP.b;
  const o = m.buf, l0 = lufs(o), cx = fora(o.duration + .15), s = cx.createBufferSource(), g = cx.createGain(); await trabalhos9(cx); const n = new AudioWorkletNode(cx, 'canal9', { outputChannelCount: [2], processorOptions: { fx: FX_VOZ(v.barulho) } }); s.buffer = o; g.gain.value = db2g(lim(-20 - l0, -24, 34)); s.connect(g).connect(n).connect(cx.destination); s.start(); const b = await cx.startRendering(), k = db2g(lim(-16 - lufs(b), -20, 20)); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } limita(b, db2g(-3)); vozP = { ch, b }; return b;
}
// Curva da música: desce 11 dB pouco antes da fala e volta devagar.
function curva(vz, ini, seg, prof) { const N = Math.ceil(seg * 100) + 1, a = new Float32Array(N), { v } = vozAtiva(vz), o = Math.round(ini * 100); for (let i = 0; i < v.length; i++) if (v[i]) for (let k = -12; k < 32; k++) { const j = i + o + k; if (j >= 0 && j < N) a[j] = 1; } const c = new Float32Array(N); let g = 0; for (let i = 0; i < N; i++) { g += (a[i] - g) * (a[i] > g ? .16 : .028); c[i] = db2g(-prof * g); } return c; }
let mixG = { ch: null, b: null, px: null };
const chaveSom = () => JSON.stringify([total(), P.modo, P.som, P.cenas.map((c) => [c.seg, c.troca, c.somv ? c.ms : 0])]);
async function mistura() {
  const ch = chaveSom(); if (mixG.ch === ch && mixG.px) return mixG.px; const px = fazMix(); mixG = { ch, px }; px.catch(() => { if (mixG.px === px) mixG = {}; }); return px;
}
async function fazMix() {
  const seg = total(), S = P.som, vz = await vozPronta(), cx = fora(seg), M = cx.createGain(); await trabalhos9(cx);
  const me = new AudioWorkletNode(cx, 'mestre9', { outputChannelCount: [2], processorOptions: { m: M_FINAL, lim: false } }); M.connect(me).connect(cx.destination); let tem = false;
  const abaixa = cx.createGain(); abaixa.connect(M); if (vz) { const c = curva(vz, S.voz.ini, seg, 11); abaixa.gain.setValueCurveAtTime(c, 0, seg); }
  // música
  let mb = null, ini = 0; if (S.mus.tipo === 'pronta' && MUS[S.mus.estilo]) { const c2 = fora(seg); compoe(c2, c2.destination, S.mus.estilo, seg); mb = await c2.startRendering(); } else if (['acervo', 'arq'].includes(S.mus.tipo)) { const m = MID.get(S.mus.k); if (m && m.buf) { mb = m.buf; ini = S.mus.ini || 0; } }
  if (mb) { tem = true; const s = cx.createBufferSource(), g = cx.createGain(), l = lufs(trecho(mb, ini, seg)), base = db2g(lim((vz ? -20 : -15) - l, -24, 24) + (S.mus.vol || 0)); s.buffer = mb; s.loop = mb.duration - ini < seg; const real = S.mus.tipo !== 'pronta', f = Math.min(1.8, seg * .2); g.gain.setValueAtTime(real && ini > .1 ? 0 : base, 0); if (real && ini > .1) g.gain.linearRampToValueAtTime(base, .06); if (real) { g.gain.setValueAtTime(base, seg - f); g.gain.setTargetAtTime(0, seg - f, f / 4); g.gain.setValueAtTime(0, seg - .005); } s.connect(g).connect(abaixa); s.start(0, ini); }
  if (vz) { tem = true; const s = cx.createBufferSource(), g = cx.createGain(); s.buffer = vz; g.gain.value = db2g(S.voz.vol || 0); s.connect(g).connect(M); s.start(S.voz.ini); }
  if (P.modo !== 'radio') { let t = 0; P.cenas.forEach((c, i) => { if (i && S.efeitos && c.troca !== 'corte') { tem = true; chiado(cx, abaixa, t, PT[c.troca] || .5); } const m = c.somv && c.ms.map((k) => MID.get(k)).find((q) => q && q.buf); if (m) { tem = true; const s = cx.createBufferSource(), g = cx.createGain(); s.buffer = m.buf; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.8, t + .05); g.gain.setValueAtTime(.8, t + c.seg - .15); g.gain.linearRampToValueAtTime(0, t + c.seg); s.connect(g).connect(abaixa); s.start(t); s.stop(t + c.seg); } t += c.seg; }); }
  const b = await cx.startRendering(); if (!tem) return Object.assign(b, { mudo: true }); const vezes = (g) => { for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= g; } }, antes = lufs(b); if (antes <= -69) return Object.assign(b, { mudo: true });
  const teto = db2g(-1); vezes(db2g(lim(M_FINAL.alvo - antes, -24, 30))); limita(b, teto); let l = lufs(b); for (let i = 0; i < 4 && l < M_FINAL.alvo - .25; i++) { vezes(db2g(Math.min(3, M_FINAL.alvo - l))); limita(b, teto); l = lufs(b); } return Object.assign(b, { lufs: l });
}
function trecho(b, ini, seg) { const a = Math.min(b.length - 1, Math.round(ini * b.sampleRate)), n = Math.max(1, Math.min(b.length - a, Math.round(seg * b.sampleRate))), o = new AudioBuffer({ length: n, numberOfChannels: Math.min(2, b.numberOfChannels), sampleRate: b.sampleRate }); for (let c = 0; c < o.numberOfChannels; c++) o.copyToChannel(b.getChannelData(c).subarray(a, a + n), c); return o; }
// "Vuup" curto na troca de cena.
function chiado(cx, dst, t, d) { const n = Math.ceil(cx.sampleRate * (d + .25)), b = cx.createBuffer(2, n, cx.sampleRate), s = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; } const a = Math.max(0, t - .1); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(350, a); f.frequency.exponentialRampToValueAtTime(4200, a + d * .75); f.frequency.exponentialRampToValueAtTime(900, a + d + .2); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.16, a + d * .6); g.gain.linearRampToValueAtTime(0, a + d + .2); s.buffer = b; s.connect(f).connect(g).connect(dst); s.start(a); }

// ───── legendas: o texto escrito, colocado no tempo da fala gravada ─────
let legG = { ch: null, l: [] };
function legendas() {
  const v = P.som.voz, m = v.k && MID.get(v.k), txt = (P.fala || '').trim(), ch = [txt, v.k, m && !!m.buf, v.ini].join('|'); if (legG.ch === ch) return legG.l; legG = { ch, l: [] }; if (!txt || !m || !m.buf) return legG.l;
  const p = []; for (const fr of txt.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*/g) || []) { let l = ''; for (const w of fr.trim().split(' ')) { if (l && ((l + ' ' + w).length > 34 || (/[,;:]$/.test(l) && l.length > 14))) { p.push(l); l = w; } else l = l ? l + ' ' + w : w; } if (l) { if (p.length && l.length < 7 && !/[.!?…]$/.test(p[p.length - 1])) p[p.length - 1] += ' ' + l; else p.push(l); } }
  const { v: at } = vozAtiva(m.buf), falado = []; for (let i = 0; i < at.length; i++) if (at[i]) falado.push(i / 100); if (!falado.length) return legG.l; const tot = p.reduce((a, q) => a + q.length + 2, 0); let n = 0; const em = (q) => falado[Math.min(falado.length - 1, Math.floor(q / tot * falado.length))]; legG.l = p.map((t) => { const a = em(n); n += t.length + 2; return { a: v.ini + a, b: v.ini + em(n - .01) + .06, t }; }); legG.l.forEach((q, i) => { const s = legG.l[i + 1]; if (s && s.a - q.b < .5) q.b = s.a; else q.b += .25; }); return legG.l;
}
// Tempo de leitura em voz alta: ritmo de locutor (2,7 palavras por segundo) mais a respiração entre frases.
const tempoFala = (t) => { t = String(t || '').trim(); if (!t) return 0; const lido = t.replace(/R\$\s?(\d[\d.]*),(\d\d)/g, (_, a, b) => a + ' reais' + (b === '00' ? '' : ' e ' + b)).replace(/(\d+)/g, (n) => (n.length > 2 ? n + ' e e' : n)); return lido.split(/\s+/).length / 2.7 + (t.match(/[.!?…]/g) || []).length * .22; };
