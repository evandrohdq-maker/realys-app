// Jogos em 3D: o que cada pessoa fez em cada fase e o ranking.
//   POST /jogos/fase     { jogo, fase, letras, moedas } → guarda se for o melhor da pessoa nessa fase
//   GET  /jogos/ranking?jogo=guardiao[&fase=3]          → sem fase: geral (fases completas, depois moedas)
// Fase completa = pegou a palavra inteira (6 letras). Completa fica sempre na frente de incompleta;
// entre iguais, quem juntou mais moedas. A pontuação vem do aparelho, então aqui só entra o que é possível.
import { fail, now } from '../http.js';

const JOGOS = new Set(['guardiao', 'corrida']);
const LETRAS = 6;
const MOEDAS_MAX = 3000;
const FASE_MAX = 500;
const inteiro = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

export default function jogosRoutes(r, { db, rpg }) {
  // Realyz Ascensão: bilhete para a página do jogo se ligar (vale 1 minuto, uma vez só).
  r.post('/jogos/ascensao/bilhete', ({ user }) => ({ bilhete: rpg.bilhete(user.id) }));

  r.post('/jogos/fase', ({ body, user }) => {
    const { jogo, fase, letras, moedas } = body || {};
    if (!JOGOS.has(jogo) || !inteiro(fase, 1, FASE_MAX) || !inteiro(letras, 0, LETRAS) || !inteiro(moedas, 0, MOEDAS_MAX)) fail(400, 'Resultado de jogo inválido.');
    db.prepare(
      `INSERT INTO jogos_fases (user_id, jogo, fase, completa, letras, moedas, updated_at) VALUES (?,?,?,?,?,?,?)
       ON CONFLICT (user_id, jogo, fase) DO UPDATE SET completa = excluded.completa, letras = excluded.letras, moedas = excluded.moedas, updated_at = excluded.updated_at
       WHERE excluded.completa > jogos_fases.completa OR (excluded.completa = jogos_fases.completa AND excluded.moedas > jogos_fases.moedas)`
    ).run(user.id, jogo, fase, letras === LETRAS ? 1 : 0, letras, moedas, now());
    return { ok: true };
  });

  r.get('/jogos/ranking', ({ user, query }) => {
    const jogo = String((query && query.jogo) || '');
    if (!JOGOS.has(jogo)) fail(400, 'Escolha o jogo.');
    const fase = query && query.fase ? Number(query.fase) : null;
    if (fase != null && !inteiro(fase, 1, FASE_MAX)) fail(400, 'Fase inválida.');
    // Conta bloqueada ou de teste não entra (a de teste só vê a si mesma).
    const l = db.prepare(
      `SELECT u.id, u.name, u.photo, u.privacy, SUM(f.completa) AS completas, COUNT(*) AS fases, MAX(f.letras) AS letras, SUM(f.moedas) AS moedas, MAX(f.updated_at) AS em
       FROM jogos_fases f JOIN users u ON u.id = f.user_id
       WHERE f.jogo = ? AND (? IS NULL OR f.fase = ?) AND u.status = 'ativo' AND (u.teste = 0 OR u.id = ?)
       GROUP BY u.id ORDER BY completas DESC, moedas DESC, em ASC`
    ).all(jogo, fase, fase, user.id);
    const linha = (x, i) => {
      const eu = x.id === user.id;
      const oculto = !eu && x.privacy === 'ninguem'; // perfil fechado: aparece sem nome e sem foto
      return { pos: i + 1, eu, nome: oculto ? 'Jogador' : x.name, foto: oculto ? null : x.photo || null, completas: x.completas, fases: x.fases, moedas: x.moedas, ...(fase == null ? null : { completa: !!x.completas, letras: x.letras }) };
    };
    const minha = l.findIndex((x) => x.id === user.id);
    const maior = db.prepare('SELECT MAX(fase) AS m FROM jogos_fases WHERE jogo = ?').get(jogo).m || 1;
    return { itens: l.slice(0, 50).map(linha), eu: minha < 0 ? null : linha(l[minha], minha), jogadores: l.length, ultimaFase: maior };
  });
}
