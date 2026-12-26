// Realyz Lendas: profissões, poderes, itens, missões, masmorras e contas do jogo (sem desenho nenhum aqui).
const R = Math.random;
export const CLASSES = {
  guerreiro: { nome: 'Guerreiro', txt: 'Aguenta mais dano e luta de perto com a espada.', cor: 0xffb52e, vida: 150, atq: 15, vel: 5.2, alc: 2.6, ritmo: .46, area: 1.9, estilo: { aco: 0xcfdcf2, aco2: 0xd9a441, base: 0x14213f, borda: '#ffe39a' },
    poderes: [{ id: 'giro', nome: 'Giro do Leão', txt: 'Roda a espada e acerta todos em volta.', nv: 0, esp: 6 }, { id: 'salto', nome: 'Salto de Ferro', txt: 'Salta no inimigo, bate no chão e atordoa.', nv: 3, esp: 10 }, { id: 'furia', nome: 'Fúria', txt: 'Por 8 segundos bate mais forte e mais rápido.', nv: 6, esp: 20 }] },
  elfo: { nome: 'Elfo Arqueiro', txt: 'Rápido, atira de longe com flechas de gelo.', cor: 0x5fe0ff, vida: 100, atq: 12, vel: 5.9, alc: 11, ritmo: .42, longe: 'flecha', estilo: { aco: 0xe6efe9, aco2: 0x8fd6b0, base: 0x0f2c28, borda: '#d8fff0' },
    poderes: [{ id: 'gelo', nome: 'Flecha de Gelo', txt: 'Atravessa os inimigos e congela.', nv: 0, esp: 6 }, { id: 'chuva', nome: 'Chuva de Flechas', txt: 'Flechas caem em cima do inimigo.', nv: 3, esp: 11 }, { id: 'leque', nome: 'Leque', txt: 'Sete flechas de uma vez.', nv: 6, esp: 14 }] },
  mago: { nome: 'Mago', txt: 'O maior dano, mas aguenta pouco.', cor: 0xff7a35, vida: 90, atq: 16, vel: 5.1, alc: 10, ritmo: .56, longe: 'fogo', estilo: { aco: 0xffd9a0, aco2: 0xe2703a, base: 0x2c1230, borda: '#ffd36b' },
    poderes: [{ id: 'bola', nome: 'Bola de Fogo', txt: 'Explode e queima quem estiver perto.', nv: 0, esp: 5 }, { id: 'nova', nome: 'Nova de Gelo', txt: 'Congela todos em volta de você.', nv: 3, esp: 12 }, { id: 'meteoro', nome: 'Meteoro', txt: 'Uma pedra em chamas cai do céu.', nv: 6, esp: 18 }] },
  necro: { nome: 'Necromante', txt: 'Levanta inimigos especiais para lutar ao seu lado.', cor: 0x3dffb0, vida: 105, atq: 11, vel: 5.2, alc: 9, ritmo: .52, longe: 'alma', estilo: { aco: 0x4a5568, aco2: 0x6ee7b7, base: 0x11151f, borda: '#9dffd9' },
    poderes: [{ id: 'erguer', nome: 'Erguer', txt: 'Um inimigo especial vencido volta para lutar por você.', nv: 0, esp: 4 }, { id: 'lanca', nome: 'Lança de Ossos', txt: 'Atravessa todos em linha reta.', nv: 3, esp: 7 }, { id: 'sugar', nome: 'Sugar Vida', txt: 'Tira vida dos inimigos em volta e passa para você.', nv: 6, esp: 15 }] },
  druida: { nome: 'Druida', txt: 'Cura, prende os inimigos com raízes e chama um lobo.', cor: 0x9be84a, vida: 120, atq: 12, vel: 5.4, alc: 8.5, ritmo: .5, longe: 'folha', estilo: { aco: 0xc9a77a, aco2: 0x7fb04a, base: 0x2a1e12, borda: '#e8ffb8' },
    poderes: [{ id: 'curar', nome: 'Seiva', txt: 'Recupera boa parte da sua vida.', nv: 0, esp: 12 }, { id: 'raiz', nome: 'Raízes', txt: 'Prende e machuca os inimigos perto do alvo.', nv: 3, esp: 10 }, { id: 'lobo', nome: 'Lobo da Mata', txt: 'Um lobo de luz luta com você por 25 segundos.', nv: 6, esp: 28 }] },
};
export const CORES = { roupa: ['#c8202f', '#2454d6', '#6a21b8', '#0fa37f', '#e8871e', '#d63384', '#e9edf5', '#1b1f2b'], cabelo: ['#fff1d2', '#15181c', '#6b3a1e', '#c8452a', '#d9d4ea', '#3b6fe0', '#e879b9', '#3f9b6b'], pele: ['#ffffff', '#f3d3b8', '#d9a883', '#b07b56', '#7d5338'], olho: ['#ffc04a', '#59d6ff', '#5dffc4', '#d08bff', '#ff6b6b'] };
export const RARO = [['Comum', '#d6deee', 1], ['Incomum', '#6ee79a', 1.35], ['Raro', '#58b6ff', 1.8], ['Épico', '#c58cff', 2.4], ['Lendário', '#ffc93c', 3.2]];
const NOMES = { arma: { guerreiro: 'Espada', elfo: 'Arco', mago: 'Cajado', necro: 'Foice', druida: 'Bastão' }, arm: 'Armadura', anel: 'Anel', bota: 'Botas' };
const DE = [['Gasto', 'Simples', 'do Aprendiz'], ['Firme', 'da Vila', 'do Vigia'], ['da Lua', 'do Norte', 'do Javali'], ['do Trovão', 'da Meia-noite', 'das Marés'], ['do Leão Dourado', 'da Última Chama', 'de Auraz']];
export const SLOTS = [['arma', 'Arma'], ['arm', 'Armadura'], ['anel', 'Anel'], ['bota', 'Botas']];
let seq = 0;
export function novoItem(classe, lv, sorte = 0, s = null, r = null) {
  s = s || SLOTS[Math.floor(R() * 4)][0]; if (r == null) { const x = R() - sorte; r = x < .012 ? 4 : x < .06 ? 3 : x < .2 ? 2 : x < .5 ? 1 : 0; }
  const f = RARO[r][2] * (1 + lv * .14) * (.9 + R() * .2), v = (n) => Math.max(1, Math.round(n * f)); const b = s === 'arma' ? { atq: v(4) } : s === 'arm' ? { vida: v(20), def: v(1.6) } : s === 'anel' ? { atq: v(1.6), crit: Math.min(12, v(1.5)) } : { vida: v(9), vel: Math.min(12, 2 + r * 2) };
  const de = DE[r][Math.floor(R() * 3)]; const nm = s === 'arma' ? NOMES.arma[classe] : NOMES[s]; const fem = /Espada|Foice|Armadura|Botas/.test(nm), pl = nm === 'Botas';
  const adj = { Gasto: fem ? 'Gasta' : 'Gasto' }[de] || de; const fim = pl && /^(Gast|Simples|Firme)/.test(adj) ? ({ Gasta: 'Gastas', Simples: 'Simples', Firme: 'Firmes' }[adj]) : adj;
  return { id: Date.now().toString(36) + (seq++).toString(36), s, r, lv, n: `${nm} ${fim}`, b, c: s === 'arma' ? classe : undefined };
}
export const nomeAtr = { atq: 'Ataque', vida: 'Vida', def: 'Defesa', crit: 'Crítico', vel: 'Velocidade' };
export const descItem = (i) => Object.entries(i.b).map(([k, v]) => `+${v}${/crit|vel/.test(k) ? '%' : ''} ${nomeAtr[k]}`).join(' · ');
export const preco = (i) => Math.round((14 + i.lv * 7) * RARO[i.r][2] ** 1.7);
export const forca = (i) => (i.b.atq || 0) * 5 + (i.b.vida || 0) + (i.b.def || 0) * 7 + (i.b.crit || 0) * 5 + (i.b.vel || 0) * 4;
export const precisa = (n) => 60 + 45 * n + 9 * n * n; // XP para sair do nível n
export function conta(S) { const c = CLASSES[S.classe], a = S.atr, t = { atq: c.atq + S.nivel * 1.5 + a.forca * 1.7, vida: c.vida + S.nivel * 11 + a.vigor * 13, def: a.vigor * .6 + S.nivel * .4, crit: 5 + a.agil * .9, vel: a.agil * .35, poder: 1 + a.mente * .045, rec: Math.max(.55, 1 - a.mente * .011) }; for (const k in S.eq) { const i = S.eq[k]; if (i) for (const q in i.b) t[q] += i.b[q]; } t.vida = Math.round(t.vida); t.crit = Math.min(60, t.crit); t.vel = Math.min(35, t.vel); return t; }
export const ATR = [['forca', 'Força', 'dano dos golpes'], ['vigor', 'Vigor', 'vida e defesa'], ['agil', 'Agilidade', 'crítico e velocidade'], ['mente', 'Mente', 'dano e volta dos poderes']];
export const novo = (nome, classe, cor) => ({ v: 1, criado: Date.now(), nome, classe, cor, nivel: 0, xp: 0, xpT: 0, ouro: 40, pts: 0, atr: { forca: 0, vigor: 0, agil: 0, mente: 0 }, eq: { arma: novoItem(classe, 0, 0, 'arma', 0), arm: null, anel: null, bota: null }, itens: [], poc: 3, fase: 1, almas: [], mortos: 0, chefes: 0, bau: 0, feitas: 0, loja: null });
// Monstros: vida e ataque no nível 0
export const MONSTROS = {
  osso: { nome: 'Ossudo', mod: 'minion', vida: 34, atq: 8, vel: 2.7, alc: 1.7, xp: 9, esc: .92 },
  brutamonte: { nome: 'Quebra-ossos', mod: 'warrior', vida: 78, atq: 14, vel: 2.1, alc: 2, xp: 18, esc: 1.1 },
  besteiro: { nome: 'Besteiro', mod: 'rogue', vida: 36, atq: 9, vel: 2.5, alc: 8.5, longe: 'seta', xp: 13, esc: .95 },
  bruxo: { nome: 'Bruxo Seco', mod: 'mage', vida: 40, atq: 11, vel: 2.1, alc: 8, longe: 'orbe', xp: 15, esc: 1 },
  aranha: { nome: 'Aranha', mod: 'aranha', vida: 26, atq: 7, vel: 3.9, alc: 1.6, xp: 9, esc: 1 },
  golem: { nome: 'Golem', mod: 'golem', vida: 120, atq: 17, vel: 1.6, alc: 2.2, xp: 26, esc: 1 },
};
const f = (nome, chefe, txt, c) => ({ nome, chefe, txt, ...c });
export const FASES = [
  f('Cripta dos Esquecidos', ['Capitão Ossário', 'warrior', 2], 'A Torre Partida acordou e levou o sol das vilas. São dez Chamas, uma atrás de cada porta. A primeira está na cripta, e os mortos não querem devolver.', { chao: 0xb9c2d8, luz: 0xffa64d, nev: 0x33406b, m: ['osso', 'osso', 'osso', 'brutamonte'] }),
  f('Ninho das Sombras', ['Mãe das Teias', 'aranha', 2.7], 'A segunda porta dá num ninho. As teias tremem quando alguém pisa, e alguma coisa grande está ouvindo.', { chao: 0xb4a4cf, luz: 0xc07bff, nev: 0x3a2b5c, m: ['aranha', 'aranha', 'osso'] }),
  f('Salão dos Besteiros', ['Rei sem Coroa', 'rogue', 2], 'Um rei vendeu a própria coroa por mais um dia de vida. Já faz mil anos que ele espera alguém para culpar.', { chao: 0xd8c4a0, luz: 0xffc257, nev: 0x5a4630, m: ['besteiro', 'osso', 'brutamonte'] }),
  f('Biblioteca Gelada', ['Bruxa do Inverno', 'mage', 2], 'Os livros congelaram abertos na mesma página: "Quem subir até o fim vai ter que escolher".', { chao: 0xa9d4ee, luz: 0x6fd0ff, nev: 0x3a6a94, m: ['bruxo', 'osso', 'besteiro'] }),
  f('Forja Profunda', ['Colosso de Brasa', 'golem', 2], 'Aqui a Torre fabrica os próprios guardas. O martelo ainda bate, mas não tem ninguém segurando.', { chao: 0xd3a188, luz: 0xff6a2a, nev: 0x6b2f22, m: ['golem', 'osso', 'brutamonte'] }),
  f('Jardim Enterrado', ['Rainha do Musgo', 'aranha', 3.1], 'Uma floresta inteira cresceu sem sol. Ela aprendeu a comer outras coisas.', { chao: 0xa8cf9a, luz: 0xa6ff5c, nev: 0x2f5b3c, m: ['aranha', 'golem', 'besteiro'] }),
  f('Galeria do Trovão', ['Cavaleiro do Trovão', 'warrior', 2.3], 'Cada passo aqui faz barulho de tempestade. O cavaleiro jurou guardar a Chama e esqueceu de quem.', { chao: 0xb3bdea, luz: 0x7f9bff, nev: 0x2c3b80, m: ['brutamonte', 'bruxo', 'aranha'] }),
  f('Templo Afogado', ['Oráculo Afogado', 'mage', 2.4], 'O oráculo viu você chegando há muito tempo. Ele também viu como acaba, e não quis contar.', { chao: 0x93d2c8, luz: 0x3fffd2, nev: 0x1f5e63, m: ['bruxo', 'besteiro', 'golem'] }),
  f('Portão de Cinzas', ['Guardião das Cinzas', 'golem', 2.4], 'Depois deste portão só tem o topo. Ninguém que passou por ele voltou para fechar.', { chao: 0xd9a7a7, luz: 0xff4a3a, nev: 0x6a2030, m: ['golem', 'brutamonte', 'bruxo'] }),
  f('Trono de Auraz', ['Auraz, o Dragão', 'dragao', 1.5], 'Auraz não roubou as Chamas: ele engoliu, para a Torre não engolir o mundo. Agora está acordado e com fome.', { chao: 0xe6cf95, luz: 0xffd04a, nev: 0x7a5524, m: ['brutamonte', 'bruxo', 'golem', 'besteiro'] }),
];
export const faseDe = (n) => { const b = FASES[(n - 1) % 10]; return n > 10 ? { ...b, nome: `${b.nome} ${'★'.repeat(Math.min(5, Math.ceil(n / 10) - 1))}`, txt: 'A Torre se refez, mais alta e mais forte. Ela gostou de você.' } : b; };
export const nivelFase = (n) => Math.round((n - 1) * 2.4);
export const MISSOES = [['mortos', 15, 'Vença 15 inimigos', 60], ['chefes', 1, 'Vença um chefe', 80], ['nivel', 3, 'Chegue ao nível 3', 100], ['mortos', 60, 'Vença 60 inimigos', 150], ['chefes', 3, 'Vença 3 chefes', 220], ['bau', 5, 'Abra 5 baús', 240], ['nivel', 10, 'Chegue ao nível 10', 350], ['mortos', 200, 'Vença 200 inimigos', 420], ['chefes', 8, 'Vença 8 chefes', 600], ['nivel', 20, 'Chegue ao nível 20', 900], ['chefes', 10, 'Vença 10 chefes', 1200], ['mortos', 800, 'Vença 800 inimigos', 1500], ['nivel', 35, 'Chegue ao nível 35', 2500], ['mortos', 2500, 'Vença 2.500 inimigos', 4000]];
