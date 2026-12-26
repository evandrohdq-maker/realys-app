// Amigos dentro dos jogos: lista de quem está jogando, conversa particular entre os dois jogos e pedido de amizade.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { makeAmigosJogo } from '../src/amigosJogo.js';
import { makeLendasVivo } from '../src/lendasVivo.js';

function mesa() {
  const db = new DatabaseSync(':memory:');
  db.exec("CREATE TABLE users (id TEXT, name TEXT, kind TEXT, photo TEXT, status TEXT); CREATE TABLE friends (a_id TEXT, b_id TEXT, status TEXT, requested_by TEXT, created_at INTEGER)");
  for (const [i, n] of [['u1', 'Ana'], ['u2', 'Beto'], ['u3', 'Caio']]) db.prepare("INSERT INTO users VALUES (?,?,'pessoa',NULL,'ativo')").run(i, n);
  let t = 1e6;
  const amigos = makeAmigosJogo({ db, agora: () => (t += 100) });
  const v = makeLendasVivo({ passo: 0, agora: () => (t += 2000), amigos });
  const nova = (conta, nome) => {
    const cx = [];
    const j = v.entra(conta, { envia: (s) => cx.push(JSON.parse(s)), fecha() {} });
    const eu = { cx, id: cx[0].id, diz: (m) => j.recebe(JSON.stringify(m)), saiu: j.saiu, ult: (tp) => cx.filter((m) => m.t === tp).at(-1) };
    eu.diz({ t: 'oi', p: { nome, classe: 'mago', nivel: 3 } });
    return eu;
  };
  return { db, amigos, nova };
}

test('pedir amizade no jogo, aceitar e conversar', () => {
  const { nova } = mesa();
  const a = nova('u1', 'Luna'), b = nova('u2', 'Thor');
  a.diz({ t: 'dm', pa: 'u2', txt: 'oi' });
  assert.match(a.ult('chatnao').txt, /amigo no Realyz/);
  a.diz({ t: 'amizade', id: b.id });
  assert.equal(b.ult('pedeamigo').nome, 'Luna');
  assert.deepEqual(b.ult('amigos').pedidos.map((x) => x.nome), ['Ana']);
  assert.equal(a.ult('amigos').l.length, 0, 'ainda não aceitou');
  b.diz({ t: 'amizade', conta: 'u1' });
  assert.deepEqual(a.ult('amigos').l.map((x) => [x.nome, x.jogo, x.heroi]), [['Beto', 'Realyz Lendas', 'Thor, nível 3']]);
  a.diz({ t: 'dm', pa: 'u2', txt: 'bora na cripta?' });
  assert.deepEqual([b.ult('dm').nome, b.ult('dm').com, b.ult('dm').txt], ['Ana', 'u1', 'bora na cripta?']);
  assert.equal(a.ult('dm').eu, true);
  a.diz({ t: 'dm', pa: 'u2', txt: 'me chama no 54 99999-1234' });
  assert.equal(b.cx.filter((m) => m.t === 'dm').length, 1, 'telefone não passa');
  b.saiu();
  assert.equal(a.ult('amigos').l[0].jogo, null);
  a.diz({ t: 'dm', pa: 'u2', txt: 'cadê você?' });
  assert.match(a.ult('chatnao').txt, /não está jogando/);
});

test('ninguém vira amigo à força nem descobre conta de estranho', () => {
  const { db, nova } = mesa();
  const a = nova('u1', 'Luna');
  a.diz({ t: 'amizade', conta: 'u3' });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM friends').get().n, 0);
  assert.ok(!JSON.stringify(a.cx).includes('u3'));
});
