// Músicas Premium: sem propaganda e com músicas guardadas no celular (dentro do app, sob controle do
// Realyz). Os 3 primeiros meses são grátis (uma vez por conta); depois, mensal pela carteira.
// Não pagou (sem saldo) ou cancelou e o mês acabou: o plano para e o app bloqueia as músicas guardadas.
// O app recebe "ate" (até quando vale) e a hora do servidor, e guarda para bloquear mesmo sem internet.
import { fail, newId, toReais } from './http.js';
import { tx } from './db.js';

const DIA = 86400000;
export const MUSICA_PREMIUM = { nome: 'Músicas Premium', cents: 2390, dias: 30, gratisMeses: 3 };

export function makeMusicaPremium({ db, wallet, fiscal, agora = () => Date.now() }) {
  const ler = (userId) => db.prepare('SELECT * FROM musica_premium WHERE user_id = ?').get(userId);

  // Renova sozinho quando o mês vence (enquanto não estiver cancelado). Sem saldo: fica "atrasado".
  function renovar(userId) {
    let p = ler(userId);
    let guarda = 0;
    while (p && p.status === 'ok' && p.ate <= agora() && guarda++ < 12) {
      try {
        tx(db, () => {
          const ref = newId('mp');
          wallet.pay(userId, MUSICA_PREMIUM.cents, 'Planos', `${MUSICA_PREMIUM.nome} (mensal)`, ref);
          wallet.move('realys', 'saldo', MUSICA_PREMIUM.cents, 'Planos', MUSICA_PREMIUM.nome, ref);
          if (fiscal) fiscal.registrar({ origem: 'plano', ref, tomadorId: userId, valorCents: MUSICA_PREMIUM.cents, descricao: 'Músicas Premium (mensal)' });
          db.prepare('UPDATE musica_premium SET ate = ate + ?, updated_at = ? WHERE user_id = ?').run(MUSICA_PREMIUM.dias * DIA, agora(), userId);
        });
      } catch (e) {
        db.prepare("UPDATE musica_premium SET status = 'atrasado', updated_at = ? WHERE user_id = ?").run(agora(), userId);
      }
      p = ler(userId);
    }
    return p;
  }

  function view(userId) {
    const p = renovar(userId);
    const t = agora();
    const ativo = !!(p && p.status !== 'atrasado' && p.ate > t);
    return {
      nome: MUSICA_PREMIUM.nome,
      preco: toReais(MUSICA_PREMIUM.cents),
      ativo,
      ate: p ? p.ate : null,
      gratisAte: p ? p.gratis_ate : null,
      gratis: !!(p && t < p.gratis_ate),
      status: p ? p.status : null,
      renova: !!(p && p.status === 'ok'),
      // Já usou os meses grátis? Assinar de novo cobra na hora.
      jaUsouGratis: !!p,
      agora: t,
    };
  }

  function assinar(userId) {
    const p = ler(userId);
    const t = agora();
    if (p && p.status !== 'atrasado' && p.ate > t) {
      // Estava cancelado mas ainda no período pago: só volta a renovar.
      if (p.status === 'cancelado') db.prepare("UPDATE musica_premium SET status = 'ok', updated_at = ? WHERE user_id = ?").run(t, userId);
      return view(userId);
    }
    if (!p) {
      const ate = t + MUSICA_PREMIUM.gratisMeses * MUSICA_PREMIUM.dias * DIA;
      db.prepare("INSERT INTO musica_premium (user_id, gratis_ate, ate, status, created_at, updated_at) VALUES (?,?,?,'ok',?,?)").run(userId, ate, ate, t, t);
      return view(userId);
    }
    // Voltando depois de vencer: paga o mês na hora.
    tx(db, () => {
      const ref = newId('mp');
      wallet.pay(userId, MUSICA_PREMIUM.cents, 'Planos', `${MUSICA_PREMIUM.nome} (mensal)`, ref);
      wallet.move('realys', 'saldo', MUSICA_PREMIUM.cents, 'Planos', MUSICA_PREMIUM.nome, ref);
      if (fiscal) fiscal.registrar({ origem: 'plano', ref, tomadorId: userId, valorCents: MUSICA_PREMIUM.cents, descricao: 'Músicas Premium (mensal)' });
      db.prepare("UPDATE musica_premium SET ate = ?, status = 'ok', updated_at = ? WHERE user_id = ?").run(t + MUSICA_PREMIUM.dias * DIA, t, userId);
    });
    return view(userId);
  }

  // Cancelar: continua valendo até o fim do mês já pago (ou do grátis), depois bloqueia.
  function cancelar(userId) {
    if (!ler(userId)) fail(404, 'Você não tem o Premium.');
    db.prepare("UPDATE musica_premium SET status = 'cancelado', updated_at = ? WHERE user_id = ?").run(agora(), userId);
    return view(userId);
  }

  const ativo = (userId) => view(userId).ativo;
  return { view, assinar, cancelar, ativo };
}
