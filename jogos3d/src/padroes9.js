// Mecânica própria de cada chefe das ilhas (31/12/2026, item 269): cada um tem três golpes só dele, com fala, desenho no chão e jeito de escapar.
// Os desenhos (PAD) são poucos e bem ensaiados; o que muda de chefe para chefe é a combinação, o elemento, o ritmo e a fala. O chão racha ou empoça antes de estourar: o aviso está sempre na tela.
import { TRINCA } from './magias9.js';
const S = Math.sin, C = Math.cos, P2 = 6.283;
/** f, e, n = dano, A = alvo, b = bravo, ch(x, z, raio, demora, força) */
const PAD = {
  aneis: ['Onde o chão racha vai estourar: entre, saia e entre de novo!', (f, e, A, b, ch) => { const x = e.x, z = e.z, rz = e.raio; f.mira(e, 'magia', b ? 4 : 4.4, .9, null); for (let v = 0; v < (b ? 4 : 3); v++) f.dep(e, 250 + v * 1250, () => { f.som.voa(); if (v % 2 === 0) ch(x, z, rz + 3, 1.05, 1.05); else for (const [r, k] of [[rz + 5.3, 13], [rz + 8.2, 17]]) for (let i = 0; i < k; i++) { const a = i / k * P2; ch(x + S(a) * r, z + C(a) * r, 1.8, 1.05, .9); } treme(f, e, 1050); }); }],
  varre: ['O golpe está girando: corra na frente dele ou fique nas costas!', (f, e, A, b, ch) => { gira(e, A); const s = f.R() < .5 ? 1 : -1, a0 = e.rot - s * .7, x = e.x, z = e.z; f.mira(e, 'magia', 1.6, .45, () => f.som.voa()); for (let i = 0; i < (b ? 32 : 25); i++) f.dep(e, 700 + i * 100, () => { const a = a0 + s * i * .14; e.rot = a; for (const k of [1.2, 3.3, 5.5, 7.8]) ch(x + S(a) * (e.raio + k), z + C(a) * (e.raio + k), .9 + k * .11, .22, .34); }); }],
  faixas: ['Ache a faixa livre!', (f, e, A, b, ch) => { gira(e, A); const a = e.rot, x0 = e.x, z0 = e.z, sa = S(a), ca = C(a); f.mira(e, 'forte', 1.1, .5, () => f.som.voa()); for (let v = 0; v < (b ? 3 : 2); v++) f.dep(e, 600 + v * 1350, () => { const livre = Math.floor(f.R() * 5) - 2; for (let q = -2; q <= 2; q++) { if (q === livre) continue; for (let i = 0; i < 8; i++) { const d = i * 2.2 - 1.5, u = q * 2.9; ch(x0 + sa * d + ca * u, z0 + ca * d - sa * u, 1.42, .95 + i * .05, .8); } } treme(f, e, 1000); }); }],
  cruz: ['A cruz muda de lado: fique no meio de dois braços!', (f, e, A, b, ch) => { gira(e, A); const g = e.rot, x = e.x, z = e.z; f.mira(e, 'terremoto', 1.3, .5, () => f.som.quebra()); for (let v = 0; v < (b ? 4 : 3); v++) f.dep(e, 250 + v * 950, () => { for (let k = 0; k < 4; k++) { const a = g + k * 1.571 + (v % 2 ? .785 : 0); for (let i = 0; i < 6; i++) ch(x + S(a) * (e.raio + .8 + i * 1.75), z + C(a) * (e.raio + .8 + i * 1.75), 1.12 + i * .08, .85 + i * .03, .85); } treme(f, e, 850); }); }],
  xadrez: ['Pise onde o chão está inteiro e depois troque de lugar!', (f, e, A, b, ch) => { const x = A.x, z = A.z; f.mira(e, 'uivo', 1.3, .5, () => f.som.voa()); for (let v = 0; v < (b ? 3 : 2); v++) f.dep(e, 300 + v * 1350, () => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((i + j + v & 1) === 0) ch(x + i * 3, z + j * 3, 1.6, 1.15, .95); treme(f, e, 1150); }); }],
  refugio: ['Só um lugar está a salvo: corra para o chão inteiro!', (f, e, A, b, ch) => { const x = A.x, z = A.z, g = f.R() * P2, d = 4.2, sx = x + S(g) * d, sz = z + C(g) * d; f.mira(e, 'uivo', 2.2, .85, null); f.dep(e, 200, () => { f.som.poder(); for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const u = x + i * 2.9, w = z + j * 2.9; if (Math.hypot(i, j) < 3.3 && Math.hypot(u - sx, w - sz) > 2.9) ch(u, w, 1.75, b ? 1.55 : 1.85, 1.35); } treme(f, e, b ? 1550 : 1850, .8); }); }],
  caca: ['Não pare de andar! O golpe cai onde você está.', (f, e, A, b, ch) => { f.mira(e, 'uivo', 1.2, .5, () => f.som.voa()); for (let v = 0; v < (b ? 7 : 5); v++) f.dep(e, 200 + v * 480, () => { for (const q of f.alvos(e)) ch(q.x, q.z, 1.6, .72, .8); }); }],
  cerca: ['Está fechando em volta: ache a saída!', (f, e, A, b, ch) => { f.mira(e, 'magia', 1.3, .4, null); for (const q of f.alvos(e)) { const x = q.x, z = q.z, g = f.R() * P2; for (const [r, d] of [[4.7, .75], [3.1, 1.2], [1.3, 1.65]]) { const k = Math.round(r * 2.4); for (let i = 0; i < k; i++) { const a = i / k * P2; if (Math.abs(Math.atan2(S(a - g), C(a - g))) < .62) continue; ch(x + S(a) * r, z + C(a) * r, 1.05, d, .75); } } } if (b) f.dep(e, 2100, () => { for (const q of f.alvos(e)) ch(q.x, q.z, 1.9, .8, .9); }); }],
  parede: ['Uma parede vem vindo: passe pelo vão!', (f, e, A, b, ch) => { gira(e, A); const a = e.rot, x0 = e.x, z0 = e.z, sa = S(a), ca = C(a); f.mira(e, 'terremoto', 1.3, .5, () => f.som.voa()); for (let v = 0; v < (b ? 3 : 2); v++) { const p = (f.R() - .5) * 8; for (let i = 0; i < 8; i++) f.dep(e, 350 + v * 1500 + i * 170, () => { for (let q = -4; q <= 4; q++) { const u = q * 2; if (Math.abs(u - p) < 1.9) continue; const d = i * 1.8 - 1; ch(x0 + sa * d + ca * u, z0 + ca * d - sa * u, 1.1, .5, .75); } }); } }],
  investe: ['Ele vai atravessar a sala: saia da frente e do rastro!', (f, e, A, b, ch) => { const um = (v) => { const l = f.alvos(e), q = l[v % Math.max(1, l.length)] || A; gira(e, q); const a = e.rot, x0 = e.x, z0 = e.z, L = Math.min(12, Math.hypot(q.x - x0, q.z - z0) + 2.5); f.mira(e, 'investe', 1.05, .95, null); f.som.voa(); for (let i = 1; i <= 12; i++) f.dep(e, 420 + i * 32, () => { e.x = x0 + S(a) * L * i / 12; e.z = z0 + C(a) * L * i / 12; f.limita(e); if (i % 3 === 0) { f.bate9(e, e.raio + .9, .7); ch(e.x, e.z, 1.35, .75, .7); } }); if (v + 1 < (b ? 3 : 2)) f.dep(e, 1150, () => um(v + 1)); }; um(0); }],
  espiral: ['A espiral abre para fora: ande para o lado contrário dela!', (f, e, A, b, ch) => { const x = e.x, z = e.z, g = f.R() * P2, s = f.R() < .5 ? 1 : -1; f.mira(e, 'uivo', 1.6, .5, () => f.som.voa()); for (let i = 0; i < 18; i++) f.dep(e, 200 + i * 110, () => { for (let w = 0; w < (b ? 3 : 2); w++) { const a = g + s * i * .42 + w / (b ? 3 : 2) * P2, r = e.raio + .6 + i * .5; ch(x + S(a) * r, z + C(a) * r, 1.35, .7, .7); } }); }],
  leque: ['O chão abre em leque: fique entre os riscos!', (f, e, A, b, ch) => { gira(e, A); const a0 = e.rot, x0 = e.x, z0 = e.z; f.mira(e, 'terremoto', 1.25, .5, () => f.som.crava()); for (const v of b ? [0, 1] : [0]) for (const q of [-.9, -.45, 0, .45, .9]) for (let i = 1; i <= 8; i++) f.dep(e, 200 + v * 1000 + i * 90, () => { const a = a0 + q + v * .225; ch(x0 + S(a) * (e.raio + i * 1.45), z0 + C(a) * (e.raio + i * 1.45), .95 + i * .05, .6, .75); }); }],
  metade: ['Metade da sala vai estourar: atravesse e depois volte!', (f, e, A, b, ch) => { gira(e, A); const a = e.rot, x0 = A.x, z0 = A.z, sa = S(a), ca = C(a); f.mira(e, 'magia', 1.4, .5, () => f.som.poder()); const s0 = f.R() < .5 ? 1 : -1; for (let v = 0; v < (b ? 3 : 2); v++) f.dep(e, 200 + v * 1600, () => { const s = v % 2 ? -s0 : s0; for (let i = 0; i < 3; i++) for (let j = -3; j <= 3; j++) { const u = s * (1.6 + i * 2.9), d = j * 2.8; ch(x0 + sa * d + ca * u, z0 + ca * d - sa * u, 1.75, 1.35, 1.05); } treme(f, e, 1350); }); }],
  estrela: ['A estrela risca o chão: ache o vão entre as pontas!', (f, e, A, b, ch) => { const x = A.x, z = A.z; f.mira(e, 'magia', 1.4, .5, () => f.som.poder()); for (let v = 0; v < (b ? 2 : 1); v++) f.dep(e, 200 + v * 1500, () => { const g = f.R() * P2, R = 6.6, p = [0, 1, 2, 3, 4].map((i) => [x + S(g + i * 1.2566) * R, z + C(g + i * 1.2566) * R]); for (let i = 0; i < 5; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 2) % 5]; for (let k = 0; k < 7; k++) ch(ax + (bx - ax) * k / 7, az + (bz - az) * k / 7, .95, 1.1 + k * .04, .85); } treme(f, e, 1150); }); }],
  pocas: ['Estes lugares ficam perigosos: lute longe deles!', (f, e, A, b, ch) => { f.mira(e, 'uivo', 1.2, .5, () => f.som.voa()); const l = f.alvos(e), p = Array.from({ length: b ? 7 : 5 }, (_, i) => { const q = l[i % l.length] || A, a = f.R() * P2, r = i < l.length ? 0 : 2.8 + f.R() * 4; return [q.x + S(a) * r, q.z + C(a) * r]; }); for (let v = 0; v < 5; v++) f.dep(e, 250 + v * 900, () => { for (const [x, z] of p) ch(x, z, 1.75, .85, .6); }); }],
  some: ['Ele sumiu! Saia de perto de onde você estava.', (f, e, A, b, ch) => { const l = f.alvos(e), um = (v) => { const q = l[v % Math.max(1, l.length)] || A; f.some(e, q, 480); f.mira(e, 'soco2', 1.5, .45, () => { f.bate9(e, e.raio + 2.3, 1); f.som.bate(); }); f.dep(e, 520, () => { for (let i = 0; i < 6; i++) { const a = i * 1.047; ch(e.x + S(a) * 4.4, e.z + C(a) * 4.4, 1.25, .95, .75); } }); if (v + 1 < (b ? 3 : 1)) f.dep(e, 1500, () => { gira(e, A); um(v + 1); }); }; um(0); }] };
const gira = (e, A) => { e.rot = Math.atan2(A.x - e.x, A.z - e.z); }, treme = (f, e, ms, q = .5) => f.dep(e, ms, () => { f.som.quebra(); f.J.trem = Math.max(f.J.trem, q); });
/** quem usa o quê: elemento e três golpes [desenho, fala, elemento diferente?]; quarto valor = quem ele chama para ajudar */
const D = (c, a, b, d, ajuda) => ({ c, l: [a, b, d].map((s) => s.split('|')), ajuda });
export const CHEFE9 = {
  // Fundo do mar
  'Almirante Coralino': D('gelo', 'faixas|Bombordo, estibordo, fogo!', 'investe|Abordagem!', 'cruz|A rosa dos ventos!|prata', ['Marujos!', 'tritao', 'tritao']),
  'Mãe das Lulas': D('veneno', 'espiral|Tinta!|sombra', 'cerca|Oito braços, um abraço!', 'pocas|O fundo borbulha!'),
  'Rainha Afogada do Abismo': D('gelo', 'parede|A maré obedece a mim!', 'refugio|Afoguem-se comigo!', 'metade|Este lado é do mar!|sombra', ['Levantem, minha corte!', 'sereia', 'tritao']),
  // Ilha 1 e subida
  'Avó das Aranhas': D('teia', 'cerca|Fiquem para o jantar!', 'pocas|Meus ovos estão com fome!|veneno', 'some|Do teto eu vejo tudo!', ['Acordem, netinhas!', 'aranha', 'aranha']),
  'Coveiro Mudo': D('sombra', 'faixas|Cinco covas abertas.', 'caca|A pá já sabe o seu nome.', 'some|Shhh...', ['De pé, meus vizinhos.', 'osso', 'osso']),
  'Conde Corvane': D('sangue', 'some|A noite me leva até você!', 'aneis|Um baile em volta de mim!', 'metade|Fechem as cortinas!|sombra'),
  Hroldar: D('gelo', 'cruz|O gelo parte onde eu bato!', 'refugio|O inverno eterno!', 'investe|Nada me esquenta!'),
  'Alta Sacerdotisa': D('veneno', 'espiral|A serpente dança!', 'cerca|A cobra aperta!', 'pocas|Bebam da taça verde!'),
  'Mestre Gargalhada': D('raio', 'xadrez|O tabuleiro é meu!', 'estrela|A estrela do espetáculo!|ouro', 'some|Abracadabra!|sombra'),
  'Astrônoma Cega': D('prata', 'estrela|Eu ouço a estrela cair!', 'refugio|O céu inteiro vem abaixo!', 'espiral|A galáxia gira!|ouro'),
  Magmor: D('brasa', 'cruz|A montanha racha!', 'pocas|Lava viva!', 'refugio|Erupção!'),
  'Cavaleiro Caído': D('folha', 'investe|Pela vila que caiu!', 'faixas|As raízes marcham!', 'leque|A espada lembra!|prata'),
  Nivara: D('raio', 'varre|O primeiro sopro do mundo!|gelo', 'refugio|A tempestade branca!|gelo', 'caca|Raios, escutem!'),
  // Serra dos Trolls
  Grimbok: D('pedra', 'faixas|Cada faixa tem um preço!', 'metade|Metade da ponte é minha!', 'investe|Pagou, não pagou, apanhou!'),
  'Ferreiro Ciclope': D('brasa', 'cruz|A bigorna marca o chão!', 'varre|O olho da forja!', 'pocas|Ferro derretido!'),
  Asterion: D('pedra', 'investe|O labirinto sou eu!', 'parede|As paredes andam!', 'cerca|Não existe saída!'),
  'Presa de Orco': D('sangue', 'investe|Sinto o seu medo!', 'some|A matilha caça em silêncio!|sombra', 'leque|Garras de guerra!', ['Matilha!', 'lobo', 'lobo']),
  Orco: D('brasa', 'refugio|Todo juramento quebrado queima!', 'cruz|Castigo nos quatro cantos!', 'caca|Eu sei onde você mora!|sangue'),
  'Guardiã dos Espinhos': D('folha', 'parede|A cerca viva cresce!', 'cerca|Espinhos, abracem!', 'leque|As roseiras têm sede!|sangue', ['Filhas da sombra!', 'aranha', 'aranha']),
  Andvar: D('ouro', 'pocas|Não pise no meu ouro!', 'aneis|A corrente aperta e solta!|pedra', 'faixas|Conte as moedas!'),
  'O Sonhador': D('sombra', 'xadrez|O sonho troca o chão!', 'metade|Metade dorme, metade acorda!', 'refugio|Só um sonho é bom!'),
  'Lâmina Gêmea': D('sangue', 'some|Qual de nós é real?|sombra', 'leque|Mil adagas!', 'investe|Dois cortes, um grito!'),
  'Matriarca Nyssara': D('sombra', 'estrela|A estrela da corte!|raio', 'refugio|Ajoelhe onde eu mandar!', 'espiral|A noite dá voltas!'),
  'Baba Yaga': D('folha', 'investe|O pilão voa!|osso', 'xadrez|A casa pisa forte!|pedra', 'pocas|A sopa derramou!|veneno'),
  Cuca: D('veneno', 'espiral|Nana, neném...', 'metade|Quem não dorme, foge!', 'varre|A Cuca vem pegar!'),
  Circe: D('raio', 'cerca|Entre na minha festa!|folha', 'estrela|Virem porquinhos!', 'pocas|Um brinde de veneno!|veneno'),
  Celeno: D('raio', 'faixas|Mergulho das cinco penas!', 'caca|Ladra de coragem!', 'espiral|O vento gira comigo!|prata'),
  'Sombra de Hécate': D('sombra', 'cruz|Escolha um caminho!', 'some|Eu estou nas três estradas!', 'estrela|As tochas se cruzam!|brasa'),
  // Dragões
  'Mãe Escamaverde': D('folha', 'cerca|Ninguém toca nos meus ovos!', 'varre|Respirem a floresta!|veneno', 'parede|Raízes velhas, andem!', ['Filhotes!', 'filhote', 'filhote']),
  'Alto Servo Kharzed': D('brasa', 'estrela|O selo do dragão!', 'pocas|Sangue que ferve!', 'xadrez|O templo escolhe quem queima!'),
  Vharon: D('gelo', 'varre|Sopro branco!', 'refugio|Congelem onde estão!', 'faixas|Cinco rachaduras no lago!'),
  Nyxara: D('sombra', 'some|A noite tem asas!', 'varre|Sopro sem luz!', 'metade|Metade do mundo no escuro!'),
  Ignarok: D('chama', 'aneis|As coroas dos sete reis!|ouro', 'varre|Mar de fogo!', 'refugio|O ouro não salva ninguém!'),
  Karnoth: D('osso', 'leque|Costelas do chão!', 'varre|Meu fogo morreu frio!|sombra', 'cerca|Voltei para levar vocês!', ['Ossos velhos, de pé!', 'osso', 'osso']),
  Pirrana: D('chama', 'pocas|Meu coração derrama!', 'varre|Queimem no meu peito!', 'cruz|A fornalha racha!|brasa'),
  Zefiria: D('raio', 'investe|Tente me ver passar!', 'espiral|O vento é meu ninho!|folha', 'faixas|Voo rasante!'),
  Glacior: D('gelo', 'xadrez|O espelho troca de lado!', 'metade|Metade é reflexo!|prata', 'varre|Vidro quente, vidro frio!'),
  Aurion: D('ouro', 'pocas|Largue a moeda!', 'refugio|O tesouro cobra!|chama', 'aneis|Coroas no chão!'),
  // Reino dos Mortos
  'Glutão da Vala': D('veneno', 'pocas|Buuurp!', 'investe|Comida!', 'aneis|A barriga vai abrir!'),
  'Mestre Osvalt': D('osso', 'xadrez|Primeira lição: anatomia!', 'parede|Turma, em fila!', 'estrela|Decorem este desenho!|sombra', ['Alunos, levantem!', 'osso', 'osso']),
  'Dama do Véu Frio': D('gelo', 'espiral|Dance comigo a última valsa!|prata', 'some|Atrás do véu...', 'caca|Uma lágrima para cada um!'),
  'Bispo Descarnado': D('osso', 'cruz|Recebam a bênção!', 'refugio|Só um banco está livre!|sombra', 'faixas|Procissão!'),
  Malgor: D('prata', 'refugio|O trono decide quem vive!|sombra', 'estrela|Os seis reinos riscados!', 'cerca|Minhas mãos não morrem!', ['Meu exército!', 'osso', 'brutamonte']),
  // Abismo
  Lilura: D('sangue', 'cerca|Vem mais perto, doçura!', 'espiral|Dança comigo!', 'metade|De que lado bate o seu coração?|raio'),
  'Carrasco Brazul': D('brasa', 'faixas|Cinco correntes!', 'cruz|A sentença!', 'investe|Cabeça baixa!'),
  Umbragor: D('sombra', 'metade|O abismo abre a boca!', 'refugio|Eu apago a última luz!', 'leque|Rachaduras do fosso!|brasa'),
  // Serra, caminho novo
  'Ulfa do Caldeirão': D('veneno', 'pocas|Provem o caldo!', 'xadrez|Pratos na mesa!|pedra', 'investe|Volta para a panela!'),
  'O Eco': D('gelo', 'aneis|Eco... eco... eco...', 'some|Estou aqui... aqui...', 'parede|A caverna responde!|pedra'),
  Rangedor: D('osso', 'faixas|A barragem quebra!', 'leque|Croc! Croc!', 'parede|Lá vem a enchente de ossos!'),
  Skoll: D('prata', 'some|A lua me cobre!', 'investe|Corro mais que o sol!', 'aneis|Uivo que derruba neve!|gelo', ['Irmãos!', 'lobogelo', 'lobogelo']),
  'Os Dois Irmãos de Pedra': D('pedra', 'metade|Um lado é meu, o outro é dele!', 'cruz|Juntos!', 'cerca|Abraço de irmão!'),
  // Orcs, caminho novo
  'Domadora Urzak': D('sangue', 'investe|Ao meu chicote!', 'leque|Estalo!', 'cerca|Para o curral!', ['Soltem as feras!', 'lobo', 'ursopardo']),
  'Capataz Drugar': D('pedra', 'faixas|Cinco túneis!', 'refugio|O teto vai cair!', 'parede|Trabalhem!'),
  Mogra: D('prata', 'estrela|O desenho dos avós!|osso', 'pocas|Os mortos seguram os pés!', 'espiral|A fumaça conta tudo!|sombra', ['Venham falar!', 'osso', 'osso']),
  Táuron: D('pedra', 'investe|Eu não recuo!', 'aneis|Pisão!', 'metade|Sai da minha metade!'),
  Vharg: D('sangue', 'parede|Mil escudos, em frente!|pedra', 'cruz|Machado dos quatro ventos!', 'refugio|O último de pé vence!'),
  // Elfos Negros, caminho novo
  'Mãe Aracnis': D('teia', 'parede|O fio não tem fim!', 'cerca|Casulo!', 'xadrez|A trama fecha!', ['Fiandeiras!', 'aranha', 'aranha']),
  'O Mercador sem Rosto': D('ouro', 'pocas|Tudo tem um preço!', 'some|Troco o seu lugar pelo meu!|sombra', 'metade|Pague metade!'),
  Astrel: D('prata', 'refugio|Fiz um pedido: que tudo caia!', 'estrela|A minha estrela apagou aqui!', 'caca|Cadentes!|raio'),
  'Mestre Sorn': D('sangue', 'leque|Primeira lâmina!', 'some|Segunda lâmina!|sombra', 'cruz|Terceira lâmina!'),
  Lolvira: D('teia', 'espiral|Venham dar a volta na teia!', 'refugio|A sala inteira é minha teia!', 'investe|Oito patas, um bote!|veneno', ['Filhas do trono!', 'aranha', 'aranha']),
  // Bruxas, caminho novo
  'Jardineira Belarda': D('veneno', 'xadrez|Canteiros!|folha', 'pocas|Rega de veneno!', 'leque|As ervas daninhas correm!|folha'),
  'Moleiro Enforcado': D('osso', 'varre|As pás do moinho!|sombra', 'cruz|A roda nunca para!', 'caca|Farinha do mesmo saco!'),
  'Iara das Águas Turvas': D('gelo', 'parede|A lagoa sobe!', 'espiral|Venha para o fundo...', 'cerca|O canto fecha!|prata'),
  'A Bruxa do Espelho': D('prata', 'metade|De que lado do espelho você está?', 'some|Olhe para trás!', 'estrela|Sete anos de azar!|gelo'),
  'As Três Irmãs': D('raio', 'estrela|Uma por todas!|sangue', 'xadrez|Duas mentem!|veneno', 'refugio|Três riem!'),
  // Mortos, caminho novo
  'Doutor Sutura': D('sangue', 'faixas|Pontos em linha reta!', 'cerca|Segurem o paciente!', 'caca|Injeção!|veneno', ['Enfermeiros!', 'osso', 'osso']),
  Vesper: D('sombra', 'some|Aprendi isto roubando!', 'espiral|Almas emprestadas!|prata', 'refugio|Superei o meu mestre!'),
  'Sineiro Oco': D('prata', 'aneis|Dom... dom... dom...', 'metade|O sino balança!', 'caca|Uma badalada para cada um!|raio'),
  'A Costura': D('sangue', 'leque|Os pontos abriram!', 'pocas|Vazou!|veneno', 'investe|Falta um pedaço: o seu!'),
  'Porteiro Sem Nome': D('sombra', 'parede|O portão vem até você!', 'metade|Este lado não volta!', 'cruz|Quatro fechaduras!|prata'),
  // Abismo, caminho novo
  Molgrath: D('brasa', 'parede|Mais um degrau!', 'faixas|Desçam!', 'aneis|O último degrau queima!'),
  Vermília: D('sangue', 'metade|Cortina!', 'espiral|O meu grande número!', 'estrela|Aplausos!|ouro'),
  'Barqueiro de Brasa': D('brasa', 'varre|O remo cruza o rio!', 'parede|O rio transborda!', 'pocas|Paguem a travessia!'),
  'O Juiz Sem Olhos': D('sombra', 'metade|A balança pesa!|ouro', 'refugio|Um inocente, só um!', 'cruz|Sentença!|brasa'),
  // Povo da Neve
  Nanuka: D('gelo', 'aneis|O gelo é fino!', 'investe|Longe dos meus filhotes!', 'leque|Patada!'),
  Garm: D('prata', 'some|Sem lua, sem sombra!|sombra', 'investe|Eu sou o uivo!', 'cerca|Cerco de caça!', ['Alcateia!', 'lobogelo', 'lobogelo']),
  Kristalla: D('gelo', 'xadrez|Teia de vidro!', 'cerca|Um casulo de cristal!|teia', 'espiral|Eu fio o inverno!', ['Nasçam, vidrinhos!', 'aranhagelo', 'aranhagelo']),
  Grumdar: D('gelo', 'caca|Bola de neve!', 'refugio|AVALANCHE!', 'investe|GRUM PASSA!'),
  Ymsgard: D('gelo', 'cruz|De... va... gar...', 'aneis|O chão... demora...', 'refugio|Agora... tudo!|pedra'),
  'Presa Velha': D('osso', 'investe|A manada lembra!|pedra', 'faixas|Presas de mil anos!', 'aneis|Pisada antiga!|pedra'),
  Isvard: D('gelo', 'aneis|Tum... tum...', 'estrela|O coração trinca!', 'refugio|A última batida!'),
  Borealis: D('gelo', 'varre|A luz do sul!', 'espiral|O céu dança!|folha', 'metade|Metade noite, metade aurora!|raio'),
  // Deserto
  Khenti: D('pedra', 'faixas|Está escrito em cinco linhas!|ouro', 'pocas|Tinta de areia!', 'caca|O seu nome já foi riscado!|sombra'),
  'Casco de Ouro': D('ouro', 'investe|Clac clac clac!', 'espiral|O enxame dá voltas!|pedra', 'aneis|O casco bate!'),
  Rashid: D('sangue', 'investe|Mais rápido que o vento!', 'leque|Lâmina do vento!', 'some|Só areia!|pedra'),
  Esteno: D('pedra', 'varre|Olhe para mim!', 'xadrez|Estátuas em fila!', 'cerca|Virem pedra!'),
  Hassar: D('ouro', 'some|Era miragem!', 'refugio|Só um oásis é de verdade!|pedra', 'xadrez|Compre um lugar!'),
  Amenrá: D('sombra', 'refugio|A praga cobre tudo!|veneno', 'parede|As paredes do túmulo!|pedra', 'cruz|Quem abriu a porta?'),
  Sfenkara: D('ouro', 'metade|Certo ou errado?', 'xadrez|Qual pedra é a resposta?|pedra', 'estrela|Última pergunta!'),
  Neferkal: D('sombra', 'cerca|A porta não abre!', 'varre|O sol negro!|ouro', 'refugio|Só a guardiã passa!') };
const acha = (nome) => CHEFE9[nome] || CHEFE9[nome.split(',')[0]] || null;
/** criaturas que o chefe chama (precisam estar carregadas ao entrar) */
export const ajuda9 = (nome) => (acha(nome)?.ajuda || []).slice(1);
/** devolve true quando o chefe usou o golpe próprio dele */
export function padrao9(f, e, n, A, bravo) { const q = e.pd9 === undefined ? e.pd9 = acha(String(e.nome || '')) : e.pd9; if (!q) return false; const t = f.tG(), m = e.pm9 || (e.pm9 = { i: 0, t: t + 3.5, aj: t + 14, av: {} });
  if (q.ajuda && m.aj < t) { m.aj = t + (bravo ? 28 : 38); f.fala(e, q.ajuda[0]); f.mira(e, 'uivo', 1.2, .5, () => { f.som.quebra(); f.chama(e, q.ajuda.slice(1), bravo ? 3 : 2); }); return true; }
  if (m.t > t) return false; const [d, fala, el] = q.l[m.i++ % 3], [dica, faz] = PAD[d], cor = TRINCA[el || q.c]; m.t = t + (bravo ? 7.5 : 10.5); f.fala(e, fala); if ((m.av[d] = (m.av[d] || 0) + 1) < 3) f.dica(dica);
  faz(f, e, A, bravo, (x, z, r, dm, k) => f.avisaChao(e, x, z, r, dm, n * k, e.nome, cor)); e.cd = .8; return true; }
