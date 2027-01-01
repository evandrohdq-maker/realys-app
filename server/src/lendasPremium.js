// Realyz Lendas: conta Free e Premium, moedas do jogo (Cristais) compradas com dinheiro de verdade e itens de treino.
// O saldo de Cristais, a validade do Premium e as cargas dos itens ficam só aqui no servidor: o jogo pede e mostra.
//
// LENDAS_VENDA=true no .env abre a venda. Enquanto está fechada (fase de testes):
// - todo mundo joga com as vantagens do Premium;
// - ninguém compra nada: cada pessoa pega de graça, uma vez por dia, um item de treino para experimentar (some quando a venda abrir).
import { fail, newId, now, toReais } from './http.js';
import { tx } from './db.js';

const DIA = 86400000;
// Pacotes: [centavos, cristais]. PREÇOS PROPOSTOS: o Evandro ainda vai aprovar antes de abrir a venda.
export const PACOTES = { p1: [990, 100], p2: [1990, 220], p3: [4990, 600] };
export const USOS = 500; // golpes ou magias que cada item de treino aguenta
export const LOJA = {
  premium30: { nome: 'Premium por 30 dias', cristais: 200, dias: 30 },
  // Anel para sempre: no fundo do mar devolve a mana que a aura gasta (Evandro, 31/12/2026). PREÇO PROPOSTO, falta ele aprovar.
  anelmare: { nome: 'Anel da Maré', cristais: 150, sempre: true },
  varinha: { nome: 'Varinha de Treino', cristais: 25, treina: 'magia' },
  espada: { nome: 'Espada de Treino', cristais: 25, treina: 'espada' },
  machado: { nome: 'Machado de Treino', cristais: 25, treina: 'machado' },
  clava: { nome: 'Clava de Treino', cristais: 25, treina: 'clava' },
  arco: { nome: 'Arco de Treino', cristais: 25, treina: 'dist' },
  escudo: { nome: 'Escudo de Treino', cristais: 25, treina: 'escudo' },
};

export function makeLendasPremium({ db, cfg, wallet }) {
  const conta = (id) => db.prepare('SELECT * FROM lendas_conta WHERE user_id = ?').get(id) || { user_id: id, cristais: 0, premium_ate: 0, treino_em: 0, teste_dia: 0 };
  const garante = (id) => db.prepare('INSERT OR IGNORE INTO lendas_conta (user_id) VALUES (?)').run(id);
  const teste = () => !cfg.lendasVenda;
  const itens = (id) => Object.fromEntries(db.prepare('SELECT item, SUM(usos) AS n FROM lendas_itens WHERE user_id = ? AND usos > 0 AND (teste = 0 OR ? = 1) GROUP BY item').all(id, teste() ? 1 : 0).map((x) => [x.item, x.n]));
  const estado = (id) => {
    const c = conta(id);
    return {
      teste: teste(), premium: teste() || c.premium_ate > now(), premiumAte: c.premium_ate > now() ? c.premium_ate : 0, cristais: c.cristais, itens: itens(id), usos: USOS,
      pegouHoje: c.teste_dia === Math.floor(now() / DIA),
      pacotes: Object.entries(PACOTES).map(([k, [v, n]]) => ({ id: k, preco: toReais(v), cristais: n })),
      loja: Object.entries(LOJA).map(([k, x]) => ({ id: k, ...x })),
    };
  };
  const fechada = () => fail(403, 'A venda ainda não abriu. O jogo está em fase de testes.', 'venda_fechada');
  // chave: a mesma compra repetida (toque duplo, internet que caiu) não cobra duas vezes.
  const jaFoi = (id, chave) => {
    if (!/^[\w-]{8,60}$/.test(String(chave || ''))) fail(400, 'Compra inválida. Tente de novo.');
    return !!db.prepare('SELECT 1 FROM lendas_extrato WHERE user_id = ? AND chave = ?').get(id, chave);
  };
  const anota = (id, cristais, oque, chave) => db.prepare('INSERT INTO lendas_extrato (id, user_id, cristais, oque, chave, em) VALUES (?,?,?,?,?,?)').run(newId('lx'), id, cristais, oque, chave, now());

  // Dinheiro da carteira do Realyz → Cristais.
  function compraCristais(user, { pacote, chave }) {
    if (teste()) fechada();
    const p = Object.hasOwn(PACOTES, String(pacote)) ? PACOTES[pacote] : null;
    if (!p) fail(400, 'Escolha um pacote.');
    if (jaFoi(user.id, chave)) return estado(user.id);
    tx(db, () => {
      garante(user.id);
      wallet.move(user.id, 'saldo', -p[0], 'Jogo', `${p[1]} Cristais (Realyz Lendas)`, chave);
      wallet.move('realys', 'saldo', p[0], 'Jogo', `Cristais de ${user.name}`, chave);
      db.prepare('UPDATE lendas_conta SET cristais = cristais + ? WHERE user_id = ?').run(p[1], user.id);
      anota(user.id, p[1], pacote, chave);
    });
    return estado(user.id);
  }
  // Cristais → Premium ou item de treino.
  function compra(user, { item, chave }) {
    const x = Object.hasOwn(LOJA, String(item)) ? LOJA[item] : null;
    if (!x) fail(400, 'Escolha o que comprar.');
    if (x.sempre && !(chave && db.prepare('SELECT 1 FROM lendas_extrato WHERE user_id = ? AND chave = ?').get(user.id, String(chave))) && itens(user.id)[item]) fail(409, 'Este item já é seu.', 'ja_tem');
    if (teste()) return pegaTeste(user, item, x);
    if (jaFoi(user.id, chave)) return estado(user.id);
    tx(db, () => {
      garante(user.id);
      const r = db.prepare('UPDATE lendas_conta SET cristais = cristais - ? WHERE user_id = ? AND cristais >= ?').run(x.cristais, user.id, x.cristais);
      if (!r.changes) fail(402, 'Faltam Cristais para esta compra.', 'faltam_cristais');
      if (x.dias) db.prepare('UPDATE lendas_conta SET premium_ate = MAX(premium_ate, ?) + ? WHERE user_id = ?').run(now(), x.dias * DIA, user.id);
      else db.prepare('INSERT INTO lendas_itens (id, user_id, item, usos, teste, em) VALUES (?,?,?,?,0,?)').run(newId('li'), user.id, item, x.sempre ? 1 : USOS, now());
      anota(user.id, -x.cristais, item, chave);
    });
    return estado(user.id);
  }
  function pegaTeste(user, item, x) {
    if (x.dias) fechada();
    const hoje = Math.floor(now() / DIA);
    garante(user.id);
    if (!db.prepare('UPDATE lendas_conta SET teste_dia = ? WHERE user_id = ? AND teste_dia != ?').run(hoje, user.id, hoje).changes) fail(429, 'Você já pegou o item de teste de hoje. Amanhã tem outro.', 'ja_pegou');
    db.prepare('INSERT INTO lendas_itens (id, user_id, item, usos, teste, em) VALUES (?,?,?,?,1,?)').run(newId('li'), user.id, item, x.sempre ? 1 : USOS, now());
    return estado(user.id);
  }
  // Gasta usos de um item no treino. O jogo pede um punhado por vez (12 segundos de treino, 10 usos) e só treina com o que saiu.
  function treina(user, { item }) {
    if (!Object.hasOwn(LOJA, String(item)) || !LOJA[item].treina) fail(400, 'Escolha um item de treino.');
    return tx(db, () => {
      garante(user.id);
      if (now() - conta(user.id).treino_em < 9000) fail(429, 'Calma: o treino já está andando.', 'treino_rapido');
      const l = db.prepare('SELECT id, usos FROM lendas_itens WHERE user_id = ? AND item = ? AND usos > 0 AND (teste = 0 OR ? = 1) ORDER BY teste DESC, em').all(user.id, item, teste() ? 1 : 0);
      let n = 0;
      for (const x of l) {
        const q = Math.min(10 - n, x.usos);
        db.prepare('UPDATE lendas_itens SET usos = usos - ? WHERE id = ?').run(q, x.id);
        if ((n += q) >= 10) break;
      }
      if (!n) fail(409, 'Este item de treino acabou.', 'acabou');
      db.prepare('UPDATE lendas_conta SET treino_em = ? WHERE user_id = ?').run(now(), user.id);
      return { usou: n, resta: itens(user.id)[item] || 0 };
    });
  }
  return { estado, compraCristais, compra, treina };
}
