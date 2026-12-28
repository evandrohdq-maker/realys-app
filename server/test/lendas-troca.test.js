// Realyz Lendas: passar itens e suprimentos, largar no chão para a equipe e mesa de troca. Nada pode sumir nem dobrar.
import { novoItem, SLOTS } from '../../jogos3d/src/classes.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeLendasVivo } from '../src/lendasVivo.js';
import { limpaCarga, CHAO } from '../src/lendasTroca.js';

const item = (id = 'abc12345', m = {}) => ({ id, s: 'arma', r: 2, lv: 10, a: 'espada', n: 'Espada', b: { atq: 20 }, c: 'guerreiro', ...m });
function mesa() {
  let t = 1e6;
  const v = makeLendasVivo({ passo: 0, agora: () => t });
  const nova = (conta, nome) => {
    const cx = [];
    let j;
    const eu = { cx, diz: (m) => j.recebe(JSON.stringify(m)), cai: () => j.saiu(), tem: (tp) => cx.filter((m) => m.t === tp), ult: (tp) => cx.filter((m) => m.t === tp).at(-1) };
    eu.liga = () => {
      j = v.entra(conta, { envia: (s) => cx.push(JSON.parse(s)), fecha() {} });
      eu.id = eu.ult('voce').id;
      eu.diz({ t: 'oi', p: { nome, classe: 'mago', nivel: 3 } });
      eu.diz({ t: 'campo', i: 0 });
    };
    eu.liga();
    return eu;
  };
  return { v, nova, passa: (ms) => (t += ms) };
}
const junta = (a, b) => { a.diz({ t: 'convida', id: b.id }); b.diz({ t: 'responde', de: a.id, sim: true }); };
const dupla = () => { const m = mesa(), a = m.nova('u1', 'Ana'), b = m.nova('u2', 'Beto'); junta(a, b); return { ...m, a, b }; };

test('carga: aceita o que o jogo tem e recusa o resto', () => {
  assert.ok(limpaCarga([['i', item()], ['p', 'v', 0, 5], ['c', 'pao', 2], ['r', 'fogo', 3], ['o', 10]]));
  for (const c of [[], [['p', 'v', 4, 1]], [['p', 'v', 0, -5]], [['p', 'v', 0, 1.5]], [['c', '__proto__', 1]], [['o', 0]], [['x']], [['p', 'v', 0, 1], ['p', 'v', 0, 1]], [['i', item('abc12345', { b: { atq: 1e6 } })]], [['i', item('abc12345', { r: 5 })]]]) assert.equal(limpaCarga(c), null, JSON.stringify(c));
  assert.equal(limpaCarga([['i', item('abc12345', { n: '<img>Es' })]])[0][1].n, 'imgEs');
});

test('todo item que o jogo sorteia pode ser passado, sem perder nada', () => {
  for (const [s] of SLOTS) if (s !== 'amuleto') for (const c of ['guerreiro', 'mago', 'elfo', 'ladrao']) for (const lv of [0, 60, 1000]) for (let r = 0; r < 5; r++) {
    const i = novoItem(c, lv, 0, s, r);
    assert.deepEqual(limpaCarga([['i', i]]), [['i', i]], JSON.stringify(i));
  }
});

test('mandar potes: chega uma vez só, mesmo repetindo, e só para a equipe no mesmo lugar', () => {
  const { a, b, nova } = dupla();
  const c = nova('u3', 'Caio');
  a.diz({ t: 'da', k: 'aaaaaaaa1', pa: b.id, c: [['p', 'm', 0, 5]] });
  a.diz({ t: 'da', k: 'aaaaaaaa1', pa: b.id, c: [['p', 'm', 0, 5]] });
  assert.equal(a.tem('foi').length, 2);
  assert.equal(b.tem('chega').length, 1);
  assert.deepEqual(b.ult('chega').c, [['p', 'm', 0, 5]]);
  assert.equal(b.ult('chega').de, 'Ana');
  a.diz({ t: 'da', k: 'aaaaaaaa2', pa: c.id, c: [['p', 'm', 0, 5]] });
  assert.equal(a.ult('nao').k, 'aaaaaaaa2');
  b.diz({ t: 'campo', i: 1 }); // foi para outra ilha
  a.diz({ t: 'da', k: 'aaaaaaaa3', pa: b.id, c: [['p', 'm', 0, 5]] });
  assert.equal(a.ult('nao').k, 'aaaaaaaa3');
  assert.equal(b.tem('chega').length, 1);
});

test('caiu antes de confirmar: a entrega espera e chega de novo; confirmada, não repete', () => {
  const { a, b } = dupla();
  a.diz({ t: 'da', k: 'aaaaaaaa1', pa: b.id, c: [['c', 'carne', 2]] });
  const e = b.ult('chega').e;
  b.cai();
  b.liga();
  assert.equal(b.tem('chega').length, 2);
  assert.equal(b.ult('chega').e, e, 'mesmo número: o jogo sabe que é a mesma entrega');
  b.diz({ t: 'peguei', e });
  b.cai();
  b.liga();
  assert.equal(b.tem('chega').length, 2);
  a.cai();
  a.liga();
  a.diz({ t: 'como', k: 'aaaaaaaa1' });
  assert.equal(a.ult('foi').k, 'aaaaaaaa1');
  a.diz({ t: 'como', k: 'aaaaaaaa9' });
  assert.equal(a.ult('nao').k, 'aaaaaaaa9');
});

test('chão: a equipe vê, o primeiro leva, quem largou pode pegar de novo e nada volta sozinho', () => {
  const { v, a, b, passa } = dupla();
  a.diz({ t: 'larga', k: 'aaaaaaaa1', x: 5, z: 6, c: [['p', 'v', 0, 10]] });
  const q = b.ult('chao').l[0];
  assert.deepEqual([q.x, q.z, q.c], [5, 6, [['p', 'v', 0, 10]]]);
  b.diz({ t: 'cata', id: q.id });
  a.diz({ t: 'cata', id: q.id });
  assert.equal(b.tem('chega').length, 1);
  assert.equal(a.tem('chega').length, 0);
  a.diz({ t: 'larga', k: 'aaaaaaaa2', x: 5, z: 6, c: [['i', item()]] });
  passa(CHAO + 1);
  v.tique();
  assert.equal(a.ult('sumiu').id, a.ult('chao').l[0].id);
  a.diz({ t: 'larga', k: 'aaaaaaaa3', x: 5, z: 6, c: [['c', 'pao', 1]] });
  assert.equal(a.tem('chega').length, 0, 'não volta sozinho');
  a.diz({ t: 'cata', id: a.ult('chao').l[0].id });
  assert.deepEqual(a.ult('chega').c, [['c', 'pao', 1]]);
});

const abre = (a, b) => { a.diz({ t: 'troca', id: b.id }); b.diz({ t: 'trocasim', de: b.ult('pedetroca').de, sim: true }); };
test('troca: os dois aceitam a mesma mesa; mudou, precisa aceitar de novo', () => {
  const { a, b } = dupla();
  abre(a, b);
  a.diz({ t: 'poe', c: [['i', item()]] });
  b.diz({ t: 'poe', c: [['o', 500]] });
  const m = a.ult('mesa');
  assert.deepEqual([m.meu[0][0], m.dele], ['i', [['o', 500]]]);
  a.diz({ t: 'aceita', k: m.k, v: m.v });
  assert.equal(b.ult('mesa').okD, true);
  b.diz({ t: 'poe', c: [['o', 5]] }); // baixou o preço depois do aceite
  assert.equal(a.ult('mesa').okM, false);
  b.diz({ t: 'aceita', k: m.k, v: b.ult('mesa').v });
  a.diz({ t: 'aceita', k: m.k, v: m.v }); // aceite atrasado, da mesa antiga
  assert.equal(a.tem('chega').length + b.tem('chega').length, 0);
  a.diz({ t: 'aceita', k: m.k, v: a.ult('mesa').v });
  assert.deepEqual(a.ult('chega').c, [['o', 5]]);
  assert.equal(b.ult('chega').c[0][1].id, 'abc12345');
  assert.equal(a.ult('foi').k, m.k);
  a.diz({ t: 'aceita', k: m.k, v: a.ult('mesa').v });
  assert.equal(b.tem('chega').length, 1);
});

test('troca: desistir, cair a conexão ou mudar de ilha desfaz', () => {
  for (const como of ['desiste', 'cai', 'ilha']) {
    const { a, b } = dupla();
    abre(a, b);
    a.diz({ t: 'poe', c: [['i', item()]] });
    const m = a.ult('mesa');
    a.diz({ t: 'aceita', k: m.k, v: m.v });
    if (como === 'cai') b.cai();
    else b.diz(como === 'ilha' ? { t: 'campo', i: 3 } : { t: como });
    assert.equal(a.ult('trocafim').k, m.k, como);
    a.diz({ t: 'como', k: m.k });
    assert.equal(a.ult('nao').k, m.k, como);
    assert.equal(b.tem('chega').length, 0);
  }
});

test('troca com quem não é da equipe: só perto, no mapa, e quem recusou não é incomodado', () => {
  const { nova } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto');
  a.diz({ t: 'p', v: [0, 0, 0, 0] });
  b.diz({ t: 'p', v: [50, 0, 0, 0] });
  a.diz({ t: 'troca', id: b.id });
  assert.equal(b.tem('pedetroca').length, 0, 'longe');
  b.diz({ t: 'p', v: [8, 0, 0, 0] });
  abre(a, b);
  a.diz({ t: 'poe', c: [['i', item()]] });
  b.diz({ t: 'poe', c: [['o', 900]] });
  const m = a.ult('mesa');
  assert.equal(m.nome, 'Beto');
  a.diz({ t: 'aceita', k: m.k, v: m.v });
  b.diz({ t: 'aceita', k: m.k, v: m.v });
  assert.deepEqual(a.ult('chega').c, [['o', 900]]);
  a.diz({ t: 'da', k: 'aaaaaaaa1', pa: b.id, c: [['c', 'pao', 1]] });
  assert.equal(a.ult('nao').k, 'aaaaaaaa1', 'dar de graça continua só na equipe');
});
test('troca: recusou, fica 1 minuto sem novo pedido; andou para longe, não fecha', () => {
  const { nova, passa } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto');
  a.diz({ t: 'troca', id: b.id });
  b.diz({ t: 'trocasim', de: a.id, sim: false });
  passa(5000);
  a.diz({ t: 'troca', id: b.id });
  assert.equal(b.tem('pedetroca').length, 1);
  passa(60000);
  abre(a, b);
  a.diz({ t: 'poe', c: [['o', 5]] });
  const m = a.ult('mesa');
  b.diz({ t: 'p', v: [90, 0, 0, 0] });
  a.diz({ t: 'aceita', k: m.k, v: m.v });
  assert.equal(a.ult('trocafim').k, m.k);
});
