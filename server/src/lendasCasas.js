// Realyz Lendas: vitrine e janela das casas (pedido do Evandro, 31/12/2026). Quem mora numa casa mostra na frente dela o que está vendendo
// (os anúncios são os do mercado, lendasMercado.js, com o número da casa) e quem passa pode espiar a sala pela janela.
// A mesma casa pode ter mais de um morador: cada um tem a sua sala, e a frente mostra os anúncios de todos.
import { moderateText } from './moderacaoTexto.js';
import { itemPossivel } from './lendasItens.js';
import { limpaItem } from './lendasTroca.js';
export const CASA = /^[0-9]{1,2}:[0-9]{1,3}$/;
const MAX_MOVEIS = 60, POR_CASA = 12, MOVEL = /^[\p{L}\p{N}|' .,_-]{1,70}$/u;
const n2 = (v) => (Number.isFinite(v) ? Math.round(Math.max(-20, Math.min(20, v)) * 100) / 100 : 0);
/** só passa o que é móvel: [nome, x, z, giro, andar de cima]. O subterrâneo é particular: o que está nele não vem para cá */
export const limpaMoveis = (l) => (Array.isArray(l) ? l : []).slice(0, MAX_MOVEIS).filter((q) => Array.isArray(q) && typeof q[0] === 'string' && MOVEL.test(q[0]) && !(q[4] < 0)).map((q) => [q[0], n2(q[1]), n2(q[2]), (q[3] | 0) & 3, ...(Number.isInteger(q[4]) && q[4] > 0 && q[4] < 4 ? [q[4]] : [])]);

const MAX_EXPO = 24;
/** itens à mostra na galeria: só peça que existe de verdade no jogo */
export const limpaExpo = (l) => (Array.isArray(l) ? l : []).slice(0, MAX_EXPO).map((i) => (itemPossivel(i) ? limpaItem(i) : null)).filter(Boolean);

/** a loja do dono: nome (passa pela mesma peneira dos nomes de herói), estilo, cor e ordem dos itens */
export const limpaLoja = (l) => {
  if (!l || typeof l !== 'object' || Array.isArray(l)) return null;
  const n = typeof l.n === 'string' ? l.n.replace(/[<>\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28) : '';
  return {
    ...(n.length > 1 && moderateText(n).ok && !/https?:|www\.|\d{7,}/i.test(n) ? { n } : {}),
    ...(typeof l.e === 'string' && /^[a-z]{2,12}$/.test(l.e) ? { e: l.e } : {}),
    c: Number.isInteger(l.c) && l.c >= 0 && l.c < 32 ? l.c : 0,
    d: (Array.isArray(l.d) ? l.d : []).filter((k) => typeof k === 'string' && /^[a-z0-9]{1,32}$/.test(k)).slice(0, 12),
  };
};

export function makeCasas(db, { agora = Date.now } = {}) {
  const q = {
    poe: db.prepare('INSERT INTO jogos_lendas_casa (user_id, casa, nome, nivel, moveis, estrelas, itens, em, loja) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT (user_id, casa) DO UPDATE SET nome = excluded.nome, nivel = excluded.nivel, moveis = excluded.moveis, estrelas = excluded.estrelas, itens = excluded.itens, loja = COALESCE(excluded.loja, loja)'),
    tira: db.prepare('DELETE FROM jogos_lendas_casa WHERE user_id = ? AND casa = ?'),
    donos: db.prepare('SELECT casa, nome, nivel, loja, user_id FROM jogos_lendas_casa WHERE casa LIKE ? ORDER BY em LIMIT 2000'),
    um: db.prepare('SELECT nome, nivel, moveis, estrelas, itens, user_id FROM jogos_lendas_casa WHERE casa = ? ORDER BY em LIMIT 50'),
    dono: db.prepare('SELECT user_id, nome, nivel FROM jogos_lendas_casa WHERE casa = ? ORDER BY em LIMIT 1'),
    minha: db.prepare('SELECT 1 FROM jogos_lendas_casa WHERE user_id = ? AND casa = ?'),
    minhas: db.prepare('SELECT COUNT(*) AS n FROM jogos_lendas_casa WHERE user_id = ?'),
    vende: db.prepare('SELECT * FROM jogos_lendas_mercado WHERE casa LIKE ? AND ate > ? ORDER BY em DESC LIMIT 400'),
  };
  return {
    /** conta de quem mora na casa (para avisar que bateram à porta) */
    quemMora: (c) => (typeof c === 'string' && CASA.test(c) && q.dono.get(c)) || null,
    /** responde a um pedido do jogo. j = { conta, p: { nome, nivel } } */
    pedido(j, m) {
      if (m.a === 'lista') {
        const i = Number.isInteger(m.i) && m.i >= 0 && m.i < 100 ? m.i : 0, l = new Map();
        const de = (c) => l.get(c) || l.set(c, { c, n: 0, v: [] }).get(c);
        for (const d of q.donos.all(`${i}:%`)) {
          const o = de(d.casa);
          if (!o.n++) Object.assign(o, { de: d.nome, nv: d.nivel, ...(d.loja ? { lj: JSON.parse(d.loja) } : {}) });
        }
        for (const a of q.vende.all(`${i}:%`, agora())) {
          const o = de(a.casa);
          if (o.v.length < POR_CASA) o.v.push({ id: a.id, q: JSON.parse(a.carga)[0], v: a.preco, de: a.nome, ...(a.user_id === j.conta ? { meu: 1 } : {}) });
        }
        return { t: 'cs', a: 'lista', i, l: [...l.values()] };
      }
      if (typeof m.c !== 'string' || !CASA.test(m.c)) return null;
      if (m.a === 'poe') {
        const d = q.dono.get(m.c);
        // casa vendida é de um dono só: quem chegou depois recebe o ouro de volta no jogo
        if (d && d.user_id !== j.conta && !q.minha.get(j.conta, m.c)) return { t: 'cs', a: 'dono', c: m.c, de: d.nome };
        if (q.minhas.get(j.conta).n >= 60) return null;
        q.poe.run(j.conta, m.c, String(j.p.nome || 'Jogador').slice(0, 24), Math.max(0, Math.min(99999, j.p.nivel | 0)), JSON.stringify(limpaMoveis(m.mv)), Math.max(0, Math.min(999, m.es | 0)), JSON.stringify(limpaExpo(m.ex)), agora(), m.lj ? JSON.stringify(limpaLoja(m.lj)) : null);
        return null;
      }
      if (m.a === 'tira') {
        q.tira.run(j.conta, m.c);
        return null;
      }
      if (m.a === 've') {
        const l = q.um.all(m.c), k = l.length ? ((m.n | 0) % l.length + l.length) % l.length : 0, d = l[k];
        return { t: 'cs', a: 've', c: m.c, n: k, tot: l.length, ...(d ? { de: d.nome, nv: d.nivel, mv: JSON.parse(d.moveis), es: d.estrelas, ex: JSON.parse(d.itens) } : {}) };
      }
      return null;
    },
  };
}
