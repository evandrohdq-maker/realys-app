// Áudio gravado no computador (webm) chega para o amigo num formato que toca em qualquer celular,
// e quem está com o Realyz aberto fica sabendo na hora quando uma live entra ou sai do ar.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import mediaRoutes from '../src/routes/media.js';

let app, base, dir, ana, beto;
const temFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const call = async (m, p, t, body, type) => {
  const res = await fetch(base + p, { method: m, headers: { 'Content-Type': type || 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: body === undefined ? undefined : type ? body : JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => null) };
};
const conta = async (name, doc) => {
  const r = await call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username: name.toLowerCase() + 'audio', email: `${name}@audio.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-12-adesao-v32' });
  return { t: r.data.accessToken, id: r.data.user.id };
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-audio-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  ana = await conta('Ana', '52998224725');
  beto = await conta('Beto', '11144477735');
  await call('POST', `/friends/${beto.id}`, ana.t, {});
  await call('POST', `/friends/${ana.id}`, beto.t, {});
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
const formato = (f) => spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name:format=duration', '-of', 'csv=p=0', f]).stdout.toString().trim().split('\n');

test('áudio do computador vira m4a com duração e chega ao amigo', { skip: !temFfmpeg }, async () => {
  const f = join(dir, 'voz.webm');
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=3', '-c:a', 'libopus', f]);
  const up = await call('PUT', '/media?uso=privado', ana.t, readFileSync(f), 'audio/webm');
  assert.equal(up.status, 201, JSON.stringify(up.data));
  assert.match(up.data.url, /\.m4a$/);
  const m = await call('POST', '/messages', ana.t, { toId: beto.id, media: up.data.url, mediaType: 'audio', text: '' });
  assert.equal(m.status, 201, JSON.stringify(m.data));
  const conv = await call('GET', `/messages/${ana.id}`, beto.t);
  const l = Array.isArray(conv.data) ? conv.data : conv.data.messages || conv.data.items;
  const rec = l.find((x) => x.mediaType === 'audio');
  const r = await fetch(base + rec.media);
  assert.equal(r.headers.get('content-type'), 'audio/mp4');
  const g = join(dir, 'chegou.m4a');
  writeFileSync(g, Buffer.from(await r.arrayBuffer()));
  const [codec, dur] = formato(g);
  assert.equal(codec, 'aac');
  assert.ok(Math.abs(Number(dur) - 3) < 0.2, dur);
});

test('áudio antigo da conversa em webm é convertido ao ligar o servidor', { skip: !temFfmpeg }, async () => {
  const f = join(dir, 'antigo.webm');
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=500:duration=2', '-c:a', 'libopus', f]);
  writeFileSync(join(dir, 'media', 'md_antigo'), readFileSync(f));
  app.db.prepare("INSERT INTO media (id, owner_id, mime, size, created_at, uso, moderacao) VALUES ('md_antigo', ?, 'audio/webm', 1, ?, 'privado', 'liberado')").run(ana.id, Date.now());
  await call('POST', '/messages', ana.t, { toId: beto.id, media: '/media/md_antigo.webm', mediaType: 'audio', text: '' });
  await mediaRoutes.converterAudiosAntigos();
  assert.equal(app.db.prepare("SELECT mime FROM media WHERE id = 'md_antigo'").get().mime, 'audio/mp4');
  assert.equal(formato(join(dir, 'media', 'md_antigo'))[0], 'aac');
});

test('live que entra ou sai do ar avisa quem está com o Realyz aberto', async () => {
  const ws = new WebSocket(`${base.replace('http', 'ws')}/ws?token=${beto.t}`);
  const recados = [];
  ws.onmessage = (e) => recados.push(JSON.parse(e.data).type);
  await new Promise((r) => (ws.onopen = r));
  const l = await call('POST', '/lives', ana.t, { title: 'Subindo de nível', cat: 'gamers', source: 'tela' });
  assert.equal(l.data.cat, 'gamers');
  assert.ok((await call('GET', '/lives')).data.some((x) => x.title === 'Subindo de nível'));
  await call('POST', `/lives/${l.data.id}/end`, ana.t);
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(recados.filter((t) => t === 'lives').length, 2);
  ws.close();
});
