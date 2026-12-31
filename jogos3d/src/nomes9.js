// Nome do item → código, raridade do nome, atributo da pedra e elemento. Sem desenho aqui (o servidor e os testes também usam).
// Códigos: 1 a 15 (primeiros nomes), 16 a 30 (28/12/2026), 31 a 34 (só botas de velocidade).
export const FIM = [/Gast[oa]s?$/, /Simples$/, /do Aprendiz$/, /Firmes?$/, /da Vila$/, /do Vigia$/, /da Lua$/, /do Norte$/, /do Javali$/, /do Trovão$/, /da Meia-noite$/, /das Marés$/, /do Leão Dourado$/, /da Última Chama$/, /de Auraz$/,
  /Remendad[oa]s?$/, /Rústic[oa]s?$/, /do Viajante$/, /da Raposa$/, /do Ferreiro$/, /do Caçador$/, /do Corvo$/, /da Serpente$/, /de Cristal$/, /do Escorpião$/, /das Rosas$/, /do Minotauro$/, /do Dragão$/, /da Tempestade$/, /do Rei Fantasma$/,
  /do Mensageiro$/, /do Vento$/, /do Raio$/, /Angelicais$/,
  /de Coral$/, /de Pérola$/, /do Tubarão$/, /da Sereia$/, /do Abismo Azul$/, /da Rainha Afogada$/];
/** tesouros do mar (31/12/2026): só caem no País das Águas. Códigos 35 a 40, dois nomes por raridade */ export const MAR9 = [null, null, ['de Coral', 'de Pérola'], ['do Tubarão', 'da Sereia'], ['do Abismo Azul', 'da Rainha Afogada']];
/** finais por raridade: seis nomes em cada uma */
export const DE = [['Gasto', 'Simples', 'do Aprendiz', 'Remendado', 'Rústico', 'do Viajante'], ['Firme', 'da Vila', 'do Vigia', 'da Raposa', 'do Ferreiro', 'do Caçador'], ['da Lua', 'do Norte', 'do Javali', 'do Corvo', 'da Serpente', 'de Cristal'], ['do Trovão', 'da Meia-noite', 'das Marés', 'do Escorpião', 'das Rosas', 'do Minotauro'], ['do Leão Dourado', 'da Última Chama', 'de Auraz', 'do Dragão', 'da Tempestade', 'do Rei Fantasma']];
/** botas de velocidade: [nome, % de velocidade] por raridade */
export const BOTAS9 = [null, ['do Mensageiro', 16], ['do Vento', 22], ['do Raio', 28], ['Angelicais', 36]];
export const nivel9 = (c) => c <= 15 ? Math.floor((c - 1) / 3) : c <= 30 ? Math.floor((c - 16) / 3) : c <= 34 ? c - 30 : 2 + Math.floor((c - 35) / 2);
export const codigo = (i) => { if (!i) return 0; const k = FIM.findIndex((r) => r.test(i.n || '')); if (k >= 0) return k + 1; let h = 0; for (const c of String(i.id || i.n || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return Math.max(0, Math.min(4, i.r | 0)) * 3 + h % 3 + 1; };
export const JOIA = { atq: '#ff4632', def: '#48a4ff', vida: '#4fe07a', crit: '#c868ff', vel: '#ffd84a' };
export const DOM9 = ['atq', 'def', 'vida', 'def', 'vida', 'crit', 'crit', 'vida', 'atq', 'atq', 'crit', 'vida', 'atq', 'crit', 'def', 'vida', 'def', 'crit', 'crit', 'def', 'atq', 'crit', 'vida', 'def', 'crit', 'vida', 'atq', 'atq', 'crit', 'def', 'vel', 'vel', 'vel', 'vel', 'def', 'vida', 'atq', 'vida', 'crit', 'atq'];
const PECA = /^(arm|elmo|calca|bota|escudo)$/; export const pedraDe = (i) => i && PECA.test(i.s) ? DOM9[codigo(i) - 1] : null;
/** a pedra soma no atributo dela. Só em item novo: mudar os números de um item que já existe faz o servidor achar que é outro (lendasItens.js, chaveItem) */
export function poePedra(i) { const d = pedraDe(i); if (!d || !i.b || d === 'vel') return i; const f = [1, 1.35, 1.8, 2.4, 3.2][i.r] * (1 + (i.lv || 0) * .14); i.b[d] = (i.b[d] || 0) + (d === 'crit' ? [1, 1, 1, 2, 3][i.r] : Math.max(1, Math.round(f * (d === 'vida' ? 4 : .4)))); return i; }
// ── elementos nos itens: d = aumenta o dano, p = protege. Veneno conta como terra.
export const ELES = { fogo: ['Fogo', '#ff7a2a'], gelo: ['Gelo', '#7fdcff'], morte: ['Morte', '#a85aff'], terra: ['Terra', '#d8a468'], selva: ['Selva', '#5fd060'], energia: ['Energia', '#ffe04a'], sagrado: ['Luz', '#ffe9a0'] };
export const ehEl = (k) => /^[dp](fogo|gelo|morte|terra|selva|energia|sagrado)$/.test(k);
const DO_NOME = { 8: 'gelo', 9: 'terra', 10: 'energia', 11: 'morte', 14: 'fogo', 15: 'sagrado', 20: 'fogo', 23: 'terra', 24: 'gelo', 25: 'terra', 26: 'selva', 27: 'terra', 28: 'fogo', 29: 'energia', 30: 'morte', 35: 'gelo', 36: 'sagrado', 37: 'terra', 38: 'gelo', 39: 'morte', 40: 'energia' };
export const elNome = (cod) => DO_NOME[cod] || null;
export const LIVRO = { mago: ['fogo', 'gelo'], necro: ['morte'], druida: ['terra', 'selva'] }, usaLivro = (c) => !!LIVRO[c];
export const PROT9 = [2, 3, 4, 6, 8], ANEL9 = [3, 4, 6, 8, 10], DANO9 = [6, 9, 13, 18, 25], MAGIA9 = [2, 4, 6, 9, 12], RMANA9 = [10, 16, 24, 34, 45];
/** colares: ordem fixa (o número vai para os aliados) e a figura do pingente */
export const COL9 = { leao: 'leao', urso: 'garra', tartaruga: 'casco', falcao: 'asas', dragao: 'dragao', fenix: 'anjo', fortuna: 'moeda', chama: 'fogo', geada: 'cristais', tumba: 'caveira', rocha: 'touro', floresta: 'rosas', trovoada: 'tempestade', fonte: 'concha', muralha: 'torre' }, COLK = Object.keys(COL9);
export const codColar = (i) => i && COL9[i.t] ? COLK.indexOf(i.t) * 5 + Math.min(4, i.r | 0) + 1 : 0;
export const elLivro = (classe, cod) => { const l = LIVRO[classe]; return l ? l[cod % l.length] : null; };
/** elemento com que cada criatura bate, pelo nome */
const BATE = [['gelo', /gelo|neve|geada|fenrir|glaci/i], ['fogo', /fogo|dragão|dragao|demôn|demon|diab|infern|fênix|magma|chama|brasa|azmarot|cérbero|cerbero/i], ['morte', /esquel|osso|mort|necro|vulto|brux|caíd|fantasma|lich|sombr|negr|rei /i], ['energia', /harpia|raio|tempest|energia|trov/i], ['terra', /aranha|serpente|hidra|verme|tecel|matriarca|medusa|golem|troll|minotauro|ciclope|escorp|terra/i]];
export const bateCom = (nome) => (BATE.find(([, r]) => r.test(nome || '')) || [])[0] || null;
export const NOMES9 = FIM.length, V_ITENS = 5; // V_ITENS: aumente quando refizer os ícones (public/lendas-itens-*.webp)
