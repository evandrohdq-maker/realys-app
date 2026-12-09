// Guarda e limpeza de dados conforme a lei: registros de acesso, exclusão de conta com 30 dias,
// limite de espaço da conversa, limpar conversa, limite dos canais e preservação por ordem legal.
//   npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { inicioDoMesBR, proximoMesBR } from '../src/privacidade.js';

let app, base, dir;
const S = {};
async function api(method, path, { who, body, raw, type, token } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${S[who].token}`;
  if (token) h.Authorization = `Bearer ${token}`;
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
  return { status: res.status, data };
}
const signup = (who, doc, username) =>
  api('POST', '/auth/signup', { body: { kind: 'pessoa', name: who, doc, username, email: `${username}@realys.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-12-adesao-v23' } }).then((r) => {
    assert.ok(r.status < 300, JSON.stringify(r.data));
    S[who] = { token: r.data.accessToken, id: r.data.user.id };
  });
const login = (u) => api('POST', '/auth/login', { body: { login: u, password: 'senha1234' } });

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-priv-'));
  // Limite de espaço bem pequeno (≈ 2 KB) para testar sem arquivos grandes.
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'x', conversaLimiteMb: 0.002, canalMaxMsgs: 3 }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await signup('Ana', '52998224725', 'anazinha');
  await signup('Beto', '11144477735', 'betinho');
  await signup('Caio', '39053344705', 'caiozinho');
  await api('POST', `/friends/${S.Beto.id}`, { who: 'Ana' });
  await api('POST', `/friends/${S.Ana.id}`, { who: 'Beto' });
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('registros de acesso: entrada e uso ficam guardados (data, hora e IP)', async () => {
  await api('GET', '/me/exclusao', { who: 'Ana' });
  const l = app.db.prepare('SELECT evento, ip FROM registros_acesso WHERE user_id = ?').all(S.Ana.id);
  assert.ok(l.some((x) => x.evento === 'signup'), JSON.stringify(l));
  assert.ok(l.some((x) => x.evento === 'uso'));
  assert.ok(l.every((x) => x.ip));
  // Os de mais de 6 meses saem na rotina.
  app.db.prepare("INSERT INTO registros_acesso (id, user_id, ip, evento, at) VALUES ('ra_velho', ?, '1.2.3.4', 'uso', ?)").run(S.Ana.id, Date.now() - 200 * 86400000);
  app.privacidade.varrer({ forcar: true });
  assert.equal(app.db.prepare("SELECT 1 FROM registros_acesso WHERE id = 'ra_velho'").get(), undefined);
});

test('conversa: passou do limite avisa, depois de 7 dias saem as fotos mais antigas e o texto fica', async () => {
  const fotos = [];
  for (let i = 0; i < 3; i++) {
    const up = await api('PUT', '/media?uso=privado', { who: 'Ana', raw: Buffer.alloc(900, i + 1), type: 'image/png' });
    assert.ok(up.status < 300, JSON.stringify(up.data));
    const m = await api('POST', '/messages', { who: 'Ana', body: { toId: S.Beto.id, media: up.data.url, mediaType: 'imagem', text: i === 0 ? 'foto da praia' : '' } });
    assert.ok(m.status < 300, JSON.stringify(m.data));
    fotos.push(m.data.id);
  }
  const esp = (await api('GET', `/conversations/${S.Ana.id}/espaco`, { who: 'Beto' })).data;
  assert.equal(esp.passou, true, JSON.stringify(esp));
  assert.ok(esp.limparEm > Date.now() + 6 * 86400000);
  // Prazo vencido: roda a rotina.
  app.db.prepare('UPDATE conversa_espaco SET limpar_em = 1').run();
  app.privacidade.varrer({ forcar: true });
  const primeira = app.db.prepare('SELECT text, media FROM messages WHERE id = ?').get(fotos[0]);
  assert.equal(primeira.media, null);
  assert.equal(primeira.text, 'foto da praia');
  const segunda = app.db.prepare('SELECT text, media FROM messages WHERE id = ?').get(fotos[1]);
  assert.equal(segunda.media, null);
  assert.match(segunda.text, /apagado pelo limite/);
  assert.ok(app.db.prepare('SELECT media FROM messages WHERE id = ?').get(fotos[2]).media, 'a mais nova fica');
});

test('salvar e limpar conversa: some para quem limpou; quando os dois limpam, sai do servidor', async () => {
  await api('POST', '/messages', { who: 'Beto', body: { toId: S.Ana.id, text: 'oi Ana' } });
  const exp = (await api('GET', `/conversations/${S.Beto.id}/exportar`, { who: 'Ana' })).data;
  assert.ok(exp.mensagens.some((m) => m.text === 'oi Ana' && !m.eu));
  assert.equal((await api('POST', `/conversations/${S.Beto.id}/limpar`, { who: 'Ana' })).status, 200);
  assert.equal((await api('GET', `/messages/${S.Beto.id}`, { who: 'Ana' })).data.length, 0);
  assert.ok((await api('GET', `/messages/${S.Ana.id}`, { who: 'Beto' })).data.length > 0, 'para o Beto continua');
  const r = await api('POST', `/conversations/${S.Ana.id}/limpar`, { who: 'Beto' });
  assert.ok(r.data.apagadas > 0);
  const n = app.db.prepare('SELECT COUNT(*) n FROM messages WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)').get(S.Ana.id, S.Beto.id, S.Beto.id, S.Ana.id).n;
  assert.equal(n, 0);
});

test('canais: no máximo N mensagens e limpeza dos meses anteriores (com preservação)', async () => {
  const db = app.db;
  const t = Date.now();
  db.prepare("INSERT INTO espacos (id, kind, owner_id, name, codigo, created_at) VALUES ('es_t', 'arena', ?, 'Arena teste', 'TESTE1', ?)").run(S.Ana.id, t);
  db.prepare("INSERT INTO espaco_canais (id, espaco_id, kind, name, created_at) VALUES ('ch_a', 'es_t', 'texto', 'geral', ?), ('ch_b', 'es_t', 'texto', 'outro', ?)").run(t, t);
  for (let i = 0; i < 5; i++) db.prepare("INSERT INTO canal_msgs (id, canal_id, user_id, text, created_at) VALUES (?, 'ch_a', ?, ?, ?)").run('cm_' + i, S.Ana.id, 'msg ' + i, t + i);
  app.privacidade.cortarCanal('ch_a');
  assert.deepEqual(db.prepare("SELECT text FROM canal_msgs WHERE canal_id = 'ch_a' ORDER BY created_at").all().map((x) => x.text), ['msg 2', 'msg 3', 'msg 4']);
  // Mês anterior: sai; canal preservado: fica.
  const antes = inicioDoMesBR(t) - 1000;
  db.prepare("INSERT INTO canal_msgs (id, canal_id, user_id, text, created_at) VALUES ('cm_velha_a', 'ch_a', ?, 'velha', ?), ('cm_velha_b', 'ch_b', ?, 'velha', ?)").run(S.Ana.id, antes, S.Ana.id, antes);
  db.prepare("INSERT INTO preservacoes (id, tipo, alvo, motivo, created_at) VALUES ('pv_b', 'canal', 'ch_b', 'Processo 123', ?)").run(t);
  app.privacidade.varrer({ forcar: true });
  assert.equal(db.prepare("SELECT 1 FROM canal_msgs WHERE id = 'cm_velha_a'").get(), undefined);
  assert.ok(db.prepare("SELECT 1 FROM canal_msgs WHERE id = 'cm_velha_b'").get(), 'canal preservado não limpa');
  const regras = (await api('GET', '/privacidade/regras')).data;
  assert.equal(regras.canais.proxima, proximoMesBR(Date.now()));
});

test('exclusão de conta: pede com a senha, entrar de novo cancela, depois de 30 dias apaga e guarda só o que a lei pede', async () => {
  // Post e mensagem do Caio antes de excluir.
  const post = (await api('POST', '/posts', { who: 'Caio', body: { text: 'post do Caio' } })).data;
  await api('POST', `/friends/${S.Ana.id}`, { who: 'Caio' });
  await api('POST', `/friends/${S.Caio.id}`, { who: 'Ana' });
  await api('POST', '/messages', { who: 'Caio', body: { toId: S.Ana.id, text: 'tchau Ana' } });

  assert.equal((await api('POST', '/me/excluir', { who: 'Caio', body: { senha: 'errada' } })).status, 401);
  const p = await api('POST', '/me/excluir', { who: 'Caio', body: { senha: 'senha1234' } });
  assert.equal(p.status, 200, JSON.stringify(p.data));
  assert.equal(p.data.dias, 30);
  // Entrou de novo: cancela.
  const l = await login('caiozinho');
  assert.equal(l.data.exclusaoCancelada, true);
  assert.equal(app.db.prepare('SELECT exclusao_em FROM users WHERE id = ?').get(S.Caio.id).exclusao_em, null);

  // Pede de novo; com preservação legal, não apaga.
  S.Caio.token = l.data.accessToken;
  await api('POST', '/me/excluir', { who: 'Caio', body: { senha: 'senha1234' } });
  app.db.prepare('UPDATE users SET exclusao_em = 1 WHERE id = ?').run(S.Caio.id);
  app.db.prepare("INSERT INTO preservacoes (id, tipo, alvo, motivo, created_at) VALUES ('pv_caio', 'usuario', ?, 'Ofício 9', ?)").run(S.Caio.id, Date.now());
  app.privacidade.varrer({ forcar: true });
  assert.equal(app.db.prepare('SELECT excluida_em FROM users WHERE id = ?').get(S.Caio.id).excluida_em, null);

  // Sem preservação: passados os 30 dias, apaga.
  app.db.prepare("DELETE FROM preservacoes WHERE id = 'pv_caio'").run();
  const out = app.privacidade.varrer({ forcar: true });
  assert.equal(out.contasExcluidas, 1);
  const u = app.db.prepare('SELECT * FROM users WHERE id = ?').get(S.Caio.id);
  assert.equal(u.name, 'Conta excluída');
  assert.equal(u.doc, null);
  assert.equal(u.email, null);
  assert.equal(u.status, 'bloqueado');
  assert.equal((await login('caiozinho')).status, 401);
  assert.equal(app.db.prepare('SELECT removed FROM posts WHERE id = ?').get(post.id).removed, 1);
  assert.equal(app.db.prepare('SELECT 1 FROM friends WHERE a_id = ? OR b_id = ?').get(S.Caio.id, S.Caio.id), undefined);
  // A mensagem continua para a Ana, com o nome "Conta excluída".
  const conv = (await api('GET', `/messages/${S.Caio.id}`, { who: 'Ana' })).data;
  assert.ok(conv.some((m) => m.text === 'tchau Ana'));
  // Sem compra nem dinheiro: nada guardado para fins fiscais.
  assert.equal(app.db.prepare('SELECT 1 FROM retencao_legal WHERE user_id = ?').get(S.Caio.id), undefined);
});
