// Jeito de lutar de cada criatura (Evandro, 29/12/2026): velocidade do golpe, defesa contra arma e contra magia, e habilidades com danos diferentes.
// Papel: [ritmo (maior = bate mais vezes), dano, defesa contra arma, defesa contra magia, habilidades]. Ritmo × dano fica perto de 1: muda o jeito, não a dificuldade.
// Defesa negativa = ponto fraco. Chefe usa as defesas do papel, mas os golpes dele estão em magias9.js.
const P = { agil: [1.35, .78, -.06, .04, ['combo', 'bote']], bruto: [.72, 1.32, .2, -.1, ['pancada', 'combo2']], guerreiro: [1, 1, .1, 0, ['combo2', 'forte']], couraca: [.8, 1.18, .28, -.12, ['pancada', 'giro']], peste: [.95, .9, .04, .06, ['peste', 'forte']], fera: [1.15, .92, .04, -.04, ['bote', 'combo']], morto: [.9, 1.05, .06, -.08, ['forte', 'combo2']], sombra: [1.2, .86, .16, -.06, ['bote', 'combo2']], ceifa: [1.5, .82, .14, -.06, ['some', 'ceifada', 'combo', 'some', 'sentenca']],
  arqueiro: [1.12, .9, -.08, .02, ['tripla', 'certeira']], mago: [.92, 1.06, -.1, .2, ['chuva', 'leque']], bruxo: [1, .98, -.06, .16, ['rajada', 'chuva']], dragao: [.85, 1.15, .14, .1, ['leque', 'pancada']] };
const DE = { agil: 'aranha aranhaesg aranhagelo goblin diabrete harpia elfonegro nomade escaravelho', bruto: 'troll trollgelo trollrei dovre skade ciclope zumbigordo demonegro mamute yeti ancientescara', guerreiro: 'orc orcg gorzag caido demonio guardiao rei lanceiro', couraca: 'golem hrungir epedra eterra esqforte egelo minotauro', peste: 'serpente serpenteesg serpentejar basilisco hidra tecela matriarca zumbi', fera: 'lobo lobogelo lobotreno alfa fenrir hati urso ursopardo caoinferno cerbero', morto: 'esqueleto mumia', sombra: 'vulto espectro', ceifa: 'ceifador',
  arqueiro: 'esqarco elfoarco', mago: 'magofogo magogelo arquimago eraio efogo eagua medusa', bruxo: 'bruxo bruxa bruxamor xama necromante necrodemo lich sucubo cultista emata', dragao: 'dragao dragaoverde dragaogelo dragaorubro dragaonegro jade' };
const papel = {}; for (const k in DE) for (const m of DE[k].split(' ')) papel[m] = k;
export const papelDe = (mod) => papel[mod] || 'guerreiro', perfil = (mod) => P[papelDe(mod)];
/** quanto do dano passa: magia = golpe de Mago, Necromante ou Druida, ou de elemento. Especial e chefe têm um pouco mais de defesa */
export const passa9 = (e, magia) => { const p = perfil(e.mod), d = p[magia ? 3 : 2]; return Math.max(.6, 1 - d - (e.chefe ? .04 : e.elite ? .03 : 0)); };
export const JEITO9 = { agil: 'Rápida', bruto: 'Bruta', guerreiro: 'Guerreira', couraca: 'Couraçada', peste: 'Venenosa', fera: 'Feroz', morto: 'Morta-viva', sombra: 'Sombria', ceifa: 'A Morte', arqueiro: 'Atiradora', mago: 'De magia', bruxo: 'Feiticeira', dragao: 'Dragão' };
/** o golpe de uma criatura comum ou especial. f = ferramentas do jogo; n = dano cheio dela */
export function golpe9(f, e, alvo, n0) { const { mira, avisaChao, tiroIni, soca, som, R, dep, envenena } = f, [rit, dano, , , habs] = perfil(e.mod), rl = Math.max(.55, 1 - e.lv * .008) / Math.sqrt(rit), g = e.rot, cor = f.cor(e), crit = R() < .08 ? 1.45 : 1, n = n0 * dano * crit; e.gn9 = (e.gn9 || Math.floor(R() * 3)) + 1; const v9 = e.elite || e.mod === 'ceifador' ? 2 : 3, esp = e.gn9 % v9 === 0, h = esp ? habs[Math.floor(e.gn9 / v9) % habs.length] : null, S = Math.sin, C = Math.cos;
  const perto = (k, folga = .55) => { if (!alvo) return; if (Math.hypot(alvo.x - e.x, alvo.z - e.z) < (e.longe ? 2.2 : e.alc) + folga) { soca(alvo, n * k, e.nome); return true; } }, tira = (a, k, v = 1, esc = 1) => { const o = e.longe === 'orbe'; tiroIni({ g: e.longe || 'orbe', cor: o || !e.longe ? cor || f.luz() : 0xffd9a0, x: e.x + S(e.rot) * .6, z: e.z + C(e.rot) * .6, rot: a, vel: (o ? 7.5 : 11) * v, vida: 1.7, r: .3, esc, dano: n * k, quem: e.nome }); };
  if (e.longe && !f.iscado(e)) { e.cd = (1.7 + R()) / rit; const dm = .95 * rl;
    if (h === 'tripla') { mira(e, 'magia', dm * 1.15, .55, () => { [-.16, 0, .16].forEach((a) => tira(e.rot + a, .55)); som.lado(); }); e.cd += .3; } else if (h === 'certeira') { mira(e, 'magia', dm * 1.6, .72, () => { tira(e.rot, 1.55, 1.5, 1.35); som.gancho(); }); e.cd += .4; }
    else if (h === 'leque') { mira(e, 'magia', dm * 1.2, .58, () => { [-.42, -.21, 0, .21, .42].forEach((a) => tira(e.rot + a, .6)); som.poder(); }); e.cd += .5; } else if (h === 'rajada') { mira(e, 'magia', dm * 1.5, .4, () => { for (let i = 0; i < 3; i++) dep(e, i * 190, () => { tira(Math.atan2(alvo.x - e.x, alvo.z - e.z), .5); som.lado(); }); }); e.cd += .4; }
    else if (h === 'chuva') { const l = [[0, 0], [2.1, .6], [-1.2, 1.9]]; mira(e, 'chama', dm * 1.3, .5, null); for (const [i, [x, z]] of l.slice(0, e.elite ? 3 : 2).entries()) avisaChao(e, alvo.x + x, alvo.z + z, 1.35, .95 + i * .2, n * 1.1, e.nome, cor); e.cd += .6; } else if (h === 'pancada') { avisaChao(e, e.x + S(g) * 2, e.z + C(g) * 2, 2.1, 1.05, n * 1.35, e.nome, cor); mira(e, 'forte', 1.35, .72, null); e.cd += .5; }
    else mira(e, 'magia', dm, .62, () => { (e.elite ? [-.22, 0, .22] : [0]).forEach((a) => tira(e.rot + a, 1)); som.lado(); }); return; }
  e.cd = (1 + R() * .7) / rit; const dm = .75 * rl;
  if (h === 'combo') { mira(e, 'ataca', dm * 1.7, .3, () => { for (let i = 0; i < 3; i++) dep(e, i * 210 * rl, () => { perto(i === 2 ? .6 : .4); if (i % 2 === 0) som.lado(); }); }); e.cd += .25; }
  else if (h === 'combo2') { mira(e, 'ataca2', dm * 1.5, .36, () => { perto(.6); som.lado(); dep(e, 330 * rl, () => { perto(.85); som.lado(); }); }); e.cd += .25; }
  else if (h === 'bote') { mira(e, 'forte', dm * 1.35, .6, () => { perto(1.4, .8); som.voa(); }, 5.5); e.cd += .5; }
  else if (h === 'forte') { mira(e, 'forte', dm * 1.65, .62, () => { perto(1.7); som.bate(); }); e.cd += .4; }
  // Ceifador (Evandro, 30/12/2026): some em fumaça e aparece nas costas; ceifada larga em volta; sentença = golpe marcado no chão, forte, que dá tempo de sair
  else if (h === 'some' && f.some && alvo) { const dly = 380; mira(e, 'some', 1.55, .62, () => { perto(1.45, .9); som.gancho(); }); f.some(e, alvo, dly); e.cd += .35; }
  else if (h === 'ceifada') { avisaChao(e, e.x, e.z, 3.1, .85, n * 1.15, e.nome, cor); mira(e, 'gira', 1.2, .68, null); dep(e, 780, () => som.gancho()); e.cd += .5; }
  else if (h === 'sentenca' && alvo) { avisaChao(e, alvo.x, alvo.z, 1.7, 1.15, n * 2.1, e.nome, cor); mira(e, 'forte', 1.6, .7, null); e.cd += .5; }
  else if (h === 'giro') { avisaChao(e, e.x, e.z, 2.3 + e.raio * .5, .95, n * 1.25, e.nome, cor); mira(e, 'gira', 1.3, .7, null); e.cd += .5; }
  else if (h === 'peste') { mira(e, 'ataca', dm * 1.25, .52, () => { if (perto(.7) && alvo === f.J) envenena(n * .13); som.lado(); }); e.cd += .3; }
  else if (h === 'pancada' || f.solo(e)) { const k = h ? 1.55 : 1, x = e.x + S(g) * 1.5, z = e.z + C(g) * 1.5, d = (h ? 1.6 : 1.3) * Math.max(.7, rl); avisaChao(e, x, z, (h ? 2.1 : 1.7) * (e.elite ? 1.25 : 1), d * .6, n * k, e.nome, cor); mira(e, 'forte', d, .6, null); if (h) e.cd += .4; }
  else mira(e, R() < .5 ? 'ataca' : 'ataca2', dm, .52, () => { perto(1); som.lado(); }); }

// ── equilíbrio das profissões (medido com prova/dano.py, 29/12/2026): [golpe comum, magias]. A conta é o dano por segundo em 3 criaturas, com as magias saindo sempre que voltam
const EQ9 = { guerreiro: [1, 1.15], paladino: [1, 1.2], monge: [.6, 2], ladrao: [.62, 2], assassino: [.62, 3.4], elfo: [1.5, 2.2], mago: [1.6, 1], necro: [1.35, 1], druida: [1.4, 1.35] };
const MAGIA9X = { raios: .6, apocalipse: .5, peste: .75 }; // magias que passavam da conta
export const equilibra = (classe, comum, id) => { const e = EQ9[classe] || [1, 1]; return comum ? e[0] : e[1] * (MAGIA9X[id] || 1); };
