// Realyz Lendas: mercado entre jogadores e ofícios. Nada some, nada dobra, e o que o jogo fabrica o servidor aceita.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { makeMercado, VALE, POR_PESSOA } from '../src/lendasMercado.js';
import { makeLendasItens } from '../src/lendasItens.js';
import { makeLendasVivo } from '../src/lendasVivo.js';
import { OFICIO } from '../src/lendasTroca.js';
import { MATERIAIS, FEITOS, RECEITAS, receitasDe, somaEnc, fabrica, encanta, gastaEnc, encDe, DURA9 } from '../../jogos3d/src/oficios.js';

let n = 0;
const k = () => 'pedido' + String(++n).padStart(6, '0');
function feira() {
  const db = openDb(':memory:');
  let t = 1.8e12;
  const agora = () => t;
  const itens = makeLendasItens(db, { agora });
  const m = makeMercado(db, { agora, itens });
  const gente = (conta, nivel = 50) => {
    const j = { conta, p: { nome: conta, nivel } };
    return { pede: (o) => m.pedido(j, { k: k(), ...o })[0], lista: () => m.pedido(j, { a: 'lista' })[0], pedeK: (o) => m.pedido(j, o)[0], pega: () => { const c = m.caixa(conta); m.pedido(j, { a: 'pega', ids: c.map((q) => q.id) }); return c.map((q) => q.c[0]); } };
  };
  return { m, gente, passa: (ms) => (t += ms) };
}

test('materiais e fabricados são os mesmos no jogo e no servidor', () => {
  assert.deepEqual([...OFICIO].sort(), [...Object.keys(MATERIAIS), ...Object.keys(FEITOS)].sort());
  const quem = new Set(RECEITAS.map((r) => r.q).filter(Boolean));
  for (const c of ['guerreiro', 'elfo', 'mago', 'necro', 'druida', 'paladino', 'ladrao', 'assassino']) assert.ok(quem.has(c), c);
});

test('vende e compra: a coisa e o ouro mudam de mão uma vez só', () => {
  const f = feira(), a = f.gente('ana'), b = f.gente('beto'), c = f.gente('caio');
  assert.equal(a.pede({ a: 'poe', q: ['m', 'gazua', 2], v: 500 }).a, 'ok');
  const [an] = b.lista().l;
  assert.deepEqual([an.q, an.v, an.de, an.meu], [['m', 'gazua', 2], 500, 'ana', undefined]);
  assert.equal(b.pede({ a: 'compra', id: an.id, v: 400 }).a, 'nao', 'preço diferente');
  const p = { a: 'compra', id: an.id, v: 500, k: k() };
  assert.equal(b.pedeK(p).a, 'ok');
  assert.equal(b.pedeK(p).a, 'ok', 'repetir o pedido não compra de novo');
  assert.equal(c.pede({ a: 'compra', id: an.id, v: 500 }).a, 'nao', 'já saiu');
  assert.deepEqual(b.pega(), [['m', 'gazua', 2]]);
  assert.deepEqual(a.pega(), [['o', 500]]);
  assert.deepEqual([a.pega(), b.pega()], [[], []]);
});

test('tirar, vencer o prazo e pedido desconhecido devolvem ao dono', () => {
  const f = feira(), a = f.gente('ana'), b = f.gente('beto');
  a.pede({ a: 'poe', q: ['m', 'luz', 5], v: 90 });
  const id = a.lista().l[0].id;
  assert.equal(b.pede({ a: 'tira', id }).a, 'nao');
  assert.equal(a.pede({ a: 'compra', id, v: 90 }).a, 'nao');
  assert.equal(a.pede({ a: 'tira', id }).a, 'ok');
  assert.deepEqual(a.pega(), [['m', 'luz', 5]]);
  a.pede({ a: 'poe', q: ['p', 'm', 3, 4], v: 90 });
  f.passa(VALE + 61000);
  assert.equal(b.lista().l.length, 0);
  assert.deepEqual(a.pega(), [['p', 'm', 3, 4]]);
  const some = k();
  assert.equal(a.pedeK({ a: 'como', k: some }).a, 'nao');
  assert.equal(a.pedeK({ a: 'poe', q: ['m', 'luz', 5], v: 9, k: some }).a, 'nao', 'pedido dado como perdido não vale depois');
});

test('recusa anúncio inválido, ouro à venda e gente demais', () => {
  const f = feira(), a = f.gente('ana');
  for (const o of [{ q: ['o', 5], v: 1 }, { q: ['m', 'nada', 1], v: 1 }, { q: ['m', 'luz', 0], v: 1 }, { q: ['m', 'luz', 1], v: 0 }, { q: ['m', 'luz', 1], v: 1.5 }]) assert.equal(a.pede({ a: 'poe', ...o }).a, 'nao');
  for (let i = 0; i < POR_PESSOA; i++) assert.equal(a.pede({ a: 'poe', q: ['m', 'luz', 1], v: 5 }).a, 'ok');
  assert.equal(a.pede({ a: 'poe', q: ['m', 'luz', 1], v: 5 }).a, 'nao');
});

test('ao vivo: o vendedor que está jogando fica sabendo na hora', () => {
  const db = openDb(':memory:');
  const v = makeLendasVivo({ passo: 0, mercado: makeMercado(db) });
  const liga = (c) => { const cx = []; const j = v.entra(c, { envia: (s) => cx.push(JSON.parse(s)), fecha() {} }); j.recebe(JSON.stringify({ t: 'oi', p: { nome: c, classe: 'mago', nivel: 3 } })); return { cx, diz: (m) => j.recebe(JSON.stringify(m)) }; };
  const a = liga('ana'), b = liga('beto');
  assert.equal(a.cx.find((m) => m.t === 'voce').mk, 1);
  a.diz({ t: 'mk', a: 'poe', k: k(), q: ['m', 'mana9', 1], v: 50 });
  b.diz({ t: 'mk', a: 'lista' });
  const l = b.cx.filter((m) => m.t === 'mk').at(-1).l;
  b.diz({ t: 'mk', a: 'compra', k: k(), id: l[0].id, v: 50 });
  assert.deepEqual(a.cx.filter((m) => m.a === 'vendeu').at(-1).cx[0].c, [['o', 50]]);
});

test('fabricar gasta o material, e o encanto só desconta em batalha', () => {
  const S = { classe: 'paladino', raca: 'humano', nivel: 10, ouro: 1000, mat: { luz: 3, ferro: 1 }, eq: { arm: { id: 'x1', n: 'Armadura' } } };
  assert.equal(fabrica(S, 0).k, 'bencao');
  assert.equal(fabrica(S, 0), null, 'sem material');
  assert.deepEqual(S.mat, { bencao: 1 });
  assert.ok(!encanta(S, 'bencao', 'arma'));
  assert.ok(encanta(S, 'bencao', 'arm'));
  assert.deepEqual(gastaEnc(S, DURA9 - 1), []);
  assert.ok(encDe(S, S.eq.arm));
  assert.deepEqual(gastaEnc(S, 2), [['bencao', 'Armadura']]);
  assert.equal(encDe(S, S.eq.arm), null);
});

test('druida faz a Seiva da Floresta e mago a Fonte de Mana; no anel e no colar conta uma vez só', () => {
  for (const [classe, k, campo, vale] of [['druida', 'seiva', 'regen', 1 / 300], ['mago', 'fonte', 'rmana', 20]]) {
    const S = { classe, raca: 'elfo', nivel: 10, ouro: 9999, mat: {}, eq: { anel: { id: 'a', n: 'x' }, colar: { id: 'c', n: 'y' }, arma: { id: 'w', n: 'z' } } };
    const i = receitasDe(S).findIndex((r) => r.faz === k);
    assert.ok(i >= 0);
    for (const [m, n] of Object.entries(receitasDe(S)[i].usa)) S.mat[m] = n * 2;
    assert.equal(fabrica(S, i).k, k);
    assert.equal(fabrica(S, i).k, k);
    assert.equal(encanta(S, k, 'arma'), false);
    assert.ok(encanta(S, k, 'anel') && encanta(S, k, 'colar'));
    const t = {};
    somaEnc(S, t);
    assert.equal(t[campo], vale);
    gastaEnc(S, DURA9);
    const f = {};
    somaEnc(S, f);
    assert.equal(f[campo], undefined);
  }
});

test('troféu de chefe pode ser vendido; nome inventado não passa', async () => {
  const { limpaCarga } = await import('../src/lendasTroca.js'), { CHEFES } = await import('../src/lendasChefes.js');
  assert.equal(CHEFES.size, 116);
  assert.deepEqual(limpaCarga([['t', 'rei|Rei sem Coroa', 1]]), [['t', 'rei|Rei sem Coroa', 1]]);
  assert.equal(limpaCarga([['t', 'rei|www.golpe.com', 1]]), null);
  const m = makeMercado(openDb(':memory:')), a = { conta: 'a', p: { nome: 'Ana', nivel: 9 } }, b = { conta: 'b', p: { nome: 'Beto', nivel: 9 } };
  m.pedido(a, { a: 'poe', k: 'trofeu000001', q: ['t', 'rei|Rei sem Coroa', 1], v: 900 });
  const l = m.pedido(b, { a: 'lista' })[0].l;
  assert.equal(m.pedido(b, { a: 'compra', k: 'trofeu000002', id: l[0].id, v: 900 })[0].a, 'ok');
  assert.deepEqual(m.caixa('b')[0].c, [['t', 'rei|Rei sem Coroa', 1]]);
});
