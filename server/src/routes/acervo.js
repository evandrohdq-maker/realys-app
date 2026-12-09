// Acervo livre (músicas gratuitas de licença aberta e os perfis dos artistas). Aberto para todos,
// só para ouvir: nada aqui é vendido. O administrador adiciona artistas e faixas pelo painel.
import { fail, newId, now, str, oneOf } from '../http.js';
import { LICENCAS_ACERVO } from '../acervo.js';

export default function acervoRoutes(r, { db, acervo }) {
  const tiposDe = (t) => (t ? JSON.parse(t) : []);
  const artistaView = (a, n = null) => ({
    id: a.id, nome: a.nome, foto: a.foto || null, capa: a.capa || null, historia: a.bio || null, cidade: a.cidade || null, desde: a.desde || null,
    tipos: tiposDe(a.tipos), site: a.site || null, licenca: a.licenca, credito: a.credito, acervo: true, ...(n != null ? { musicas: n } : {}),
  });
  const faixaView = (f, a) => ({
    id: f.id, title: f.titulo, genre: f.genero || 'Outros', album: f.album || null, albumYear: f.album_ano || null, cover: f.capa || null, url: f.url,
    plays: f.plays || 0, license: f.licenca, description: f.descricao || null, source: f.fonte_url || null, artist: a ? a.nome : null, artistId: f.artista_id, free: true, createdAt: f.created_at,
  });
  const artistas = () => db.prepare('SELECT * FROM acervo_artistas WHERE ativo = 1 ORDER BY created_at').all();
  // Só aparece o que toca em todo celular e navegador: a cópia já guardada no Realyz (MP3/AAC) ou
  // um MP3 na fonte. OGG, FLAC e WAV esperam a conversão do servidor para aparecer.
  // O ccMixter tem um servidor tão antigo que o celular recusa a conexão (a música fica muda):
  // as de lá só aparecem depois que o Realyz guarda a cópia dela aqui.
  const TOCA = `(url LIKE '/media/%' OR ((lower(url) LIKE '%.mp3' OR lower(url) LIKE '%.mp3?%') AND url NOT LIKE '%ccmixter.org%'))`;

  r.get('/acervo', () => {
    const lista = artistas();
    const por = new Map(lista.map((a) => [a.id, a]));
    const faixas = db.prepare(`SELECT * FROM acervo_faixas WHERE ativo = 1 AND ${TOCA} ORDER BY created_at`).all().filter((f) => por.has(f.artista_id));
    const comFaixa = new Set(faixas.map((f) => f.artista_id));
    return {
      artistas: lista.filter((a) => comFaixa.has(a.id)).map((a) => artistaView(a, faixas.filter((f) => f.artista_id === a.id).length)),
      faixas: faixas.map((f) => faixaView(f, por.get(f.artista_id))),
    };
  }, { auth: false });

  // Página do artista do acervo, no mesmo formato da galeria dos artistas do Realyz.
  r.get('/acervo/artistas/:id', ({ params }) => {
    const a = db.prepare('SELECT * FROM acervo_artistas WHERE id = ? AND ativo = 1').get(String(params.id || '').slice(0, 64));
    if (!a) fail(404, 'Artista não encontrado no acervo.');
    const faixas = db.prepare(`SELECT * FROM acervo_faixas WHERE artista_id = ? AND ativo = 1 AND ${TOCA} ORDER BY created_at`).all(a.id).map((f) => faixaView(f, a));
    const grupos = new Map();
    for (const t of faixas) {
      const k = t.album || '';
      if (!grupos.has(k)) grupos.set(k, { nome: t.album || 'Singles', single: !t.album, capa: t.cover, ano: t.albumYear, musicas: [] });
      grupos.get(k).musicas.push(t);
    }
    return {
      ...artistaView(a),
      albuns: [...grupos.values()],
      maisTocadas: [...faixas].sort((x, y) => y.plays - x.plays).slice(0, 5),
      numeros: { musicas: faixas.length, plays: faixas.reduce((n, t) => n + t.plays, 0), vendas: null },
    };
  }, { auth: false });

  r.post('/acervo/faixas/:id/play', ({ params }) => {
    db.prepare('UPDATE acervo_faixas SET plays = plays + 1 WHERE id = ? AND ativo = 1').run(String(params.id || '').slice(0, 64));
    return { ok: true };
  }, { auth: false });

  // ---------- Painel do administrador ----------
  const MIDIA = /^\/media\/[\w.-]+$/;
  const midia = (v, nome, obrigatorio) => {
    const u = str(v, nome, { optional: !obrigatorio, max: 300 }) || null;
    if (u && !MIDIA.test(u)) fail(400, `Envie ${nome} pelo painel.`);
    return u;
  };
  const link = (v, nome, obrigatorio) => {
    const u = str(v, nome, { optional: !obrigatorio, max: 400 }) || null;
    if (u && !/^https:\/\//.test(u)) fail(400, `${nome} precisa ser um link https.`);
    return u;
  };
  r.post('/admin/acervo/artistas', ({ body }) => {
    const b = body || {};
    const id = b.id ? String(b.id).slice(0, 64) : newId('ac');
    const licenca = oneOf(b.licenca, 'a licença', LICENCAS_ACERVO);
    const tipos = (Array.isArray(b.tipos) ? b.tipos : []).slice(0, 3).map((t) => String(t).slice(0, 30));
    const desde = str(b.desde, 'o ano', { optional: true, max: 4 }) || null;
    db.prepare(`INSERT INTO acervo_artistas (id, nome, foto, capa, bio, cidade, desde, tipos, site, licenca, credito, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET nome = excluded.nome, foto = COALESCE(excluded.foto, foto), capa = COALESCE(excluded.capa, capa), bio = excluded.bio, cidade = excluded.cidade, desde = excluded.desde, tipos = excluded.tipos, site = excluded.site, licenca = excluded.licenca, credito = excluded.credito`).run(
      id, str(b.nome, 'o nome', { min: 1, max: 80 }), midia(b.foto, 'a foto'), midia(b.capa, 'a capa'), str(b.bio, 'a biografia', { optional: true, max: 4000 }) || null,
      str(b.cidade, 'a cidade', { optional: true, max: 60 }) || null, desde, JSON.stringify(tipos), link(b.site, 'O site'), licenca, str(b.credito, 'o crédito', { min: 3, max: 200 }), now()
    );
    return artistaView(db.prepare('SELECT * FROM acervo_artistas WHERE id = ?').get(id));
  }, { auth: 'admin', status: 201 });
  // Faixa nova: o arquivo enviado pelo painel, a licença (só as que permitem uso comercial) e o link da fonte.
  r.post('/admin/acervo/faixas', ({ body }) => {
    const b = body || {};
    const a = db.prepare('SELECT * FROM acervo_artistas WHERE id = ?').get(String(b.artistaId || ''));
    if (!a) fail(404, 'Cadastre o artista no acervo antes.');
    const id = newId('af');
    db.prepare(`INSERT INTO acervo_faixas (id, artista_id, titulo, genero, album, album_ano, capa, url, fonte_url, licenca, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
      id, a.id, str(b.titulo, 'o nome da música', { min: 1, max: 90 }), str(b.genero, 'o estilo', { optional: true, max: 30 }) || 'Outros',
      str(b.album, 'o álbum', { optional: true, max: 80 }) || null, str(b.albumAno, 'o ano', { optional: true, max: 4 }) || null,
      midia(b.capa, 'a capa'), midia(b.url, 'o áudio', true), link(b.fonteUrl, 'O link da fonte', true), oneOf(b.licenca || a.licenca, 'a licença', LICENCAS_ACERVO), now()
    );
    return faixaView(db.prepare('SELECT * FROM acervo_faixas WHERE id = ?').get(id), a);
  }, { auth: 'admin', status: 201 });
  r.delete('/admin/acervo/faixas/:id', ({ params }) => {
    db.prepare('UPDATE acervo_faixas SET ativo = 0 WHERE id = ?').run(params.id);
    return { ok: true };
  }, { auth: 'admin' });
  // Refazer o estilo das músicas do ccMixter pelas tags (Remix por último, Trap, Black music…).
  r.post('/admin/acervo/reclassificar', () => acervo.reclassificar(), { auth: 'admin' });
  // Guardar no servidor as cópias que ainda estão no site de origem.
  r.post('/admin/acervo/baixar', () => acervo.baixarCopias(), { auth: 'admin' });
  // Buscar agora nas fontes livres (ccMixter e Wikimedia Commons).
  r.post('/admin/acervo/importar', async ({ body }) => {
    const fontes = (Array.isArray(body && body.fontes) ? body.fontes : ['ccmixter']).filter((f) => ['ccmixter', 'commons'].includes(f));
    const r1 = await acervo.importar({ fontes });
    acervo.baixarCopias().catch(() => {});
    return r1;
  }, { auth: 'admin' });
}
