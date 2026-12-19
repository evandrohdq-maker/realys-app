// Aviso do teto do MEI, só para quem trabalha pelo Realyz (prestador, loja, fornecedor com CNPJ).
// Uma vez por dia o servidor confere quanto cada um já recebeu no ano pelo Realyz (fiscal.meiDe). Ao chegar
// em 80%, ao passar de 100% e ao passar de 120% do teto, manda UM aviso de cada nível no ano, indicando um
// contador do Realyz (Serviços › Contador). Usuário comum nunca recebe. ME/EPP do Simples também não.
import { now } from './http.js';

export function makeMeiTeto({ db, fiscal, hub, agora = () => Date.now() }) {
  function avisar() {
    if (!fiscal || !hub) return 0;
    const ano = new Date(agora() - 3 * 3600000).getUTCFullYear();
    const quem = db.prepare(`SELECT DISTINCT owner_id AS id FROM perfis_trabalho WHERE status = 'ativo'
      UNION SELECT owner_id AS id FROM companies`).all();
    let n = 0;
    for (const { id } of quem) {
      const cfg = db.prepare('SELECT regime FROM nota_prestador_cfg WHERE owner_id = ?').get(id);
      if (cfg && cfg.regime === 'simples') continue; // já é ME/EPP
      let s;
      try {
        s = fiscal.meiDe(id, ano);
      } catch (e) {
        continue;
      }
      if (!s || s.nivel === 'ok') continue;
      const novo = db.prepare('INSERT OR IGNORE INTO mei_avisos (user_id, ano, nivel, created_at) VALUES (?,?,?,?)').run(id, ano, s.nivel, now());
      if (!novo.changes) continue;
      hub.send(id, 'mei-teto', { nivel: s.nivel, usadoPct: s.usadoPct, aviso: s.aviso });
      n++;
    }
    return n;
  }
  let timer = null;
  const start = () => {
    if (timer) return;
    const t1 = setTimeout(() => avisar(), 10 * 60000);
    timer = setInterval(() => avisar(), 24 * 3600000);
    t1.unref?.();
    timer.unref?.();
  };
  const stop = () => timer && (clearInterval(timer), (timer = null));
  return { avisar, start, stop };
}
