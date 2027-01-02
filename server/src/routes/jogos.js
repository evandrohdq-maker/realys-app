// Jogos em 3D: o que cada pessoa fez em cada fase e o ranking.
//   POST /jogos/fase     { jogo, fase, letras, moedas } → guarda se for o melhor da pessoa nessa fase
//   GET  /jogos/lendas · POST { dados }                  → personagem do modo história (um por conta)
//   GET  /jogos/lendas/ranking?por=nivel|masmorras|skills[&sk=espada][&de=100] → todos os jogadores do Lendas
//   GET  /jogos/ranking?jogo=guardiao[&fase=3]          → sem fase: geral (fases completas, depois moedas)
// Fase completa = pegou a palavra inteira (6 letras). Completa fica sempre na frente de incompleta;
// entre iguais, quem juntou mais moedas. A pontuação vem do aparelho, então aqui só entra o que é possível.
import { fail, now } from '../http.js';
import { makeLendasPremium } from '../lendasPremium.js';
import { makeRanking } from '../lendasRanking.js';
import { makeFotos } from '../lendasFotos.js';
import { chaveL, chegou, entrega, herois, juntaLendas, marcaL } from '../lendasJunta.js';

const JOGOS = new Set(['guardiao', 'corrida', 'lendas', 'forte', 'blocos']); // blocos: fase 1, moedas = pontos do recorde
const CLASSES = new Set(['guerreiro', 'elfo', 'mago', 'necro', 'druida', 'paladino', 'ladrao', 'assassino', 'monge']);
const LETRAS = 6;
const MOEDAS_MAX = 3000;
const PONTOS_MAX = 5e6;
const FASE_MAX = 500;
const inteiro = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

export default function jogosRoutes(r, { db, hub, rpg, cfg, wallet }) {
  // Realyz Lendas: Free, Premium, Cristais e itens de treino.
  const premium = makeLendasPremium({ db, cfg, wallet });
  r.get('/jogos/lendas/premium', ({ user }) => premium.estado(user.id));
  r.post('/jogos/lendas/cristais', ({ user, body }) => premium.compraCristais(user, body || {}));
  r.post('/jogos/lendas/loja', ({ user, body }) => premium.compra(user, body || {}));
  r.post('/jogos/lendas/treino', ({ user, body }) => premium.treina(user, body || {}));

  // Realyz Ascensão: bilhete para a página do jogo se ligar (vale 1 minuto, uma vez só).
  r.post('/jogos/ascensao/bilhete', ({ user }) => ({ bilhete: rpg.bilhete(user.id) }));

  r.post('/jogos/fase', ({ body, user }) => {
    const { jogo, fase, letras, moedas } = body || {};
    if (!JOGOS.has(jogo) || !inteiro(fase, 1, FASE_MAX) || !inteiro(letras, 0, LETRAS) || !inteiro(moedas, 0, jogo === 'blocos' ? PONTOS_MAX : MOEDAS_MAX)) fail(400, 'Resultado de jogo inválido.');
    db.prepare(
      `INSERT INTO jogos_fases (user_id, jogo, fase, completa, letras, moedas, updated_at) VALUES (?,?,?,?,?,?,?)
       ON CONFLICT (user_id, jogo, fase) DO UPDATE SET completa = excluded.completa, letras = excluded.letras, moedas = excluded.moedas, updated_at = excluded.updated_at
       WHERE excluded.completa > jogos_fases.completa OR (excluded.completa = jogos_fases.completa AND excluded.moedas > jogos_fases.moedas)`
    ).run(user.id, jogo, fase, letras === LETRAS ? 1 : 0, letras, moedas, now());
    return { ok: true };
  });

  // Realyz Lendas: o personagem vai junto com a conta. Entre dois aparelhos os heróis se juntam
  // (lendasJunta.js): do mesmo herói fica o que andou mais. Quando houver mercado e troca entre jogadores,
  // ouro e itens precisam ser contados aqui no servidor, e não vir prontos do aparelho.
  const fotos = makeFotos(db);
  const lerLenda = (id) => db.prepare('SELECT criado, xp_total, dados FROM jogos_lendas WHERE user_id = ?').get(id);
  // Cópia de segurança de cada herói (itens, depósito, casas, ouro), uma por dia, dos últimos 14 dias em que jogou.
  // Herói apagado: a cópia de como ele estava também fica.
  const DIA = 864e5;
  const copiaHerois = (id, antes, j) => {
    const t = now(), dia = Math.floor(t / DIA), vivos = new Set(herois(j).map((h) => h.criado));
    const idade = db.prepare('SELECT em FROM jogos_lendas_copias WHERE user_id = ? AND criado = ? AND dia = ?');
    const grava = db.prepare(`INSERT INTO jogos_lendas_copias (user_id, criado, dia, nome, nivel, xp_total, dados, em) VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT (user_id, criado, dia) DO UPDATE SET nome = excluded.nome, nivel = excluded.nivel, xp_total = excluded.xp_total, dados = excluded.dados, em = excluded.em`);
    for (const h of [...herois(j), ...herois(antes).filter((x) => !vivos.has(x.criado))]) {
      const c = idade.get(id, h.criado, dia);
      if (c && t - c.em < 6e5 && vivos.has(h.criado)) continue; // no máximo uma vez a cada 10 minutos
      grava.run(id, h.criado, dia, String(h.nome || ''), Math.floor(h.nivel) || 0, Math.floor(h.xpT) || 0, JSON.stringify(h), t);
      if (!c) db.prepare('DELETE FROM jogos_lendas_copias WHERE user_id = ? AND criado = ? AND dia NOT IN (SELECT dia FROM jogos_lendas_copias WHERE user_id = ? AND criado = ? ORDER BY dia DESC LIMIT 14)').run(id, h.criado, id, h.criado);
    }
  };
  r.get('/jogos/lendas', ({ user }) => {
    const l = lerLenda(user.id);
    return { dono: user.id, conta: user.username || '', dados: l ? entrega(fotos.saiu(user.id, JSON.parse(l.dados))) : null, premium: premium.estado(user.id) };
  });
  r.post('/jogos/lendas', ({ body, user }) => {
    const d = body && body.dados;
    const txt = d && typeof d === 'object' && !Array.isArray(d) ? JSON.stringify(d) : '';
    if (!txt || txt.length > 6e6 || typeof d.nome !== 'string' || !d.nome || d.nome.length > 16 || !CLASSES.has(d.classe) || !inteiro(d.nivel, 0, 1000) || !inteiro(d.xpT, 0, 1e10) || !inteiro(d.fase, 1, FASE_MAX) || !inteiro(d.criado, 1, now() + 864e5) || (d.troca !== undefined && !inteiro(d.troca, 1, now() + 864e5))) fail(400, 'Personagem inválido.');
    // a conta pode ter vários heróis (d.reserva): os dos dois aparelhos ficam, e nenhum apaga o outro
    const a = lerLenda(user.id), antes = a ? JSON.parse(a.dados) : null, j = chegou(juntaLendas(antes, fotos.chegou(user.id, antes, d)), d);
    const fim = (r) => { try { fotos.guardou(user.id, d); } catch (e) { console.error('Lendas: fotos', e.message); } return r; };
    if (antes && marcaL(j) === marcaL(antes) && (chaveL(antes) > chaveL(d) || antes.xpT > d.xpT)) return fim({ ok: true, guardado: false });
    const junto = JSON.stringify(j);
    if (junto.length > 6e6) fail(400, 'Heróis demais nesta conta.');
    db.prepare(`INSERT INTO jogos_lendas (user_id, criado, xp_total, nivel, dados, updated_at) VALUES (?,?,?,?,?,?)
      ON CONFLICT (user_id) DO UPDATE SET criado = excluded.criado, xp_total = excluded.xp_total, nivel = excluded.nivel, dados = excluded.dados, updated_at = excluded.updated_at`).run(user.id, chaveL(j), j.xpT, j.nivel, junto, now());
    copiaHerois(user.id, antes, j);
    try {
      if (hub.lendas && hub.lendas.itens) hub.lendas.itens.salvou(user.id, j);
    } catch (e) {
      console.error('Lendas: conferir itens', e.message); // nunca impede o herói de ser salvo
    }
    return fim({ ok: true, guardado: true });
  }, { jsonMb: 8 }); // conta com muitos heróis passa de 1 MB

  // Jogar com outras pessoas: bilhete para a página do jogo abrir a conexão ao vivo (src/lendasVivo.js).
  r.post('/jogos/lendas/entrar', ({ user }) => ({ bilhete: hub.lendas.bilhete(user.id), caminho: '/ws/lendas' }));

  // Realyz Lendas: todos os jogadores, por nível, masmorras vencidas ou habilidade.
  const tabela = makeRanking(db);
  r.get('/jogos/lendas/ranking', ({ user, query }) => tabela.tabela(user.id, query || {}));

  r.get('/jogos/ranking', ({ user, query }) => {
    const jogo = String((query && query.jogo) || '');
    // Realyz Ascensão: nível e andar da torre são contados aqui no servidor (src/rpg).
    if (jogo === 'ascensao') {
      const l = db.prepare("SELECT u.id, u.photo, u.privacy, p.nome, p.nivel, p.torre FROM rpg_personagens p JOIN users u ON u.id = p.user_id WHERE u.status = 'ativo' AND (u.teste = 0 OR u.id = ?) ORDER BY p.nivel DESC, p.xp DESC, p.torre DESC").all(user.id);
      const linha = (x, i) => ({ pos: i + 1, eu: x.id === user.id, nome: x.nome, foto: x.id !== user.id && x.privacy === 'ninguem' ? null : x.photo || null, nivel: x.nivel, torre: x.torre });
      const minha = l.findIndex((x) => x.id === user.id);
      return { itens: l.slice(0, 100).map(linha), eu: minha < 0 ? null : linha(l[minha], minha), jogadores: l.length, ultimaFase: 0 };
    }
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
