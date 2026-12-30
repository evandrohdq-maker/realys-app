// Dois aparelhos sem internet: o que o herói andou em cada um é somado, nada se perde e nada se repete.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { makeFotos } from '../src/lendasFotos.js';
import { entrega, herois, juntaLendas, chegou } from '../src/lendasJunta.js';
import { novo } from '../../jogos3d/src/classes.js';
import { treina } from '../../jogos3d/src/treino.js';
import { precisa } from '../src/lendasContas.js';

const copia = (x) => JSON.parse(JSON.stringify(x));
function conta() {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (id, kind, name, username, roles, created_at) VALUES ('u', 'pessoa', 'U', 'u', '[]', 1)").run();
  const f = makeFotos(db);
  let dados = null;
  return {
    manda: (d) => { d = copia(d); dados = copia(chegou(juntaLendas(dados, f.chegou('u', dados, d)), d)); f.guardou('u', d); },
    pega: () => entrega(copia(f.saiu('u', dados))),
    ver: () => dados,
  };
}
const anda = (h, xp) => { h.xp += xp; h.xpT += xp; while (h.xp >= precisa(h.nivel)) { h.xp -= precisa(h.nivel++); h.pts += 3; } };
let rel = 5000;
const mexe = (h, ap) => { h.ap9 = ap; h.mexeu = rel = Math.max(rel, h.mexeu || 0) + 1; };
const baixa = (c, ap) => { const d = c.pega(); for (const h of [d, ...(d.reserva || [])]) h.de9 = h.mexeu; d.ap9 = ap; return d; };
const item = (id) => ({ id, s: 'anel', r: 1, lv: 1, n: id, b: { atq: 1 } });

function parte() {
  const c = conta(), h = novo('Ana', 'mago', { pele: 1 });
  h.criado = 1000; h.itens = [item('a'), item('b'), item('c')]; h.ouro = 1000; anda(h, 5000); treina(h, 'magia', 9000);
  mexe(h, 'computador1');
  c.manda(h);
  return { c, pc: h, cel: baixa(c, 'celular001') };
}

test('os dois jogam sem internet: XP, treino, ouro e itens somam', () => {
  const { c, pc, cel } = parte(), xp0 = pc.xpT;
  anda(pc, 20000); treina(pc, 'magia', 4000); pc.ouro += 300; pc.itens = pc.itens.filter((i) => i.id !== 'a'); pc.itens.push(item('pc')); pc.poc -= 10; pc.venc.push(1); mexe(pc, 'computador1');
  anda(cel, 9000); treina(cel, 'magia', 2500); cel.ouro -= 200; cel.itens = cel.itens.filter((i) => i.id !== 'b'); cel.itens.push(item('cel')); cel.poc -= 5; cel.venc.push(2); mexe(cel, 'celular001');
  c.manda(pc); c.manda(cel);
  const r = c.ver(), s = novo('Ana', 'mago', {});
  anda(s, 34000);
  assert.equal(r.xpT, xp0 + 29000);
  assert.deepEqual([r.nivel, r.xp], [s.nivel, s.xp]);
  assert.equal(r.pts + Object.values(r.atr).reduce((a, b) => a + b), r.nivel * 3);
  assert.equal(r.ouro, 1100);
  assert.equal(r.poc, 35);
  assert.deepEqual(r.itens.map((i) => i.id).sort(), ['c', 'cel', 'pc']);
  assert.deepEqual([...r.venc].sort(), [1, 2]);
  assert.ok(r.sk.magia[0] > Math.max(pc.sk.magia[0], cel.sk.magia[0]));
  // mandar de novo a mesma coisa não soma outra vez
  c.manda(cel); c.manda(pc); c.manda(cel);
  assert.equal(c.ver().xpT, xp0 + 29000);
  assert.equal(c.ver().ouro, 1100);
});

test('continua somando certo quem segue jogando antes de receber a soma', () => {
  const { c, pc, cel } = parte(), xp0 = pc.xpT;
  anda(pc, 1000); mexe(pc, 'computador1'); c.manda(pc);
  anda(cel, 2000); mexe(cel, 'celular001'); c.manda(cel);
  anda(cel, 500); cel.ouro += 7; mexe(cel, 'celular001'); c.manda(cel);
  anda(pc, 300); mexe(pc, 'computador1'); c.manda(pc);
  assert.equal(c.ver().xpT, xp0 + 3800);
  assert.equal(c.ver().ouro, 1007);
  // agora o celular recebe a soma e segue dela
  const n = baixa(c, 'celular001');
  assert.equal(n.xpT, xp0 + 3800);
  anda(n, 50); mexe(n, 'celular001'); c.manda(n);
  assert.equal(c.ver().xpT, xp0 + 3850);
  anda(pc, 1); mexe(pc, 'computador1'); c.manda(pc);
  assert.equal(c.ver().xpT, xp0 + 3851);
});

test('a mesma peça nunca aparece duas vezes, vestida ou guardada', () => {
  const { c, pc, cel } = parte();
  pc.eq.anel = pc.itens.shift(); mexe(pc, 'computador1');
  cel.depo.push(cel.itens.shift()); mexe(cel, 'celular001');
  c.manda(pc); c.manda(cel);
  const r = c.ver(), l = [...Object.values(r.eq), ...r.itens, ...r.depo].filter(Boolean).map((i) => i.id);
  assert.equal(new Set(l).size, l.length);
  assert.ok(['a', 'b', 'c'].every((i) => l.includes(i)));
});

test('outro herói da mesma conta não é mexido, e aparelho antigo continua funcionando', () => {
  const { c, pc, cel } = parte();
  const b = novo('Bia', 'elfo', {}); b.criado = 2000; mexe(b, 'computador1');
  c.manda({ ...b, reserva: [pc], troca: 9000 });
  anda(cel, 700); mexe(cel, 'celular001'); c.manda(cel);
  assert.deepEqual(herois(c.ver()).map((h) => h.nome).sort(), ['Ana', 'Bia']);
  assert.equal(herois(c.ver()).find((h) => h.nome === 'Ana').xpT, cel.xpT);
  const v = conta(), h = novo('Ze', 'mago', {}); h.criado = 1; h.mexeu = 5; v.manda(h); anda(h, 10); h.mexeu = 6; v.manda(h);
  assert.equal(v.ver().xpT, 10);
});
