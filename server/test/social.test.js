// Posts entre contas reais: o amigo vê no feed, curte e comenta; o autor é avisado.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
const avisos = [];
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-soc-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false }));
  const send = app.hub.send.bind(app.hub);
  app.hub.send = (u, type, data) => (avisos.push({ u, type, data }), send(u, type, data));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
async function call(method, path, token, body) {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${data.error}`);
  return data;
}
const pessoa = (name, doc, username) => call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });

test('post do amigo: aparece no feed e no perfil, curtir e comentar', async () => {
  const eva = await pessoa('Evandro Q', '52998224725', 'evandrohq');
  const edu = await pessoa('Eduardo H', '11144477735', 'eduardo_ph');
  await call('POST', `/friends/${edu.user.id}`, eva.accessToken);
  await call('POST', `/friends/${eva.user.id}`, edu.accessToken);
  const p = await call('POST', '/posts', edu.accessToken, { text: 'Churrasco no domingo!', visibility: 'amigos' });
  const st = await call('POST', '/posts', edu.accessToken, { kind: 'story', text: 'Bom dia' });
  const feed = await call('GET', '/feed', eva.accessToken);
  assert.equal(feed[0].id, p.id);
  assert.equal(feed[0].likes, 0);
  const stories = await call('GET', '/stories', eva.accessToken);
  assert.equal(stories[0].items[0].id, st.id);
  // Quem viu o registro: conta uma vez por pessoa; o dono vê a lista; ver o próprio não conta.
  await call('POST', `/stories/${st.id}/visto`, eva.accessToken);
  await call('POST', `/stories/${st.id}/visto`, eva.accessToken);
  await call('POST', `/stories/${st.id}/visto`, edu.accessToken);
  const vistos = await call('GET', `/stories/${st.id}/vistos`, edu.accessToken);
  assert.equal(vistos.total, 1);
  assert.equal(vistos.pessoas[0].name, 'Evandro Q');
  const meus = await call('GET', '/stories', edu.accessToken);
  assert.equal(meus.find((g) => g.author.id === edu.user.id).items[0].views, 1);
  const naoDono = await fetch(base + `/stories/${st.id}/vistos`, { headers: { Authorization: `Bearer ${eva.accessToken}` } });
  assert.equal(naoDono.status, 404);

  assert.deepEqual((({ liked, likes }) => ({ liked, likes }))(await call('POST', `/posts/${p.id}/curtir`, eva.accessToken)), { liked: true, likes: 1 });
  const c = await call('POST', `/posts/${p.id}/comentarios`, eva.accessToken, { text: 'Tô dentro!' });
  assert.equal(c.author.name, 'Evandro Q');
  assert.ok(avisos.some((a) => a.u === edu.user.id && a.type === 'comentario'));
  const [f2] = await call('GET', '/feed', eva.accessToken);
  assert.equal(f2.liked, true);
  assert.equal(f2.comments, 1);
  const perfil = await call('GET', `/users/${edu.user.id}`, eva.accessToken);
  assert.equal(perfil.posts[0].likes, 1);
  assert.deepEqual((({ liked, likes }) => ({ liked, likes }))(await call('POST', `/posts/${p.id}/curtir`, eva.accessToken)), { liked: false, likes: 0 });
  assert.equal((await call('GET', `/posts/${p.id}/comentarios`, edu.accessToken)).length, 1);
  // O dono do post apaga o comentário.
  await call('DELETE', `/comentarios/${c.id}`, edu.accessToken);
  assert.equal((await call('GET', `/posts/${p.id}/comentarios`, eva.accessToken)).length, 0);

  // Quem não é amigo não vê post só para amigos.
  const ana = await pessoa('Ana S', '39053344705', 'anas');
  assert.ok(!(await call('GET', '/feed', ana.accessToken)).some((x) => x.id === p.id));
  await assert.rejects(call('POST', `/posts/${p.id}/curtir`, ana.accessToken), /404/);
});

test('conversa entre amigos: foto, vídeo e áudio; com quem não é amigo, mídia não passa', async () => {
  const a = await pessoa('Midia Um', '12345678143', 'midia_um');
  const b = await pessoa('Midia Dois', '23456789254', 'midia_dois');
  const c = await pessoa('Midia Tres', '34567891309', 'midia_tres');
  await call('POST', `/friends/${b.user.id}`, a.accessToken);
  await call('POST', `/friends/${a.user.id}`, b.accessToken);
  const up = await fetch(base + '/media?uso=privado', { method: 'PUT', headers: { 'Content-Type': 'audio/webm', Authorization: `Bearer ${a.accessToken}` }, body: Buffer.from('1a45dfa3', 'hex') });
  const m = await up.json();
  assert.equal(up.status, 201, JSON.stringify(m));
  assert.match(m.url, /\.webm$/);
  await call('POST', '/messages', a.accessToken, { toId: b.user.id, media: m.url, mediaType: 'audio' });
  const hist = await call('GET', `/messages/${a.user.id}`, b.accessToken);
  const last = hist[hist.length - 1];
  assert.equal(last.mediaType, 'audio');
  assert.equal(last.media, m.url);
  const convs = await call('GET', '/conversations', b.accessToken);
  assert.equal(convs[0].last.text, '🎤 Áudio');
  await assert.rejects(call('POST', '/messages', a.accessToken, { toId: c.user.id, media: m.url, mediaType: 'audio' }), /403/);
  await assert.rejects(call('POST', '/messages', a.accessToken, { toId: b.user.id, media: 'https://site-estranho.com/x.jpg', mediaType: 'foto' }), /400/);
});
