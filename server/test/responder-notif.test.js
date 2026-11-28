// Responder e marcar como lida direto na notificação (app fechado): vale a assinatura da notificação.
//   npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHmac } from 'node:crypto';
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
const assinatura = (m, u) => createHmac('sha256', 'segredo-teste').update(`responder.${m}.${u}`).digest('base64url').slice(0, 32);

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-resp-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-teste' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await signup('Ana', '52998224725', 'anazinha');
  await signup('Beto', '11144477735', 'betinho');
  await api('POST', `/friends/${S.Beto.id}`, { who: 'Ana' });
  await api('POST', `/friends/${S.Ana.id}`, { who: 'Beto' });
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('responder pela notificação: chega como mensagem do dono e marca a conversa como lida', async () => {
  const m = (await api('POST', '/messages', { who: 'Ana', body: { toId: S.Beto.id, text: 'Bora no jogo hoje?' } })).data;
  // Sem a assinatura certa, nada feito.
  assert.equal((await api('POST', '/messages/notif/responder', { body: { m: m.id, u: S.Beto.id, r: 'errada', text: 'oi' } })).status, 403);
  // Assinatura de outra pessoa (Ana tentando responder como Beto com a própria assinatura) também não.
  assert.equal((await api('POST', '/messages/notif/responder', { body: { m: m.id, u: S.Ana.id, r: assinatura(m.id, S.Ana.id), text: 'oi' } })).status, 403);

  const r = await api('POST', '/messages/notif/responder', { body: { m: m.id, u: S.Beto.id, r: assinatura(m.id, S.Beto.id), text: 'Bora! 20h' } });
  assert.ok(r.status < 300, JSON.stringify(r.data));
  assert.equal(r.data.from, S.Beto.id);
  const conv = (await api('GET', `/messages/${S.Beto.id}`, { who: 'Ana' })).data;
  assert.equal(conv[conv.length - 1].text, 'Bora! 20h');
  assert.ok(conv.find((x) => x.id === m.id).readAt, 'a mensagem da Ana ficou lida');
});

test('marcar como lida pela notificação', async () => {
  const m = (await api('POST', '/messages', { who: 'Ana', body: { toId: S.Beto.id, text: 'Viu?' } })).data;
  const r = await api('POST', '/messages/notif/lida', { body: { m: m.id, u: S.Beto.id, r: assinatura(m.id, S.Beto.id) } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.lidas, 1);
});
