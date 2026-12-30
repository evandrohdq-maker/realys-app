// Realyz Lendas: "fotos" de cada herói nos momentos em que um aparelho e a conta se encontraram. É a partir delas que
// lendasSoma.js sabe o que cada aparelho andou sozinho, sem internet, e soma os dois sem perder nem repetir nada.
import { gzipSync, gunzipSync } from 'node:zlib';
import { herois } from './lendasJunta.js';
import { somaConta } from './lendasSoma.js';

const GUARDA = 12; // cópias da conta guardadas por herói
export function makeFotos(db, { agora = Date.now } = {}) {
  let ult = 0;
  const seq = () => (ult = Math.max(ult + 1, agora() * 100));
  const tem = db.prepare('SELECT 1 FROM jogos_lendas_fotos WHERE user_id = ? AND criado = ? AND quem = ? AND mexeu = ?');
  const poe = db.prepare('INSERT OR REPLACE INTO jogos_lendas_fotos (user_id, criado, quem, mexeu, seq, dados) VALUES (?,?,?,?,?,?)');
  const limpaAp = db.prepare('DELETE FROM jogos_lendas_fotos WHERE user_id = ? AND criado = ? AND quem = ? AND mexeu <> ?');
  const limpa = db.prepare("DELETE FROM jogos_lendas_fotos WHERE user_id = ?1 AND criado = ?2 AND quem = '' AND seq NOT IN (SELECT seq FROM jogos_lendas_fotos WHERE user_id = ?1 AND criado = ?2 AND quem = '' ORDER BY seq DESC LIMIT ?3)");
  const acha = db.prepare("SELECT dados FROM jogos_lendas_fotos WHERE user_id = ? AND criado = ? AND (quem = ? OR (quem = '' AND mexeu = ?)) ORDER BY seq DESC LIMIT 1");
  const n = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
  const grava = (id, h, quem) => {
    if (!n(h.criado) || !n(h.mexeu) || tem.get(id, h.criado, quem, h.mexeu)) return;
    const { vis9, ...x } = h;
    poe.run(id, h.criado, quem, h.mexeu, seq(), gzipSync(JSON.stringify(x)));
    if (quem) limpaAp.run(id, h.criado, quem, h.mexeu);
    else limpa.run(id, h.criado, GUARDA);
  };
  return {
    /** a conta vai para um aparelho: guarda como cada herói saiu daqui */
    saiu(id, d) {
      if (d) for (const h of herois(d)) grava(id, h, '');
      return d;
    },
    /** chegou de um aparelho: devolve o conjunto já somado com o que está na conta */
    chegou(id, antes, d) {
      const r = somaConta(antes, d, { herois, base: (criado, ap, de) => { const l = acha.get(id, criado, ap, de); return l ? JSON.parse(gunzipSync(l.dados)) : null; } });
      return r;
    },
    /** depois de guardado: o último envio de cada aparelho */
    guardou(id, d) {
      if (typeof d.ap9 === 'string' && d.ap9) for (const h of herois(d)) grava(id, h, d.ap9.slice(0, 24));
    },
  };
}
