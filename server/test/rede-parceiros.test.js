// Rede de Parceiros Realyz: 10% entre empresas e prestadores da rede, só pagando pelo Realyz.
// Prestador só vale com plano pago e ativo (serviço concluído nos últimos 30 dias). Só recebe quem dá.
// Recusas seguidas descem degraus na busca (a partir da 2ª); cada serviço concluído sobe um.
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
  dir = mkdtempSync(join(tmpdir(), 'realys-rede-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false, orderFeePct: 10 }));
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
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${data.error}`), { status: res.status });
  return data;
}
const pessoa = (name, doc, username) => call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });
const planoPago = (userId) => app.db.prepare("INSERT OR REPLACE INTO planos_conta (owner_id, plano, ciclo, status, desde, ate, pedido_em, updated_at) VALUES (?, 'realyz', 'mensal', 'ativo', ?, ?, ?, ?)").run(userId, Date.now(), Date.now() + 30 * 86400000, Date.now(), Date.now());
const saldo = async (t) => (await call('GET', '/wallet', t)).balance;

// Serviço na casa: o prestador manda o relatório, o cliente aprova e o prestador conclui com o QR.
async function concluirPeloRelatorio(c, cli, pre) {
  await call('POST', `/calls/${c.id}/relatorio`, pre.accessToken, { feito: 'Serviço feito e testado.' });
  const qr = await call('POST', `/calls/${c.id}/relatorio/aprovar`, cli.accessToken);
  await call('POST', `/calls/${c.id}/concluir`, pre.accessToken, { token: qr.token });
}

// Faz um serviço completo (visita paga e concluída) para o prestador contar como ativo.
async function servico(cli, pre) {
  const c = await call('POST', '/calls', cli.accessToken, { providerId: pre.user.id, problem: 'Serviço' });
  await call('PATCH', `/calls/${c.id}`, pre.accessToken, { status: 'Aceito' });
  await call('POST', `/calls/${c.id}/confirmar-visita`, cli.accessToken);
  await concluirPeloRelatorio(c, cli, pre);
  return c;
}

test('rede: visita, corrida e pedido com 10% só entre membros; regras do prestador; limite e estorno', async () => {
  const ana = await pessoa('Ana Cliente', '52998224725', 'ana');
  const ele = await pessoa('Edu Eletricista', '11144477735', 'edu');
  const moto = await pessoa('Mário Motoboy', '39053344705', 'mario');
  await call('PUT', '/providers/me', ele.accessToken, { service: 'eletricista', functions: ['Tomadas'], price: 100, priceUnit: 'visita' });
  await call('PUT', '/providers/me', moto.accessToken, { service: 'motoboy', functions: ['Entregas'], price: 10, priceUnit: 'corrida' });
  await call('POST', '/providers/me/location', ele.accessToken, { lat: -28.26, lng: -52.4 });
  // Motoboy fica disponível só com o rosto conferido a cada 6 h: nos testes, as corridas são agendadas.
  for (const u of [ana, ele, moto]) await call('POST', '/wallet/deposit', u.accessToken, { amount: 2000 });

  // Entrar exige aceitar a regra.
  await assert.rejects(call('PUT', '/providers/me/rede', ele.accessToken, { ligar: true }), /aceite a regra/);
  await call('PUT', '/providers/me/rede', ele.accessToken, { ligar: true, aceiteRegra: true });
  await call('PUT', '/providers/me/rede', moto.accessToken, { ligar: true, aceiteRegra: true });
  // Ligado, mas sem plano pago e sem serviço: ainda não vale.
  let st = await call('GET', '/providers/me/rede', moto.accessToken);
  assert.deepEqual([st.ligado, st.planoPago, st.ativo, st.vale], [true, false, false, false]);

  // Ana (cliente comum) faz serviços com os dois: eles ficam ativos. Ana não ganha desconto (não está na rede).
  const v0 = await servico(ana, ele);
  assert.equal(v0.descontoParceiro, 0);
  await servico(ana, ele);
  planoPago(ele.user.id);
  planoPago(moto.user.id);
  // Motoboy ainda sem serviço concluído: não vale.
  st = await call('GET', '/providers/me/rede', moto.accessToken);
  assert.equal(st.vale, false);
  const cm = await call('POST', '/calls', ana.accessToken, { providerId: moto.user.id, when: 'Hoje às 18h' });
  await call('PATCH', `/calls/${cm.id}`, moto.accessToken, { status: 'Aceito' });
  await call('POST', `/calls/${cm.id}/pay`, ana.accessToken, { amount: 20 });
  await call('PATCH', `/calls/${cm.id}`, moto.accessToken, { status: 'Concluído' });
  st = await call('GET', '/providers/me/rede', moto.accessToken);
  assert.equal(st.vale, true);

  // Motoboy (membro) pede o eletricista (membro): a visita já vem com 10% (100 → 90).
  const lista = await call('GET', '/providers/nearby?lat=-28.26&lng=-52.4&service=eletricista', moto.accessToken);
  assert.equal(lista[0].descontoParceiro, 10);
  assert.equal(lista[0].visitFeeParaVoce, 90);
  const antesMoto = await saldo(moto.accessToken);
  const v1 = await call('POST', '/calls', moto.accessToken, { providerId: ele.user.id, problem: 'Chuveiro' });
  assert.equal(v1.visitFee, 90);
  assert.equal(v1.descontoParceiro, 10);
  assert.equal(await saldo(moto.accessToken), antesMoto - 90);
  // Recusou: a visita e o desconto voltam (o limite do mês também).
  await call('PATCH', `/calls/${v1.id}`, ele.accessToken, { status: 'Recusado' });
  assert.equal(await saldo(moto.accessToken), antesMoto);
  assert.equal((await call('GET', '/providers/me/rede', moto.accessToken)).restanteCents, 10000);

  // Eletricista (membro) paga uma entrega do motoboy (membro): 10% no valor da corrida.
  const ce = await call('POST', '/calls', ele.accessToken, { providerId: moto.user.id, when: 'Hoje às 18h' });
  await call('PATCH', `/calls/${ce.id}`, moto.accessToken, { status: 'Aceito' });
  const antesMotoSaldo = await saldo(moto.accessToken);
  const pg = await call('POST', `/calls/${ce.id}/pay`, ele.accessToken, { amount: 50 });
  assert.equal(pg.descontoParceiro, 5);
  assert.equal(pg.pago, 45);
  // O motoboy banca o desconto; a taxa do Realyz (18%) é sobre os 50 cheios: 50 - 9 - 5 = 36.
  assert.equal(await saldo(moto.accessToken), antesMotoSaldo + 36);

  // Loja parceira: o prestador da rede compra com 10% (cliente comum não).
  const loja = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name: 'Fios Elétricos', doc: '11.222.333/0001-81', username: 'fios', email: 'fios@t.com', password: 'senha1234', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Materiais' });
  await assert.rejects(call('PATCH', '/companies/me', loja.accessToken, { descontoPrestador: 7, aceiteRegra: true }), /10%/);
  await call('PATCH', '/companies/me', loja.accessToken, { descontoPrestador: 10, aceiteRegra: true });
  const fio = await call('POST', '/products', loja.accessToken, { name: 'Fio 2,5 mm', price: 300, stock: 50, category: 'Materiais' });
  const oEle = (await call('POST', '/orders', ele.accessToken, { items: [{ productId: fio.id, qty: 1 }] })).orders[0];
  assert.equal(oEle.descontoPrestador, 30);
  const oAna = (await call('POST', '/orders', ana.accessToken, { items: [{ productId: fio.id, qty: 1 }] })).orders[0];
  assert.equal(oAna.descontoPrestador, 0);
  // Limite de R$ 100 no mês: já usou 5 (entrega) + 30 (fio); a compra grande corta no que sobrou (65).
  const big = (await call('POST', '/orders', ele.accessToken, { items: [{ productId: fio.id, qty: 4 }] })).orders[0];
  assert.equal(big.descontoPrestador, 65);
  const semMais = (await call('POST', '/orders', ele.accessToken, { items: [{ productId: fio.id, qty: 1 }] })).orders[0];
  assert.equal(semMais.descontoPrestador, 0);
  // Cancelou um pedido: o desconto volta ao limite.
  await call('POST', `/orders/${big.id}/cancelar`, ele.accessToken);
  assert.equal((await call('GET', '/providers/me/rede', ele.accessToken)).restanteCents, 6500);

  // A loja (empresa da rede) chama o motoboy: 10% na corrida para a empresa.
  const cl = await call('POST', '/calls', loja.accessToken, { providerId: moto.user.id, when: 'Hoje às 18h' });
  await call('PATCH', `/calls/${cl.id}`, moto.accessToken, { status: 'Aceito' });
  await call('POST', '/wallet/deposit', loja.accessToken, { amount: 500 });
  const pl = await call('POST', `/calls/${cl.id}/pay`, loja.accessToken, { amount: 30 });
  assert.equal(pl.descontoParceiro, 3);

  // Prestador saiu da rede: para de dar e de receber.
  await call('PUT', '/providers/me/rede', ele.accessToken, { ligar: false });
  const oFora = (await call('POST', '/orders', ele.accessToken, { items: [{ productId: fio.id, qty: 1 }] })).orders[0];
  assert.equal(oFora.descontoPrestador, 0);
});

test('recusas seguidas descem degraus (a partir da 2ª); concluir sobe um; outro dia não conta', async () => {
  const cli = await pessoa('Carla Cliente', '86288366757', 'carla');
  const pre = await pessoa('Paulo Pintor', '70548445052', 'paulo');
  const out = await pessoa('Otávio Pintor', '24681357928', 'otavio');
  for (const [u, lng] of [[pre, -52.4], [out, -52.42]]) {
    await call('PUT', '/providers/me', u.accessToken, { service: 'pintor', functions: ['Paredes'], price: 50, priceUnit: 'visita' });
    await call('POST', '/providers/me/location', u.accessToken, { lat: -28.26, lng });
  }
  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 2000 });
  const primeiro = async () => (await call('GET', '/providers/nearby?lat=-28.26&lng=-52.4&service=pintor', cli.accessToken))[0].id;
  assert.equal(await primeiro(), pre.user.id); // Paulo está mais perto
  const recusar = async () => {
    const c = await call('POST', '/calls', cli.accessToken, { providerId: pre.user.id });
    await call('PATCH', `/calls/${c.id}`, pre.accessToken, { status: 'Recusado' });
  };
  await recusar(); // 1ª: não desce
  assert.equal((await call('GET', '/providers/me/rede', pre.accessToken)).degraus, 0);
  // Agenda cheia: sugere outro dia; não conta como recusa.
  const c = await call('POST', '/calls', cli.accessToken, { providerId: pre.user.id });
  const sug = await call('POST', `/calls/${c.id}/outro-dia`, pre.accessToken, { quando: 'Sexta às 14h' });
  assert.equal(sug.outroDia, 'Sexta às 14h');
  const ok = await call('POST', `/calls/${c.id}/outro-dia/resposta`, cli.accessToken, { aceito: true });
  assert.equal(ok.when, 'Sexta às 14h');
  assert.equal(ok.status, 'Solicitado'); // o prestador confirma
  assert.equal((await call('GET', '/providers/me/rede', pre.accessToken)).recusasSeguidas, 1);
  await recusar(); // 2ª seguida: desce 1
  await recusar(); // 3ª: desce mais 1
  let r = await call('GET', '/providers/me/rede', pre.accessToken);
  assert.equal(r.degraus, 2);
  // Com 2 degraus (6 km a mais), o Otávio (2 km mais longe) passa na frente.
  assert.equal(await primeiro(), out.user.id);
  // Concluir um serviço sobe só um degrau (a volta é aos poucos).
  await call('PATCH', `/calls/${c.id}`, pre.accessToken, { status: 'Aceito' });
  await call('POST', `/calls/${c.id}/confirmar-visita`, cli.accessToken);
  await concluirPeloRelatorio(c, cli, pre);
  r = await call('GET', '/providers/me/rede', pre.accessToken);
  assert.deepEqual([r.degraus, r.recusasSeguidas], [1, 0]);
});
