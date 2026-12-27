// Realyz Ascensão: regras usadas pelo servidor E pela página do jogo (mapas, andar, classes, monstros, itens).
// Sem nada de fora: só números e contas. Quem decide é sempre o servidor; a página usa para desenhar e prever.
export const PASSO = 0.08; // 12,5 vezes por segundo
export const EQUIPE_MAX = 4;
export const BOLSA_MAX = 40;

export const CLASSES = {
  guerreiro: { nome: 'Guerreiro', frase: 'Espada na mão, sempre na frente.', hp: 130, hpn: 19, mp: 40, mpn: 4, dano: 11, danon: 2.2, def: 6, alc: 2.5, cd: 0.62, vel: 6.9, arma: 'Espada',
    hab: [
      { id: 'giro', nome: 'Corte Giratório', txt: 'Acerta todos em volta.', nv: 1, cd: 5, mp: 10 },
      { id: 'investida', nome: 'Investida', txt: 'Avança e atordoa quem estiver no caminho.', nv: 3, cd: 8, mp: 12 },
      { id: 'brado', nome: 'Brado do Leão', txt: 'Puxa os inimigos para bater em você, até os que atacam de longe, e protege a equipe.', nv: 6, cd: 16, mp: 18 },
    ] },
  arqueiro: { nome: 'Elfo Arqueiro', frase: 'Rápido, preciso e de longe.', hp: 96, hpn: 13, mp: 60, mpn: 6, dano: 10, danon: 2.1, def: 2, alc: 13, cd: 0.55, vel: 7.6, arma: 'Arco', proj: 24,
    hab: [
      { id: 'gelo', nome: 'Flecha de Gelo', txt: 'Atravessa os inimigos e deixa lentos.', nv: 1, cd: 5, mp: 12 },
      { id: 'chuva', nome: 'Chuva de Flechas', txt: 'Flechas caem numa área por 3 segundos.', nv: 3, cd: 10, mp: 18 },
      { id: 'vento', nome: 'Passo do Vento', txt: 'Corre e atira mais rápido por 5 segundos.', nv: 6, cd: 14, mp: 15 },
    ] },
  mago: { nome: 'Mago', frase: 'Fogo, gelo e céu a favor.', hp: 98, hpn: 12, mp: 95, mpn: 10, dano: 12, danon: 2.5, def: 1, alc: 11, cd: 0.78, vel: 6.7, arma: 'Cajado', proj: 17,
    hab: [
      { id: 'fogo', nome: 'Bola de Fogo', txt: 'Uma grande explosão que queima todos em volta.', nv: 1, cd: 4.5, mp: 14 },
      { id: 'nevasca', nome: 'Nevasca', txt: 'Gelo numa área grande em volta de você: fere sem parar e deixa lento.', nv: 3, cd: 11, mp: 22 },
      { id: 'meteoro', nome: 'Meteoro', txt: 'Uma pedra em chamas cai do céu, fere muito e derruba todos na área.', nv: 6, cd: 13, mp: 34 },
    ] },
  druida: { nome: 'Druida', frase: 'Cura a equipe e prende o inimigo.', hp: 100, hpn: 15, mp: 90, mpn: 9, dano: 9, danon: 1.9, def: 3, alc: 10, cd: 0.7, vel: 6.8, arma: 'Bastão', proj: 16,
    hab: [
      { id: 'cura', nome: 'Cura da Floresta', txt: 'Recupera a vida de todos por perto.', nv: 1, cd: 7, mp: 18 },
      { id: 'raizes', nome: 'Raízes', txt: 'Prende os inimigos no chão.', nv: 3, cd: 10, mp: 20 },
      { id: 'espinhos', nome: 'Espinhos Vivos', txt: 'Espinhos giram em volta de você por 6 segundos.', nv: 6, cd: 15, mp: 26 },
    ] },
  necromante: { nome: 'Necromante', frase: 'Os inimigos especiais lutam por você.', hp: 102, hpn: 13, mp: 95, mpn: 10, dano: 10, danon: 2.2, def: 2, alc: 10, cd: 0.75, vel: 6.8, arma: 'Foice', proj: 15,
    hab: [
      { id: 'erguer', nome: 'Erguer', txt: 'Levanta um inimigo especial caído para lutar por você.', nv: 1, cd: 3, mp: 20 },
      { id: 'dreno', nome: 'Corrente de Almas', txt: 'Prende até 4 inimigos próximos numa corrente e suga a vida deles para você.', nv: 3, cd: 6, mp: 16 },
      { id: 'nova', nome: 'Nova Sombria', txt: 'Uma onda de sombra em volta de você.', nv: 6, cd: 12, mp: 28 },
    ] },
};
// Magias que a pessoa mira: l = em linha (até onde vai), p = num ponto do chão (tamanho da área). As outras saem em volta do herói.
export const MIRA = { investida: ['l', 7.7], gelo: ['l', 14], fogo: ['p', 4.2], chuva: ['p', 3.6], meteoro: ['p', 6], raizes: ['p', 4] };
export const MIRA_MAX = 12;
// Campeões: heróis do jogo que aceitam ouro para lutar junto numa aventura. Quem não tem equipe monta a sua.
export const CAMPEOES = {
  guerreiro: { nome: 'Sir Aldren', papel: 'Cavaleiro de escudo', txt: 'Grita e puxa os inimigos para ele, até os que atacam de longe.', visual: { pele: 1, cabelo: 3, corte: 1, pano: 1, metal: 1, olho: 1 }, hp: 190, dano: 9, vel: 7.4, alc: 2.4, cd: 0.9, r: 0.5, esp: 7 },
  arqueiro: { nome: 'Nael', papel: 'Arqueiro da mata', txt: 'Atira rápido e de longe. A flecha de gelo atravessa e deixa os inimigos lentos.', visual: { pele: 2, cabelo: 5, corte: 0, pano: 3, metal: 0, olho: 3 }, hp: 95, dano: 9, vel: 7.7, alc: 10.5, cd: 0.8, r: 0.45, proj: 22, esp: 6 },
  mago: { nome: 'Isolda', papel: 'Maga do fogo', txt: 'Meteoro, nevasca e fogo: magias fortes que pegam vários inimigos juntos.', visual: { pele: 0, cabelo: 6, corte: 0, pano: 2, metal: 2, olho: 2 }, hp: 90, dano: 11, vel: 7.2, alc: 10, cd: 1, r: 0.45, proj: 16, esp: 5.5 },
  druida: { nome: 'Tomé', papel: 'Curandeiro', txt: 'Recupera a vida de quem está perto quando alguém se machuca.', visual: { pele: 3, cabelo: 2, corte: 2, pano: 3, metal: 3, olho: 3 }, hp: 110, dano: 7, vel: 7.2, alc: 9.5, cd: 1, r: 0.45, proj: 15, esp: 7 },
  necromante: { nome: 'Morwen', papel: 'Dama das sombras', txt: 'Solta uma onda escura que fere todos em volta dela.', visual: { pele: 0, cabelo: 0, corte: 0, pano: 5, metal: 4, olho: 4 }, hp: 110, dano: 9, vel: 7.2, alc: 8, cd: 0.95, r: 0.45, proj: 15, esp: 6 },
};
// O contrato custa conforme o nível do campeão. Dá para chamar alguém até 3 níveis acima do seu.
export const precoCampeao = (nv) => Math.round((40 + nv * 25 + nv * nv * 1.5) / 5) * 5;
export const nivelMaxCampeao = (nv) => nv + 3;
export const servosMax = (nv) => Math.min(4, 1 + Math.floor(nv / 5));

// esp = inimigo especial (o Necromante pode levantar). proj = ataca de longe.
export const MONSTROS = {
  lobo: { nome: 'Lobo das Fendas', hp: 34, dano: 6, vel: 5.3, alc: 1.8, cd: 1.1, xp: 11, ouro: 3, r: 0.6 },
  aranha: { nome: 'Aranha de Cripta', hp: 26, dano: 5, vel: 4.6, alc: 1.7, cd: 0.9, xp: 10, ouro: 3, r: 0.7 },
  serpente: { nome: 'Serpente de Jade', hp: 42, dano: 8, vel: 3.4, alc: 8.5, cd: 1.7, xp: 17, ouro: 5, r: 0.6, proj: 11 },
  orc: { nome: 'Orc', hp: 72, dano: 11, vel: 3.9, alc: 2.2, cd: 1.3, xp: 24, ouro: 8, r: 0.7 },
  caido: { nome: 'Cavaleiro Caído', hp: 66, dano: 11, vel: 3.7, alc: 2.3, cd: 1.25, xp: 22, ouro: 7, r: 0.6 },
  vulto: { nome: 'Vulto', hp: 40, dano: 10, vel: 3.5, alc: 9, cd: 1.8, xp: 20, ouro: 7, r: 0.5, proj: 11 },
  alfa: { nome: 'Lobo Alfa', hp: 190, dano: 10, vel: 5.6, alc: 2.2, cd: 1, xp: 70, ouro: 25, r: 0.9, esp: 1 },
  tecela: { nome: 'Aranha Tecelã', hp: 170, dano: 9, vel: 4.6, alc: 2.4, cd: 0.9, xp: 65, ouro: 22, r: 1.1, esp: 1 },
  guardiao: { nome: 'Guardião da Cripta', hp: 260, dano: 15, vel: 3.8, alc: 2.6, cd: 1.3, xp: 95, ouro: 34, r: 0.8, esp: 1 },
  xama: { nome: 'Xamã Orc', hp: 210, dano: 14, vel: 3.6, alc: 9, cd: 1.6, xp: 95, ouro: 34, r: 0.8, esp: 1, proj: 12 },
  fenrir: { nome: 'Garra Cinzenta', hp: 520, dano: 14, vel: 5.2, alc: 3, cd: 1.1, xp: 260, ouro: 90, r: 1.6, esp: 1, chefe: 1, chama: 'lobo' },
  minotauro: { nome: 'Minotauro', hp: 820, dano: 19, vel: 4.2, alc: 3.4, cd: 1.5, xp: 340, ouro: 130, r: 1.5, esp: 1, chefe: 1, chama: 'caido' },
  basilisco: { nome: 'Basilisco', hp: 900, dano: 20, vel: 3.4, alc: 9.5, cd: 1.6, xp: 420, ouro: 170, r: 1.7, esp: 1, chefe: 1, chama: 'serpente', proj: 13 },
  dragao: { nome: 'Dragão Rubro', hp: 1500, dano: 25, vel: 3.8, alc: 5, cd: 1.7, xp: 700, ouro: 300, r: 2.4, esp: 1, chefe: 1, chama: 'orc', sopro: 1 },
};
export const MASMORRAS = {
  covil: { nome: 'Covil das Fendas', nv: 0, txt: 'Lobos e aranhas. O primeiro passo de todo mundo.', gente: ['lobo', 'aranha'], elite: ['alfa', 'tecela'], chefe: 'fenrir', cor: 0x4aa8ff, salas: 4 },
  cripta: { nome: 'Cripta dos Caídos', nv: 4, txt: 'Cavaleiros que não descansam e o Minotauro no labirinto.', gente: ['caido', 'aranha', 'vulto'], elite: ['guardiao', 'tecela'], chefe: 'minotauro', cor: 0xb06cff, salas: 5 },
  ninho: { nome: 'Ninho de Jade', nv: 8, txt: 'Serpentes de veneno guardam o Basilisco.', gente: ['serpente', 'orc', 'aranha'], elite: ['xama', 'guardiao'], chefe: 'basilisco', cor: 0x2dffb3, salas: 5 },
  pico: { nome: 'Pico do Dragão', nv: 13, txt: 'Orcs juram proteger o Dragão Rubro.', gente: ['orc', 'vulto', 'lobo'], elite: ['xama', 'alfa'], chefe: 'dragao', cor: 0xff7a3c, salas: 6 },
};
export const CHEFES_TORRE = ['fenrir', 'minotauro', 'basilisco', 'dragao'];

export const MISSOES = [
  { id: 'm1', nome: 'As primeiras presas', txt: 'Derrote 10 Lobos das Fendas.', alvo: 'lobo', n: 10, xp: 60, ouro: 40 },
  { id: 'm2', nome: 'Teia no caminho', txt: 'Derrote 12 Aranhas de Cripta.', alvo: 'aranha', n: 12, xp: 80, ouro: 50 },
  { id: 'm3', nome: 'O dono do covil', txt: 'Vença o Garra Cinzenta no Covil das Fendas.', alvo: 'fenrir', n: 1, xp: 160, ouro: 120, item: 2 },
  { id: 'm4', nome: 'Descanso aos caídos', txt: 'Derrote 15 Cavaleiros Caídos.', alvo: 'caido', n: 15, xp: 260, ouro: 160 },
  { id: 'm5', nome: 'O labirinto', txt: 'Vença o Minotauro.', alvo: 'minotauro', n: 1, xp: 420, ouro: 260, item: 2 },
  { id: 'm6', nome: 'Subir a torre', txt: 'Chegue ao andar 5 da Torre.', alvo: 'torre5', n: 1, xp: 420, ouro: 260, item: 2 },
  { id: 'm7', nome: 'Veneno de jade', txt: 'Derrote 15 Serpentes de Jade.', alvo: 'serpente', n: 15, xp: 620, ouro: 320 },
  { id: 'm8', nome: 'Olhar de pedra', txt: 'Vença o Basilisco.', alvo: 'basilisco', n: 1, xp: 900, ouro: 480, item: 3 },
  { id: 'm9', nome: 'A queda do Rubro', txt: 'Vença o Dragão Rubro.', alvo: 'dragao', n: 1, xp: 1800, ouro: 1000, item: 4 },
];
export const FRASES = ['Olá!', 'Vamos juntos?', 'Bora para a masmorra!', 'Preciso de cura', 'Cuidado!', 'Boa!', 'Quer trocar?', 'Obrigado!'];

export const RARIDADES = [{ nome: 'Comum', cor: '#c9d2e3', m: 1 }, { nome: 'Incomum', cor: '#5fe08a', m: 1.25 }, { nome: 'Raro', cor: '#59b6ff', m: 1.6 }, { nome: 'Épico', cor: '#c98bff', m: 2.05 }, { nome: 'Lendário', cor: '#ffc93a', m: 2.7 }];
export const ESPACOS = { arma: 'Arma', armadura: 'Armadura', elmo: 'Elmo', anel: 'Anel' };
export const POCOES = { vida: { nome: 'Poção de Vida', txt: 'Recupera 45% da vida.', preco: 12 }, mana: { nome: 'Poção de Mana', txt: 'Recupera 50% da mana.', preco: 10 } };
const SOBRENOME = ['do Aprendiz', 'do Caçador', 'da Fenda', 'do Crepúsculo', 'do Rei Antigo'];
export function novoItem(espaco, nv, rar, classe) {
  const m = RARIDADES[rar].m, i = { espaco, nv, rar, classe: espaco === 'arma' ? classe : null, at: {} };
  if (espaco === 'arma') i.at.dano = Math.round((4 + nv * 1.7) * m);
  if (espaco === 'armadura') { i.at.vida = Math.round((14 + nv * 6) * m); i.at.def = Math.round((2 + nv * 0.7) * m); }
  if (espaco === 'elmo') { i.at.vida = Math.round((8 + nv * 3.5) * m); i.at.mana = Math.round((6 + nv * 2.5) * m); }
  if (espaco === 'anel') { i.at.crit = 2 + rar * 3; i.at.dano = Math.round((1 + nv * 0.5) * m); }
  const base = espaco === 'arma' ? CLASSES[classe].arma : { armadura: 'Armadura', elmo: 'Elmo', anel: 'Anel' }[espaco];
  i.nome = `${base} ${SOBRENOME[rar]}`;
  return i;
}
export const valorItem = (i) => Math.round((10 + i.nv * 7) * RARIDADES[i.rar].m ** 2.2);

export const xpPara = (nv) => Math.round(45 + 38 * nv ** 1.65); // do nível nv para o seguinte
// Equipe: 4 profissões diferentes, cada um ganha como se caçasse sozinho. Sem as 4, ganha menos.
export function parteXp(classes) { if (classes.length < 2) return 1; const d = new Set(classes).size; return d >= 4 ? 1 : d === 3 ? 0.75 : d === 2 ? 0.5 : 0.25; }
export function forca(classe, nv, itens) {
  const c = CLASSES[classe], s = { hp: c.hp + c.hpn * nv, mp: c.mp + c.mpn * nv, dano: c.dano + c.danon * nv, def: c.def + nv * 0.5, crit: 5 };
  for (const i of itens) { const a = i.at; s.hp += a.vida || 0; s.mp += a.mana || 0; s.dano += a.dano || 0; s.def += a.def || 0; s.crit += a.crit || 0; }
  s.hp = Math.round(s.hp); s.mp = Math.round(s.mp); s.dano = Math.round(s.dano * 10) / 10; s.def = Math.round(s.def); return s;
}

// ───── mapas ─────
export function sorteio(semente) { let a = semente >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rect = (x, z, w, h, s) => ({ x0: x - w, x1: x + w, z0: z - h, z1: z + h, s });
export function mapaCidade() {
  return { tipo: 'cidade', rects: [rect(0, 0, 24, 20, 0)], entrada: { x: 0, z: 8 },
    pil: [{ x: 0, z: 0, r: 3.1 }, { x: -13.5, z: -6.5, r: 1.6 }, { x: -13.5, z: 6, r: 1.6 }, { x: 13.5, z: 6, r: 1.6 }, { x: -20, z: 16, r: 2 }, { x: 20, z: 16, r: 2 }],
    npcs: [{ id: 'ferreiro', nome: 'Bruno, o ferreiro', x: -11, z: -5 }, { id: 'pocoes', nome: 'Lia, das poções', x: -11, z: 6 }, { id: 'mercado', nome: 'Mercado dos jogadores', x: 11, z: 6 }, { id: 'missoes', nome: 'Anciã Mirela', x: 11, z: -5 }, { id: 'campeoes', nome: 'Dario, dos campeões', x: 6.5, z: 11.5 }],
    portais: [{ id: 'masmorra', nome: 'Portal das masmorras', x: -5, z: -16.5 }, { id: 'torre', nome: 'Torre', x: 6, z: -16.5 }] };
}
export function mapaMasmorra(semente, n) {
  const r = sorteio(semente), rects = [], salas = [], pil = []; let x = 0, z = 0, w = 9, h = 8, lado = 0;
  for (let i = 0; i < n; i++) {
    const fim = i === n - 1, nw = fim ? 14 : 8 + r() * 3, nh = fim ? 13 : 8 + r() * 2;
    if (i) {
      let dir = 'N'; if (!fim && !lado && r() < 0.5) dir = r() < 0.5 ? 'L' : 'O'; lado = dir !== 'N';
      if (dir === 'N') { const nz = z - h - 8 - nh; rects.push({ x0: x - 2.4, x1: x + 2.4, z0: nz + nh - 2, z1: z - h + 0.5, s: i, cor: 'z' }); z = nz; } else { const q = dir === 'L' ? 1 : -1, nx = x + q * (w + 8 + nw); const a = x + q * (w - 0.5), b = nx - q * (nw - 2); rects.push({ x0: Math.min(a, b), x1: Math.max(a, b), z0: z - 2.4, z1: z + 2.4, s: i, cor: 'x' }); x = nx; }
    }
    w = nw; h = nh; const s = rect(x, z, w, h, i); s.sala = i; rects.push(s); salas.push({ x, z, w, h });
    if (i) for (const [a, b] of fim ? [[-0.6, -0.55], [0.6, -0.55], [-0.6, 0.55], [0.6, 0.55]] : [[-0.5, -0.45], [0.5, -0.45], [-0.5, 0.45], [0.5, 0.45]].filter(() => r() < 0.6)) pil.push({ x: x + a * w, z: z + b * h, r: 0.85 });
  }
  return { tipo: 'masmorra', rects, salas, pil, entrada: { x: 0, z: 4 } };
}
export function mapaTorre(semente) { const r = sorteio(semente), pil = []; const k = 4 + Math.floor(r() * 3); for (let i = 0; i < k; i++) { const a = (i / k) * 6.283 + r() * 0.4; pil.push({ x: Math.cos(a) * 8.5, z: Math.sin(a) * 8, r: 0.85 }); } const s = rect(0, 0, 14, 13, 0); s.sala = 0; return { tipo: 'torre', rects: [s], salas: [{ x: 0, z: 0, w: 14, h: 13 }], pil, entrada: { x: 0, z: 9 } }; }
const em = (m, x, z, ab) => m.rects.some((q) => q.s <= ab && x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
export const cabe = (m, x, z, r, ab) => em(m, x - r, z - r, ab) && em(m, x + r, z - r, ab) && em(m, x - r, z + r, ab) && em(m, x + r, z + r, ab);
export function anda(m, e, dx, dz, r, ab) {
  if (cabe(m, e.x + dx, e.z + dz, r, ab)) { e.x += dx; e.z += dz; } else if (cabe(m, e.x + dx, e.z, r, ab)) e.x += dx; else if (cabe(m, e.x, e.z + dz, r, ab)) e.z += dz;
  for (const p of m.pil) { const a = e.x - p.x, b = e.z - p.z, q = Math.hypot(a, b), k = p.r + r; if (q < k && q > 1e-4) { const nx = p.x + (a / q) * k, nz = p.z + (b / q) * k; if (cabe(m, nx, nz, r, ab)) { e.x = nx; e.z = nz; } } }
}
export const VISUAL = { pele: 5, cabelo: 8, corte: 3, pano: 8, metal: 5, olho: 6 };
export const visualCerto = (v) => { const o = {}; for (const k in VISUAL) { const n = Number(v && v[k]); o[k] = Number.isInteger(n) && n >= 0 && n < VISUAL[k] ? n : 0; } return o; };
