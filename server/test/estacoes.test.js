// Rádios e TVs no servidor: cadastrar com logo, aparecer para todos, seguir e avisar quem segue.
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
  dir = mkdtempSync(join(tmpdir(), 'realyz-est-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
const call = async (method, path, token, body) => {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
};
const conta = async (name, doc, username) => (await call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO })).data.accessToken;

test('estações: cadastrar, listar para todos, seguir e avisar ao vivo', async () => {
  const dono = await conta('Julio Rádio', '529.982.247-25', 'julioradio');
  const fa = await conta('Fã Ouvinte', '111.444.777-35', 'faouvinte');
  assert.equal((await call('POST', '/estacoes', dono, { kind: 'radio', name: 'Rádio X', url: 'https://site.com/pagina.html' })).status, 400); // página, não áudio
  // Sem página: não cadastra (a rádio fica na página dela, não no perfil pessoal).
  const semPag = await call('POST', '/estacoes', dono, { kind: 'radio', name: 'Sky Plus', url: 'https://stm1.voxpainel.com.br:7004/stream' });
  assert.equal(semPag.status, 400);
  assert.equal(semPag.data.code, 'precisa_pagina');
  const pag = await call('POST', '/paginas', dono, { name: 'Sky Radios', category: 'comunidade' });
  assert.equal(pag.status, 201, JSON.stringify(pag.data));
  // Página de outra pessoa: não.
  assert.equal((await call('POST', '/estacoes', fa, { kind: 'radio', name: 'Pegando', url: 'https://x.com/s.m3u', paginaId: pag.data.id })).status, 403);
  const e = await call('POST', '/estacoes', dono, { kind: 'radio', name: 'Sky Plus', url: 'https://stm1.voxpainel.com.br:7004/stream', genre: 'Variedades', logo: 'https://api.realyz.com.br/media/abc123.jpg', paginaId: pag.data.id });
  assert.equal(e.status, 200, JSON.stringify(e.data));
  assert.equal(e.data.logo, '/media/abc123.jpg');
  assert.equal(e.data.pagina.nome, 'Sky Radios');
  assert.equal(e.data.plano.emTeste, true); // 1º mês grátis
  assert.equal(e.data.plano.valor, 99.9);
  const lista = await call('GET', '/estacoes?kind=radio', fa);
  assert.equal(lista.data[0].name, 'Sky Plus');
  assert.equal(lista.data[0].mine, false);
  assert.equal((await call('POST', '/estacoes', fa, { id: e.data.id, kind: 'radio', name: 'Roubada', url: 'https://x.com/s' })).status, 403); // não é dono
  assert.equal((await call('POST', `/estacoes/${e.data.id}/seguir`, fa)).data.seguindo, true);
  const av = await call('POST', `/estacoes/${e.data.id}/aovivo`, dono, { texto: 'Programa da tarde no ar' });
  assert.equal(av.data.avisados, 1);
  assert.equal((await call('POST', `/estacoes/${e.data.id}/aovivo`, dono)).status, 429); // de novo logo em seguida, não
  // Página da estação: o dono publica o link; quem segue vê no feed; outra pessoa não publica.
  const post = await call('POST', `/estacoes/${e.data.id}/posts`, dono, { text: 'Ouça a Sky Plus ao vivo: https://realyz.com.br' });
  assert.equal(post.status, 200, JSON.stringify(post.data));
  assert.equal(post.data.avisados, 1);
  assert.equal((await call('POST', `/estacoes/${e.data.id}/posts`, fa, { text: 'Tentando postar' })).status, 403);
  assert.equal((await call('GET', `/estacoes/${e.data.id}/posts`, fa)).data[0].text, 'Ouça a Sky Plus ao vivo: https://realyz.com.br');
  assert.equal((await call('GET', '/estacoes/feed', fa)).data.length, 1);
  assert.equal((await call('DELETE', `/estacoes/${e.data.id}`, dono)).status, 200);
  assert.equal((await call('GET', '/estacoes?kind=radio', fa)).data.length, 0);
});

test('plano da rádio: vencido e sem saldo sai do ar; pagou, volta', async () => {
  const dono = await conta('Dona Rádio', '390.533.447-05', 'donaradio');
  const fa = await conta('Outro Fã', '153.509.460-56', 'outrofa');
  const pag = (await call('POST', '/paginas', dono, { name: 'Rádio Planalto', category: 'cidade' })).data;
  const e = (await call('POST', '/estacoes', dono, { kind: 'radio', name: 'Rádio Planalto', url: 'https://s.radio.com/live.m3u', paginaId: pag.id, plano: 'anual' })).data;
  assert.equal(e.plano.valor, 899.1);
  assert.equal((await call('GET', '/estacoes/planos')).data.planos[0].valor, 99.9);
  // Fim do mês grátis, sem saldo na carteira.
  app.db.prepare('UPDATE estacoes SET pago_ate = 1, gratis_ate = 1 WHERE id = ?').run(e.id);
  assert.ok(!(await call('GET', '/estacoes?kind=radio', fa)).data.some((x) => x.id === e.id)); // fora do ar
  const minha = (await call('GET', '/estacoes/minhas', dono)).data.find((x) => x.id === e.id);
  assert.equal(minha.plano.status, 'atrasado'); // o dono vê, com o aviso
  assert.equal((await call('POST', `/estacoes/${e.id}/pagar`, dono)).status, 402);
  // Pôs saldo e pagou: volta ao ar.
  const donoId = app.db.prepare("SELECT id FROM users WHERE username = 'donaradio'").get().id;
  app.db.prepare('UPDATE wallets SET balance = 100000 WHERE user_id = ?').run(donoId);
  const pago = await call('POST', `/estacoes/${e.id}/pagar`, dono);
  assert.equal(pago.status, 200, JSON.stringify(pago.data));
  assert.equal(pago.data.plano.status, 'ok');
  assert.ok((await call('GET', '/estacoes?kind=radio', fa)).data.some((x) => x.id === e.id));
  assert.equal(app.db.prepare('SELECT balance FROM wallets WHERE user_id = ?').get(donoId).balance, 100000 - 89910);
});
