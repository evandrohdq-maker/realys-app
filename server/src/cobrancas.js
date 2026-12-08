// Assinaturas e planos:
//   - Date+ (cliente): SEM renovação automática. Venceu, o servidor avisa ("renove quando quiser") e para.
//     O cliente renova quando quiser, com o saldo da carteira ou com Pix (os dias somam se ainda valer).
//   - Empresas e prestadores (planos Realyz/Pro) e também páginas, rádios/TVs e pacote do artista: renovação
//     automática pela carteira. Sem saldo no vencimento, os serviços do plano ficam bloqueados (volta ao
//     Grátis), mas a conta e a página continuam abertas para olhar o que tem lá; renova quando puser saldo.
//   - Pix: gera a cobrança; quando o Pix cai, o valor entra na carteira e a assinatura ativa na hora
//     (o depósito guarda o "destino" para isso).
import { fail, newId, now, toReais } from './http.js';
import { tx } from './db.js';
import { DATE_PLANS } from './routes/date.js';
import { PLANOS, valorAnual } from './planos.js';

const DIA = 86400000;
const cents = (reais) => Math.round(Number(reais) * 100);

export function makeCobrancas({ db, cfg, wallet, hub, pix, extras = [] }) {
  const avisar = (userId, tipo, aviso) => {
    try {
      if (hub) hub.send(userId, tipo, { status: 'vencido', aviso });
    } catch (e) {}
  };

  // ── Date+ ──
  const assinarDate = (userId, planId) => {
    const p = DATE_PLANS[String(planId || '')];
    if (!p) fail(400, 'Plano não encontrado.');
    return tx(db, () => {
      const at = now();
      const cur = db.prepare('SELECT * FROM date_subs WHERE user_id = ?').get(userId);
      const valendo = cur && cur.until > at ? cur : null;
      const start = valendo ? valendo.until : at;
      const until = start + p.days * DIA;
      const ref = newId('ds');
      wallet.pay(userId, p.price, 'Date', `Assinatura Date+ ${p.title}`, ref);
      wallet.move('realys', 'saldo', p.price, 'Date', `Assinatura Date+ ${p.title}`, ref);
      // renew = 1 aqui quer dizer "avisar quando vencer" (não há cobrança automática).
      db.prepare(`INSERT INTO date_subs (user_id, plan_id, started_at, until, renew, updated_at) VALUES (?,?,?,?,1,?)
        ON CONFLICT(user_id) DO UPDATE SET plan_id = excluded.plan_id, until = excluded.until, renew = 1, updated_at = excluded.updated_at,
        started_at = CASE WHEN date_subs.until > excluded.updated_at THEN date_subs.started_at ELSE excluded.started_at END`).run(userId, String(planId), start, until, at);
      db.prepare('INSERT INTO date_sub_log (id, user_id, plan_id, price, started_at, until, created_at) VALUES (?,?,?,?,?,?,?)').run(ref, userId, String(planId), p.price, start, until, at);
      return { paid: toReais(p.price) };
    });
  };

  // ── Planos Realyz e Pro ──
  const valorDoPlano = (plano, ciclo) => {
    const p = PLANOS[plano];
    if (!p || !p.mensal) return 0;
    return cents(ciclo === 'anual' ? valorAnual(p) : p.mensal);
  };
  const contratarPlano = (userId, plano, ciclo) => {
    const valor = valorDoPlano(plano, ciclo);
    if (!valor) fail(400, 'Plano inválido.');
    const nome = PLANOS[plano].nome;
    return tx(db, () => {
      const ref = newId('pl');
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
      return { paid: toReais(valor) };
    });
  };

  // ── Pagar com Pix: o Pix vira saldo e a assinatura ativa assim que ele cai ──
  const valorDoDestino = (d) => (d.tipo === 'date' ? (DATE_PLANS[d.planId] || {}).price || 0 : d.tipo === 'plano' ? valorDoPlano(d.plano, d.ciclo) : 0);
  const pagarDestino = (userId, d) => (d.tipo === 'date' ? assinarDate(userId, d.planId) : d.tipo === 'plano' ? contratarPlano(userId, d.plano, d.ciclo) : null);
  const pagarComPix = async (user, destino, descricao) => {
    const valor = valorDoDestino(destino);
    if (!valor) fail(400, 'Plano não encontrado.');
    const id = newId('dp');
    const dest = JSON.stringify(destino);
    if (pix && pix.ready) {
      const c = await pix.cobrar(valor, descricao, { clienteId: user.id });
      db.prepare('INSERT INTO deposits (id, user_id, amount, method, status, created_at, txid, pix_copia, expira_em, destino) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, user.id, valor, 'pix', 'pendente', now(), c.txid, c.copiaECola, c.expiraEm, dest);
      return { id, status: 'pendente', pix: { copiaECola: c.copiaECola, imagem: c.imagem, expiraEm: c.expiraEm }, valor: toReais(valor) };
    }
    // Pix manual (sem a API do banco): mostra a chave; o administrador confirma e a assinatura ativa.
    if (!cfg.testDeposits && !user.teste && cfg.pixChaveManual) {
      db.prepare('INSERT INTO deposits (id, user_id, amount, method, status, created_at, destino) VALUES (?,?,?,?,?,?,?)').run(id, user.id, valor, 'pix', 'pendente', now(), dest);
      return { id, status: 'pendente', manual: { chave: cfg.pixChaveManual, nome: cfg.pixNomeManual, valor: toReais(valor), referencia: id.slice(-8).toUpperCase() }, valor: toReais(valor) };
    }
    // Sem Pix nenhum: na fase de testes (ou conta de teste) o depósito entra na hora; fora dela, não.
    if (!cfg.testDeposits && !user.teste) fail(400, 'O Pix ainda não está ligado. Pague com o saldo da carteira.', 'pix_desligado');
    tx(db, () => {
      db.prepare('INSERT INTO deposits (id, user_id, amount, method, status, created_at, decided_at, destino) VALUES (?,?,?,?,?,?,?,?)').run(id, user.id, valor, 'pix', 'confirmado', now(), now(), dest);
      wallet.move(user.id, 'saldo', valor, 'Depósito', `Depósito de teste por Pix (${descricao})`, id);
    });
    pagarDestino(user.id, destino);
    return { id, status: 'confirmado', valor: toReais(valor) };
  };
  // Chamado pela carteira quando um Pix com destino é confirmado pelo banco.
  const aoConfirmarDeposito = (dep) => {
    if (!dep || !dep.destino) return;
    try {
      pagarDestino(dep.user_id, JSON.parse(dep.destino));
      avisar(dep.user_id, 'assinatura_paga', 'Pix recebido. Sua assinatura está ativa.');
    } catch (e) {
      avisar(dep.user_id, 'assinatura_paga', 'Pix recebido e guardado no seu saldo. Toque em Assinar para ativar.');
    }
  };

  // ── Date+ venceu: avisa uma vez e para (sem cobrança automática) ──
  const avisarVencidos = () => {
    let n = 0;
    for (const s of db.prepare('SELECT * FROM date_subs WHERE renew = 1 AND until <= ? LIMIT 200').all(now())) {
      db.prepare('UPDATE date_subs SET renew = 0, updated_at = ? WHERE user_id = ?').run(now(), s.user_id);
      avisar(s.user_id, 'date_plano', 'Seu Date+ venceu. Renove quando quiser, com o saldo ou com Pix.');
      n++;
    }
    return n;
  };

  // ── Planos de empresa/prestador venceram: renova pela carteira; sem saldo, bloqueia o plano ──
  const renovarPlanos = () => {
    let n = 0;
    for (const l of db.prepare(`SELECT * FROM planos_conta WHERE status = 'ativo' AND ate IS NOT NULL AND ate <= ? LIMIT 200`).all(now())) {
      const nome = (PLANOS[l.plano] || {}).nome || l.plano;
      try {
        contratarPlano(l.owner_id, l.plano, l.ciclo === 'anual' ? 'anual' : 'mensal');
        n++;
      } catch (e) {
        db.prepare(`UPDATE planos_conta SET status = 'cancelado', updated_at = ? WHERE owner_id = ?`).run(now(), l.owner_id);
        avisar(l.owner_id, 'plano_conta', `O plano ${nome} venceu e não havia saldo. Os serviços do plano ficaram bloqueados; sua página continua aberta. Coloque saldo (Pix) e renove.`);
      }
    }
    return n;
  };

  // Tudo de uma vez (a cada minuto, pelo app.js). Um erro numa parte não para as outras.
  const varrer = () => {
    const r = {};
    for (const [nome, fn] of [['date', avisarVencidos], ['planos', renovarPlanos], ...extras]) {
      try {
        r[nome] = fn();
      } catch (e) {
        r[nome] = 'erro: ' + e.message;
      }
    }
    return r;
  };

  return { assinarDate, contratarPlano, pagarComPix, aoConfirmarDeposito, avisarVencidos, renovarPlanos, varrer, valorDoPlano };
}
