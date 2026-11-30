// Conversa: anexar arquivo (PDF, Word...) e guardar a transcrição do áudio.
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
async function api(method, path, { who, body, raw, type } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${S[who].token}`;
  if (raw) h['Content-Type'] = type;
  else if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: raw || (body !== undefined ? JSON.stringify(body) : undefined) });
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
  dir = mkdtempSync(join(tmpdir(), 'realys-arq-'));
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

test('arquivo: só na conversa, chega com o nome e baixa como anexo', async () => {
  const pdf = Buffer.from('%PDF-1.4 teste');
  assert.equal((await api('PUT', '/media', { who: 'Ana', raw: pdf, type: 'application/pdf' })).status, 415);
  const up = await api('PUT', '/media?uso=privado', { who: 'Ana', raw: pdf, type: 'application/pdf' });
  assert.ok(up.status < 300, JSON.stringify(up.data));
  assert.equal(up.data.type, 'arquivo');
  assert.match(up.data.url, /\.pdf$/);
  const baixa = await api('GET', up.data.url);
  assert.equal(baixa.headers.get('content-disposition'), 'attachment');

  // Ana e Beto amigos, para conversar livremente.
  await api('POST', `/friends/${S.Beto.id}`, { who: 'Ana' });
  await api('POST', `/friends/${S.Ana.id}`, { who: 'Beto' });

  const m = await api('POST', '/messages', { who: 'Ana', body: { toId: S.Beto.id, media: up.data.url, mediaType: 'arquivo', fileName: 'Contrato/aluguel.pdf' } });
  assert.ok(m.status < 300, JSON.stringify(m.data));
  assert.equal(m.data.fileName, 'Contratoaluguel.pdf');
  const conv = (await api('GET', `/messages/${S.Ana.id}`, { who: 'Beto' })).data;
  const arq = conv.find((x) => x.mediaType === 'arquivo');
  assert.equal(arq.fileName, 'Contratoaluguel.pdf');
});

test('transcrição: só áudio, quem está na conversa guarda e os dois leem', async () => {
  const up = await api('PUT', '/media?uso=privado', { who: 'Beto', raw: Buffer.from('ID3fake'), type: 'audio/mpeg' });
  assert.ok(up.status < 300, JSON.stringify(up.data));
  const m = (await api('POST', '/messages', { who: 'Beto', body: { toId: S.Ana.id, media: up.data.url, mediaType: 'audio' } })).data;
  const t = await api('POST', `/messages/${m.id}/transcricao`, { who: 'Ana', body: { text: 'Oi Ana, tudo bem?' } });
  assert.equal(t.status, 200, JSON.stringify(t.data));
  const conv = (await api('GET', `/messages/${S.Ana.id}`, { who: 'Beto' })).data;
  assert.equal(conv.find((x) => x.id === m.id).transcricao, 'Oi Ana, tudo bem?');
});

test('mensagem: estrela, apagar para mim, apagar para todos e denunciar', async () => {
  const m1 = (await api('POST', '/messages', { who: 'Ana', body: { toId: S.Beto.id, text: 'mensagem para apagar' } })).data;
  const m2 = (await api('POST', '/messages', { who: 'Ana', body: { toId: S.Beto.id, text: 'mensagem para mim' } })).data;
  // Estrela: só de quem marcou.
  assert.equal((await api('POST', `/messages/${m2.id}/estrela`, { who: 'Beto', body: { on: true } })).data.estrela, true);
  let beto = (await api('GET', `/messages/${S.Ana.id}`, { who: 'Beto' })).data;
  assert.equal(beto.find((m) => m.id === m2.id).estrela, true);
  let ana = (await api('GET', `/messages/${S.Beto.id}`, { who: 'Ana' })).data;
  assert.ok(!ana.find((m) => m.id === m2.id).estrela);
  // Apagar para mim: some só do Beto.
  await api('POST', `/messages/${m2.id}/apagar`, { who: 'Beto', body: {} });
  beto = (await api('GET', `/messages/${S.Ana.id}`, { who: 'Beto' })).data;
  assert.ok(!beto.find((m) => m.id === m2.id));
  ana = (await api('GET', `/messages/${S.Beto.id}`, { who: 'Ana' })).data;
  assert.ok(ana.find((m) => m.id === m2.id));
  // Para todos: só quem mandou.
  assert.equal((await api('POST', `/messages/${m1.id}/apagar`, { who: 'Beto', body: { todos: true } })).status, 403);
  await api('POST', `/messages/${m1.id}/apagar`, { who: 'Ana', body: { todos: true } });
  beto = (await api('GET', `/messages/${S.Ana.id}`, { who: 'Beto' })).data;
  const ap = beto.find((m) => m.id === m1.id);
  assert.equal(ap.apagada, true);
  assert.equal(ap.text, '');
  // Denunciar: só mensagem recebida.
  assert.equal((await api('POST', `/messages/${m1.id}/denunciar`, { who: 'Ana', body: {} })).status, 400);
  assert.equal((await api('POST', `/messages/${m1.id}/denunciar`, { who: 'Beto', body: { reason: 'golpe' } })).status, 201);
});
