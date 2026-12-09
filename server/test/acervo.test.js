// Acervo livre: músicas gratuitas e perfis dos artistas vêm do servidor, nunca estão à venda,
// e só o administrador adiciona (com licença aberta e link da fonte).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir, tok;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-acervo-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false, acervoBaixar: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const r = await fetch(base + '/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'pessoa', name: 'Ana Souza', doc: '52998224725', username: 'anasouza', email: 'ana@teste.com', password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO }) });
  tok = (await r.json()).accessToken;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
const call = async (method, path, body, token = tok) => {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${data.error}`);
  return data;
};

test('acervo livre vem do servidor, com perfil e biografia, e nada é vendido', async () => {
  const a = await call('GET', '/acervo', null, null);
  assert.ok(a.artistas.length >= 1);
  const km = a.artistas.find((x) => x.id === 'ac_kevin_macleod');
  assert.ok(km.historia && km.credito && km.licenca === 'CC BY 4.0');
  assert.equal(km.musicas, 2); // só eletrônica e rap
  assert.ok(a.faixas.every((f) => f.free && f.license));
  assert.ok(a.faixas.some((f) => f.id === 'mu3')); // o id antigo continua (playlists e curtidas)
  const p = await call('GET', '/acervo/artistas/ac_kevin_macleod', null, null);
  assert.equal(p.albuns[0].musicas.length, 2);
  assert.equal(p.numeros.vendas, null);
  await call('POST', '/acervo/faixas/mu3/play', null, null);
  assert.equal((await call('GET', '/acervo/artistas/ac_kevin_macleod', null, null)).maisTocadas[0].id, 'mu3');
  // Comprar uma faixa do acervo: não existe à venda.
  await assert.rejects(call('POST', '/tracks/comprar', { ids: ['mu3'] }), /404/);
  // Só o administrador adiciona ao acervo.
  await assert.rejects(call('POST', '/admin/acervo/artistas', { nome: 'X', licenca: 'CC BY 4.0', credito: 'X · CC BY' }), /403|401/);
  // Ligar de novo não duplica o acervo.
  app.db && (await import('../src/acervo.js')).makeAcervo({ db: app.db, cfg: { dataDir: dir } }).semear();
  assert.equal((await call('GET', '/acervo', null, null)).faixas.length, 2);
});

test('fontes livres: ccMixter (só CC BY/CC0) e Wikimedia (com biografia da Wikipédia), sem repetir', async () => {
  const { makeAcervo } = await import('../src/acervo.js');
  const { licencaAberta } = await import('../src/acervoFontes.js');
  assert.equal(licencaAberta('http://creativecommons.org/licenses/by/3.0/'), 'CC BY 3.0');
  assert.equal(licencaAberta('https://creativecommons.org/licenses/by-sa/4.0/'), 'CC BY-SA 4.0');
  assert.equal(licencaAberta('http://creativecommons.org/licenses/by-nc/3.0/'), null);
  assert.equal(licencaAberta('http://creativecommons.org/licenses/sampling+/1.0/'), null);
  assert.equal(licencaAberta('http://creativecommons.org/publicdomain/zero/1.0/'), 'CC0');
  assert.equal(licencaAberta('', 'Attribution Noncommercial (3.0)'), null);
  const cc = (id, lic, tags) => ({ upload_id: id, upload_name: `Faixa ${id}`, user_name: 'djteste', user_real_name: 'DJ Teste', license_url: lic, upload_tags: tags, file_page_url: `https://ccmixter.org/files/djteste/${id}`, files: [{ download_url: `https://ccmixter.org/content/djteste/f${id}.mp3`, file_format_info: { mime_type: 'audio/mpeg' } }] });
  const buscar = async (url) => {
    if (url.includes('ccmixter.org/api')) return url.includes('lic=by') && url.includes('tags=remix') ? [cc(1, 'http://creativecommons.org/licenses/by/3.0/', 'remix,electronic'), cc(2, 'http://creativecommons.org/licenses/by-nc/3.0/', 'remix')] : [];
    if (url.includes('commons.wikimedia.org')) return url.includes('Musopen') ? { query: { pages: { 9: { pageid: 9, title: 'File:Chopin Nocturne.ogg', imageinfo: [{ mime: 'audio/ogg', url: 'https://upload.wikimedia.org/x.ogg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Chopin_Nocturne.ogg', duration: 240, extmetadata: { Artist: { value: '<a href="x">Frédéric Chopin</a>' }, LicenseShortName: { value: 'Public domain' }, ObjectName: { value: 'Nocturne' } } }] } } } } : { query: { pages: {} } };
    if (url.includes('wikipedia.org/api/rest_v1')) return { type: 'standard', extract: 'Frédéric Chopin foi um compositor e pianista polonês do período romântico, um dos maiores do piano.', thumbnail: { source: 'https://upload.wikimedia.org/chopin.jpg' }, content_urls: { desktop: { page: 'https://pt.wikipedia.org/wiki/Chopin' } } };
    throw new Error('url inesperada ' + url);
  };
  const ac = makeAcervo({ db: app.db, cfg: { dataDir: dir, acervoMaxFaixas: 400 }, buscar });
  const r = await ac.importar({ fontes: ['ccmixter', 'commons'] });
  assert.equal(r.novas, 1, JSON.stringify(r)); // a "não comercial" e a clássica ficaram de fora
  const de2 = await ac.importar();
  assert.equal(de2.novas, 0); // não repete
  // As do ccMixter só aparecem depois da cópia guardada no Realyz (o celular não toca direto de lá).
  assert.ok(!(await call('GET', '/acervo', null, null)).artistas.some((a) => a.nome === 'DJ Teste'));
  app.db.prepare(`UPDATE acervo_faixas SET url = '/media/md_copia_teste' WHERE externo LIKE 'ccmixter:%'`).run();
  const lista = await call('GET', '/acervo', null, null);
  const dj = lista.artistas.find((a) => a.nome === 'DJ Teste');
  assert.ok(dj && dj.credito.includes('ccMixter') && dj.licenca === 'CC BY 3.0');
  const faixaDj = lista.faixas.find((f) => f.artistId === dj.id);
  assert.equal(faixaDj.genre, 'Eletrônica'); // remix de eletrônica é Eletrônica (Remix só sem outro estilo)
  assert.ok(faixaDj.source.includes('ccmixter.org/files'));
  // Clássica não entra no acervo (nem o artista aparece).
  assert.ok(!lista.artistas.some((a) => a.nome === 'Frédéric Chopin'));
  await assert.rejects(call('POST', '/tracks/comprar', { ids: [faixaDj.id] }), /404/);
});

test('cópias: uma por vez, se identificando; com 429 para aquele site e tenta depois', async () => {
  const { makeAcervo } = await import('../src/acervo.js');
  let pedidos = 0;
  let semNome = 0;
  const baixar = async (url, op) => {
    pedidos++;
    if (!op.headers || !/Realyz/.test(op.headers['User-Agent'])) semNome++;
    if (url.includes('picsum')) return new Response(Buffer.from('img'), { status: 200, headers: { 'content-type': 'image/jpeg' } });
    if (url.includes('incompetech')) return new Response('', { status: 429 });
    return new Response(Buffer.from('ID3audio'), { status: 200, headers: { 'content-type': 'audio/mpeg' } });
  };
  const ac = makeAcervo({ db: app.db, cfg: { dataDir: dir }, buscar: async () => [], baixar, pausaMs: 0 });
  const r = await ac.baixarCopias();
  assert.equal(semNome, 0);
  assert.deepEqual(r.esperando, ['incompetech.com']);
  // Depois do primeiro 429, não insistiu nas outras músicas do mesmo site.
  const incompetech = app.db.prepare(`SELECT COUNT(*) n FROM acervo_faixas WHERE url LIKE '%incompetech%'`).get().n;
  assert.equal(incompetech, 2);
  assert.ok(pedidos < 2 + 40, `pedidos ${pedidos}`);
  assert.ok(r.feitas > 0);
});

test('site que bloqueia o download (403 ou página no lugar do MP3) não apaga a música', async () => {
  const { makeAcervo } = await import('../src/acervo.js');
  const { estiloDe } = await import('../src/acervoFontes.js');
  assert.equal(estiloDe('trap gospel'), 'Gospel');
  assert.equal(estiloDe('sertanejo modao'), 'Sertanejo');
  assert.equal(estiloDe('dark_trap mafia'), 'Trap');
  assert.equal(estiloDe('remix,rock'), 'Rock');
  assert.equal(estiloDe('remix,mashup'), 'Remix');
  assert.equal(estiloDe('funky,remix'), 'Black music'); // funk americano
  assert.equal(estiloDe('baile_funk'), 'Funk');
  assert.equal(estiloDe('country,folk'), 'Country');
  assert.equal(estiloDe('hip_hop,beat'), 'Rap');
  assert.equal(estiloDe('ai_generated,pop'), 'IA');
  app.db.prepare(`UPDATE acervo_faixas SET url = 'https://incompetech.com/x.mp3', ativo = 1 WHERE id = 'mu3'`).run();
  app.db.prepare(`UPDATE acervo_faixas SET url = 'https://bloqueia.example/y.mp3', ativo = 1 WHERE id = 'mu6'`).run();
  const baixar = async (url) => {
    if (url.includes('incompetech')) return new Response('', { status: 403 });
    if (url.includes('bloqueia')) return new Response('<html>robô</html>', { status: 200, headers: { 'content-type': 'text/html' } });
    return new Response(Buffer.from('img'), { status: 200, headers: { 'content-type': 'image/jpeg' } });
  };
  const ac = makeAcervo({ db: app.db, cfg: { dataDir: dir }, buscar: async () => [], baixar, pausaMs: 0 });
  const r = await ac.baixarCopias();
  assert.ok(r.esperando.includes('incompetech.com') && r.esperando.includes('bloqueia.example'));
  const ativas = app.db.prepare(`SELECT COUNT(*) n FROM acervo_faixas WHERE id IN ('mu3', 'mu6') AND ativo = 1`).get().n;
  assert.equal(ativas, 2);
  assert.equal((await call('GET', '/acervo', null, null)).faixas.length >= 2, true);
});

test('ccMixter: site antigo que o fetch recusa vai pelo curl; MP3 como arquivo qualquer vira cópia', async () => {
  const { fetchOuCurl } = await import('../src/acervoFontes.js');
  // Conexão recusada no fetch: cai no curl (aqui, um endereço local que não existe → erro do curl, não trava).
  await assert.rejects(fetchOuCurl('https://127.0.0.1:1/x.mp3', { headers: {} }), /curl/);
  const { makeAcervo } = await import('../src/acervo.js');
  app.db.prepare(`UPDATE acervo_faixas SET url = 'https://ccmixter.org/content/dj/dj_-_x.mp3', ativo = 1 WHERE id = 'mu3'`).run();
  // Antes da cópia, a do ccMixter não aparece (o celular não toca direto de lá).
  assert.ok(!(await call('GET', '/acervo', null, null)).faixas.some((f) => f.id === 'mu3'));
  const mp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(2000)]);
  const baixar = async (url, op) => (url.includes('ccmixter') && op.headers.Referer === 'https://ccmixter.org/' ? new Response(mp3, { status: 200, headers: { 'content-type': 'application/octet-stream' } }) : new Response('', { status: 404 }));
  const ac = makeAcervo({ db: app.db, cfg: { dataDir: dir }, buscar: async () => [], baixar, pausaMs: 0 });
  await ac.baixarCopias();
  const f = (await call('GET', '/acervo', null, null)).faixas.find((x) => x.id === 'mu3');
  assert.ok(f && /^\/media\//.test(f.url));
});

test('reclassificar: as antigas pegam as tags no ccMixter e mudam de estilo; site fora não apaga nada', async () => {
  const { makeAcervo } = await import('../src/acervo.js');
  const art = app.db.prepare(`SELECT id FROM acervo_artistas LIMIT 1`).get().id;
  const ins = app.db.prepare(`INSERT INTO acervo_faixas (id, artista_id, titulo, genero, url, licenca, created_at, externo) VALUES (?,?,?,?,?,?,?,?)`);
  ins.run('af_r1', art, 'Velha 1', 'Remix', '/media/x1', 'CC BY 3.0', Date.now(), 'ccmixter:901');
  ins.run('af_r2', art, 'Velha 2', 'Sertanejo', '/media/x2', 'CC BY 3.0', Date.now(), 'ccmixter:902');
  ins.run('af_r3', art, 'Sumiu lá', 'Remix', '/media/x3', 'CC BY 3.0', Date.now(), 'ccmixter:903');
  const pedidos = [];
  const buscar = async (url) => {
    pedidos.push(url);
    assert.ok(url.includes('ids=901,902,903'));
    return [{ upload_id: 901, upload_tags: 'remix,trap' }, { upload_id: 902, upload_tags: 'country,guitar' }, { upload_id: 555, upload_tags: 'rock' }];
  };
  const ac = makeAcervo({ db: app.db, cfg: { dataDir: dir }, buscar, pausaMs: 0 });
  const r = await ac.reclassificar();
  assert.equal(r.mudaram, 2);
  const g = (id) => app.db.prepare('SELECT genero, tags FROM acervo_faixas WHERE id = ?').get(id);
  assert.equal(g('af_r1').genero, 'Trap');
  assert.equal(g('af_r2').genero, 'Country');
  assert.equal(g('af_r3').genero, 'Remix'); // não veio: fica como estava
  assert.equal(g('af_r3').tags, '');
  // Segunda rodada: não pede de novo ao ccMixter.
  await ac.reclassificar();
  assert.equal(pedidos.length, 1);
  // Site fora do ar: nada muda.
  ins.run('af_r4', art, 'Velha 4', 'Remix', '/media/x4', 'CC BY 3.0', Date.now(), 'ccmixter:904');
  const ac2 = makeAcervo({ db: app.db, cfg: { dataDir: dir }, buscar: async () => { throw new Error('fora'); }, pausaMs: 0 });
  const r2 = await ac2.reclassificar();
  assert.equal(r2.faltando, 1);
  assert.equal(g('af_r4').genero, 'Remix');
});
