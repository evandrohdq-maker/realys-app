// Evento grátis criado por pessoa: aparece em Eventos com "Eu vou"; texto filtrado; só o criador cancela.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

let app, base, dir;
const S = {};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-evu-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
async function api(method, path, { who, body } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${S[who]}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const cadastrar = async (who, doc) => {
  const r = await api('POST', '/auth/signup', { body: { kind: 'pessoa', name: who, doc, username: who, email: `${who}@realys.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-12-adesao-v26' } });
  assert.ok(r.status < 300, JSON.stringify(r.data));
  S[who] = r.data.accessToken;
};

test('pessoa cria evento grátis, outros confirmam presença e só o criador cancela', async () => {
  await cadastrar('ana', '529.982.247-25');
  await cadastrar('beto', '111.444.777-35');
  const amanha = Date.now() + 24 * 3600000;
  const c = await api('POST', '/eventos-usuario', { who: 'ana', body: { titulo: 'Aniversário da Ana', detalhe: 'Churrasco, traga sua bebida', local: 'Salão do bairro', cidade: 'Passo Fundo', inicio: amanha } });
  assert.equal(c.status, 201, JSON.stringify(c.data));
  assert.equal(c.data.vao, 1, 'quem cria já vai');
  assert.equal(c.data.meu, true);

  const lista = await api('GET', '/eventos-usuario', { who: 'beto' });
  assert.equal(lista.data.length, 1);
  assert.equal(lista.data[0].criador, 'ana');
  assert.equal(lista.data[0].euVou, false);

  const vou = await api('POST', `/eventos-usuario/${c.data.id}/vou`, { who: 'beto', body: {} });
  assert.equal(vou.data.vao, 2);
  assert.equal(vou.data.euVou, true);
  const naoVou = await api('POST', `/eventos-usuario/${c.data.id}/vou`, { who: 'beto', body: { vou: false } });
  assert.equal(naoVou.data.vao, 1);

  assert.equal((await api('DELETE', `/eventos-usuario/${c.data.id}`, { who: 'beto' })).status, 404, 'outro não cancela');
  assert.equal((await api('DELETE', `/eventos-usuario/${c.data.id}`, { who: 'ana' })).status, 200);
  assert.equal((await api('GET', '/eventos-usuario', { who: 'beto' })).data.length, 0);
});

test('evento no passado, telefone no texto e enxurrada são recusados', async () => {
  const ontem = Date.now() - 48 * 3600000;
  const base0 = { titulo: 'Rolê', local: 'Praça central', cidade: 'Passo Fundo' };
  assert.equal((await api('POST', '/eventos-usuario', { who: 'beto', body: { ...base0, inicio: ontem } })).status, 400);
  const tel = await api('POST', '/eventos-usuario', { who: 'beto', body: { ...base0, detalhe: 'chama no zap 54 99999-1234', inicio: Date.now() + 3600000 } });
  assert.equal(tel.status, 400);
  for (let i = 0; i < 5; i++) assert.equal((await api('POST', '/eventos-usuario', { who: 'beto', body: { ...base0, titulo: `Rolê ${i}`, inicio: Date.now() + (i + 2) * 3600000 } })).status, 201);
  assert.equal((await api('POST', '/eventos-usuario', { who: 'beto', body: { ...base0, titulo: 'Rolê 6', inicio: Date.now() + 9 * 3600000 } })).status, 409);
});
