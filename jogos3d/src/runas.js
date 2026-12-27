// Lendas: runas, elementos (fraquezas das criaturas), peso da comida, treino e RTC. Aqui só há regras e contas; nada de desenho.
import { COMIDAS, habNv } from './treino.js';
export const EL = { fisico: ['Físico', '#d8c8a8', 0xd8c8a8], fogo: ['Fogo', '#ff9a4a', 0xff7a2a], gelo: ['Gelo', '#9fe0ff', 0x8fe3ff], energia: ['Energia', '#c0a0ff', 0xa98cff], veneno: ['Veneno', '#9be84a', 0x7fe04a], morte: ['Morte', '#c26bff', 0x9a4ad0], sagrado: ['Sagrado', '#ffe08a', 0xffe08a] };
// quanto cada criatura sofre com cada elemento: mais de 1 é fraqueza, menos de 1 é resistência; o que não está aqui vale 1
const OSSO = { sagrado: 1.5, fogo: 1.25, morte: .3, veneno: .3 }, LOBO = { fogo: 1.3, energia: 1.15, gelo: .85 }, COBRA = { gelo: 1.4, fogo: 1.15, veneno: .15 }, NEGRO = { sagrado: 1.4, fogo: 1.15, morte: .4 };
export const FRACO = { esqueleto: OSSO, esqforte: OSSO, esqarco: OSSO, caido: OSSO, guardiao: OSSO, rei: OSSO, bruxo: { fogo: 1.3, sagrado: 1.3, morte: .6 }, vulto: { sagrado: 1.6, fogo: 1.2, morte: .2, veneno: .2, fisico: .85 }, aranha: { fogo: 1.4, gelo: 1.2, veneno: .2 }, golem: { energia: 1.35, gelo: 1.2, fogo: .6, veneno: .2, fisico: .9 }, lobo: LOBO, alfa: LOBO, goblin: { fogo: 1.2, energia: 1.2 }, orc: { energia: 1.2, veneno: 1.2, fogo: .8 }, orcg: { energia: 1.2, veneno: 1.2, fogo: .8 }, xama: { gelo: 1.25, veneno: .8, energia: .8 }, troll: { fogo: 1.3, sagrado: 1.1, veneno: .8 }, trollgelo: { fogo: 1.6, energia: 1.2, gelo: .15 }, minotauro: { energia: 1.25, gelo: 1.2, fogo: .85 }, elfonegro: NEGRO, elfoarco: NEGRO, bruxa: { fogo: 1.35, sagrado: 1.2, morte: .7, veneno: .3 }, harpia: { energia: 1.4, gelo: 1.15 }, ciclope: { energia: 1.3, veneno: 1.15, gelo: .9 }, serpente: COBRA, medusa: COBRA, dragao: { gelo: 1.4, energia: 1.2, fogo: .15 } };
export const fraqueza = (mod, el) => (FRACO[mod] || {})[el] ?? 1;
// elemento de cada magia; as outras seguem a profissão (elBase)
export const ELMAGIA = { gelo: 'gelo', chuva: 'gelo', bola: 'fogo', nova: 'gelo', meteoro: 'fogo', corrente: 'morte', sugar: 'morte', raiz: 'veneno', luz: 'sagrado', martelo: 'sagrado', veneno: 'veneno' };
export const elBase = (S, caminho, forma) => forma ? 'fisico' : S.classe === 'mago' ? ['fogo', 'gelo', 'morte'][Math.max(0, caminho)] || 'fogo' : ({ necro: 'morte', druida: 'veneno' })[S.classe] || 'fisico';
// runas: tipo a = área, u = um alvo, b = bomba (fica no chão), m = parede. f = força, r = raio, t = segundos no chão
export const RUNAS = {
  fogo: { nome: 'Bola de Fogo', el: 'fogo', tp: 'a', f: 1.5, r: 3, nv: 10, v: 30, txt: 'Explode numa área.' },
  gelo: { nome: 'Nevasca', el: 'gelo', tp: 'a', f: 1.25, r: 3.2, nv: 15, v: 36, txt: 'Fere numa área e deixa as criaturas lentas.' },
  energia: { nome: 'Tempestade', el: 'energia', tp: 'a', f: 1.4, r: 3.2, nv: 30, v: 48, txt: 'Descarga de energia numa área.' },
  morte: { nome: 'Golpe Sombrio', el: 'morte', tp: 'u', f: 3.1, nv: 25, v: 42, txt: 'Muito dano numa criatura só.' },
  sagrado: { nome: 'Lança de Luz', el: 'sagrado', tp: 'u', f: 3.1, nv: 25, v: 42, txt: 'Muito dano numa criatura só. Ótima contra mortos-vivos.' },
  muro: { nome: 'Parede Mágica', el: 'energia', tp: 'm', t: 16, nv: 20, v: 60, txt: 'Fecha um pedaço do caminho por 16 segundos. Um corredor largo precisa de três.' },
  bfogo: { nome: 'Bomba de Fogo', el: 'fogo', tp: 'b', f: .34, r: 2.2, t: 12, nv: 15, v: 34, txt: 'Deixa fogo no chão. Quem tem medo de fogo não passa, a não ser que você ataque.' },
  bveneno: { nome: 'Bomba de Veneno', el: 'veneno', tp: 'b', f: .22, r: 2.2, t: 20, nv: 15, v: 28, txt: 'Deixa veneno no chão por mais tempo.' },
  benergia: { nome: 'Bomba de Energia', el: 'energia', tp: 'b', f: .44, r: 2.2, t: 9, nv: 30, v: 44, txt: 'Deixa energia no chão: dura menos e fere mais.' },
};
export const RUNA_MAX = 200, PESO_RUNA = .1, SQM = 1.9, casaSqm = (v) => Math.round(v / SQM) * SQM;
export const precoRuna = (S, k) => Math.round(RUNAS[k].v * (1 + S.nivel * .02)), pesoRunas = (S) => Object.values(S.run || {}).reduce((a, n) => a + n, 0) * PESO_RUNA;
// a força da runa vem do nível mágico: por isso ela rende mais em quem treina magia
export const forcaRuna = (S, k) => (RUNAS[k].f || 0) * (.5 + habNv(S, 'magia') * .012);
// comida: cada tipo ocupa um tanto da sacola (maçã 1, carne 5). O Guerreiro leva mais
const SACO = { guerreiro: 160, paladino: 130, elfo: 110, ladrao: 110, assassino: 110, druida: 100, necro: 100, mago: 100 };
export const ocupa = (k) => Math.round(COMIDAS[k][3] * 10), sacolaMax = (S) => SACO[S.classe] + Math.floor((S.atr.forca || 0) / 5), sacola = (S) => Object.entries(S.com || {}).reduce((a, [k, n]) => a + (COMIDAS[k] ? ocupa(k) * n : 0), 0), cabeCom = (S, k, n = 1) => sacola(S) + ocupa(k) * n <= sacolaMax(S);
// ───── RTC: o jogador programa e o herói cura e ataca sozinho (ele não anda sozinho) ─────
export const rtcNovo = () => ({ on: false, vida: [[60, 'auto'], [30, 'auto']], mana: [[40, 'auto']], ataque: [[1, 'm0'], [3, 'm1']], bate: true, come: true });
const pct = (v, d) => Number.isFinite(+v) ? Math.max(5, Math.min(95, Math.round(+v))) : d;
// arruma o que veio guardado: nada estranho passa daqui
export function rtcDe(S) { const r = S.rtc && typeof S.rtc === 'object' ? S.rtc : rtcNovo(), l = (v, n, f) => (Array.isArray(v) ? v : []).filter(Array.isArray).slice(0, n).map(f); return (S.rtc = { on: !!r.on, vida: l(r.vida, 4, ([p, q]) => [pct(p, 50), String(q)]), mana: l(r.mana, 3, ([p, q]) => [pct(p, 40), String(q)]), ataque: l(r.ataque, 6, ([n, q]) => [Math.max(1, Math.min(12, Math.round(+n) || 1)), String(q)]), bate: r.bate !== false, come: r.come !== false }); }
/** cura que vale agora: a regra de menor porcentagem entre as que já bateram (a mais urgente) */
export const regraCura = (l, p) => l.filter(([v]) => p <= v).sort((a, b) => a[0] - b[0]);
/** ataques que valem com n criaturas em volta: quem pede mais criaturas vem primeiro */
export const regraAtaque = (l, n) => l.filter(([m]) => n >= m).sort((a, b) => b[0] - a[0]);
