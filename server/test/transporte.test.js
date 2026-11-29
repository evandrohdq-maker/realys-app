// Transporte: a empresa de ônibus cadastra linhas da cidade e viagens; o cliente vê em GET /transporte.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

let app, base, dir;
const T = {};
async function api(method, path, { who, body } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${T[who]}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
}
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-transp-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const e = await api('POST', '/auth/signup', { body: { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name: 'Urbano Teste', doc: '11.222.333/0001-81', username: 'urbanoteste', email: 'contato@urbano.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22', segment: 'Ônibus municipal' } });
  assert.ok(e.status < 300, JSON.stringify(e.data));
  T.emp = e.data.accessToken;
  const p = await api('POST', '/auth/signup', { body: { kind: 'pessoa', name: 'Passageiro', doc: '11144477735', username: 'passageiro', email: 'p@t.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22' } });
  assert.ok(p.status < 300, JSON.stringify(p.data));
  T.pes = p.data.accessToken;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('empresa cadastra linha e viagem; cliente vê; pessoa sem CNPJ não cadastra', async () => {
  const l = await api('POST', '/transporte/linhas', { who: 'emp', body: { code: 'Linha 10', name: 'Centro ⇄ UPF', city: 'Passo Fundo', fare: 5.5, stops: 'Centro, Av. Brasil, UPF', schedule: 'De 15 em 15 min, 6h às 23h', accessible: true } });
  assert.equal(l.status, 201, JSON.stringify(l.data));
  assert.deepEqual(l.data.stops, ['Centro', 'Av. Brasil', 'UPF']);
  assert.equal(l.data.fare, 5.5);
  const v = await api('POST', '/transporte/viagens', { who: 'emp', body: { scope: 'intermunicipal', from: 'Passo Fundo - RS', to: 'Porto Alegre - RS', depart: '07:30', arrive: '12:00', price: 119, seats: 42, kind: 'Executivo' } });
  assert.equal(v.status, 201, JSON.stringify(v.data));
  assert.equal((await api('POST', '/transporte/viagens', { who: 'emp', body: { scope: 'intermunicipal', from: 'Passo Fundo', to: 'Erechim', depart: '7h', price: 30 } })).status, 400);
  assert.equal((await api('POST', '/transporte/linhas', { who: 'pes', body: { code: 'X', name: 'Linha pirata', fare: 1 } })).status, 403);

  const pub = await api('GET', '/transporte?cidade=passo fundo');
  assert.equal(pub.data.linhas.length, 1);
  assert.equal(pub.data.viagens[0].to, 'Porto Alegre - RS');
  assert.equal(pub.data.empresas[0].name, 'Urbano Teste');

  // Pausar tira do ar; remover some do painel.
  assert.equal((await api('PUT', `/transporte/linhas/${l.data.id}`, { who: 'emp', body: { ...l.data, stops: l.data.stops, status: 'pausada' } })).data.status, 'pausada');
  assert.equal((await api('GET', '/transporte')).data.linhas.length, 0);
  await api('DELETE', `/transporte/viagens/${v.data.id}`, { who: 'emp' });
  const meus = (await api('GET', '/transporte/meus', { who: 'emp' })).data;
  assert.equal(meus.linhas.length, 1);
  assert.equal(meus.viagens.length, 0);
  assert.equal((await api('DELETE', `/transporte/linhas/${l.data.id}`, { who: 'pes' })).status, 403);
});
