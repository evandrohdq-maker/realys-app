// Rádios e TVs (Stream) no servidor. Antes a estação, a logo e a capa ficavam só no celular de quem
// cadastrou. Agora:
//   - GET    /estacoes?kind=radio|tv        → estações de todos (com seguidores e se eu sigo)
//   - POST   /estacoes                      → cadastrar ou editar a minha { id?, kind, name, url, genre, city, cat, emoji, logo, cover }
//   - DELETE /estacoes/:id                  → tirar a minha
//   - POST   /estacoes/:id/seguir           → seguir / deixar de seguir
//   - POST   /estacoes/:id/aovivo           → avisar os seguidores: "entrou ao vivo" (no máximo 1 aviso a cada 30 min)
// Logo e capa: o app sobe a imagem em PUT /media e manda aqui o endereço (/media/...).
import { fail, newId, now, str } from '../http.js';
import { moderateText } from '../moderacaoTexto.js';
import { makeEstacaoPlano, ESTACAO_PRECOS, ESTACAO_GRATIS_DIAS } from '../estacaoPlano.js';

const AVISO_MIN = 30 * 60000;
const urlOk = (u) => /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(u) && !/\.(html?|php|aspx?)(\?|$)/i.test(u);
const midia = (v) => {
  const u = String(v || '').trim();
  if (!u) return null;
  // Só imagens do próprio servidor do Realyz (/media/...) ou https.
  const m = u.match(/\/media\/[A-Za-z0-9._-]+$/);
  if (m) return m[0];
  return /^https:\/\//.test(u) ? u.slice(0, 300) : null;
};

export default function estacoesRoutes(r, { db, hub, wallet }) {
  const plano = makeEstacaoPlano(db, wallet);
  const paginaDe = (id) => (id ? db.prepare('SELECT id, name, handle, photo FROM paginas WHERE id = ? AND removed = 0').get(id) : null);
  const seguidores = (id) => db.prepare('SELECT COUNT(*) n FROM estacao_follows WHERE estacao_id = ?').get(id).n;
  const view = (e, user) => ({
    id: e.id, kind: e.kind, name: e.name, url: e.url, genre: e.genre || '', city: e.city || '', cat: e.cat || null, emoji: e.emoji || null,
    logo: e.logo, cover: e.cover, ownerId: e.owner_id, owner: e.owner_name, mine: !!user && e.owner_id === user.id,
    seguidores: seguidores(e.id), seguindo: !!user && !!db.prepare('SELECT 1 FROM estacao_follows WHERE estacao_id = ? AND user_id = ?').get(e.id, user.id),
    aoVivoAt: e.aovivo_at || null, updatedAt: e.updated_at, server: true,
    pagina: (() => { const p = paginaDe(e.pagina_id); return p ? { id: p.id, nome: p.name, handle: p.handle, foto: p.photo } : null; })(),
    // O plano só o dono vê.
    ...(!!user && e.owner_id === user.id ? { plano: plano.view(e) } : {}),
  });
  const SQL = 'SELECT e.*, u.name AS owner_name FROM estacoes e JOIN users u ON u.id = e.owner_id';
  const minha = (id, user) => {
    const e = db.prepare(`${SQL} WHERE e.id = ?`).get(String(id || ''));
    if (!e || e.status !== 'ativa') fail(404, 'Estação não encontrada.');
    if (e.owner_id !== user.id) fail(403, 'Só quem cadastrou pode mudar esta estação.');
    return e;
  };

  r.get('/estacoes', ({ query, user }) => {
    const kind = query.kind === 'tv' ? 'tv' : query.kind === 'radio' ? 'radio' : null;
    plano.cobrarVencidas();
    // Plano atrasado: fora do ar para os outros (o dono continua vendo a dele, com o aviso).
    return db.prepare(`${SQL} WHERE e.status = 'ativa' AND u.status = 'ativo' AND (e.plano_status != 'atrasado' OR e.owner_id = ?) ${kind ? 'AND e.kind = ?' : ''} ORDER BY e.updated_at DESC LIMIT 300`).all(user ? user.id : '', ...(kind ? [kind] : [])).map((e) => view(e, user));
  });

  // Tabela do plano (para a tela de cadastrar a rádio/TV).
  r.get('/estacoes/planos', () => ({ gratisDias: ESTACAO_GRATIS_DIAS, planos: Object.entries(ESTACAO_PRECOS).map(([id, p]) => ({ id, nome: p.nome, valor: p.cents / 100, dias: p.dias })) }), { auth: false });
  // As minhas (com o plano de cada uma).
  r.get('/estacoes/minhas', ({ user }) => {
    for (const { id } of db.prepare(`SELECT id FROM estacoes WHERE owner_id = ? AND status = 'ativa'`).all(user.id)) plano.cobrar(id);
    return db.prepare(`${SQL} WHERE e.owner_id = ? AND e.status = 'ativa' ORDER BY e.updated_at DESC`).all(user.id).map((e) => view(e, user));
  });
  // Trocar entre mensal e anual (vale a partir do próximo pagamento).
  r.post('/estacoes/:id/plano', ({ params, user, body }) => {
    const e = minha(params.id, user);
    const p = ESTACAO_PRECOS[body.plano] ? body.plano : fail(400, 'Escolha o plano mensal ou anual.');
    db.prepare('UPDATE estacoes SET plano = ? WHERE id = ?').run(p, e.id);
    return view(db.prepare(`${SQL} WHERE e.id = ?`).get(e.id), user);
  });
  // Pagar agora (plano atrasado): cobra da carteira e a estação volta ao ar.
  r.post('/estacoes/:id/pagar', ({ params, user }) => {
    const e = minha(params.id, user);
    if (e.plano_status !== 'atrasado') return view(e, user);
    db.prepare('UPDATE estacoes SET pago_ate = ? WHERE id = ?').run(now(), e.id);
    plano.cobrar(e.id);
    const depois = db.prepare(`${SQL} WHERE e.id = ?`).get(e.id);
    if (depois.plano_status === 'atrasado') fail(402, 'Saldo insuficiente na carteira. Coloque saldo pelo Pix e tente de novo.', 'saldo_insuficiente');
    return view(depois, user);
  });

  r.post('/estacoes', ({ body, user }) => {
    const kind = body.kind === 'tv' ? 'tv' : 'radio';
    const name = str(body.name, 'o nome', { min: 2, max: 50 });
    const url = str(body.url, 'o endereço do sinal', { max: 400 });
    if (!urlOk(url)) fail(400, kind === 'tv' ? 'Use o link do sinal (.m3u8 ou .mp4), começando com http:// ou https://.' : 'Use o link do streaming (MP3, AAC, .m3u8, .pls ou .m3u), começando com http:// ou https://.');
    const genre = str(body.genre, 'o estilo', { optional: true, max: 40 }) || '';
    const m = moderateText(`${name} ${genre}`, 'publico');
    if (!m.ok) fail(422, m.why, m.kind);
    const dados = [name, url, genre, str(body.city, 'a cidade', { optional: true, max: 40 }) || '', String(body.cat || '').slice(0, 30) || null, String(body.emoji || '').slice(0, 8) || null, midia(body.logo), midia(body.cover)];
    const t = now();
    // A rádio/TV fica na página do dono (ex.: a página "Sky Radios"), não no perfil pessoal.
    const pag = body.paginaId ? db.prepare('SELECT * FROM paginas WHERE id = ? AND removed = 0').get(String(body.paginaId)) : null;
    if (body.paginaId && (!pag || pag.owner_id !== user.id)) fail(403, 'Escolha uma página sua para a rádio/TV.');
    if (body.id && String(body.id).startsWith('es_')) {
      const e = minha(body.id, user);
      db.prepare('UPDATE estacoes SET name = ?, url = ?, genre = ?, city = ?, cat = ?, emoji = ?, logo = COALESCE(?, logo), cover = COALESCE(?, cover), pagina_id = COALESCE(?, pagina_id), updated_at = ? WHERE id = ?').run(...dados, pag ? pag.id : null, t, e.id);
      return view(db.prepare(`${SQL} WHERE e.id = ?`).get(e.id), user);
    }
    if (!pag) fail(400, 'Primeiro crie a página da sua rádio/TV (ex.: "Rádio Sua Cidade") e cadastre a rádio nela.', 'precisa_pagina');
    if (db.prepare(`SELECT 1 FROM estacoes WHERE pagina_id = ? AND status = 'ativa'`).get(pag.id)) fail(409, 'Esta página já tem uma rádio/TV. Crie outra página para a próxima.');
    if (db.prepare(`SELECT COUNT(*) n FROM estacoes WHERE owner_id = ? AND status = 'ativa'`).get(user.id).n >= 5) fail(429, 'Cada conta pode ter até 5 rádios ou TVs.');
    const id = newId('es');
    const p = plano.novo(body.plano);
    db.prepare('INSERT INTO estacoes (id, owner_id, kind, name, url, genre, city, cat, emoji, logo, cover, status, created_at, updated_at, pagina_id, plano, gratis_ate, pago_ate) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id, user.id, kind, ...dados, 'ativa', t, t, pag.id, p.plano, p.gratis_ate, p.pago_ate);
    return view(db.prepare(`${SQL} WHERE e.id = ?`).get(id), user);
  });

  r.delete('/estacoes/:id', ({ params, user }) => {
    const e = minha(params.id, user);
    db.prepare(`UPDATE estacoes SET status = 'removida', updated_at = ? WHERE id = ?`).run(now(), e.id);
  });

  r.post('/estacoes/:id/seguir', ({ params, user }) => {
    const e = db.prepare(`SELECT * FROM estacoes WHERE id = ? AND status = 'ativa'`).get(String(params.id || ''));
    if (!e) fail(404, 'Estação não encontrada.');
    const ja = db.prepare('SELECT 1 FROM estacao_follows WHERE estacao_id = ? AND user_id = ?').get(e.id, user.id);
    if (ja) db.prepare('DELETE FROM estacao_follows WHERE estacao_id = ? AND user_id = ?').run(e.id, user.id);
    else db.prepare('INSERT INTO estacao_follows (estacao_id, user_id, created_at) VALUES (?,?,?)').run(e.id, user.id, now());
    return { seguindo: !ja, seguidores: seguidores(e.id) };
  });

  // Página da estação: publicações (link, programação, recados). Quem segue recebe o aviso.
  const postView = (p, e) => ({ id: p.id, text: p.text, at: p.created_at, station: { kind: e.kind, id: e.id, name: e.name } });
  r.get('/estacoes/:id/posts', ({ params }) => {
    const e = db.prepare(`SELECT * FROM estacoes WHERE id = ? AND status = 'ativa'`).get(String(params.id || ''));
    if (!e) fail(404, 'Estação não encontrada.');
    return db.prepare('SELECT * FROM estacao_posts WHERE estacao_id = ? AND removed = 0 ORDER BY created_at DESC LIMIT 50').all(e.id).map((p) => postView(p, e));
  });
  r.post('/estacoes/:id/posts', ({ params, user, body }) => {
    const e = minha(params.id, user);
    const text = str(body.text, 'o texto', { min: 2, max: 400 });
    const m = moderateText(text, 'publico');
    if (!m.ok) fail(422, m.why, m.kind);
    const id = newId('ep');
    db.prepare('INSERT INTO estacao_posts (id, estacao_id, text, created_at) VALUES (?,?,?,?)').run(id, e.id, text, now());
    const quem = db.prepare('SELECT user_id FROM estacao_follows WHERE estacao_id = ?').all(e.id).map((x) => x.user_id);
    quem.forEach((u) => hub.send(u, 'estacao-post', { id: e.id, kind: e.kind, name: e.name, texto: text.slice(0, 120) }));
    return { ...postView(db.prepare('SELECT * FROM estacao_posts WHERE id = ?').get(id), e), avisados: quem.length };
  });
  r.delete('/estacoes/:id/posts/:postId', ({ params, user }) => {
    const e = minha(params.id, user);
    db.prepare('UPDATE estacao_posts SET removed = 1 WHERE id = ? AND estacao_id = ?').run(String(params.postId || ''), e.id);
  });
  // Feed: os posts das rádios e TVs que eu sigo (mais novos primeiro).
  r.get('/estacoes/feed', ({ user }) =>
    db.prepare(`SELECT p.*, e.kind, e.name FROM estacao_posts p JOIN estacao_follows f ON f.estacao_id = p.estacao_id AND f.user_id = ? JOIN estacoes e ON e.id = p.estacao_id WHERE p.removed = 0 AND e.status = 'ativa' ORDER BY p.created_at DESC LIMIT 50`).all(user.id)
      .map((p) => ({ id: p.id, text: p.text, at: p.created_at, station: { kind: p.kind, id: p.estacao_id, name: p.name } }))
  );

  r.post('/estacoes/:id/aovivo', ({ params, user, body }) => {
    const e = minha(params.id, user);
    if (e.aovivo_at && now() - e.aovivo_at < AVISO_MIN) fail(429, 'Você já avisou os seguidores há pouco. Dá para avisar de novo daqui a 30 minutos.');
    const texto = str(body.texto, 'o recado', { optional: true, max: 120 }) || (e.kind === 'tv' ? 'Estamos ao vivo agora!' : 'No ar agora!');
    db.prepare('UPDATE estacoes SET aovivo_at = ? WHERE id = ?').run(now(), e.id);
    const quem = db.prepare('SELECT user_id FROM estacao_follows WHERE estacao_id = ?').all(e.id).map((x) => x.user_id);
    quem.forEach((u) => hub.send(u, 'estacao-aovivo', { id: e.id, kind: e.kind, name: e.name, texto }));
    return { avisados: quem.length };
  });
}
