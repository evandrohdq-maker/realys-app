// Artista importa a música em qualquer formato de áudio (não só por link).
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
  dir = mkdtempSync(join(tmpdir(), 'realys-musup-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false, acervoBaixar: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const r = await fetch(base + '/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'pessoa', name: 'Bia Lima', doc: '52998224725', username: 'bialima', email: 'bia@teste.com', password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO }) });
  tok = (await r.json()).accessToken;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
const subir = async (mime, q = '?musica=1') => {
  const res = await fetch(base + '/media' + q, { method: 'PUT', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': mime }, body: Buffer.concat([Buffer.from('ID3'), Buffer.alloc(4000, 7), Buffer.from(mime)]) });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

test('música do artista: MP3, M4A (com outros nomes), OPUS, WMA e OGG são aceitos', async () => {
  for (const mime of ['audio/mpeg', 'audio/mp3', 'audio/x-m4a', 'audio/opus', 'audio/x-ms-wma', 'audio/ogg', 'audio/flac']) {
    const r = await subir(mime);
    assert.equal(r.status, 201, `${mime}: ${JSON.stringify(r.body)}`);
    assert.equal(r.body.type, 'audio');
  }
  const mp3 = await subir('audio/mp3');
  assert.match(mp3.body.url, /\.mp3$/);
  // Tipo que não é áudio continua recusado.
  assert.equal((await subir('application/x-msdownload')).status, 415);
});
