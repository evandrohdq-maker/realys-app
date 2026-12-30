// ESTAMINA (Evandro, 30/12/2026): 2 h de caça na conta grátis, 3 h 30 no Premium. Só gasta lutando. Acabou: anda mais devagar e a XP das criaturas cai pela metade, sem travar o jogo.
// A conta dele: o dia tem 24 h; as horas que sobram depois da caça são o tempo de descanso. Com o jogo fechado a estamina enche exatamente nesse tempo (Premium 20 h 30, grátis 22 h). Quem fica no jogo tem os lugares de descanso abaixo.
/** horas para encher do zero em cada lugar */
export const REC_H = { treino: 30, templo: 10, barraca: 8, casa: 6, druida: 4 }, REC_N = { treino: 'Treinando na cidade', templo: 'No templo', barraca: 'Na barraca', casa: 'Na Casa de Repouso', druida: 'No Abrigo do Druida' };
export const foraH = (pr) => 24 - maxE(pr) / 3600;
/** segundos de caça que voltam por segundo parado */
export const ritmoE = (k, pr) => maxE(pr) / 3600 / (k === 'fora' ? foraH(pr) : REC_H[k]);
export const EST_FREE = 7200, EST_PREM = 12600, EST_POC = 3600, EST_DIA = 2, EST_VEL = .82, EST_XP = .5, EST_GUARDA = 6;
const dia = () => { const h = new Date(Date.now() + (globalThis.__rel9 || 0) * 1000); return h.getFullYear() * 372 + h.getMonth() * 31 + h.getDate(); };
/** ficha: d dia (só para contar as poções), u segundos gastos, c compradas hoje, b bebidas hoje, q última vez no jogo */
export const est9 = (S) => { const d = dia(); if (!S.est) S.est = { d, u: 0, c: 0, b: 0, q: Date.now() }; if (S.est.d !== d) { S.est.d = d; S.est.c = S.est.b = 0; } return S.est; };
/** tempo com o jogo fechado (ou o celular guardado): devolve os segundos de caça que voltaram */
export const foraE = (S, pr) => { const e = est9(S), n = Date.now() + (globalThis.__rel9 || 0) * 1000, s = (n - (e.q || n)) / 1000, u0 = e.u; e.q = n; if (s > 45) voltaE(S, pr, s * ritmoE('fora', pr)); return s > 45 ? u0 - e.u : 0; };
export const maxE = (pr) => pr ? EST_PREM : EST_FREE, restaE = (S, pr) => Math.max(0, maxE(pr) - est9(S).u), cansado = (S, pr) => restaE(S, pr) <= 0;
export const gastaE = (S, pr, s) => { const e = est9(S); e.u = Math.min(maxE(pr), e.u + s); }, voltaE = (S, pr, s) => { const e = est9(S); e.u = Math.max(0, Math.min(e.u, maxE(pr)) - s); };
export const precoE = (S) => (600 + S.nivel * 60) * (est9(S).c ? 2 : 1);
export const podeComprarE = (S) => est9(S).c < EST_DIA && (S.pest || 0) < EST_GUARDA && S.ouro >= precoE(S);
export const compraE = (S) => { if (!podeComprarE(S)) return false; S.ouro -= precoE(S); S.pest = (S.pest || 0) + 1; est9(S).c++; return true; };
export const bebeE = (S, pr) => { const e = est9(S); if (!(S.pest > 0)) return 'Você não tem Poção de Estamina. A Celeste vende na praça.'; if (e.b >= EST_DIA) return `O corpo só aguenta ${EST_DIA} por dia. Descanse no acampamento.`; if (e.u < 60) return 'Sua estamina já está cheia.'; S.pest--; e.b++; voltaE(S, pr, EST_POC); return ''; };
export const horaE = (s) => { const m = Math.ceil(s / 60), h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ` ${r} min` : ''}` : `${m} min`; };
