// Encantos da encantadora da cidade (regra do Evandro, 27/12/2026). São outros, separados dos que os jogadores fabricam (oficios.js).
// Ficam presos no próprio item, em i.en = { k: tipo, n: força 0 a 2, s: segundos de batalha que faltam }: por isso vão junto quando o item troca de dono.
// Tipo novo: ponha também em ENCANTO (server/src/lendasTroca.js). Só contas aqui, sem desenho.
import { ELES } from './nomes9.js'; import { ganhoArma, habNv } from './treino.js';
export const FORCA9 = ['Normal', 'Médio', 'Powerful'], DURA_EN = 86400;
const pr = (m) => m.map((v) => v * 1000), EL9 = { fogo: ['Faísca', 'Chama Voraz', 'Inferno Vivo'], gelo: ['Geada', 'Nevasca', 'Inverno Eterno'], morte: ['Sussurro da Morte', 'Toque da Cova', 'Abraço do Ceifador'], terra: ['Pó da Terra', 'Peso da Montanha', 'Fúria do Terremoto'], selva: ['Broto Selvagem', 'Espinhos da Mata', 'Ira da Floresta'], energia: ['Estática', 'Relâmpago', 'Coração da Tempestade'], sagrado: ['Centelha de Luz', 'Raio do Céu', 'Juízo Sagrado'] };
// tipo: [nome curto, cor, nomes por força, valores, o que faz, preços, grupo]
export const ENCANTOS = {
  vida: ['Dreno de vida', '#ff4a5a', ['Gota de Sangue', 'Sede Vampírica', 'Coração do Vampiro'], [2, 3, 5], (v) => `${v}% do dano volta como vida`, pr([300, 500, 700]), 'arma'],
  mana: ['Dreno de mana', '#5aa0ff', ['Sopro de Mana', 'Sede Arcana', 'Devorador de Magia'], [.15, .25, .4], (v) => `seus golpes devolvem até ${(v * 2).toFixed(1).replace('.', ',')}% da mana por segundo`, pr([300, 500, 700]), 'arma'],
  crit: ['Crítico', '#ffd04a', ['Olho Atento', 'Golpe Certeiro', 'Fúria do Carrasco'], [4, 7, 10], (v) => `${v}% mais golpes críticos`, pr([280, 460, 650]), 'arma'],
  ...Object.fromEntries(Object.keys(EL9).map((e) => ['d' + e, [ELES[e][0], ELES[e][1], EL9[e], [8, 14, 22], (v) => `${v}% mais dano de ${ELES[e][0]}`, pr([280, 460, 650]), 'arma']])),
  def: ['Defesa', '#9cc8ff', ['Casca Dura', 'Pele de Ferro', 'Muralha de Titã'], [6, 10, 15], (v) => `${v}% mais defesa`, pr([250, 400, 600]), 'corpo bota'],
  vel: ['Velocidade', '#8fe8c0', ['Passo Leve', 'Pés de Vento', 'Corrida do Raio'], [5, 8, 12], (v) => `${v}% mais velocidade`, pr([250, 400, 600]), 'bota'],
  arte: ['Habilidade de luta', '#ffb45a', ['Mão Treinada', 'Mestre das Armas', 'Lenda das Armas'], [5, 8, 12], (v) => `mais ${v} na habilidade da sua arma`, pr([280, 460, 650]), 'joia'],
  mente: ['Nível mágico', '#c88aff', ['Mente Clara', 'Mente Arcana', 'Mente Suprema'], [5, 8, 12], (v) => `mais ${v} no nível mágico`, pr([280, 460, 650]), 'joia'],
  ...Object.fromEntries(Object.keys(EL9).map((e) => ['p' + e, [`Contra ${ELES[e][0]}`, ELES[e][1], [`Véu contra ${ELES[e][0]}`, `Barreira contra ${ELES[e][0]}`, `Fortaleza contra ${ELES[e][0]}`], [6, 10, 15], (v) => `leva ${v}% menos dano de ${ELES[e][0]}`, pr([250, 400, 600]), 'corpo joia']])),
};
// Primeira ilha (Evandro, 30/12/2026): preço da primeira ilha e metade do bônus das ilhas do mar. São as forças 3, 4 e 5 (3 = Normal, 4 = Médio, 5 = Powerful), então o encanto fraco continua fraco se a peça viajar.
for (const k in ENCANTOS) { const e = ENCANTOS[k]; e[2] = [...e[2], ...e[2].map((n) => n)]; e[3] = [...e[3], ...e[3].map((v) => k === 'mana' ? v / 2 : Math.round(v * 5) / 10)]; e[5] = [...e[5], 5000, 15000, 40000]; }
export const forcaEn = (n) => FORCA9[n % 3] + (n > 2 ? ' da primeira ilha' : '');
export const GRUPO9 = { arma: 'arma', arm: 'corpo', escudo: 'corpo', bota: 'bota', anel: 'joia', colar: 'joia' };
export const tiposDe = (s) => Object.keys(ENCANTOS).filter((k) => ENCANTOS[k][6].split(' ').includes(GRUPO9[s]));
export const enDe = (i) => i && i.en && ENCANTOS[i.en.k] && i.en.s > 0 && GRUPO9[i.s] ? i.en : null;
export const nomeEn = (e) => ENCANTOS[e.k][2][e.n], corEn = (e) => ENCANTOS[e.k][1], fazEn = (k, n) => ENCANTOS[k][4](ENCANTOS[k][3][n]).replace(/(\d)\.(\d)/, '$1,$2'), precoEn = (k, n) => ENCANTOS[k][5][n];
const resta = (s) => { const h = Math.floor(s / 3600), m = Math.ceil(s % 3600 / 60); return h ? `${h} h${m && h < 5 ? ` ${m} min` : ''} de batalha` : `${m} min de batalha`; };
export const textoEn = (i) => { const e = enDe(i); return e ? `<u style="color:${corEn(e)}">✦ ${nomeEn(e)} (${forcaEn(e.n)}): ${fazEn(e.k, e.n)} · ${resta(e.s)}</u>` : ''; };
/** Reencantar (Evandro, 30/12/2026): encanto que ainda não acabou tem de ser tirado antes, pagando; o pergaminho custa mais e tira sozinho */
export const precoTira = (e) => e ? Math.max(500, Math.round(precoEn(e.k, e.n) * .25 / 100) * 100) : 0, precoPg = (k, n) => Math.round(precoEn(k, n) * 1.3 / 100) * 100;
export function tiraEn(S, i) { const e = enDe(i), v = precoTira(e); if (!e || S.ouro < v) return false; S.ouro -= v; delete i.en; return true; }
export function compraPg(S, k, n) { const v = precoPg(k, n); if (!ENCANTOS[k] || !(n in ENCANTOS[k][3]) || S.ouro < v) return false; S.ouro -= v; const p = S.pgEn = S.pgEn || {}; p[k + '_' + n] = (p[k + '_' + n] || 0) + 1; return true; }
export function usaPg(S, i, k, n) { const c = k + '_' + n, p = S.pgEn || {}; if (!i || !(p[c] > 0) || !ENCANTOS[k] || !tiposDe(i.s).includes(k) || !(n in ENCANTOS[k][3])) return false; if (!--p[c]) delete p[c]; i.en = { k, n, s: DURA_EN }; return true; }
/** cobra e prende o encanto na peça; a peça precisa estar sem encanto */
export function poeEn(S, i, k, n) { const e = ENCANTOS[k]; if (!i || !e || !tiposDe(i.s).includes(k) || !(n in e[3]) || enDe(i) || S.ouro < e[5][n]) return false; S.ouro -= e[5][n]; i.en = { k, n, s: DURA_EN }; return true; }
const vale = (S, s) => !(s === 'escudo' && S.classe === 'paladino' && S.arco);
/** tempo de batalha: só gasta nas peças em uso; devolve os que acabaram */
export function gastaEn(S, d) { const fim = []; for (const s in S.eq) { const i = S.eq[s], e = enDe(i); if (!e) continue; e.s = Math.max(0, Math.round(e.s - d)); if (e.s <= 0) { fim.push([nomeEn(e), i.n, corEn(e)]); delete i.en; } } return fim; }
/** soma nas contas do herói (fim de conta(), em classes.js) */
export function somaEn(S, t) { t.sugaV = t.sugaM = 0; let df = 0; for (const s in S.eq) { const e = enDe(S.eq[s]); if (!e || !vale(S, s)) continue; const v = ENCANTOS[e.k][3][e.n]; if (e.k === 'vida') t.sugaV += v; else if (e.k === 'mana') t.sugaM += v; else if (e.k === 'def') df += v; else if (e.k === 'arte') { const g = ganhoArma(S); t.atq *= (g + v * .0075) / g; } else if (e.k === 'mente') { const g = 1 + habNv(S, 'magia') * .006; t.poder *= (g + v * .006) / g; } else t[e.k] = (t[e.k] || 0) + v; } t.def *= 1 + df / 100; }
