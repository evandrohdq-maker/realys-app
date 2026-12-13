// Nota de serviço do prestador: registrar a NFS-e de um serviço pago pelo Realyz dá selo, 1 h no topo
// da lista de próximos e desconto nas lojas parceiras (a loja liga e escolhe 5% a 10%; sai da parte da
// loja, a comissão do Realyz segue sobre o preço cheio), com limite de R$ 100 por mês.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { validarNota, inicioMes } from '../src/notaServico.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-nota-'));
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
const saldo = async (t) => (await call('GET', '/wallet', t)).balance;
const aamm = (t = Date.now()) => { const d = new Date(t - 3 * 3600000); return String(d.getUTCFullYear() % 100).padStart(2, '0') + String(d.getUTCMonth() + 1).padStart(2, '0'); };
// Município (7) + amb. (1) + tipo inscrição (1) + inscrição (14) + número (13) + AAMM (4) + código (9) + DV (1)
const chave = (insc, tp = '1', mes = aamm(), num = '0000000000001') => `4314100${'1'}${tp}${insc.padStart(14, '0')}${num}${mes}1234567890`;
const CHAVE = chave('11144477735');

test('validarNota: chave nacional de 50 posições (CNPJ com letras) ou número municipal', () => {
  assert.equal(validarNota(CHAVE).tipo, 'nacional');
  assert.equal(validarNota('NFS' + CHAVE).chave, CHAVE);
  assert.equal(validarNota(chave('12ABC34501DE35', '2')).tipo, 'nacional'); // CNPJ alfanumérico
  assert.equal(validarNota(chave('11144477735', '4')), null); // tipo de inscrição inválido
  assert.equal(validarNota(chave('11144477735', '1', '2613')), null); // mês 13
  assert.match(validarNota(chave('11144477735', '1', '9912')).erro, /futuro/);
  assert.match(validarNota(CHAVE, { docs: ['52998224725'] }).erro, /seu CPF/);
  assert.equal(validarNota(CHAVE, { docs: ['11144477735'] }).tipo, 'nacional');
  assert.equal(validarNota('123').tipo, 'municipal');
  assert.equal(validarNota('1'.repeat(20)), null);
  assert.equal(validarNota(''), null);
  // Mês de Brasília: 01/12 às 01h de Brasília ainda é dezembro.
  assert.equal(inicioMes(Date.UTC(2026, 11, 1, 4)), Date.UTC(2026, 11, 1, 3));
});

test('nota de serviço: selo, topo da lista e desconto da loja parceira com limite do mês', async () => {
  const cli = await pessoa('Clara Cliente', '52998224725', 'clara');
  const ele = await pessoa('Edu Eletricista', '11144477735', 'edu');
  const out = await pessoa('Otto Outro', '39053344705', 'otto');
  for (const [t, lng] of [[ele.accessToken, -52.4], [out.accessToken, -52.405]]) {
    await call('PUT', '/providers/me', t, { service: 'eletricista', functions: ['Tomadas'], price: 100, priceUnit: 'visita' });
    await call('POST', '/providers/me/location', t, { lat: -28.26, lng });
  }
  // Otto está mais perto do cliente.
  let perto = await call('GET', '/providers/nearby?lat=-28.26&lng=-52.406&service=eletricista', cli.accessToken);
  assert.equal(perto[0].id, out.user.id);

  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 1000 });
  const c = await call('POST', '/calls', cli.accessToken, { providerId: ele.user.id, problem: 'Tomada solta' });
  await call('PATCH', `/calls/${c.id}`, ele.accessToken, { status: 'Aceito' });
  // Antes de concluir não dá.
  await assert.rejects(call('POST', `/calls/${c.id}/nota`, ele.accessToken, { chave: CHAVE }), /concluir/);
  await call('POST', `/calls/${c.id}/confirmar-visita`, cli.accessToken);
  // Serviço na casa: finaliza pelo relatório aprovado e o QR Code do cliente.
  await call('POST', `/calls/${c.id}/relatorio`, ele.accessToken, { feito: 'Troquei a tomada solta da sala.' });
  const qr = await call('POST', `/calls/${c.id}/relatorio/aprovar`, cli.accessToken);
  await call('POST', `/calls/${c.id}/concluir`, ele.accessToken, { token: qr.token });
  await assert.rejects(call('POST', `/calls/${c.id}/nota`, ele.accessToken, { chave: '12' + '3'.repeat(30) }), /50 posições/);
  // Nota emitida no CPF de outra pessoa não vale.
  await assert.rejects(call('POST', `/calls/${c.id}/nota`, ele.accessToken, { chave: chave('52998224725') }), /seu CPF/);
  await assert.rejects(call('POST', `/calls/${c.id}/nota`, cli.accessToken, { chave: CHAVE }), /404/);
  const r = await call('POST', `/calls/${c.id}/nota`, ele.accessToken, { chave: CHAVE });
  assert.equal(r.call.nota.tipo, 'nacional');
  assert.equal(r.desconto.ativo, true);
  await assert.rejects(call('POST', `/calls/${c.id}/nota`, ele.accessToken, { chave: '999' }), /já tem nota/);

  // Selo e 1 h no topo da lista, mesmo mais longe.
  perto = await call('GET', '/providers/nearby?lat=-28.26&lng=-52.406&service=eletricista', cli.accessToken);
  assert.equal(perto[0].id, ele.user.id);
  assert.equal(perto[0].seloNota, true);
  assert.equal(perto[0].notaBoost, true);

  // Loja: só participa se ligar, com desconto de 5% a 10%.
  const loja = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name: 'Loja Roupa', doc: '11.222.333/0001-81', username: 'lojaroupa', email: 'lr@t.com', password: 'senha1234', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Vestuário' });
  const p = await call('POST', '/products', loja.accessToken, { name: 'Jaqueta', price: 400, stock: 20, category: 'Vestuário' });
  await call('POST', '/wallet/deposit', ele.accessToken, { amount: 2000 });

  // Loja não parceira: sem desconto.
  const o0 = (await call('POST', '/orders', ele.accessToken, { items: [{ productId: p.id, qty: 1 }] })).orders[0];
  assert.equal(o0.descontoPrestador, 0);

  await assert.rejects(call('PATCH', '/companies/me', loja.accessToken, { descontoPrestador: 15, aceiteRegra: true }), /10%/);
  await assert.rejects(call('PATCH', '/companies/me', loja.accessToken, { descontoPrestador: 10 }), /aceite a regra/);
  const comp = await call('PATCH', '/companies/me', loja.accessToken, { descontoPrestador: 10, aceiteRegra: true });
  assert.equal(comp.descontoPrestador, 10);

  const lojaAntes = await saldo(loja.accessToken);
  const eleAntes = await saldo(ele.accessToken);
  const o1 = (await call('POST', '/orders', ele.accessToken, { items: [{ productId: p.id, qty: 1 }] })).orders[0];
  assert.equal(o1.descontoPrestador, 40); // 10% de 400
  // Prestador paga 400 - 40 + 0,99; loja recebe 400 - 40 (comissão sobre 400) - 40.
  assert.equal(+(eleAntes - (await saldo(ele.accessToken))).toFixed(2), 360.99);
  assert.equal(+((await saldo(loja.accessToken)) - lojaAntes).toFixed(2), 320);

  // Limite do mês: R$ 100. Já usou 40; numa compra de 800 o desconto para em 60.
  const o2 = (await call('POST', '/orders', ele.accessToken, { items: [{ productId: p.id, qty: 2 }] })).orders[0];
  assert.equal(o2.descontoPrestador, 60);
  const s = await call('GET', '/me/desconto-prestador', ele.accessToken);
  assert.equal(s.restante, 0);
  assert.equal(s.usadoMes, 100);

  // Cliente sem nota não ganha desconto.
  const o3 = (await call('POST', '/orders', cli.accessToken, { items: [{ productId: p.id, qty: 1 }] })).orders[0];
  assert.equal(o3.descontoPrestador, 0);

  // Cancelou: devolve o que pagou (menos as taxas retidas) e o desconto volta para o limite do mês.
  const antes = await saldo(ele.accessToken);
  const cancel = await call('POST', `/orders/${o1.id}/cancelar`, ele.accessToken);
  assert.equal(cancel.refunded, 320); // 400 - 40 de comissão - 40 de desconto
  assert.equal(+((await saldo(ele.accessToken)) - antes).toFixed(2), 320);
  assert.equal((await call('GET', '/me/desconto-prestador', ele.accessToken)).restante, 40);
});
