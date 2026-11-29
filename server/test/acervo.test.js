// Acervo livre: músicas gratuitas e perfis dos artistas vêm do servidor, nunca estão à venda,
// e só o administrador adiciona (com licença aberta e link da fonte).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir, tok;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-acervo-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false, acervoBaixar: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const r = await fetch(base + '/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'pessoa', name: 'Ana Souza', doc: '52998224725', username: 'anasouza', email: 'ana@teste.com', password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO }) });
  tok = (await r.json()).accessToken;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
const call = async (method, path, body, token = tok) => {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${data.error}`);
  return data;
};

test('acervo livre vem do servidor, com perfil e biografia, e nada é vendido', async () => {
  const a = await call('GET', '/acervo', null, null);
  assert.ok(a.artistas.length >= 1);
  const km = a.artistas.find((x) => x.id === 'ac_kevin_macleod');
  assert.ok(km.historia && km.credito && km.licenca === 'CC BY 4.0');
  assert.equal(km.musicas, 12);
  assert.ok(a.faixas.every((f) => f.free && f.license));
  assert.ok(a.faixas.some((f) => f.id === 'mu1')); // o id antigo continua (playlists e curtidas)
  const p = await call('GET', '/acervo/artistas/ac_kevin_macleod', null, null);
  assert.equal(p.albuns[0].musicas.length, 12);
  assert.equal(p.numeros.vendas, null);
  await call('POST', '/acervo/faixas/mu1/play', null, null);
  assert.equal((await call('GET', '/acervo/artistas/ac_kevin_macleod', null, null)).maisTocadas[0].id, 'mu1');
  // Comprar uma faixa do acervo: não existe à venda.
  await assert.rejects(call('POST', '/tracks/comprar', { ids: ['mu1'] }), /404/);
  // Só o administrador adiciona ao acervo.
  await assert.rejects(call('POST', '/admin/acervo/artistas', { nome: 'X', licenca: 'CC BY 4.0', credito: 'X · CC BY' }), /403|401/);
  // Ligar de novo não duplica o acervo.
  app.db && (await import('../src/acervo.js')).makeAcervo({ db: app.db, cfg: { dataDir: dir } }).semear();
  assert.equal((await call('GET', '/acervo', null, null)).faixas.length, 12);
});
