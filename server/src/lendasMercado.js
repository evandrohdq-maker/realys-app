// Realyz Lendas: mercado entre jogadores (pedido do Evandro, 28/12/2026). Quem fabrica ou acha alguma coisa põe à venda por ouro
// do jogo; quem compra recebe na hora, e o ouro fica guardado para o vendedor até ele entrar. Não envolve dinheiro de verdade.
// Nada some e nada dobra: o aparelho separa o que vai sair até a resposta ("ok" ou "nao"), cada pedido tem um número que só vale
// uma vez, e cada entrega fica na caixa da pessoa até o jogo dela confirmar que guardou ("pega").
import { randomBytes } from 'node:crypto';
import { limpaCarga } from './lendasTroca.js';
import { CASA } from './lendasCasas.js';

export const POR_PESSOA = 12; // anúncios abertos por conta
export const VALE = 3 * 86400000; // depois de 3 dias sem vender, volta para o dono
const LEMBRA = 30 * 86400000;
const inteiro = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const numero = (k) => typeof k === 'string' && /^[a-z0-9]{8,32}$/.test(k);

export function makeMercado(db, { agora = Date.now, itens = null } = {}) {
  const q = {
    abertos: db.prepare('SELECT * FROM jogos_lendas_mercado WHERE ate > ? ORDER BY em DESC LIMIT 300'),
    um: db.prepare('SELECT * FROM jogos_lendas_mercado WHERE id = ?'),
    meus: db.prepare('SELECT COUNT(*) AS n FROM jogos_lendas_mercado WHERE user_id = ?'),
    poe: db.prepare('INSERT INTO jogos_lendas_mercado (id, user_id, nome, carga, preco, em, ate, casa) VALUES (?,?,?,?,?,?,?,?)'),
    tira: db.prepare('DELETE FROM jogos_lendas_mercado WHERE id = ?'),
    velhos: db.prepare('SELECT * FROM jogos_lendas_mercado WHERE ate <= ?'),
    caixa: db.prepare('SELECT id, carga, txt FROM jogos_lendas_caixa WHERE user_id = ? ORDER BY em LIMIT 40'),
    entrega: db.prepare('INSERT INTO jogos_lendas_caixa (id, user_id, carga, txt, em) VALUES (?,?,?,?,?)'),
    pega: db.prepare('DELETE FROM jogos_lendas_caixa WHERE id = ? AND user_id = ?'),
    feito: db.prepare('SELECT res FROM jogos_lendas_pedido WHERE k = ? AND user_id = ?'),
    marca: db.prepare('INSERT INTO jogos_lendas_pedido (k, user_id, res, em) VALUES (?,?,?,?)'),
    esquece: db.prepare('DELETE FROM jogos_lendas_pedido WHERE em < ?'),
  };
  const novo = () => randomBytes(9).toString('hex');
  const entrega = (id, c, txt) => q.entrega.run(novo(), id, JSON.stringify(c), txt, agora());
  const junto = (f) => {
    db.exec('BEGIN');
    try {
      const r = f();
      db.exec('COMMIT');
      return r;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };
  let varreu = 0;
  function vence() {
    const t = agora();
    if (t - varreu < 60000) return;
    varreu = t;
    const l = q.velhos.all(t);
    q.esquece.run(t - LEMBRA);
    if (!l.length) return;
    junto(() => l.forEach((a) => {
      q.tira.run(a.id);
      entrega(a.user_id, JSON.parse(a.carga), 'Ninguém comprou, e voltou para você');
    }));
    for (const a of l) if (itens) itens.passa(null, a.user_id, JSON.parse(a.carga));
  }
  const mostra = (a, conta) => ({ id: a.id, q: JSON.parse(a.carga)[0], v: a.preco, de: a.nome, ...(a.user_id === conta ? { meu: 1 } : {}), ...(a.casa ? { c: a.casa } : {}) });

  return {
    caixa: (conta) => q.caixa.all(conta).map((c) => ({ id: c.id, c: JSON.parse(c.carga), txt: c.txt })),
    /** responde a um pedido do jogo. j = { conta, p: { nome, nivel } }. Devolve a mensagem e, se for o caso, a conta que vendeu */
    pedido(j, m) {
      vence();
      const lista = () => ({ t: 'mk', a: 'lista', l: q.abertos.all(agora()).map((a) => mostra(a, j.conta)), cx: this.caixa(j.conta) });
      if (m.a === 'lista') return [lista()];
      if (m.a === 'pega') {
        if (Array.isArray(m.ids)) for (const id of m.ids.slice(0, 40)) if (typeof id === 'string') q.pega.run(id, j.conta);
        return [];
      }
      if (!numero(m.k)) return [];
      const antes = q.feito.get(m.k, j.conta);
      if (antes) return [{ t: 'mk', a: antes.res, k: m.k }, lista()];
      // o jogo voltou e quer saber como ficou: se o servidor não conhece o pedido, ele nunca valeu
      const fim = (res, txt, vendeu) => {
        q.marca.run(m.k, j.conta, res, agora());
        return [{ t: 'mk', a: res, k: m.k, ...(txt ? { txt } : {}) }, lista(), vendeu];
      };
      if (m.a === 'como') return fim('nao', '');
      if (m.a === 'poe') {
        const c = limpaCarga([m.q]);
        if (!c || c[0][0] === 'o' || !inteiro(m.v, 1, 1e9)) return fim('nao', 'Esse anúncio não é válido.');
        if (q.meus.get(j.conta).n >= POR_PESSOA) return fim('nao', `Você já tem ${POR_PESSOA} anúncios. Espere vender ou tire algum.`);
        const ruim = itens ? itens.confere(j.conta, c, j.p.nivel) : '';
        if (ruim) return fim('nao', ruim);
        if (itens) itens.passa(j.conta, null, c);
        return junto(() => {
          q.poe.run(novo(), j.conta, String(j.p.nome || 'Jogador').slice(0, 24), JSON.stringify(c), m.v, agora(), agora() + VALE, typeof m.c === 'string' && CASA.test(m.c) ? m.c : null); // c = a casa em que o anúncio aparece na vitrine
          return fim('ok', m.c ? 'Está na vitrine da sua casa e no mercado.' : 'Está à venda no mercado.');
        });
      }
      const a = typeof m.id === 'string' && q.um.get(m.id);
      if (!a || a.ate <= agora()) return fim('nao', 'Esse anúncio já saiu do mercado.');
      const c = JSON.parse(a.carga);
      if (m.a === 'tira') {
        if (a.user_id !== j.conta) return fim('nao', 'Esse anúncio não é seu.');
        const r = junto(() => {
          q.tira.run(a.id);
          entrega(j.conta, c, 'Você tirou do mercado');
          return fim('ok', '');
        });
        if (itens) itens.passa(null, j.conta, c);
        return r;
      }
      if (m.a === 'compra') {
        if (a.user_id === j.conta) return fim('nao', 'Esse anúncio é seu.');
        if (m.v !== a.preco) return fim('nao', 'O preço mudou. Confira e tente de novo.');
        const pago = [['o', a.preco]];
        const ruim = itens ? itens.confere(j.conta, pago, j.p.nivel) : '';
        if (ruim) return fim('nao', ruim);
        const r = junto(() => {
          q.tira.run(a.id);
          entrega(j.conta, c, 'Você comprou');
          entrega(a.user_id, pago, 'Venda no mercado');
          return fim('ok', '', a.user_id);
        });
        if (itens) {
          itens.passa(j.conta, a.user_id, pago);
          itens.passa(null, j.conta, c);
        }
        return r;
      }
      return [];
    },
  };
}
