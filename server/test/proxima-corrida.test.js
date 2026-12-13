// Próxima corrida: motorista terminando uma corrida com destino perto do embarque do novo passageiro
// aparece na lista (com o tempo contando o fim da corrida atual) e recebe a próxima; o passageiro é avisado.
// Motorista ocupado com corrida que termina longe não aparece e não pode ser chamado.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-proxima-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
async function call(method, path, token, body, headers) {
  const raw = Buffer.isBuffer(body);
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...(headers || {}) }, body: body ? (raw ? body : JSON.stringify(body)) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${data.error}`), { status: res.status, code: data.code });
  return data;
}
const pessoa = (name, doc, username) => call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });

test('próxima corrida: motorista terminando perto do embarque aparece e pode ser chamado; longe, não', async () => {
  const p1 = await pessoa('Paula Passageira', '52998224725', 'paula');
  const p2 = await pessoa('Pedro Perto', '11144477735', 'pedro');
  const p3 = await pessoa('Lucas Longe', '39053344705', 'lucas');
  const mot = await pessoa('Marcos Motorista', '86288366757', 'marcos');
  await call('PUT', '/providers/me', mot.accessToken, { service: 'motorista', functions: ['Corridas'], price: 10, priceUnit: 'corrida', vehicle: 'Onix prata' });
  // Rosto do motorista em dia (a checagem de 6 h é testada em biometria.test.js).
  const agora = Date.now();
  app.db.prepare("INSERT INTO biometria (id, user_id, status, last_verified_at, updated_at) VALUES ('bio_mot', ?, 'aprovado', ?, ?)").run(mot.user.id, agora, agora);
  await call('POST', '/providers/me/location', mot.accessToken, { lat: -28.255, lng: -52.41 });

  // Corrida atual: de um bairro até outro (destino informado pelo passageiro).
  const c1 = await call('POST', '/calls', p1.accessToken, { providerId: mot.user.id, address: 'Centro', embarque: { lat: -28.255, lng: -52.41 }, destino: 'Bairro São Cristóvão', destinoPt: { lat: -28.27, lng: -52.4 } });
  assert.equal(c1.proxima, null);
  assert.equal(c1.destino, 'Bairro São Cristóvão');
  await call('PATCH', `/calls/${c1.id}`, mot.accessToken, { status: 'Aceito' });
  await call('PATCH', `/calls/${c1.id}`, mot.accessToken, { status: 'Chegou' });
  // Motorista andando com o passageiro, já perto do destino.
  await call('POST', '/providers/me/location', mot.accessToken, { lat: -28.265, lng: -52.405 });

  // Passageiro perto do destino: vê o motorista finalizando, com o tempo contando o fim da corrida.
  const perto = await call('GET', '/providers/nearby?lat=-28.275&lng=-52.395&service=motorista', p2.accessToken);
  const m = perto.find((x) => x.id === mot.user.id);
  assert.ok(m && m.finalizando, 'motorista finalizando aparece');
  assert.ok(m.etaMin >= 3 && m.etaMin <= 12);
  // Passageiro longe: o motorista ocupado não aparece e não pode ser chamado.
  const longe = await call('GET', '/providers/nearby?lat=-28.32&lng=-52.35&service=motorista', p3.accessToken);
  assert.ok(!longe.some((x) => x.id === mot.user.id));
  await assert.rejects(call('POST', '/calls', p3.accessToken, { providerId: mot.user.id, embarque: { lat: -28.32, lng: -52.35 } }), (e) => e.code === 'motorista_ocupado');
  // Sem informar onde está, também não (não dá para saber se é perto).
  await assert.rejects(call('POST', '/calls', p3.accessToken, { providerId: mot.user.id }), (e) => e.code === 'motorista_ocupado');

  // O passageiro perto chama: o chamado vem marcado como próxima corrida, com o tempo.
  const c2 = await call('POST', '/calls', p2.accessToken, { providerId: mot.user.id, embarque: { lat: -28.275, lng: -52.395 } });
  assert.ok(c2.proxima && c2.proxima.etaMin === m.etaMin);
  // Já tem uma próxima: não oferece outra.
  const depois = await call('GET', '/providers/nearby?lat=-28.275&lng=-52.395&service=motorista', p3.accessToken);
  assert.ok(!depois.some((x) => x.id === mot.user.id));

  // Termina a corrida atual: a próxima segue normal (aceita e vai buscar).
  await call('PATCH', `/calls/${c1.id}`, mot.accessToken, { status: 'Concluído' });
  await call('PATCH', `/calls/${c2.id}`, mot.accessToken, { status: 'Aceito' });
  assert.equal((await call('PATCH', `/calls/${c2.id}`, mot.accessToken, { status: 'A caminho' })).status, 'A caminho');
});
