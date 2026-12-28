// Lendas: runas, elementos (fraquezas das criaturas), peso da comida, treino e RTC. Aqui só há regras e contas; nada de desenho.
import { COMIDAS, habNv } from './treino.js';
export const EL = { fisico: ['Físico', '#d8c8a8', 0xd8c8a8], fogo: ['Fogo', '#ff9a4a', 0xff7a2a], gelo: ['Gelo', '#9fe0ff', 0x8fe3ff], energia: ['Energia', '#c0a0ff', 0xa98cff], veneno: ['Veneno', '#9be84a', 0x7fe04a], morte: ['Morte', '#c26bff', 0x9a4ad0], sagrado: ['Sagrado', '#ffe08a', 0xffe08a], terra: ['Terra', '#d8a468', 0xb87a3c], selva: ['Selva', '#7fe07a', 0x4fc04a] };
// força da terra e da selva contra cada criatura
const TS = { harpia: [1.3, 1], lobo: [1.15, 1], alfa: [1.15, 1], goblin: [1.1, 1.15], orc: [1, 1.25], orcg: [1, 1.25], xama: [1.1, 1.15], minotauro: [.9, 1.25], golem: [.4, 1.3], troll: [.9, 1.1], trollgelo: [1.15, 1.1], esqueleto: [1.2, .7], esqforte: [1.2, .7], esqarco: [1.2, .7], serpente: [1.2, .7], medusa: [1.1, .8], aranha: [1.2, .6], dragao: [1.15, .8], ciclope: [.8, 1.15], vulto: [.6, 1] };
// quanto cada criatura sofre com cada elemento: mais de 1 é fraqueza, menos de 1 é resistência; o que não está aqui vale 1
const OSSO = { sagrado: 1.5, fogo: 1.25, morte: .3, veneno: .3 }, LOBO = { fogo: 1.3, energia: 1.15, gelo: .85 }, COBRA = { gelo: 1.4, fogo: 1.15, veneno: .15 }, NEGRO = { sagrado: 1.4, fogo: 1.15, morte: .4 };
const DEMO = { sagrado: 1.5, gelo: 1.3, fogo: .6, morte: .5 };
const ELS = { efogo: { gelo: 1.5, terra: 1.35, fogo: .05, energia: .9, selva: .5 }, eagua: { energia: 1.5, selva: 1.35, fogo: .5, gelo: .7, veneno: .8 }, eterra: { selva: 1.45, gelo: 1.3, terra: .05, energia: .4, veneno: .4 }, epedra: { energia: 1.3, gelo: 1.3, selva: 1.35, fogo: .5, terra: .3, veneno: .1, fisico: .85 }, eraio: { terra: 1.5, selva: 1.3, energia: .05, fogo: .9 }, emata: { fogo: 1.5, gelo: 1.3, selva: .05, terra: .6, energia: .7 }, egelo: { fogo: 1.5, energia: 1.3, gelo: .05, terra: 1.1 } }; for (const q of Object.values(ELS)) Object.assign(q, { morte: .5, veneno: q.veneno ?? .2, sagrado: 1 });
export const FRACO = { ...ELS,  trollrei: { fogo: 1.3, sagrado: 1.1, veneno: .8 }, fenrir: LOBO, tecela: { fogo: 1.4, gelo: 1.2, veneno: .2 }, bruxamor: { fogo: 1.35, sagrado: 1.2, morte: .7, veneno: .3 }, matriarca: NEGRO, esqueleto: OSSO, esqforte: OSSO, esqarco: OSSO, caido: OSSO, guardiao: OSSO, rei: OSSO, bruxo: { fogo: 1.3, sagrado: 1.3, morte: .6 }, vulto: { sagrado: 1.6, fogo: 1.2, morte: .2, veneno: .2, fisico: .85 }, aranha: { fogo: 1.4, gelo: 1.2, veneno: .2 }, golem: { energia: 1.35, gelo: 1.2, fogo: .6, veneno: .2, fisico: .9 }, lobo: LOBO, alfa: LOBO, goblin: { fogo: 1.2, energia: 1.2 }, orc: { energia: 1.2, veneno: 1.2, fogo: .8 }, orcg: { energia: 1.2, veneno: 1.2, fogo: .8 }, xama: { gelo: 1.25, veneno: .8, energia: .8 }, troll: { fogo: 1.3, sagrado: 1.1, veneno: .8 }, trollgelo: { fogo: 1.6, energia: 1.2, gelo: .15 }, minotauro: { energia: 1.25, gelo: 1.2, fogo: .85 }, elfonegro: NEGRO, elfoarco: NEGRO, bruxa: { fogo: 1.35, sagrado: 1.2, morte: .7, veneno: .3 }, harpia: { energia: 1.4, gelo: 1.15 }, ciclope: { energia: 1.3, veneno: 1.15, gelo: .9 }, serpente: COBRA, basilisco: COBRA, serpenteesg: COBRA, serpentejar: COBRA, aranhaesg: { fogo: 1.4, gelo: 1.2, veneno: .2 }, medusa: COBRA, dragao: { gelo: 1.4, energia: 1.2, fogo: .15 }, dragaoverde: { gelo: 1.3, fogo: 1.15, veneno: .1 }, dragaogelo: { fogo: 1.5, energia: 1.15, gelo: .1 }, dragaonegro: { sagrado: 1.5, energia: 1.15, morte: .1 }, dragaorubro: { gelo: 1.45, energia: 1.15, fogo: .5 }, zumbi: { fogo: 1.4, sagrado: 1.4, morte: .3, veneno: .2 }, zumbigordo: { fogo: 1.4, sagrado: 1.4, morte: .3, veneno: .2 }, magofogo: { gelo: 1.5, terra: 1.15, fogo: .2, energia: .9 }, magogelo: { fogo: 1.5, energia: 1.15, gelo: .15 }, arquimago: { sagrado: 1.35, selva: 1.25, morte: .4, energia: .6 }, yeti: { fogo: 1.5, energia: 1.15, gelo: .15 }, urso: { fogo: 1.4, veneno: 1.15, gelo: .2 }, ursopardo: { fogo: 1.3, veneno: 1.15 }, mamute: { fogo: 1.4, energia: 1.2, gelo: .15, fisico: .9 }, lobogelo: { fogo: 1.5, energia: 1.15, gelo: .15 }, aranhagelo: { fogo: 1.6, energia: 1.15, gelo: .1, veneno: .3 }, ceifador: { sagrado: 1.6, fogo: 1.15, morte: .05, veneno: .1, fisico: .9 }, necromante: { sagrado: 1.4, fogo: 1.2, morte: .2 }, espectro: { sagrado: 1.6, fogo: 1.15, morte: .1, fisico: .75 }, lich: { sagrado: 1.5, fogo: 1.2, morte: .1, gelo: .7 }, diabrete: DEMO, demonio: DEMO, sucubo: DEMO, demonegro: DEMO, necrodemo: DEMO, arquidemo: DEMO, caoinferno: DEMO, cerbero: DEMO };
for (const k in TS) Object.assign(FRACO[k] = { ...(FRACO[k] || {}) }, { terra: TS[k][0], selva: TS[k][1] });
export const fraqueza = (mod, el) => (FRACO[mod] || {})[el] ?? 1;
// elemento de cada magia; as outras seguem a profissão (elBase)
export const ELMAGIA = { gelo: 'gelo', chuva: 'gelo', bola: 'fogo', meteoro: 'fogo', corrente: 'morte', sugar: 'morte', raiz: 'selva', arvore: 'selva', luz: 'sagrado', martelo: 'sagrado', veneno: 'veneno' };
export const elBase = (S, caminho, forma) => forma ? 'fisico' : S.classe === 'mago' ? ['fogo', 'gelo', 'morte'][Math.max(0, caminho)] || 'fogo' : ({ necro: 'morte', druida: 'veneno' })[S.classe] || 'fisico';
// runas: tipo a = área, u = um alvo, b = bomba (fica no chão), m = parede. f = força, r = raio, t = segundos no chão
export const RUNAS = {
  fogo: { nome: 'Granada de Fogo', el: 'fogo', tp: 'a', f: 1.5, r: 2.9, nv: 10, v: 30, txt: 'Explode numa área redonda.' },
  gelo: { nome: 'Granada de Gelo', el: 'gelo', tp: 'a', f: 1.25, r: 2.9, nv: 15, v: 36, txt: 'Explode numa área redonda e deixa as criaturas lentas.' },
  energia: { nome: 'Granada de Raio', el: 'energia', tp: 'a', f: 1.4, r: 2.9, nv: 15, v: 36, txt: 'Descarga elétrica numa área redonda.' },
  terra: { nome: 'Granada de Terra', el: 'terra', tp: 'a', f: 1.4, r: 2.9, nv: 15, v: 36, txt: 'O chão estoura numa área redonda.' },
  selva: { nome: 'Granada da Selva', el: 'selva', tp: 'a', f: 1.25, r: 2.9, nv: 15, v: 36, txt: 'Espinhos sobem numa área redonda e seguram as criaturas por um instante.' },
  morte: { nome: 'Golpe Sombrio', el: 'morte', tp: 'u', f: 3.1, nv: 25, v: 42, txt: 'Muito dano numa criatura só.' },
  sagrado: { nome: 'Lança de Luz', el: 'sagrado', tp: 'u', f: 3.1, nv: 25, v: 42, txt: 'Muito dano numa criatura só. Ótima contra mortos-vivos.' },
  muro: { nome: 'Parede Mágica', el: 'energia', tp: 'm', t: 16, nv: 20, v: 60, txt: 'Fecha um pedaço do caminho por 16 segundos. Um corredor largo precisa de três.' },
  desint: { nome: 'Desintegrar', el: 'energia', tp: 'd', nv: 20, v: 24, txt: 'Apaga a Parede Mágica que está fechando o seu caminho.' },
  bfogo: { nome: 'Bomba de Fogo', el: 'fogo', tp: 'b', f: .34, r: 2.2, t: 12, nv: 15, v: 34, txt: 'Deixa fogo no chão. Quem tem medo de fogo não passa, a não ser que você ataque.' },
  bveneno: { nome: 'Bomba de Veneno', el: 'veneno', tp: 'b', f: .22, r: 2.2, t: 20, nv: 15, v: 28, txt: 'Deixa veneno no chão por mais tempo.' },
  benergia: { nome: 'Bomba de Energia', el: 'energia', tp: 'b', f: .44, r: 2.2, t: 9, nv: 30, v: 44, txt: 'Deixa energia no chão: dura menos e fere mais.' },
};
export const RUNA_MAX = 200, PESO_RUNA = .1, SQM = 1.9, casaSqm = (v) => Math.round(v / SQM) * SQM;
export const precoRuna = (S, k) => Math.round(RUNAS[k].v * (1 + S.nivel * .02)), pesoRunas = (S) => Object.values(S.run || {}).reduce((a, n) => a + n, 0) * PESO_RUNA;
// a força da runa vem do nível mágico: por isso ela rende mais em quem treina magia
export const forcaRuna = (S, k) => (RUNAS[k].f || 0) * (.5 + habNv(S, 'magia') * .008);
// comida: cada tipo ocupa um tanto da sacola (maçã 1, carne 5). O Guerreiro leva mais
const SACO = { guerreiro: 160, paladino: 130, elfo: 110, ladrao: 110, assassino: 110, druida: 100, necro: 100, mago: 100 };
export const ocupa = (k) => Math.round(COMIDAS[k][3] * 10), sacolaMax = (S) => SACO[S.classe] + Math.floor((S.atr.forca || 0) / 5), sacola = (S) => Object.entries(S.com || {}).reduce((a, [k, n]) => a + (COMIDAS[k] ? ocupa(k) * n : 0), 0), cabeCom = (S, k, n = 1) => sacola(S) + ocupa(k) * n <= sacolaMax(S);
// ───── RTC: o jogador programa e o herói cura e ataca sozinho (ele não anda sozinho) ─────
export const rtcNovo = () => ({ on: false, vida: [[60, 'auto'], [30, 'auto']], mana: [[40, 'auto']], ataque: [[3, 'm1'], [1, 'm0']], ord: true, bate: true, come: true, eq: { on: true, p: 70, fora: [] } });
const pct = (v, d) => Number.isFinite(+v) ? Math.max(5, Math.min(95, Math.round(+v))) : d;
// arruma o que veio guardado: nada estranho passa daqui
// A ordem da lista é a prioridade. Quem salvou antes disso continua com a ordem que o jogo usava (mais criaturas primeiro).
const emOrdem = (l, ord) => ord ? l : l.sort((a, b) => b[0] - a[0]);
export function rtcDe(S) { const r = S.rtc && typeof S.rtc === 'object' ? S.rtc : rtcNovo(), l = (v, n, f) => (Array.isArray(v) ? v : []).filter(Array.isArray).slice(0, n).map(f); return (S.rtc = { on: !!r.on, vida: l(r.vida, 4, ([p, q]) => [pct(p, 50), String(q)]), mana: l(r.mana, 3, ([p, q]) => [pct(p, 40), String(q)]), ataque: emOrdem(l(r.ataque, 8, ([n, q]) => [Math.max(1, Math.min(12, Math.round(+n) || 1)), String(q)]), r.ord), ord: true, cria: typeof r.cria === 'string' ? r.cria.slice(0, 60) : '', bate: r.bate !== false, come: r.come !== false, eq: { on: !r.eq || r.eq.on !== false, p: pct((r.eq || {}).p, 70), fora: Array.isArray((r.eq || {}).fora) ? r.eq.fora.slice(0, 20).map(String) : [] } }); }
// curar um amigo (Druida e Paladino): parte da vida dele, maior com o nível mágico
export const CURA_AMIGO = { druida: [.14, .003, .13], paladino: [.1, .003, .1] }, forcaCura = (S) => { const c = CURA_AMIGO[S.classe]; return c ? Math.min(.6, c[0] + habNv(S, 'magia') * c[1]) : 0; };
/** cura que vale agora: a regra de menor porcentagem entre as que já bateram (a mais urgente) */
export const regraCura = (l, p) => l.filter(([v]) => p <= v).sort((a, b) => a[0] - b[0]);
/** ataques que valem com n criaturas em volta: quem pede mais criaturas vem primeiro */
export const regraAtaque = (l, n) => l.filter(([m]) => n >= m);
// ───── o Mago escolhe o elemento de cada magia: 0 = fogo, 1 = gelo, 2 = morte (a ordem dos caminhos da roda) ─────
export const EL3 = ['fogo', 'gelo', 'morte'], NOMEL = { atq: ['Ataque de fogo', 'Ataque de gelo', 'Ataque da morte'], bola: ['Bola de Fogo', 'Bola de Gelo', 'Bola da Morte'], nova: ['Onda de Fogo', 'Onda de Gelo', 'Onda da Morte'], meteoro: ['Meteoro', 'Meteoro de Gelo', 'Meteoro Sombrio'], raios: ['Raios de Fogo', 'Raios de Gelo', 'Raios da Morte'], cataclismo: ['Explosão de Fogo', 'Explosão de Gelo', 'Explosão da Morte'], apocalipse: ['Apocalipse', 'Apocalipse de Gelo', 'Apocalipse Sombrio'] };
/** fogo sempre; gelo e morte só com pelo menos 1 ponto no caminho */
export const podeEl = (S, v) => v === 0 || [S.roda, S.roda2, S.rp2].some((l) => l && l[v] > 0);
/** elemento da magia: o escolhido ou, sem escolha, o de sempre */
export const elDe = (S, id, caminho) => { const v = S.el9 && S.el9[id]; return (v === 0 || v === 1 || v === 2) && podeEl(S, v) ? v : /^(bola|meteoro|apocalipse)$/.test(id) ? 0 : Math.max(0, caminho); };
