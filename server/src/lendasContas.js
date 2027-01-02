// Realyz Lendas: quanto cada nível e cada habilidade pede. Usado pelo jogo (jogos3d/src/classes.js e treino.js) e pelo servidor (lendasSoma.js).
export const vidaNv = (lv) => (1.25 + lv * .3) * (1 + 1.7 * lv / (lv + 55));
// quanto mais perto de 1, mais rápido a profissão aprende (cada nível pede essa vez a mais do que o anterior)
const JEITO = { guerreiro: { espada: 1.1, machado: 1.1, clava: 1.1, escudo: 1.1, dist: 1.4, magia: 2.4, obra: 1.5 }, paladino: { espada: 1.14, machado: 1.14, clava: 1.14, escudo: 1.1, dist: 1.12, magia: 1.4, obra: 1.5 }, elfo: { dist: 1.1, escudo: 1.2, magia: 1.4, obra: 1.5 }, ladrao: { espada: 1.1, escudo: 1.3, magia: 1.5, obra: 1.5 }, assassino: { espada: 1.1, escudo: 1.35, magia: 1.5, obra: 1.5 }, mago: { magia: 1.1, obra: 1.5 }, necro: { magia: 1.1, obra: 1.5 }, druida: { magia: 1.1, obra: 1.5 }, monge: { punho: 1.1, magia: 1.35, obra: 1.5 } };
const BASE = { punho: 40, espada: 40, machado: 40, clava: 40, dist: 35, escudo: 30, magia: 130 };
export const habsDe = (c) => Object.keys(JEITO[c] || {}), minHab = (k) => k === 'magia' || k === 'obra' ? 0 : 10; /* obra = Construtor, a mesa de trabalho (Evandro, 01/01/2027) */
export const habNv = (S, k) => (S.sk && S.sk[k] ? S.sk[k][0] : minHab(k)), pedeHab = (S, k) => k === 'obra' ? Math.round(8 + habNv(S, k) * 1.5 + habNv(S, k) ** 2 * .3) : k === 'magia' && PURO.test(S.classe) ? Math.round(pedeMagia(S.nivel || 0, habNv(S, k))) : principal(S, k) ? Math.round(pedeArma(S, k, habNv(S, k))) : Math.round(BASE[k] * ((JEITO[S.classe] || {})[k] || 1.6) ** (habNv(S, k) - minHab(k)));
// Nível mágico (Mago, Necromante e Druida): caçando no nível dele, a pessoa chega perto de nível mágico 90 no nível 100.
// Quem ficou para trás do ritmo sobe mais fácil, quem passou à frente sobe mais difícil, e depois do 100 a dificuldade cresce bastante.
const PURO = /^(mago|necro|druida)$/, ritmoM = (L) => L < 100 ? 1600 * (1 - Math.exp(-L / 16)) : 2300 + (L - 100) * 70;
export const pedeMagia = (nivel, ml) => { const x = ml - alvoHab(nivel, true); return Math.max(60, ritmoM(Math.min(ml, 140) / .9) / .9) * (x < 0 ? Math.max(.35, 1 + x * .04) : 1.07 ** x); };
// onde a habilidade principal deve estar em cada nível (Evandro, 29/12/2026): perto de 90 no nível 100 e de 200 no nível 1000. Atrás disso sobe até 3 vezes mais rápido; na frente, cada vez mais devagar.
export const alvoHab = (nv, magia) => { const b = magia ? nv * .9 : 10 + nv * .8; return nv <= 100 ? b : 90 + 110 * Math.min(1.2, (nv - 100) / 900) ** .75; };
export const cacas = (n) => n < 100 ? 3 + n * .7 : 73 + (n - 100) * .165;
// Armas, escudo e distância no mesmo ritmo: a habilidade principal da profissão chega perto de 90 no nível 100, caçando.
// Treinar leva mais longe; depois do 100 fica bem mais difícil. Golpes por criatura: quantos acertos a profissão costuma dar em cada uma.
const GOLPES = { guerreiro: 4, paladino: 4, ladrao: 5, assassino: 5, elfo: 6, monge: 6 }, principal = (S, k) => k !== 'magia' && ((JEITO[S.classe] || {})[k] || 9) <= 1.14;
export const pedeArma = (S, k, sk) => { const nv = S.nivel || 0, x = sk - alvoHab(nv), L = Math.min(100, Math.max(0, (sk - 10) / .8)); return Math.max(8, cacas(L) * (k === 'escudo' ? 2.5 : GOLPES[S.classe] || 4) / .8) * (x < 0 ? Math.max(.35, 1 + x * .04) : 1.07 ** x); };
export const precisaV = (n) => Math.round(cacas(n) * 92 * vidaNv(n) * .17); export const precisa = (n) => n < 4 ? [100, 200, 400, 450][Math.max(0, n)] : precisaV(n) * 2;
