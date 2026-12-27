// Parte social: perfis, amizades, posts, stories, depoimentos (como no Orkut), mensagens e denúncias.
import { previaDoLink, limparUrl } from '../linkPrevia.js';
import { moderateText, antiDesvio, desvioAosPedacos } from '../moderacaoTexto.js';
import { fail, newId, now, str, oneOf } from '../http.js';
import { makePaginas } from '../paginas.js';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { mediaIdOf } from './media.js';

const pair = (a, b) => (a < b ? [a, b] : [b, a]);

export default function socialRoutes(r, { db, cfg, hub, userById, publicUser, atendente, protecao, crm, push, privacidade, botao, equipe }) {
  const PG = makePaginas(db);
  const friendship = (a, b) => {
    const [x, y] = pair(a, b);
    return db.prepare('SELECT * FROM friends WHERE a_id = ? AND b_id = ?').get(x, y);
  };
  const areFriends = (a, b) => a === b || friendship(a, b)?.status === 'amigos';
  const canSeeSocial = (viewer, owner) => owner.id === viewer.id || owner.privacy === 'todos' || (owner.privacy === 'amigos' && areFriends(viewer.id, owner.id));
  const target = (id) => {
    const u = userById(String(id || ''));
    if (!u || u.kind === 'sistema' || u.status !== 'ativo') fail(404, 'Pessoa não encontrada.');
    return u;
  };
  // Tipo da mídia (foto ou vídeo) pelo arquivo guardado: posts antigos têm o endereço sem extensão.
  const tipoMidia = (media) => {
    if (!media) return null;
    if (/\.(mp4|mov|webm|m3u8)(\?|$)/i.test(media)) return 'video';
    const id = String(media).replace(/^.*\/media\//, '').replace(/\.[A-Za-z0-9]{2,4}$/, '');
    const m = /^\/media\//.test(media) ? db.prepare('SELECT mime FROM media WHERE id = ?').get(id) : null;
    return m && /^video\//.test(m.mime) ? 'video' : 'imagem';
  };
  const musicaDe = (m) => {
    try {
      return m ? JSON.parse(m) : null;
    } catch (e) {
      return null;
    }
  };
  // Música do post ou story (galeria do Realyz): guarda título, artista, capa, endereço, o trecho e
  // se o vídeo toca com o som original junto (somVideo) ou "somente música".
  const musicaSalvar = (m) => {
    if (!m || typeof m !== 'object') return null;
    const url = String(m.url || '');
    if (!/^(https:\/\/|\/media\/)/.test(url)) return null;
    const t = (v, n) => String(v || '').slice(0, n);
    return JSON.stringify({ id: t(m.id, 60), title: t(m.title, 120), artist: t(m.artist, 120), cover: m.cover ? t(m.cover, 300) : null, url: t(url, 300), start: Math.max(0, Number(m.start) || 0), len: Math.max(0, Math.min(90, Number(m.len) || 0)), ...(m.somVideo ? { somVideo: true } : {}), ...(m.cartao ? { cartao: true, genre: t(m.genre, 40) || null } : {}) });
  };
  // Post de página: a autora é a página (página anônima nunca mostra o dono).
  const VENDA_FORA = 'Link de venda de produto de fora não é permitido no Realyz. Para vender, cadastre o produto na sua loja do Realyz (Estoque ou Vitrine). Vídeos, fotos e posts de outras redes podem.';
  const linkDe = (j) => {
    if (!j) return null;
    try {
      return JSON.parse(j);
    } catch (e) {
      return null;
    }
  };
  const postView = (p) => ({
    id: p.id, kind: p.kind, text: p.text, media: p.media, mediaType: tipoMidia(p.media), bg: p.bg || null, visibility: p.visibility, flagged: !!p.flagged, createdAt: p.created_at, expiresAt: p.expires_at,
    musica: musicaDe(p.musica),
    link: linkDe(p.link),
    cta: p.cta && botao ? botao.mostrar(p.cta, p.author_id) : null,
    author: p.pagina_id ? { id: p.pagina_id, name: p.pg_name, username: p.pg_handle, photo: p.pg_photo || p.pg_cover || null, pagina: true } : { id: p.author_id, name: p.author_name, username: p.author_username, photo: p.author_photo },
    pagina: p.pagina_id ? { id: p.pagina_id, name: p.pg_name, handle: p.pg_handle, anon: !!p.pg_anon } : null,
  });
  const POST_SQL = 'SELECT p.*, u.name AS author_name, u.username AS author_username, u.photo AS author_photo, pg.name AS pg_name, pg.handle AS pg_handle, pg.photo AS pg_photo, pg.cover AS pg_cover, pg.anon AS pg_anon, pg.removed AS pg_removed FROM posts p JOIN users u ON u.id = p.author_id LEFT JOIN paginas pg ON pg.id = p.pagina_id';

  // ── Pessoas ──
  // Selo de identidade verificada: só quem teve a biometria aprovada (não vale para conta sem biometria).
  const verificado = (id) => !!db.prepare(`SELECT 1 FROM biometria WHERE user_id = ? AND status = 'aprovado'`).get(id);
  const pub = (u, o) => (u ? { ...publicUser(u, o), verified: verificado(u.id) } : u);
  // Perfil profissional: empresa ou prestador. É página para seguir, não contato para adicionar.
  const ehNegocio = (u) => !!u && (u.kind === 'empresa' || !!db.prepare('SELECT 1 FROM providers WHERE user_id = ?').get(u.id));
  const contarSeguidores = (id) => db.prepare('SELECT COUNT(*) n FROM follows WHERE target_id = ?').get(id).n;
  const contarCurtidas = (id) => db.prepare('SELECT COUNT(*) n FROM profile_likes WHERE target_id = ?').get(id).n;

  r.get('/users', ({ query, user }) => {
    // Acha por nome, por *usuário (com ou sem *, @ ou #) ou pelo ID da conta. Quem bate exato vem primeiro.
    const q = String(query.q || '').trim().replace(/^[@*#]+/, '');
    if (q.length < 2) return [];
    const like = `%${q.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
    return db.prepare(
      `SELECT * FROM users WHERE kind != 'sistema' AND status = 'ativo' AND (id = ? OR lower(username) = lower(?) OR name LIKE ? ESCAPE '\\' OR username LIKE ? ESCAPE '\\')
       ORDER BY (id = ? OR lower(username) = lower(?)) DESC, name LIMIT 30`
    ).all(q, q, like, like, q, q)
      .map((u) => ({ ...pub(u), friend: friendship(user.id, u.id)?.status || null, negocio: ehNegocio(u) }));
  });

  // O que a pessoa montou no próprio perfil (salvo pelo app em /me/dados): só o que é social.
  const midia = (x) => typeof x === 'string' && /^(https?:\/\/|\/media\/)/.test(x);
  const perfilSocial = (id) => {
    const row = db.prepare('SELECT data FROM user_dados WHERE user_id = ?').get(id);
    let d = {};
    try {
      d = row ? JSON.parse(row.data) || {} : {};
    } catch (e) {}
    const g = d.myGallery || {};
    const arr = (a) => (Array.isArray(a) ? a : []);
    const mp = d.myProfile || {};
    return {
      cover: midia(mp.cover) ? mp.cover : null,
      // Capa desenhada (tema do app) quando a pessoa não usa foto.
      coverTone: typeof mp.coverTone === 'string' && /^[a-z0-9_-]{1,30}$/.test(mp.coverTone) ? mp.coverTone : null,
      gallery: {
        photos: arr(g.photos).filter((x) => x && midia(x.uri)).slice(0, 120),
        videos: arr(g.videos).filter((x) => x && midia(x.uri || x.video)).slice(0, 60),
        highlights: arr(g.highlights).filter((h) => h && h.title).slice(0, 30).map((h) => ({ ...h, items: arr(h.items).filter((i) => i && (midia(i.image) || midia(i.video))) })).filter((h) => h.items.length),
      },
      gamer: d.gamer && typeof d.gamer === 'object'
        ? {
            jogos: arr(d.gamer.jogos).filter((j) => j && j.nome).slice(0, 12).map((j) => ({ nome: String(j.nome).slice(0, 40), nick: String(j.nick || '').slice(0, 30), rank: String(j.rank || '').slice(0, 30) })),
            plataformas: arr(d.gamer.plataformas).map((x) => String(x).slice(0, 20)).slice(0, 6),
            estilo: String(d.gamer.estilo || '').slice(0, 20), horarios: String(d.gamer.horarios || '').slice(0, 60),
            procuraTime: !!d.gamer.procuraTime, contratavel: !!d.gamer.contratavel,
            cor: /^[a-z]{2,10}$/.test(String(d.gamer.cor || '')) ? d.gamer.cor : 'ouro',
            emoji: String(d.gamer.emoji || '').slice(0, 8), status: String(d.gamer.status || '').slice(0, 60), sobre: String(d.gamer.sobre || '').slice(0, 190),
          }
        : null,
      mural: d.mural && Array.isArray(d.mural.items)
        ? { theme: d.mural.theme || 'aurora', items: d.mural.items.filter((x) => x && (x.type === 'recado' || (x.type === 'foto' && midia(x.uri)) || (x.type === 'post' && (x.text || midia(x.image) || midia(x.video))))).slice(0, 80) }
        : null,
    };
  };

  r.get('/users/:id', ({ params, user }) => {
    const u = target(params.id);
    // Conta a visita ao perfil (para sugestões de amizade). Nunca conta a própria.
    if (u.id !== user.id) {
      db.prepare('INSERT INTO profile_views (viewer_id, owner_id, vezes, ultimo_at) VALUES (?,?,1,?) ON CONFLICT(viewer_id, owner_id) DO UPDATE SET vezes = vezes + 1, ultimo_at = excluded.ultimo_at').run(user.id, u.id, now());
    }
    const f = friendship(user.id, u.id);
    const visible = canSeeSocial(user, u);
    return {
      ...pub(u),
      friend: f ? (f.status === 'amigos' ? 'amigos' : f.requested_by === user.id ? 'enviado' : 'recebido') : null,
      // "Online agora" na conversa: só entre amigos.
      online: !!(f && f.status === 'amigos' && hub && hub.online(u.id)),
      visible,
      posts: visible ? db.prepare(`${POST_SQL} WHERE p.author_id = ? AND p.kind = 'post' AND p.removed = 0 AND p.pagina_id IS NULL ORDER BY p.created_at DESC LIMIT 30`).all(u.id).filter((p) => p.visibility === 'todos' || areFriends(user.id, u.id)).map((p) => contagens(postView(p), user)) : [],
      testimonials: db.prepare(`${DEP_SQL} WHERE t.to_id = ? AND t.to_pagina_id IS NULL AND t.status = 'aceito' ORDER BY t.created_at DESC LIMIT 30`).all(u.id).map(depView),
      company: db.prepare('SELECT id, name FROM companies WHERE owner_id = ?').get(u.id) || null,
      // Empresa ou prestador: a conversa segue as regras de negócio (anti-desvio). Perfil social não.
      negocio: ehNegocio(u),
      // Página profissional: seguidores e curtidas (e se quem está vendo segue/curtiu).
      seguidores: contarSeguidores(u.id),
      seguindo: !!db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND target_id = ?').get(user.id, u.id),
      curtidas: contarCurtidas(u.id),
      curtiu: !!db.prepare('SELECT 1 FROM profile_likes WHERE user_id = ? AND target_id = ?').get(user.id, u.id),
      // Perfil social é atividade entre amigos: quem pode ver o social da pessoa vê também
      // capa, galeria (fotos, vídeos, destaques) e mural, do jeito que ela montou.
      ...(visible ? perfilSocial(u.id) : {}),
    };
  });

  // Sugestões de amizade: quem abre o seu perfil (mais vezes e mais recente primeiro) e ainda não é
  // seu amigo nem tem pedido pendente. Aparece como "Pessoas que talvez você conheça", sem dizer quem
  // viu o perfil de quem.
  r.get('/me/sugestoes', ({ user }) => {
    // Ordem: amigos de amigos (com quantos em comum), depois quem abriu o seu perfil, depois gente nova
    // na rede. Nunca quem já é amigo ou tem pedido pendente, nem você mesmo.
    const livre = `u.id != @me AND u.status = 'ativo' AND u.kind NOT IN ('sistema', 'empresa')
      AND NOT EXISTS (SELECT 1 FROM friends f WHERE (f.a_id = u.id AND f.b_id = @me) OR (f.a_id = @me AND f.b_id = u.id))`;
    const vistos = new Set();
    const lista = [];
    const juntar = (rows) => rows.forEach((u) => {
      if (vistos.has(u.id) || lista.length >= 15) return;
      vistos.add(u.id);
      lista.push({ ...pub(u), friend: null, emComum: u.em_comum || 0 });
    });
    juntar(db.prepare(
      `SELECT u.*, COUNT(*) AS em_comum FROM friends f1
         JOIN friends f2 ON f2.status = 'amigos' AND (CASE WHEN f1.a_id = @me THEN f1.b_id ELSE f1.a_id END) IN (f2.a_id, f2.b_id)
         JOIN users u ON u.id = CASE WHEN f2.a_id = (CASE WHEN f1.a_id = @me THEN f1.b_id ELSE f1.a_id END) THEN f2.b_id ELSE f2.a_id END
       WHERE f1.status = 'amigos' AND @me IN (f1.a_id, f1.b_id) AND ${livre}
       GROUP BY u.id ORDER BY em_comum DESC LIMIT 15`
    ).all({ me: user.id }));
    juntar(db.prepare(
      `SELECT u.* FROM profile_views v JOIN users u ON u.id = v.viewer_id WHERE v.owner_id = @me AND ${livre} ORDER BY v.vezes DESC, v.ultimo_at DESC LIMIT 12`
    ).all({ me: user.id }));
    juntar(db.prepare(`SELECT u.* FROM users u WHERE ${livre} ORDER BY u.created_at DESC LIMIT 15`).all({ me: user.id }));
    return lista;
  });

  // ── Amizades ──
  // Seguir (e deixar de seguir) um perfil profissional. Seguir não vira contato nem libera conversa.
  r.post('/seguir/:id', ({ params, user }) => {
    const u = target(params.id);
    if (u.id === user.id) fail(400, 'Você não pode seguir a si mesmo.');
    if (!ehNegocio(u)) fail(400, 'Só perfis profissionais (empresas e prestadores) têm seguidores. Pessoas você adiciona como amigo.', 'nao_profissional');
    const ja = db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND target_id = ?').get(user.id, u.id);
    if (ja) db.prepare('DELETE FROM follows WHERE follower_id = ? AND target_id = ?').run(user.id, u.id);
    else db.prepare('INSERT INTO follows (follower_id, target_id, created_at) VALUES (?,?,?)').run(user.id, u.id, now());
    return { seguindo: !ja, seguidores: contarSeguidores(u.id) };
  });
  r.post('/curtir-perfil/:id', ({ params, user }) => {
    const u = target(params.id);
    if (u.id === user.id) fail(400, 'Você não pode curtir o próprio perfil.');
    if (!ehNegocio(u)) fail(400, 'Curtir o perfil é para perfis profissionais.', 'nao_profissional');
    const ja = db.prepare('SELECT 1 FROM profile_likes WHERE user_id = ? AND target_id = ?').get(user.id, u.id);
    if (ja) db.prepare('DELETE FROM profile_likes WHERE user_id = ? AND target_id = ?').run(user.id, u.id);
    else db.prepare('INSERT INTO profile_likes (user_id, target_id, created_at) VALUES (?,?,?)').run(user.id, u.id, now());
    return { curtiu: !ja, curtidas: contarCurtidas(u.id) };
  });

  r.post('/friends/:id', ({ params, user }) => {
    const u = target(params.id);
    if (u.id === user.id) fail(400, 'Você não pode adicionar a si mesmo.');
    // Empresa não é contato: as pessoas seguem a página dela (e compram pela vitrine).
    if (u.kind === 'empresa' || user.kind === 'empresa') fail(400, 'Perfil de empresa não é contato. Toque em Seguir para acompanhar a página.', 'perfil_empresa');
    const f = friendship(user.id, u.id);
    const [a, b] = pair(user.id, u.id);
    if (!f) {
      db.prepare('INSERT INTO friends (a_id, b_id, status, requested_by, created_at) VALUES (?,?,?,?,?)').run(a, b, 'pendente', user.id, now());
      hub.send(u.id, 'friend_request', { from: pub(user) });
      return { status: 'enviado' };
    }
    if (f.status === 'pendente' && f.requested_by !== user.id) {
      db.prepare(`UPDATE friends SET status = 'amigos' WHERE a_id = ? AND b_id = ?`).run(a, b);
      hub.send(u.id, 'friend_accepted', { by: pub(user) });
      return { status: 'amigos' };
    }
    return { status: f.status === 'amigos' ? 'amigos' : 'enviado' };
  });
  r.delete('/friends/:id', ({ params, user }) => {
    const [a, b] = pair(user.id, String(params.id));
    db.prepare('DELETE FROM friends WHERE a_id = ? AND b_id = ?').run(a, b);
  });
  r.get('/friends', ({ user }) =>
    db.prepare(`SELECT u.*, f.status AS f_status, f.requested_by AS f_by FROM friends f JOIN users u ON u.id = CASE WHEN f.a_id = ? THEN f.b_id ELSE f.a_id END WHERE (f.a_id = ? OR f.b_id = ?)`).all(user.id, user.id, user.id)
      .map((x) => ({ ...pub(x), friend: x.f_status === 'amigos' ? 'amigos' : x.f_by === user.id ? 'enviado' : 'recebido' }))
  );

  // ── Posts e stories ──
  // Prévia do link antes de publicar (o app mostra o cartão com título, imagem e site).
  r.get('/link/previa', async ({ query }) => {
    if (!limparUrl(query.url)) fail(400, 'Link inválido. Use um endereço que comece com https://');
    const p = await previaDoLink(query.url);
    if (!p) fail(400, 'Esse link não pode ser usado.');
    if (p.venda) fail(422, VENDA_FORA, 'venda_fora');
    return p;
  });

  r.post('/posts', async ({ body, user }) => {
    const kind = body.kind === 'story' ? 'story' : 'post';
    const text = str(body.text, 'o texto', { optional: true, max: 2200 });
    const media = str(body.media, 'a mídia', { optional: true, max: 300 }) || null;
    // Link de fora (vídeo, post de outra rede, loja, propaganda): no post do feed. No registro (story),
    // só o cartão de um clipe do YouTube (abre no player do Realyz; o som não sai do clipe).
    let link = null;
    const ehClipe = typeof body.link === 'string' && /^https:\/\/(www\.|m\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{6,}/i.test(body.link);
    if (body.link && (kind === 'post' || ehClipe)) {
      if (!limparUrl(body.link)) fail(400, 'Link inválido. Use um endereço que comece com https://');
      link = await previaDoLink(body.link).catch(() => null);
      // Clipe do YouTube: se a prévia do site não vier, o cartão é montado com a capa do próprio YouTube.
      if (!link && ehClipe) {
        const v = /(?:v=|youtu\.be\/)([\w-]{6,})/.exec(body.link)[1];
        link = { url: `https://www.youtube.com/watch?v=${v}`, site: 'youtube.com', title: 'Clipe', desc: '', image: `https://i.ytimg.com/vi/${v}/hqdefault.jpg` };
      }
      if (!link) fail(400, 'Esse link não pode ser usado.');
      if (link.venda) fail(422, VENDA_FORA, 'venda_fora');
      delete link.venda;
      // Clipe: o nome do artista vai junto (o cartão mostra "Ouvir no Realyz" se ele tem músicas aqui).
      if (ehClipe) {
        link.clipe = true;
        const art = str(body.linkArtista, 'o artista', { optional: true, max: 120 });
        if (art) link.artist = art;
        if (typeof body.linkTitulo === 'string' && body.linkTitulo.trim()) link.title = body.linkTitulo.trim().slice(0, 200);
      }
    }
    // Cartão da música (Registros, Reels, Início): a própria música é o conteúdo.
    const cartaoMusica = !!(body.musica && body.musica.cartao && musicaSalvar(body.musica));
    if (!text && !media && !link && !cartaoMusica) fail(400, 'Escreva algo, escolha uma foto ou cole um link.');
    const m = moderateText(text, 'publico');
    if (!m.ok) fail(422, m.why, m.kind);
    if (link) {
      const ml = moderateText(`${link.title} ${link.desc}`, 'publico');
      if (!ml.ok) fail(422, 'O conteúdo desse link não é permitido no Realyz.', ml.kind);
    }
    // Proteção Realyz: golpe escancarado não é publicado; suspeita de golpe ou fake news vai para a fila.
    const conteudo = [text, link && `${link.url} ${link.title} ${link.desc}`].filter(Boolean).join(' ');
    const barra = protecao && conteudo ? protecao.barrarPost(conteudo) : null;
    if (barra) fail(422, barra, 'golpe');
    // Propaganda de empresa: sem telefone nem link de fora, e com o botão (comprar, saiba mais, fale conosco).
    if (user.kind === 'empresa' && text) {
      const ad = antiDesvio(text);
      if (!ad.ok) fail(422, ad.why, 'desvio');
    }
    const cta = user.kind === 'empresa' && botao ? botao.guardar(body.cta, user) : null;
    if (cta && cta.erro) fail(400, cta.erro, 'botao');
    const id = newId('ps');
    const t = now();
    const bg = typeof body.bg === 'string' && /^#[0-9a-f]{6}$/i.test(body.bg) ? body.bg : null;
    const musica = musicaSalvar(body.musica);
    db.prepare('INSERT INTO posts (id, author_id, kind, text, media, visibility, created_at, expires_at, bg, musica, link) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(
      id, user.id, kind, text, media, body.visibility === 'amigos' ? 'amigos' : 'todos', t, kind === 'story' ? t + 86400000 : null, bg, musica, link ? JSON.stringify(link) : null
    );
    if (cta) db.prepare('UPDATE posts SET cta = ? WHERE id = ?').run(cta, id);
    if (protecao && conteudo) protecao.post(id, conteudo);
    return postView(db.prepare(`${POST_SQL} WHERE p.id = ?`).get(id));
  }, { status: 201 });

  // Curtidas somam as da pessoa e as das páginas ("curtiu como página").
  const totalCurtidas = (id) => db.prepare('SELECT COUNT(*) AS n FROM post_likes WHERE post_id = ?').get(id).n + db.prepare('SELECT COUNT(*) AS n FROM post_likes_pagina WHERE post_id = ?').get(id).n;
  const contagens = (v, user) => ({
    ...v,
    likes: totalCurtidas(v.id),
    liked: !!db.prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?').get(v.id, user.id),
    // Quais páginas minhas já curtiram (o coração fica cheio quando eu estou "como" essa página).
    likedPaginas: db.prepare('SELECT l.pagina_id AS id FROM post_likes_pagina l JOIN paginas g ON g.id = l.pagina_id WHERE l.post_id = ? AND g.owner_id = ?').all(v.id, user.id).map((x) => x.id),
    comments: db.prepare('SELECT COUNT(*) AS n FROM post_comments WHERE post_id = ? AND removed = 0').get(v.id).n,
    // Post de página: se eu sigo (o botão "Seguir" no topo do post) e se a página é minha.
    ...(v.pagina ? { seguindo: PG.segue(v.pagina.id, user.id), minhaPagina: v.pagina && !!db.prepare('SELECT 1 FROM paginas WHERE id = ? AND owner_id = ?').get(v.pagina.id, user.id) } : {}),
  });
  // Post de página: aparece para quem segue a página (e para o dono). Post de pessoa: regra de sempre.
  const veNoFeed = (p, user) => (p.pagina_id ? !p.pg_removed && (p.author_id === user.id || PG.segue(p.pagina_id, user.id)) : p.author_id === user.id || (p.visibility === 'todos' ? canSeeSocial(user, userById(p.author_id)) : areFriends(user.id, p.author_id)));
  // Feed: posts de quem é público e dos amigos. Os marcados como informação falsa não aparecem.
  r.get('/feed', ({ user, query }) => {
    const before = Number(query.before || now() + 1);
    return db.prepare(`${POST_SQL} WHERE p.kind = 'post' AND p.removed = 0 AND p.flagged = 0 AND p.created_at < ? ORDER BY p.created_at DESC LIMIT 80`).all(before)
      .filter((p) => veNoFeed(p, user))
      .slice(0, 30).map((p) => contagens(postView(p), user));
  });
  // Posts de uma página (página aberta). Página é pública: qualquer conta vê.
  r.get('/paginas/:id/posts', ({ params, query, user }) => {
    const pg = PG.byId(params.id);
    if (!pg) fail(404, 'Página não encontrada.');
    const before = Number(query.before || now() + 1);
    const mine = pg.owner_id === user.id;
    return db.prepare(`${POST_SQL} WHERE p.pagina_id = ? AND p.removed = 0 ${mine ? '' : 'AND p.flagged = 0'} AND p.created_at < ? ORDER BY p.created_at DESC LIMIT 30`).all(pg.id, before).map((p) => contagens(postView(p), user));
  });

  // Stories das últimas 24 h, agrupados por pessoa (as bolinhas da página de Stories).
  r.get('/stories', ({ user }) => {
    const rows = db.prepare(`${POST_SQL} WHERE p.kind = 'story' AND p.removed = 0 AND p.expires_at > ? ORDER BY p.created_at`).all(now())
      .filter((p) => p.author_id === user.id || (p.visibility === 'todos' ? canSeeSocial(user, userById(p.author_id)) : areFriends(user.id, p.author_id)));
    const groups = new Map();
    for (const p of rows) {
      if (!groups.has(p.author_id)) groups.set(p.author_id, { author: postView(p).author, items: [] });
      const it = postView(p);
      // No meu registro: quantas pessoas já viram.
      if (p.author_id === user.id) it.views = db.prepare('SELECT COUNT(*) n FROM story_views WHERE post_id = ?').get(p.id).n;
      groups.get(p.author_id).items.push(it);
    }
    return [...groups.values()];
  });

  // Viu um registro: conta para o dono (quem viu e quando). Ver o próprio não conta.
  r.post('/stories/:id/visto', ({ params, user }) => {
    const p = db.prepare(`SELECT * FROM posts WHERE id = ? AND kind = 'story'`).get(params.id);
    if (!p || p.removed || !(p.expires_at > now())) fail(404, 'Registro não encontrado.');
    const pode = p.author_id === user.id || (p.visibility === 'todos' ? canSeeSocial(user, userById(p.author_id)) : areFriends(user.id, p.author_id));
    if (!pode) fail(404, 'Registro não encontrado.');
    if (p.author_id !== user.id) db.prepare('INSERT OR IGNORE INTO story_views (post_id, user_id, created_at) VALUES (?,?,?)').run(p.id, user.id, now());
    return { ok: true };
  });
  // Quem viu o meu registro (só o dono): os mais recentes primeiro.
  r.get('/stories/:id/vistos', ({ params, user }) => {
    const p = db.prepare(`SELECT * FROM posts WHERE id = ? AND kind = 'story'`).get(params.id);
    if (!p || p.author_id !== user.id) fail(404, 'Registro não encontrado.');
    const pessoas = db.prepare('SELECT u.id, u.name, u.username, u.photo, v.created_at AS at FROM story_views v JOIN users u ON u.id = v.user_id WHERE v.post_id = ? ORDER BY v.created_at DESC LIMIT 200').all(p.id);
    const total = db.prepare('SELECT COUNT(*) n FROM story_views WHERE post_id = ?').get(p.id).n;
    return { total, pessoas };
  });

  // ── Curtidas e comentários ──
  const podeVerPost = (p, user) => p && !p.removed && (p.pagina_id ? !!PG.byId(p.pagina_id) : p.author_id === user.id || (p.visibility === 'todos' ? canSeeSocial(user, userById(p.author_id)) : areFriends(user.id, p.author_id)));
  // Quem recebe o aviso de curtida/comentário: o dono do post (no post de página, o dono da página).
  const quemAgiu = (user, pg) => (pg ? pg.name : user.name);
  // Curtir como eu ou como uma página minha (body.comoPagina). Cada um conta uma curtida.
  r.post('/posts/:id/curtir', ({ params, body, user }) => {
    const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(params.id);
    if (!podeVerPost(p, user)) fail(404, 'Publicação não encontrada.');
    const pg = PG.como(user, body);
    let ja;
    if (pg) {
      ja = db.prepare('SELECT 1 FROM post_likes_pagina WHERE post_id = ? AND pagina_id = ?').get(p.id, pg.id);
      if (ja) db.prepare('DELETE FROM post_likes_pagina WHERE post_id = ? AND pagina_id = ?').run(p.id, pg.id);
      else db.prepare('INSERT INTO post_likes_pagina (post_id, pagina_id, created_at) VALUES (?,?,?)').run(p.id, pg.id, now());
    } else {
      ja = db.prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?').get(p.id, user.id);
      if (ja) db.prepare('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?').run(p.id, user.id);
      else db.prepare('INSERT INTO post_likes (post_id, user_id, created_at) VALUES (?,?,?)').run(p.id, user.id, now());
    }
    if (!ja && p.author_id !== user.id) hub.send(p.author_id, 'curtida', { postId: p.id, fromName: quemAgiu(user, pg) });
    const v = contagens({ id: p.id }, user);
    return { liked: v.liked, likedPaginas: v.likedPaginas, likes: v.likes, comoPagina: pg ? pg.id : null };
  });
  // Comentário como no modelo do Instagram: autor (pessoa ou página), curtidas no comentário,
  // "Responder" e as respostas agrupadas embaixo ("Ver mais N respostas").
  const CMT_SQL = 'SELECT c.*, u.name, u.username, u.photo, g.name AS pg_name, g.handle AS pg_handle, g.photo AS pg_photo, g.cover AS pg_cover FROM post_comments c JOIN users u ON u.id = c.user_id LEFT JOIN paginas g ON g.id = c.pagina_id';
  const comentarioView = (c, user) => ({
    id: c.id, text: c.text, createdAt: c.created_at, parentId: c.parent_id || null,
    author: c.pagina_id ? { id: c.pagina_id, name: c.pg_name, username: c.pg_handle, photo: c.pg_photo || c.pg_cover || null, pagina: true } : { id: c.user_id, name: c.name, username: c.username, photo: c.photo },
    // Meu (escrevi como eu ou como página minha): pode apagar.
    mine: !!user && c.user_id === user.id,
    likes: db.prepare('SELECT COUNT(*) n FROM comment_likes WHERE comment_id = ?').get(c.id).n,
    likedBy: user ? db.prepare("SELECT actor FROM comment_likes WHERE comment_id = ? AND (actor = ? OR actor IN (SELECT 'pg:' || id FROM paginas WHERE owner_id = ?))").all(c.id, user.id, user.id).map((x) => x.actor) : [],
  });
  r.get('/posts/:id/comentarios', ({ params, user }) => {
    const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(params.id);
    if (!podeVerPost(p, user)) fail(404, 'Publicação não encontrada.');
    return db.prepare(`${CMT_SQL} WHERE c.post_id = ? AND c.removed = 0 ORDER BY c.created_at LIMIT 300`).all(p.id).map((c) => comentarioView(c, user));
  });
  r.post('/posts/:id/comentarios', ({ params, body, user }) => {
    const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(params.id);
    if (!podeVerPost(p, user)) fail(404, 'Publicação não encontrada.');
    const text = str(body.text, 'o comentário', { max: 600 });
    const m = moderateText(text, 'publico');
    if (!m.ok) fail(422, m.why, m.kind);
    const pg = PG.como(user, body);
    // Resposta: sempre fica embaixo do comentário principal (resposta de resposta sobe para ele).
    let parent = null;
    if (body.parentId) {
      const pc = db.prepare('SELECT * FROM post_comments WHERE id = ? AND post_id = ? AND removed = 0').get(String(body.parentId), p.id);
      if (!pc) fail(404, 'Comentário não encontrado.');
      parent = pc.parent_id || pc.id;
      const alvo = db.prepare('SELECT user_id FROM post_comments WHERE id = ?').get(pc.id);
      if (alvo && alvo.user_id !== user.id) hub.send(alvo.user_id, 'resposta', { postId: p.id, fromName: quemAgiu(user, pg), text });
    }
    const id = newId('pc');
    db.prepare('INSERT INTO post_comments (id, post_id, user_id, text, created_at, pagina_id, parent_id) VALUES (?,?,?,?,?,?,?)').run(id, p.id, user.id, text, now(), pg ? pg.id : null, parent);
    if (p.author_id !== user.id) hub.send(p.author_id, 'comentario', { postId: p.id, fromName: quemAgiu(user, pg), text });
    return comentarioView(db.prepare(`${CMT_SQL} WHERE c.id = ?`).get(id), user);
  }, { status: 201 });
  // Curtir um comentário (coração da direita), como eu ou como página minha.
  r.post('/comentarios/:id/curtir', ({ params, body, user }) => {
    const c = db.prepare('SELECT * FROM post_comments WHERE id = ? AND removed = 0').get(params.id);
    const p = c && db.prepare('SELECT * FROM posts WHERE id = ?').get(c.post_id);
    if (!c || !podeVerPost(p, user)) fail(404, 'Comentário não encontrado.');
    const pg = PG.como(user, body);
    const actor = pg ? 'pg:' + pg.id : user.id;
    const ja = db.prepare('SELECT 1 FROM comment_likes WHERE comment_id = ? AND actor = ?').get(c.id, actor);
    if (ja) db.prepare('DELETE FROM comment_likes WHERE comment_id = ? AND actor = ?').run(c.id, actor);
    else db.prepare('INSERT INTO comment_likes (comment_id, actor, created_at) VALUES (?,?,?)').run(c.id, actor, now());
    return { liked: !ja, likes: db.prepare('SELECT COUNT(*) n FROM comment_likes WHERE comment_id = ?').get(c.id).n, actor };
  });
  r.delete('/comentarios/:id', ({ params, user }) => {
    const c = db.prepare('SELECT c.*, p.author_id FROM post_comments c JOIN posts p ON p.id = c.post_id WHERE c.id = ?').get(params.id);
    // Apaga quem escreveu ou o dono do post.
    if (!c || (c.user_id !== user.id && c.author_id !== user.id)) fail(404, 'Comentário não encontrado.');
    db.prepare('UPDATE post_comments SET removed = 1 WHERE id = ?').run(c.id);
  });

  r.delete('/posts/:id', ({ params, user }) => {
    const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(params.id);
    if (!p || (p.author_id !== user.id && !JSON.parse(user.roles).includes('admin'))) fail(404, 'Publicação não encontrada.');
    db.prepare('UPDATE posts SET removed = 1 WHERE id = ?').run(p.id);
  });

  // ── Depoimentos: ficam pendentes até a pessoa aceitar ──
  // Depoimento de pessoa ou de página (comoPagina), para pessoa (toId) ou para página (toPaginaId).
  // O dono de quem recebe aceita ou recusa. Página anônima manda e recebe sem revelar o dono.
  r.post('/testimonials', ({ body, user }) => {
    const de = PG.como(user, body);
    let toId;
    let paraPg = null;
    if (body.toPaginaId) {
      paraPg = PG.byId(body.toPaginaId);
      if (!paraPg) fail(404, 'Página não encontrada.');
      toId = paraPg.owner_id;
      if (de && de.id === paraPg.id) fail(400, 'A página não pode deixar depoimento para ela mesma.');
      if (!de && toId === user.id) fail(400, 'Você não pode deixar depoimento para a sua própria página.');
    } else {
      toId = target(body.toId).id;
      if (!de && toId === user.id) fail(400, 'Você não pode deixar depoimento para si mesmo.');
      if (de && toId === user.id) fail(400, 'Sua página não pode deixar depoimento para você mesmo.');
    }
    const mt = moderateText(body.text, 'publico');
    if (!mt.ok) fail(422, mt.why, mt.kind);
    const id = newId('dp');
    db.prepare('INSERT INTO testimonials (id, from_id, to_id, text, status, created_at, from_pagina_id, to_pagina_id) VALUES (?,?,?,?,?,?,?,?)').run(id, user.id, toId, str(body.text, 'o depoimento', { min: 5, max: 600 }), 'pendente', now(), de ? de.id : null, paraPg ? paraPg.id : null);
    hub.send(toId, 'testimonial', { id, from: de ? PG.autor(de) : pub(user), toPagina: paraPg ? { id: paraPg.id, name: paraPg.name } : null });
    return { id, status: 'pendente' };
  }, { status: 201 });
  // Depoimento no formato do app: quem mandou é a página quando foi "como página".
  const DEP_SQL = 'SELECT t.id, t.text, t.created_at AS createdAt, t.from_pagina_id, t.to_pagina_id, f.id AS f_id, f.name AS f_name, f.photo AS f_photo, fp.name AS fp_name, fp.photo AS fp_photo, fp.cover AS fp_cover, tp.name AS tp_name, d.id AS d_id, d.name AS d_name FROM testimonials t JOIN users f ON f.id = t.from_id JOIN users d ON d.id = t.to_id LEFT JOIN paginas fp ON fp.id = t.from_pagina_id LEFT JOIN paginas tp ON tp.id = t.to_pagina_id';
  const depView = (t) => ({
    id: t.id, text: t.text, createdAt: t.createdAt,
    fromId: t.from_pagina_id || t.f_id, fromName: t.from_pagina_id ? t.fp_name : t.f_name, fromPhoto: t.from_pagina_id ? t.fp_photo || t.fp_cover || null : t.f_photo, fromPagina: !!t.from_pagina_id,
    toId: t.to_pagina_id || t.d_id, toName: t.to_pagina_id ? t.tp_name : t.d_name, toPagina: !!t.to_pagina_id,
  });
  r.get('/testimonials/pending', ({ user }) =>
    db.prepare(`${DEP_SQL} WHERE t.to_id = ? AND t.status = 'pendente' ORDER BY t.created_at DESC`).all(user.id).map(depView)
  );
  // Depoimentos aceitos de uma página (aparecem na página aberta).
  r.get('/paginas/:id/depoimentos', ({ params }) => {
    const pg = PG.byId(params.id);
    if (!pg) fail(404, 'Página não encontrada.');
    return db.prepare(`${DEP_SQL} WHERE t.to_pagina_id = ? AND t.status = 'aceito' ORDER BY t.created_at DESC LIMIT 30`).all(pg.id).map(depView);
  });
  r.post('/testimonials/:id/:decision', ({ params, user }) => {
    const status = { aceitar: 'aceito', recusar: 'recusado' }[params.decision];
    if (!status) fail(404, 'Endereço não encontrado.');
    const t = db.prepare(`SELECT * FROM testimonials WHERE id = ? AND to_id = ? AND status = 'pendente'`).get(params.id, user.id);
    if (!t) fail(404, 'Depoimento não encontrado.');
    db.prepare('UPDATE testimonials SET status = ? WHERE id = ?').run(status, t.id);
    return { status };
  });
  // Feed de depoimentos aceitos (embaixo das bolinhas de Stories).
  r.get('/testimonials/feed', () =>
    db.prepare(`${DEP_SQL} WHERE t.status = 'aceito' AND (t.to_pagina_id IS NOT NULL OR d.privacy = 'todos') ORDER BY t.created_at DESC LIMIT 40`).all().map(depView)
  );

  // ── Mensagens (com histórico) ──
  // Sinais da mensagem (pétalas da Lotus no app): enviada (chegou no servidor) → entregue (chegou no
  // aparelho de quem recebe: app aberto, ou abriu a lista de conversas) → lida (abriu a conversa).
  // Quem mandou fica sabendo na hora pelo aviso 'message_status' (não vira notificação no celular).
  const avisarSinal = (lista, status, at) => {
    const porQuem = new Map();
    lista.forEach((m) => {
      if (!porQuem.has(m.from_id)) porQuem.set(m.from_id, { with: m.to_id, ids: [] });
      porQuem.get(m.from_id).ids.push(m.id);
    });
    porQuem.forEach((d, from) => hub.send(from, 'message_status', { ...d, status, at }));
  };
  // ate: só as que chegaram até esse momento (recibo da notificação de uma mensagem).
  const marcarEntregues = (toId, ate = null) => {
    const lim = ate || now() + 1;
    const l = db.prepare('SELECT id, from_id, to_id FROM messages WHERE to_id = ? AND delivered_at IS NULL AND created_at <= ? LIMIT 500').all(toId, lim);
    if (!l.length) return;
    const at = now();
    db.prepare('UPDATE messages SET delivered_at = ? WHERE to_id = ? AND delivered_at IS NULL AND created_at <= ?').run(at, toId, lim);
    avisarSinal(l, 'entregue', at);
  };
  // A notificação da mensagem chegou no celular (app fechado): 2ª pétala, como no WhatsApp.
  // Sem login (o app está dormindo): vale a assinatura que o servidor mandou junto com o aviso.
  r.post('/messages/recibo', ({ body }) => {
    const b = body || {};
    if (!push || !push.conferirRecibo || !push.conferirRecibo(b.m, b.u, b.r)) fail(403, 'Recibo inválido.');
    const m = db.prepare('SELECT to_id, created_at FROM messages WHERE id = ?').get(String(b.m));
    if (!m || m.to_id !== String(b.u)) fail(404, 'Mensagem não encontrada.');
    marcarEntregues(m.to_id, m.created_at);
    return { ok: true };
  }, { auth: false });
  if (hub.onConnect) hub.onConnect(marcarEntregues);
  // ── Visualização única / duas vezes (foto, vídeo e áudio entre amigos) ──
  // Quem manda escolhe: 'unica' (abre 1 vez), 'duas' (abre 2 vezes) ou 'livre' (sem limite, como antes).
  // O endereço do arquivo nunca vai na conversa: quem recebe pede para abrir (POST /messages/:id/abrir),
  // o servidor conta a vista e, quando acabam, apaga o arquivo do disco (economiza espaço no servidor).
  const VISTAS = { unica: 1, duas: 2 };
  const DIA = 24 * 60 * 60 * 1000;
  const PRAZO_DEPOIS_DE_ABRIR = 10 * 60 * 1000; // abriu a última vez: some em até 10 min, mesmo sem o app avisar
  const PRAZO_SEM_ABRIR = 30 * DIA; // nunca abriu: o arquivo é apagado depois de 30 dias
  const mediaDir = join((cfg && cfg.dataDir) || '.', 'media');
  const apagarMidiaDaMsg = (m) => {
    if (m.media) {
      const id = mediaIdOf(m.media);
      // Arquivo repetido (link para o mesmo arquivo): apagar este endereço não apaga o dos outros.
      rmSync(join(mediaDir, id), { force: true });
      db.prepare(`UPDATE media SET moderacao = 'removido' WHERE id = ?`).run(id);
    }
    db.prepare('UPDATE messages SET media = NULL, apagar_em = NULL WHERE id = ?').run(m.id);
  };
  const limparVencidas = () => {
    for (const m of db.prepare('SELECT id, media FROM messages WHERE apagar_em IS NOT NULL AND apagar_em <= ? LIMIT 200').all(now())) apagarMidiaDaMsg(m);
  };
  const timerVistas = setInterval(() => {
    try {
      limparVencidas();
    } catch (e) {}
  }, 5 * 60 * 1000);
  if (timerVistas.unref) timerVistas.unref();
  // Mensagem com limite: sem o endereço do arquivo, com quantas vezes ainda pode abrir.
  const comLimite = (m, max, vistas) => {
    if (!max) return m;
    return { ...m, media: null, efemera: { max, vistas: vistas || 0, restam: Math.max(0, max - (vistas || 0)) } };
  };
  const msgView = (m) => ({ id: m.id, clientId: m.client_id || undefined, from: m.from_id, to: m.to_id, text: m.text, media: m.media, mediaType: m.media_type, fileName: m.file_name || undefined, transcricao: m.transcricao || undefined, cartao: m.cartao ? JSON.parse(m.cartao) : undefined, at: m.created_at, deliveredAt: m.delivered_at || null, readAt: m.read_at || null });
  const postarMensagem = ({ body, user }) => {
    const to = target(body.toId);
    if (to.id === user.id) fail(400, 'Escolha outra pessoa.');
    // A mesma mensagem chegando de novo (o celular mandou da fila sem internet e repetiu): devolve a que já existe.
    const clientId = typeof body.clientId === 'string' && /^[\w-]{6,64}$/.test(body.clientId) ? body.clientId : null;
    if (clientId) {
      const ja = db.prepare('SELECT * FROM messages WHERE from_id = ? AND client_id = ?').get(user.id, clientId);
      if (ja) return { ...msgView(ja), fromName: user.name };
    }
    const id = newId('m');
    // Foto, vídeo ou áudio (enviado antes em PUT /media?uso=privado): a mensagem pode ser só a mídia.
    const media = typeof body.media === 'string' && /^\/media\/md_[\w-]+(\.[a-z0-9]{2,4})?$/i.test(body.media) ? body.media : null;
    const mediaType = media ? (['foto', 'video', 'audio', 'arquivo'].includes(body.mediaType) ? body.mediaType : 'foto') : null;
    // Arquivo (PDF, Word...): vai com o nome e sem visualização limitada.
    const fileName = mediaType === 'arquivo' ? String(body.fileName || 'Arquivo').replace(/[\\/\u0000-\u001f]/g, '').trim().slice(0, 120) || 'Arquivo' : null;
    const vistasMax = media && mediaType !== 'arquivo' ? VISTAS[body.visualizacao] || null : null;
    // Loja manda a ficha de um produto dela na conversa (foto, preço e informações, sem link nenhum).
    const cartao = body.produtoId && botao ? botao.cartaoProduto(user, body.produtoId) : null;
    if (body.produtoId && !cartao) fail(404, 'Escolha um produto da sua loja que esteja à venda.');
    const text = media ? String(body.text || '').trim().slice(0, 2000) : cartao ? String(body.text || `Produto: ${cartao.nome}`).trim().slice(0, 2000) : str(body.text, 'a mensagem', { max: 2000 });
    const msg = { id, from: user.id, to: to.id, text, cartao: cartao || undefined, media, mediaType, fileName: fileName || undefined, at: now() };
    // Conversa privada: o conteúdo é das duas pessoas, mas racismo, ódio e sexual com menores nunca passam.
    const mm = moderateText(msg.text, 'privado');
    if (!mm.ok) fail(422, mm.why, mm.kind);
    // Anti-desvio: negócio (empresa ou prestador de um dos lados) ou contato ainda não aceito.
    const amigos = !!db.prepare(`SELECT 1 FROM friends WHERE status = 'amigos' AND ((a_id = ? AND b_id = ?) OR (a_id = ? AND b_id = ?))`).get(user.id, to.id, to.id, user.id);
    const negocio = (u) => u.kind === 'empresa' || !!db.prepare('SELECT 1 FROM providers WHERE user_id = ?').get(u.id);
    const vende = negocio(user);
    // Vale até entre amigos quando um dos dois é empresa ou prestador (virar amigo não libera o número).
    if (!amigos || vende || negocio(to)) {
      const ad = antiDesvio(msg.text);
      if (!ad.ok) fail(422, ad.why, 'desvio');
      // Número mandado aos pedaços, em várias mensagens seguidas.
      if (/\d|zero|um|dois|duas|tr[eê]s|quatro|cinco|seis|meia|sete|oito|nove/i.test(msg.text)) {
        const ult = db.prepare('SELECT text FROM messages WHERE from_id = ? AND to_id = ? AND created_at > ? ORDER BY created_at DESC LIMIT 8').all(user.id, to.id, now() - 15 * 60000).reverse().map((x) => x.text || '');
        const pd = desvioAosPedacos(ult, msg.text);
        if (!pd.ok) fail(422, pd.why, 'desvio');
      }
    }
    // Quem vende (empresa ou prestador) só manda UMA mensagem para quem ainda não aceitou o contato:
    // é o pedido de contato. A conversa abre quando a pessoa responde ou aceita a amizade.
    if (vende && !amigos) {
      const respondeu = db.prepare('SELECT 1 FROM messages WHERE from_id = ? AND to_id = ? LIMIT 1').get(to.id, user.id);
      const jaPediu = db.prepare('SELECT 1 FROM messages WHERE from_id = ? AND to_id = ? LIMIT 1').get(user.id, to.id);
      if (!respondeu && jaPediu) fail(403, 'Aguarde a pessoa aceitar o contato. Até lá, só vai o primeiro pedido de contato.', 'contato_pendente');
    }
    // Proteção Realyz: mensagem com vários sinais de golpe para desconhecido não é enviada.
    if (protecao && msg.text) {
      const pr = protecao.mensagem({ fromId: user.id, toId: to.id, texto: msg.text, amigos });
      if (pr.barrar) fail(422, pr.barrar, 'golpe');
    }
    // Mídia só entre amigos (em conversa de negócio, catálogo e fotos vão pelos caminhos da loja).
    if (media && (!amigos || vende || negocio(to))) fail(403, 'Foto, vídeo e áudio são liberados na conversa entre amigos.', 'midia_amigos');
    // Visualização limitada: o arquivo vai ser apagado, então tem que ser um envio novo desta pessoa,
    // que não está em nenhuma outra mensagem ou post.
    if (vistasMax) {
      const mid = mediaIdOf(media);
      const md = db.prepare('SELECT owner_id, uso FROM media WHERE id = ?').get(mid);
      const like = `/media/${mid}%`;
      const usada = db.prepare('SELECT 1 FROM messages WHERE media LIKE ? LIMIT 1').get(like) || db.prepare('SELECT 1 FROM posts WHERE media LIKE ? LIMIT 1').get(like);
      if (!md || md.owner_id !== user.id || md.uso !== 'privado' || usada) fail(400, 'Para mandar com visualização limitada, envie a foto ou o áudio de novo.', 'midia_reusada');
      db.prepare('UPDATE media SET efemera = 1 WHERE id = ?').run(mid);
    }
    // App de quem recebe aberto agora: já chega no aparelho dele (entregue).
    // Veio do "Fale conosco" de uma propaganda: a conversa vai para um vendedor da loja.
    if (body.origem === 'Anúncio' && to.kind === 'empresa' && equipe) equipe.paraVendedor(to.id, user.id);
    msg.clientId = clientId || undefined;
    msg.deliveredAt = hub.online(to.id) ? msg.at : null;
    msg.readAt = null;
    db.prepare('INSERT INTO messages (id, from_id, to_id, text, created_at, media, media_type, client_id, delivered_at, vistas_max, apagar_em, file_name) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(id, user.id, to.id, msg.text, msg.at, media, mediaType, clientId, msg.deliveredAt, vistasMax, vistasMax ? msg.at + PRAZO_SEM_ABRIR : null, fileName);
    if (cartao) db.prepare('UPDATE messages SET cartao = ? WHERE id = ?').run(JSON.stringify(cartao), id);
    // Com limite: nem quem manda nem quem recebe recebem o endereço do arquivo.
    if (vistasMax) Object.assign(msg, comLimite(msg, vistasMax, 0));
    hub.send(to.id, 'message', { ...msg, fromName: user.name });
    // Foto ou vídeo: confere o espaço da conversa (limite com aviso e 7 dias para salvar).
    if (media && privacidade) {
      try {
        privacidade.conferirEspaco(user.id, to.id);
      } catch (e) {}
    }
    // CRM: conversa de cliente com empresa/prestador abre (ou atualiza) o atendimento sozinha.
    if (crm && msg.text) {
      try {
        crm.aoMensagem(user, to, msg.text, ['Shop', 'Food', 'Reels', 'Anúncio', 'Página', 'Campanha', 'Chamado'].includes(body.origem) ? body.origem : 'Página');
      } catch (e) {}
    }
    // Atendente IA da empresa/prestador (se estiver ligado): responde em seguida, sem travar esta mensagem.
    if (atendente) setImmediate(() => atendente.aoReceber(msg).catch(() => {}));
    return msg;
  };
  r.post('/messages', postarMensagem, { status: 201 });

  // Responder e marcar como lida direto na notificação (com o app fechado). Vale a assinatura r que veio
  // na notificação daquela mensagem (push.js): só serve para aquela conversa, sem precisar de login.
  const daNotificacao = (body) => {
    const m = db.prepare('SELECT * FROM messages WHERE id = ?').get(String(body.m || ''));
    if (!m || m.to_id !== String(body.u || '') || !push || !push.conferirResposta(m.id, m.to_id, body.r)) fail(403, 'Notificação inválida.');
    const eu = userById(m.to_id);
    if (!eu || eu.status !== 'ativo') fail(403, 'Conta indisponível.');
    return { m, eu };
  };
  r.post('/messages/notif/responder', ({ body }) => {
    const { m, eu } = daNotificacao(body);
    marcarLidas(m.from_id, eu.id);
    return postarMensagem({ body: { toId: m.from_id, text: body.text, clientId: body.clientId }, user: eu });
  }, { auth: false });
  r.post('/messages/notif/lida', ({ body }) => {
    const { m, eu } = daNotificacao(body);
    return { lidas: marcarLidas(m.from_id, eu.id) };
  }, { auth: false });

  // CRM (empresa e prestador): meus atendimentos e mudanças feitas pelo app.
  r.get('/crm/leads', ({ user }) => (crm ? crm.listar(user.id) : []));
  r.patch('/crm/leads/:id', ({ params, user, body }) => {
    const l = crm && crm.atualizar(user.id, params.id, body || {});
    if (!l) fail(404, 'Atendimento não encontrado.');
    return l;
  });

  // Conversas: a última mensagem de cada pessoa e quantas não lidas.
  r.get('/conversations', ({ user }) => {
    marcarEntregues(user.id);
    return db.prepare(
      `SELECT other, MAX(created_at) AS at FROM (SELECT CASE WHEN from_id = ? THEN to_id ELSE from_id END AS other, created_at FROM messages WHERE from_id = ? OR to_id = ?) GROUP BY other ORDER BY at DESC LIMIT 50`
    ).all(user.id, user.id, user.id).map((c) => {
      const last = db.prepare('SELECT * FROM messages WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?) ORDER BY created_at DESC LIMIT 1').get(user.id, c.other, c.other, user.id);
      const unread = db.prepare('SELECT COUNT(*) AS n FROM messages WHERE from_id = ? AND to_id = ? AND read_at IS NULL').get(c.other, user.id).n;
      const rotulo = ({ foto: '📷 Foto', video: '🎬 Vídeo', audio: '🎤 Áudio', arquivo: '📎 Arquivo' }[last.media_type] || '') + (last.vistas_max === 1 ? ' · visualização única' : last.vistas_max === 2 ? ' · 2 visualizações' : '') || undefined;
      return { with: pub(userById(c.other)), last: { text: last.text || rotulo || '', from: last.from_id, at: last.created_at, deliveredAt: last.delivered_at || null, readAt: last.read_at || null }, unread };
    });
  });

  // O que `de` mandou para `para` fica lido (e entregue), e `de` fica sabendo na hora.
  const marcarLidas = (de, para) => {
    const novas = db.prepare('SELECT id, from_id, to_id FROM messages WHERE from_id = ? AND to_id = ? AND read_at IS NULL LIMIT 500').all(de, para);
    if (novas.length) {
      const at = now();
      db.prepare('UPDATE messages SET read_at = ?, delivered_at = COALESCE(delivered_at, ?) WHERE from_id = ? AND to_id = ? AND read_at IS NULL').run(at, at, de, para);
      avisarSinal(novas, 'lida', at);
    }
    return novas.length;
  };
  // Histórico com uma pessoa (e marca como lidas).
  r.get('/messages/:userId', ({ params, user, query }) => {
    const other = String(params.userId);
    const before = Number(query.before || now() + 1);
    // Abriu a conversa: o que a outra pessoa mandou fica lido (e entregue), e ela fica sabendo na hora.
    marcarLidas(other, user.id);
    limparVencidas();
    return db.prepare(`SELECT id, client_id AS clientId, from_id AS "from", to_id AS "to", text, media, media_type AS mediaType, file_name AS fileName, transcricao, cartao, created_at AS at, delivered_at AS deliveredAt, read_at AS readAt, ia, vistas_max AS vistasMax, vistas, apagada,
        CASE WHEN from_id = ? THEN estrela_de ELSE estrela_para END AS estrela
      FROM messages WHERE ((from_id = ? AND to_id = ? AND oculta_de = 0) OR (from_id = ? AND to_id = ? AND oculta_para = 0)) AND created_at < ? ORDER BY created_at DESC LIMIT 100`)
      .all(user.id, user.id, other, other, user.id, before)
      .reverse()
      .map(({ vistasMax, vistas, apagada, estrela, cartao, ...m }) => ({ ...comLimite(m, vistasMax, vistas), cartao: cartao ? JSON.parse(cartao) : undefined, apagada: !!apagada || undefined, estrela: !!estrela || undefined }));
  });

  // Abrir foto/vídeo/áudio com visualização limitada (só quem recebeu). Conta uma vista e devolve o
  // endereço do arquivo. Na última vista o arquivo some quando o app fechar a tela (ou em até 10 min).
  // Transcrição do áudio ("Ver transcrição"): o celular de quem está na conversa transcreve e guarda aqui,
  // para as duas pessoas lerem depois sem transcrever de novo.
  r.post('/messages/:id/transcricao', ({ params, body, user }) => {
    const m = db.prepare('SELECT * FROM messages WHERE id = ?').get(params.id);
    if (!m || (m.from_id !== user.id && m.to_id !== user.id)) fail(404, 'Mensagem não encontrada.');
    if (m.media_type !== 'audio' || m.vistas_max) fail(400, 'Só áudio comum tem transcrição.');
    const text = String(body.text || '').trim().slice(0, 4000);
    if (!text) fail(400, 'Transcrição vazia.');
    if (!m.transcricao) db.prepare('UPDATE messages SET transcricao = ? WHERE id = ?').run(text, m.id);
    return { id: m.id, transcricao: m.transcricao || text };
  });

  r.post('/messages/:id/abrir', ({ params, user }) => {
    const m = db.prepare('SELECT * FROM messages WHERE id = ? AND to_id = ?').get(String(params.id), user.id);
    if (!m || !m.vistas_max) fail(404, 'Mensagem não encontrada.');
    if (m.vistas >= m.vistas_max || !m.media) fail(410, 'Essa mídia já foi aberta e não está mais disponível.', 'ja_vista');
    const vistas = m.vistas + 1;
    const acabou = vistas >= m.vistas_max;
    db.prepare('UPDATE messages SET vistas = ?, apagar_em = ? WHERE id = ?').run(vistas, acabou ? now() + PRAZO_DEPOIS_DE_ABRIR : m.apagar_em, m.id);
    // Quem mandou vê na hora que foi aberta.
    hub.send(m.from_id, 'message_vista', { id: m.id, with: m.to_id, vistas, max: m.vistas_max });
    return { id: m.id, media: m.media, mediaType: m.media_type, efemera: { max: m.vistas_max, vistas, restam: m.vistas_max - vistas } };
  });
  // Fechou a tela da mídia: se era a última vista, o arquivo é apagado do servidor agora.
  r.post('/messages/:id/fechar', ({ params, user }) => {
    const m = db.prepare('SELECT * FROM messages WHERE id = ? AND to_id = ?').get(String(params.id), user.id);
    if (!m || !m.vistas_max) fail(404, 'Mensagem não encontrada.');
    const acabou = m.vistas >= m.vistas_max;
    if (acabou && m.media) apagarMidiaDaMsg(m);
    return { apagada: acabou };
  });

  // Apagar mensagem: "para mim" some só da minha conversa; "para todos" (só quem mandou, até 2 dias
  // depois) troca por "Mensagem apagada" nas duas pontas. O arquivo não é apagado do disco: ele pode
  // ter sido encaminhado para outras conversas.
  const minhaMsg = (id, user) => {
    const m = db.prepare('SELECT * FROM messages WHERE id = ?').get(String(id));
    if (!m || (m.from_id !== user.id && m.to_id !== user.id)) fail(404, 'Mensagem não encontrada.');
    return m;
  };
  r.post('/messages/:id/apagar', ({ params, body, user }) => {
    const m = minhaMsg(params.id, user);
    if (body && body.todos) {
      if (m.from_id !== user.id) fail(403, 'Só quem mandou pode apagar para todos.');
      if (now() - m.created_at > 2 * 24 * 3600 * 1000) fail(400, 'Já passou o prazo de 2 dias para apagar para todos. Você ainda pode apagar para você.', 'prazo');
      db.prepare("UPDATE messages SET apagada = 1, text = '', media = NULL, media_type = NULL, file_name = NULL, transcricao = NULL WHERE id = ?").run(m.id);
      hub.send(m.to_id, 'message_apagada', { id: m.id, with: m.from_id });
      return { id: m.id, apagada: true };
    }
    db.prepare(`UPDATE messages SET ${m.from_id === user.id ? 'oculta_de' : 'oculta_para'} = 1 WHERE id = ?`).run(m.id);
    return { id: m.id, oculta: true };
  });
  // Estrela (favoritar): cada pessoa marca as suas.
  r.post('/messages/:id/estrela', ({ params, body, user }) => {
    const m = minhaMsg(params.id, user);
    const on = !(body && body.on === false);
    db.prepare(`UPDATE messages SET ${m.from_id === user.id ? 'estrela_de' : 'estrela_para'} = ? WHERE id = ?`).run(on ? 1 : 0, m.id);
    return { id: m.id, estrela: on };
  });
  // Denunciar uma mensagem recebida: vira denúncia do perfil de quem mandou, com a mensagem anexada.
  r.post('/messages/:id/denunciar', ({ params, body, user }) => {
    const m = minhaMsg(params.id, user);
    if (m.from_id === user.id) fail(400, 'Essa mensagem é sua.');
    const motivo = `Mensagem ${m.id}${m.media ? ` (${m.media_type || 'mídia'})` : ''}: ${String((body && body.reason) || 'denúncia na conversa').slice(0, 300)}`;
    const id = newId('rp');
    db.prepare('INSERT INTO reports (id, from_id, target_kind, target_id, reason, created_at) VALUES (?,?,?,?,?,?)').run(id, user.id, 'user', m.from_id, motivo, now());
    if (protecao) protecao.denuncia(id, 'user', m.from_id, motivo);
    return { id, status: 'aberta' };
  }, { status: 201 });

  // ── Denúncias (fake news, golpe, perfil falso) ──
  r.post('/reports', ({ body, user }) => {
    const kind = oneOf(body.targetKind, 'o tipo', ['post', 'user', 'product', 'live']);
    const id = newId('rp');
    const alvoId = str(body.targetId, 'o alvo', { max: 60 });
    const motivo = str(body.reason, 'o motivo', { min: 3, max: 500 });
    db.prepare('INSERT INTO reports (id, from_id, target_kind, target_id, reason, created_at) VALUES (?,?,?,?,?,?)').run(id, user.id, kind, alvoId, motivo, now());
    if (protecao) protecao.denuncia(id, kind, alvoId, motivo);
    return { id, status: 'aberta' };
  }, { status: 201 });
}
