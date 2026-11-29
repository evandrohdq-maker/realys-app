// Plano das rádios e TVs (Play). Regras:
// - A rádio/TV fica ligada a uma página do dono (o perfil social cria a página, ex.: "Sky Radios",
//   e insere a rádio nela). Não fica no perfil pessoal.
// - 1º mês grátis. Depois, mensal R$ 99,90 ou anual por 75% de 12 meses (R$ 899,10).
// - Vencido, o servidor cobra da carteira do dono. Sem saldo, a estação sai do ar (some da lista)
//   até pagar; a página continua. Pagou, volta sozinha.
import { newId, now } from './http.js';
import { tx } from './db.js';

const DIA = 86400000;
export const ESTACAO_GRATIS_DIAS = 30;
export const ESTACAO_PRECOS = { mensal: { cents: 9990, dias: 30, nome: 'Mensal' }, anual: { cents: 89910, dias: 365, nome: 'Anual' } };

export function makeEstacaoPlano(db, wallet) {
  const get = (id) => db.prepare('SELECT * FROM estacoes WHERE id = ?').get(id);
  const view = (e) => {
    const p = ESTACAO_PRECOS[e.plano] || ESTACAO_PRECOS.mensal;
    const emTeste = e.gratis_ate && now() < e.gratis_ate;
    return { plano: e.plano || 'mensal', nome: p.nome, valor: p.cents / 100, gratisAte: e.gratis_ate, pagoAte: e.pago_ate, status: e.plano_status || 'ok', emTeste: !!emTeste };
  };
  // Cobra os períodos vencidos (um de cada vez). Sem saldo: fica "atrasado" (fora do ar).
  const cobrar = (id) => {
    let e = get(id);
    if (!e || e.status !== 'ativa') return e;
    const preco = ESTACAO_PRECOS[e.plano] || ESTACAO_PRECOS.mensal;
    let guarda = 0;
    while (e.pago_ate && e.pago_ate <= now() && guarda++ < 24) {
      try {
        tx(db, () => {
          const ref = newId('rp');
          const oQue = e.kind === 'tv' ? 'TV' : 'rádio';
          wallet.pay(e.owner_id, preco.cents, 'Plano da rádio/TV', `Plano ${preco.nome} da ${oQue} ${e.name}`, ref);
          wallet.move('realys', 'saldo', preco.cents, 'Plano da rádio/TV', `Plano ${preco.nome} · ${e.name}`, ref);
          // Atrasada e pagou depois: o novo período conta a partir de hoje.
          const base = e.plano_status === 'atrasado' ? now() : e.pago_ate;
          db.prepare(`UPDATE estacoes SET pago_ate = ?, plano_status = 'ok' WHERE id = ?`).run(base + preco.dias * DIA, e.id);
        });
      } catch (err) {
        db.prepare(`UPDATE estacoes SET plano_status = 'atrasado' WHERE id = ?`).run(e.id);
        break;
      }
      e = get(id);
    }
    return get(id);
  };
  // Passa por todas as vencidas (antes de montar a lista pública).
  const cobrarVencidas = () => {
    for (const { id } of db.prepare(`SELECT id FROM estacoes WHERE status = 'ativa' AND pago_ate IS NOT NULL AND pago_ate <= ? AND plano_status != 'atrasado'`).all(now())) cobrar(id);
  };
  const novo = (plano) => {
    const ate = now() + ESTACAO_GRATIS_DIAS * DIA;
    return { plano: ESTACAO_PRECOS[plano] ? plano : 'mensal', gratis_ate: ate, pago_ate: ate };
  };
  return { view, cobrar, cobrarVencidas, novo };
}
