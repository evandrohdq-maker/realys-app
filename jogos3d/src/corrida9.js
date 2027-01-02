// VELOCIDADE (Evandro, 31/12/2026, 12h10): "as criaturas não alcançam o herói", "uma magia de correr para os heróis", "o speed sobe a cada 100 níveis, numa base de 1000".
// Herói e criatura usam a MESMA escada: nível 101, 201 ... 901 = +4% cada. Assim a corrida continua justa em qualquer nível.
export const degrau9 = (nv) => Math.min(9, Math.floor((Math.max(1, nv || 1) - 1) / 100)), velNv9 = (nv) => 1 + .04 * degrau9(nv);
/** teto de velocidade a pé e montado: passa disso e o corpo pula na tela. A magia de correr multiplica depois do teto, para valer também no nível mais alto */
export const TETO9 = [14, 32];
// ───── a magia de correr: quanto a mais, por profissão. Os magos correm mais (aguentam menos), sem ser muito mais ─────
export const CORRER9 = { guerreiro: .3, paladino: .3, monge: .33, ladrao: .33, assassino: .33, elfo: .36, druida: .42, necro: .42, mago: .42 };
export const COR_D = 5, COR_R = 18, COR_M = .05; // segundos correndo, segundos para voltar, parte da mana cheia
// ───── criaturas: [correndo atrás (o herói faz 6,5 a 7,6), espera entre golpes (menor = bate mais), quanto o golpe do herói empurra] ─────
const J9 = { agil: [7.6, .28, 1], bruto: [6.6, .52, .3], guerreiro: [7, .36, .6], couraca: [5.9, .5, .15], peste: [6.4, .36, .7], fera: [8.1, .26, .8], morto: [6, .34, .8], sombra: [7.6, .3, .5], ceifa: [8.2, .4, .2], arqueiro: [6, .42, 1], mago: [5.6, .42, 1], bruxo: [5.8, .42, 1], dragao: [7.1, .5, .2] };
// quem foge do próprio grupo: perna comprida alcança, pedra anda pesado
const M9 = { gigante: [7.9, .6, .05], reigigante: [8.1, .6, 0], ciclope: [7.1, .52, .2], minotauro: [7.5, .46, .3], mamute: [7.3, .6, 0], yeti: [7.3, .48, .3], urso: [7.5, .4, .4], ursopardo: [7.3, .36, .5], troll: [6.4, .3, .3], trollgelo: [6.3, .3, .3], golem: [5.4, .5, .05], colosso: [5.4, .5, .05], golemmagma: [6.1, .52, .05], guermagma: [7.3, .42, .4], epedra: [5.4, .5, .05], eterra: [5.5, .5, .05], zumbi: [5.4, .42, .8], zumbigordo: [5.5, .52, .3], esqforte: [6.2, .44, .5], demonio: [7.2, .52, .4], caoinferno: [8.5, .3, .6], alfa: [8.3, .28, .7], lobogelo: [8.2, .28, .8], harpia: [8.1, .32, 1], hidra: [5.8, .46, 0], serpemagma: [7, .4, .5] };
/** no comecinho do jogo elas correm menos; do nível 1 ao 16 vão chegando no ritmo cheio */
const novato = (lv) => .74 + .26 * Math.min(1, Math.max(0, lv - 1) / 15);
export const corre9 = (mod, papel, lv) => { const [v, c, p] = M9[mod] || J9[papel] || J9.guerreiro; return { corr: v * novato(lv) * velNv9(lv), pausa: lv < 4 ? Math.max(.8, c) : c, peso: p }; };
/** arranco: de tempo em tempo dispara para encurtar a distância. É assim que a pesada também chega */
export function arranca9(e, dist, tG, R) { const k = Math.max(1.45, Math.min(1.8, 9.2 / Math.max(3, e.corr))); if (e.arrA > tG) return dist > e.alc ? k : 1; if (dist > e.alc + 1 && dist < 15 && tG > (e.arrT || 0)) { e.arrA = tG + (e.corr < 6.5 ? 1.8 : 1.1); e.arrT = tG + 4 + R() * 1.6; return k; } return 1; }
