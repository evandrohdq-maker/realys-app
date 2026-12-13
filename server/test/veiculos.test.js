// Meu veículo: dados, documento e fotos; análise da equipe; só aprovado fica disponível (com EXIGIR_VEICULO).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
const S = {};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-veic-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345', testDeposits: true, exigirVeiculo: true, admin2fa: false }));
  await new Promise((ok) => app.server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(() => { app.close && app.close(); app.server.close(); rmSync(dir, { recursive: true, force: true }); });

async function api(method, path, { who, body, raw, type } = {}) {
  const headers = {};
  if (who) headers.Authorization = `Bearer ${S[who]}`;
  if (body) headers['Content-Type'] = 'application/json';
  if (raw) headers['Content-Type'] = type;
  const res = await fetch(base + path, { method, headers, body: raw || (body ? JSON.stringify(body) : undefined) });
  let data = null; try { data = await res.json(); } catch (e) {}
  return { status: res.status, data };
}
const foto = async (who, t) => (await api('PUT', '/media', { who, raw: Buffer.from('foto ' + t), type: 'image/jpeg' })).data.id;

test('meu veículo: rascunho, envio, análise e liberação para ficar disponível', async () => {
  const c = await api('POST', '/auth/signup', { body: { kind: 'pessoa', name: 'Mota', doc: '123.456.781-43', username: 'mota', email: 'mota@t.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO } });
  assert.equal(c.status, 201, JSON.stringify(c.data));
  S.mota = c.data.accessToken;
  const adm = await api('POST', '/auth/login', { body: { login: 'chefe', password: 'Admin12345' } });
  S.adm = adm.data.accessToken;
  assert.ok(S.adm, JSON.stringify(adm.data));
  await api('PUT', '/providers/me', { who: 'mota', body: { service: 'motoboy', functions: ['Entregas'], price: 8, priceUnit: 'corrida' } });
  app.db.prepare("INSERT INTO biometria (id, user_id, status, last_verified_at, updated_at) VALUES ('b1', ?, 'aprovado', ?, ?)").run(c.data.user.id, Date.now(), Date.now());

  const sem = await api('POST', '/providers/me/location', { who: 'mota', body: { lat: -28.26, lng: -52.4 } });
  assert.equal(sem.data.code, 'veiculo_pendente', JSON.stringify(sem.data));

  let r = await api('PUT', '/veiculo/meu', { who: 'mota', body: { tipo: 'moto', modelo: 'CG 160', cor: 'Vermelha', ano: 2022, placa: 'abc-1d23' } });
  assert.equal(r.data.veiculo.placa, 'ABC1D23');
  assert.equal((await api('POST', '/veiculo/meu/enviar', { who: 'mota' })).status, 400); // sem documento e fotos
  const fotos = {};
  for (const k of ['frente', 'traseira', 'lado_esquerdo', 'lado_direito', 'placa']) fotos[k] = await foto('mota', k);
  r = await api('PUT', '/veiculo/meu', { who: 'mota', body: { crlv: await foto('mota', 'crlv'), fotos } });
  r = await api('POST', '/veiculo/meu/enviar', { who: 'mota' });
  assert.equal(r.data.veiculo.status, 'em_analise', JSON.stringify(r.data));

  const fila = await api('GET', '/admin/veiculos', { who: 'adm' });
  assert.equal(fila.data.lista.length, 1, JSON.stringify(fila.data));
  assert.equal((await api('POST', `/admin/veiculos/${c.data.user.id}/decidir`, { who: 'adm', body: { aprovar: false } })).status, 400); // recusa sem motivo
  assert.equal((await api('POST', `/admin/veiculos/${c.data.user.id}/decidir`, { who: 'adm', body: { aprovar: true } })).status, 200);
  const ok = await api('POST', '/providers/me/location', { who: 'mota', body: { lat: -28.26, lng: -52.4 } });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
});
