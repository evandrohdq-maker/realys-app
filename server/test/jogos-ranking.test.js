// Ranking dos jogos: fase completa na frente, moedas desempatam, só melhora.
// Base copiada do robô das duas contas: faz tudo o que duas pessoas fazem uma com a outra no Realyz, do jeito que o
// app e o site fazem (mesmos endereços do servidor). Se algo quebrar, o relatório diz em português
// qual passo falhou, para corrigir antes de ir para o servidor.
//   npm test   (roda sozinho no GitHub a cada mudança no servidor)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
const S = {};
const enviados = []; // e-mails que o servidor mandaria (código do esqueci a senha)

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-jogos-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345', testDeposits: true, mail: { ready: true, send: async (m) => enviados.push(m) } }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

async function api(method, path, { who, body, headers = {}, raw } = {}) {
  const h = { ...headers };
  if (who) h.Authorization = `Bearer ${S[who].token}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    data = text;
  }
  return { status: res.status, data };
}
// passo: o que a pessoa estava fazendo (aparece no relatório se falhar).
const ok = async (passo, ...a) => {
  const r = await api(...a);
  assert.ok(r.status < 300, `FALHOU: ${passo} → ${a[0]} ${a[1]} respondeu ${r.status}: ${JSON.stringify(r.data)}`);
  return r.data;
};

const keep = (who, d) => (S[who] = { token: d.accessToken, id: d.user.id });
test('ranking dos jogos', async () => {
  keep('ana', await ok('Ana se cadastrar', 'POST', '/auth/signup', { body: { kind: 'pessoa', name: 'Ana Teste', doc: '529.982.247-25', username: 'anateste', email: 'ana@realyz.com.br', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO } }));
  keep('bia', await ok('Bia se cadastrar', 'POST', '/auth/signup', { body: { kind: 'pessoa', name: 'Bia Teste', doc: '111.444.777-35', username: 'biateste', email: 'bia@realyz.com.br', password: 'senha1234', nascimento: '1991-05-10', aceiteTermos: TERMO_ADESAO_VERSAO } }));
  const f = (who, fase, letras, moedas) => ok('mandar a fase', 'POST', '/jogos/fase', { who, body: { jogo: 'guardiao', fase, letras, moedas } });
  await f('ana', 1, 4, 900); // muitas moedas, sem a palavra
  await f('bia', 1, 6, 120); // palavra completa
  let k = await ok('ver o ranking da fase', 'GET', '/jogos/ranking?jogo=guardiao&fase=1', { who: 'ana' });
  assert.deepEqual(k.itens.map((x) => [x.nome, x.completa, x.letras, x.moedas]), [['Bia Teste', true, 6, 120], ['Ana Teste', false, 4, 900]]);
  assert.equal(k.eu.pos, 2);
  await f('bia', 1, 3, 2000); // piorou (perdeu a palavra): não troca
  await f('ana', 1, 6, 150);
  await f('ana', 2, 2, 50);
  k = await ok('ver de novo', 'GET', '/jogos/ranking?jogo=guardiao&fase=1', { who: 'bia' });
  assert.deepEqual(k.itens.map((x) => [x.nome, x.moedas]), [['Ana Teste', 150], ['Bia Teste', 120]]);
  k = await ok('ranking geral', 'GET', '/jogos/ranking?jogo=guardiao', { who: 'bia' });
  assert.deepEqual(k.itens.map((x) => [x.nome, x.completas, x.fases, x.moedas]), [['Ana Teste', 1, 2, 200], ['Bia Teste', 1, 1, 120]]);
  assert.equal(k.ultimaFase, 2);
  assert.equal((await ok('outro jogo vazio', 'GET', '/jogos/ranking?jogo=corrida', { who: 'bia' })).itens.length, 0);
  for (const body of [{ jogo: 'xadrez', fase: 1, letras: 6, moedas: 1 }, { jogo: 'guardiao', fase: 1, letras: 7, moedas: 1 }, { jogo: 'guardiao', fase: 1, letras: 6, moedas: 99999 }, { jogo: 'guardiao', fase: 1.5, letras: 6, moedas: 1 }]) assert.equal((await api('POST', '/jogos/fase', { who: 'ana', body })).status, 400);
  assert.equal((await api('GET', '/jogos/ranking?jogo=guardiao')).status, 401);
});

test('Realyz Fortaleza no ranking', async () => {
  await ok('fase defendida', 'POST', '/jogos/fase', { who: 'bia', body: { jogo: 'forte', fase: 1, letras: 6, moedas: 2583 } });
  const k = await ok('ranking da Fortaleza', 'GET', '/jogos/ranking?jogo=forte', { who: 'bia' });
  assert.deepEqual([k.itens[0].completas, k.itens[0].moedas], [1, 2583]);
});

test('Realyz Lendas: personagem guardado na conta', async () => {
  const p = (x) => ({ v: 1, criado: 1000, nome: 'Zeca', classe: 'necro', nivel: 3, xpT: 500, fase: 2, itens: [], ...x });
  assert.equal((await ok('abrir sem personagem', 'GET', '/jogos/lendas', { who: 'ana' })).dados, null);
  await ok('guardar', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: p() } });
  const velho = await ok('outro aparelho com menos XP', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: p({ xpT: 100, nivel: 1 }) } });
  assert.equal(velho.guardado, false, 'o aparelho atrasado não apaga o progresso');
  let g = await ok('abrir de novo', 'GET', '/jogos/lendas', { who: 'ana' });
  assert.deepEqual([g.dono, g.dados.nivel, g.dados.xpT], [S.ana.id, 3, 500]);
  assert.equal((await ok('ver o da Bia', 'GET', '/jogos/lendas', { who: 'bia' })).dados, null, 'cada conta só vê o seu');
  await ok('criar outro personagem', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: p({ criado: 2000, nome: 'Lia', classe: 'elfo', nivel: 0, xpT: 0, fase: 1 }) } });
  g = await ok('abrir o novo', 'GET', '/jogos/lendas', { who: 'ana' });
  assert.deepEqual([g.dados.nome, g.dados.reserva.map((h) => h.nome)], ['Lia', ['Zeca']], 'herói novo não apaga o antigo');
  // vários heróis: voltar a jogar com um mais antigo também vale, e o conjunto antigo não apaga o novo
  await ok('trocar para o herói mais antigo', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: p({ troca: 3000, reserva: [p({ criado: 2000, nome: 'Lia', classe: 'elfo' })] }) } });
  g = await ok('abrir depois da troca', 'GET', '/jogos/lendas', { who: 'ana' });
  assert.deepEqual([g.dados.nome, g.dados.reserva[0].nome], ['Zeca', 'Lia']);
  await ok('aparelho que ainda não viu a troca', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: p({ criado: 2000, nome: 'Lia', classe: 'elfo', xpT: 9000 }) } });
  g = await ok('os dois heróis continuam, e o progresso também', 'GET', '/jogos/lendas', { who: 'ana' });
  assert.deepEqual([g.dados.nome, g.dados.reserva[0].nome, g.dados.reserva[0].xpT], ['Zeca', 'Lia', 9000]);
  // herói criado em outro aparelho que nem tinha recebido os antigos
  await ok('criar no computador', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: p({ criado: 4000, troca: 4000, nome: 'Bruno', xpT: 0 }) } });
  g = await ok('abrir no celular', 'GET', '/jogos/lendas', { who: 'ana' });
  assert.deepEqual([g.dados.nome, g.dados.reserva.map((h) => h.nome).sort()], ['Bruno', ['Lia', 'Zeca']]);
  await ok('apagar um', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: p({ criado: 4000, troca: 5000, nome: 'Bruno', xpT: 0, apagados: [2000], reserva: [p()] }) } });
  await ok('celular atrasado ainda com o apagado', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: p({ troca: 3000, reserva: [p({ criado: 2000, nome: 'Lia', classe: 'elfo', xpT: 9000 })] }) } });
  g = await ok('abrir depois de apagar', 'GET', '/jogos/lendas', { who: 'ana' });
  assert.deepEqual([g.dados.nome, g.dados.reserva.map((h) => h.nome)], ['Bruno', ['Zeca']], 'apagado não volta');
  for (const ruim of [p({ nivel: 1001 }), p({ classe: 'x' }), p({ nome: '' }), p({ itens: ['x'.repeat(6500000)] }), p({ troca: 'x' }), [], 'oi']) assert.equal((await api('POST', '/jogos/lendas', { who: 'ana', body: { dados: ruim } })).status, 400);
  // Mesma XP, mas guardou itens no depósito e comprou casa: vale o mexido por último, mesmo se o aparelho parado mandar depois.
  const rico = p({ troca: 6000, mexeu: 9000, depo: [{ id: 'i1', n: 'Espada' }], casas: ['0:1'] });
  await ok('guardar no depósito', 'POST', '/jogos/lendas', { who: 'bia', body: { dados: rico } });
  await ok('aparelho parado manda o antigo', 'POST', '/jogos/lendas', { who: 'bia', body: { dados: p({ troca: 7000, mexeu: 8000, depo: [], casas: [] }) } });
  g = await ok('depósito e casa continuam', 'GET', '/jogos/lendas', { who: 'bia' });
  assert.deepEqual([g.dados.depo.length, g.dados.casas, g.conta], [1, ['0:1'], 'biateste']);
  // Cópia de segurança: cada conta com as suas, e o herói apagado também fica guardado.
  const c = (who) => app.db.prepare('SELECT criado, dados FROM jogos_lendas_copias WHERE user_id = ? ORDER BY criado').all(S[who].id);
  assert.equal(JSON.parse(c('bia')[0].dados).depo.length, 1);
  assert.ok(c('ana').some((x) => x.criado === 2000));
  await ok('masmorra vencida no ranking', 'POST', '/jogos/fase', { who: 'ana', body: { jogo: 'lendas', fase: 1, letras: 6, moedas: 200 } });
  assert.equal((await ok('ranking do Lendas', 'GET', '/jogos/ranking?jogo=lendas', { who: 'ana' })).itens[0].completas, 1);
});

test('tabela de todos os jogadores do Lendas', async () => {
  const h = (o) => ({ nome: 'Rex', classe: 'guerreiro', raca: 'orc', nivel: 5, xpT: 500, fase: 1, criado: 11, venc: [], sk: {}, ...o });
  await ok('herói da Ana', 'POST', '/jogos/lendas', { who: 'ana', body: { dados: h({ criado: 5000, troca: 9e5, nome: 'Alta', nivel: 60, xpT: 90000, venc: [1, 2, 2, 3], sk: { espada: [40, 0] }, reserva: [h({ criado: 6000, nome: 'Funda', nivel: 20, xpT: 70, venc: [1, 2, 3, 4, 5, 6], sk: { magia: [77, 1] } })] }) } });
  await ok('herói da Bia', 'POST', '/jogos/lendas', { who: 'bia', body: { dados: h({ criado: 7000, nome: 'Bela', nivel: 40, xpT: 800, venc: [1, 2, 3, 4], sk: { espada: [55, 0], escudo: [30, 0] } }) } });
  const t = (q, who = 'bia') => ok('abrir a tabela', 'GET', '/jogos/lendas/ranking?' + q, { who });
  let k = await t('por=nivel');
  assert.deepEqual(k.itens.map((x) => [x.pos, x.heroi, x.nivel, x.eu]), [[1, 'Alta', 60, false], [2, 'Bela', 40, true]]);
  assert.equal(k.jogadores, 2);
  k = await t('por=masmorras');
  assert.deepEqual(k.itens.map((x) => [x.heroi, x.masm]), [['Funda', 6], ['Bela', 4]], 'vale o melhor herói de cada pessoa, sem contar masmorra repetida');
  k = await t('por=skills');
  assert.deepEqual(k.itens.map((x) => [x.heroi, x.skill, x.valor]), [['Funda', 'magia', 77], ['Bela', 'espada', 55]]);
  k = await t('por=skills&sk=espada');
  assert.deepEqual(k.itens.map((x) => [x.heroi, x.valor]), [['Bela', 55], ['Alta', 40]]);
  assert.equal((await t('por=nada&de=xx')).por, 'nivel');
  assert.equal(JSON.stringify(k).includes(S.ana.id), false, 'não mostra o número da conta');
});

test('Blocos e Ascensão também têm ranking', async () => {
  const pts = (who, moedas) => ok('mandar o recorde', 'POST', '/jogos/fase', { who, body: { jogo: 'blocos', fase: 1, letras: 6, moedas } });
  await pts('ana', 8200);
  await pts('ana', 500);
  await pts('bia', 15300);
  let k = await ok('ranking do Blocos', 'GET', '/jogos/ranking?jogo=blocos', { who: 'ana' });
  assert.deepEqual(k.itens.map((x) => [x.nome, x.moedas]), [['Bia Teste', 15300], ['Ana Teste', 8200]]);
  assert.equal((await api('POST', '/jogos/fase', { who: 'ana', body: { jogo: 'guardiao', fase: 1, letras: 6, moedas: 9000 } })).status, 400);
  const poe = (id, nome, nivel, torre) => app.db.prepare('INSERT INTO rpg_personagens (user_id, nome, classe, nivel, torre, criado, visto) VALUES (?,?,?,?,?,1,1)').run(id, nome, 'guerreiro', nivel, torre);
  poe(S.ana.id, 'Aninha', 12, 3);
  poe(S.bia.id, 'Biazinha', 9, 8);
  k = await ok('ranking do Ascensão', 'GET', '/jogos/ranking?jogo=ascensao', { who: 'bia' });
  assert.deepEqual(k.itens.map((x) => [x.pos, x.nome, x.nivel, x.torre, x.eu]), [[1, 'Aninha', 12, 3, false], [2, 'Biazinha', 9, 8, true]]);
});

test('Realyz Lendas: herói de qualquer profissão fica guardado na conta', async () => {
  let n = 5e6;
  for (const classe of ['guerreiro', 'elfo', 'mago', 'necro', 'druida', 'paladino', 'ladrao', 'assassino', 'monge']) {
    const dados = { v: 1, criado: ++n, troca: n, nome: 'Teste', classe, nivel: 3, xpT: 500, fase: 1, itens: [] };
    await ok('guardar ' + classe, 'POST', '/jogos/lendas', { who: 'bia', body: { dados } });
    assert.equal((await ok('abrir ' + classe, 'GET', '/jogos/lendas', { who: 'bia' })).dados.classe, classe);
  }
});
