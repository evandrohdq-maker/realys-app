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
  assert.equal(km.musicas, 12);
  assert.ok(a.faixas.every((f) => f.free && f.license));
  assert.ok(a.faixas.some((f) => f.id === 'mu1')); // o id antigo continua (playlists e curtidas)
  const p = await call('GET', '/acervo/artistas/ac_kevin_macleod', null, null);
  assert.equal(p.albuns[0].musicas.length, 12);
  assert.equal(p.numeros.vendas, null);
  await call('POST', '/acervo/faixas/mu1/play', null, null);
  assert.equal((await call('GET', '/acervo/artistas/ac_kevin_macleod', null, null)).maisTocadas[0].id, 'mu1');
  // Comprar uma faixa do acervo: não existe à venda.
  await assert.rejects(call('POST', '/tracks/comprar', { ids: ['mu1'] }), /404/);
  // Só o administrador adiciona ao acervo.
  await assert.rejects(call('POST', '/admin/acervo/artistas', { nome: 'X', licenca: 'CC BY 4.0', credito: 'X · CC BY' }), /403|401/);
  // Ligar de novo não duplica o acervo.
  app.db && (await import('../src/acervo.js')).makeAcervo({ db: app.db, cfg: { dataDir: dir } }).semear();
  assert.equal((await call('GET', '/acervo', null, null)).faixas.length, 12);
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
    if (url.includes('ccmixter.org/api')) return url.includes('lic=by') && url.includes('tags=instrumental') ? [cc(1, 'http://creativecommons.org/licenses/by/3.0/', 'remix,electronic'), cc(2, 'http://creativecommons.org/licenses/by-nc/3.0/', 'remix')] : [];
    if (url.includes('commons.wikimedia.org')) return url.includes('Musopen') ? { query: { pages: { 9: { pageid: 9, title: 'File:Chopin Nocturne.ogg', imageinfo: [{ mime: 'audio/ogg', url: 'https://upload.wikimedia.org/x.ogg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Chopin_Nocturne.ogg', duration: 240, extmetadata: { Artist: { value: '<a href="x">Frédéric Chopin</a>' }, LicenseShortName: { value: 'Public domain' }, ObjectName: { value: 'Nocturne' } } }] } } } } : { query: { pages: {} } };
    if (url.includes('wikipedia.org/api/rest_v1')) return { type: 'standard', extract: 'Frédéric Chopin foi um compositor e pianista polonês do período romântico, um dos maiores do piano.', thumbnail: { source: 'https://upload.wikimedia.org/chopin.jpg' }, content_urls: { desktop: { page: 'https://pt.wikipedia.org/wiki/Chopin' } } };
    throw new Error('url inesperada ' + url);
  };
  const ac = makeAcervo({ db: app.db, cfg: { dataDir: dir, acervoMaxFaixas: 400 }, buscar });
  const r = await ac.importar();
  assert.equal(r.novas, 2, JSON.stringify(r)); // a "não comercial" ficou de fora
  const de2 = await ac.importar();
  assert.equal(de2.novas, 0); // não repete
  const lista = await call('GET', '/acervo', null, null);
  const dj = lista.artistas.find((a) => a.nome === 'DJ Teste');
  assert.ok(dj && dj.credito.includes('ccMixter') && dj.licenca === 'CC BY 3.0');
  const faixaDj = lista.faixas.find((f) => f.artistId === dj.id);
  assert.equal(faixaDj.genre, 'Remix');
  assert.ok(faixaDj.source.includes('ccmixter.org/files'));
  const chopin = lista.artistas.find((a) => a.nome === 'Frédéric Chopin');
  assert.ok(chopin.historia.includes('compositor') && chopin.historia.includes('Wikipédia'));
  assert.equal(lista.faixas.find((f) => f.artistId === chopin.id).genre, 'Clássica');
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
  assert.equal(incompetech, 12);
  assert.ok(pedidos < 12 + 40, `pedidos ${pedidos}`);
  assert.ok(r.feitas > 0);
});
