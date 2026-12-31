// Voz da equipe e live, de dentro do próprio jogo.
// Voz: vai direto de um aparelho para o outro. O servidor só diz quem está na conversa e passa os recados
//   de ligação pela conexão ao vivo ({ t: 'voz' } e { t: 'vz' }), só entre pessoas da mesma equipe.
// Live: sai só a imagem e o som do jogo (nunca a tela do celular) e, se a pessoa quiser, o microfone dela.
//   A voz dos amigos não entra na live. Quem abre e encerra a live na conta é o Realyz (Jogos.js).
import { avisa, guarda } from './leve.js'; import { saidaSom, contextoSom, abafa, emConversa } from './som.js'; import { manda, N } from './rede.js'; import { limpa, podeLimpa } from './ruido.js'; export { limpaOn, poeLimpa } from './ruido.js';
// com a limpeza, o microfone vem sem o ganho automático: ele aumentaria o barulho do fundo quando a pessoa se cala
const micro = (cru) => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: !cru, channelCount: 1, sampleRate: 48000 }, video: false });
export const podeVoz = () => !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const semMic = (e) => new Error(e && /NotFound/.test(e.name) ? 'Não encontrei um microfone neste aparelho.' : 'O microfone não foi liberado. Permita o microfone para o Realyz e tente de novo.');
// ───── voz ─────
export const V = { on: false, mudo: false, gente: new Set, falando: new Set, mudou: () => {} };
let mic = null, lp9 = null, vez9 = 0, ice = [], pcs = new Map, medidor = 0;
const escuta = (st) => { const ac = contextoSom(); if (!ac) return null; try { const a = ac.createAnalyser(); a.fftSize = 2048; ac.createMediaStreamSource(st).connect(a); const b = new Uint8Array(2048); let ate = 0; return () => { a.getByteTimeDomainData(b); let m = 0; for (const x of b) m = Math.max(m, Math.abs(x - 128)); if (m > 9) ate = performance.now() + 450; return performance.now() < ate; }; } catch (e) { return null; } };
// ───── voz tratada: tira o ronco, deixa a fala clara, iguala quem fala baixo com quem fala alto e aumenta o volume ─────
// volume da voz: uma barra para todos (0 a 100) e uma para cada aliado (0 a 150), guardadas pelo nome do herói
let vol = guarda.ler('voz_vol9', null), cada = guarda.ler('voz_cada', null); if (!Number.isFinite(vol)) vol = [37, 60, 100][guarda.ler('voz_vol', 1)] || 60; if (!cada || typeof cada !== 'object' || Array.isArray(cada)) cada = {};
const lim = (v, m) => Math.max(0, Math.min(m, Math.round(+v) || 0)), nomeV = (id) => { const p = N.g && N.g.membros.find((q) => q.id === id); return p ? 'n:' + p.nome : ''; }, ganhoV = (id) => so9 !== null && id !== so9 ? 0 : vol / 100 * 5 * (cada[nomeV(id)] ?? 100) / 100;
/** silêncio na equipe: só se ouve a voz de `id` ('' = ninguém; null = volta ao normal). Usado enquanto o Ladrão abre uma fechadura */
let so9 = null; export function soVoz(id = null) { so9 = id; for (const [q, p] of pcs) { if (p.trata) p.trata.volume(ganhoV(q)); saida(p, q); } }
export const volVoz = () => vol, volDe = (nome) => cada['n:' + nome] ?? 100;
export function poeVol(v, nome) { if (nome === undefined) guarda.por('voz_vol9', vol = lim(v, 100)); else { const k = 'n:' + nome; delete cada[k]; if (lim(v, 150) !== 100) cada[k] = lim(v, 150); const l = Object.keys(cada); if (l.length > 60) delete cada[l[0]]; guarda.por('voz_cada', cada); } for (const [id, p] of pcs) { if (p.trata) p.trata.volume(ganhoV(id)); saida(p, id); } }
export function trataVoz(ac, st, sai = ac.destination, v0 = 1.8) { const f = (type, freq, gain = 0, Q = .8) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.gain.value = gain; n.Q.value = Q; return n; }, comp = (t, r, a, s, k) => { const n = ac.createDynamicsCompressor(); n.threshold.value = t; n.ratio.value = r; n.attack.value = a; n.release.value = s; n.knee.value = k; return n; };
  const ini = ac.createMediaStreamSource(st), nivel = ac.createGain(), fim = ac.createGain(), an = ac.createAnalyser(), b = new Float32Array(2048); an.fftSize = 2048; fim.gain.value = v0;
  const l = [ini, f('highpass', 95), f('peaking', 320, -3, 1), nivel, f('peaking', 2900, 4.5, .8), f('highshelf', 7000, 3), comp(-26, 4, .004, .18, 10), fim, comp(-3, 20, .001, .08, 0), sai]; for (let i = 1; i < l.length; i++) l[i - 1].connect(l[i]); l[2].connect(an);
  let g = 1.5, calado = 0; return { volume(v) { fim.gain.setTargetAtTime(v, ac.currentTime, .05); }, anda(d = .18) { an.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; const r = Math.sqrt(s / b.length); if (r > .0035) { calado = 0; g += (Math.max(.6, Math.min(7, .11 / r)) - g) * .22; } else calado += d; nivel.gain.setTargetAtTime(calado > .6 ? g * .3 : g, ac.currentTime, .06); return r > .0035; }, solta() { l.slice(0, -1).forEach((n) => { try { n.disconnect(); } catch (e) {} }); } }; }
// com o som do jogo ligado a voz sai tratada; se o motor de som estiver parado, sai direto pelo tocador comum
function saida(p, id) { if (!p.som) return; p.som.volume = Math.min(1, ganhoV(id)); const ac = contextoSom(), viva = !!ac && ac.state === 'running' && !!p.trata; if (p.som.muted !== viva) p.som.muted = viva; }
// quem estava na conversa há pouco e não saiu dela por vontade própria volta sozinho (jogo atualizado, página recarregada, internet que caiu)
export const querVoz = () => Date.now() - (guarda.ler('voz_quer', 0) || 0) < 900000;
// amigo que está na sala mas sem som há 8 segundos: liga de novo (um dos dois começa; o outro tenta depois, se precisar)
const vigia = new Map; let marca = 0; function religa() { const a = performance.now(); if (a - marca > 3000) { marca = a; guarda.por('voz_quer', Date.now()); } for (const id of vigia.keys()) if (!V.gente.has(id)) vigia.delete(id); if (!N.on) return void vigia.clear(); for (const id of V.gente) { if (id === N.eu) continue; const p = pcs.get(id), c = p && p.pc.connectionState; if (c === 'connected') { vigia.delete(id); continue; } if (!vigia.has(id)) vigia.set(id, a); const q = a - vigia.get(id); if (q > (N.eu > id ? 8000 : 17000)) { vigia.set(id, a); liga1(id); } } }
function medir() { religa(); for (const [id, p] of pcs) { if (p.trata) { if (p.trata.anda()) p.fala9 = performance.now(); p.trata.volume(ganhoV(id)); } saida(p, id); } { /* quem fala baixo também abaixa a música */ const a = performance.now(), ac = contextoSom(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); abafa([...pcs.entries()].some(([id, p]) => V.falando.has(id) || a - (p.fala9 || -9e9) < 700)); } let mu = false; const v = (id, on) => { if (V.falando.has(id) !== on) { on ? V.falando.add(id) : V.falando.delete(id); mu = true; } }; if (mic) v(N.eu, !V.mudo && !!(mic.ouve && mic.ouve())); for (const [id, p] of pcs) v(id, !!(p.ouve && p.ouve())); if (mu) V.mudou(); }
function fechaPc(id) { const p = pcs.get(id); if (!p) return; pcs.delete(id); V.falando.delete(id); try { p.pc.close(); } catch (e) {} if (p.trata) p.trata.solta(); if (p.som) { p.som.srcObject = null; p.som.remove(); } }
// o que vai para os amigos: a voz limpa; enquanto o filtro não abre, a voz direta
const envia = () => (lp9 ? lp9.st : mic), trocaFaixa = () => { const f = envia().getAudioTracks()[0]; if (f) for (const p of pcs.values()) for (const s of p.pc.getSenders()) if (s.track && s.track.kind === 'audio' || !s.track) s.replaceTrack(f).catch(() => {}); if (mic) mic.ouve = escuta(envia()); };
async function ligaLimpa() { if (!podeLimpa() || !mic || lp9) return; const m = mic; try { const l = await limpa(m); if (mic !== m || lp9) return l.solta(); lp9 = l; trocaFaixa(); } catch (e) { /* sem um toque na tela o navegador pode segurar o som: tenta de novo no próximo toque */ if (/som parado/.test(e.message)) addEventListener('pointerdown', () => ligaLimpa(), { once: true, capture: true }); else console.warn('voz limpa', e); } }
// fone tirado, ligação no celular, microfone trocado: abre o microfone de novo sem sair da conversa
function cuidaMic() { const f = mic.getAudioTracks()[0]; if (f) f.onended = async () => { const era = mic; for (let i = 0; i < 6 && V.on && mic === era; i++) { try { const m = await micro(podeLimpa()); if (!V.on || mic !== era) return m.getTracks().forEach((t) => t.stop()); mic = m; mic.getAudioTracks().forEach((t) => { t.enabled = !V.mudo; }); if (lp9) lp9.solta(); lp9 = null; trocaFaixa(); cuidaMic(); ligaLimpa(); return; } catch (e) { await new Promise((k) => setTimeout(k, 3000)); } } }; }
function novoPc(id) {
  fechaPc(id); const pc = new RTCPeerConnection({ iceServers: ice }), p = { pc, fila: [], pronto: false, nas: performance.now() }; pcs.set(id, p); envia().getTracks().forEach((t) => { const s = pc.addTrack(t, envia()); try { t.contentHint = 'speech'; const q = s.getParameters(); if (!q.encodings || !q.encodings.length) q.encodings = [{}]; q.encodings[0].maxBitrate = 64000; s.setParameters(q).catch(() => {}); } catch (e) {} });
  pc.onicecandidate = (e) => { if (e.candidate) manda({ t: 'vz', pa: id, d: { c: e.candidate.toJSON() } }); };
  pc.ontrack = (e) => { const st = e.streams[0] || new MediaStream([e.track]); if (!p.som) { p.som = document.createElement('audio'); p.som.autoplay = true; p.som.setAttribute('playsinline', ''); document.body.append(p.som); } p.som.srcObject = st; p.som.play().catch(() => {}); p.ouve = escuta(st); try { const ac = contextoSom(true); if (ac) { if (p.trata) p.trata.solta(); p.trata = trataVoz(ac, st, ac.destination, ganhoV(id)); } } catch (x) { p.trata = null; } saida(p, id); };
  pc.onconnectionstatechange = () => { p.ok = pc.connectionState === 'connected'; if (pc.connectionState === 'failed' && pcs.get(id) === p) { if (N.eu > id) liga1(id); } V.mudou(); };
  return p;
}
async function liga1(id) { const p = novoPc(id); try { const o = await p.pc.createOffer(); await p.pc.setLocalDescription(o); manda({ t: 'vz', pa: id, d: { s: { type: o.type, sdp: o.sdp } } }); } catch (e) { fechaPc(id); } }
export async function entraVoz(mudo = false) { if (V.on || V.indo) return; if (!podeVoz()) throw new Error('Este aparelho não tem conversa por voz.'); V.indo = true; try { mic = await micro(podeLimpa()); } catch (e) { throw semMic(e); } finally { V.indo = false; } if (!N.g) { mic.getTracks().forEach((t) => t.stop()); mic = null; throw new Error('Monte uma equipe para conversar por voz.'); } mic.ouve = escuta(mic); cuidaMic(); V.on = N.naVoz = true; vigia.clear(); guarda.por('voz_quer', Date.now()); V.mudo = mudo; mic.getAudioTracks().forEach((t) => { t.enabled = !mudo; }); guarda.por('voz_mudo', mudo); manda({ t: 'voz', on: true }); emConversa(true); medidor = setInterval(medir, 180); V.mudou(); ligaLimpa(); }
export function saiVoz(calado) { if (!V.on) return; V.on = N.naVoz = false; if (!calado) manda({ t: 'voz', on: false }); clearInterval(medidor); abafa(false); emConversa(false); [...pcs.keys()].forEach(fechaPc); guarda.por('voz_quer', 0); if (lp9) lp9.solta(); lp9 = null; if (mic) mic.getTracks().forEach((t) => { t.onended = null; t.stop(); }); mic = null; V.gente.clear(); V.falando.clear(); V.mudou(); }
export function mudaMic() { V.mudo = !V.mudo; guarda.por('voz_mudo', V.mudo); if (mic) mic.getAudioTracks().forEach((t) => { t.enabled = !V.mudo; }); V.mudou(); }
// a conexão com o servidor voltou: entra de novo na conversa
export function refazVoz() { if (!V.on) return; [...pcs.keys()].forEach(fechaPc); manda({ t: 'voz', on: true }); }
export async function recadoVoz(m) {
  if (m.t === 'voz') { V.gente = new Set(m.l); if (m.ice) ice = m.ice; for (const id of [...pcs.keys()]) if (!V.gente.has(id)) fechaPc(id); if (m.novo && V.on) for (const id of m.l) if (id !== N.eu) liga1(id); V.mudou(); return; }
  if (!V.on || !mic) return; const d = m.d || {};
  try {
    if (d.s) { let p = pcs.get(m.de); if (d.s.type === 'offer') p = novoPc(m.de); if (!p) return; await p.pc.setRemoteDescription(d.s); p.pronto = true; for (const c of p.fila.splice(0)) p.pc.addIceCandidate(c).catch(() => {}); if (d.s.type === 'offer') { const a = await p.pc.createAnswer(); await p.pc.setLocalDescription(a); manda({ t: 'vz', pa: m.de, d: { s: { type: a.type, sdp: a.sdp } } }); } }
    else if (d.c) { const p = pcs.get(m.de); if (!p) return; p.pronto ? p.pc.addIceCandidate(d.c).catch(() => {}) : p.fila.push(d.c); }
  } catch (e) { console.error('voz', e); }
}
// ───── live ─────
export const L = { on: false, indo: false, vendo: 0, com: [], mic: false, mudou: () => {}, erro: () => {} };
let lp = null, limite = 0;
export const podeLive = () => podeVoz() && !!HTMLCanvasElement.prototype.captureStream;
export async function abreLive(titulo, comMic) {
  if (L.on || L.indo) return; if (!podeLive()) throw new Error('Este aparelho não consegue transmitir o jogo.');
  L.indo = true; L.mudou(); let m = null; if (comMic) try { m = await micro(); } catch (e) { L.indo = false; L.mudou(); throw semMic(e); }
  lp = { mic: m }; L.mic = !!m; limite = setTimeout(() => { if (L.indo) falha('O Realyz não respondeu. Atualize o aplicativo e tente de novo.'); }, 20000); avisa('live-abre:' + JSON.stringify({ titulo }));
}
function falha(txt) { const era = L.on || L.indo; larga(); if (era) { avisa('live-fim'); L.erro(txt); } }
function larga() { clearTimeout(limite); const p = lp; lp = null; L.on = L.indo = false; L.vendo = 0; L.com = []; if (p) { if (p.recurso) fetch(p.recurso, { method: 'DELETE', headers: { Authorization: 'Bearer ' + p.token } }).catch(() => {}); try { p.pc && p.pc.close(); } catch (e) {} (p.trilhas || []).forEach((t) => t.stop()); if (p.mic) p.mic.getTracks().forEach((t) => t.stop()); try { p.nos && p.nos.forEach(([a, b]) => a.disconnect(b)); } catch (e) {} } L.mudou(); }
export function fechaLive() { if (!L.on && !L.indo) return; larga(); avisa('live-fim'); }
export function micLive() { if (!lp || !lp.mic) return; L.mic = !L.mic; lp.mic.getAudioTracks().forEach((t) => { t.enabled = L.mic; }); L.mudou(); }
// o Realyz abriu a live na conta e mandou o endereço para enviar
async function transmite(r, tela) {
  if (!lp || !L.indo) return avisa('live-fim'); const p = lp;
  try {
    const v = tela.captureStream(30).getVideoTracks()[0], ac = contextoSom(true), trilhas = [v], nos = [];
    if (ac) { const d = ac.createMediaStreamDestination(), s = saidaSom(); if (s) { s.connect(d); nos.push([s, d]); } if (p.mic) { const x = ac.createMediaStreamSource(p.mic); x.connect(d); nos.push([x, d]); } trilhas.push(d.stream.getAudioTracks()[0]); } else if (p.mic) trilhas.push(p.mic.getAudioTracks()[0]);
    Object.assign(p, { trilhas, nos, token: r.token }); const pc = p.pc = new RTCPeerConnection({ iceServers: r.iceServers || [] }), st = new MediaStream(trilhas); v.contentHint = 'motion';
    for (const t of trilhas) { const s = pc.addTrack(t, st); if (t === v) { const q = s.getParameters(); if (!q.encodings || !q.encodings.length) q.encodings = [{}]; q.encodings[0].maxBitrate = 2500000; q.encodings[0].maxFramerate = 30; q.encodings[0].scaleResolutionDownBy = Math.max(1, Math.max(tela.width, tela.height) / 1280); await s.setParameters(q).catch(() => {}); } }
    pc.onconnectionstatechange = () => { if (lp === p && pc.connectionState === 'failed') falha('A transmissão caiu. Confira a internet e abra a live de novo.'); };
    await pc.setLocalDescription(await pc.createOffer()); await new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok()); });
    const ab = new AbortController, tm = setTimeout(() => ab.abort(), 15000), rs = await fetch(`${r.whip}?token=${encodeURIComponent(r.token)}`, { method: 'POST', signal: ab.signal, headers: { 'Content-Type': 'application/sdp', Authorization: 'Bearer ' + r.token }, body: pc.localDescription.sdp }); clearTimeout(tm);
    if (!rs.ok) throw new Error('video'); const lo = rs.headers.get('location'); if (lo) p.recurso = new URL(lo, r.whip).toString(); await pc.setRemoteDescription({ type: 'answer', sdp: await rs.text() }); if (lp !== p) return; clearTimeout(limite); L.indo = false; L.on = true; L.mudou();
  } catch (e) { console.error('live', e); if (lp === p) falha('Não consegui enviar a imagem da live. Tente de novo.'); }
}
export function recadoLive(m, tela) { if (m.whip) return void transmite(m, tela); if (m.erro) return falha(m.erro); if (m.fim) { if (L.on || L.indo) { larga(); L.erro('Sua live terminou.'); } return; } if (m.vendo != null) { L.vendo = m.vendo; if (m.com && m.com.length) L.com = [...L.com, ...m.com.map((c) => ({ ...c, em: performance.now() }))].slice(-4); L.mudou(); } }
