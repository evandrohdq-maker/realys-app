// Ajuste de herói pelo administrador: nível e masmorras, uma vez só, sem errar de herói e sem a cópia antiga voltar por cima.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { ajustaLendas } from '../src/lendasAjustes.js';
import { juntaLendas } from '../src/lendasJunta.js';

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
