// Realyz Lendas: construtor de barcos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { makeBarcos, PRECO, OBRA } from '../src/lendasBarcos.js';
const g = (n, classe = 'mago') => ({ conta: n, p: { nome: n, nivel: 50, classe } });

test('a equipe encomenda, junta o ouro e o barco fica pronto em 24 horas', () => {
  let t = 1000; const b = makeBarcos(openDb(':memory:'), { agora: () => t }), ana = g('ana'), beto = g('beto', 'monge');
  assert.equal(b.pedido(ana, { a: 've' }).r.b, null);
  const id = b.pedido(ana, { a: 'novo', n: '<b>Gaivota', es: [1, 99, 2, 'x'] }).r.b.id;
  assert.deepEqual([b.ve('ana').b.nome, b.ve('ana').b.es], ['bGaivota', [1, 0, 2, 0]]);
  assert.match(b.pedido(beto, { a: 'entra', id }).r.txt, /equipe/, 'só entra quem está na equipe de alguém do barco');
  assert.equal(b.pedido(beto, { a: 've' }, ['ana']).r.ch.id, id);
  assert.deepEqual(b.pedido(beto, { a: 'entra', id }, ['ana']).mudou, ['ana']);
  assert.equal(b.pedido(ana, { a: 'da', v: 50000 }).r.tira, 50000);
  assert.equal(b.pedido(ana, { a: 'da', v: -5 }).r.tira, undefined);
  assert.equal(b.pedido(beto, { a: 'da', v: 999999 }).r.tira, PRECO - 50000, 'só tira o que falta');
  assert.equal(b.ve('ana').b.falta, OBRA);
  b.pedido(ana, { a: 'vida', v: 10 }); assert.equal(b.ve('ana').b.vida, 100, 'ainda em obra');
  t += OBRA; assert.equal(b.ve('beto').b.falta, 0);
  b.pedido(ana, { a: 'vida', v: 0 }); b.pedido(ana, { a: 'vida', v: 80 });
  assert.equal(b.ve('ana').b.vida, 0, 'o casco não melhora sozinho');
  assert.equal(b.pedido(beto, { a: 'conserta' }).r.tira, 18000);
  assert.equal(b.ve('ana').b.vida, 100);
  assert.equal(b.pedido(beto, { a: 'sai' }).r.volta, 0, 'barco pronto: o ouro já virou barco');
});

test('no máximo 7 no barco e 2 de cada classe; quem sai antes da obra leva o ouro de volta', () => {
  const b = makeBarcos(openDb(':memory:')), id = b.pedido(g('a0'), { a: 'novo' }).r.b.id, e = (n, c) => b.pedido(g(n, c), { a: 'entra', id }, ['a0']).r;
  assert.equal(e('a1').b.g.length, 2);
  assert.match(e('a2').txt, /2 da sua classe/);
  for (const [i, c] of ['monge', 'monge', 'elfo', 'elfo', 'druida'].entries()) e('b' + i, c);
  assert.equal(b.ve('a0').b.g.length, 7);
  assert.match(e('z', 'necro').txt, /7 tripulantes/);
  b.pedido(g('a1'), { a: 'da', v: 700 });
  assert.equal(b.pedido(g('a1'), { a: 'sai' }).r.volta, 700);
  assert.equal(b.ve('a0').b.pago, 0);
  for (const n of ['a0', 'b0', 'b1', 'b2', 'b3', 'b4']) b.pedido(g(n), { a: 'sai' });
  assert.equal(b.pedido(g('q'), { a: 've' }, ['a0']).r.ch, undefined, 'sem ninguém o barco some');
});

test('pelo servidor ao vivo: quem está na equipe recebe o convite e a mudança', async () => {
  const { makeLendasVivo } = await import('../src/lendasVivo.js');
  let t = 1e6; const v = makeLendasVivo({ agora: () => t, barcos: makeBarcos(openDb(':memory:'), { agora: () => t }) });
  const nova = (c, nome, classe) => { const cx = [], j = v.entra(c, { envia: (s) => cx.push(JSON.parse(s)), fecha() {} }); const o = { cx, diz: (m) => { t += 400; j.recebe(JSON.stringify(m)); }, ult: (k) => cx.filter((m) => m.t === k).at(-1) }; o.diz({ t: 'oi', p: { nome, classe, nivel: 40 } }); o.id = o.ult('voce').id; return o; };
  const a = nova('a', 'Ana', 'mago'), b = nova('b', 'Beto', 'monge');
  assert.equal(a.ult('voce').bc, 1);
  a.diz({ t: 'convida', id: b.id }); b.diz({ t: 'responde', de: a.id, sim: true });
  a.diz({ t: 'bc', a: 'novo', n: 'Gaivota', es: [2, 3, 1, 0] });
  assert.equal(b.ult('bc').ch.nome, 'Gaivota');
  b.diz({ t: 'bc', a: 'entra', id: b.ult('bc').ch.id });
  assert.equal(a.ult('bc').b.g.length, 2);
  b.diz({ t: 'bc', a: 'da', v: 1000 });
  assert.deepEqual([b.ult('bc').tira, a.ult('bc').b.pago, a.ult('bc').tira], [1000, 1000, undefined]);
});
test('navio de presente: a turma ganha um navio pronto, cada um quando a conta aparece', async () => {
  const { ajustaLendas, AJUSTES } = await import('../src/lendasAjustes.js');
  const { openDb } = await import('../src/db.js');
  const db = openDb(':memory:');
  db.exec('PRAGMA foreign_keys = OFF');
  const poe = (id, n, classe) => db.prepare('INSERT INTO jogos_lendas (user_id, criado, xp_total, nivel, dados, updated_at) VALUES (?,1,1,9,?,1)').run(id, JSON.stringify({ nome: n, criado: 1, classe, nivel: 9, xpT: 1 }));
  const lista = AJUSTES.filter((a) => a.navio);
  poe('a', 'Nsd Angel', 'elfo');
  poe('b', 'Fuinha A Lenda', 'mago');
  assert.equal(ajustaLendas(db, { lista, agora: () => 5000 }).length, 2);
  poe('c', 'BIRINHA', 'guerreiro');
  assert.equal(ajustaLendas(db, { lista, agora: () => 6000 }).length, 1);
  assert.equal(ajustaLendas(db, { lista, agora: () => 7000 }).length, 0);
  const bs = makeBarcos(db, { agora: () => 8000 }), v = bs.ve('c');
  assert.deepEqual([v.b.falta, v.b.pago, v.b.vida, v.b.g.length], [0, PRECO, 100, 3]);
});
