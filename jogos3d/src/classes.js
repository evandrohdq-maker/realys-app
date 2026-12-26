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
export const CORES = { roupa: ['#c8202f', '#2454d6', '#6a21b8', '#0fa37f', '#e8871e', '#d63384', '#e9edf5', '#1b1f2b', '#f2c335', '#1aa7c4', '#7a4a2a', '#5f7d2f'], cabelo: ['#fff1d2', '#15181c', '#6b3a1e', '#c8452a', '#d9d4ea', '#3b6fe0', '#e879b9', '#3f9b6b', '#f0b63c', '#8a4fd0', '#6fd6e8', '#9a9fae'], pele: ['#ffffff', '#f3d3b8', '#d9a883', '#b07b56', '#7d5338', '#5a3a28', '#a9d6b0'], olho: ['#ffc04a', '#59d6ff', '#5dffc4', '#d08bff', '#ff6b6b', '#8a5a34', '#ffffff', '#ff9ad5'], metal: ['#cfdcf2', '#f2c14e', '#4a5568', '#b06a3c', '#e6efe9', '#54486e', '#7fb7d6', '#a83240'], detalhe: ['#d9a441', '#e9eef7', '#c58cff', '#3ad6a4', '#ff7a5a', '#2b3142'] };
CORES.mecha = CORES.cabelo; CORES.brilho = [null, '#ffb52e', '#5fe0ff', '#ff5a4a', '#3dffb0', '#b44cff', '#ff7ad1', '#ffffff'];
export const ESTILO = { corte: ['Longo', 'Curto', 'Rabo alto', 'Bem longo'], cabeca: ['Tiara', 'Coroa', 'Elmo', 'Chifres', 'Asas', 'Nada'], ombro: ['Espinhos', 'Placas', 'Asas', 'Sem ombreira'], capa: ['Longa', 'Curta', 'Dividida', 'Sem capa'], simbolo: ['Sol', 'Lua', 'Estrela', 'Raio', 'Coroa', 'Chama'], alt: ['Baixo', 'Médio', 'Alto'] };
export const VISUAL = [['Cabelo', [['corte', 'Corte'], ['cabelo', 'Cor'], ['mecha', 'Mechas']], 1], ['Rosto', [['pele', 'Pele'], ['olho', 'Olhos'], ['cabeca', 'Na cabeça']], 1], ['Armadura', [['metal', 'Metal'], ['detalhe', 'Detalhes'], ['ombro', 'Ombreiras']], .55], ['Capa', [['capa', 'Tipo'], ['roupa', 'Cor'], ['simbolo', 'Símbolo']], 0], ['Corpo', [['alt', 'Altura'], ['brilho', 'Brilho mágico']], 0]];
export const VISUAL0 = { roupa: 0, cabelo: 0, mecha: 0, pele: 0, olho: 0, metal: 0, detalhe: 0, corte: 0, ombro: 0, cabeca: 0, capa: 0, simbolo: 0, alt: 1, brilho: 0 };
// visual de partida de cada profissão
export const PARTIDA = { guerreiro: { metal: 0, detalhe: 0 }, elfo: { metal: 4, detalhe: 3, ombro: 1 }, mago: { metal: 1, detalhe: 4, ombro: 3, simbolo: 5 }, necro: { metal: 2, detalhe: 3, simbolo: 1, cabeca: 5 }, druida: { metal: 3, detalhe: 0, ombro: 1, cabeca: 5, simbolo: 5 } };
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
export const preco = (i) => Math.round((14 + i.lv * 9 + i.lv * i.lv * .6) * RARO[i.r][2] ** 1.7);
export const forca = (i) => (i.b.atq || 0) * 5 + (i.b.vida || 0) + (i.b.def || 0) * 7 + (i.b.crit || 0) * 5 + (i.b.vel || 0) * 4;
export const precisa = (n) => 60 + 45 * n + 9 * n * n; // XP para sair do nível n
export function conta(S) { const c = CLASSES[S.classe], a = S.atr, t = { atq: c.atq + S.nivel * 1.5 + a.forca * 1.7, vida: c.vida + S.nivel * 11 + a.vigor * 13, def: a.vigor * .6 + S.nivel * .4, crit: 5 + a.agil * .9, vel: a.agil * .35, poder: 1 + a.mente * .045, rec: Math.max(.55, 1 - a.mente * .011) }; for (const k in S.eq) { const i = S.eq[k]; if (i) for (const q in i.b) t[q] += i.b[q]; } t.vida = Math.round(t.vida); t.crit = Math.min(60, t.crit); t.vel = Math.min(35, t.vel); return t; }
export const ATR = [['forca', 'Força', 'dano dos golpes'], ['vigor', 'Vigor', 'vida e defesa'], ['agil', 'Agilidade', 'crítico e velocidade'], ['mente', 'Mente', 'dano e volta dos poderes']];
export const novo = (nome, classe, cor) => ({ v: 1, criado: Date.now(), nome, classe, cor, nivel: 0, xp: 0, xpT: 0, ouro: 40, pts: 0, atr: { forca: 0, vigor: 0, agil: 0, mente: 0 }, eq: { arma: novoItem(classe, 0, 0, 'arma', 0), arm: null, anel: null, bota: null }, itens: [], poc: 3, fase: 1, almas: [], mortos: 0, chefes: 0, bau: 0, feitas: 0, loja: null, venc: [], torre: 0 });
// personagem criado na versão antiga: passa as masmorras vencidas para a lista nova
export const migra = (S) => { if (!S) return S; if (!Array.isArray(S.venc)) { S.venc = []; for (let i = 1; i < Math.min(S.fase, TOTAL + 1); i++) S.venc.push(i); } S.torre = S.torre || 0; if (S.cor.metal === undefined) S.cor = { ...VISUAL0, ...PARTIDA[S.classe], mecha: S.cor.cabelo, ...S.cor }; if (Array.isArray(S.loja)) S.loja = null; return S; };
// XP em equipe: 4 profissões diferentes ganham como se estivessem sozinhas; com menos variedade, menos XP.
export const partilha = (classes) => classes.length < 2 ? 1 : [0, .5, .7, .85, 1][new Set(classes).size];
// Monstros: vida e ataque no nível 0
export const MONSTROS = {
  osso: { nome: 'Ossudo', mod: 'esqueleto', vida: 34, atq: 8, vel: 2.7, alc: 1.7, xp: 9, esc: .92 },
  brutamonte: { nome: 'Quebra-ossos', mod: 'esqforte', vida: 78, atq: 14, vel: 2.1, alc: 2, xp: 18, esc: 1.1 },
  besteiro: { nome: 'Besteiro', mod: 'esqarco', vida: 36, atq: 9, vel: 2.5, alc: 8.5, longe: 'seta', xp: 13, esc: .95 },
  bruxo: { nome: 'Bruxo Seco', mod: 'bruxo', vida: 40, atq: 11, vel: 2.1, alc: 8, longe: 'orbe', xp: 15, esc: 1 },
  aranha: { nome: 'Aranha', mod: 'aranha', vida: 26, atq: 7, vel: 3.9, alc: 1.6, xp: 9, esc: 1 },
  golem: { nome: 'Golem', mod: 'golem', vida: 120, atq: 17, vel: 1.6, alc: 2.2, xp: 26, esc: 1 },
  lobo: { nome: 'Lobo Faminto', mod: 'lobo', vida: 28, atq: 8, vel: 4.6, alc: 1.6, xp: 10, esc: 1.05 }, goblin: { nome: 'Goblin', mod: 'goblin', vida: 30, atq: 7, vel: 3.6, alc: 1.6, xp: 9, esc: 1 }, orc: { nome: 'Orc', mod: 'orc', vida: 82, atq: 14, vel: 2.6, alc: 1.9, xp: 19, esc: 1 }, xama: { nome: 'Xamã Orc', mod: 'xama', vida: 60, atq: 13, vel: 2.2, alc: 8, longe: 'orbe', xp: 20, esc: 1 },
  caido: { nome: 'Cavaleiro Morto', mod: 'caido', vida: 74, atq: 15, vel: 3, alc: 1.9, xp: 20, esc: 1.05 }, vulto: { nome: 'Vulto', mod: 'vulto', vida: 48, atq: 13, vel: 3.2, alc: 7, longe: 'orbe', xp: 19, esc: 1 }, serpente: { nome: 'Serpente', mod: 'serpente', vida: 52, atq: 14, vel: 3.1, alc: 2, xp: 17, esc: 1 }, guardiao: { nome: 'Guardião Maldito', mod: 'guardiao', vida: 150, atq: 19, vel: 2.4, alc: 2.3, xp: 34, esc: 1 },
};
const f = (nome, chefe, txt, c) => ({ nome, chefe, txt, ...c });
export const FASES = [
  f('Cripta dos Esquecidos', ['Capitão Ossário', 'esqforte', 1.35], 'A Torre Partida acordou e levou o sol das vilas. São vinte Chamas, uma no fundo de cada masmorra. A mais perto está na cripta, e os mortos não querem devolver.', { tipo: 'cripta', chao: 0xb9c2d8, luz: 0xffa64d, nev: 0x33406b, m: ['osso', 'osso', 'osso', 'brutamonte'] }),
  f('Ninho das Sombras', ['Mãe das Teias', 'aranha', 3.4], 'Na beira da selva tem um ninho. As teias tremem quando alguém pisa, e alguma coisa grande está ouvindo.', { tipo: 'caverna', chao: 0xb4a4cf, luz: 0xc07bff, nev: 0x3a2b5c, m: ['aranha', 'aranha', 'osso'] }),
  f('Salão dos Besteiros', ['Rei sem Coroa', 'rei', 1.35], 'Um rei vendeu a própria coroa por mais um dia de vida. Já faz mil anos que ele espera alguém para culpar.', { tipo: 'cripta', chao: 0xd8c4a0, luz: 0xffc257, nev: 0x5a4630, m: ['besteiro', 'osso', 'brutamonte'] }),
  f('Biblioteca Gelada', ['Bruxa do Inverno', 'bruxo', 1.8], 'Os livros congelaram abertos na mesma página: "Quem subir até o fim vai ter que escolher".', { tipo: 'cripta', chao: 0xa9d4ee, luz: 0x6fd0ff, nev: 0x3a6a94, m: ['bruxo', 'osso', 'besteiro'] }),
  f('Forja Profunda', ['Colosso de Brasa', 'golem', 2], 'Aqui a Torre fabrica os próprios guardas. O martelo ainda bate, mas não tem ninguém segurando.', { tipo: 'mina', chao: 0xd3a188, luz: 0xff6a2a, nev: 0x6b2f22, m: ['golem', 'osso', 'brutamonte'] }),
  f('Jardim Enterrado', ['Rainha do Musgo', 'aranha', 3.8], 'Uma floresta inteira cresceu sem sol. Ela aprendeu a comer outras coisas.', { tipo: 'caverna', chao: 0xa8cf9a, luz: 0xa6ff5c, nev: 0x2f5b3c, m: ['aranha', 'golem', 'besteiro'] }),
  f('Galeria do Trovão', ['Cavaleiro do Trovão', 'guardiao', 1.5], 'Cada passo aqui faz barulho de tempestade. O cavaleiro jurou guardar a Chama e esqueceu de quem.', { tipo: 'cripta', chao: 0xb3bdea, luz: 0x7f9bff, nev: 0x2c3b80, m: ['brutamonte', 'bruxo', 'aranha'] }),
  f('Templo Afogado', ['Oráculo Afogado', 'medusa', 1.3], 'O oráculo viu você chegando há muito tempo. Ele também viu como acaba, e não quis contar.', { tipo: 'esgoto', chao: 0x93d2c8, luz: 0x3fffd2, nev: 0x1f5e63, m: ['bruxo', 'besteiro', 'golem'] }),
  f('Portão de Cinzas', ['Guardião das Cinzas', 'golem', 2.4], 'As cinzas ainda estão quentes. Ninguém que passou por este portão voltou para fechar.', { tipo: 'mina', chao: 0xd9a7a7, luz: 0xff4a3a, nev: 0x6a2030, m: ['golem', 'brutamonte', 'bruxo'] }),
  f('Trono de Auraz', ['Auraz, o Dragão', 'dragao', 1.35], 'Auraz não roubou a Chama: ele engoliu, para a Torre não engolir o mundo. Agora está acordado e com fome.', { tipo: 'cripta', chao: 0xe6cf95, luz: 0xffd04a, nev: 0x7a5524, m: ['brutamonte', 'bruxo', 'golem', 'besteiro'] }),
  f('Raízes Famintas', ['Avó das Aranhas', 'aranha', 4], 'A selva respira devagar aqui embaixo. Quem dorme perto das raízes acorda do outro lado delas.', { tipo: 'caverna', chao: 0x9fc48a, luz: 0x8dff6a, nev: 0x28562f, m: ['aranha', 'aranha', 'golem', 'bruxo'] }),
  f('Cemitério das Lanternas', ['Coveiro Mudo', 'vulto', 2], 'Toda noite alguém acende as lanternas. Toda manhã tem uma cova a mais.', { tipo: 'cripta', chao: 0xd9b48f, luz: 0xffa03a, nev: 0x6a4322, m: ['osso', 'besteiro', 'brutamonte'] }),
  f('Mansão sem Janelas', ['Conde Corvane', 'vulto', 1.9], 'A família inteira ainda janta às oito. Só não pergunte o que tem no prato.', { tipo: 'cripta', chao: 0xcdb0c4, luz: 0xff6fa8, nev: 0x552a49, m: ['bruxo', 'brutamonte', 'besteiro'] }),
  f('Fenda do Gelo Eterno', ['Hroldar, o Congelado', 'orcg', 1.7], 'Hroldar desafiou o inverno para uma luta. O inverno ainda não respondeu, e ele ainda está esperando.', { tipo: 'caverna', chao: 0xb5dcf2, luz: 0x8fe6ff, nev: 0x3c7098, m: ['golem', 'bruxo', 'brutamonte'] }),
  f('Templo da Serpente Verde', ['Alta Sacerdotisa', 'medusa', 1.35], 'As paredes contam uma guerra que ninguém venceu. A última página ainda está em branco, e tem o seu tamanho.', { tipo: 'cripta', chao: 0xa5cfa6, luz: 0x4dff9a, nev: 0x24604a, m: ['bruxo', 'aranha', 'besteiro'] }),
  f('Circo Abandonado', ['Mestre Gargalhada', 'bruxo', 2], 'O espetáculo acabou há cem anos. Os aplausos, não.', { tipo: 'cripta', chao: 0xe0b7a0, luz: 0xffd23a, nev: 0x7a3550, m: ['besteiro', 'bruxo', 'osso', 'aranha'] }),
  f('Observatório Partido', ['Astrônoma Cega', 'vulto', 2.1], 'Ela mapeou todas as estrelas menos uma. Foi a que olhou de volta.', { tipo: 'cripta', chao: 0xb9c0ee, luz: 0xa08bff, nev: 0x33357c, m: ['bruxo', 'golem', 'brutamonte'] }),
  f('Coração do Vulcão', ['Magmor', 'golem', 2.9], 'O chão bate como um coração. Quanto mais fundo, mais depressa.', { tipo: 'caverna', chao: 0xdba08c, luz: 0xff5522, nev: 0x74261c, m: ['golem', 'golem', 'brutamonte', 'bruxo'] }),
  f('Vila Submersa em Folhas', ['Cavaleiro Caído', 'guardiao', 1.7], 'Ele jurou proteger esta vila. A vila acabou, o juramento não.', { tipo: 'cripta', chao: 0xdcc08a, luz: 0xffb84a, nev: 0x6e4e24, m: ['brutamonte', 'besteiro', 'aranha', 'golem'] }),
  f('Ninho da Tempestade Branca', ['Nivara, a Primeira', 'dragao', 1.6], 'Nivara é mais velha que a Torre. Ela guardou a última Chama só para ver quem teria coragem de pedir.', { tipo: 'caverna', chao: 0xd2e4f7, luz: 0x9fd8ff, nev: 0x4a7fb5, cor: 0xcfe4f5, m: ['golem', 'bruxo', 'brutamonte', 'aranha'] }),
];
export const TOTAL = FASES.length;
// lugares fora da lista das 20: o esgoto da cidade e os buracos do mapa (só sobe com corda)
export const EXTRAS = [
  f('Esgoto da Cidade', ['', 'aranha', 1], 'Embaixo da tampa do bueiro a cidade tem outra cidade. O cheiro avisa antes dos bichos.', { tipo: 'esgoto', andares: 1, semChefe: true, lv: 1, chao: 0xb8c0a0, luz: 0xffa04a, nev: 0x2f4a30, m: ['aranha', 'osso', 'aranha', 'goblin'] }),
  f('Toca Funda', ['', 'aranha', 1], 'Um buraco no chão, sem escada.', { tipo: 'caverna', andares: 1, semChefe: true, corda: true, lv: 3, chao: 0xc0b8b0, luz: 0xffa04a, nev: 0x3a3a52, m: ['lobo', 'aranha', 'lobo'] }),
  f('Mina Abandonada', ['', 'aranha', 1], 'Os trilhos ainda estão aqui. Os mineiros também.', { tipo: 'mina', andares: 2, semChefe: true, corda: true, lv: 9, chao: 0xc8b8a8, luz: 0xffb050, nev: 0x4a3c34, m: ['goblin', 'osso', 'golem'] }),
  f('Garganta do Norte', ['', 'aranha', 1], 'O vento entra e não sai.', { tipo: 'caverna', andares: 2, semChefe: true, corda: true, lv: 6, chao: 0xb8c8d8, luz: 0x9fd0ff, nev: 0x3c5068, m: ['lobo', 'caido', 'osso'] }),
];
export const PRECO_CORDA = 60;
// Nível mínimo para entrar: as três primeiras são livres.
export const lvMin = (n) => n < 4 || n >= 900 ? 0 : n > TOTAL ? 30 : Math.round((n - 1) * 1.5);
export const faseDe = (n) => { if (n >= 900) return EXTRAS[n - 900] || EXTRAS[0]; const b = FASES[n > TOTAL ? (n * 7) % TOTAL : n - 1]; return n > TOTAL ? { ...b, nome: `Torre sem Fim, andar ${n - TOTAL}`, txt: 'A Torre se refez, mais alta e mais forte. Ela gostou de você.' } : b; };
export const nivelFase = (n) => n >= 900 ? (EXTRAS[n - 900] || EXTRAS[0]).lv : Math.round((n - 1) * 2.4);
export const MISSOES = [['mortos', 15, 'Vença 15 inimigos', 60], ['chefes', 1, 'Vença um chefe', 80], ['nivel', 3, 'Chegue ao nível 3', 100], ['mortos', 60, 'Vença 60 inimigos', 150], ['chefes', 3, 'Vença 3 chefes', 220], ['bau', 5, 'Abra 5 baús', 240], ['nivel', 10, 'Chegue ao nível 10', 350], ['mortos', 200, 'Vença 200 inimigos', 420], ['chefes', 8, 'Vença 8 chefes', 600], ['nivel', 20, 'Chegue ao nível 20', 900], ['chefes', 10, 'Vença 10 chefes', 1200], ['mortos', 800, 'Vença 800 inimigos', 1500], ['chefes', 20, 'Vença 20 chefes', 2200], ['nivel', 35, 'Chegue ao nível 35', 2500], ['mortos', 2500, 'Vença 2.500 inimigos', 4000]];
