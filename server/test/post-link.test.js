// Conversa: anexar arquivo (PDF, Word...) e guardar a transcrição do áudio.
//   npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

let app, base, dir;
const S = {};
async function api(method, path, { who, body, raw, type } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${S[who].token}`;
  if (raw) h['Content-Type'] = type;
  else if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: raw || (body !== undefined ? JSON.stringify(body) : undefined) });
  const t = await res.text();
  let data;
  try {
    data = JSON.parse(t);
  } catch (e) {
    data = t;
  }
  return { status: res.status, data, headers: res.headers };
}
const signup = (who, doc, username) =>
  api('POST', '/auth/signup', { body: { kind: 'pessoa', name: who, doc, username, email: `${username}@realys.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-11-adesao-v22' } }).then((r) => {
    assert.ok(r.status < 300, JSON.stringify(r.data));
    S[who] = { token: r.data.accessToken, id: r.data.user.id };
  });

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-link-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'x' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await signup('Ana', '52998224725', 'anazinha');
  await signup('Beto', '11144477735', 'betinho');
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('post com link: guarda a prévia, aparece no feed e recusa link interno ou inválido', async () => {
  // Link interno (servidor) nunca é aberto.
  assert.equal((await api('POST', '/posts', { who: 'Ana', body: { text: 'olha', link: 'http://127.0.0.1:8080/admin' } })).status, 400);
  assert.equal((await api('POST', '/posts', { who: 'Ana', body: { link: 'javascript:alert(1)' } })).status, 400);
  // Venda de produto de fora: barrado (loja virtual, página de produto, link de pagamento).
  for (const l of ['https://produto.mercadolivre.com.br/MLB-123', 'https://shopee.com.br/item-x', 'https://www.amazon.com.br/dp/B0ABC', 'https://minhaloja.com.br/produto/tenis-azul', 'https://mpago.la/2xYz']) {
    const r = await api('POST', '/posts', { who: 'Ana', body: { text: 'compre aqui', link: l } });
    assert.equal(r.status, 422, l);
  }
  // Link de fora (aqui sem internet: vai só com o nome do site).
  const p = await api('POST', '/posts', { who: 'Ana', body: { text: 'Meu vídeo novo', link: 'https://exemplo.com.br/video?x=1' } });
  assert.equal(p.status, 201, JSON.stringify(p.data));
  assert.equal(p.data.link.url, 'https://exemplo.com.br/video?x=1');
  assert.equal(p.data.link.site, 'exemplo.com.br');
  // Só o link, sem texto, também pode.
  assert.equal((await api('POST', '/posts', { who: 'Ana', body: { link: 'exemplo.com.br/loja' } })).status, 201);
  const feed = (await api('GET', '/feed', { who: 'Beto' })).data;
  const lista = Array.isArray(feed) ? feed : feed.items || feed.posts || [];
  assert.ok(lista.some((x) => x.link && x.link.site === 'exemplo.com.br'), 'o link aparece no feed');
});
