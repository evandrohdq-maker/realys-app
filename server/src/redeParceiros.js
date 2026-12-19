// Rede de Parceiros Realyz: empresas e prestadores dão 10% de desconto uns aos outros.
//
// - Entra quem quer: a empresa liga "Parceiro Realyz" (companies.desconto_prestador_pct = 10) e o
//   prestador liga "Parceiro das empresas" (providers.rede_parceiros = 1). Os dois aceitam a regra.
// - Prestador só vale com o plano pago em dia (Realyz ou Pro; o teste grátis não conta) e ativo: pelo
//   menos 1 serviço concluído pelo Realyz nos últimos 30 dias.
// - Só recebe desconto quem também dá. Os funcionários ativos de uma empresa parceira usam o
//   benefício da empresa (e o limite dela).
// - O desconto é sempre 10%, sai sozinho na visita, na corrida, no serviço pago pelo app e no pedido
//   (e na nota), e só pagando pelo Realyz. Quem vende banca; a taxa do Realyz é sobre o preço cheio.
// - Não soma com outro desconto (cliente fiel, nota de serviço): vale o maior.
// - Limite de desconto recebido por mês (horário de Brasília): prestador R$ 100; empresa R$ 100 mais
//   R$ 50 por funcionário ativo, até R$ 500.
import { newId } from './http.js';
import { inicioMes } from './notaServico.js';

const DIA = 86400000;
export const REDE = { pct: 10, ativoDias: 30, limitePrestador: 10000, limiteEmpresaBase: 10000, porFuncionario: 5000, limiteEmpresaMax: 50000 };

export function makeRedeParceiros(db, { planos } = {}) {
  const planoPago = (userId) => {
    if (!planos) return true;
    try {
      return planos.atual(userId).status === 'ativo';
    } catch (e) {
      return false;
    }
  };
  // Ativo: serviço concluído pelo Realyz nos últimos 30 dias, ou orçamento escolhido por um órgão público
  // nesse período (assim o prestador já compra o material do serviço com o desconto da rede).
  const ativoNoRealyz = (userId, t = Date.now()) =>
    !!db.prepare("SELECT 1 FROM service_calls WHERE provider_id = ? AND status = 'Concluído' AND updated_at > ? LIMIT 1").get(userId, t - REDE.ativoDias * DIA) ||
    !!db.prepare("SELECT 1 FROM orcamentos_publicos o JOIN pedidos_orcamento p ON p.id = o.pedido_id WHERE o.user_id = ? AND o.status = 'vencedor' AND p.updated_at > ? LIMIT 1").get(userId, t - REDE.ativoDias * DIA);

  // Situação do prestador na rede: ligado, plano pago e ativo.
  function prestador(userId, t = Date.now()) {
    const p = db.prepare('SELECT rede_parceiros FROM providers WHERE user_id = ?').get(userId);
    const ligado = !!(p && p.rede_parceiros);
    const plano = ligado && planoPago(userId);
    const ativo = ligado && ativoNoRealyz(userId, t);
    return { ligado, planoPago: plano, ativo, vale: ligado && plano && ativo };
  }
  const empresaNaRede = (c) => !!(c && c.desconto_prestador_pct > 0);
  const empresaDoDono = (userId) => db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(userId);
  const empresasDoFuncionario = (userId) => db.prepare("SELECT c.* FROM company_staff s JOIN companies c ON c.id = s.company_id WHERE s.user_id = ? AND s.status = 'ativo'").all(userId);
  const funcionariosAtivos = (companyId) => db.prepare("SELECT COUNT(*) n FROM company_staff WHERE company_id = ? AND status = 'ativo'").get(companyId).n;

  // Quem está comprando, como membro da rede (ou null). Dono de empresa parceira ou funcionário dela
  // usa o benefício da empresa; senão, o prestador parceiro usa o dele.
  function membro(userId, t = Date.now()) {
    if (!userId) return null;
    const dono = empresaDoDono(userId);
    const emp = empresaNaRede(dono) ? dono : empresasDoFuncionario(userId).find(empresaNaRede);
    if (emp) {
      const limite = Math.min(REDE.limiteEmpresaMax, REDE.limiteEmpresaBase + REDE.porFuncionario * funcionariosAtivos(emp.id));
      return { tipo: 'empresa', chave: `co:${emp.id}`, companyId: emp.id, ownerId: emp.owner_id, limite };
    }
    if (prestador(userId, t).vale) return { tipo: 'prestador', chave: `u:${userId}`, userId, limite: REDE.limitePrestador };
    return null;
  }
  const usado = (chave, t = Date.now()) => db.prepare('SELECT COALESCE(SUM(cents),0) s FROM rede_uso WHERE beneficiario = ? AND created_at >= ?').get(chave, inicioMes(t)).s;
  const restante = (m, t = Date.now()) => (m ? Math.max(0, m.limite - usado(m.chave, t)) : 0);

  // Desconto da rede numa venda: o vendedor está na rede, o comprador também, e não é a mesma pessoa
  // nem a mesma empresa. Devolve { m, cents } (cents = 10% do valor, cortado pelo limite do mês).
  function calcular({ compradorId, vendedorNaRede, vendedorUserId, vendedorCompanyId, valorCents, t = Date.now() }) {
    if (!vendedorNaRede || !valorCents) return { m: null, cents: 0 };
    const m = membro(compradorId, t);
    if (!m) return { m: null, cents: 0 };
    if (vendedorUserId && (vendedorUserId === compradorId || vendedorUserId === m.ownerId)) return { m: null, cents: 0 };
    if (vendedorCompanyId && vendedorCompanyId === m.companyId) return { m: null, cents: 0 };
    return { m, cents: Math.min(restante(m, t), Math.round((valorCents * REDE.pct) / 100)) };
  }
  const registrar = (m, ref, origem, cents, t = Date.now()) => {
    if (m && cents > 0) db.prepare('INSERT INTO rede_uso (id, beneficiario, ref, origem, cents, created_at) VALUES (?,?,?,?,?,?)').run(newId('rd'), m.chave, ref, origem, cents, t);
  };
  // Pedido ou visita cancelados: o desconto volta para o limite do mês.
  const estornar = (ref, origem) => db.prepare('DELETE FROM rede_uso WHERE ref = ? AND origem = ?').run(ref, origem);

  return { prestador, membro, restante, calcular, registrar, estornar, empresaNaRede, usado };
}
