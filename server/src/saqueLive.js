// Saque dos presentes das lives (créditos de live).
// - O fã paga o presente; o Realyz retém 10% no envio e o criador recebe 90% em créditos de live.
// - No saque, o criador fica com 75% do que os fãs pagaram (o Realyz fica com 25% no total).
// - Pagamento mensal automático: no dia 15, o que entrou até o fim do mês anterior é pago por Pix,
//   sem o criador pedir. Abaixo de R$ 50, acumula para o mês seguinte.
// - Saque antecipado: a partir de R$ 1.000 em presentes recebidos, saca na hora e perde 15% (63,75%).
// - O Pix vai para a chave que o criador cadastrou ou, se não houver, para o CNPJ do perfil de trabalho
//   (para receber presentes é obrigatório ter CNPJ). Se o Pix falhar, o valor volta para os créditos e
//   entra no pagamento do mês seguinte: nunca fica retido pelo Realyz.
// Valores em centavos de "valor pago pelos fãs" (fã) e de créditos (90% disso).
import { fail, newId, now } from './http.js';
import { tx } from './db.js';

export const SAQUE_LIVE = { keepPct: 75, anteciparPerdaPct: 15, minMensal: 5000, minAntecipado: 100000, diaPagamento: 15 };

const BRT = 3 * 3600000;
export const mesDe = (at) => { const d = new Date(at - BRT); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
export const inicioDoMes = (at) => { const d = new Date(at - BRT); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) + BRT; };
const diaBrt = (at) => new Date(at - BRT).getUTCDate();

// Créditos (90% do que os fãs pagaram) → quanto o criador recebe.
export function liquido(creditos, { giftFeePct = 10, antecipado = false } = {}) {
  const fas = creditos / (1 - giftFeePct / 100);
  const keep = SAQUE_LIVE.keepPct * (antecipado ? 1 - SAQUE_LIVE.anteciparPerdaPct / 100 : 1);
  return Math.floor((fas * keep) / 100);
}

export function makeSaqueLive({ db, cfg, wallet, hub }) {
  const feePct = cfg.giftFeePct ?? 10;
  const cnpjDe = (userId) => {
    const u = db.prepare('SELECT doc FROM users WHERE id = ?').get(userId);
    if (u && /^\d{14}$/.test(u.doc || '')) return u.doc;
    const p = db.prepare("SELECT cnpj FROM perfis_trabalho WHERE owner_id = ? AND status = 'ativo' AND tipo IN ('criador','artista') ORDER BY created_at LIMIT 1").get(userId)
      || db.prepare("SELECT cnpj FROM perfis_trabalho WHERE owner_id = ? AND status = 'ativo' ORDER BY created_at LIMIT 1").get(userId);
    return p ? String(p.cnpj).replace(/\D/g, '') : null;
  };
  const chaveDe = (userId) => {
    const k = db.prepare('SELECT chave FROM saque_pix WHERE user_id = ?').get(userId);
    return k ? { chave: k.chave, origem: 'cadastrada' } : (cnpjDe(userId) ? { chave: cnpjDe(userId), origem: 'cnpj' } : null);
  };
  // Créditos que já fecharam (entraram antes do início do mês atual) e ainda não saíram.
  const fechados = (userId, at) => {
    const w = wallet.get(userId);
    const saldo = w ? w.live_credits : 0;
    if (saldo <= 0) return 0;
    const ate = inicioDoMes(at);
    const entrou = db.prepare("SELECT COALESCE(SUM(amount),0) s FROM ledger WHERE user_id = ? AND bucket = 'live' AND amount > 0 AND created_at < ?").get(userId, ate).s;
    const saiu = -db.prepare("SELECT COALESCE(SUM(amount),0) s FROM ledger WHERE user_id = ? AND bucket = 'live' AND amount < 0").get(userId).s;
    return Math.max(0, Math.min(saldo, entrou - saiu));
  };
  const pagar = (userId, creditos, { kind, mes = null, antecipado = false, chave }) => {
    const bruto = liquido(creditos, { giftFeePct: feePct, antecipado });
    // Impostos (SAQUE_IMPOSTO_PCT, definido pelo contador) saem do que o criador recebe.
    const imposto = Math.round((bruto * (cfg.saqueImpostoPct || 0)) / 100);
    const net = bruto - imposto;
    const id = newId('wd');
    tx(db, () => {
      wallet.move(userId, 'live', -creditos, 'Saque', kind === 'live_mensal' ? `Pagamento dos presentes de ${mes}` : 'Saque antecipado dos presentes', id);
      if (creditos - bruto > 0) wallet.move('realys', 'saldo', creditos - bruto, 'Saque de presentes', `Parte do Realyz no saque ${id}`, id);
      if (imposto > 0) wallet.move('realys', 'saldo', imposto, 'Impostos', `Impostos retidos no saque ${id}`, id);
      db.prepare('INSERT INTO withdrawals (id, user_id, amount, pix_key, status, created_at, kind, mes, bruto) VALUES (?,?,?,?,?,?,?,?,?)').run(id, userId, net, chave, 'pendente', now(), kind, mes, creditos);
    });
    hub && hub.send(userId, 'withdrawal', { id, status: 'pendente', amount: net / 100 });
    return { id, net, creditos, imposto };
  };

  return {
    cnpjDe, chaveDe, fechados,
    situacao(userId, at = Date.now()) {
      const w = wallet.get(userId);
      const total = w ? w.live_credits : 0;
      const f = fechados(userId, at);
      const k = chaveDe(userId);
      return {
        creditos: total, fechados: f, liquidoMensal: liquido(f, { giftFeePct: feePct }), liquidoAntecipado: liquido(total, { giftFeePct: feePct, antecipado: true }),
        recebidoFas: Math.round(total / (1 - feePct / 100)), podeAntecipar: Math.round(total / (1 - feePct / 100)) >= SAQUE_LIVE.minAntecipado,
        chave: k ? k.chave : null, chaveOrigem: k ? k.origem : null, temCnpj: !!cnpjDe(userId),
        historico: db.prepare("SELECT id, amount, status, kind, mes, created_at FROM withdrawals WHERE user_id = ? AND kind != 'saldo' ORDER BY created_at DESC LIMIT 24").all(userId),
      };
    },
    definirChave(userId, chave) {
      const c = String(chave || '').trim();
      if (!c) { db.prepare('DELETE FROM saque_pix WHERE user_id = ?').run(userId); return chaveDe(userId); }
      if (c.length < 5 || c.length > 80) fail(400, 'Chave Pix inválida.');
      db.prepare('INSERT INTO saque_pix (user_id, chave, updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET chave = excluded.chave, updated_at = excluded.updated_at').run(userId, c, now());
      return chaveDe(userId);
    },
    antecipar(userId) {
      const w = wallet.get(userId);
      const total = w ? w.live_credits : 0;
      if (Math.round(total / (1 - feePct / 100)) < SAQUE_LIVE.minAntecipado) fail(400, 'O saque antecipado é a partir de R$ 1.000 em presentes recebidos. Antes disso, o pagamento é automático no dia 15.');
      const k = chaveDe(userId);
      if (!k) fail(400, 'Cadastre o CNPJ no perfil de trabalho ou uma chave Pix para receber.');
      return pagar(userId, total, { kind: 'live_antecipado', antecipado: true, chave: k.chave });
    },
    // Roda de hora em hora; a partir do dia 15, paga o mês anterior (uma vez por pessoa e mês).
    fecharMes(at = Date.now(), { forcar = false } = {}) {
      if (!forcar && diaBrt(at) < SAQUE_LIVE.diaPagamento) return [];
      const mes = mesDe(inicioDoMes(at) - 1);
      const quem = db.prepare("SELECT user_id FROM wallets WHERE live_credits > 0 AND user_id NOT IN (SELECT user_id FROM withdrawals WHERE kind = 'live_mensal' AND mes = ?)").all(mes);
      const pagos = [];
      for (const { user_id: uid } of quem) {
        const f = fechados(uid, at);
        if (liquido(f, { giftFeePct: feePct }) < SAQUE_LIVE.minMensal) continue; // abaixo de R$ 50: acumula
        const k = chaveDe(uid);
        if (!k) continue; // sem CNPJ nem chave: fica guardado no nome dele até cadastrar
        pagos.push({ userId: uid, ...pagar(uid, f, { kind: 'live_mensal', mes, chave: k.chave }) });
      }
      return pagos;
    },
  };
}
