// Bolso Cheio: o dinheiro da casa (entradas, gastos, contas do mês, limites e metas). Só o dono lê.
//   POST /bolso/sync { desde, itens: [{ id, em, apagado, dados }] } → { itens, ate }
// Cada anotação é um item com id do aparelho e a hora da última mudança (em): vale a mais nova.
// "ate" é um contador do servidor: o aparelho manda de volta e recebe só o que mudou depois.
// O conteúdo fica embaralhado no banco com a mesma chave dos dados sensíveis (crypto.js).
import { fail, now } from '../http.js';

const MAX_ITENS = 20000;
const MAX_POR_VEZ = 1000;
const MAX_TAM = 2000;

export default function bolsoRoutes(r, { db, cipher }) {
  const fecha = (txt) => (cipher && cipher.hasKey ? cipher.seal(Buffer.from(txt)) : `p:${txt}`);
  const abre = (v) => (v.startsWith('p:') ? v.slice(2) : cipher.open(v).toString());

  r.post('/bolso/sync', ({ body, user }) => {
    const itens = (body && body.itens) || [];
    if (!Array.isArray(itens) || itens.length > MAX_POR_VEZ) fail(400, 'Envie até 1000 anotações por vez.');
    const teto = now() + 60000; // relógio adiantado do aparelho não pode ganhar para sempre
    const limpos = itens.map((x) => {
      if (!x || !/^[\w-]{3,40}$/.test(x.id) || !Number.isInteger(x.em) || x.em < 0) fail(400, 'Anotação inválida.');
      const txt = x.apagado ? '{}' : JSON.stringify(x.dados);
      if (!x.apagado && (typeof x.dados !== 'object' || !x.dados || Array.isArray(x.dados) || txt.length > MAX_TAM)) fail(400, 'Anotação inválida.');
      return { id: x.id, em: Math.min(x.em, teto), apagado: x.apagado ? 1 : 0, txt };
    });
    const max = () => db.prepare('SELECT COALESCE(MAX(seq), 0) AS s FROM bolso_itens WHERE user_id = ?').get(user.id).s;
    if (limpos.length) {
      const n = db.prepare('SELECT COUNT(*) AS n FROM bolso_itens WHERE user_id = ?').get(user.id).n;
      if (n + limpos.length > MAX_ITENS) {
        const existe = db.prepare('SELECT 1 FROM bolso_itens WHERE user_id = ? AND id = ?');
        if (n + limpos.filter((x) => !existe.get(user.id, x.id)).length > MAX_ITENS) fail(413, 'O Bolso Cheio chegou ao limite de anotações.');
      }
      const grava = db.prepare(`INSERT INTO bolso_itens (user_id, id, seq, em, apagado, dados) VALUES (?,?,?,?,?,?)
        ON CONFLICT (user_id, id) DO UPDATE SET seq = excluded.seq, em = excluded.em, apagado = excluded.apagado, dados = excluded.dados WHERE excluded.em > bolso_itens.em`);
      db.exec('BEGIN IMMEDIATE');
      try {
        let s = max();
        for (const x of limpos) grava.run(user.id, x.id, ++s, x.em, x.apagado, fecha(x.txt));
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    }
    const desde = Math.max(0, Math.floor(Number(body && body.desde)) || 0);
    const linhas = db.prepare('SELECT id, em, apagado, dados FROM bolso_itens WHERE user_id = ? AND seq > ? ORDER BY seq').all(user.id, desde);
    return { ate: max(), itens: linhas.map((l) => ({ id: l.id, em: l.em, apagado: !!l.apagado, dados: l.apagado ? null : JSON.parse(abre(l.dados)) })) };
  });
}
