// Realyz Lendas: ofícios (pedidos do Evandro, 28/12/2026). Cada profissão junta material nas masmorras, fabrica na mesa de trabalho e
// vende no mercado para os outros jogadores. Os vendedores do jogo não vendem o que é fabricado. Só regras e contas aqui, sem desenho.
export const MATERIAIS = { ferro: ['Ferro velho', '#b8b4c0'], mola: ['Mola de fechadura', '#d8c070'], erva: ['Erva vermelha', '#ff7a7a'], cristal: ['Pó de cristal', '#7ab8ff'], cogm: ['Cogumelo anão', '#e0b080'], frasco: ['Frasco vazio', '#c8e8f0'], luz: ['Pó de luz', '#ffe9a0'], seda: ['Seda de aranha', '#f0f0ff'], sombra: ['Essência de sombra', '#a08ad8'], pena: ['Pena de harpia', '#a8e0c0'], couro: ['Couro curtido', '#c89868'], almav: ['Cinza de alma', '#8affa8'] };
// fabricados: [nome, cor, o que faz, peças onde se prende (vazio = usa na hora)]
export const FEITOS = {
  gazua: ['Gazua', '#ffd04a', 'Abre um baú trancado ou a porta do chefe. Serve para qualquer profissão.', null],
  mini: ['Poção do Pequenino', '#7fe0a0', 'Encolhe você por 20 segundos, para passar pelas frestas secretas.', null],
  mana9: ['Poção de Mana do Mago', '#6ab0ff', 'Devolve 60% da mana toda, em qualquer profissão.', null],
  vida9: ['Poção de Vida do Druida', '#ff6a8a', 'Devolve 60% da vida toda, em qualquer profissão.', null],
  sumico: ['Anel de Invisibilidade', '#b09aff', 'Você some por 12 segundos. O anel se desfaz depois.', null],
  mareb: ['Anel da Maré Baixa', '#ff9a2e', 'Lendário. No fundo do mar, devolve metade da mana que a sua aura gasta. Dura 30 minutos de mergulho e depois se desfaz.', null], /* só cai nos baús afundados, ninguém fabrica (Evandro, 31/12/2026, 23h03) */
  bencao: ['Bênção Sagrada', '#ffe08a', '15% mais defesa e 8% menos dano recebido.', ['arm']],
  tempera: ['Têmpera do Guerreiro', '#ff9a5a', '12% mais ataque.', ['arma']],
  leveza: ['Encanto do Vento', '#8fe8c0', 'Na bota, corre 8% mais. No elmo, 6% mais golpes críticos.', ['bota', 'elmo']],
  esquiva: ['Forro de Esquiva', '#c0a8e8', 'Você escapa de 1 em cada 12 golpes.', ['arm']],
  almas: ['Toque da Alma', '#7affa0', 'Devolve como vida 3% do dano que você causa.', ['anel', 'colar']],
  seiva: ['Seiva da Floresta', '#8fe05a', 'Recupera 1% da sua vida a cada 3 segundos, até durante a luta.', ['anel', 'colar']],
  fonte: ['Fonte de Mana', '#5ac8ff', 'Sua mana volta 20% mais rápido.', ['anel', 'colar']],
};
// quem faz o quê: todas custam parecido (3 de um, 1 de outro e o mesmo ouro) para nenhuma profissão valer mais que a outra
export const RECEITAS = [
  { q: 'ladrao', faz: 'gazua', usa: { ferro: 3, mola: 1 } }, { q: 'mago', faz: 'mana9', usa: { cristal: 3, frasco: 1 } }, { q: 'druida', faz: 'vida9', usa: { erva: 3, frasco: 1 } }, { q: 'paladino', faz: 'bencao', usa: { luz: 3, ferro: 1 } }, { q: 'guerreiro', faz: 'tempera', usa: { ferro: 3, cristal: 1 } },
  { q: 'elfo', faz: 'leveza', usa: { pena: 3, couro: 1 } }, { q: 'assassino', faz: 'sumico', usa: { sombra: 3, ferro: 1 } }, { q: 'assassino', faz: 'esquiva', usa: { seda: 3, couro: 1 } }, { q: 'necro', faz: 'almas', usa: { almav: 3, luz: 1 } }, { q: 'monge', faz: 'tempera', usa: { couro: 3, cristal: 1 } }, { q: 'druida', faz: 'seiva', usa: { erva: 3, luz: 1 } }, { q: 'mago', faz: 'fonte', usa: { cristal: 3, seda: 1 } }, { raca: 'pequenino', faz: 'mini', usa: { cogm: 3, frasco: 1 } }];
/** Construtor: cada nível barateia a mesa de trabalho (até 40%) e aumenta a chance de sair dois de uma vez (até 35%) */
import { habNv as nvO9 } from '../../server/src/lendasContas.js'; export const descObra = (S) => Math.min(.4, nvO9(S, 'obra') * .005), dobraObra = (S) => Math.min(.35, nvO9(S, 'obra') * .004);
export const OURO_FAZ = (S) => Math.round(60 * (1 + S.nivel * .04) * (1 - descObra(S))), DURA9 = 86400; // 24 horas de batalha
export const nomeM = (k) => (MATERIAIS[k] || FEITOS[k] || ['?'])[0], corM = (k) => (MATERIAIS[k] || FEITOS[k] || [0, '#fff'])[1], ehM = (k) => Object.hasOwn(MATERIAIS, k) || Object.hasOwn(FEITOS, k), PESO_M = .1;
// a poção do Pequenino já existia e continua no lugar dela (S.mini)
export const temM = (S, k) => (k === 'mini' ? S.mini : (S.mat || {})[k]) || 0, poeM = (S, k, n) => { if (k === 'mini') S.mini = Math.max(0, (S.mini || 0) + n); else { S.mat = S.mat && typeof S.mat === 'object' ? S.mat : {}; S.mat[k] = Math.max(0, (S.mat[k] || 0) + n); if (!S.mat[k]) delete S.mat[k]; } };
export const pesoM = (S) => Object.entries(S.mat || {}).reduce((a, [, n]) => a + (n || 0) * PESO_M, 0);
export const receitasDe = (S) => RECEITAS.filter((r) => r.raca ? S.raca === r.raca : r.q === S.classe), cabeFazer = (S, r) => Object.entries(r.usa).every(([k, n]) => temM(S, k) >= n) && S.ouro >= OURO_FAZ(S);
export function fabrica(S, i) { const r = receitasDe(S)[i]; if (!r || !cabeFazer(S, r)) return null; for (const k in r.usa) poeM(S, k, -r.usa[k]); S.ouro -= OURO_FAZ(S); const dobro = Math.random() < dobraObra(S); poeM(S, r.faz, dobro ? 2 : 1); return { k: r.faz, n: dobro ? 2 : 1, uso: Object.values(r.usa).reduce((a, b) => a + b, 0) }; }
// o que cai: puxa para o que a profissão usa, mas todos acham de tudo (dá para vender o que sobra)
export function sorteiaM(S, R = Math.random) { const l = Object.keys(MATERIAIS), meu = receitasDe(S).flatMap((r) => Object.keys(r.usa)); return R() < .5 && meu.length ? meu[Math.floor(R() * meu.length)] : l[Math.floor(R() * l.length)]; }
// encantos: presos à peça pelo número dela; s = segundos de batalha que faltam. Um por peça.
export const encDe = (S, i) => { const e = i && S.enc && S.enc[i.id]; return e && e.s > 0 && FEITOS[e.k] ? e : null; };
export function encanta(S, k, slot) { const i = S.eq[slot], f = FEITOS[k]; if (!i || !f || !f[3] || !f[3].includes(slot) || temM(S, k) < 1) return false; poeM(S, k, -1); S.enc = S.enc && typeof S.enc === 'object' ? S.enc : {}; S.enc[i.id] = { k, s: DURA9 }; const l = Object.keys(S.enc); if (l.length > 30) for (const id of l.filter((id) => !(S.enc[id].s > 0)).slice(0, l.length - 30)) delete S.enc[id]; return true; }
/** desconta o tempo em batalha das peças vestidas; devolve os encantos que acabaram agora */
export function gastaEnc(S, d) { const fim = []; if (!S.enc) return fim; for (const s in S.eq) { const i = S.eq[s], e = encDe(S, i); if (!e) continue; e.s -= d; if (e.s <= 0) { delete S.enc[i.id]; fim.push([e.k, i.n]); } } return fim; }
export const falta9e = (e) => { const h = Math.floor(e.s / 3600), m = Math.ceil((e.s % 3600) / 60); return h ? `${h} h${m && h < 5 ? ` ${m} min` : ''} de batalha` : `${m} min de batalha`; };
/** soma os encantos vestidos nas contas do herói (chamado no fim de conta(), em classes.js) */
export function somaEnc(S, t) { t.esq9 = 0; t.alma9 = 0; let sv = 0, fo = 0; for (const s in S.eq) { const e = encDe(S, S.eq[s]); if (!e) continue; if (e.k === 'bencao') { t.def *= 1.15; t.corta *= .92; } else if (e.k === 'tempera') t.atq *= 1.12; else if (e.k === 'leveza') { if (s === 'bota') t.vel += 8; else t.crit += 6; } else if (e.k === 'esquiva') t.esq9 = 1 / 12; else if (e.k === 'almas') t.alma9 = Math.max(t.alma9, .03); else if (e.k === 'seiva') sv = 1; else if (e.k === 'fonte') fo = 1; } /* no anel e no colar ao mesmo tempo conta uma vez só */ if (sv) t.regen = (t.regen || 0) + 1 / 300; if (fo) t.rmana = (t.rmana || 0) + 20; }
