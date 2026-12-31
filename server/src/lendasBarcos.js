// Realyz Lendas: construtor de barcos (pedido do Evandro, 31/12/2026, 18h36). A equipe encomenda um barco de guerra, junta o ouro,
// o construtor leva 24 horas, e o barco fica com o jeito que a equipe escolheu. Tripulação de até 7, no máximo 2 de cada classe.
// O ouro sai da bolsa no aparelho de cada um (como na compra das casas); aqui fica quanto cada um pôs e quando o barco fica pronto.
import { randomUUID } from 'node:crypto';
import { moderateText } from './moderacaoTexto.js';
export const PRECO = 120000, OBRA = 24 * 3600000, TRIPULACAO = 7, POR_CLASSE = 2, CONSERTO = 18000;
const PARTES = [8, 8, 5, 6]; // vela, símbolo, figura da proa, madeira
export const limpaEstilo = (l) => PARTES.map((n, i) => (Array.isArray(l) && Number.isInteger(l[i]) && l[i] >= 0 && l[i] < n ? l[i] : 0));
export const limpaNome = (n) => {
  const t = typeof n === 'string' ? n.replace(/[<>&"\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 22) : '';
  return t.length > 1 && moderateText(t).ok && !/https?:|www\.|\d{7,}/i.test(t) ? t : 'Barco da equipe';
};

export function makeBarcos(db, { agora = Date.now } = {}) {
  const q = {
    meu: db.prepare('SELECT b.* FROM jogos_lendas_barco b JOIN jogos_lendas_barco_gente g ON g.barco = b.id WHERE g.user_id = ?'),
    gente: db.prepare('SELECT * FROM jogos_lendas_barco_gente WHERE barco = ? ORDER BY em, rowid'),
    novo: db.prepare('INSERT INTO jogos_lendas_barco (id, nome, estilo, pago, vida, pronto, em) VALUES (?,?,?,0,100,0,?)'),
    entra: db.prepare('INSERT INTO jogos_lendas_barco_gente (user_id, barco, nome, classe, nivel, deu, em) VALUES (?,?,?,?,?,0,?)'),
    da: db.prepare('UPDATE jogos_lendas_barco_gente SET deu = deu + ? WHERE user_id = ?'),
    pago: db.prepare('UPDATE jogos_lendas_barco SET pago = ?, pronto = ? WHERE id = ?'),
    muda: db.prepare('UPDATE jogos_lendas_barco SET nome = ?, estilo = ? WHERE id = ?'),
    vida: db.prepare('UPDATE jogos_lendas_barco SET vida = ? WHERE id = ?'),
    sai: db.prepare('DELETE FROM jogos_lendas_barco_gente WHERE user_id = ?'),
    some: db.prepare('DELETE FROM jogos_lendas_barco WHERE id = ?'),
    ficha: db.prepare('UPDATE jogos_lendas_barco_gente SET nome = ?, nivel = ?, classe = ? WHERE user_id = ?'),
  };
  const ve = (conta, extra = {}) => {
    const b = q.meu.get(conta);
    if (!b) return { t: 'bc', a: 've', b: null, preco: PRECO, ...extra };
    return { t: 'bc', a: 've', preco: PRECO, b: { id: b.id, nome: b.nome, es: JSON.parse(b.estilo), pago: b.pago, vida: b.vida, falta: b.pronto ? Math.max(0, b.pronto - agora()) : null, con: Math.ceil((CONSERTO * (100 - b.vida)) / 100), g: q.gente.all(b.id).map((g) => ({ n: g.nome, c: g.classe, v: g.nivel, d: g.deu, ...(g.user_id === conta ? { eu: 1 } : {}) })) }, ...extra };
  };
  return {
    ve,
    donos: (conta) => { const b = q.meu.get(conta); return b ? q.gente.all(b.id).map((g) => g.user_id) : []; },
    /** j = { conta, p: { nome, classe, nivel } }; amigos = contas de quem está agora na equipe dele. Devolve { r: resposta, mudou: [contas] } */
    pedido(j, m, amigos = []) {
      const nao = (txt) => ({ r: ve(j.conta, { txt }) });
      let b = q.meu.get(j.conta);
      const eu = [String(j.p.nome || 'Jogador').slice(0, 24), j.p.nivel | 0, String(j.p.classe || 'guerreiro')];
      const todos = () => (b ? q.gente.all(b.id).map((g) => g.user_id).filter((c) => c !== j.conta) : []);
      if (m.a === 've') {
        if (b) q.ficha.run(...eu, j.conta);
        // barco da equipe em que ele ainda pode entrar
        if (!b) for (const c of amigos) { const o = q.meu.get(c); if (o) return { r: ve(j.conta, { ch: { id: o.id, nome: o.nome, n: q.gente.all(o.id).length } }) }; }
        return { r: ve(j.conta) };
      }
      if (m.a === 'novo') {
        if (b) return nao('Você já faz parte de um barco.');
        const id = randomUUID(), t = agora();
        q.novo.run(id, limpaNome(m.n), JSON.stringify(limpaEstilo(m.es)), t);
        q.entra.run(j.conta, id, eu[0], eu[2], eu[1], t);
        return { r: ve(j.conta), mudou: amigos };
      }
      if (m.a === 'entra') {
        if (b) return nao('Você já faz parte de um barco.');
        for (const c of amigos) { const o = q.meu.get(c); if (o && o.id === m.id) b = o; }
        if (!b) return nao('Entre na equipe de alguém desse barco primeiro.');
        const g = q.gente.all(b.id);
        if (g.length >= TRIPULACAO) return nao('Esse barco já tem 7 tripulantes.');
        if (g.filter((x) => x.classe === eu[2]).length >= POR_CLASSE) return nao('Esse barco já tem 2 da sua classe.');
        q.entra.run(j.conta, b.id, eu[0], eu[2], eu[1], agora());
        return { r: ve(j.conta), mudou: todos() };
      }
      if (!b) return nao('Você ainda não tem barco.');
      if (m.a === 'da') {
        const v = Math.min(PRECO - b.pago, Math.floor(m.v));
        if (!(v > 0) || !Number.isSafeInteger(v)) return nao('O barco já está pago.');
        const pago = b.pago + v;
        q.da.run(v, j.conta);
        q.pago.run(pago, pago >= PRECO ? agora() + OBRA : 0, b.id);
        return { r: ve(j.conta, { tira: v }), mudou: todos() };
      }
      if (m.a === 'estilo') {
        q.muda.run(limpaNome(m.n ?? b.nome), JSON.stringify(limpaEstilo(m.es)), b.id);
        return { r: ve(j.conta), mudou: todos() };
      }
      if (m.a === 'vida') {
        // o casco volta do mar como estava; aqui ele só piora, quem melhora é o conserto
        if (!b.pronto || b.pronto > agora() || !Number.isFinite(m.v)) return {};
        q.vida.run(Math.max(0, Math.min(b.vida, Math.round(m.v))), b.id);
        return { r: ve(j.conta), mudou: todos() };
      }
      if (m.a === 'conserta') {
        const v = Math.ceil((CONSERTO * (100 - b.vida)) / 100);
        if (!v) return nao('O barco está inteiro.');
        q.vida.run(100, b.id);
        return { r: ve(j.conta, { tira: v }), mudou: todos() };
      }
      if (m.a === 'sai') {
        // antes de a obra começar, cada um leva de volta o que pôs
        const g = q.gente.all(b.id).find((x) => x.user_id === j.conta), volta = b.pronto ? 0 : g.deu, l = todos();
        if (volta) q.pago.run(Math.max(0, b.pago - volta), 0, b.id);
        q.sai.run(j.conta);
        if (!l.length) q.some.run(b.id);
        return { r: ve(j.conta, { volta }), mudou: l };
      }
      return {};
    },
  };
}
