import { orgaoIsento } from './orgaoIsento.js';
// Plano da loja no servidor (Shop e Food). Mesmas regras do app (src/planoLoja.js):
// - Montar a loja e a vitrine é grátis. O plano só é pedido quando a loja vai aceitar o 1º pedido.
// - Mensal R$ 49,90 ou anual por 75% de 12 meses (R$ 449,10). O 1º mês é grátis nos dois.
// - Vencido, o servidor cobra da carteira da loja na hora em que ela vai aceitar um pedido (ou quando
//   abre o plano). Sem saldo, o plano fica "atrasado" e a loja não aceita pedido novo até pagar.
//   Cancelar pedido continua liberado sempre (o cliente nunca fica preso).
import { HttpError, newId, now } from './http.js';
import { tx } from './db.js';

const DIA = 86400000;
export const LOJA_GRATIS_DIAS = 30;
export const LOJA_PRECOS = { mensal: { cents: 4990, dias: 30, nome: 'Mensal' }, anual: { cents: 44910, dias: 365, nome: 'Anual' } };
// Plano Combo (loja + Licitações num plano só): soma o plano da loja com o plano Licitante e tira R$ 5
// de cada cobrança. Mensal: R$ 49,90 + R$ 29,90 − R$ 5 = R$ 74,80.
// Anual: R$ 449,10 + 12 × R$ 29,90 − R$ 5 = R$ 802,90.
export const COMBO_DESCONTO_CENTS = 500;
export const LICITANTE_CENTS = 2990;
// O que o combo soma ao plano da loja em cada cobrança (Licitações do período menos o desconto).
export const comboExtra = (plan) => (plan === 'anual' ? LICITANTE_CENTS * 12 : LICITANTE_CENTS) - COMBO_DESCONTO_CENTS;

export function makeLojaPlano(db, wallet) {
  const get = (companyId) => db.prepare('SELECT * FROM loja_planos WHERE company_id = ?').get(companyId);
  const view = (p) =>
    p
      ? { plan: p.plan, nome: LOJA_PRECOS[p.plan].nome + (p.combo ? ' · Combo com Licitações' : ''), valor: (LOJA_PRECOS[p.plan].cents + (p.combo ? comboExtra(p.plan) : 0)) / 100, combo: !!p.combo, since: p.since, gratisAte: p.since + LOJA_GRATIS_DIAS * DIA, pagoAte: p.paid_until, status: p.status }
      : null;
  // Vencido: tenta cobrar (quantos períodos estiverem atrasados, um de cada vez). Devolve o plano atualizado.
  const cobrarSeVenceu = (company) => {
    let p = get(company.id);
    if (!p) return null;
    let guarda = 0;
    while (p.paid_until <= now() && guarda++ < 24) {
      const preco = LOJA_PRECOS[p.plan];
      const total = preco.cents + (p.combo ? comboExtra(p.plan) : 0);
      const nome = p.combo ? `Plano Combo ${preco.nome} (loja + Licitações)` : `Plano ${preco.nome}`;
      try {
        tx(db, () => {
          const ref = newId('lp');
          wallet.pay(company.owner_id, total, 'Plano da loja', `${nome} da loja ${company.name}`, ref);
          wallet.move('realys', 'saldo', total, 'Plano da loja', `${nome} · ${company.name}`, ref);
          db.prepare(`UPDATE loja_planos SET paid_until = paid_until + ?, status = 'ok', updated_at = ? WHERE company_id = ?`).run(preco.dias * DIA, now(), company.id);
        });
      } catch (e) {
        db.prepare(`UPDATE loja_planos SET status = 'atrasado', updated_at = ? WHERE company_id = ?`).run(now(), company.id);
        break;
      }
      p = get(company.id);
    }
    return get(company.id);
  };
  // A loja vai aceitar/andar com um pedido: precisa de plano escolhido e em dia.
  const ISENTO = { plan: 'isento', status: 'ok', isento: true };
  const exigir = (company) => {
    if (orgaoIsento(db, company.owner_id)) return ISENTO; // órgão público: sem plano da loja
    const p = cobrarSeVenceu(company);
    if (!p) throw new HttpError(402, 'Para aceitar o primeiro pedido, escolha o plano da loja: mensal (R$ 49,90) ou anual (R$ 449,10). O primeiro mês é grátis.', 'escolher_plano');
    if (p.status === 'atrasado') throw new HttpError(402, `O plano da loja venceu e não havia saldo na carteira para pagar (${((LOJA_PRECOS[p.plan].cents + (p.combo ? comboExtra(p.plan) : 0)) / 100).toFixed(2).replace('.', ',')}). Adicione saldo e toque em pagar o plano.`, 'plano_atrasado');
    return p;
  };
  const escolher = (company, plan) => {
    if (!LOJA_PRECOS[plan]) throw new HttpError(400, 'Plano inválido. Use mensal ou anual.');
    const p = get(company.id);
    const t = now();
    if (!p) {
      db.prepare(`INSERT INTO loja_planos (company_id, plan, since, paid_until, status, updated_at) VALUES (?,?,?,?, 'ok', ?)`).run(company.id, plan, t, t + LOJA_GRATIS_DIAS * DIA, t);
    } else {
      // Troca de plano vale a partir do próximo vencimento.
      db.prepare('UPDATE loja_planos SET plan = ?, updated_at = ? WHERE company_id = ?').run(plan, t, company.id);
    }
    return view(get(company.id));
  };
  // ── Combo com Licitações ──
  // Ligar: cobra agora só a parte das Licitações (com o desconto) proporcional aos dias até o próximo
  // vencimento do plano da loja (descontando os dias que um plano Licitante avulso já pagou). Daí em
  // diante, uma cobrança só, junto com o plano da loja. O Licitante avulso deixa de renovar.
  const comboAtivo = (userId) => {
    const r = db.prepare("SELECT lp.* FROM loja_planos lp JOIN companies c ON c.id = lp.company_id WHERE c.owner_id = ? AND lp.combo = 1 AND lp.status = 'ok' AND lp.paid_until > ?").get(userId, now());
    return r ? r.paid_until : 0;
  };
  const comboView = (company) => {
    const p = get(company.id);
    return {
      temPlanoLoja: !!p,
      ativo: !!(p && p.combo),
      plano: p ? p.plan : null,
      descontoMes: COMBO_DESCONTO_CENTS / 100,
      licitacoesMes: LICITANTE_CENTS / 100,
      lojaMensal: LOJA_PRECOS.mensal.cents / 100,
      lojaAnual: LOJA_PRECOS.anual.cents / 100,
      totalMensal: (LOJA_PRECOS.mensal.cents + comboExtra('mensal')) / 100,
      totalAnual: (LOJA_PRECOS.anual.cents + comboExtra('anual')) / 100,
      pagoAte: p ? p.paid_until : null,
    };
  };
  const ativarCombo = (company) => {
    const p = cobrarSeVenceu(company);
    if (!p) throw new HttpError(409, 'Escolha primeiro o plano da loja (mensal ou anual). O combo junta as Licitações nele.', 'escolher_plano');
    if (p.status === 'atrasado') throw new HttpError(402, 'O plano da loja está atrasado. Pague o plano antes de ligar o combo.', 'plano_atrasado');
    if (p.combo) return comboView(company);
    const lic = db.prepare('SELECT * FROM lic_planos WHERE user_id = ?').get(company.owner_id);
    const desde = Math.max(now(), lic && lic.status === 'ok' ? lic.paid_until : 0);
    const dias = Math.max(0, Math.ceil((p.paid_until - desde) / DIA));
    const cents = Math.round((comboExtra(p.plan) * dias) / LOJA_PRECOS[p.plan].dias);
    tx(db, () => {
      if (cents > 0) {
        const ref = newId('lp');
        wallet.pay(company.owner_id, cents, 'Plano da loja', `Combo: Licitações até o vencimento do plano da loja (${dias} dias)`, ref);
        wallet.move('realys', 'saldo', cents, 'Plano da loja', `Combo Licitações · ${company.name}`, ref);
      }
      db.prepare('UPDATE loja_planos SET combo = 1, updated_at = ? WHERE company_id = ?').run(now(), company.id);
      if (lic && lic.status === 'ok') db.prepare("UPDATE lic_planos SET status = 'cancelado', updated_at = ? WHERE user_id = ?").run(now(), company.owner_id);
    });
    return { ...comboView(company), cobrado: cents / 100 };
  };
  // Desligar: as Licitações continuam até o vencimento já pago; a próxima cobrança volta a ser só a loja.
  const desativarCombo = (company) => {
    const p = get(company.id);
    if (p && p.combo) {
      db.prepare('UPDATE loja_planos SET combo = 0, updated_at = ? WHERE company_id = ?').run(now(), company.id);
      if (p.paid_until > now()) {
        db.prepare(`INSERT INTO lic_planos (user_id, paid_until, status, created_at, updated_at) VALUES (?,?, 'cancelado', ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET paid_until = MAX(lic_planos.paid_until, excluded.paid_until), status = 'cancelado', updated_at = excluded.updated_at`).run(company.owner_id, p.paid_until, now(), now());
      }
    }
    return comboView(company);
  };
  const isentoView = { plan: 'isento', nome: 'Órgão público (isento)', valor: 0, status: 'ok', isento: true };
  return {
    get: (c) => (orgaoIsento(db, c.owner_id) ? isentoView : view(cobrarSeVenceu(c))),
    exigir,
    escolher: (c, plan) => (orgaoIsento(db, c.owner_id) ? isentoView : escolher(c, plan)),
    pagar: (c) => (orgaoIsento(db, c.owner_id) ? isentoView : view(cobrarSeVenceu(c))),
    comboAtivo, comboView, ativarCombo, desativarCombo,
  };
}
