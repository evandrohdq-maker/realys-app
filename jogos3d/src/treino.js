// Lendas: habilidades que sobem com o uso (no jeito dos RPGs clássicos), vida e mana de cada profissão, comida e invocações.
// Aqui só há regras e contas; nada de desenho.
import { ARMAS, armaDe } from './armas.js';
export const HAB = { punho: ['Punho', 'Batendo com os punhos ou com o bastão'], espada: ['Espada', 'Batendo com espada, lança ou adaga'], machado: ['Machado', 'Batendo com machado'], clava: ['Clava', 'Batendo com clava ou martelo'], escudo: ['Escudo', 'Levando golpe com o escudo na mão'], dist: ['Distância', 'Acertando flechas'], magia: ['Nível mágico', 'Gastando mana em magias'] };
const CLAVAS = /^(estrela|montanha|alvorada|sol|porrete|maca|malho|flange|mangual|ossuda|dragomalho|meteoro|lirio|martir|juizo)$/, MACHADOS = /^(machado|lenhador|machadinha|carrasco|barbaro|rachador|barbada|duplolua|minotauro|infernal)$/;
export const tipoArmaDe = (a) => (ARMAS[a] || [])[1] === 'monge' ? 'punho' : CLAVAS.test(a) ? 'clava' : MACHADOS.test(a) ? 'machado' : ({ elfo: 'dist', mago: 'magia', necro: 'magia', druida: 'magia' })[(ARMAS[a] || [])[1]] || 'espada';
// o que a pessoa está treinando agora, pela arma na mão
export const treinoDe = (S) => S.classe === 'paladino' && S.arco ? 'dist' : S.eq && S.eq.arma ? tipoArmaDe(armaDe(S.eq.arma, S.classe)) : ({ elfo: 'dist', mago: 'magia', necro: 'magia', druida: 'magia', monge: 'punho' })[S.classe] || 'espada';
// quanto mais perto de 1, mais rápido a profissão aprende (cada nível pede essa vez a mais do que o anterior)
const JEITO = { guerreiro: { espada: 1.1, machado: 1.1, clava: 1.1, escudo: 1.1, dist: 1.4, magia: 2.4 }, paladino: { espada: 1.14, machado: 1.14, clava: 1.14, escudo: 1.1, dist: 1.12, magia: 1.4 }, elfo: { dist: 1.1, escudo: 1.2, magia: 1.4 }, ladrao: { espada: 1.1, escudo: 1.3, magia: 1.5 }, assassino: { espada: 1.1, escudo: 1.35, magia: 1.5 }, mago: { magia: 1.1 }, necro: { magia: 1.1 }, druida: { magia: 1.1 }, monge: { punho: 1.1, magia: 1.35 } };
const BASE = { punho: 40, espada: 40, machado: 40, clava: 40, dist: 35, escudo: 30, magia: 130 };
export const habsDe = (c) => Object.keys(JEITO[c] || {}), minHab = (k) => k === 'magia' ? 0 : 10;
export const habNv = (S, k) => (S.sk && S.sk[k] ? S.sk[k][0] : minHab(k)), pedeHab = (S, k) => k === 'magia' && PURO.test(S.classe) ? Math.round(pedeMagia(S.nivel || 0, habNv(S, k))) : principal(S, k) ? Math.round(pedeArma(S, k, habNv(S, k))) : Math.round(BASE[k] * ((JEITO[S.classe] || {})[k] || 1.6) ** (habNv(S, k) - minHab(k)));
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
// Free e Premium: quem diz é o servidor (lendasPremium.js). Sem resposta dele, vale o Free de recuperação e o jogo segue igual.
export const plano = { premium: true, teste: true }, VEL_PREM = 10, XP_PREM = 1.1, REC_FREE = .7;
export const parteHab = (S, k) => S.sk && S.sk[k] ? Math.min(1, S.sk[k][1] / pedeHab(S, k)) : 0;
/** treina n vezes; devolve quantos níveis subiu */
export function treina(S, k, n = 1) { S.sk = S.sk || {}; const h = S.sk[k] = S.sk[k] || [minHab(k), 0]; h[1] += n; let sb = 0; while (h[1] >= pedeHab(S, k) && h[0] < 250) { h[1] -= pedeHab(S, k); h[0]++; sb++; } h[1] = Math.round(h[1] * 10) / 10; return sb; }
// quem já jogava começa com as habilidades no ponto do nível dele
export function comecaHab(S) { if (S.sk && typeof S.sk === 'object') return; S.sk = {}; const n = S.nivel || 0, p = treinoDe({ ...S, arco: false }); const poe = (k, v) => { if (v > minHab(k)) S.sk[k] = [Math.round(v), 0]; }; if (p === 'magia') poe('magia', n * .9); else { poe(p, 10 + n * .8); poe('magia', n * .08); if (/guerreiro|paladino/.test(S.classe)) poe('escudo', 10 + n * .8); if (S.classe === 'paladino') poe('dist', 10 + n * .8); } }
// ganhos: arma aumenta o dano, escudo diminui o que você leva, nível mágico deixa as magias e curas mais fortes
export const ganhoArma = (S) => { const k = treinoDe(S); return k === 'magia' ? 1 + habNv(S, k) * .0055 : 1 + Math.max(0, habNv(S, k) - 10) * .0075; }, ganhoMagia = (S) => 1 + habNv(S, 'magia') * .006, ganhoEscudo = (S) => S.eq && S.eq.escudo && /guerreiro|paladino/.test(S.classe) ? 1 - Math.min(.3, Math.max(0, habNv(S, 'escudo') - 10) * .00375) : 1;

// vida e mana: [vida por nível, mana no começo, mana por nível, quanto as magias custam para ele]
// CORPO: [vida por nível, mana no nível 0, mana por nível, quanto a magia pesa]. Mago, Paladino e Guerreiro: valores do Evandro (27/12/2026); os outros seguem o mesmo equilíbrio
export const CORPO = { guerreiro: [35, 60, 10, 1.3], ladrao: [26, 70, 15, 1.15], paladino: [25, 80, 20, 1.1], assassino: [24, 70, 16, 1.15], elfo: [20, 90, 22, 1.1], druida: [18, 125, 28, 1], necro: [17, 130, 29, 1], mago: [15, 140, 30, 1], monge: [28, 75, 16, 1.1] };
// a magia gasta sempre uma parte da mana do nível: subir de nível não deixa ela de graça. Mente dá mana a mais, e aí cabem mais magias
export const GASTO = [.11, .16, .22, .32, .45, .6], manaNv = (S) => CORPO[S.classe][1] + S.nivel * CORPO[S.classe][2], custoMagia = (S, i) => Math.round(GASTO[i] * manaNv(S) * CORPO[S.classe][3]);
// comida: pontos que voltam por segundo, alimentado, no nível 0: [mana, vida]. Mago e Guerreiro: valores do Evandro (27/12/2026). Cresce 1% por nível (o dobro no 100)
export const COMENDO = { mago: [5.5, 1], necro: [5.5, 1], druida: [5, 1.5], elfo: [3, 2], paladino: [3, 2.5], ladrao: [2, 2.5], assassino: [2, 2.5], guerreiro: [1, 3.5], monge: [2.4, 2.8] }, comendo = (S, i) => COMENDO[S.classe][i] * (1 + S.nivel / 100);
// potes: [nome, nível para usar, vida, mana, peso, preço da vida, preço da mana]. O de vida rende mais no Guerreiro, o de mana rende mais em quem é de magia
export const POTES = [['Normal', 0, 250, 170, .2, 15, 13], ['Média', 50, 1000, 600, .3, 90, 80], ['Ultra', 100, 2200, 1300, .4, 240, 220], ['Especial', 150, 4000, 2400, .5, 520, 480]], VENDE = .3;
const RENDE = { mago: [.8, 1], necro: [.8, 1], druida: [.85, 1], elfo: [.95, .6], paladino: [1.1, .6], ladrao: [1, .5], assassino: [1, .5], guerreiro: [1.3, .35], monge: [1.1, .55] };
export const potes = (S, t) => [(t === 'v' ? S.poc : S.pocm) || 0, ...((S.pot || {})[t] || [0, 0, 0])], quantos = (S, t) => potes(S, t).reduce((a, b) => a + b, 0), rende = (S, t, i) => Math.round(POTES[i][t === 'v' ? 2 : 3] * RENDE[S.classe][t === 'v' ? 0 : 1]);
export const poePote = (S, t, i, n) => { if (!i) S[t === 'v' ? 'poc' : 'pocm'] = Math.max(0, ((t === 'v' ? S.poc : S.pocm) || 0) + n); else { S.pot = S.pot || {}; S.pot[t] = S.pot[t] || [0, 0, 0]; S.pot[t][i - 1] = Math.max(0, S.pot[t][i - 1] + n); } };
export const pesoPotes = (S) => ['v', 'm'].reduce((a, t) => a + potes(S, t).reduce((x, n, i) => x + n * POTES[i][4], 0), 0), poteDoNivel = (nv) => POTES.findLastIndex((p) => nv >= p[1]);
// qual tomar: o menor que cobre o que falta; se nenhum cobre, o maior que tiver e puder usar
export const escolhePote = (S, t, falta) => { const l = potes(S, t).map((n, i) => n > 0 && S.nivel >= POTES[i][1] ? i : -1).filter((i) => i >= 0); const c = l.find((i) => rende(S, t, i) >= falta); return c === undefined ? l.length ? l.at(-1) : -1 : c; };

// velocidade: quantos % a mais por nível. O Assassino e o Ladrão ganham mais, e o Pequenino soma um pouco em qualquer profissão
const PASSO = { ladrao: .35, assassino: .38, elfo: .27, druida: .2, paladino: .18, guerreiro: .18, mago: .18, necro: .18, monge: .3 }, PASSO_RACA = { pequenino: .12 };
export const velNivel = (S) => Math.min(S.nivel, 200) * ((PASSO[S.classe] || .18) + (PASSO_RACA[S.raca] || 0));

// comida: [nome, segundos que alimenta, preço, peso, cor]. Alimentado, a mana (e um pouco da vida) enche sozinha
export const COMIDAS = { maca: ['Maçã', 30, 3, .1, 0xd8342a], cogu: ['Cogumelo', 50, 5, .1, 0xd8b48a], pao: ['Pão', 75, 7, .2, 0xd89a4a], queijo: ['Queijo', 100, 10, .3, 0xf0c040], peixe: ['Peixe assado', 130, 13, .3, 0x9ab0c0], ave: ['Frango do mato', 140, 14, .3, 0xd08a3c], coelho: ['Coelho assado', 160, 16, .4, 0xb8743c], carne: ['Carne assada', 180, 18, .5, 0x9a4a2a], cervo: ['Carne de cervo', 210, 21, .6, 0xa8402c], javali: ['Pernil de javali', 250, 25, .8, 0xb05a34], folha: ['Peixe na folha', 290, 26, .3, 0x7ab05a], seca: ['Carne seca', 300, 26, .15, 0x8a3a24], espeto: ['Espetinho da fogueira', 330, 30, .4, 0xd0783a], ensopado: ['Ensopado do acampamento', 540, 60, .8, 0xc85a30] }, SO_CACA = ['ave', 'coelho', 'cervo', 'javali', 'folha', 'seca', 'espeto', 'ensopado']; // estas só vêm da caça na mata
export const FOME_MAX = 600, temComida = (S) => Object.values(S.com || {}).reduce((a, b) => a + b, 0), pesoComida = (S) => Object.entries(S.com || {}).reduce((a, [k, n]) => a + (COMIDAS[k] ? COMIDAS[k][3] * n : 0), 0);
export const precoComida = (S, k) => Math.max(1, Math.round(COMIDAS[k][2] * (1 + S.nivel * .05)));
/** escolhe o que comer: a que mais alimenta sem desperdiçar */
export const melhorComida = (S) => { const l = Object.keys(COMIDAS).filter((k) => (S.com || {})[k] > 0), f = FOME_MAX - (S.fed || 0); return l.filter((k) => COMIDAS[k][1] <= f + 30).pop() || null; };
/** o que cada criatura deixa cair */
export const comidaDe = (mod, r) => /lobo|alfa|minotauro|orc|troll|urso|harpia/.test(mod) ? (r < .75 ? 'carne' : 'queijo') : /goblin|bruxa|xama|elfo/.test(mod) ? ['pao', 'queijo', 'maca'][Math.floor(r * 3)] : /serpente|medusa/.test(mod) ? 'peixe' : ['cogu', 'pao', 'maca'][Math.floor(r * 3)];

// criaturas invocadas (Necromante e Druida): quantas ao mesmo tempo e por quanto tempo
export const maxInvoca = (nv) => nv >= 100 ? 3 : nv >= 50 ? 2 : 1, TEMPO_INVOCA = 60;
