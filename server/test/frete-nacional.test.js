// Frete nacional (Melhor Envio): cotação por CEP, escolha no pedido, preço sempre do servidor,
// frete fica no Realyz (compra a etiqueta) e volta inteiro quando o pedido é cancelado.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { makeFreteNacional, daOpcao, produtoParaCotacao, PACOTE_PADRAO, formatarCep } from '../src/freteNacional.js';

// Resposta no formato do Melhor Envio (preços em texto, como a API manda).
const respostaME = [
  { id: 1, name: 'PAC', price: '25.10', custom_price: '22.50', delivery_time: 8, custom_delivery_time: 9, company: { id: 1, name: 'Correios', picture: 'https://x/correios.png' } },
  { id: 2, name: 'SEDEX', price: '45.00', custom_price: '41.90', delivery_time: 3, custom_delivery_time: 4, company: { id: 1, name: 'Correios' } },
  { id: 3, name: '.Package', error: 'Transportadora não atende este trecho.', company: { id: 2, name: 'Jadlog' } },
];

test('opção do Melhor Envio: usa o preço e prazo com desconto da conta; com erro fica de fora', () => {
  assert.deepEqual(daOpcao(respostaME[0]), { id: '1', nome: 'Correios PAC', empresa: 'Correios', logo: 'https://x/correios.png', precoCents: 2250, prazoDias: 9 });
  assert.equal(daOpcao(respostaME[2]), null);
  assert.equal(daOpcao({ id: 9, name: 'X', price: '0' }), null);
});

test('produto sem peso/medidas: pacote padrão e marca de estimado', () => {
  const sem = produtoParaCotacao({ id: 'p1', price: 5990 }, 2);
  assert.equal(sem.estimado, true);
  assert.equal(sem.item.weight, PACOTE_PADRAO.peso_g / 1000);
  assert.equal(sem.item.insurance_value, 59.9);
  assert.equal(sem.item.quantity, 2);
  const com = produtoParaCotacao({ id: 'p2', price: 10000, peso_g: 800, alt_cm: 10, larg_cm: 20, comp_cm: 30 }, 1);
  assert.equal(com.estimado, false);
  assert.deepEqual([com.item.weight, com.item.height, com.item.width, com.item.length], [0.8, 10, 20, 30]);
  assert.equal(formatarCep('99010000'), '99010-000');
});

test('cotação: POST com token, sandbox por padrão, ordenada pelo preço e guardada', async () => {
  const chamadas = [];
  const buscar = async (url, op) => (chamadas.push({ url, op }), respostaME);
  const semToken = makeFreteNacional({ buscar });
  assert.equal((await semToken.cotar('99010000', '01310100', [])).ligado, false);
  assert.equal(chamadas.length, 0);

  const fn = makeFreteNacional({ cfg: { melhorEnvioToken: 'tk', melhorEnvioEmail: 'a@b.com' }, buscar });
  const linhas = [{ p: { id: 'p1', price: 5990 }, qty: 1 }];
  const r = await fn.cotar('99010-000', '01310-100', linhas);
  assert.deepEqual(r.opcoes.map((o) => o.id), ['1', '2']);
  assert.equal(r.estimado, true);
  const c = chamadas[0];
  assert.equal(c.url, 'https://sandbox.melhorenvio.com.br/api/v2/me/shipment/calculate');
  assert.equal(c.op.method, 'POST');
  assert.equal(c.op.headers.Authorization, 'Bearer tk');
  assert.match(c.op.headers['User-Agent'], /a@b\.com/);
  const corpo = JSON.parse(c.op.body);
  assert.equal(corpo.from.postal_code, '99010000');
  assert.equal(corpo.to.postal_code, '01310100');
  await fn.cotar('99010000', '01310100', linhas);
  assert.equal(chamadas.length, 1, 'a mesma cotação vem do cache');

  const prod = makeFreteNacional({ cfg: { melhorEnvioToken: 'tk', melhorEnvioSandbox: false }, buscar });
  await prod.cotar('99010000', '01310100', linhas);
  assert.equal(chamadas[1].url, 'https://melhorenvio.com.br/api/v2/me/shipment/calculate');
});

// ── Pelo app (servidor de verdade, Melhor Envio falso) ──
let app, base, dir;
let precoPac = '22.50';
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-frete-'));
  const freteNacional = makeFreteNacional({ cfg: { melhorEnvioToken: 'tk' }, buscar: async () => respostaME.map((x) => (x.id === 1 ? { ...x, custom_price: precoPac } : x)) });
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false, orderFeePct: 10, freteNacional }));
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
  return { status: res.status, data };
}
const ok = async (...a) => {
  const r = await call(...a);
  if (r.status >= 400) throw new Error(`${r.status} ${r.data.error}`);
  return r.data;
};
const saldo = async (t) => (await ok('GET', '/wallet', t)).balance;

test('carrinho cota o frete, o pedido cobra o frete do servidor e o cancelamento devolve tudo', async () => {
  const loja = await ok('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Moda', titularCpf: '52998224725', name: 'Loja Moda', doc: '11.222.333/0001-81', username: 'lojamoda', email: 'lm@t.com', password: 'senha1234', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Roupas' });
  const cli = await ok('POST', '/auth/signup', null, { kind: 'pessoa', name: 'Cliente Frete', doc: '52998224725', username: 'clientefrete', email: 'cf@t.com', password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });
  const p = await ok('POST', '/products', loja.accessToken, { name: 'Camiseta', price: 59.9, stock: 10, category: 'Roupas', pesoG: 250, altCm: 4, largCm: 25, compCm: 30 });
  assert.equal(p.pesoG, 250);
  await ok('POST', '/wallet/deposit', cli.accessToken, { amount: 500 });
  const itens = [{ productId: p.id, qty: 1 }];

  // Loja sem CEP: não dá para cotar (avisa o motivo).
  let q = await ok('POST', '/frete/cotar', cli.accessToken, { cep: '01310-100', items: itens });
  assert.equal(q.lojas[0].motivo, 'loja_sem_cep');
  assert.equal((await call('PATCH', '/companies/me', loja.accessToken, { cep: '123' })).status, 400);
  const c = await ok('PATCH', '/companies/me', loja.accessToken, { cep: '99010-000' });
  assert.equal(c.cep, '99010-000');
  assert.equal((await call('POST', '/frete/cotar', cli.accessToken, { cep: '0131', items: itens })).status, 400);

  q = await ok('POST', '/frete/cotar', cli.accessToken, { cep: '01310100', items: itens });
  assert.equal(q.ligado, true);
  assert.deepEqual(q.lojas[0].opcoes.map((o) => [o.nome, o.preco, o.prazoDias]), [['Correios PAC', 22.5, 9], ['Correios SEDEX', 41.9, 4]]);
  assert.equal(q.lojas[0].estimado, false);

  // Serviço que não existe: recusa. O preço que vale é o do servidor.
  const mal = await call('POST', '/orders', cli.accessToken, { items: itens, cep: '01310100', frete: { [p.companyId]: '99' } });
  assert.equal(mal.status, 409);
  assert.equal(mal.data.code, 'frete_mudou');

  const semEnd = await call('POST', '/orders', cli.accessToken, { items: itens, cep: '01310100', frete: { [p.companyId]: '1' } });
  assert.equal(semEnd.status, 400, 'sem endereço não vai pela transportadora');
  const realyzAntes = (app.db.prepare("SELECT balance FROM wallets WHERE user_id = 'realys'").get() || { balance: 0 }).balance;
  const o = (await ok('POST', '/orders', cli.accessToken, { items: itens, cep: '01310100', frete: { [p.companyId]: '1' }, address: 'Av. Paulista, 1000 - Bela Vista, São Paulo/SP - CEP 01310-100' })).orders[0];
  assert.equal(o.frete, 22.5);
  assert.equal(o.freteNome, 'Correios PAC');
  // 59,90 + 0,99 (proteção) + 22,50 (frete)
  assert.equal(await saldo(cli.accessToken), +(500 - 59.9 - 0.99 - 22.5).toFixed(2));
  const realyzDepois = app.db.prepare("SELECT balance FROM wallets WHERE user_id = 'realys'").get().balance;
  assert.equal(realyzDepois - realyzAntes, 599 + 99 + 2250); // comissão + proteção + frete (centavos)
  const meus = await ok('GET', '/orders', cli.accessToken);
  assert.deepEqual(meus[0].frete, { valor: 22.5, nome: 'Correios PAC', prazoDias: 9, cep: '01310-100', rastreio: null });

  // Cliente cancela antes de a loja preparar: frete volta inteiro (comissão e proteção ficam).
  const cancel = await ok('POST', `/orders/${o.id}/cancelar`, cli.accessToken);
  assert.equal(cancel.refunded, +(59.9 - 5.99 + 22.5).toFixed(2));
  assert.equal(await saldo(loja.accessToken), 0);

  // Sem escolher frete: pedido normal, sem frete (entrega local).
  const o2 = (await ok('POST', '/orders', cli.accessToken, { items: itens })).orders[0];
  assert.equal(o2.frete, 0);
});
