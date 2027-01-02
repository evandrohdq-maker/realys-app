// Herói de presente (nível 500): entra na conta certa, sem mexer nos outros heróis, e fica fora do ranking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { ajustaLendas, AJUSTES } from '../src/lendasAjustes.js';
import { juntaLendas, herois } from '../src/lendasJunta.js';
import { itemPossivel } from '../src/lendasItens.js';
import { makeRanking } from '../src/lendasRanking.js';

test('cria o herói na conta certa, uma vez só, com pontos livres e fora do ranking', () => {
  const db = new DatabaseSync(':memory:');
  db.exec("CREATE TABLE users (id TEXT, username TEXT, name TEXT, photo TEXT, privacy TEXT, teste INTEGER, status TEXT); CREATE TABLE jogos_lendas (user_id TEXT PRIMARY KEY, criado INTEGER, xp_total INTEGER, nivel INTEGER, dados TEXT, updated_at INTEGER); CREATE TABLE jogos_ajustes (id TEXT PRIMARY KEY, user_id TEXT, antes TEXT, em INTEGER)");
  const velho = { nome: 'Bira', criado: 10, classe: 'mago', nivel: 40, xpT: 9e4, venc: [1, 2] };
  db.prepare("INSERT INTO users VALUES ('u1','bira','Bira',NULL,'todos',0,'ativo')").run();
  db.prepare('INSERT INTO jogos_lendas VALUES (?,?,?,?,?,1)').run('u1', 10, 9e4, 40, JSON.stringify(velho));
  db.prepare('INSERT INTO jogos_lendas VALUES (?,?,?,?,?,1)').run('u2', 11, 9e4, 40, JSON.stringify({ ...velho, nome: 'Birinha', criado: 11 }));
  const lista = [{ id: 'p', dono: ['bira'], cria: { nome: 'Mortis', classe: 'necro', raca: 'humano', cor: {}, nivel: 500, av: 'corvo' } }];
  assert.deepEqual(ajustaLendas(db, { agora: () => 1000, lista }), ['p']);
  assert.deepEqual(ajustaLendas(db, { agora: () => 2000, lista }), []);
  const d = JSON.parse(db.prepare("SELECT dados FROM jogos_lendas WHERE user_id = 'u1'").get().dados), m = d.reserva[0];
  assert.equal(d.nome, 'Bira');
  assert.deepEqual([m.nome, m.nivel, m.pts, m.av9, m.roda.join()], ['Mortis', 500, 1500, 'corvo', '0,0,0']);
  assert.ok(Object.values(m.eq).every((i) => i && i.lv === 500 && itemPossivel(i)) && m.itens.length === 18 && m.itens.every((i) => i.lv >= 500 && i.lv <= 600 && itemPossivel(i)));
  assert.equal(JSON.parse(db.prepare("SELECT dados FROM jogos_lendas WHERE user_id = 'u2'").get().dados).reserva, undefined);
  // o aparelho, que ainda não conhece o herói novo, não apaga ele
  assert.ok(herois(juntaLendas(d, { ...velho, xpT: 95000 })).some((h) => h.nome === 'Mortis'));
  const r = makeRanking(db).tabela('u1');
  assert.deepEqual(r.itens.map((i) => i.heroi), ['Bira']);
});

test('Lotus Negra, Mortis e Shadow estão na lista, cada um para uma pessoa, com avatar e visual próprios', () => {
  const l = AJUSTES.filter((a) => a.cria);
  assert.deepEqual(l.map((a) => [a.cria.nome, a.cria.classe, a.cria.nivel, a.cria.av, a.cria.cor.h9]), [['Lotus Negra', 'druida', 500, 'lobo', 1], ['Mortis', 'necro', 500, 'corvo', 3], ['Shadow', 'ladrao', 500, 'pantera', 2]]);
  assert.equal(new Set(l.flatMap((a) => a.dono)).size, l.flatMap((a) => a.dono).length);
});

test('o herói de presente vai para a conta que já recebeu o navio, mesmo com o nome repetido em outra conta', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE users (id TEXT, username TEXT); CREATE TABLE jogos_lendas (user_id TEXT PRIMARY KEY, criado INTEGER, xp_total INTEGER, nivel INTEGER, dados TEXT, updated_at INTEGER); CREATE TABLE jogos_ajustes (id TEXT PRIMARY KEY, user_id TEXT, antes TEXT, em INTEGER)');
  const t = Date.parse('2027-01-02T00:30:00-03:00');
  const poe = (u, n, em) => db.prepare('INSERT INTO jogos_lendas VALUES (?,1,1,1,?,?)').run(u, JSON.stringify({ nome: n, criado: 1, classe: 'mago', nivel: 1, xpT: 1 }), em);
  poe('a1', 'Nsd Angel', t); poe('b1', 'Birinha BR', t); poe('b2', 'Birinha', t); poe('f1', 'Fuinha', t); poe('f2', 'Fuinha', t - 9e7);
  db.prepare("INSERT INTO jogos_ajustes VALUES ('2027-01-01-navio-birinha','b1','{}',1)").run();
  const feitos = ajustaLendas(db, { agora: () => t, lista: AJUSTES.filter((a) => a.cria) });
  assert.equal(feitos.length, 3);
  const de = (id) => db.prepare('SELECT user_id FROM jogos_ajustes WHERE id = ?').get(id).user_id;
  assert.deepEqual(['lotus-negra', 'mortis', 'shadow'].map((k) => de(`2027-01-01-heroi-${k}`)), ['a1', 'b1', 'f1']); // f1: a única que jogou nas últimas 6 horas
});

test('conta pode ter muitos heróis: nenhum some quando o jogo salva', () => {
  const h = (n) => ({ nome: 'H' + n, classe: 'mago', criado: 100 + n, xpT: n, nivel: 1 });
  const d = { ...h(0), reserva: Array.from({ length: 30 }, (_, i) => h(i + 1)) };
  assert.equal(herois(juntaLendas(d, { ...h(0), reserva: [h(50)] })).length, 32);
});

test('se o herói de presente já está na conta, o servidor não cria outro', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE jogos_lendas (user_id TEXT PRIMARY KEY, criado INTEGER, xp_total INTEGER, nivel INTEGER, dados TEXT, updated_at INTEGER); CREATE TABLE jogos_ajustes (id TEXT PRIMARY KEY, user_id TEXT, antes TEXT, em INTEGER)');
  db.prepare('INSERT INTO jogos_lendas VALUES (?,?,?,?,?,1)').run('u1', 10, 9e4, 40, JSON.stringify({ nome: 'Nsd Angel', criado: 10, classe: 'mago', nivel: 40, xpT: 9e4, reserva: [{ nome: 'Lotus Negra', criado: 20, classe: 'druida', nivel: 500, xpT: 9e6 }] }));
  const lista = AJUSTES.filter((a) => a.cria && a.cria.nome === 'Lotus Negra');
  assert.equal(ajustaLendas(db, { lista }).length, 1);
  assert.equal(ajustaLendas(db, { lista }).length, 0);
  assert.equal(herois(JSON.parse(db.prepare('SELECT dados FROM jogos_lendas').get().dados)).length, 2);
});

test('herói já entregue pelo jogo em outra conta: o servidor marca como feito e não cria o segundo', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE jogos_lendas (user_id TEXT PRIMARY KEY, criado INTEGER, xp_total INTEGER, nivel INTEGER, dados TEXT, updated_at INTEGER); CREATE TABLE jogos_ajustes (id TEXT PRIMARY KEY, user_id TEXT, antes TEXT, em INTEGER)');
  const t = Date.parse('2027-01-02T02:00:00-03:00'), poe = (u, d) => db.prepare('INSERT INTO jogos_lendas VALUES (?,1,1,1,?,?)').run(u, JSON.stringify(d), t);
  poe('f1', { nome: 'Fuinha A Lenda', criado: 1, classe: 'mago', nivel: 90, xpT: 9 });
  poe('f2', { nome: 'Fuinha', criado: 2, classe: 'mago', nivel: 9, xpT: 9, reserva: [{ nome: 'Shadow', criado: 3, classe: 'ladrao', nivel: 501, xpT: 9e6 }] });
  db.prepare("INSERT INTO jogos_ajustes VALUES ('2027-01-01-navio-fuinha-a-lenda','f1','{}',1)").run();
  const lista = AJUSTES.filter((a) => a.cria && a.cria.nome === 'Shadow');
  assert.equal(ajustaLendas(db, { agora: () => t, lista }).length, 1);
  assert.equal(herois(JSON.parse(db.prepare("SELECT dados FROM jogos_lendas WHERE user_id = 'f1'").get().dados)).length, 1);
});
