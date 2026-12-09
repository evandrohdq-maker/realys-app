// Compartilhar fora do Realyz: página do link (/p/:id e /u/:username) com prévia og:, sem vazar
// post de amigos, perfil fechado, story nem post removido.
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
  return { status: res.status, data, headers: res.headers };
}
const signup = (who, doc, username) =>
  api('POST', '/auth/signup', { body: { kind: 'pessoa', name: who, doc, username, email: `${username}@realys.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22' } }).then((r) => {
    assert.ok(r.status < 300, JSON.stringify(r.data));
    S[who] = { token: r.data.accessToken, id: r.data.user.id };
  });

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-comp-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'x' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await signup('Ana', '52998224725', 'anazinha');
  await signup('Beto', '11144477735', 'betinho');
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('post público: abre sem conta, com prévia og: e texto escapado', async () => {
  const p = await api('POST', '/posts', { who: 'Ana', body: { text: 'Fim de tarde <script>alert(1)</script> no parque' } });
  assert.equal(p.status, 201, JSON.stringify(p.data));
  const r = await api('GET', `/p/${p.data.id}`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.match(r.data, /<meta property="og:title" content="Ana no Realyz">/);
  assert.match(r.data, new RegExp(`og:url" content="https://127\\.0\\.0\\.1:\\d+/p/${p.data.id}"`));
  assert.match(r.data, /Baixar o Realyz/);
  assert.ok(!r.data.includes('<script>alert(1)</script>'));
  assert.match(r.data, /&lt;script&gt;/);
});

test('post só para amigos, perfil fechado e post inexistente não aparecem', async () => {
  const amigos = await api('POST', '/posts', { who: 'Ana', body: { text: 'só amigos', visibility: 'amigos' } });
  const r1 = await api('GET', `/p/${amigos.data.id}`);
  assert.equal(r1.status, 404);
  assert.ok(!r1.data.includes('só amigos'));

  const pub = await api('POST', '/posts', { who: 'Beto', body: { text: 'segredo do beto' } });
  assert.equal((await api('GET', `/p/${pub.data.id}`)).status, 200);
  assert.ok((await api('PATCH', '/me', { who: 'Beto', body: { privacy: 'amigos' } })).status < 300);
  const r2 = await api('GET', `/p/${pub.data.id}`);
  assert.equal(r2.status, 404);
  assert.ok(!r2.data.includes('segredo do beto'));
  const r3 = await api('GET', '/u/betinho');
  assert.equal(r3.status, 404);

  assert.equal((await api('GET', '/p/naoexiste')).status, 404);
});

test('perfil aberto: página com nome e *usuário', async () => {
  const r = await api('GET', '/u/anazinha');
  assert.equal(r.status, 200);
  assert.match(r.data, /Ana \(\*anazinha\) no Realyz/);
});
