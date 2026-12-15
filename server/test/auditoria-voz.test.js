// Ligação de auditoria gravada: o vendedor inicia pela conversa, o cliente atende, o servidor grava as
// duas vozes e junta num MP3 que vai sozinho para o pedido. O ffmpeg aqui é de mentira (escreve o arquivo).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { EventEmitter } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

const chamadas = [];
function fakeSpawn(bin, args) {
  const p = new EventEmitter();
  const out = args[args.length - 1];
  chamadas.push(args);
  const fechar = () => { writeFileSync(out, Buffer.from('ID3-audio')); setTimeout(() => p.emit('close', 0), 5); };
  p.stdin = { write: (x) => x === 'q' && fechar() };
  p.kill = () => {};
  if (args.includes('-filter_complex') || args.includes('copy')) setTimeout(fechar, 5); // juntar as vozes
  return p;
}
let app, base, dir;
const T = {}, ID = {};
async function api(method, path, { who, body, empresa } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${T[who]}`;
  if (empresa) h['X-Realyz-Empresa'] = empresa;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const ok = async (...a) => { const r = await api(...a); assert.ok(r.status < 300, `${a[1]}: ${r.status} ${JSON.stringify(r.data)}`); return r.data; };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-aud-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false, videoUrl: 'https://video.teste', videoSecret: 'segredo-video', spawnGravador: fakeSpawn }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const e = await ok('POST', '/auth/signup', { body: { kind: 'empresa', titularNome: 'Titular', titularCpf: '52998224725', name: 'Coprel Teste', doc: '11.222.333/0001-81', username: 'coprel', email: 'c@t.com', password: 'senha1234', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Internet' } });
  T.op = e.accessToken; ID.op = e.user.id;
  for (const [n, d, u] of [['Vera Vendedora', '11144477735', 'vera'], ['Caio Cliente', '39053344705', 'caio']]) {
    const x = await ok('POST', '/auth/signup', { body: { kind: 'pessoa', name: n, doc: d, username: u, email: `${u}@t.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO } });
    T[n] = x.accessToken; ID[n] = x.user.id;
  }
  app.db.prepare("INSERT INTO biometria (id, user_id, status, decided_at, updated_at) VALUES ('b1', ?, 'aprovado', ?, ?)").run(ID['Caio Cliente'], Date.now(), Date.now());
});
after(async () => { await app.close(); rmSync(dir, { recursive: true, force: true }); });

test('auditoria: liga pela conversa, cliente atende, gravação vai para o pedido', async () => {
  const conv = await ok('POST', '/empresa/equipe', { who: 'op', body: { username: 'vera', perms: { atender: true, fechar: true }, vinculo: 'clt' } });
  const empresa = conv.companyId;
  const m = await ok('GET', '/equipe/minhas', { who: 'Vera Vendedora' });
  await ok('POST', `/equipe/convites/${conv.id}/aceitar`, { who: 'Vera Vendedora', body: { termo: m.termo.versao } });
  const plano = await ok('POST', '/internet/planos', { who: 'op', body: { nome: 'Fibra 300', velocidade: '300 Mega', preco: 89.9 } });
  await ok('PUT', '/internet/operadora', { who: 'op', body: { contratoModelo: 'CONTRATO {{cliente.nome}} '.repeat(20), auditoria: true } });

  // Sem pedido, a auditoria não começa.
  assert.equal((await api('POST', '/internet/auditoria/ligar', { who: 'Vera Vendedora', empresa, body: { clienteId: ID['Caio Cliente'] } })).data.code, 'sem_pedido');
  const ped = await ok('POST', `/internet/planos/${plano.id}/contratar`, { who: 'Caio Cliente', body: { aceiteDados: true, aceiteContrato: true, endereco: 'Rua B, 20, Centro', cep: '98300-000' } });

  // Vera inicia pela conversa: recebe o envio da voz dela e o endereço para ouvir o cliente.
  const lig = await ok('POST', '/internet/auditoria/ligar', { who: 'Vera Vendedora', empresa, body: { clienteId: ID['Caio Cliente'] } });
  assert.match(lig.whip, /\/aud\/aud_[\w-]+\/v\/whip$/);
  assert.match(lig.whep, /\/aud\/aud_[\w-]+\/c\/whep$/);
  // O servidor de vídeo pergunta se pode: Vera manda no "v", e não no "c".
  const auth = (token, path, action) => api('POST', `/video/auth?k=segredo-video`, { body: { token, path, action } });
  assert.equal((await auth(lig.tokenEnvio, `aud/${lig.id}/v`, 'publish')).status, 200);
  assert.equal((await auth(lig.tokenEnvio, `aud/${lig.id}/c`, 'publish')).status, 401);
  // Outra pessoa não atende a ligação do Caio.
  assert.equal((await api('POST', `/internet/auditorias/${lig.id}/atender`, { who: 'Vera Vendedora' })).status, 403);
  const at = await ok('POST', `/internet/auditorias/${lig.id}/atender`, { who: 'Caio Cliente' });
  assert.match(at.whip, /\/c\/whip$/);
  assert.equal((await auth(at.tokenOuvir, `aud/${lig.id}/v`, 'read')).status, 200);
  await esperar(2300); // o gravador começa 2 s depois de o cliente atender
  assert.equal(chamadas.filter((a) => String(a[4] || '').includes('/hls/aud/')).length, 2);

  // Desligou: as duas vozes viram um MP3 no pedido.
  await ok('POST', `/internet/auditorias/${lig.id}/encerrar`, { who: 'Vera Vendedora', empresa });
  await esperar(200);
  const p = await ok('GET', `/internet/pedidos/${ped.id}`, { who: 'op' });
  assert.equal(p.auditoria.feita, true);
  assert.ok(p.historico.some((h) => /gravada pelo Realyz/.test(h.texto)));
  assert.ok(chamadas.some((a) => a.includes('-filter_complex')));
  // Ligação terminada: o servidor de vídeo não deixa mais mandar voz.
  assert.equal((await auth(lig.tokenEnvio, `aud/${lig.id}/v`, 'publish')).status, 401);
  // Com a gravação, a operadora aprova.
  assert.equal((await ok('PATCH', `/internet/pedidos/${ped.id}`, { who: 'op', body: { status: 'aprovado' } })).status, 'aprovado');
});
