// Turbinar: paga na hora, cobra só o entregue (R$ 8 por mil visualizações ou R$ 0,40 por clique; filtrado
// R$ 10 / R$ 0,50) e devolve o resto. Classe, lugares, área por cidade e raio, idade e interesses.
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
  dir = mkdtempSync(join(tmpdir(), 'realys-tb-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
async function call(method, path, token, body, okStatus = true) {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (okStatus && !res.ok) throw new Error(`${res.status} ${data.error}`);
  return okStatus ? data : { status: res.status, data };
}
const pessoa = (name, doc, username) => call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });
const saldo = async (t) => (await call('GET', '/wallet', t)).balance;

test('turbinar: valores, cobrança pelo entregue e devolução', async () => {
  const v = await call('GET', '/turbinar/valores');
  assert.equal(v.cpm, 8);
  assert.equal(v.cpmFiltrado, 10);
  assert.equal(v.minDia, 5);
  const dono = await pessoa('Dona do Reel', '52998224725', 'donareel');
  const fa = await pessoa('Fã Um', '11144477735', 'fa1');
  await call('POST', '/wallet/deposit', dono.accessToken, { amount: 100 });

  assert.equal((await call('POST', '/turbinar', dono.accessToken, { alvo: 'reel1', classe: 'moda', objetivo: 'seguidores', porDia: 2, dias: 1 }, false)).status, 400); // abaixo do mínimo
  const b = await call('POST', '/turbinar', dono.accessToken, { alvo: 'reel1', alvoTipo: 'reel', classe: 'moda', objetivo: 'seguidores', porDia: 5, dias: 1 });
  assert.equal(b.total, 5);
  assert.equal(b.estimativa.visualizacoes, 625);
  assert.equal(await saldo(dono.accessToken), 95);

  const lista = await call('GET', '/turbinados?tipo=reel&lugar=reels', fa.accessToken);
  assert.equal(lista.length, 1);
  await call('POST', `/turbinar/${b.id}/evento`, fa.accessToken, { tipo: 'view' });
  await call('POST', `/turbinar/${b.id}/evento`, fa.accessToken, { tipo: 'view' }); // repetido não conta
  await call('POST', `/turbinar/${b.id}/evento`, fa.accessToken, { tipo: 'seguidor' });
  const meus = await call('GET', '/turbinar', dono.accessToken);
  assert.equal(meus[0].views, 1);
  assert.equal(meus[0].seguidores, 1);

  // Parar: 1 visualização custou R$ 0,008 → arredonda para 1 centavo; volta R$ 4,99.
  const parado = await call('POST', `/turbinar/${b.id}/parar`, dono.accessToken);
  assert.equal(parado.status, 'parado');
  assert.equal(parado.devolvido, 4.99);
  assert.equal(await saldo(dono.accessToken), 99.99);
});

test('anúncio no lugar certo: classe, área por cidade e raio, idade e interesses', async () => {
  const loja = await pessoa('Pousada Sol', '39053344705', 'pousadasol');
  const rest = await pessoa('Lanche Bom', '15350946056', 'lanchebom');
  const ver = await pessoa('Vera Souza', '86288366757', 'verasouza');
  await call('POST', '/wallet/deposit', loja.accessToken, { amount: 100 });
  await call('POST', '/wallet/deposit', rest.accessToken, { amount: 100 });
  const PF = { lat: -28.2628, lng: -52.4067 }; // Passo Fundo
  // Raio acima de 15 km e área sem cidade: não aceita.
  assert.equal((await call('POST', '/turbinar', loja.accessToken, { alvo: 'h1', classe: 'hospedagem', objetivo: 'cliques', porDia: 5, dias: 1, areas: [{ ...PF, raio: 30, cidade: 'Passo Fundo' }] }, false)).status, 400);
  assert.equal((await call('POST', '/turbinar', loja.accessToken, { alvo: 'h1', objetivo: 'cliques', porDia: 5, dias: 1 }, false)).status, 400); // sem classe
  const hosp = await call('POST', '/turbinar', loja.accessToken, { alvo: 'h1', classe: 'hospedagem', objetivo: 'cliques', porDia: 5, dias: 1, areas: [{ ...PF, raio: 10, cidade: 'Passo Fundo' }] });
  assert.equal(hosp.cpm, 8);
  const comida = await call('POST', '/turbinar', rest.accessToken, { alvo: 'c1', classe: 'comida', objetivo: 'cliques', porDia: 5, dias: 1, publico: 'filtrado', idadeMin: 18, idadeMax: 30 });
  assert.equal(comida.cpm, 10); // filtrado custa mais
  assert.equal(comida.cpc, 0.5);
  const ids = async (q) => (await call('GET', `/turbinados?${q}`, ver.accessToken)).map((x) => x.id).sort();

  // Vera nasceu em 1990 (36 anos): fora da idade do anúncio de comida.
  // Procurando hospedagem em Passo Fundo: só hospedagem (nunca comida).
  assert.deepEqual(await ids(`lugar=hospedagem&lat=${PF.lat}&lng=${PF.lng}&cidade=Passo%20Fundo`), [hosp.id]);
  // Na mesma cidade, mas fora do raio (≈ 20 km): não aparece.
  assert.deepEqual(await ids(`lugar=hospedagem&lat=${PF.lat - 0.18}&lng=${PF.lng}&cidade=Passo%20Fundo`), []);
  // Dentro do raio, mas o app disse outra cidade: não aparece.
  assert.deepEqual(await ids(`lugar=hospedagem&lat=${PF.lat}&lng=${PF.lng}&cidade=Marau`), []);
  // Sem localização: anúncio com área não aparece.
  assert.deepEqual(await ids('lugar=hospedagem'), []);
  // Procurando comida: hospedagem não aparece; comida filtrada por idade também não (36 anos).
  assert.deepEqual(await ids(`lugar=comida&lat=${PF.lat}&lng=${PF.lng}&cidade=Passo%20Fundo`), []);
  // Carrinho e pagamento: nenhum anúncio.
  assert.deepEqual(await ids(`lugar=carrinho&lat=${PF.lat}&lng=${PF.lng}&cidade=Passo%20Fundo`), []);
  // Notícias: nenhum anúncio (os anúncios ficam no feed do Início).
  assert.deepEqual(await ids(`lugar=noticias&lat=${PF.lat}&lng=${PF.lng}&cidade=Passo%20Fundo`), []);
  // Lugar de passeio (Início) aceita qualquer classe.
  assert.deepEqual(await ids(`lugar=inicio&lat=${PF.lat}&lng=${PF.lng}&cidade=passo fundo`), [hosp.id]);

  // Interesse: procurou hospedagem; o anúncio filtrado por interesse em hospedagem aparece no Início.
  const filtroInt = await call('POST', '/turbinar', rest.accessToken, { alvo: 'c2', classe: 'comida', objetivo: 'cliques', porDia: 5, dias: 1, publico: 'filtrado', interesses: ['hospedagem'] });
  const filtroOutro = await call('POST', '/turbinar', rest.accessToken, { alvo: 'c3', classe: 'comida', objetivo: 'cliques', porDia: 5, dias: 1, publico: 'filtrado', interesses: ['pets'] });
  const inicio = await ids('lugar=inicio');
  assert.ok(inicio.includes(filtroInt.id));
  assert.ok(!inicio.includes(filtroOutro.id));

  // Viu uma vez: não aparece de novo para a mesma pessoa.
  await call('POST', `/turbinar/${filtroInt.id}/evento`, ver.accessToken, { tipo: 'view' });
  assert.ok(!(await ids('lugar=inicio')).includes(filtroInt.id));

  // Variedade: viu um de comida hoje → nos lugares de passeio não vem outro de comida nas próximas 24 h;
  // hospedagem (outra classe) continua aparecendo.
  const outraComida = await call('POST', '/turbinar', rest.accessToken, { alvo: 'c4', classe: 'comida', objetivo: 'cliques', porDia: 5, dias: 1 });
  const inicio2 = await ids(`lugar=inicio&lat=${PF.lat}&lng=${PF.lng}&cidade=Passo%20Fundo`);
  assert.ok(!inicio2.includes(outraComida.id));
  assert.ok(inicio2.includes(hosp.id));
  // Mas procurando comida, aparece (a pessoa está procurando aquilo).
  assert.ok((await ids('lugar=comida')).includes(outraComida.id));

  // O interesse vale só 2 dias: depois disso, o anúncio filtrado por interesse some.
  const filtro2 = await call('POST', '/turbinar', rest.accessToken, { alvo: 'c5', classe: 'pets', objetivo: 'cliques', porDia: 5, dias: 1, publico: 'filtrado', interesses: ['hospedagem'] });
  assert.ok((await ids('lugar=inicio')).includes(filtro2.id));
  app.db.prepare('UPDATE interesses SET at = ? WHERE user_id = ?').run(Date.now() - 3 * 86400000, ver.user.id);
  assert.ok(!(await ids('lugar=inicio')).includes(filtro2.id));
  // Uma semana depois: volta por 1 dia (a lembrada) e some de novo.
  app.db.prepare('UPDATE interesses SET at = ? WHERE user_id = ?').run(Date.now() - 7.5 * 86400000, ver.user.id);
  assert.ok((await ids('lugar=inicio')).includes(filtro2.id));
  app.db.prepare('UPDATE interesses SET at = ? WHERE user_id = ?').run(Date.now() - 9 * 86400000, ver.user.id);
  assert.ok(!(await ids('lugar=inicio')).includes(filtro2.id));
});
