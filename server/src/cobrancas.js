// Cobranças mensais (renovação automática pela carteira), num lugar só, a cada minuto:
//   - Date+: renova o mesmo plano quando vence (se a renovação estiver ligada).
//   - Planos de empresa/prestador (Realyz, Pro): renova mensal ou anual quando vence.
//   - Também passa nas que já tinham cobrança própria: páginas, rádios/TVs (estações) e pacote do artista.
// Sem saldo: não renova, desliga a renovação e avisa no celular (a pessoa paga de novo quando quiser).
// Cada renovação entra no extrato (ledger) com uma referência única; o valor vai para a conta do Realyz.
import { newId, now } from './http.js';
import { DATE_PLANS } from './routes/date.js';
import { PLANOS, valorAnual } from './planos.js';

const DIA = 86400000;
const cents = (reais) => Math.round(Number(reais) * 100);

export function makeCobrancas({ db, wallet, hub, extras = [] }) {
  const avisar = (userId, tipo, aviso) => {
    try {
      if (hub) hub.send(userId, tipo, { status: 'vencido', aviso });
    } catch (e) {}
  };
  const cobrar = (userId, valor, cat, descricao, ref) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      wallet.pay(userId, valor, cat, descricao, ref);
      wallet.move('realys', 'saldo', valor, cat, descricao, ref);
      db.exec('COMMIT');
      return true;
    } catch (e) {
      db.exec('ROLLBACK');
      return false;
    }
  };

  // Date+: vencida e com renovação ligada → cobra o mesmo plano e soma os dias.
  const renovarDate = () => {
    let n = 0;
    for (const s of db.prepare('SELECT * FROM date_subs WHERE renew = 1 AND until <= ? LIMIT 200').all(now())) {
      const p = DATE_PLANS[s.plan_id];
      if (!p) {
        db.prepare('UPDATE date_subs SET renew = 0, updated_at = ? WHERE user_id = ?').run(now(), s.user_id);
        continue;
      }
      const ref = newId('ds');
      if (cobrar(s.user_id, p.price, 'Date', `Renovação Date+ ${p.title}`, ref)) {
        const inicio = Math.max(s.until, now() - DIA); // venceu há pouco: continua do vencimento
        const ate = inicio + p.days * DIA;
        db.prepare('UPDATE date_subs SET until = ?, updated_at = ? WHERE user_id = ?').run(ate, now(), s.user_id);
        db.prepare('INSERT INTO date_sub_log (id, user_id, plan_id, price, started_at, until, created_at) VALUES (?,?,?,?,?,?,?)').run(ref, s.user_id, s.plan_id, p.price, inicio, ate, now());
        n++;
      } else {
        db.prepare('UPDATE date_subs SET renew = 0, updated_at = ? WHERE user_id = ?').run(now(), s.user_id);
        avisar(s.user_id, 'date_plano', `O Date+ ${p.title} não renovou por falta de saldo. Adicione saldo e assine de novo.`);
      }
    }
    return n;
  };

  // Planos Realyz e Pro (empresa e prestador): ativo e vencido → cobra o ciclo de novo.
  const valorDoPlano = (plano, ciclo) => {
    const p = PLANOS[plano];
    if (!p || !p.mensal) return 0;
    return cents(ciclo === 'anual' ? valorAnual(p) : p.mensal);
  };
  const renovarPlanos = () => {
    let n = 0;
    for (const l of db.prepare(`SELECT * FROM planos_conta WHERE status = 'ativo' AND ate IS NOT NULL AND ate <= ? LIMIT 200`).all(now())) {
      const valor = valorDoPlano(l.plano, l.ciclo);
      const nome = (PLANOS[l.plano] || {}).nome || l.plano;
      if (!valor) continue;
      const ref = newId('pl');
      if (cobrar(l.owner_id, valor, 'Plano', `Renovação do plano ${nome} (${l.ciclo === 'anual' ? 'anual' : 'mensal'})`, ref)) {
        const ate = Math.max(l.ate, now() - DIA) + (l.ciclo === 'anual' ? 365 : 30) * DIA;
        db.prepare('UPDATE planos_conta SET ate = ?, updated_at = ? WHERE owner_id = ?').run(ate, now(), l.owner_id);
        n++;
      } else {
        db.prepare(`UPDATE planos_conta SET status = 'cancelado', updated_at = ? WHERE owner_id = ?`).run(now(), l.owner_id);
        avisar(l.owner_id, 'plano_conta', `O plano ${nome} não renovou por falta de saldo. Sua conta voltou para o Grátis até você pagar.`);
      }
    }
    return n;
  };

  // Contratar agora, pagando com a carteira (antes ficava "aguardando pagamento" até o administrador ativar).
  const contratarPlano = (userId, plano, ciclo) => {
    const valor = valorDoPlano(plano, ciclo);
    if (!valor) return false;
    const nome = PLANOS[plano].nome;
    const ref = newId('pl');
    db.exec('BEGIN IMMEDIATE');
    try {
      wallet.pay(userId, valor, 'Plano', `Plano ${nome} (${ciclo === 'anual' ? 'anual' : 'mensal'})`, ref);
      wallet.move('realys', 'saldo', valor, 'Plano', `Plano ${nome}`, ref);
      const t = now();
      const atual = db.prepare('SELECT * FROM planos_conta WHERE owner_id = ?').get(userId);
      // Mesmo plano ainda valendo: os dias somam no fim dele.
      const inicio = atual && atual.status === 'ativo' && atual.plano === plano && atual.ate > t ? atual.ate : t;
      const ate = inicio + (ciclo === 'anual' ? 365 : 30) * DIA;
      db.prepare(
        `INSERT INTO planos_conta (owner_id, plano, ciclo, status, desde, ate, pedido_em, updated_at) VALUES (?,?,?,'ativo',?,?,?,?)
         ON CONFLICT(owner_id) DO UPDATE SET plano = excluded.plano, ciclo = excluded.ciclo, status = 'ativo', desde = excluded.desde, ate = excluded.ate, updated_at = excluded.updated_at`
      ).run(userId, plano, ciclo, t, ate, t, t);
      db.exec('COMMIT');
      return true;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };

  // Tudo de uma vez (chamado a cada minuto pelo app.js). Um erro numa cobrança não para as outras.
  const varrer = () => {
    const r = {};
    for (const [nome, fn] of [['date', renovarDate], ['planos', renovarPlanos], ...extras]) {
      try {
        r[nome] = fn();
      } catch (e) {
        r[nome] = 'erro: ' + e.message;
      }
    }
    return r;
  };

  return { renovarDate, renovarPlanos, contratarPlano, varrer, valorDoPlano };
}
