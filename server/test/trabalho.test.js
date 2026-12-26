// Perfil de trabalho com CNPJ do próprio CPF: sem ele, nada de prestar serviço nem vender como artista.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir, token;
const receita = {
  '11222333000181': { razao_social: '11.222.333 ANA TRABALHO', descricao_situacao_cadastral: 'ATIVA', qsa: [] },
  '11444777000161': { razao_social: 'OUTRA PESSOA LTDA', descricao_situacao_cadastral: 'ATIVA', qsa: [{ nome_socio: 'FULANO', cnpj_cpf_do_socio: '***111111**' }] },
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-trab-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', exigirCnpjTrabalho: true, consultaCnpj: async (c) => receita[c] || { naoExiste: true } }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
const api = async (method, path, body) => {
  const h = token ? { Authorization: `Bearer ${token}` } : {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
};

test('sem CNPJ não vira prestador; CNPJ de outra pessoa é recusado; o próprio libera', async () => {
  token = (await api('POST', '/auth/signup', { kind: 'pessoa', name: 'Ana Trabalho', doc: '529.982.247-25', username: 'anatrab', email: 'anatrab@x.com', password: 'senha1234', nascimento: '1990-01-01', aceiteTermos: TERMO_ADESAO_VERSAO })).data.accessToken;
  const prov = { service: 'eletricista', functions: ['tomadas'], price: 80, priceUnit: 'visita' };
  assert.equal((await api('PUT', '/providers/me', prov)).data.code, 'sem_cnpj', 'FALHOU: virou prestador sem CNPJ');
  assert.equal((await api('POST', '/me/trabalho', { tipo: 'prestador', cnpj: '11.444.777/0001-61', nome: 'Ana Elétrica' })).data.code, 'cnpj_outro_titular', 'FALHOU: aceitou CNPJ de outra pessoa');
  const ok = await api('POST', '/me/trabalho', { tipo: 'prestador', cnpj: '11.222.333/0001-81', nome: 'Ana Elétrica' });
  assert.equal(ok.status, 201);
  assert.equal(ok.data[0].status, 'ativo');
  assert.ok((await api('PUT', '/providers/me', prov)).status < 300, 'FALHOU: com o CNPJ certo ainda não virou prestador');
  assert.equal((await api('POST', '/tracks', { title: 'x' })).data.code, 'sem_cnpj', 'FALHOU: publicou música sem perfil de artista');
});

test('live é livre, mas presente só para criador com CNPJ; receita só para saúde com CNPJ', async () => {
  const anaToken = token;
  // A Ana abre uma live (qualquer um pode).
  const live = await api('POST', '/lives', { title: 'Minha live', topic: 'conversa' });
  assert.ok(live.status < 300, 'FALHOU: live travada sem CNPJ');
  // Outra pessoa tenta mandar presente: a Ana não tem perfil de criador.
  token = (await api('POST', '/auth/signup', { kind: 'pessoa', name: 'Beto Fã', doc: '111.444.777-35', username: 'betofa', email: 'beto@x.com', password: 'senha1234', nascimento: '1990-01-01', aceiteTermos: TERMO_ADESAO_VERSAO })).data.accessToken;
  const g = await api('POST', `/lives/${live.data.id}/gifts`, { gift: Object.keys({ rosa: 1 })[0] });
  assert.equal(g.data.code, 'host_sem_cnpj', 'FALHOU: criador sem CNPJ recebeu presente');
  // Receita sem perfil de saúde.
  token = anaToken;
  assert.equal((await api('POST', '/documentos', { tipo: 'receita', hash: 'a'.repeat(32) })).data.code, 'sem_cnpj', 'FALHOU: receita sem perfil de saúde');
});

test('trocar de profissão e encerrar o perfil de prestador (a nota volta se a pessoa voltar)', async () => {
  const entrar = async (login) => { token = null; const d = (await api('POST', '/auth/login', { login, password: 'senha1234' })).data; token = d.accessToken; return d.user.id; };
  const ana = await entrar('anatrab');
  const mecanico = { service: 'mecanico', functions: ['Troca de óleo'], price: 100, priceUnit: 'serviço' };
  app.db.prepare('UPDATE providers SET available = 1, auto_horario = 1, rating = 4, rating_count = 2 WHERE user_id = ?').run(ana);
  const chamado = (st) => app.db.prepare("INSERT INTO service_calls (id, client_id, provider_id, service, status, created_at, updated_at) VALUES ('ch-t', ?, ?, 'eletricista', ?, 1, 1) ON CONFLICT(id) DO UPDATE SET status = excluded.status").run('realys', ana, st);
  chamado('Aceito');
  assert.equal((await api('PUT', '/providers/me', mecanico)).data.code, 'servico_aberto', 'FALHOU: trocou de profissão com serviço em aberto');
  assert.equal((await api('DELETE', '/me/trabalho/prestador')).data.code, 'servico_aberto', 'FALHOU: encerrou com serviço em aberto');
  chamado('Concluído');
  const m = await api('PUT', '/providers/me', mecanico);
  assert.equal(m.data.service, 'mecanico');
  assert.equal(m.data.available, false, 'trocou: fica indisponível até ligar de novo');
  assert.equal(m.data.rating, 4, 'a nota continua na troca');

  const fim = await api('DELETE', '/me/trabalho/prestador');
  assert.equal(fim.data.find((p) => p.tipo === 'prestador').status, 'encerrado');
  assert.equal((await api('GET', `/providers/${ana}`)).status, 404, 'FALHOU: encerrado continua aparecendo');
  const eu = (await api('GET', '/me')).data.user;
  assert.ok(!eu.trabalho.includes('prestador') && !(eu.roles || []).includes('prestador'));
  assert.equal((await api('PUT', '/providers/me', mecanico)).data.code, 'sem_cnpj');
  // Cliente avalia um serviço feito antes de a Ana encerrar.
  const beto = await entrar('betofa');
  app.db.prepare("UPDATE service_calls SET client_id = ? WHERE id = 'ch-t'").run(beto);
  assert.equal((await api('POST', '/ratings', { targetKind: 'call', targetId: 'ch-t', stars: 1 })).status, 201);

  await entrar('anatrab');
  assert.equal((await api('POST', '/me/trabalho', { tipo: 'prestador', cnpj: '11.222.333/0001-81', nome: 'Ana Mecânica' })).status, 201);
  const volta = await api('PUT', '/providers/me', mecanico);
  assert.equal(volta.data.rating, 3, 'voltou com a nota de antes');
  assert.equal(volta.data.ratingCount, 3);
  assert.ok((await api('GET', '/me')).data.user.roles.includes('prestador'));
});
