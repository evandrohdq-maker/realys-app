// Funcionários da empresa: convite, termo, trabalhar COMO a empresa (só rotas liberadas),
// fechar com aprovação e tirar o acesso.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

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
const pessoa = async (who, doc, username) => {
  const r = await api('POST', '/auth/signup', { body: { kind: 'pessoa', name: who, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22' } });
  assert.ok(r.status < 300, JSON.stringify(r.data));
  T[who] = r.data.accessToken;
  ID[who] = r.data.user.id;
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-equipe-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const e = await api('POST', '/auth/signup', { body: { kind: 'empresa', titularNome: 'Dona da Loja', titularCpf: '52998224725', name: 'Loja Teste', doc: '11.222.333/0001-81', username: 'lojateste', email: 'loja@t.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22', segment: 'Roupas' } });
  assert.ok(e.status < 300, JSON.stringify(e.data));
  T.loja = e.data.accessToken;
  ID.loja = e.data.user.id;
  await pessoa('Vendedor', '11144477735', 'vendedor');
  await pessoa('Cliente', '39053344705', 'cliente');
  await pessoa('Gerente', '86288366757', 'gerente');
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('convite, termo e trabalhar pela empresa', async () => {
  assert.equal((await api('POST', '/empresa/equipe', { who: 'Vendedor', body: { username: 'cliente' } })).status, 403);
  const c = await api('POST', '/empresa/equipe', { who: 'loja', body: { username: '*vendedor', setor: 'Vendas', fechar: 'aprovacao', perms: { atender: true, fechar: true } } });
  assert.equal(c.status, 201, JSON.stringify(c.data));
  const empresa = c.data.companyId;
  ID.empresa = empresa;
  // Antes de aceitar, não trabalha pela empresa.
  assert.equal((await api('GET', '/conversations', { who: 'Vendedor', empresa })).status, 403);
  const minhas = (await api('GET', '/equipe/minhas', { who: 'Vendedor' })).data;
  assert.equal(minhas.convites.length, 1);
  assert.equal((await api('POST', `/equipe/convites/${c.data.id}/aceitar`, { who: 'Vendedor', body: {} })).status, 400);
  assert.equal((await api('POST', `/equipe/convites/${c.data.id}/aceitar`, { who: 'Vendedor', body: { termo: minhas.termo.versao } })).data.status, 'ativo');

  // Cliente escreve para a loja; o vendedor vê a conversa e responde COMO a loja.
  await api('POST', '/messages', { who: 'Cliente', body: { toId: ID.loja, text: 'Tem camiseta M?' } });
  const convs = (await api('GET', '/conversations', { who: 'Vendedor', empresa })).data;
  assert.ok(convs.some((x) => x.with.id === ID.Cliente), JSON.stringify(convs));
  const resp = await api('POST', '/messages', { who: 'Vendedor', empresa, body: { toId: ID.Cliente, text: 'Temos sim!' } });
  assert.equal(resp.status, 201, JSON.stringify(resp.data));
  assert.equal(resp.data.from, ID.loja);
  // Carteira e catálogo da empresa: não.
  assert.equal((await api('GET', '/wallet', { who: 'Vendedor', empresa })).status, 403);
  // Registro mostra quem fez.
  const reg = (await api('GET', '/empresa/equipe/registro', { who: 'loja' })).data;
  assert.ok(reg.some((l) => l.quem === 'Vendedor' && /POST \/messages/.test(l.acao)));
});

test('fechar com aprovação: vendedor pede, quem aprova decide', async () => {
  const empresa = ID.empresa;
  const lead = (await api('GET', '/crm/leads', { who: 'Vendedor', empresa })).data.find((l) => l.client === 'Cliente');
  assert.ok(lead, 'o cliente virou atendimento');
  // Marcar fechado direto não pode (a empresa pede aprovação).
  assert.equal((await api('PATCH', `/crm/leads/${lead.id}`, { who: 'Vendedor', empresa, body: { stage: 'fechado' } })).status, 403);
  const p = await api('POST', `/equipe/${empresa}/fechar`, { who: 'Vendedor', body: { leadId: lead.id, cliente: 'Cliente', value: 89.9 } });
  assert.equal(p.data.aguardando, true);
  assert.equal((await api('POST', `/equipe/aprovacoes/${p.data.id}/aprovar`, { who: 'Vendedor' })).status, 403);
  assert.equal((await api('POST', `/equipe/aprovacoes/${p.data.id}/aprovar`, { who: 'loja' })).status, 200);
  const depois = (await api('GET', '/crm/leads', { who: 'loja' })).data.find((l) => l.id === lead.id);
  assert.equal(depois.stage, 'fechado');
  assert.equal(depois.value, 89.9);
});

test('tirar o acesso: na hora o funcionário não vê mais nada da empresa', async () => {
  const lista = (await api('GET', '/empresa/equipe', { who: 'loja' })).data;
  await api('DELETE', `/empresa/equipe/${lista[0].id}`, { who: 'loja' });
  assert.equal((await api('GET', '/conversations', { who: 'Vendedor', empresa: ID.empresa })).status, 403);
  assert.equal((await api('GET', '/equipe/minhas', { who: 'Vendedor' })).data.empresas.length, 0);
});

test('funcionário sem biometria aprovada não aceita o convite nem trabalha pela empresa', async () => {
  const dir2 = mkdtempSync(join(tmpdir(), 'realys-equipe-bio-'));
  const app2 = createApp(loadConfig({ dataDir: dir2, jwtSecret: 'segredo-de-teste', exigirBiometria: true }));
  await new Promise((r) => app2.server.listen(0, '127.0.0.1', r));
  const b2 = `http://127.0.0.1:${app2.server.address().port}`;
  const call = async (method, path, token, body) => {
    const res = await fetch(b2 + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  try {
    const e = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Dona da Loja Bio', titularCpf: '52998224725', name: 'Loja Bio', doc: '11.222.333/0001-81', username: 'lojabio', email: 'lb@t.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22', segment: 'Roupas' });
    const p = await call('POST', '/auth/signup', null, { kind: 'pessoa', name: 'Sem Rosto', doc: '11144477735', username: 'semrosto', email: 'sr@t.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22' });
    assert.ok(e.data.accessToken, JSON.stringify(e.data).slice(0, 300));
    const conv = await call('POST', '/empresa/equipe', e.data.accessToken, { username: 'semrosto' });
    assert.equal(conv.status, 201, JSON.stringify(conv.data));
    assert.equal(conv.data.biometria, false);
    const termo = (await call('GET', '/equipe/minhas', p.data.accessToken)).data.termo.versao;
    const ac = await call('POST', `/equipe/convites/${conv.data.id}/aceitar`, p.data.accessToken, { termo });
    assert.equal(ac.status, 403);
    assert.equal(ac.data.code, 'biometria');
  } finally {
    await app2.close();
    rmSync(dir2, { recursive: true, force: true });
  }
});
