// Músicas de fora (Apple Music e YouTube): busca e sugestões, nunca à venda, com cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeMusicaExterna, daApple, doYoutube, ARTISTAS_DESTAQUE, RODIZIO, INDICACOES, indicacoesDaVez } from '../src/musicaExterna.js';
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
  const ext = makeMusicaExterna({ cfg: { youtubeApiKey: 'k' }, buscar, agora: () => 1000 }); // 1º rodízio: Jan
  const s = await ext.sugestoes(['Eletrônica']);
  assert.equal(s.apple[0].artist, 'Jan Blomqvist');
  assert.ok(!s.apple.some((t) => t.artist === 'Outro'));
  assert.equal(s.youtube.filter((t) => !t.indicada)[0].videoId, 'janBlom1234');
  assert.equal(s.apple[0].estilo, 'Eletrônica');
});

test('destaques revezam a cada 2 h; novidades (lançadas há pouco) vêm logo depois', async () => {
  const pedidos = [];
  const hoje = new Date(Date.UTC(2026, 11, 10)).getTime();
  const buscar = async (u) => {
    if (u.includes('googleapis')) return { items: [] };
    const termo = decodeURIComponent(/term=([^&]+)/.exec(u)[1]);
    pedidos.push(termo);
    if (termo === 'Henrique e Juliano') return { results: [{ ...songApple(701, 'Liberdade'), artistName: 'Henrique & Juliano' }] };
    return { results: [{ ...songApple(1, 'Velha'), releaseDate: '2019-01-01T00:00:00Z' }, { ...songApple(2, 'Nova'), releaseDate: '2026-11-20T00:00:00Z' }] };
  };
  const vez = (n) => makeMusicaExterna({ cfg: {}, buscar, agora: () => hoje - (hoje % RODIZIO) + n * RODIZIO + 1 });
  // Sertanejo tem 4 destaques: rodízios seguidos pedem artistas diferentes.
  const nomes = new Set();
  for (let n = 0; n < 4; n++) {
    pedidos.length = 0;
    await vez(n).sugestoes(['Sertanejo']);
    nomes.add(pedidos.find((t) => ARTISTAS_DESTAQUE.Sertanejo.includes(t)));
  }
  assert.equal(nomes.size, 4);
  // No rodízio do "Henrique e Juliano" (a loja escreve com &), as músicas deles entram primeiro.
  const i = ARTISTAS_DESTAQUE.Sertanejo.indexOf('Henrique e Juliano');
  const base = Math.floor(hoje / RODIZIO);
  const n = (((i - base) % 4) + 4) % 4;
  const s = await vez(n).sugestoes(['Sertanejo']);
  assert.equal(s.apple[0].artist, 'Henrique & Juliano');
  assert.ok(s.apple[0].destaque);
  assert.equal(s.apple[1].title, 'Nova');
  assert.ok(s.apple[1].novo);
});

test('parada das mais tocadas: artista em alta vira destaque do estilo e a música entra com selo', async () => {
  const hoje = new Date(Date.UTC(2026, 11, 10)).getTime();
  const buscar = async (u) => {
    if (u.includes('googleapis')) return { items: [] };
    if (u.includes('most-played')) return { feed: { results: [{ id: '501' }, { id: '502' }] } };
    if (u.includes('/lookup')) return { results: [
      { ...songApple(501, 'Hit do Momento'), artistName: 'DJ Em Alta', primaryGenreName: 'Dance', releaseDate: '2026-12-01T00:00:00Z' },
      { ...songApple(502, 'Modão'), artistName: 'Dupla Nova', primaryGenreName: 'Sertanejo', releaseDate: '2025-01-01T00:00:00Z' },
    ] };
    const termo = decodeURIComponent(/term=([^&]+)/.exec(u)[1]);
    if (termo === 'DJ Em Alta') return { results: [{ ...songApple(601, 'Outra dele'), artistName: 'DJ Em Alta' }] };
    return { results: [songApple(1)] };
  };
  // vez par: o 1º da lista do estilo (o artista da parada vem antes dos fixos).
  const ext = makeMusicaExterna({ cfg: {}, buscar, agora: () => hoje - (hoje % (2 * RODIZIO)) + 1 });
  // A parada vem por trás (não segura as sugestões): a 1ª resposta sai sem ela, a seguinte já com ela.
  await ext.sugestoes(['Eletrônica']);
  await new Promise((ok) => setTimeout(ok, 20));
  const s = await ext.sugestoes(['Eletrônica']);
  assert.equal(s.apple[0].artist, 'DJ Em Alta');
  assert.ok(s.apple[0].destaque);
  const hit = s.apple.find((t) => t.title === 'Hit do Momento');
  assert.ok(hit && hit.novo);
  assert.ok(!s.apple.some((t) => t.title === 'Modão'), 'música de outro estilo não entra');
});

test('indicação do Realyz (Monolink - Father Ocean) vem primeiro para todos, música e clipe', async () => {
  const buscar = async (u) => {
    if (u.includes('googleapis')) return { items: [videoYt(u.includes('Monolink') ? 'monoFather1' : 'outro123456')] };
    const termo = decodeURIComponent(/term=([^&]+)/.exec(u)[1]);
    if (termo === 'Monolink Father Ocean') return { results: [{ ...songApple(801, 'Father Ocean (Ben Böhmer Remix)'), artistName: 'Monolink & Ben Böhmer' }, { ...songApple(802, 'Outra'), artistName: 'Fulano' }] };
    return { results: [songApple(1)] };
  };
  // No rodízio 0 a lista começa pela Monolink.
  const ext = makeMusicaExterna({ cfg: { youtubeApiKey: 'k' }, buscar, agora: () => 5 * 60000 });
  const s = await ext.sugestoes(['Funk']);
  assert.equal(s.apple[0].id, 'apple:801');
  assert.ok(s.apple[0].indicada);
  assert.equal(s.youtube[0].videoId, 'monoFather1');
});

test('fonte lenta não segura as sugestões; YouTube sem cota (403) para de ser chamado', async () => {
  let ytPedidos = 0;
  const buscar = async (u) => {
    if (u.includes('googleapis')) {
      ytPedidos++;
      throw new Error('HTTP 403 em www.googleapis.com');
    }
    if (u.includes('most-played')) return new Promise(() => {}); // a parada nunca responde
    return { results: [songApple(1)] };
  };
  const ext = makeMusicaExterna({ cfg: { youtubeApiKey: 'k' }, buscar });
  const ini = Date.now();
  const s = await ext.sugestoes(['Funk']);
  assert.ok(Date.now() - ini < 3000, 'não espera a parada');
  assert.ok(s.apple.length > 0);
  const antes = ytPedidos;
  await ext.sugestoes(['Sertanejo']);
  assert.equal(ytPedidos, antes, 'depois do 403, o YouTube não é mais chamado até a cota voltar');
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

test('cota do YouTube: sugestões param na metade, a busca continua; aviso quando acaba', async () => {
  let yt = 0;
  const buscar = async (u) => {
    if (u.includes('googleapis')) return (yt++, { items: [videoYt('vid' + String(yt).padStart(8, '0'))] });
    return { results: [songApple(1)] };
  };
  // Cota pequena (4 buscas): as sugestões só podem gastar 2.
  const ext = makeMusicaExterna({ cfg: { youtubeApiKey: 'k', youtubeCotaDia: 400 }, buscar, agora: () => 1000 });
  await ext.sugestoes(['Funk', 'Pop', 'Rock']);
  assert.ok(yt <= 2, `sugestões gastaram ${yt} buscas`);
  const a = await ext.buscar('termo um');
  assert.equal(a.youtube.length, 1, 'a busca da pessoa ainda acha clipe');
  await ext.buscar('termo dois');
  const c = await ext.buscar('termo tres');
  assert.equal(c.youtube.length, 0);
  assert.equal(c.youtubeSemCota, true, 'o app fica sabendo que a cota acabou');
  // O que já foi buscado continua aparecendo, mesmo sem cota.
  assert.equal((await ext.buscar('termo um')).youtube.length, 1);
});

test('cache do YouTube fica no arquivo: reiniciar o servidor não gasta a cota de novo', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ytcache-'));
  try {
    let yt = 0;
    const buscar = async (u) => (u.includes('googleapis') ? (yt++, { items: [videoYt('vid1234567a')] }) : { results: [] });
    const um = makeMusicaExterna({ cfg: { youtubeApiKey: 'k', dataDir: dir }, buscar });
    await um.buscar('mc teste');
    assert.equal(yt, 1);
    await new Promise((ok) => setTimeout(ok, 3300)); // salva no arquivo uns segundos depois
    const dois = makeMusicaExterna({ cfg: { youtubeApiKey: 'k', dataDir: dir }, buscar });
    const r = await dois.buscar('mc teste');
    assert.equal(r.youtube.length, 1);
    assert.equal(yt, 1, 'veio do arquivo, sem pedir ao YouTube');
    assert.equal(dois.cotaYoutube().usados, 100, 'o gasto do dia também foi lembrado');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('mais clipes: mesmo artista e mesmo estilo intercalados, sem os que já tocaram', async () => {
  const buscar = async (u) => {
    if (!u.includes('googleapis')) return { results: [] };
    const q = decodeURIComponent(u.match(/[?&]q=([^&]+)/)[1]);
    const base = q === 'dj teste' ? 'art' : 'est';
    return { items: [1, 2, 3, 4].map((n) => videoYt(`${base}${n}5678901`.slice(0, 11))) };
  };
  const ext = makeMusicaExterna({ cfg: { youtubeApiKey: 'k' }, buscar });
  const r = await ext.maisClipes({ artista: 'DJ Teste', estilo: 'Pop', excluir: ['art15678901'] });
  const ids = r.youtube.map((t) => t.videoId);
  assert.ok(!ids.includes('art15678901'), 'o que já tocou não volta');
  // O 1º do artista já tocou: começa pelo estilo e depois vai alternando.
  assert.deepEqual(ids.slice(0, 4).map((x) => x.slice(0, 3)), ['est', 'art', 'est', 'art'], 'intercala artista e estilo');
  assert.equal(new Set(ids).size, ids.length, 'sem repetidos');
  assert.ok(r.youtube.every((t) => t.estilo === 'Pop'));
});

test('indicações do Realyz revezam: a cada rodízio outras, sem ficar sempre as mesmas', () => {
  const a = indicacoesDaVez(0).map((m) => m.title);
  const b = indicacoesDaVez(1).map((m) => m.title);
  assert.equal(a.length, 3);
  assert.equal(new Set(a).size, 3, 'sem repetir dentro da vez');
  assert.ok(!a.some((t) => b.includes(t)), 'o rodízio seguinte traz outras');
  // Em algumas voltas, todas as da lista aparecem.
  const vistas = new Set();
  for (let v = 0; v < INDICACOES.length; v++) indicacoesDaVez(v).forEach((m) => vistas.add(m.title));
  assert.equal(vistas.size, INDICACOES.length);
});
