// Realyz Lendas: vitrine e janela das casas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { makeMercado } from '../src/lendasMercado.js';
import { itemPossivel } from '../src/lendasItens.js';
import { makeLendasVivo } from '../src/lendasVivo.js';
import { makeCasas, limpaMoveis, limpaExpo, limpaLoja } from '../src/lendasCasas.js';

test('a vitrine mostra o anúncio na casa certa e some quando vende', () => {
  const db = openDb(':memory:'), m = makeMercado(db), c = makeCasas(db), ana = { conta: 'ana', p: { nome: 'Ana', nivel: 50 } }, beto = { conta: 'beto', p: { nome: 'Beto', nivel: 50 } };
  c.pedido(ana, { a: 'poe', c: '0:20', mv: [['cama', 1, 2, 0]], es: 7 });
  assert.equal(m.pedido(ana, { a: 'poe', k: 'pedido000001', q: ['m', 'gazua', 2], v: 500, c: '0:20' })[0].a, 'ok');
  assert.equal(m.pedido(ana, { a: 'poe', k: 'pedido000002', q: ['m', 'gazua', 1], v: 90, c: "0:20' OR 1" })[0].a, 'ok', 'casa inválida: vai só para o mercado');
  const l = c.pedido(beto, { a: 'lista', i: 0 }).l;
  assert.equal(l.length, 1);
  assert.deepEqual([l[0].c, l[0].de, l[0].nv, l[0].v.length, l[0].v[0].v, l[0].v[0].meu], ['0:20', 'Ana', 50, 1, 500, undefined]);
  assert.equal(c.pedido(ana, { a: 'lista', i: 0 }).l[0].v[0].meu, 1);
  assert.equal(c.pedido(beto, { a: 'lista', i: 1 }).l.length, 0, 'outra ilha');
  assert.equal(m.pedido(beto, { a: 'compra', k: 'pedido000003', id: l[0].v[0].id, v: 500 })[0].a, 'ok');
  assert.equal(c.pedido(beto, { a: 'lista', i: 0 }).l[0].v.length, 0);
});

test('casa vendida é de um dono só; quem chega depois é avisado', () => {
  const db = openDb(':memory:');
  let t = 1000;
  const c = makeCasas(db, { agora: () => t++ }), g = (n) => ({ conta: n, p: { nome: n, nivel: 9 } });
  assert.equal(c.pedido(g('ana'), { a: 'poe', c: '0:4', mv: [['cama', 1, 2, 0]], es: 3 }), null);
  assert.deepEqual(c.pedido(g('beto'), { a: 'poe', c: '0:4', mv: [['mesa', 0, 0, 1]], es: 5 }), { t: 'cs', a: 'dono', c: '0:4', de: 'ana' });
  assert.equal(c.pedido(g('ana'), { a: 'poe', c: '0:4', mv: [['bau', 1, 2, 2]], es: 4 }), null, 'o dono continua arrumando');
  const v = (n) => c.pedido(g('caio'), { a: 've', c: '0:4', n });
  assert.deepEqual([v(0).de, v(0).tot, v(0).mv, v(0).es], ['ana', 1, [['bau', 1, 2, 2]], 4]);
  assert.equal(c.pedido(g('caio'), { a: 've', c: '0:9' }).tot, 0);
  c.pedido(g('ana'), { a: 'tira', c: '0:4' });
  assert.equal(c.pedido(g('beto'), { a: 'poe', c: '0:4', mv: [], es: 1 }), null, 'casa livre de novo');
  assert.equal(v(0).de, 'beto');
  assert.equal(c.pedido(g('x'), { a: 've', c: 'nada' }), null);
});

test('só passa móvel de verdade', () => {
  assert.deepEqual(limpaMoveis([['cama', 1.234, 900, 7], ['<b>', 0, 0, 0], 'x', ['trof|dragaov|Ulfa do Caldeirão', 'a', 1, 1]]), [['cama', 1.23, 20, 3], ['trof|dragaov|Ulfa do Caldeirão', 0, 1, 1]]);
  assert.deepEqual(limpaMoveis([['mesa', 1, 1, 0, 2], ['barril', 1, 1, 0, -1], ['mesa', 1, 1, 0, 9]]), [['mesa', 1, 1, 0, 2], ['mesa', 1, 1, 0]], 'andar de cima vai; o subterrâneo é particular');
  assert.equal(limpaMoveis(Array(200).fill(['mesa', 0, 0, 0])).length, 60);
});

test('à mostra na galeria só vai peça que existe no jogo', () => {
  const bom = { id: 'abc123', s: 'bota', r: 0, lv: 1, n: 'Bota', b: {} };
  assert.equal(limpaExpo([bom, { ...bom, b: { atq: 99999 } }, { n: '<img>' }, null, 7]).length, itemPossivel(bom) ? 1 : 0);
  assert.equal(limpaExpo(Array(90).fill(bom)).length <= 24, true);
  assert.deepEqual(limpaExpo('x'), []);
});

test('ao vivo: quem mora põe a sala e quem passa vê', () => {
  const db = openDb(':memory:'), v = makeLendasVivo({ passo: 0, mercado: makeMercado(db), casas: makeCasas(db) });
  const liga = (c) => { const cx = []; const j = v.entra(c, { envia: (s) => cx.push(JSON.parse(s)), fecha() {} }); j.recebe(JSON.stringify({ t: 'oi', p: { nome: c, classe: 'mago', nivel: 3 } })); return { cx, diz: (m) => j.recebe(JSON.stringify(m)) }; };
  const a = liga('ana'), b = liga('beto');
  assert.equal(a.cx.find((m) => m.t === 'voce').cs, 1);
  a.diz({ t: 'cs', a: 'poe', c: '0:7', mv: [['mural', 2, -3, 0]], es: 12 });
  a.diz({ t: 'mk', a: 'poe', k: 'pedido000009', q: ['m', 'mana9', 1], v: 50, c: '0:7' });
  b.diz({ t: 'cs', a: 'lista', i: 0 });
  b.diz({ t: 'cs', a: 've', c: '0:7' });
  assert.equal(b.cx.filter((m) => m.a === 'mudou' && m.c === '0:7').length, 1, 'quem está perto sabe na hora que a casa mudou');
  a.diz({ t: 'p', v: [1, 2, 0, 1, 4.2] });
  v.tique();
  assert.deepEqual(b.cx.filter((m) => m.t === 'm').at(-1).l[0].slice(1), [1, 2, 0, 1, 4.2], 'o andar vai junto');
  a.diz({ t: 'p', v: [1, 2, 0, 1] });
  v.tique();
  assert.equal(b.cx.filter((m) => m.t === 'm').at(-1).l[0].length, 5, 'na rua não manda andar');
  b.diz({ t: 'cs', a: 'bate', c: '0:7' });
  b.diz({ t: 'cs', a: 'bate', c: '0:7' });
  assert.deepEqual(a.cx.filter((m) => m.a === 'bateu').map((m) => [m.c, m.de]), [['0:7', 'beto']], 'o dono sabe quem bateu, uma vez só');
  const de = a.cx.find((m) => m.a === 'bateu').id;
  b.diz({ t: 'cs', a: 'abre', c: '0:7', id: de });
  assert.ok(!b.cx.some((m) => m.a === 'abriu'), 'só o dono abre');
  a.diz({ t: 'cs', a: 'abre', c: '0:7', id: de });
  assert.deepEqual(b.cx.filter((m) => m.a === 'abriu').map((m) => [m.c, m.de]), [['0:7', 'ana']]);
  const l = b.cx.filter((m) => m.t === 'cs' && m.a !== 'mudou' && m.a !== 'abriu');
  assert.deepEqual([l[0].l[0].de, l[0].l[0].v[0].v, l[1].es, l[1].mv[0][0]], ['ana', 50, 12, 'mural']);
});

test('cada dono monta a sua loja: nome, estilo, cor e destaque', () => {
  const db = openDb(':memory:'), c = makeCasas(db), ana = { conta: 'ana', p: { nome: 'Ana', nivel: 50 } }, lj = { n: ' Arsenal  da Ana ', e: 'mago', c: 3, d: ['abc123', '<x>'] };
  c.pedido(ana, { a: 'poe', c: '0:20', mv: [], es: 1, lj });
  const l = () => c.pedido(ana, { a: 'lista', i: 0 }).l[0].lj;
  assert.deepEqual(l(), { n: 'Arsenal da Ana', e: 'mago', c: 3, d: ['abc123'] });
  c.pedido(ana, { a: 'poe', c: '0:20', mv: [], es: 2 });
  assert.equal(l().e, 'mago', 'jogo antigo, sem a loja, não apaga a que existe');
  assert.deepEqual(limpaLoja({ n: 'www.golpe.com', e: 'X"', c: 99 }), { c: 0, d: [] });
  assert.equal(limpaLoja('x'), null);
});
