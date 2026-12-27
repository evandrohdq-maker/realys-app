// Lendas: habilidades que sobem com o uso (no jeito dos RPGs clássicos), vida e mana de cada profissão, comida e invocações.
// Aqui só há regras e contas; nada de desenho.
import { ARMAS, armaDe } from './armas.js';
export const HAB = { espada: ['Espada', 'Batendo com espada, lança ou adaga'], machado: ['Machado', 'Batendo com machado'], clava: ['Clava', 'Batendo com clava ou martelo'], escudo: ['Escudo', 'Levando golpe com o escudo na mão'], dist: ['Distância', 'Acertando flechas'], magia: ['Nível mágico', 'Gastando mana em magias'] };
const CLAVAS = /^(estrela|montanha|alvorada|sol|porrete|maca|malho)$/, MACHADOS = /^(machado|lenhador|machadinha|carrasco|barbaro)$/;
export const tipoArmaDe = (a) => CLAVAS.test(a) ? 'clava' : MACHADOS.test(a) ? 'machado' : ({ elfo: 'dist', mago: 'magia', necro: 'magia', druida: 'magia' })[(ARMAS[a] || [])[1]] || 'espada';
// o que a pessoa está treinando agora, pela arma na mão
export const treinoDe = (S) => S.classe === 'paladino' && S.arco ? 'dist' : S.eq && S.eq.arma ? tipoArmaDe(armaDe(S.eq.arma, S.classe)) : ({ elfo: 'dist', mago: 'magia', necro: 'magia', druida: 'magia' })[S.classe] || 'espada';
// quanto mais perto de 1, mais rápido a profissão aprende (cada nível pede essa vez a mais do que o anterior)
const JEITO = { guerreiro: { espada: 1.1, machado: 1.1, clava: 1.1, escudo: 1.1, dist: 1.4, magia: 2.4 }, paladino: { espada: 1.14, machado: 1.14, clava: 1.14, escudo: 1.1, dist: 1.12, magia: 1.4 }, elfo: { dist: 1.1, escudo: 1.2, magia: 1.4 }, ladrao: { espada: 1.1, escudo: 1.3, magia: 1.5 }, assassino: { espada: 1.1, escudo: 1.35, magia: 1.5 }, mago: { magia: 1.1 }, necro: { magia: 1.1 }, druida: { magia: 1.1 } };
const BASE = { espada: 40, machado: 40, clava: 40, dist: 35, escudo: 30, magia: 130 };
export const habsDe = (c) => Object.keys(JEITO[c] || {}), minHab = (k) => k === 'magia' ? 0 : 10;
export const habNv = (S, k) => (S.sk && S.sk[k] ? S.sk[k][0] : minHab(k)), pedeHab = (S, k) => Math.round(BASE[k] * ((JEITO[S.classe] || {})[k] || 1.6) ** (habNv(S, k) - minHab(k)));
export const parteHab = (S, k) => S.sk && S.sk[k] ? Math.min(1, S.sk[k][1] / pedeHab(S, k)) : 0;
/** treina n vezes; devolve quantos níveis subiu */
export function treina(S, k, n = 1) { S.sk = S.sk || {}; const h = S.sk[k] = S.sk[k] || [minHab(k), 0]; h[1] += n; let sb = 0; while (h[1] >= pedeHab(S, k) && h[0] < 150) { h[1] -= pedeHab(S, k); h[0]++; sb++; } h[1] = Math.round(h[1] * 10) / 10; return sb; }
// quem já jogava começa com as habilidades no ponto do nível dele
export function comecaHab(S) { if (S.sk && typeof S.sk === 'object') return; S.sk = {}; const n = S.nivel || 0, p = treinoDe({ ...S, arco: false }); const poe = (k, v) => { if (v > minHab(k)) S.sk[k] = [Math.round(v), 0]; }; if (p === 'magia') poe('magia', n * .5); else { poe(p, 10 + n * .6); poe('magia', n * .08); if (/guerreiro|paladino/.test(S.classe)) poe('escudo', 10 + n * .5); if (S.classe === 'paladino') poe('dist', 10 + n * .5); } }
// ganhos: arma aumenta o dano, escudo diminui o que você leva, nível mágico deixa as magias e curas mais fortes
export const ganhoArma = (S) => { const k = treinoDe(S); return k === 'magia' ? 1 + habNv(S, k) * .009 : 1 + Math.max(0, habNv(S, k) - 10) * .011; }, ganhoMagia = (S) => 1 + habNv(S, 'magia') * .01, ganhoEscudo = (S) => S.eq && S.eq.escudo ? 1 - Math.min(.3, Math.max(0, habNv(S, 'escudo') - 10) * .005) : 1;

// vida e mana: [vida por nível, mana no começo, mana por nível, quanto as magias custam para ele]
export const CORPO = { guerreiro: [15, 60, 2, .7], paladino: [13, 80, 4, .85], ladrao: [11, 70, 3.5, .8], assassino: [10, 70, 3.8, .8], elfo: [10.5, 90, 5, .9], druida: [9.5, 125, 8, 1], necro: [9, 130, 8.5, 1], mago: [8.5, 140, 9.5, 1] };

// velocidade: quantos % a mais por nível. O Assassino e o Ladrão ganham mais, e o Pequenino soma um pouco em qualquer profissão
const PASSO = { ladrao: .35, assassino: .38, elfo: .27, druida: .2, paladino: .18, guerreiro: .18, mago: .18, necro: .18 }, PASSO_RACA = { pequenino: .12 };
export const velNivel = (S) => Math.min(S.nivel, 200) * ((PASSO[S.classe] || .18) + (PASSO_RACA[S.raca] || 0));

// comida: [nome, segundos que alimenta, preço, peso, cor]. Alimentado, a mana (e um pouco da vida) enche sozinha
export const COMIDAS = { maca: ['Maçã', 60, 3, .1, 0xd8342a], cogu: ['Cogumelo', 100, 5, .1, 0xd8b48a], pao: ['Pão', 150, 7, .2, 0xd89a4a], queijo: ['Queijo', 200, 10, .3, 0xf0c040], peixe: ['Peixe assado', 260, 13, .3, 0x9ab0c0], carne: ['Carne assada', 360, 18, .5, 0x9a4a2a] };
export const FOME_MAX = 1200, temComida = (S) => Object.values(S.com || {}).reduce((a, b) => a + b, 0), pesoComida = (S) => Object.entries(S.com || {}).reduce((a, [k, n]) => a + (COMIDAS[k] ? COMIDAS[k][3] * n : 0), 0);
export const precoComida = (S, k) => Math.max(1, Math.round(COMIDAS[k][2] * (1 + S.nivel * .05)));
/** escolhe o que comer: a que mais alimenta sem desperdiçar */
export const melhorComida = (S) => { const l = Object.keys(COMIDAS).filter((k) => (S.com || {})[k] > 0), f = FOME_MAX - (S.fed || 0); return l.filter((k) => COMIDAS[k][1] <= f + 30).pop() || null; };
/** o que cada criatura deixa cair */
export const comidaDe = (mod, r) => /lobo|alfa|minotauro|orc|troll|urso|harpia/.test(mod) ? (r < .75 ? 'carne' : 'queijo') : /goblin|bruxa|xama|elfo/.test(mod) ? ['pao', 'queijo', 'maca'][Math.floor(r * 3)] : /serpente|medusa/.test(mod) ? 'peixe' : ['cogu', 'pao', 'maca'][Math.floor(r * 3)];

// criaturas invocadas (Necromante e Druida): quantas ao mesmo tempo e por quanto tempo
export const maxInvoca = (nv) => nv >= 100 ? 3 : nv >= 50 ? 2 : 1, TEMPO_INVOCA = 60;
