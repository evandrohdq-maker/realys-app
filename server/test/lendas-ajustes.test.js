// Ajuste de herói pelo administrador: nível e masmorras, uma vez só, sem errar de herói e sem a cópia antiga voltar por cima.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { ajustaLendas as ajusta, AJUSTES } from '../src/lendasAjustes.js';
import { juntaLendas } from '../src/lendasJunta.js';

const ajustaLendas = (db, o) => ajusta(db, { lista: [{ ...AJUSTES[0], ate: undefined }], ...o });
const nova = () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE jogos_lendas (user_id TEXT PRIMARY KEY, criado INTEGER, xp_total INTEGER, nivel INTEGER, dados TEXT, updated_at INTEGER); CREATE TABLE jogos_ajustes (id TEXT PRIMARY KEY, user_id TEXT, antes TEXT, em INTEGER)');
  const poe = (id, d) => db.prepare('INSERT INTO jogos_lendas VALUES (?,?,?,?,?,1)').run(id, d.criado, d.xpT, d.nivel, JSON.stringify(d));
  const le = (id) => JSON.parse(db.prepare('SELECT dados FROM jogos_lendas WHERE user_id = ?').get(id).dados);
  return { db, poe, le };
};
const h = (nome, criado, k = {}) => ({ nome, criado, classe: 'mago', nivel: 40, xp: 10, xpT: 90000, pts: 2, ouro: 100, fase: 5, venc: [1, 2, 3], casas: ['0:4'], lar: '0:4', itens: [{ id: 'a' }], ...k });
const venc37 = Array.from({ length: 37 }, (_, i) => i + 1);

test('sobe para o 200 com as 37 masmorras, uma vez só, e guarda como era', () => {
  const { db, poe, le } = nova();
  const antigo = h('Birinha', 10);
  poe('u1', { ...h('Outro', 20), reserva: [antigo], troca: 30 });
  poe('u2', h('NSD  Angel', 40, { venc: venc37, nivel: 160, fase: 38, saiu: 5 }));
  assert.deepEqual(ajustaLendas(db, { agora: () => 1000 }), ['2026-12-27-birinha']);
  const d = le('u1'), b = d.reserva[0];
  assert.equal(b.nivel, 200);
  assert.deepEqual([...b.venc].sort((x, y) => x - y), venc37);
  assert.equal(b.pts, 2 + 160 * 3);
  assert.ok(b.saiu && b.ilha === 1);
  assert.equal(b.ouro, 3100);
  assert.deepEqual(b.casas, []);
  assert.deepEqual(b.itens, antigo.itens);
  assert.equal(d.nome, 'Outro');
  assert.equal(d.nivel, 40, 'o outro herói da conta não muda');
  assert.equal(le('u2').nivel, 160, 'o herói de quem copiou não muda');
  assert.equal(JSON.parse(db.prepare('SELECT antes FROM jogos_ajustes').get().antes).nivel, 40);
  // o celular ainda com a cópia antiga (e um pouco mais de XP) não desfaz
  const j = juntaLendas(d, { ...antigo, xpT: 200000, troca: 5000, reserva: [] });
  assert.equal([j, ...j.reserva].find((x) => x.criado === 10).nivel, 200);
  assert.deepEqual(ajustaLendas(db), []);
});

test('mesmo nome em contas diferentes, ou herói que ainda não chegou: não mexe em ninguém', () => {
  const { db, poe, le } = nova();
  poe('u1', h('birinha', 10));
  assert.deepEqual(ajustaLendas(db), []);
  poe('u2', h('Nsd Angel', 40, { venc: venc37 }));
  poe('u3', h('Birinha', 50));
  assert.deepEqual(ajustaLendas(db), []);
  assert.equal(le('u1').nivel, 40);
  assert.equal(le('u3').nivel, 40);
});

test('ajuste solto: sem o herói modelo, sobe o nível, dá as masmorras e leva para a ilha; a cópia do celular não desfaz', () => {
  const { db, poe, le } = nova();
  const lista = [{ ...AJUSTES[1], ate: undefined }];
  const antes = h('Birinha BR', 10, { nivel: 129, saiu: 5, ilha: 2, onde: { x: 1 }, xpT: 9e6 });
  poe('u1', antes);
  assert.deepEqual(ajusta(db, { lista, agora: () => 1000 }), ['2026-12-27-birinha-3']);
  const d = le('u1');
  assert.deepEqual([d.nivel, d.ilha, d.onde, d.venc.length], [200, 5, null, 37]);
  assert.equal(juntaLendas(d, { ...antes, xpT: 9.5e6, mexeu: 2000 }).nivel, 200);
  assert.deepEqual(ajusta(db, { lista }), [], 'uma vez só');
});

test('ajuste solto: nome repetido vale a conta que está jogando agora; as duas jogando, não mexe', () => {
  const lista = [{ ...AJUSTES[1], ate: undefined }];
  const a = nova();
  a.poe('u1', h('Birinha', 10));
  a.poe('u2', h('Birinha', 50));
  a.db.prepare('UPDATE jogos_lendas SET updated_at = ? WHERE user_id = ?').run(9e7, 'u2');
  assert.equal(ajusta(a.db, { lista, agora: () => 9e7 + 1000 }).length, 1);
  assert.deepEqual([a.le('u1').nivel, a.le('u2').nivel], [40, 200]);
  const b = nova();
  b.poe('u1', h('Birinha', 10));
  b.poe('u2', h('Birinha', 50));
  assert.deepEqual(ajusta(b.db, { lista, agora: () => 1000 }), []);
});

test('iguala masmorras: ganha só as que faltam, sem mexer no resto, e jogar mais no celular não desfaz', () => {
  const { db, poe, le } = nova();
  const lista = [AJUSTES.find((a) => a.igualaA)];
  const eu = h('Nsd Angel', 40, { venc: [1, 2, 9], nivel: 210, xpT: 2e7, fase: 10, saiu: 5, ilha: 6, mexeu: 500 });
  poe('u1', { ...h('Outro', 41), reserva: [eu], troca: 60 });
  poe('u2', h('Birinha', 10, { venc: [1, 2, 3, 76], nivel: 205, fase: 77, saiu: 5 }));
  assert.equal(ajusta(db, { lista, agora: () => 1000 }).length, 1);
  const d = le('u1'), a = d.reserva[0];
  assert.deepEqual(a.venc, [1, 2, 9, 3, 76]);
  assert.deepEqual({ ...a, venc: 0, fase: 0, mexeu: 0 }, { ...eu, venc: 0, fase: 0, mexeu: 0 });
  assert.deepEqual(le('u2').venc, [1, 2, 3, 76], 'o Birinha não muda');
  assert.deepEqual(JSON.parse(db.prepare('SELECT antes FROM jogos_ajustes').get().antes).novas, [3, 76]);
  // ele continuou jogando com a cópia de antes: mais XP e outra masmorra
  const cel = { ...h('Outro', 41), reserva: [{ ...eu, xpT: 3e7, ouro: 999, venc: [1, 2, 9, 10], mexeu: 9000 }], troca: 60 };
  for (const j of [juntaLendas(d, cel), juntaLendas(cel, d)]) {
    const x = j.reserva.find((r) => r.criado === 40);
    assert.deepEqual([x.ouro, x.xpT, [...x.venc].sort((p, q) => p - q)], [999, 3e7, [1, 2, 3, 9, 10, 76]]);
  }
  assert.deepEqual(ajusta(db, { lista, agora: () => 1000 }), [], 'uma vez só');
});

test('iguala masmorras: sem achar um dos dois heróis, espera', () => {
  const { db, poe, le } = nova();
  poe('u1', h('Nsd Angel', 40));
  assert.deepEqual(ajusta(db, { lista: [AJUSTES.find((a) => a.igualaA)], agora: () => 1000 }), []);
  assert.deepEqual(le('u1').venc, [1, 2, 3]);
});

test('preso na masmorra: a conta pelo nome de usuário, masmorra vencida, volta para a cidade e nada mais muda', () => {
  const lista = [{ ...AJUSTES.find((a) => a.usuario === 'overlordblack'), ate: undefined }];
  const a = nova();
  a.db.exec("CREATE TABLE users (id TEXT, username TEXT); INSERT INTO users VALUES ('u1','OverlordBlack'),('u2','outro')");
  const preso = h('Sombra', 10, { nivel: 3, venc: [], fase: 1, onde: { f: 1, s: 5, t: 500, c: 10 } });
  a.poe('u1', { ...h('Reserva', 20), reserva: [preso], troca: 30 });
  a.poe('u2', h('Overlordblack', 40, { venc: [] }));
  assert.deepEqual(ajusta(a.db, { lista, agora: () => 1000 }), ['2026-12-29-overlordblack']);
  const d = a.le('u1'), b = d.reserva[0];
  assert.deepEqual([b.venc, b.fase, b.onde, b.tira9.f, b.nivel, b.ouro, b.xpT], [[1], 2, null, 1, 3, 100, 90000]);
  assert.deepEqual(d.venc, [1, 2, 3], 'o outro herói da conta não muda');
  assert.deepEqual(a.le('u2').venc, [], 'a outra conta não muda');
  // o aparelho dele, com mais XP e ainda na masmorra, recebe a masmorra vencida e o pedido para sair
  const j = juntaLendas(d, { ...preso, xpT: 99999, mexeu: 5000, troca: 6000, reserva: [] });
  assert.deepEqual([j.criado, j.xpT, j.venc, j.tira9.f], [10, 99999, [1], 1]);
  assert.deepEqual(ajusta(a.db, { lista }), [], 'uma vez só');
  const b2 = nova();
  assert.deepEqual(ajusta(b2.db, { lista }), [], 'conta que não existe: espera');
});
