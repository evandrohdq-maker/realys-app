// Lives: feed ao vivo (comentários, curtidas, presentes e quem está assistindo), que a telinha
// por cima do jogo lê com o Realyz minimizado.
//   npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

let app, base, dir;
const S = {};

async function api(method, path, { who, body } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${S[who].token}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  const t = await res.text();
  let data;
  try {
    data = JSON.parse(t);
  } catch (e) {
    data = t;
  }
  return { status: res.status, data };
}
const signup = (who, doc, username) =>
  api('POST', '/auth/signup', { body: { kind: 'pessoa', name: who, doc, username, email: `${username}@realys.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22' } }).then((r) => {
    assert.ok(r.status < 300, JSON.stringify(r.data));
    S[who] = { token: r.data.accessToken, id: r.data.user.id };
  });

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-feed-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'x', videoUrl: 'https://video.teste', videoSecret: 'segredo' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await signup('Gamer', '52998224725', 'gamer');
  await signup('Fã', '11144477735', 'fanzoca');
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('feed da live: comentários, curtidas e quem assiste chegam ao streamer', async () => {
  const live = (await api('POST', '/lives', { who: 'Gamer', body: { title: 'MOBA ranqueada', cat: 'gamers', source: 'tela' } })).data;
  assert.equal(live.source, 'tela');

  // O streamer lendo o feed não conta como espectador.
  let f = (await api('GET', `/lives/${live.id}/feed`, { who: 'Gamer' })).data;
  assert.equal(f.viewers, 0);
  assert.equal(f.items.length, 0);

  // O fã abre o feed: passa a contar como espectador.
  await api('GET', `/lives/${live.id}/feed`, { who: 'Fã' });
  const c = await api('POST', `/lives/${live.id}/comments`, { who: 'Fã', body: { text: 'Bora, joga muito!' } });
  assert.equal(c.status, 201, JSON.stringify(c.data));
  assert.equal((await api('POST', `/lives/${live.id}/likes`, { who: 'Fã', body: { n: 7 } })).data.likes, 7);

  f = (await api('GET', `/lives/${live.id}/feed?since=0`, { who: 'Gamer' })).data;
  assert.equal(f.viewers, 1);
  assert.equal(f.likes, 7);
  assert.equal(f.items[0].kind, 'comment');
  assert.equal(f.items[0].text, 'Bora, joga muito!');
  assert.equal(f.items[1].kind, 'like');

  // Só o que é novo depois do último seq.
  const seq = f.seq;
  assert.equal((await api('GET', `/lives/${live.id}/feed?since=${seq}`, { who: 'Gamer' })).data.items.length, 0);

  // Um comentário por segundo; texto proibido é barrado.
  assert.equal((await api('POST', `/lives/${live.id}/comments`, { who: 'Fã', body: { text: 'de novo' } })).status, 429);
  await new Promise((r) => setTimeout(r, 1100));
  assert.equal((await api('POST', `/lives/${live.id}/comments`, { who: 'Fã', body: { text: 'manda nudes' } })).status, 400);

  // Reações (emoji/figurinha) e curtida no comentário: chegam no feed para todos.
  assert.equal((await api('POST', `/lives/${live.id}/reacoes`, { who: 'Fã', body: { valor: '🔥' } })).status, 201);
  assert.equal((await api('POST', `/lives/${live.id}/reacoes`, { who: 'Fã', body: { valor: 'qualquer' } })).status, 400);
  const cSeq = f.items[0].seq;
  assert.equal((await api('POST', `/lives/${live.id}/comments/${cSeq}/curtir`, { who: 'Gamer' })).data.curtidas, 1);
  assert.equal((await api('POST', `/lives/${live.id}/comments/${cSeq}/curtir`, { who: 'Gamer' })).data.curtidas, 1); // uma por pessoa
  const f2 = (await api('GET', `/lives/${live.id}/feed?since=${seq}`, { who: 'Gamer' })).data;
  assert.ok(f2.items.some((i) => i.kind === 'reacao' && i.valor === '🔥'));
  assert.ok(f2.items.some((i) => i.kind === 'curtida_coment' && i.alvo === cSeq && i.streamer));

  // Encerrou: comentar não dá mais e o feed diz que acabou.
  await api('POST', `/lives/${live.id}/end`, { who: 'Gamer' });
  assert.equal((await api('POST', `/lives/${live.id}/comments`, { who: 'Fã', body: { text: 'tchau' } })).status, 404);
  assert.equal((await api('GET', `/lives/${live.id}/feed`, { who: 'Fã' })).data.status, 'encerrada');
});

test('live com segmento escrito por quem transmite (radialista no Entretenimento)', async () => {
  const live = (await api('POST', '/lives', { who: 'Gamer', body: { title: 'Programa da tarde', cat: 'entretenimento', segmento: 'Radialista' } })).data;
  assert.equal(live.cat, 'entretenimento');
  assert.equal(live.segmento, 'Radialista');
  const lista = (await api('GET', '/lives?cat=entretenimento', { who: 'Fã' })).data;
  assert.ok(lista.some((l) => l.id === live.id && l.segmento === 'Radialista'));
});

test('sinal de vida de quem transmite: só o dono manda e a live encerrada responde o status', async () => {
  const live = (await api('POST', '/lives', { who: 'Gamer', body: { title: 'Teste do sinal', cat: 'gamers' } })).data;
  assert.equal((await api('POST', `/lives/${live.id}/ping`, { who: 'Gamer' })).data.status, 'ao_vivo');
  assert.equal((await api('POST', `/lives/${live.id}/ping`, { who: 'Fã' })).status, 404);
  await api('POST', `/lives/${live.id}/end`, { who: 'Gamer' });
  assert.equal((await api('POST', `/lives/${live.id}/ping`, { who: 'Gamer' })).data.status, 'encerrada');
});

test('live de console: link do YouTube ou da Twitch vira o player da live', async () => {
  const { linkDoConsole } = await import('../src/routes/lives.js');
  assert.deepEqual(linkDoConsole('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), { tipo: 'youtube', id: 'dQw4w9WgXcQ' });
  assert.deepEqual(linkDoConsole('youtu.be/dQw4w9WgXcQ?si=abc'), { tipo: 'youtube', id: 'dQw4w9WgXcQ' });
  assert.deepEqual(linkDoConsole('https://youtube.com/live/dQw4w9WgXcQ?feature=share'), { tipo: 'youtube', id: 'dQw4w9WgXcQ' });
  assert.deepEqual(linkDoConsole('https://m.twitch.tv/Gaules'), { tipo: 'twitch', id: 'gaules' });
  assert.equal(linkDoConsole('https://evil.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(linkDoConsole('javascript:alert(1)'), null);
});
