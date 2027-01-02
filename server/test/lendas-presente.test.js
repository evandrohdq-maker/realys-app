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

test('conta pode ter muitos heróis: nenhum some quando o jogo salva', () => {
  const h = (n) => ({ nome: 'H' + n, classe: 'mago', criado: 100 + n, xpT: n, nivel: 1 });
  const d = { ...h(0), reserva: Array.from({ length: 30 }, (_, i) => h(i + 1)) };
  assert.equal(herois(juntaLendas(d, { ...h(0), reserva: [h(50)] })).length, 32);
});
