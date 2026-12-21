// Músicas de verdade: o artista publica a faixa com o valor que quer receber; o cliente compra pelo
// app e paga esse valor + R$ 0,99 fixos do Realyz por download. O artista recebe 100% do valor dele.
// Ouvir na Galeria é livre (com propaganda no app); o download fica do cliente para sempre.
import { exigirParceiroDeTeste } from '../teste.js';
import { exigirTrabalho } from '../trabalho.js';
import { fail, newId, now, str, money, toReais } from '../http.js';
import { tx } from '../db.js';
import { moderateText } from '../moderacaoTexto.js';
import { makeArtistaPacote, PACOTES_ARTISTA, ANUNCIO_MAX_SEG } from '../artistaPacote.js';
import { makeMusicaPremium } from '../musicaPremium.js';

// Estilos das músicas dos artistas (iguais a MUSIC_GENRES em src/music.js).
const ESTILOS_MUSICA = ['Sertanejo', 'Funk', 'Pagode', 'Rap', 'Trap', 'Eletrônica', 'Remix', 'Pop', 'Rock', 'Country', 'Gospel', 'Black music', 'MPB', 'Forró', 'IA', 'Instrumental'];

export default function musicasRoutes(r, { db, cfg, wallet, hub, fiscal }) {
  const pacote = makeArtistaPacote(db, wallet);
  const FEE = () => Math.round((cfg.musicFee ?? 0.99) * 100);
  const view = (t) => ({
    id: t.id, artistId: t.artist_id, artist: t.artist_name, title: t.title, genre: t.genre, url: t.url, cover: t.cover,
    artistValue: toReais(t.price), price: toReais(t.price + FEE()), plays: t.plays, sales: t.sales, createdAt: t.created_at,
    album: t.album || null, albumCover: t.album_capa || null, albumYear: t.album_ano || null,
    descricao: t.descricao || null, letra: t.letra || null,
    pagina: t.pagina_id2 ? { id: t.pagina_id2, nome: t.artist_name, handle: t.pagina_handle } : null,
  });
  const MIDIA = /^\/media\/[\w.-]+$/;
  const foto = (v, nome) => {
    const u = str(v, nome, { optional: true, max: 300 }) || null;
    if (u && !MIDIA.test(u)) fail(400, `Envie ${nome} pelo app.`);
    return u;
  };
  const texto = (v, nome, max) => {
    const t = str(v, nome, { optional: true, max }) || null;
    if (t) {
      const m = moderateText(t, 'publico');
      if (!m.ok) fail(422, m.why, m.kind);
    }
    return t;
  };
  // O nome que aparece é o da página do artista (a música é publicada pela página, não pelo perfil social).
  const SQL = 'SELECT t.*, COALESCE(pg.name, u.name) AS artist_name, pg.id AS pagina_id2, pg.handle AS pagina_handle FROM tracks t JOIN users u ON u.id = t.artist_id LEFT JOIN paginas pg ON pg.id = t.pagina_id AND pg.removed = 0';

  r.post('/tracks', ({ user, body, roles }) => {
    exigirTrabalho(db, user, 'artista', roles, cfg);
    // Publica pela página do artista (como as rádios): o perfil social não publica música.
    const pag = body.paginaId ? db.prepare('SELECT * FROM paginas WHERE id = ? AND removed = 0').get(String(body.paginaId)) : null;
    if (!pag) fail(400, 'Primeiro crie a sua página de artista (ex.: o seu nome artístico) e publique a música por ela.', 'precisa_pagina');
    if (pag.owner_id !== user.id) fail(403, 'Escolha uma página sua para publicar a música.');
    const url = str(body.url, 'o áudio', { max: 400 });
    if (!/^(\/media\/|https:\/\/)/.test(url)) fail(400, 'O áudio precisa ser um arquivo enviado pelo app ou um link https.');
    // Estilo obrigatório (o mesmo da lista do app): a música entra classificada no acervo dos artistas.
    const estilo = String(body.genre || '').trim();
    if (!ESTILOS_MUSICA.includes(estilo)) fail(400, 'Escolha o estilo da música (Sertanejo, Funk, Rock…) para ela entrar no lugar certo do acervo.', 'precisa_estilo');
    const id = newId('mu');
    // Álbum (opcional): músicas com o mesmo nome de álbum aparecem juntas na galeria do artista.
    const album = texto(body.album, 'o nome do álbum', 80);
    const albumCapa = album ? foto(body.albumCover, 'a capa do álbum') : null;
    const albumAno = album ? str(body.albumYear, 'o ano do álbum', { optional: true, max: 4 }) || null : null;
    if (albumAno && !/^(19|20)\d\d$/.test(albumAno)) fail(400, 'Ano do álbum inválido.');
    db.prepare('INSERT INTO tracks (id, artist_id, title, genre, price, url, cover, plays, sales, active, created_at, album, album_capa, album_ano, pagina_id) VALUES (?,?,?,?,?,?,?,0,0,1,?,?,?,?,?)').run(
      id, user.id, str(body.title, 'o nome da música', { min: 1, max: 90 }), estilo,
      money(body.artistValue ?? body.price, 'valor da música', { min: cfg.musicArtistMin ?? 0.5, max: 500 }), url, str(body.cover, 'a capa', { optional: true, max: 400 }) || null, now(),
      album, albumCapa, albumAno, pag.id
    );
    // Descrição (sobre a música, créditos) e letra: o "Ver letra" do player mostra as duas.
    const descricao = texto(body.descricao, 'a descrição', 1000);
    const letra = texto(body.letra, 'a letra', 8000);
    if (descricao || letra) db.prepare('UPDATE tracks SET descricao = ?, letra = ? WHERE id = ?').run(descricao, letra, id);
    // Mesmo álbum: a capa e o ano novos valem para todas as músicas dele.
    if (album && (albumCapa || albumAno)) db.prepare('UPDATE tracks SET album_capa = COALESCE(?, album_capa), album_ano = COALESCE(?, album_ano) WHERE artist_id = ? AND album = ?').run(albumCapa, albumAno, user.id, album);
    return view(db.prepare(`${SQL} WHERE t.id = ?`).get(id));
  }, { status: 201 });

  // O artista edita a descrição, a letra e a capa de uma música dele (já publicada).
  r.put('/tracks/:id', ({ params, body, user }) => {
    const t = db.prepare('SELECT * FROM tracks WHERE id = ?').get(String(params.id));
    if (!t || t.artist_id !== user.id) fail(404, 'Música não encontrada.');
    const b = body || {};
    const sets = [];
    const vals = [];
    if ('descricao' in b) (sets.push('descricao = ?'), vals.push(texto(b.descricao, 'a descrição', 1000)));
    if ('letra' in b) (sets.push('letra = ?'), vals.push(texto(b.letra, 'a letra', 8000)));
    if ('cover' in b) (sets.push('cover = ?'), vals.push(foto(b.cover, 'a capa')));
    if (sets.length) db.prepare(`UPDATE tracks SET ${sets.join(', ')} WHERE id = ?`).run(...vals, t.id);
    return view(db.prepare(`${SQL} WHERE t.id = ?`).get(t.id));
  });

  r.get('/tracks', ({ query }) => {
    const g = query.genre ? String(query.genre) : null;
    pacote.renovarTodos();
    // Pacote Turnê: as músicas do artista vêm primeiro na Galeria. Boostado agora: antes de todos.
    const boost = pacote.boostados();
    const lista = db.prepare(`${SQL} WHERE t.active = 1 ${g ? 'AND t.genre = ?' : ''} ORDER BY COALESCE((SELECT 1 FROM artista_pacotes ap WHERE ap.user_id = t.artist_id AND ap.pacote = 'turne' AND ap.status IN ('ativo','cancelado') AND ap.pago_ate > ?), 0) DESC, t.created_at DESC LIMIT 200`).all(now(), ...(g ? [g] : [])).map(view);
    return lista.map((t, i) => [t, i]).sort((a, b) => boost.has(b[0].artistId) - boost.has(a[0].artistId) || a[1] - b[1]).map(([t]) => (boost.has(t.artistId) ? { ...t, emAlta: true } : t));
  }, { auth: false });

  r.delete('/tracks/:id', ({ user, params }) => {
    const t = db.prepare('SELECT * FROM tracks WHERE id = ? AND artist_id = ?').get(params.id, user.id);
    if (!t) fail(404, 'Música não encontrada entre as suas.');
    db.prepare('UPDATE tracks SET active = 0 WHERE id = ?').run(t.id); // quem comprou continua com ela
    return { ok: true };
  });

  r.post('/tracks/:id/play', ({ params }) => {
    db.prepare('UPDATE tracks SET plays = plays + 1 WHERE id = ? AND active = 1').run(params.id);
    return { ok: true };
  }, { auth: false });

  // Comprar (o carrinho de músicas). Nada é comprado com um clique só: o app manda só o que o cliente confirmou.
  r.post('/tracks/comprar', ({ user, body }) => {
    const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(String))].slice(0, 50);
    if (!ids.length) fail(400, 'Nenhuma música no carrinho.');
    return tx(db, () => {
      const out = [];
      let total = 0;
      for (const id of ids) {
        const t = db.prepare(`${SQL} WHERE t.id = ?`).get(id);
        if (!t || !t.active) fail(404, 'Uma das músicas não está mais à venda.');
        if (t.artist_id === user.id) fail(400, 'Você não precisa comprar a sua própria música.');
        exigirParceiroDeTeste(db, t.artist_id);
        if (db.prepare('SELECT 1 FROM track_sales WHERE track_id = ? AND buyer_id = ?').get(id, user.id)) continue; // já é sua
        const fee = FEE();
        const ref = newId('ms');
        wallet.pay(user.id, t.price + fee, 'Músicas', `${t.title} · ${t.artist_name}`, ref);
        wallet.move(t.artist_id, 'saldo', t.price, 'Músicas', `Venda de "${t.title}" para ${user.name}`, ref);
        wallet.move('realys', 'saldo', fee, 'Taxa de música', `Download de "${t.title}"`, ref);
        fiscal.registrar({ origem: 'taxa_musica', ref, tomadorId: user.id, valorCents: fee });
        db.prepare('INSERT INTO track_sales (id, track_id, buyer_id, price, fee, created_at) VALUES (?,?,?,?,?,?)').run(ref, id, user.id, t.price, fee, now());
        db.prepare('UPDATE tracks SET sales = sales + 1 WHERE id = ?').run(id);
        hub.send(t.artist_id, 'music_sale', { title: t.title, buyer: user.name, value: toReais(t.price) });
        total += t.price + fee;
        out.push(id);
      }
      return { bought: out, total: toReais(total), wallet: { balance: toReais(wallet.get(user.id).balance), giftCredits: toReais(wallet.get(user.id).gift_credits) } };
    });
  });

  r.get('/tracks/minhas', ({ user }) => db.prepare('SELECT track_id FROM track_sales WHERE buyer_id = ?').all(user.id).map((x) => x.track_id));

  // Área do artista: minhas músicas e o que já vendi.
  r.get('/tracks/artista', ({ user }) => {
    const tracks = db.prepare(`${SQL} WHERE t.artist_id = ? ORDER BY t.created_at DESC`).all(user.id).map(view);
    const s = db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(s.price),0) AS v FROM track_sales s JOIN tracks t ON t.id = s.track_id WHERE t.artist_id = ?').get(user.id);
    return { tracks, sales: s.n, earned: toReais(s.v) };
  });

  // ---------- Galeria do artista ----------
  // Página do artista, aberta para todos: capa grande, foto, história, fotos, álbuns (com as músicas
  // para ouvir e comprar), as mais tocadas e os números. Músicas sem álbum ficam em "Singles".
  const paginaView = (u, p) => ({
    id: u.id,
    nome: (p && p.nome_artistico) || u.name,
    foto: (p && p.foto) || u.photo || null,
    capa: (p && p.capa) || null,
    historia: (p && p.historia) || null,
    cidade: (p && p.cidade) || null,
    desde: (p && p.desde) || null,
    fotos: p && p.fotos ? JSON.parse(p.fotos) : [],
    tipos: p && p.tipos ? JSON.parse(p.tipos) : [],
  });
  r.get('/artistas', () => {
    // Quem tem música à venda e quem montou a galeria (comediante, ator, mágico… sem música também).
    const rows = db.prepare(`SELECT u.id, u.name, u.photo,
        (SELECT COUNT(*) FROM tracks t WHERE t.artist_id = u.id AND t.active = 1) AS n,
        (SELECT COALESCE(SUM(plays),0) FROM tracks t WHERE t.artist_id = u.id AND t.active = 1) AS plays,
        COALESCE((SELECT MAX(created_at) FROM tracks t WHERE t.artist_id = u.id AND t.active = 1), (SELECT updated_at FROM artista_paginas p WHERE p.user_id = u.id)) AS ult
      FROM users u
      WHERE u.id IN (SELECT artist_id FROM tracks WHERE active = 1) OR u.id IN (SELECT user_id FROM artista_paginas)
      ORDER BY plays DESC, ult DESC LIMIT 60`).all();
    pacote.renovarTodos();
    const lista = rows.map((x) => {
      const p = db.prepare('SELECT * FROM artista_paginas WHERE user_id = ?').get(x.id);
      const capa = db.prepare('SELECT COALESCE(album_capa, cover) AS c FROM tracks WHERE artist_id = ? AND active = 1 AND COALESCE(album_capa, cover) IS NOT NULL ORDER BY created_at DESC LIMIT 1').get(x.id);
      const nivel = pacote.nivel(x.id);
      return { ...paginaView(x, p), musicas: x.n, plays: x.plays || 0, capaAlbum: capa ? capa.c : null, destaque: nivel > 0, _nivel: nivel };
    });
    // Boostado agora vem antes de todos; depois a Turnê; a ordem do resto não muda.
    const boost = pacote.boostados();
    const peso = (a) => (boost.has(a.id) ? 2 : a._nivel >= 2 ? 1 : 0);
    return lista.map((a, i) => [a, i]).sort((x, y) => peso(y[0]) - peso(x[0]) || x[1] - y[1]).map(([{ _nivel, ...a }]) => (boost.has(a.id) ? { ...a, emAlta: true } : a));
  }, { auth: false });

  // Artistas em destaque (pacote Destaque ou Turnê): a fila do topo das Músicas.
  r.get('/artistas/destaque', () => {
    pacote.renovarTodos();
    return db.prepare(`SELECT u.id, u.name, u.photo, ap.pacote FROM artista_pacotes ap JOIN users u ON u.id = ap.user_id WHERE ap.status IN ('ativo','cancelado') AND ap.pago_ate > ? AND u.status = 'ativo' ORDER BY CASE ap.pacote WHEN 'turne' THEN 0 ELSE 1 END, ap.desde`).all(now())
      .map((x) => ({ ...paginaView(x, db.prepare('SELECT * FROM artista_paginas WHERE user_id = ?').get(x.id)), destaque: true, pacote: x.pacote, emAlta: pacote.boostAgora(x.id) }))
      .map((a, i) => [a, i]).sort((x, y) => y[0].emAlta - x[0].emAlta || x[1] - y[1]).map(([a]) => a);
  }, { auth: false });

  // Pacote do artista: tabela, o meu, contratar e cancelar.
  // ── Músicas Premium (sem propaganda e músicas guardadas no celular) ──
  const premium = makeMusicaPremium({ db, wallet, fiscal });
  r.get('/musicas/premium', ({ user }) => premium.view(user.id));
  r.post('/musicas/premium/assinar', ({ user }) => premium.assinar(user.id));
  r.post('/musicas/premium/cancelar', ({ user }) => premium.cancelar(user.id));
  r.get('/artistas/pacotes', () => ({ pacotes: Object.entries(PACOTES_ARTISTA).map(([id, p]) => ({ id, nome: p.nome, valor: p.cents / 100, itens: p.itens, boostHoras: p.boostHoras })), aviso: 'Publicar e vender músicas é grátis. O pacote é só para divulgação.' }), { auth: false });
  r.get('/artistas/eu/pacote', ({ user }) => ({ pacote: pacote.view(pacote.renovar(user.id) || null) }));
  r.post('/artistas/eu/pacote', ({ user, body, roles }) => {
    exigirTrabalho(db, user, 'artista', roles, cfg);
    return { pacote: pacote.contratar(user.id, String((body || {}).pacote || '')) };
  });
  r.post('/artistas/eu/pacote/cancelar', ({ user }) => ({ pacote: pacote.cancelar(user.id) }));
  // Boost: o artista com pacote escolhe os horários de pico em que fica em 1º lugar.
  r.put('/artistas/eu/pacote/horarios', ({ user, body }) => ({ pacote: pacote.escolherHorarios(user.id, (body || {}).horas) }));
  // Anúncio do artista: a música, o trecho (até 30 s) e o botão (comprar ou ver a página).
  r.put('/artistas/eu/pacote/anuncio', ({ user, body }) => ({ pacote: pacote.configurarAnuncio(user.id, body || {}) }));
  // O anúncio da vez (o app chama no intervalo entre as músicas de quem ouve grátis).
  r.get('/artistas/anuncio', ({ query }) => {
    pacote.renovarTodos();
    // ?eu=<id da conta>: conta quem já viu (1 vez por dia cada artista) e o artista não vê o próprio.
    const eu = query.eu && db.prepare('SELECT id FROM users WHERE id = ?').get(String(query.eu).slice(0, 64));
    const p = pacote.anuncioDaVez(eu ? eu.id : null);
    if (!p) return { anuncio: null };
    const t =
      (p.anuncio_track && db.prepare(`${SQL} WHERE t.id = ? AND t.active = 1`).get(p.anuncio_track)) ||
      db.prepare(`${SQL} WHERE t.artist_id = ? AND t.active = 1 ORDER BY t.plays DESC, t.created_at DESC LIMIT 1`).get(p.user_id);
    if (!t) return { anuncio: null };
    const pg = db.prepare('SELECT * FROM artista_paginas WHERE user_id = ?').get(p.user_id);
    const u = db.prepare('SELECT id, name, photo FROM users WHERE id = ?').get(p.user_id);
    const a = paginaView(u, pg);
    return { anuncio: { artistaId: a.id, artista: t.artist_name || a.nome, foto: a.foto, faixa: view(t), inicio: p.anuncio_inicio || 0, duracao: ANUNCIO_MAX_SEG, cta: p.anuncio_cta || 'comprar' } };
  }, { auth: false });
  r.post('/artistas/anuncio/:id/clique', ({ params }) => {
    pacote.clique(String(params.id || '').slice(0, 64));
    return { ok: true };
  }, { auth: false });
  r.get('/artistas/:id', ({ params }) => {
    const u = db.prepare(`SELECT id, name, photo FROM users WHERE id = ? AND kind != 'sistema'`).get(String(params.id || '').slice(0, 64));
    if (!u) fail(404, 'Artista não encontrado.');
    const p = db.prepare('SELECT * FROM artista_paginas WHERE user_id = ?').get(u.id);
    const tracks = db.prepare(`${SQL} WHERE t.artist_id = ? AND t.active = 1 ORDER BY t.created_at ASC`).all(u.id).map(view);
    const grupos = new Map();
    for (const t of tracks) {
      const k = t.album || '';
      if (!grupos.has(k)) grupos.set(k, { nome: t.album || 'Singles', single: !t.album, capa: null, ano: null, musicas: [], criadoEm: t.createdAt });
      const g = grupos.get(k);
      g.capa = g.capa || t.albumCover || t.cover;
      g.ano = g.ano || t.albumYear;
      g.musicas.push(t);
      g.criadoEm = Math.max(g.criadoEm, t.createdAt);
    }
    const albuns = [...grupos.values()].sort((a, b) => b.criadoEm - a.criadoEm);
    const s = db.prepare('SELECT COUNT(*) AS n FROM track_sales s JOIN tracks t ON t.id = s.track_id WHERE t.artist_id = ?').get(u.id);
    return {
      ...paginaView(u, p),
      albuns,
      maisTocadas: [...tracks].sort((a, b) => b.plays - a.plays).slice(0, 5),
      numeros: { musicas: tracks.length, plays: tracks.reduce((n, t) => n + (t.plays || 0), 0), vendas: s.n },
    };
  }, { auth: false });
  // O artista edita a página dele (nome artístico, capa, foto, história, cidade, desde e até 12 fotos).
  r.put('/artistas/eu', ({ user, body, roles }) => {
    exigirTrabalho(db, user, 'artista', roles, cfg);
    const b = body || {};
    const fotos = (Array.isArray(b.fotos) ? b.fotos : []).slice(0, 13);
    if (fotos.length > 12) fail(400, 'Até 12 fotos na galeria.');
    fotos.forEach((f) => {
      if (typeof f !== 'string' || !MIDIA.test(f)) fail(400, 'Envie as fotos pelo app.');
    });
    // Tipo de artista: o que ele escreveu (o app completa com os tipos que conhece), até 3.
    const tipos = [...new Set((Array.isArray(b.tipos) ? b.tipos : []).map((t) => String(t || '').trim()).filter(Boolean))].slice(0, 4);
    if (tipos.length > 3) fail(400, 'Até 3 tipos de artista.');
    tipos.forEach((t) => texto(t, 'o tipo de artista', 30));
    const desde = str(b.desde, 'o ano de início', { optional: true, max: 4 }) || null;
    if (desde && !/^(19|20)\d\d$/.test(desde)) fail(400, 'Ano de início inválido.');
    db.prepare(`INSERT INTO artista_paginas (user_id, nome_artistico, capa, foto, historia, cidade, desde, fotos, updated_at, tipos) VALUES (?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET nome_artistico = excluded.nome_artistico, capa = excluded.capa, foto = excluded.foto, historia = excluded.historia, cidade = excluded.cidade, desde = excluded.desde, fotos = excluded.fotos, updated_at = excluded.updated_at, tipos = excluded.tipos`).run(
      user.id, texto(b.nomeArtistico, 'o nome artístico', 60), foto(b.capa, 'a capa'), foto(b.foto, 'a foto'), texto(b.historia, 'a história', 3000), texto(b.cidade, 'a cidade', 60), desde, JSON.stringify(fotos), now(), JSON.stringify(tipos)
    );
    const u = db.prepare('SELECT id, name, photo FROM users WHERE id = ?').get(user.id);
    return paginaView(u, db.prepare('SELECT * FROM artista_paginas WHERE user_id = ?').get(user.id));
  });
}
