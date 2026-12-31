// Lendas: passar coisas para a equipe. Mandar direto, largar no chão, mesa de troca e o "passar sozinho" para quem está ficando sem.
// Regras no servidor: server/src/lendasTroca.js. O que sai da mochila fica separado em S.env9 até o servidor responder.
// Carga: ['i', item] · ['p', 'v' ou 'm', tamanho, quantos] · ['c', comida, quantas] · ['r', runa, quantas] · ['o', ouro]
import { N, manda } from './rede.js'; import { POTES, potes, poePote, COMIDAS, temComida } from './treino.js'; import { RUNAS, RUNA_MAX, PESO_RUNA, ocupa, sacola, sacolaMax } from './runas.js'; import { MATERIAIS, FEITOS, ehM, nomeM, corM, temM, poeM, PESO_M } from './oficios.js'; import { peso, carga, cargaMax, MOCHILA_MAX, RARO, CLASSES } from './classes.js';
export const CARGA_MAX = 12, SU = new Map; // SU: suprimentos de cada um da equipe [potes de vida, potes de mana, comida, peso livre, sacola livre]
const esc = (t) => String(t).replace(/[<>&"]/g, ''), nb = (n) => Math.round(n).toLocaleString('pt-BR'), num = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 10) + 'aaaa').slice(0, 20);
export const nPote = (t, i) => `Poção ${POTES[i][0].toLowerCase()} de ${t === 'v' ? 'vida' : 'mana'}`;
export const chaveC = (q) => q[0] === 'i' ? 'i-' + q[1].id : q[0] === 'p' ? `p-${q[1]}-${q[2]}` : q[0] === 'o' ? 'o' : `${q[0]}-${q[1]}`;
export const quantosC = (q) => q[0] === 'i' ? 1 : q.at(-1);
export const comN = (q, n) => q[0] === 'i' ? q : [...q.slice(0, -1), n];
/** o que tenho com esta chave (com a quantidade toda), ou null */
export function meuC(S, k) { const t = k[0], r = k.slice(2); if (t === 'i') { const i = S.itens.find((q) => q.id === r); return i ? ['i', i] : null; } let q = null; if (t === 'o') q = ['o', Math.min(1e9, Math.floor(S.ouro))]; else if (t === 'p') { const i = +r[2]; q = ['p', r[0], i, Math.min(9999, potes(S, r[0])[i] || 0)]; } else if (t === 'c' && COMIDAS[r]) q = ['c', r, Math.min(999, (S.com || {})[r] || 0)]; else if (t === 'r' && RUNAS[r]) q = ['r', r, Math.min(200, (S.run || {})[r] || 0)]; else if (t === 'm' && ehM(r)) q = ['m', r, Math.min(999, temM(S, r))]; return q && q.at(-1) > 0 ? q : null; }
export const tudoC = (S) => [...S.itens.map((i) => 'i-' + i.id), ...['v', 'm'].flatMap((t) => POTES.map((_, i) => `p-${t}-${i}`)), ...Object.keys(COMIDAS).map((k) => 'c-' + k), ...Object.keys(RUNAS).map((k) => 'r-' + k), ...Object.keys(FEITOS).map((k) => 'm-' + k), ...Object.keys(MATERIAIS).map((k) => 'm-' + k), 'o'].map((k) => meuC(S, k)).filter(Boolean);
export const nomeC = (q) => q[0] === 'i' ? `<b style="color:${(RARO[q[1].r] || RARO[0])[1]}">${esc(q[1].n)}</b>` : q[0] === 'o' ? `<b>${nb(q[1])} de ouro</b>` : `<b>${nb(q.at(-1))}× ${q[0] === 'p' ? nPote(q[1], q[2]) : q[0] === 'c' ? COMIDAS[q[1]][0] : q[0] === 'm' ? `<span style="color:${corM(q[1])}">${nomeM(q[1])}</span>` : RUNAS[q[1]].nome}</b>`;
const p1 = (q) => q[0] === 'i' ? peso(q[1]) : q[0] === 'p' ? POTES[q[2]][4] : q[0] === 'c' ? COMIDAS[q[1]][3] : q[0] === 'r' ? PESO_RUNA : q[0] === 'm' && q[1] !== 'mini' ? PESO_M : 0;
export const pesoC = (c) => c.reduce((a, q) => a + p1(q) * quantosC(q), 0), sacoC = (c) => c.reduce((a, q) => a + (q[0] === 'c' ? ocupa(q[1]) * q[2] : 0), 0);
const nItens = (c) => c.filter((q) => q[0] === 'i').length;
/** cabe em mim? sai = o que eu dou em troca */
export const cabeC = (S, c, sai = []) => carga(S) - pesoC(sai) + pesoC(c) <= cargaMax(S) + .001 && S.itens.length - nItens(sai) + nItens(c) <= MOCHILA_MAX && (!sacoC(c) || sacola(S) - sacoC(sai) + sacoC(c) <= sacolaMax(S)) && c.every((q) => q[0] !== 'r' || ((S.run || {})[q[1]] || 0) + q[2] <= RUNA_MAX);
/** quantos deste o amigo ainda consegue carregar */
export const cabemNele = (id, q) => { const s = SU.get(id); if (!s) return 0; const p = p1(q); let n = p ? Math.floor(s[3] / p + .001) : 1e9; if (q[0] === 'c') n = Math.min(n, Math.floor(s[4] / ocupa(q[1]))); return Math.max(0, n); };
export function poeC(S, c) { for (const q of c) { if (q[0] === 'i') { if (!S.itens.some((i) => i.id === q[1].id)) S.itens.push(q[1]); } else if (q[0] === 'p') poePote(S, q[1], q[2], q[3]); else if (q[0] === 'c') { S.com = S.com || {}; S.com[q[1]] = (S.com[q[1]] || 0) + q[2]; } else if (q[0] === 'r') { S.run = S.run || {}; S.run[q[1]] = (S.run[q[1]] || 0) + q[2]; } else if (q[0] === 'm') { if (ehM(q[1])) poeM(S, q[1], q[2]); } else if (q[0] === 'o') S.ouro += q[1]; } }
/** tira da mochila; se faltar qualquer coisa, não tira nada */
export function tiraC(S, c) { if (!c.length || !c.every((q) => { const m = meuC(S, chaveC(q)); return m && quantosC(m) >= quantosC(q) && quantosC(q) > 0; })) return null; const r = c.map((q) => q[0] === 'i' ? meuC(S, chaveC(q)) : q); for (const q of r) { if (q[0] === 'i') S.itens = S.itens.filter((i) => i !== q[1]); else if (q[0] === 'p') poePote(S, q[1], q[2], -q[3]); else if (q[0] === 'c') S.com[q[1]] -= q[2]; else if (q[0] === 'r') S.run[q[1]] -= q[2]; else if (q[0] === 'm') poeM(S, q[1], -q[2]); else S.ouro -= q[1]; } return r; }

// ───── passar sozinho: [ligado, quando o amigo tiver menos de, quantos mandar, quantos guardar para mim] ─────
const li9 = (v, a, b, d) => Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : d;
export function dvDe(S) { const r = S.dv9 && typeof S.dv9 === 'object' ? S.dv9 : {}, l = (q, n, g) => Array.isArray(q) ? [!!q[0], li9(q[1], 1, 200, n), li9(q[2], 1, 200, n), li9(q[3], 0, 500, g)] : [true, n, n, g]; return (S.dv9 = { on: !!r.on, v: l(r.v, 10, 20), m: l(r.m, 10, 20), c: l(r.c, 3, 5), fora: Array.isArray(r.fora) ? r.fora.slice(0, 20).map(String) : [] }); }
/** o que mandar agora para este amigo. s = suprimentos dele; tp = 'v', 'm' ou 'c' */
export function pacote(S, r, tp, s, nivel) { const [on, min, n, fica] = r[tp], i0 = { v: 0, m: 1, c: 2 }[tp]; if (!on || !s || s[i0] >= min) return []; const usa = tp === 'c' ? [] : potes(S, tp).map((q, i) => nivel >= POTES[i][1] ? q : 0), tem = tp === 'c' ? temComida(S) : usa.reduce((a, b) => a + b, 0); let falta = Math.min(n, tem - Math.max(fica, min)), kg = s[3], sc = s[4]; const c = [];
  const poe = (q, tenho) => { const cabe = Math.floor(kg / p1(q) + .001), w = Math.min(falta, tenho, cabe, q[0] === 'c' ? Math.floor(sc / ocupa(q[1])) : 1e9); if (w > 0) { c.push(comN(q, w)); falta -= w; kg -= w * p1(q); if (q[0] === 'c') sc -= w * ocupa(q[1]); } };
  if (tp === 'c') for (const k of Object.keys(COMIDAS).reverse()) poe(['c', k, 0], (S.com || {})[k] || 0); else for (let i = usa.length; i--;) poe(['p', tp, i, 0], usa[i]); return c; }

/** d: o que o jogo empresta (getters e funções de lendas.js) */
export function criaTroca(d) {
  const T9 = { mesa: null }, esp = new Map; let ultS = '', junto9 = '';
  const S9 = () => d.S(), sep = () => { const S = S9(); return S.env9 && typeof S.env9 === 'object' ? S.env9 : (S.env9 = {}); };
  // na equipe e no mesmo lugar (mesma cripta ou mesma ilha)
  const perto = (id) => !!(N.on && N.tr && N.g && d.J.time && id !== N.eu && N.g.dentro.includes(id)), amigos = () => N.g ? N.g.membros.filter((m) => m.id !== N.eu) : [], temGente = () => amigos().some((m) => perto(m.id));
  // para trocar basta estar perto no mapa, mesmo sem ser da equipe
  const podeTroca = (id) => perto(id) || !!(N.on && N.tr && id !== N.eu && d.J.mundo && d.dist(id) <= 13); let quer = null;
  const velho = () => { d.aviso(N.on ? 'O jogo está sendo atualizado. Tente de novo em alguns minutos.' : esc(N.motivo)); return false; };
  function separa(c, m) { const S = S9(), r = tiraC(S, c); if (!r) return false; const k = m.k || num(); sep()[k] = r; d.mudou(); manda({ ...m, k, c: r }); return true; }
  function volta(k) { const e = sep(), c = e[k]; delete e[k]; if (c) { poeC(S9(), c); d.mudou(); } return c; }
  function envia(id, c, auto) { if (!N.on || !N.tr) return velho(); if (!perto(id)) { if (!auto) d.aviso('Para passar alguma coisa, o amigo precisa estar no mesmo lugar que você.'); return false; } const p = N.g.membros.find((m) => m.id === id); if (!separa(c, { t: 'da', pa: id, ...(auto ? { auto: 1 } : {}) })) return false; const s = SU.get(id); if (s) for (const q of c) { const i = q[0] === 'p' ? (q[1] === 'v' ? 0 : 1) : q[0] === 'c' ? 2 : -1; if (i >= 0) s[i] += quantosC(q); s[3] -= pesoC([q]); s[4] -= sacoC([q]); } d.som.moeda(2); d.aviso(`Você passou ${c.map(nomeC).join(', ')} para <b>${esc(p.nome)}</b>`); d.fio(id); return true; }
  function larga(c) { const { J } = d; if (d.terrenoAlheio && d.terrenoAlheio(J.x, J.z)) { d.dica && d.dica('Este terreno tem dono. Só ele pode deixar itens aqui.', 3); return false; } if (temGente()) return separa(c, { t: 'larga', x: +J.x.toFixed(1), z: +J.z.toFixed(1) }); const r = tiraC(S9(), c); if (!r) return false; d.caiLote(J.x, J.z, r, { larg: 1 }); d.mudou(); return true; }
  // coisa largada no chão: devolve true quando saiu do chão
  function lote(c, q) { const { J } = d; if (c.larg || J.morto || q > 1.5 || c.t < .45 || (c.ped || 0) > d.tG()) return false; const S = S9(); if (!cabeC(S, c.v)) { if ((J.pes9 || 0) < d.tG()) { J.pes9 = d.tG() + 6; d.dica('Não cabe! Largue alguma coisa da mochila ou passe para um amigo.', 4); } return false; } if (c.sid) { c.ped = d.tG() + 3; manda({ t: 'cata', id: c.sid }); return false; } poeC(S, c.v); d.mudou(); d.som.moeda(2); d.aviso('Você pegou ' + c.v.map(nomeC).join(', ')); return true; }
  const tiraChao = (f) => { const l = d.J.chao || []; for (let i = l.length; i--;) if (l[i].sid && f(l[i])) { l[i].m.removeFromParent(); l.splice(i, 1); } };
  // ───── mesa ─────
  const abreMesa = () => { if (d.J.folha !== 'troca') d.folha('troca'); else d.repinta('troca'); };
  function fimMesa(txt) { const t = T9.mesa; T9.mesa = null; if (t && sep()[t.k]) volta(t.k); if (d.J.folha === 'troca') d.fecha(); if (txt) d.aviso(esc(txt)); }
  function poe(c) { const t = T9.mesa; if (!t) return; if (sep()[t.k]) volta(t.k); manda({ t: 'poe', c }); }
  function aceita() { const t = T9.mesa, S = S9(); if (!t || t.okM) return; if (!cabeC(S, t.dele, t.meu)) return d.aviso('O que você vai receber não cabe na sua mochila.'); if (t.meu.length) { const r = tiraC(S, t.meu); if (!r) { d.aviso('Você não tem mais tudo o que colocou na mesa. Confira de novo.'); return poe(t.meu.map((q) => { const m = meuC(S, chaveC(q)); return m && comN(q, Math.min(quantosC(m), quantosC(q))); }).filter(Boolean)); } sep()[t.k] = r; d.mudou(); } manda({ t: 'aceita', k: t.k, v: t.v }); }
  function pede(id, k) { if (!N.on || !N.tr) return velho(); if (!podeTroca(id)) return d.aviso('Para trocar, chegue mais perto dessa pessoa.'); quer = k ? { id, k, t: Date.now() } : null; manda({ t: 'troca', id }); }
  const FALA = { da: 'passou para você', auto: 'mandou para você', troca: 'trocou com você' };
  function ouve(m) { const S = S9(); switch (m.t) {
    case 'voce': N.tr = !!m.tr; SU.clear(); ultS = ''; return;
    case 'caiu': N.tr = false; T9.mesa = null; if (d.J.folha === 'troca') { d.fecha(); d.aviso('A conexão caiu e a troca foi desfeita.'); } tiraChao(() => true); SU.clear(); return;
    case 'su': { if (!Array.isArray(m.v)) return; const a = SU.get(m.id); SU.set(m.id, m.v.map(Number)); acabou(m.id, a, m.v); d.repinta('passa'); return; }
    case 'foi': if (!S) return; delete sep()[m.k]; if (m.troca) { T9.mesa = null; if (d.J.folha === 'troca') d.fecha(); d.som.vai(); d.aviso('<b style="color:#8fe8b8">Troca feita!</b>'); } d.mudou(); return;
    case 'nao': if (!S) return; if (volta(m.k) && m.txt) d.aviso(esc(m.txt) + ' Voltou para a sua mochila.'); d.repinta('mochila'); return;
    case 'chega': { if (!S || !Array.isArray(m.c)) return; const r = S.rec9 = Array.isArray(S.rec9) ? S.rec9 : []; if (!r.includes(m.e)) { r.push(m.e); r.splice(0, r.length - 60); poeC(S, m.c); d.mudou(); d.som.moeda(3); d.chegou && d.chegou(m.c); const l = m.c.map(nomeC).join(', '); d.aviso(m.por === 'chao' ? `Você pegou ${l}` : `<b>${esc(m.de)}</b> ${FALA[m.por] || FALA.da}: ${l}`); d.repinta('mochila'); } manda({ t: 'peguei', e: m.e }); return; }
    case 'chao': if (!d.J.chao || !Array.isArray(m.l)) return; for (const q of m.l) if (!d.J.chao.some((w) => w.sid === q.id)) { d.caiLote(q.x, q.z, q.c, { sid: q.id, larg: q.meu ? 1 : 0 }); if (q.de) d.aviso(`<b>${esc(q.de)}</b> largou no chão: ${q.c.map(nomeC).join(', ')}`); } return;
    case 'sumiu': tiraChao((c) => c.sid === m.id); return;
    case 'pedetroca': if (d.tel() !== 'jogo' || d.J.morto) return manda({ t: 'trocasim', de: m.de, sim: false }); return d.pergunta(`<b>${esc(m.nome)}</b> ${m.nivel != null ? `(nível ${+m.nivel}) ` : ''}quer fazer uma troca com você`, (sim) => manda({ t: 'trocasim', de: m.de, sim }));
    case 'mesa': if (!S) return; { const nova = !T9.mesa; T9.mesa = m; if (!m.okM && sep()[m.k]) volta(m.k); abreMesa(); /* pediu a troca por um item: ele já entra na mesa */ if (nova && quer && quer.id === m.com && Date.now() - quer.t < 40000 && !m.meu.length) { const q = meuC(S, quer.k); if (q) poe([comN(q, Math.min(quantosC(q), 10))]); } if (nova) quer = null; return; }
    case 'trocafim': if (T9.mesa && T9.mesa.k === m.k) fimMesa(m.txt); else if (S && sep()[m.k]) volta(m.k); return; } }
  // o amigo acabou de ficar sem: oferece passar
  function acabou(id, a, v) { const S = S9(); if (!a || !S || dvDe(S).on || !perto(id)) return; const p = N.g.membros.find((q) => q.id === id); for (const [i, t] of [[0, 'v'], [1, 'm']]) if (a[i] > 0 && !(v[i] > 0)) { const w = potes(S, t).findLastIndex((n, k) => n > 0 && p.nivel >= POTES[k][1]); if (w >= 0) return d.oferece(`<b>${esc(p.nome)}</b> ficou sem poção de ${t === 'v' ? 'vida' : 'mana'}. Passar`, () => { d.oferece(null); d.folha(`passa:p-${t}-${w}`); }); } }
  function conta9() { const S = S9(), u = (t) => potes(S, t).reduce((a, n, i) => a + (S.nivel >= POTES[i][1] ? n : 0), 0); return [u('v'), u('m'), temComida(S), Math.max(0, Math.floor((cargaMax(S) - carga(S)) * 10) / 10), Math.max(0, sacolaMax(S) - sacola(S))]; }
  function anda() { const S = S9(); if (!S || !N.on || !N.tr) return; if (T9.mesa && d.J.folha !== 'troca') { manda({ t: 'desiste' }); fimMesa('Você saiu da troca. Cada um ficou com o que era seu.'); } const g = N.g ? N.g.membros.map((m) => m.id).join() : ''; if (g !== junto9) { junto9 = g; ultS = ''; } if (!N.g) return; const v = conta9(), t = v.join(); if (t !== ultS) { ultS = t; manda({ t: 'su', v }); }
    const r = dvDe(S); if (!r.on || d.tel() !== 'jogo' || d.J.morto || T9.mesa) return; for (const m of amigos()) { if (!perto(m.id) || r.fora.includes(m.nome)) continue; for (const tp of ['v', 'm', 'c']) { const k = m.id + tp; if ((esp.get(k) || 0) > Date.now()) continue; const c = pacote(S, r, tp, SU.get(m.id), m.nivel); if (c.length && envia(m.id, c, true)) esp.set(k, Date.now() + 8000); } } }
  setInterval(() => { try { anda(); } catch (e) { console.error('troca', e); } }, 1000);
  return { T9, SU, perto, podeTroca, amigos, temGente, envia, larga, lote, poe, aceita, pede, ouve, anda, desiste() { manda({ t: 'desiste' }); fimMesa('Você saiu da troca. Cada um ficou com o que era seu.'); },
    // depois de entrar (ou voltar): pergunta como ficou o que estava separado
    pergunta() { const S = S9(); if (S && S.env9 && N.on) { if (N.tr) for (const k in S.env9) if (!T9.mesa || T9.mesa.k !== k) manda({ t: 'como', k }); } } };
}
