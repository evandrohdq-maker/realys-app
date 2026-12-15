// Venda de internet com a equipe da operadora: o administrador carrega o contrato e os anexos em PDF,
// o cliente vê a prévia e aceita os anexos, o pedido vai para o vendedor que estava atendendo e outro
// vendedor só mexe depois de "Assumir". Vínculo do vendedor (CLT, MEI, revenda) no convite.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
const T = {};
const ID = {};
async function api(method, path, { who, body, empresa } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${T[who]}`;
  if (empresa) h['X-Realyz-Empresa'] = empresa;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const ok = async (...a) => { const r = await api(...a); assert.ok(r.status < 300, `${a[1]}: ${r.status} ${JSON.stringify(r.data)}`); return r.data; };
const pessoa = async (who, doc, username) => {
  const d = await ok('POST', '/auth/signup', { body: { kind: 'pessoa', name: who, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO } });
  T[who] = d.accessToken; ID[who] = d.user.id;
};
const CONTRATO = 'CONTRATO DE ADESÃO. Contratada: {{operadora.nome}}. Assinante: {{cliente.nome}}, CPF {{cliente.cpf}}. Endereço: {{endereco}}. Plano {{plano.nome}} por {{plano.preco}}, fidelidade {{plano.fidelidade}}. ' + 'Cláusulas gerais do serviço de comunicação multimídia conforme a regulamentação. '.repeat(3);

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-internet-eq-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345', testDeposits: true, verificacaoAcoes: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const e = await ok('POST', '/auth/signup', { body: { kind: 'empresa', titularNome: 'Titular Claro', titularCpf: '52998224725', name: 'Operadora Teste', doc: '11.222.333/0001-81', username: 'operadora', email: 'op@t.com', password: 'senha1234', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Internet' } });
  T.op = e.accessToken; ID.op = e.user.id;
  await pessoa('Ana Vendedora', '11144477735', 'ana');
  await pessoa('Beto Vendedor', '86288366757', 'beto');
  await pessoa('Clara Cliente', '39053344705', 'clara');
  T.adm = (await ok('POST', '/auth/login', { body: { login: 'chefe', password: 'Admin12345' } })).accessToken;
  app.db.prepare("INSERT INTO biometria (id, user_id, status, decided_at, updated_at) VALUES ('b1', ?, 'aprovado', ?, ?)").run(ID['Clara Cliente'], Date.now(), Date.now());
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('admin carrega contrato e anexos; pedido com dono; vínculo do vendedor', async () => {
  // Vínculo: MEI precisa do CNPJ dele.
  assert.equal((await api('POST', '/empresa/equipe', { who: 'op', body: { username: 'ana', perms: { atender: true, fechar: true }, vinculo: 'mei' } })).status, 400);
  const ca = await ok('POST', '/empresa/equipe', { who: 'op', body: { username: 'ana', perms: { atender: true, fechar: true }, vinculo: 'mei', vinculoCnpj: '45.997.418/0001-53' } });
  assert.equal(ca.vinculo, 'mei');
  const cb = await ok('POST', '/empresa/equipe', { who: 'op', body: { username: 'beto', perms: { atender: true }, vinculo: 'clt' } });
  const empresa = ca.companyId;
  for (const [who, c] of [['Ana Vendedora', ca], ['Beto Vendedor', cb]]) {
    const m = await ok('GET', '/equipe/minhas', { who });
    assert.match(m.termo.itens[0], /prestador de serviço MEI/);
    await ok('POST', `/equipe/convites/${c.id}/aceitar`, { who, body: { termo: m.termo.versao } });
  }

  // Plano criado pela operadora; contrato e PDF carregados pelo administrador.
  const plano = await ok('POST', '/internet/planos', { who: 'op', body: { nome: 'Fibra 600', velocidade: '600 Mega', preco: 99.9, fidelidadeMeses: 12 } });
  app.db.prepare("INSERT INTO media (id, owner_id, mime, size, created_at) VALUES ('md_pdf1', ?, 'application/pdf', 10, ?)").run(ID.op, Date.now());
  app.db.prepare("INSERT INTO media (id, owner_id, mime, size, created_at) VALUES ('md_jpg1', ?, 'image/jpeg', 10, ?)").run(ID.op, Date.now());
  assert.equal((await api('PUT', `/admin/internet/operadoras/${empresa}/config`, { who: 'op', body: { contratoModelo: CONTRATO } })).status, 403);
  assert.equal((await api('PUT', `/admin/internet/operadoras/${empresa}/config`, { who: 'adm', body: { contratoModelo: CONTRATO, anexos: [{ nome: 'Foto', media: 'md_jpg1' }] } })).status, 400);
  const cfgAdm = await ok('PUT', `/admin/internet/operadoras/${empresa}/config`, { who: 'adm', body: { contratoModelo: CONTRATO, anexos: [{ nome: 'Termo de fidelidade', media: '/media/md_pdf1' }] } });
  assert.equal(cfgAdm.anexos[0].nome, 'Termo de fidelidade');
  const lista = await ok('GET', '/admin/internet/operadoras', { who: 'adm' });
  assert.equal(lista[0].contrato, true);
  assert.equal(lista[0].anexos, 1);
  assert.equal((await ok('GET', '/admin/internet/buscar-empresa?q=11222333', { who: 'adm' }))[0].companyId, empresa);

  // Cliente fala com a operadora: Beto está ativo e pega o atendimento; Ana também fica ativa.
  // Ana saiu do painel há mais de 10 min; só o Beto está ativo quando a cliente chama.
  app.db.prepare('UPDATE company_staff SET last_seen = ? WHERE user_id = ?').run(Date.now() - 3600000, ID['Ana Vendedora']);
  await ok('POST', `/equipe/${empresa}/ativo`, { who: 'Beto Vendedor', body: { on: true } });
  await ok('POST', '/messages', { who: 'Clara Cliente', body: { toId: ID.op, text: 'Quero internet' } });
  await ok('POST', `/equipe/${empresa}/ativo`, { who: 'Ana Vendedora', body: { on: true } });
  // Vendedor manda o catálogo em nome da operadora.
  const cat = await ok('POST', '/internet/catalogo', { who: 'Beto Vendedor', empresa, body: { toId: ID['Clara Cliente'], planoIds: [plano.id] } });
  assert.equal(cat.cartao.enviadoPor, 'Beto Vendedor');

  // Prévia do contrato com os dados da cliente e o anexo; sem aceitar o anexo, não contrata.
  const prev = await ok('GET', `/internet/planos/${plano.id}/contrato?endereco=Rua%20A%2C%2010`, { who: 'Clara Cliente' });
  assert.match(prev.texto, /Assinante: Clara Cliente, CPF 390\.533\.447-05\. Endereço: Rua A, 10/);
  assert.equal(prev.anexos[0].url, '/media/md_pdf1');
  assert.equal(prev.biometria, true);
  const corpo = { aceiteDados: true, aceiteContrato: true, endereco: 'Rua A, 10, Centro', cep: '99010-000', origem: 'catalogo' };
  assert.equal((await api('POST', `/internet/planos/${plano.id}/contratar`, { who: 'Clara Cliente', body: corpo })).data.code, 'sem_aceite_anexos');
  const ped = await ok('POST', `/internet/planos/${plano.id}/contratar`, { who: 'Clara Cliente', body: { ...corpo, aceiteAnexos: true } });
  assert.equal(ped.anexos[0].nome, 'Termo de fidelidade');

  // O pedido ficou com o Beto (que atendia a cliente).
  const visto = await ok('GET', `/internet/pedidos/${ped.id}`, { who: 'Ana Vendedora', empresa });
  assert.equal(visto.atendente.nome, 'Beto Vendedor');
  // Ana não mexe sem assumir; depois de assumir, mexe; Beto passa a precisar assumir de volta.
  const neg = await api('PATCH', `/internet/pedidos/${ped.id}`, { who: 'Ana Vendedora', empresa, body: { status: 'em_analise' } });
  assert.equal(neg.status, 403);
  assert.match(neg.data.error, /Beto Vendedor/);
  await ok('POST', `/internet/pedidos/${ped.id}/assumir`, { who: 'Ana Vendedora', empresa });
  assert.equal((await ok('PATCH', `/internet/pedidos/${ped.id}`, { who: 'Ana Vendedora', empresa, body: { status: 'em_analise' } })).status, 'em_analise');
  assert.equal((await api('PATCH', `/internet/pedidos/${ped.id}`, { who: 'Beto Vendedor', empresa, body: { status: 'aprovado' } })).status, 403);
  // A conta da operadora mexe sempre.
  assert.equal((await ok('PATCH', `/internet/pedidos/${ped.id}`, { who: 'op', body: { status: 'aprovado' } })).status, 'aprovado');
  // O vínculo aparece para a empresa.
  const eq = await ok('GET', '/empresa/equipe', { who: 'op' });
  assert.deepEqual(eq.map((x) => x.vinculo).sort(), ['clt', 'mei']);
});
