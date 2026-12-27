// Jogar com outras pessoas: a conexão ao vivo (o app do Realyz entrega o bilhete) e os recados.
import { avisa, guarda } from './leve.js';
export const N = { on: false, eu: 0, gente: new Map, g: null, gr: null, ouvir: null, quer: false, motivo: 'Entre na sua conta do Realyz para jogar com outras pessoas.' };
let ws = null, tent = 0, tm = 0, saco = [], pos = '', uP = 0;
export function liga_() { N.quer = true; if (ws || tm) return; tm = setTimeout(() => { tm = 0; if (!ws && N.quer) { avisa('lendas-rede'); tm = setTimeout(() => { tm = 0; if (!ws) liga_(); }, 9000 + tent * 6000); if (tent < 8) tent++; } }, tent ? 1500 + tent * 1500 : 50); }
export function abre(url) { if (ws || !/^wss?:\/\//.test(url)) return; clearTimeout(tm); tm = 0; let s; try { s = new WebSocket(url); } catch (e) { return; } ws = s; s.onmessage = (m) => { let q; try { q = JSON.parse(m.data); } catch (e) { return; } if (q.t === 'voce') { N.on = true; N.eu = q.id; tent = 0; pos = ''; } if (q.t === 'outro') { N.quer = false; N.motivo = 'O jogo foi aberto em outro aparelho com a sua conta.'; } if (q.t === 'grupo' && !q.tarde) { N.g = q.g; N.cru = q.g; N.gr = q.g && q.g.chave ? { k: q.g.chave, sem: q.g.sem, fase: q.g.fase } : null; guarda.por('voz_gr', N.gr); } try { N.ouvir && N.ouvir(q); } catch (e) { console.error('recado', q.t, e); } }; s.onclose = () => { if (ws !== s) return; ws = null; const era = N.on; N.on = false; N.g = N.cru = null; N.campo9 = false; N.gente.clear(); if (era && N.ouvir) N.ouvir({ t: 'caiu' }); if (N.quer) { tent = Math.max(tent, 1); liga_(); } }; s.onerror = () => {}; }
export const manda = (m) => { if (ws && ws.readyState === 1 && N.on) ws.send(JSON.stringify(m)); };
// recados da masmorra: juntam por uns instantes e vão de uma vez
export const junto = (m) => { saco.push(m); if (saco.length > 60) saco.shift(); };
export function vaza() { if (saco.length) { const l = saco; saco = []; while (l.length) manda({ t: N.campo9 ? 'dc' : 'd', l: l.splice(0, 24) }); } }
// sinal de vida pelo relógio de verdade (e não pelo ritmo do jogo): aparelho lento não cai, e quem está na voz continua com o jogo minimizado
setInterval(() => { if (ws && ws.readyState === 1 && (!document.hidden || N.naVoz)) manda({ t: 'p', v: [0, 0, 0, 0].map((_, i) => N.v ? N.v[i] : 0) }); }, 15000);
export function estou(x, z, rot, modo, t) { if (t - uP < .12) return; uP = t; const v = N.v = [+x.toFixed(1), +z.toFixed(1), +(Math.atan2(Math.sin(rot), Math.cos(rot))).toFixed(2), modo], k = v.join(); if (k === pos) return; pos = k; manda({ t: 'p', v }); }
export const limpaSaco = () => { saco = []; };
