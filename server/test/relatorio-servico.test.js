// Relatório do serviço: o prestador finaliza mandando o relatório com fotos; o cliente aprova ou pede
// ajuste; o ok gera o QR Code (uso único, só desse prestador, 24 h). Cliente longe manda o QR pela
// conversa e o prestador conclui pelo botão. Sem resposta em 72 h, conclui sozinho. Transporte fica de fora.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { RELATORIO } from '../src/relatorioServico.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-relatorio-'));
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
// PNG de 1×1 para as fotos do relatório.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('relatório: ajuste, aprovação com QR, QR de uso único e só do prestador; conclusão', async () => {
  const cli = await pessoa('Clara Cliente', '52998224725', 'clara');
  const ele = await pessoa('Edu Eletricista', '11144477735', 'edu');
  const out = await pessoa('Otto Outro', '39053344705', 'otto');
  await call('PUT', '/providers/me', ele.accessToken, { service: 'eletricista', functions: ['Tomadas'], price: 100, priceUnit: 'visita' });
  await call('POST', '/providers/me/location', ele.accessToken, { lat: -28.26, lng: -52.4 });
  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 500 });
  const c = await call('POST', '/calls', cli.accessToken, { providerId: ele.user.id, problem: 'Disjuntor desarmando' });

  // Antes de aceitar não manda relatório; concluir direto pelo status não vale mais.
  await assert.rejects(call('POST', `/calls/${c.id}/relatorio`, ele.accessToken, { feito: 'Troquei o disjuntor do chuveiro.' }), /Aceite/);
  await call('PATCH', `/calls/${c.id}`, ele.accessToken, { status: 'Aceito' });
  await call('PATCH', `/calls/${c.id}`, ele.accessToken, { status: 'Chegou' });
  await assert.rejects(call('PATCH', `/calls/${c.id}`, ele.accessToken, { status: 'Concluído' }), (e) => e.code === 'relatorio_obrigatorio');

  // Fotos: só as que o próprio prestador enviou.
  const fotoCli = await call('PUT', '/media', cli.accessToken, PNG, { 'Content-Type': 'image/png' });
  await assert.rejects(call('POST', `/calls/${c.id}/relatorio`, ele.accessToken, { feito: 'Troquei o disjuntor do chuveiro.', fotos: [fotoCli.url] }), /fotos/);
  const f1 = await call('PUT', '/media', ele.accessToken, PNG, { 'Content-Type': 'image/png' });
  await assert.rejects(call('POST', `/calls/${c.id}/relatorio`, cli.accessToken, { feito: 'Qualquer coisa escrita aqui.' }), /403/);
  let rel = await call('POST', `/calls/${c.id}/relatorio`, ele.accessToken, { feito: 'Troquei o disjuntor do chuveiro.', materiais: 'Disjuntor 40 A', garantia: '90 dias', fotos: [f1.url] });
  assert.equal(rel.status, 'enviado');
  assert.equal(rel.fotos.length, 1);
  assert.equal(rel.token, undefined);

  // Cliente pede ajuste; o prestador corrige e reenvia.
  rel = await call('POST', `/calls/${c.id}/relatorio/ajuste`, cli.accessToken, { motivo: 'Faltou a foto do quadro fechado.' });
  assert.equal(rel.status, 'ajuste');
  await assert.rejects(call('POST', `/calls/${c.id}/relatorio/aprovar`, cli.accessToken), /ajuste/);
  const f2 = await call('PUT', '/media', ele.accessToken, Buffer.concat([PNG, Buffer.from([0])]), { 'Content-Type': 'image/png' });
  rel = await call('POST', `/calls/${c.id}/relatorio`, ele.accessToken, { feito: 'Troquei o disjuntor do chuveiro e fechei o quadro.', fotos: [f1.url, f2.url] });
  assert.deepEqual([rel.status, rel.envios, rel.fotos.length], ['enviado', 2, 2]);

  // Aprovou: QR para o cliente. O prestador ainda não vê o token (só se o cliente mandar a distância).
  const qr = await call('POST', `/calls/${c.id}/relatorio/aprovar`, cli.accessToken);
  assert.equal(qr.status, 'aprovado');
  assert.ok(qr.token && qr.link.includes(qr.token));
  assert.ok(qr.tokenAte - Date.now() > RELATORIO.tokenMs - 60000);
  assert.equal((await call('GET', `/calls/${c.id}/relatorio`, ele.accessToken)).token, undefined);
  await assert.rejects(call('GET', `/calls/${c.id}/relatorio`, out.accessToken), /404/);

  // QR errado ou de outra conta não conclui.
  await assert.rejects(call('POST', `/calls/${c.id}/concluir`, ele.accessToken, { token: 'errado' }), (e) => e.code === 'qr_invalido');
  await assert.rejects(call('POST', `/calls/${c.id}/concluir`, out.accessToken, { token: qr.token }), /404/);
  const fim = await call('POST', `/calls/${c.id}/concluir`, ele.accessToken, { token: qr.token });
  assert.equal(fim.status, 'Concluído');
  assert.equal(fim.relatorio.status, 'concluido');
  // Uso único.
  await assert.rejects(call('POST', `/calls/${c.id}/concluir`, ele.accessToken, { token: qr.token }), /409/);
  // Concluído pelo relatório: o cliente já pode avaliar.
  await call('POST', '/ratings', cli.accessToken, { targetKind: 'call', targetId: c.id, stars: 5 });
});

test('relatório: cliente longe manda o QR pela conversa; QR vencido; 72 h sem resposta conclui sozinho; transporte fora', async () => {
  const cli = await pessoa('Lia Longe', '86288366757', 'lia');
  const enc = await pessoa('Ênio Encanador', '71428793860', 'enio');
  const moto = await pessoa('Mauro Moto', '27100155010', 'mauro');
  await call('PUT', '/providers/me', enc.accessToken, { service: 'encanador', functions: ['Vazamentos'], price: 80, priceUnit: 'visita' });
  await call('POST', '/providers/me/location', enc.accessToken, { lat: -28.26, lng: -52.4 });
  await call('PUT', '/providers/me', moto.accessToken, { service: 'motoboy', functions: ['Entregas'], price: 10, priceUnit: 'corrida' });
  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 500 });

  const c = await call('POST', '/calls', cli.accessToken, { providerId: enc.user.id, problem: 'Pia vazando' });
  await call('PATCH', `/calls/${c.id}`, enc.accessToken, { status: 'Aceito' });
  await call('POST', `/calls/${c.id}/relatorio`, enc.accessToken, { feito: 'Troquei o sifão e o vedante da pia.' });
  // Mandar o QR exige aprovar antes.
  await assert.rejects(call('POST', `/calls/${c.id}/relatorio/enviar-qr`, cli.accessToken), /Aprove/);
  await call('POST', `/calls/${c.id}/relatorio/aprovar`, cli.accessToken);
  // QR vencido: aprovar de novo gera outro.
  app.db.prepare('UPDATE service_relatorios SET token_ate = ? WHERE call_id = ?').run(Date.now() - 1000, c.id);
  const velho = app.db.prepare('SELECT token FROM service_relatorios WHERE call_id = ?').get(c.id).token;
  await assert.rejects(call('POST', `/calls/${c.id}/concluir`, enc.accessToken, { token: velho }), (e) => e.code === 'qr_vencido');
  const env = await call('POST', `/calls/${c.id}/relatorio/enviar-qr`, cli.accessToken);
  assert.notEqual(env.token, velho);
  assert.equal(env.distancia, true);
  // Chegou na conversa do prestador com o link de concluir; o prestador também vê o token agora.
  const msgs = await call('GET', `/messages/${cli.user.id}`, enc.accessToken);
  assert.ok(msgs.some((m) => m.text.includes(`realys://servico/${c.id}/concluir/${env.token}`)));
  assert.equal((await call('GET', `/calls/${c.id}/relatorio`, enc.accessToken)).token, env.token);
  assert.equal((await call('POST', `/calls/${c.id}/concluir`, enc.accessToken, { token: env.token })).status, 'Concluído');

  // Cliente que não responde: depois de 72 h o serviço se conclui sozinho.
  const c2 = await call('POST', '/calls', cli.accessToken, { providerId: enc.user.id, problem: 'Torneira pingando' });
  await call('PATCH', `/calls/${c2.id}`, enc.accessToken, { status: 'Aceito' });
  await call('POST', `/calls/${c2.id}/relatorio`, enc.accessToken, { feito: 'Troquei o reparo da torneira.' });
  app.db.prepare('UPDATE service_relatorios SET enviado_em = ? WHERE call_id = ?').run(Date.now() - RELATORIO.autoMs - 1000, c2.id);
  const lista = await call('GET', '/calls', enc.accessToken);
  const fechado = lista.find((x) => x.id === c2.id);
  assert.equal(fechado.status, 'Concluído');
  assert.equal(app.db.prepare('SELECT auto FROM service_relatorios WHERE call_id = ?').get(c2.id).auto, 1);

  // Motoboy: sem relatório (avaliação de sempre).
  const cm = await call('POST', '/calls', cli.accessToken, { providerId: moto.user.id, when: 'Hoje às 18h' });
  await call('PATCH', `/calls/${cm.id}`, moto.accessToken, { status: 'Aceito' });
  await assert.rejects(call('POST', `/calls/${cm.id}/relatorio`, moto.accessToken, { feito: 'Entrega feita no endereço.' }), /Corridas/);
  assert.equal((await call('PATCH', `/calls/${cm.id}`, moto.accessToken, { status: 'Concluído' })).status, 'Concluído');
});
