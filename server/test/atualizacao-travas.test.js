// Travas da atualização do app: pausar e liberar aos poucos (só o admin muda).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

let app, base, dir, token;
const j = async (method, path, body, auth) => {
  const h = {};
  if (body) h['Content-Type'] = 'application/json';
  if (auth) h.Authorization = `Bearer ${auth}`;
  const r = await fetch(base + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => null) };
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-travas-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345', publicUrl: 'https://api.exemplo' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  mkdirSync(join(dir, 'baixar'), { recursive: true });
  writeFileSync(join(dir, 'baixar', 'realyz.apk'), Buffer.from('apk'));
  writeFileSync(join(dir, 'baixar', 'versao.json'), JSON.stringify({ build: 500 }));
  token = (await j('POST', '/auth/login', { login: 'chefe', password: 'Admin12345' })).data.accessToken;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('pausar, liberar para uma parte e voltar para todos', async () => {
  assert.equal((await j('GET', '/app/versao?id=a1')).data.build, 500);
  assert.equal((await j('POST', '/admin/atualizacao', { pausada: true })).status, 401);
  assert.equal((await j('POST', '/admin/atualizacao', { pausada: true }, token)).data.pausada, true);
  const p = (await j('GET', '/app/versao?id=a1')).data;
  assert.equal(p.url, null);
  assert.equal(p.build, 0);

  await j('POST', '/admin/atualizacao', { pausada: false, percentual: 30 }, token);
  let dentro = 0;
  for (let i = 0; i < 200; i++) if ((await j('GET', `/app/versao?id=cel${i}`)).data.build === 500) dentro++;
  assert.ok(dentro > 30 && dentro < 100, `30% liberado, ${dentro} de 200`);
  // o mesmo celular sempre cai do mesmo lado
  const a = (await j('GET', '/app/versao?id=cel7')).data.build;
  assert.equal((await j('GET', '/app/versao?id=cel7')).data.build, a);

  // versão nova começa com o percentual de começo
  await j('POST', '/admin/atualizacao', { novaVersao: 5 }, token);
  writeFileSync(join(dir, 'baixar', 'versao.json'), JSON.stringify({ build: 501 }));
  const st = (await j('GET', '/admin/atualizacao', null, token)).data;
  assert.equal(st.build, 501);
  assert.equal(st.percentual, 5);

  await j('POST', '/admin/atualizacao', { percentual: 100 }, token);
  assert.equal((await j('GET', '/app/versao?id=qualquer')).data.build, 501);
});
