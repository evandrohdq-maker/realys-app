// GetNet com a GetNet simulada: teste das chaves (descobre o ambiente sem mostrar segredo nenhum)
// e depósito por Pix pela GetNet (o saldo só entra depois de pago, e uma vez só).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { makeGetnet, GETNET_V1 } from '../src/pagamentos/getnet.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

const SEGREDO = 'segredo-super-secreto';
// GetNet falsa: as chaves só valem no sandbox da API v1.
const gn = { cobs: new Map(), calls: [] };
const send = async (method, url, headers, body) => {
  gn.calls.push({ method, url, headers });
  if (/\/auth\/oauth\/v2\/token$|\/authentication\/oauth2\/access_token$/.test(url)) {
    const certo = url.startsWith(GETNET_V1.sandbox) && headers.Authorization === 'Basic ' + Buffer.from(`cid:${SEGREDO}`).toString('base64');
    return certo ? { status: 200, json: { access_token: 'tok-gn', token_type: 'Bearer', expires_in: 3600 } } : { status: 401, json: { error: 'invalid_client' } };
  }
  if (method === 'POST' && url.endsWith('/v1/payments/qrcode/pix')) {
    assert.equal(headers.seller_id, 'seller-1');
    const b = JSON.parse(body);
    const id = 'pay-' + (gn.cobs.size + 1);
    gn.cobs.set(id, { payment_id: id, status: 'WAITING', amount: b.amount });
    return { status: 201, json: { payment_id: id, status: 'WAITING', additional_data: { transaction_id: 't1', qr_code: `00020101GN${id}#${'0'.repeat(60)}` } } };
  }
  const id = decodeURIComponent(url.split('/v1/payments/qrcode/pix/')[1] || '');
  if (method === 'GET' && gn.cobs.has(id)) return { status: 200, json: gn.cobs.get(id) };
  return { status: 404, json: { message: 'não encontrado' } };
};

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-getnet-'));
  const cfg = loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminPassword: 'admin1234', admin2fa: false, testDeposits: false, comprasLiberadas: true, getnetClientId: 'cid', getnetClientSecret: SEGREDO, getnetSellerId: 'seller-1', getnetAmbiente: 'sandbox', getnetPix: true });
  cfg.getnet = makeGetnet(cfg, { send });
  app = createApp(cfg);
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

async function call(method, path, token, body) {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${data.error}`), { status: res.status });
  return { data, text };
}

test('testar chaves: acha o ambiente certo e nunca devolve chave nem token', async () => {
  const adm = (await call('POST', '/auth/login', null, { login: 'admin', password: 'admin1234' })).data;
  const sit = await call('GET', '/admin/getnet', adm.accessToken);
  assert.equal(sit.data.chaves, true);
  assert.equal(sit.data.pixLigado, true);
  assert.equal(sit.data.pixEmUso, 'getnet');
  const t = await call('POST', '/admin/getnet/testar', adm.accessToken);
  assert.equal(t.data.ok, true);
  assert.match(t.data.resumo, /teste \(sandbox\).*GETNET_AMBIENTE=sandbox/);
  assert.equal(t.data.resultados.length, 6);
  assert.deepEqual(t.data.resultados.filter((x) => x.ok).map((x) => `${x.api}:${x.ambiente}`), ['v1:sandbox']);
  for (const r of [sit, t]) {
    assert.ok(!r.text.includes(SEGREDO), 'o segredo não pode aparecer');
    assert.ok(!r.text.includes('tok-gn'), 'o token não pode aparecer');
    assert.ok(!r.text.includes('cid'), 'o client_id não pode aparecer');
  }
});

test('testar chaves: cliente comum não acessa', async () => {
  const u = (await call('POST', '/auth/signup', null, { kind: 'pessoa', name: 'Ana Curiosa', doc: '11144477735', username: 'anacuriosa', email: 'ana@teste.com', password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO })).data;
  await assert.rejects(call('POST', '/admin/getnet/testar', u.accessToken), (e) => e.status === 403);
  await assert.rejects(call('GET', '/admin/getnet', u.accessToken), (e) => e.status === 403);
});

test('depósito por Pix pela GetNet: saldo só entra depois de pago e uma vez só', async () => {
  const u = (await call('POST', '/auth/signup', null, { kind: 'pessoa', name: 'Paulo Getnet', doc: '52998224725', username: 'paulogn', email: 'pg@teste.com', password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO })).data;
  const d = (await call('POST', '/wallet/deposit', u.accessToken, { amount: 25.5, method: 'pix' })).data;
  assert.equal(d.status, 'pendente');
  assert.match(d.pix.copiaECola, /^00020101GNpay-/);
  const pid = d.pix.copiaECola.slice(10).split('#')[0];
  assert.equal(gn.cobs.get(pid).amount, 2550); // GetNet recebe em centavos
  assert.equal((await call('GET', `/wallet/deposits/${d.id}`, u.accessToken)).data.status, 'pendente');
  assert.equal((await call('GET', '/wallet', u.accessToken)).data.balance, 0);
  gn.cobs.get(pid).status = 'APPROVED'; // o cliente pagou
  assert.equal((await call('GET', `/wallet/deposits/${d.id}`, u.accessToken)).data.status, 'confirmado');
  await app.pix.conferirDepositos();
  assert.equal((await call('GET', '/wallet', u.accessToken)).data.balance, 25.5);
});

test('sem GETNET_PIX=true a GetNet não cobra nada (só o teste de chaves funciona)', () => {
  const g = makeGetnet({ getnetClientId: 'a', getnetClientSecret: 'b', getnetSellerId: 'c', getnetAmbiente: 'producao', getnetPix: false }, { send });
  assert.equal(g.ready, false);
  assert.match(g.pendencias().join(' '), /GETNET_PIX=true/);
});

test('API SEP: login novo, cabeçalho x-seller-id e o código Pix achado onde estiver na resposta', async () => {
  const chamadas = [];
  const fake = async (method, url, headers, body) => {
    chamadas.push({ method, url, headers, body });
    if (url.endsWith('/authentication/oauth2/access_token')) return { status: 200, json: { access_token: 'tok-sep', expires_in: 3599 } };
    if (method === 'POST' && !JSON.parse(body).payment) return { status: 400, json: { details: [{ status: 'DENIED', description: 'payment is invalid', description_detail: '"payment" is required' }] } };
    if (method === 'POST') return { status: 200, json: { payment_id: 'sep-1', status: 'WAITING', additional_data: { qr_code: '000201' + 'X'.repeat(80), expiration_date_qrcode: new Date(Date.now() + 180000).toISOString() } } };
    return { status: 200, json: { payments: [{ payment_id: 'sep-1', status: 'APPROVED' }] } };
  };
  const g = makeGetnet({ getnetClientId: 'a', getnetClientSecret: 'b', getnetSellerId: 'sel', getnetAmbiente: 'producao', getnetApi: 'sep', getnetPix: true }, { send: fake });
  assert.equal(g.ready, true);
  const c = await g.cobrar(100, 'teste', { clienteId: 'u1' });
  assert.equal(c.txid, 'sep-1');
  assert.match(c.copiaECola, /^000201X/);
  assert.ok(c.expiraEm <= Date.now() + 181000, 'usa o prazo real do QR Code (3 min), não o pedido');
  const posts = chamadas.filter((x) => x.method === 'POST' && x.url.includes('/qrcode/pix'));
  assert.equal(posts.length, 2); // o 1º formato foi recusado, o 2º aceito
  const post = posts[1];
  assert.equal(post.url, 'https://api.globalgetnet.com/dpm/payments-gwproxy/v2/payments/qrcode/pix');
  assert.equal(post.headers['x-seller-id'], 'sel');
  assert.equal(JSON.parse(post.body).amount, 100);
  await g.cobrar(200, 'de novo');
  assert.equal(chamadas.filter((x) => x.method === 'POST' && x.url.includes('/qrcode/pix')).length, 3); // lembra o formato aceito
  assert.deepEqual(await g.consultar('sep-1'), { status: 'pago', valor: null });
  const d = await g.diagnosticoPix();
  assert.equal(d.achou.codigoPix, true);
  assert.equal(d.tentativas.length, 2);
  assert.match(d.tentativas[0].erro, /payment/);
  assert.ok(!JSON.stringify(d).includes('sep-1') && !JSON.stringify(d).includes('tok-sep'), 'o diagnóstico não mostra ids nem token');
});
