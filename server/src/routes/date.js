// Date+ (assinatura do Date) guardada no servidor. Antes ficava só no celular e a chamada de vídeo
// do Date era conferida só no app. Agora:
//   - GET  /date/assinatura           → minha assinatura (ou null)
//   - POST /date/assinatura {planId}  → assina com o saldo da carteira; se ainda tiver uma valendo,
//                                        os dias somam no fim dela
//   - POST /date/assinatura/cancelar  → desliga a renovação (o que já foi pago vale até o fim)
// A chamada de vídeo do Date (POST /video-calls com ctx 'date') confere aqui quem liga.
import { fail, newId, now, toReais } from '../http.js';
import { tx } from '../db.js';

// Mesmos planos do app (src/datePlans.js). Preço em centavos.
export const DATE_PLANS = {
  semanal: { title: 'Semanal', days: 7, price: 990 },
  mensal: { title: 'Mensal', days: 30, price: 1490 },
  semestral: { title: 'Semestral', days: 182, price: 5990 },
  anual: { title: 'Anual', days: 365, price: 8990 },
};
const DIA = 86400000;

export function dateSubOf(db, userId, at = now()) {
  const s = db.prepare('SELECT * FROM date_subs WHERE user_id = ?').get(userId);
  return s && s.until > at ? s : null;
}

export default function dateRoutes(r, { db, wallet, cobrancas }) {
  // Sem renovação automática: renew = false sempre (o cliente renova quando quiser).
  const view = (s) => (s ? { planId: s.plan_id, title: (DATE_PLANS[s.plan_id] || {}).title || s.plan_id, start: s.started_at, until: s.until, renew: false } : null);

  r.get('/date/assinatura', ({ user }) => ({ sub: view(dateSubOf(db, user.id)) }));

  // Assinar ou renovar (sem renovação automática): com o saldo da carteira ou com Pix (pay: 'pix').
  r.post('/date/assinatura', async ({ user, body }) => {
    const p = DATE_PLANS[String(body.planId || '')];
    if (!p) fail(400, 'Plano não encontrado.');
    if (body.pay === 'pontos') fail(400, 'Na sua conta, o Date+ é pago com o saldo da carteira ou com Pix.', 'so_saldo');
    if (body.pay === 'pix') {
      const r2 = await cobrancas.pagarComPix(user, { tipo: 'date', planId: String(body.planId) }, `Date+ ${p.title} (${user.name})`);
      return { ...r2, sub: view(dateSubOf(db, user.id)) };
    }
    const r2 = cobrancas.assinarDate(user.id, body.planId);
    return { sub: view(dateSubOf(db, user.id)), paid: r2.paid };
  });

  r.post('/date/assinatura/cancelar', ({ user }) => {
    const s = dateSubOf(db, user.id);
    if (!s) fail(404, 'Você não tem assinatura do Date+ valendo.');
    db.prepare('UPDATE date_subs SET renew = 0, updated_at = ? WHERE user_id = ?').run(now(), user.id);
    return { sub: view(dateSubOf(db, user.id)) };
  });
}
