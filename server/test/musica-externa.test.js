// Músicas de fora (Apple Music e YouTube): busca e sugestões, nunca à venda, com cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeMusicaExterna, daApple, doYoutube } from '../src/musicaExterna.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

const songApple = (id, nome = 'Música ' + id) => ({ kind: 'song', trackId: id, trackName: nome, artistName: 'MC Teste', collectionName: 'Álbum', primaryGenreName: 'Funk', artworkUrl100: 'https://is1.mzstatic.com/x/100x100bb.jpg', previewUrl: `https://audio-ssl.itunes.apple.com/p${id}.m4a`, trackViewUrl: `https://music.apple.com/br/album/x?i=${id}` });
const videoYt = (id) => ({ id: { videoId: id }, snippet: { title: 'Clipe &amp; oficial', channelTitle: 'Canal', thumbnails: { high: { url: 'https://i.ytimg.com/vi/x/hq.jpg' } } } });

test('Apple: só entra música com prévia e link da loja; capa maior', () => {
  const t = daApple(songApple(10));
  assert.equal(t.id, 'apple:10');
  assert.equal(t.cover, 'https://is1.mzstatic.com/x/300x300bb.jpg');
  assert.ok(t.preview && t.link);
  assert.equal(t.price, undefined); // nada de preço: não é vendida
  assert.equal(daApple({ ...songApple(11), previewUrl: null }), null);
  assert.equal(daApple({ ...songApple(12), kind: 'music-video' }), null);
});

test('YouTube: só o id do vídeo e o link; título sem código HTML', () => {
  const v = doYoutube(videoYt('abcDEF12345'));
  assert.equal(v.videoId, 'abcDEF12345');
  assert.equal(v.title, 'Clipe & oficial');
  assert.equal(doYoutube({ id: { videoId: '<script>' }, snippet: {} }), null);
});

test('busca: Apple sem chave; YouTube só com a chave; a mesma busca usa o cache', async () => {
  const urls = [];
  const buscar = async (u) => {
    urls.push(u);
    if (u.includes('itunes.apple.com')) return { results: [songApple(1), songApple(2)] };
    return { items: [videoYt('vid1234567a')] };
  };
  const sem = makeMusicaExterna({ buscar });
  const r1 = await sem.buscar('Funk');
  assert.equal(r1.apple.length, 2);
  assert.deepEqual(r1.youtube, []);
  assert.equal(r1.youtubeLigado, false);
  await sem.buscar('funk ');
  assert.equal(urls.length, 1); // segunda vez veio do cache
  assert.deepEqual((await sem.buscar('a')).apple, []); // curto demais: nem busca

  const com = makeMusicaExterna({ cfg: { youtubeApiKey: 'k' }, buscar });
  const r2 = await com.buscar('trap');
  assert.equal(r2.youtube[0].videoId, 'vid1234567a');
  assert.ok(urls.some((u) => u.includes('videoEmbeddable=true') && u.includes('key=k')));
  // Enquanto digita: só a Apple (não gasta a cota do YouTube).
  const antes = urls.filter((u) => u.includes('googleapis')).length;
  const r3 = await com.buscar('alok', { comYoutube: false });
  assert.deepEqual(r3.youtube, []);
  assert.equal(urls.filter((u) => u.includes('googleapis')).length, antes);
});

test('uma fonte fora do ar não derruba a outra', async () => {
  const ext = makeMusicaExterna({ cfg: { youtubeApiKey: 'k' }, buscar: async (u) => { if (u.includes('googleapis')) throw new Error('cota'); return { results: [songApple(5)] }; } });
  const r = await ext.buscar('pagode');
  assert.equal(r.apple.length, 1);
  assert.deepEqual(r.youtube, []);
});

test('sugestões: pelos estilos do cliente, misturadas, sem repetir; sem gosto ainda, estilos padrão', async () => {
  const buscar = async (u) => {
    const termo = decodeURIComponent(/term=([^&]+)/.exec(u)[1]);
    return { results: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => songApple(`${termo.replace(/\W/g, "")}${i}`, `${termo} ${i}`)) };
  };
  const ext = makeMusicaExterna({ buscar });
  const s = await ext.sugestoes(['Funk', 'Trap', 'Desconhecido']);
  assert.deepEqual(s.estilos, ['Funk', 'Trap']);
  assert.equal(s.apple.length, 15);
  assert.equal(s.apple[0].estilo, 'Funk');
  assert.equal(s.apple[1].estilo, 'Trap');
  assert.equal(new Set(s.apple.map((t) => t.id)).size, s.apple.length);
  assert.deepEqual((await ext.sugestoes([])).estilos, ['Funk', 'Sertanejo', 'Pop']);
});

test('sugestões de Eletrônica: Jan Blomqvist entra primeiro, só músicas dele', async () => {
  const buscar = async (u) => {
    if (u.includes('googleapis')) return { items: [videoYt(u.includes('Jan') ? 'janBlom1234' : 'outro123456')] };
    const termo = decodeURIComponent(/term=([^&]+)/.exec(u)[1]);
    if (termo === 'Jan Blomqvist') return { results: [{ ...songApple(901, 'Time Again'), artistName: 'Jan Blomqvist' }, { ...songApple(902, 'Cover'), artistName: 'Outro' }] };
    return { results: [1, 2, 3].map((i) => songApple(`e${i}`)) };
  };
  const ext = makeMusicaExterna({ cfg: { youtubeApiKey: 'k' }, buscar });
  const s = await ext.sugestoes(['Eletrônica']);
  assert.equal(s.apple[0].artist, 'Jan Blomqvist');
  assert.ok(!s.apple.some((t) => t.artist === 'Outro'));
  assert.equal(s.youtube[0].videoId, 'janBlom1234');
  assert.equal(s.apple[0].estilo, 'Eletrônica');
});

test('rotas: precisam de login', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'realys-ext-'));
  const app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', acervoBaixar: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  try {
    assert.equal((await fetch(base + '/musica-externa/buscar?q=funk')).status, 401);
    assert.equal((await fetch(base + '/musica-externa/sugestoes?estilos=Funk')).status, 401);
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
