// Realyz Lendas ao vivo: ver os outros no mapa, equipe de até 4, masmorra junto e troca de anfitrião.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { makeLendasVivo } from '../src/lendasVivo.js';
import { Hub } from '../src/ws.js';

function mesa() {
  let t = 1e6;
  const v = makeLendasVivo({ passo: 0, agora: () => t });
  const nova = (conta, nome, classe = 'mago', x = 0) => {
    const cx = [];
    const j = v.entra(conta, { envia: (s) => cx.push(JSON.parse(s)), fecha: () => cx.push({ t: 'fechou' }) });
    const eu = { cx, id: cx[0].id, diz: (m) => j.recebe(JSON.stringify(m)), cru: j.recebe, saiu: j.saiu, ult: (tp) => cx.filter((m) => m.t === tp).at(-1) };
    eu.diz({ t: 'oi', p: { nome, classe, nivel: 3, arma: 1, cor: { roupa: 2 } } });
    eu.diz({ t: 'p', v: [x, 0, 1, 2] });
    return eu;
  };
  return { v, nova, passa: (ms) => (t += ms) };
}
const junta = (a, b) => {
  a.diz({ t: 'convida', id: b.id });
  b.diz({ t: 'responde', de: a.id, sim: true });
};

test('no mapa, quem está perto se vê; quem está longe, não', () => {
  const { v, nova } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto', 'elfo', 10), c = nova('u3', 'Caio', 'necro', 300);
  v.tique();
  assert.deepEqual(a.ult('q').l.map((x) => [x.id, x.nome, x.classe]), [[b.id, 'Beto', 'elfo']]);
  assert.deepEqual(a.ult('m').l, [[b.id, 10, 0, 1, 2]]);
  assert.ok(!c.ult('q'));
  assert.ok(!JSON.stringify(a.cx).includes('u2'), 'a conta da pessoa não aparece');
  const n = a.cx.filter((m) => m.t === 'q').length;
  v.tique();
  assert.equal(a.cx.filter((m) => m.t === 'q').length, n, 'a ficha vai uma vez só');
  b.saiu();
  v.tique();
  assert.deepEqual(a.ult('m').l, []);
});

test('nome ofensivo ou com link vira Aventureiro e a ficha é conferida', () => {
  const { v, nova } = mesa();
  const a = nova('u1', 'Ana');
  nova('u2', 'www.golpe.com', 'hacker', 5);
  v.tique();
  assert.deepEqual([a.ult('q').l[0].nome, a.ult('q').l[0].classe], ['Aventureiro', 'guerreiro']);
});

test('equipe de até 4, masmorra com a mesma semente e recados só para a equipe', () => {
  const { nova, passa } = mesa();
  const [a, b, c, d, e] = ['Ana', 'Beto', 'Caio', 'Duda', 'Eva'].map((n, i) => nova('u' + i, n));
  b.diz({ t: 'responde', de: a.id, sim: true });
  assert.ok(!a.ult('grupo'), 'sem convite não entra');
  [b, c, d].forEach((x) => junta(a, x));
  assert.equal(a.ult('grupo').g.membros.length, 4);
  a.diz({ t: 'convida', id: e.id });
  assert.match(a.ult('aviso').txt, /já tem 4/);
  c.diz({ t: 'vai', fase: 7 });
  const s = [a, b, c, d].map((x) => x.ult('vai').sem);
  assert.equal(new Set(s).size, 1);
  assert.ok(!e.ult('vai'));
  [a, b, c].forEach((x) => x.diz({ t: 'dentro', sem: s[0] }));
  assert.equal(b.ult('grupo').g.anf, a.id);
  a.diz({ t: 'd', k: 'mc', x: 1 });
  assert.deepEqual([b.ult('d').k, b.ult('d').de], ['mc', a.id]);
  assert.ok(!d.ult('d') && !e.ult('d'), 'só quem está dentro recebe');
  a.diz({ t: 'd', k: 'bt', pa: c.id, n: 9 });
  assert.equal(c.ult('d').k, 'bt');
  assert.equal(b.ult('d').k, 'mc');
  e.diz({ t: 'd', k: 'hack' });
  assert.equal(a.cx.filter((m) => m.t === 'd').length, 0, 'de fora ninguém manda para dentro');
  a.diz({ t: 'cede' });
  assert.equal(b.ult('grupo').g.anf, b.id);
  b.saiu();
  assert.equal(c.ult('grupo').g.anf, a.id, 'o anfitrião caiu: outro assume');
  passa(5000);
  a.diz({ t: 'vai', fase: 8 });
  assert.match(a.ult('aviso').txt, /já está em uma masmorra/);
  a.saiu();
  assert.equal(c.ult('grupo').g.lider, c.id);
  c.diz({ t: 'sai' });
  assert.equal(d.ult('grupo').g, null, 'equipe de um só acaba');
});

test('convite recusado não insiste; mensagens demais são cortadas; outro aparelho derruba o antigo', () => {
  const { v, nova, passa } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto');
  a.diz({ t: 'convida', id: b.id });
  b.diz({ t: 'responde', de: a.id, sim: false });
  passa(9000);
  a.diz({ t: 'convida', id: b.id });
  assert.match(a.ult('aviso').txt, /não quer/);
  for (const ruim of ['', '{', 'null', '[]', '{"t":"constructor"}', '{"t":"p","v":["x",null,{}]}', '{"t":"vai","fase":"a"}']) a.cru(ruim);
  for (let i = 0; i < 500; i++) a.diz({ t: 'lista' });
  assert.ok(a.cx.filter((m) => m.t === 'lista').length <= 120);
  const a2 = nova('u1', 'Ana');
  assert.ok(a.ult('outro') && a.ult('fechou'));
  assert.equal(v.total(), 2);
  assert.ok(a2.id !== a.id);
});

test('pela internet: o bilhete vale uma vez só', async () => {
  const hub = new Hub();
  hub.lendas = makeLendasVivo({ passo: 20 });
  const s = createServer();
  hub.attach(s, () => null);
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const u = `ws://127.0.0.1:${s.address().port}/ws/lendas?bilhete=`;
  const abre = (b) => new Promise((ok) => {
    const w = new WebSocket(u + b);
    w.onmessage = (m) => ok([w, JSON.parse(m.data)]);
    w.onerror = () => ok(null);
  });
  const k = hub.lendas.bilhete('u1');
  const [w, oi] = await abre(k);
  assert.equal(oi.t, 'voce');
  assert.equal(await abre(k), null, 'bilhete usado');
  assert.equal(await abre('nada'), null);
  const [w2] = await abre(hub.lendas.bilhete('u2'));
  w.send(JSON.stringify({ t: 'oi', p: { nome: 'Ana', classe: 'mago' } }));
  w2.send(JSON.stringify({ t: 'oi', p: { nome: 'Beto é'.padEnd(200, 'x'), classe: 'elfo' } }));
  const viu = await new Promise((ok) => (w.onmessage = (m) => JSON.parse(m.data).t === 'q' && ok(JSON.parse(m.data).l[0].classe)));
  assert.equal(viu, 'elfo');
  w.close();
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(hub.lendas.total(), 1);
  hub.closeAll();
  hub.lendas.parar();
  s.close();
});

test('conversa: perto e equipe, com filtro, silenciar e denunciar', () => {
  const den = [];
  const v = makeLendasVivo({ passo: 0, agora: () => 1e6, denunciar: (...a) => den.push(a) });
  const nova = (conta, nome, x) => {
    const cx = [];
    const j = v.entra(conta, { envia: (s) => cx.push(JSON.parse(s)), fecha() {} });
    const eu = { cx, id: cx[0].id, diz: (m) => j.recebe(JSON.stringify(m)), chat: () => cx.filter((m) => m.t === 'chat').map((m) => m.txt), nao: () => cx.filter((m) => m.t === 'chatnao').length };
    eu.diz({ t: 'oi', p: { nome } });
    eu.diz({ t: 'p', v: [x, 0, 0, 0] });
    return eu;
  };
  const a = nova('u1', 'Ana', 0), b = nova('u2', 'Beto', 10), c = nova('u3', 'Caio', 300);
  a.diz({ t: 'chat', c: 'perto', txt: 'Bora na cripta?' });
  assert.deepEqual([a.chat(), b.chat(), c.chat()], [['Bora na cripta?'], ['Bora na cripta?'], []]);
  a.diz({ t: 'chat', c: 'equipe', txt: 'oi' });
  assert.equal(a.nao(), 1, 'sem equipe não tem conversa de equipe');
  junta(a, c);
  a.diz({ t: 'chat', c: 'equipe', txt: 'Achei a chave' });
  assert.deepEqual([b.chat().length, c.chat()], [1, ['Achei a chave']]);
  for (const ruim of ['me chama no whats 54 99999-0000', 'entra em www.premio.com']) b.diz({ t: 'chat', c: 'perto', txt: ruim });
  assert.deepEqual([b.nao(), a.chat().length], [2, 2]);
  a.diz({ t: 'denuncia', id: b.id });
  a.diz({ t: 'denuncia', id: b.id });
  assert.deepEqual([den.length, den[0][0], den[0][1]], [1, 'u1', 'u2']);
  b.diz({ t: 'chat', c: 'perto', txt: 'oi de novo' });
  assert.equal(a.chat().length, 2, 'denunciou: não vê mais');
  for (let i = 0; i < 9; i++) c.diz({ t: 'chat', c: 'equipe', txt: 'oi ' + i });
  assert.ok(c.nao() >= 4, 'mensagens demais são seguradas');
});
