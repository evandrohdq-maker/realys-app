// Realyz Lendas: mudanças em heróis pedidas pelo administrador do jogo (nível e masmorras vencidas).
// Cada ajuste roda uma vez só. O herói de antes fica guardado em jogos_ajustes.antes, para poder desfazer.
// Se o herói ainda não está no servidor, ou se há o mesmo nome em contas diferentes, não mexe em ninguém e tenta de novo depois.
import { herois } from './lendasJunta.js';

export const AJUSTES = [
  { id: '2026-12-27-birinha', heroi: 'birinha', nivel: 200, masmorrasDe: 'nsd angel', masmorras: 37 },
];
// XP somada do nível 0 ao 200 (soma de `precisa` em jogos3d/src/classes.js). Entre dois aparelhos fica o herói com mais XP,
// então sem ela a cópia antiga do celular voltaria por cima.
const XP_ATE = { 200: 15693172 };
const NV_ILHA1 = 20; // masmorras 1 a 20: ilha de iniciante
const nome = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
const vencidas = (h) => (Array.isArray(h.venc) ? h.venc.filter((n) => Number.isInteger(n) && n > 0) : []);

export function ajustaLendas(db, { agora = Date.now, lista = AJUSTES } = {}) {
  const feitos = [];
  const falta = lista.filter((a) => !db.prepare('SELECT 1 FROM jogos_ajustes WHERE id = ?').get(a.id));
  if (!falta.length) return feitos;
  const todos = [];
  for (const l of db.prepare('SELECT user_id, dados FROM jogos_lendas').all()) {
    try {
      const d = JSON.parse(l.dados);
      for (const h of herois(d)) todos.push({ conta: l.user_id, d, h, nome: nome(h.nome) });
    } catch (e) {}
  }
  for (const a of falta) {
    const alvos = todos.filter((x) => x.nome === nome(a.heroi)).sort((x, y) => (y.h.xpT || 0) - (x.h.xpT || 0));
    const modelos = todos.filter((x) => x.nome === nome(a.masmorrasDe));
    const modelo = modelos.find((x) => vencidas(x.h).length === a.masmorras) || (new Set(modelos.map((x) => x.conta)).size === 1 ? modelos.sort((x, y) => vencidas(y.h).length - vencidas(x.h).length)[0] : null);
    if (!alvos.length || new Set(alvos.map((x) => x.conta)).size > 1 || !modelo || !vencidas(modelo.h).length) continue;
    const { conta, d } = alvos[0];
    const h = d.criado === alvos[0].h.criado ? d : d.reserva.find((r) => r.criado === alvos[0].h.criado);
    const { reserva, apagados, troca, ...antes } = h;
    const t = agora();
    if ((h.nivel || 0) < a.nivel) {
      h.pts = (h.pts || 0) + 3 * Math.max(0, a.nivel - Math.max(h.nivel || 0, h.nvP || 0)); // 3 pontos por nível, como no jogo
      h.nivel = a.nivel;
      h.xp = 0;
    }
    h.nvP = Math.max(h.nvP || 0, h.nivel);
    h.xpT = Math.max((h.xpT || 0) + 1, XP_ATE[a.nivel]);
    h.venc = [...new Set([...vencidas(modelo.h), ...vencidas(h)])];
    h.fase = Math.max(h.fase || 1, modelo.h.fase || 1);
    // masmorras das ilhas do mar só existem para quem já pegou o barco; as casas da primeira ilha voltam em ouro, como na viagem
    if (!h.saiu && h.venc.some((n) => n > NV_ILHA1)) {
      const casas = (h.casas || []).filter((c) => String(c).startsWith('0:'));
      h.ouro = (h.ouro || 0) + casas.length * 3000;
      h.casas = (h.casas || []).filter((c) => !casas.includes(c));
      if (casas.includes(h.lar)) h.lar = null;
      h.saiu = t;
      h.ilha = 1;
      h.onde = null;
    }
    h.loja = null;
    h.mexeu = t;
    db.exec('BEGIN');
    try {
      db.prepare('UPDATE jogos_lendas SET xp_total = ?, nivel = ?, dados = ?, updated_at = ? WHERE user_id = ?').run(d.xpT, d.nivel, JSON.stringify(d), t, conta);
      db.prepare('INSERT INTO jogos_ajustes (id, user_id, antes, em) VALUES (?,?,?,?)').run(a.id, conta, JSON.stringify(antes), t);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    console.log(`Lendas: ajuste ${a.id} feito (nível ${h.nivel}, ${h.venc.length} masmorras).`);
    feitos.push(a.id);
  }
  return feitos;
}
