import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { makeMusicaPremium, MUSICA_PREMIUM } from '../src/musicaPremium.js';

const DIA = 86400000;
function montar(saldo = 0) {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE musica_premium (user_id TEXT PRIMARY KEY, gratis_ate INTEGER NOT NULL, ate INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'ok', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);`);
  const carteira = { u1: saldo };
  const wallet = {
    pay(u, c) { if ((carteira[u] || 0) < c) throw new Error('sem saldo'); carteira[u] -= c; },
    move() {},
  };
  let t = 1_000_000_000_000;
  const p = makeMusicaPremium({ db, wallet, agora: () => t });
  return { p, carteira, passar: (d) => (t += d * DIA) };
}

test('3 meses grátis e depois cobra o mês pela carteira', () => {
  const { p, carteira, passar } = montar(5000);
  const v = p.assinar('u1');
  assert.equal(v.ativo, true);
  assert.equal(v.gratis, true);
  passar(91);
  const v2 = p.view('u1');
  assert.equal(v2.ativo, true);
  assert.equal(carteira.u1, 5000 - MUSICA_PREMIUM.cents);
});

test('não pagou (sem saldo): bloqueia', () => {
  const { p, passar } = montar(0);
  p.assinar('u1');
  passar(91);
  const v = p.view('u1');
  assert.equal(v.ativo, false);
  assert.equal(v.status, 'atrasado');
});

test('cancelou: vale até o fim do período e depois bloqueia; grátis não repete', () => {
  const { p, carteira, passar } = montar(0);
  p.assinar('u1');
  p.cancelar('u1');
  assert.equal(p.view('u1').ativo, true);
  passar(91);
  assert.equal(p.view('u1').ativo, false);
  assert.throws(() => p.assinar('u1')); // sem saldo: não ganha outro grátis
  carteira.u1 = 3000;
  assert.equal(p.assinar('u1').ativo, true);
});
