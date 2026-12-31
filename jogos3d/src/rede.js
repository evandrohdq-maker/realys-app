// Jogar com outras pessoas: a conexão ao vivo (o app do Realyz entrega o bilhete) e os recados.
import { avisa, guarda } from './leve.js';
export const N = { on: false, eu: 0, gente: new Map, g: null, gr: null, ouvir: null, quer: false, motivo: 'Entre na sua conta do Realyz para jogar com outras pessoas.' };
{ const g = guarda.ler('voz_gr', null); if (g && g.k && Date.now() - (guarda.ler('voz_grT', 0) || 0) < 900000) N.gr = g; }
setInterval(() => { if (N.g && N.gr) guarda.por('voz_grT', Date.now()); }, 5000);
let ws = null, tent = 0, tm = 0, saco = [], pos = '', uP = 0, uR = 0, perg = 0, nas = 0;
export function liga_() { N.quer = true; if (ws || tm) return; tm = setTimeout(() => { tm = 0; if (!ws && N.quer) { avisa('lendas-rede'); tm = setTimeout(() => { tm = 0; if (!ws) liga_(); }, 6000 + tent * 2000); if (tent < 4) tent++; } }, tent ? 1500 + tent * 1500 : 50); }
export function abre(url) { if (ws || !/^wss?:\/\//.test(url)) return; clearTimeout(tm); tm = 0; let s; try { s = new WebSocket(url); } catch (e) { return; } ws = s; nas = Date.now(); perg = 0; s.onmessage = (m) => { if (ws !== s) return; /* conexão antiga não manda mais nada */ uR = Date.now(); perg = 0; let q; try { q = JSON.parse(m.data); } catch (e) { return; } if (q.t === 'pi') { chegouPi(q); return; } if (q.t === 'lista' && piL) { poeMs(performance.now() - piL); piL = 0; } if (q.t === 'voce') { N.on = true; piN = 0; piOk = false; piE.clear(); piL = 0; N.ms = 0; N.msG = {}; N.eu = q.id; tent = 0; pos = ''; } if (q.t === 'outro') { N.quer = false; N.motivo = 'O jogo foi aberto em outro aparelho com a sua conta.'; } if (q.t === 'grupo' && !q.tarde) { N.g = q.g; N.cru = q.g; N.gr = q.g && q.g.chave ? { k: q.g.chave, sem: q.g.sem, fase: q.g.fase, l: q.g.lider === N.eu } : null; guarda.por('voz_gr', N.gr); guarda.por('voz_grT', N.gr ? Date.now() : 0); } try { N.ouvir && N.ouvir(q); } catch (e) { console.error('recado', q.t, e); } }; s.onclose = () => { if (ws !== s) return; ws = null; const era = N.on; N.on = false; N.g = N.cru = null; N.campo9 = false; N.gente.clear(); if (era && N.ouvir) N.ouvir({ t: 'caiu' }); if (N.quer) { tent = Math.max(tent, 1); liga_(); } }; s.onerror = () => {}; }
// tempo de resposta (ms), medido de verdade: vai um recado e conta até a volta. A cada 2 segundos (Evandro, 30/12/2026)
let piN = 0, piOk = false, piL = 0; const piE = new Map, poeMs = (v) => { N.ms = Math.max(1, Math.round(N.ms > 0 ? N.ms * .4 + v * .6 : v)); };
function chegouPi(q) { const t = piE.get(q.n); piOk = true; if (t) poeMs(performance.now() - t); for (const k of [...piE.keys()]) if (k <= q.n) piE.delete(k); if (q.g && typeof q.g === 'object') N.msG = q.g; }
/** o que mostrar agora: se a resposta está demorando, o número já sobe antes de ela chegar */
export const msAgora = () => { if (!N.on) return 0; const t = piOk ? piE.values().next().value : piL, e = t ? performance.now() - t : 0; return e > 1200 ? Math.round(e) : N.ms || 0; };
setInterval(() => { if (!ws || ws.readyState !== 1 || !N.on || document.hidden && !N.naVoz) return; piN++; if (piN < 4 || piOk || piN % 30 === 0) { if (piE.size < 30) piE.set(piN, performance.now()); manda({ t: 'pi', n: piN, ms: N.ms || 0 }); } if (!piOk && piN > 2 && piN % 3 === 0 && !piL) { piL = performance.now(); manda({ t: 'lista' }); } }, 2000);
export const manda = (m) => { if (ws && ws.readyState === 1 && N.on) ws.send(JSON.stringify(m)); };
// recados da masmorra: juntam por uns instantes e vão de uma vez
// morte, loot, criatura nova e dano nunca se perdem; na luta pesada só some desenho (tiro, brilho, posição velha)
const VALE = new Set(['s', 'fa', 'mo', 'lo', 'n', 'h', 'bv', 'ad', 'b', 'cu']);
export const junto = (m) => { saco.push(m); if (saco.length > 90) { const i = saco.findIndex((q) => !VALE.has(q.k)); if (i >= 0) saco.splice(i, 1); else if (saco.length > 400) saco.shift(); } };
let uV = 0; // no máximo 25 envios por segundo: acima do limite do servidor os recados eram jogados fora
export function vaza() { const a = performance.now(); if (saco.length && a - uV >= 38) { uV = a; const l = saco; saco = []; while (l.length) manda({ t: N.campo9 ? 'dc' : 'd', l: l.splice(0, 24) }); } }
// sinal de vida pelo relógio de verdade (e não pelo ritmo do jogo): aparelho lento não cai, e quem está na voz continua com o jogo minimizado
setInterval(() => { if (ws && ws.readyState === 1 && (!document.hidden || N.naVoz)) manda({ t: 'p', v: [0, 0, 0, 0].map((_, i) => N.v ? N.v[i] : 0) }); }, 15000);
export function estou(x, z, rot, modo, t, y = null) { if (t - uP < .12) return; uP = t; const v = N.v = [+x.toFixed(1), +z.toFixed(1), +(Math.atan2(Math.sin(rot), Math.cos(rot))).toFixed(2), modo, ...(y == null ? [] : [+y.toFixed(1)])], k = v.join(); if (k === pos) return; pos = k; manda({ t: 'p', v }); }
// conexão que parou de responder sem avisar (troca de internet, servidor atualizado): pergunta e, sem resposta, liga de novo sozinho.
// Antes o herói seguia jogando sem aparecer para os amigos.
setInterval(() => { if (!ws || document.hidden && !N.naVoz) return; const a = Date.now(), larga = () => { const s = ws; perg = 0; try { s.close(); } catch (e) {} s.onclose(); }; if (ws.readyState !== 1 || !N.on) { if (a - nas > 15000) larga(); return; } if (a - uR < 15000) return; if (!perg) { perg = a; manda({ t: 'lista' }); } else if (a - perg > 12000) larga(); }, 4000);
document.addEventListener('visibilitychange', () => { perg = 0; });
// a internet voltou: não espera o relógio, troca a conexão na hora (a equipe e a voz voltam juntas)
addEventListener('online', () => { if (!N.quer) return; tent = 0; if (ws) { const s = ws; perg = 0; try { s.close(); } catch (e) {} s.onclose(); } clearTimeout(tm); tm = 0; tent = 0; liga_(); });
export const limpaSaco = () => { saco = []; };
