// Realyz Lendas ao vivo: ver os outros no mapa, equipe de até 7, masmorra junto e troca de anfitrião.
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

test('saiu do jogo e continua na sala de voz: mesma equipe, sem aparecer no mapa, e volta para o jogo', () => {
  const { v, nova, passa } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto', 'elfo', 3);
  junta(a, b);
  a.diz({ t: 'voz', on: true });
  b.diz({ t: 'voz', on: true });
  const lider = b.ult('grupo').g.lider;
  assert.equal(lider, a.id);
  a.saiu(); // fechou o jogo
  assert.deepEqual(b.ult('voz').l, [b.id]);
  // a página da sala de voz se liga com a mesma conta
  const cx = [];
  const s = v.entra('u1', { envia: (x) => cx.push(JSON.parse(x)), fecha: () => {} });
  const ult = (t) => cx.filter((m) => m.t === t).at(-1);
  s.recebe('{"t":"sala"}');
  assert.equal(ult('grupo').g.lider, a.id, 'a sala continua do mesmo líder');
  s.recebe('{"t":"voz","on":true}');
  assert.deepEqual(ult('voz').l.sort(), [a.id, b.id].sort());
  assert.equal(ult('voz').novo, true);
  assert.equal(b.ult('grupo').g.membros.find((p) => p.id === a.id).sv, 1);
  assert.equal(b.ult('grupo').g.membros.find((p) => p.id === a.id).nome, 'Ana');
  v.tique();
  assert.deepEqual(b.ult('m') ? b.ult('m').l : [], [], 'não aparece parado no mapa');
  passa(600000); // passa do prazo da vaga: quem está na sala não sai da equipe
  v.tique();
  assert.equal(b.ult('grupo').g.membros.length, 2);
  s.recebe(JSON.stringify({ t: 'vz', pa: b.id, d: { c: 1 } }));
  assert.equal(b.ult('vz').de, a.id);
  // voltou ao jogo: a página da sala é avisada e o jogo assume o lugar
  const c2 = [];
  const j = v.entra('u1', { envia: (x) => c2.push(JSON.parse(x)), fecha: () => {} });
  assert.ok(ult('outro'));
  j.recebe(JSON.stringify({ t: 'oi', p: { nome: 'Ana', classe: 'mago', nivel: 3 } }));
  j.recebe('{"t":"campo","i":0}');
  j.recebe('{"t":"p","v":[1,0,0,0]}');
  assert.ok(!b.ult('grupo').g.membros.find((p) => p.id === a.id).sv);
  v.tique();
  assert.equal(b.ult('m').l.length, 1);
  // sem equipe não tem sala
  const c3 = [];
  v.entra('u7', { envia: (x) => c3.push(JSON.parse(x)), fecha: () => {} }).recebe('{"t":"sala"}');
  assert.equal(c3.filter((m) => m.t === 'grupo').at(-1).g, null);
});

test('a mesma cripta abre uma cópia para cada equipe: uma não vê a outra, nem quem ficou no mapa', () => {
  const { v, nova, passa } = mesa();
  const [a, b, c, d, e] = ['Ana', 'Beto', 'Caio', 'Duda', 'Eva'].map((n, i) => nova('u' + i, n, 'mago', i));
  junta(a, b);
  junta(c, d);
  passa(5000);
  a.diz({ t: 'vai', fase: 41 });
  c.diz({ t: 'vai', fase: 41 });
  const s1 = a.ult('vai'), s2 = c.ult('vai');
  assert.equal(s1.fase, s2.fase);
  assert.notEqual(s1.sem, s2.sem, 'cada equipe tem a sua cópia');
  for (const x of [a, b]) x.diz({ t: 'dentro', sem: s1.sem });
  for (const x of [c, d]) x.diz({ t: 'dentro', sem: s2.sem });
  a.diz({ t: 'd', k: 'j', x: 1, z: 2 });
  assert.equal(b.ult('d').de, a.id, 'a própria equipe recebe');
  assert.ok(!c.ult('d') && !d.ult('d') && !e.ult('d'), 'a outra equipe não recebe nada');
  v.tique();
  assert.deepEqual(e.ult('m') ? e.ult('m').l : [], [], 'quem está no mapa não vê quem está na cripta');
  // sozinho numa cripta também some do mapa, e volta quando sai
  const f = nova('u9', 'Fabi', 'mago', 5);
  v.tique();
  assert.deepEqual(e.ult('m').l.map((x) => x[0]), [f.id]);
  f.diz({ t: 'campo', i: -1 });
  v.tique();
  assert.deepEqual(e.ult('m').l, []);
  f.diz({ t: 'campo', i: 0 });
  v.tique();
  assert.deepEqual(e.ult('m').l.map((x) => x[0]), [f.id]);
});

test('ao conectar, os heróis da conta chegam direto no jogo, só os da própria conta', () => {
  let t = 1e6;
  const v = makeLendasVivo({ passo: 0, agora: () => t, herois: (id) => ({ dono: id, dados: { nome: 'Herói de ' + id } }) });
  const cx = [];
  const j = v.entra('u1', { envia: (s) => cx.push(JSON.parse(s)), fecha: () => {} });
  const h = () => cx.filter((m) => m.t === 'herois');
  assert.deepEqual(h()[0], { t: 'herois', dono: 'u1', dados: { nome: 'Herói de u1' } });
  j.recebe('{"t":"herois"}');
  assert.equal(h().length, 1, 'não repete sem parar');
  t += 4000;
  j.recebe('{"t":"herois"}'); // vale antes de ter personagem
  assert.equal(h().length, 2);
});

test('voz da equipe: só quem é da equipe e está na conversa troca recados de ligação', () => {
  const { nova } = mesa();
  const [a, b, c] = ['Ana', 'Beto', 'Caio'].map((n, i) => nova('u' + i, n));
  a.diz({ t: 'voz', on: true });
  assert.deepEqual(a.ult('voz').l, [], 'sem equipe não tem conversa');
  junta(a, b);
  a.diz({ t: 'voz', on: true });
  a.diz({ t: 'vz', pa: b.id, d: { s: 1 } });
  assert.ok(!b.ult('vz'), 'quem não entrou na conversa não recebe');
  b.diz({ t: 'voz', on: true });
  assert.deepEqual([b.ult('voz').novo, b.ult('voz').l], [true, [a.id, b.id]]);
  assert.ok(!a.ult('voz').ice || a.ult('voz').l.length === 2);
  b.diz({ t: 'vz', pa: a.id, d: { s: 'oi' } });
  assert.deepEqual(a.ult('vz'), { t: 'vz', de: b.id, d: { s: 'oi' } });
  c.diz({ t: 'vz', pa: a.id, d: { s: 'x' } });
  assert.equal(a.ult('vz').de, b.id, 'de fora não entra');
  junta(a, c);
  b.diz({ t: 'sai' });
  assert.deepEqual(a.ult('voz').l, [a.id], 'saiu da equipe, saiu da conversa');
});

test('nome ofensivo ou com link vira Aventureiro e a ficha é conferida', () => {
  const { v, nova } = mesa();
  const a = nova('u1', 'Ana');
  nova('u2', 'www.golpe.com', 'hacker', 5);
  v.tique();
  assert.deepEqual([a.ult('q').l[0].nome, a.ult('q').l[0].classe], ['Aventureiro', 'guerreiro']);
});

test('equipe de até 7, masmorra com a mesma semente e recados só para a equipe', () => {
  const { nova, passa } = mesa();
  const [a, b, c, d, e, f] = ['Ana', 'Beto', 'Caio', 'Duda', 'Eva', 'Fabi'].map((n, i) => nova('u' + i, n));
  b.diz({ t: 'responde', de: a.id, sim: true });
  assert.ok(!a.ult('grupo'), 'sem convite não entra');
  const h = nova('u8', 'Hugo'), i = nova('u9', 'Iara');
  [b, c, d, f, h, i].forEach((x) => junta(a, x));
  assert.equal(a.ult('grupo').g.membros.length, 7);
  a.diz({ t: 'convida', id: e.id });
  assert.match(a.ult('aviso').txt, /já tem 7/);
  [f, h, i].forEach((x) => x.diz({ t: 'sai' }));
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
  assert.equal(c.ult('grupo').g.membros.length, 4, 'quem caiu continua na equipe');
  passa(5000);
  a.diz({ t: 'vai', fase: 8 });
  assert.match(a.ult('aviso').txt, /já está em uma masmorra/);
  b.diz({ t: 'sai' });
  assert.equal(c.ult('grupo').g.membros.length, 4, 'conexão antiga não manda mais nada');
  a.diz({ t: 'tira', id: b.id });
  a.diz({ t: 'sai' });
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

test('equipe não se desfaz: queda guarda a vaga, volta para a mesma equipe e só acaba depois de 5 minutos', () => {
  const { v, nova, passa } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto');
  junta(a, b);
  a.diz({ t: 'vai', fase: 12 });
  const sem = a.ult('vai').sem;
  [a, b].forEach((x) => x.diz({ t: 'dentro', sem }));
  b.saiu();
  assert.equal(a.ult('grupo').g.membros.find((p) => p.id === b.id).aus, 1);
  passa(200000);
  v.tique();
  const b2 = nova('u2', 'Beto');
  assert.equal(b2.id, b.id, 'volta como a mesma pessoa');
  b.saiu(); // a conexão velha termina de fechar depois
  const g = b2.ult('grupo').g;
  assert.deepEqual([g.membros.length, g.sem, g.fase, g.membros.some((p) => p.aus)], [2, sem, 12, false]);
  b2.diz({ t: 'dentro', sem });
  assert.deepEqual(a.ult('grupo').g.dentro, [a.id, b.id]);
  const b3 = nova('u2', 'Beto'); // abriu de novo sem fechar
  assert.ok(b2.ult('outro') && b2.ult('fechou') && b3.ult('grupo').g.membros.length === 2);
  b3.saiu();
  passa(301000);
  v.tique();
  assert.equal(a.ult('grupo').g, null, 'passou o tempo: a vaga acaba');
  assert.equal(v.total(), 1);
});

test('servidor atualizado: a equipe se monta de novo pela chave; quem saiu não volta', () => {
  const um = mesa();
  const a = um.nova('u1', 'Ana'), b = um.nova('u2', 'Beto');
  junta(a, b);
  const { chave } = a.ult('grupo').g, gr = { k: chave, sem: 77, fase: 12 };
  const { v, nova, passa } = mesa();
  const a2 = nova('u1', 'Ana'), b2 = nova('u2', 'Beto'), c = nova('u3', 'Caio');
  a2.diz({ t: 'oi', p: { nome: 'Ana' }, gr });
  b2.diz({ t: 'oi', p: { nome: 'Beto' }, gr });
  assert.deepEqual([a2.ult('grupo').g.membros.length, b2.ult('grupo').g.sem], [2, 77]);
  c.diz({ t: 'oi', p: { nome: 'Caio' }, gr: { k: 'x' } });
  assert.ok(!c.ult('grupo'));
  a2.diz({ t: 'convida', id: c.id });
  c.diz({ t: 'responde', de: a2.id, sim: true });
  b2.diz({ t: 'sai' });
  passa(700000);
  b2.diz({ t: 'oi', p: { nome: 'Beto' }, gr });
  assert.equal(b2.ult('grupo').g, null);
  assert.equal(v.grupos.size, 1);
});

test('mapa aberto: a equipe na mesma ilha divide as criaturas; quem chega vai para o fim e quem sai passa a vez', () => {
  const { nova } = mesa();
  const [a, b, c] = ['Ana', 'Beto', 'Caio'].map((n, i) => nova('u' + i, n));
  a.diz({ t: 'campo', i: 8 });
  assert.ok(!a.ult('campo'), 'sozinho não recebe nada');
  b.diz({ t: 'campo', i: 8 });
  c.diz({ t: 'campo', i: 8 });
  junta(a, b);
  assert.deepEqual(a.ult('campo'), { t: 'campo', i: 8, l: [a.id, b.id], anf: a.id });
  assert.deepEqual(b.ult('campo'), a.ult('campo'));
  assert.ok(!c.ult('campo'), 'quem não é da equipe fica de fora');
  a.diz({ t: 'dc', l: [{ k: 'n', id: 1 }] });
  assert.deepEqual(b.ult('d'), { t: 'd', c: 1, de: a.id, l: [{ k: 'n', id: 1 }] });
  assert.ok(!c.ult('d') && !a.ult('d'));
  a.diz({ t: 'cede' });
  assert.equal(b.ult('campo').anf, b.id, 'minimizou: outro assume');
  b.diz({ t: 'campo', i: 9 });
  assert.deepEqual(a.ult('campo').l, [a.id]);
  const n = b.cx.length;
  a.diz({ t: 'dc', l: [{ k: 'n', id: 2 }] });
  assert.equal(b.cx.length, n, 'em outra ilha não recebe');
  b.diz({ t: 'campo', i: 8 });
  assert.deepEqual(b.ult('campo').l, [a.id, b.id]);
  a.saiu();
  assert.deepEqual(b.ult('campo'), { t: 'campo', i: 8, l: [b.id], anf: b.id });
});

test('quem ficou sozinho numa equipe vazia (servidor atualizado ou amigos que caíram) pode ser chamado e chamar', () => {
  const antes = mesa();
  const a0 = antes.nova('u1', 'Ana'), b0 = antes.nova('u2', 'Beto');
  junta(a0, b0);
  const { v, nova } = mesa(); // servidor novo: só a Ana volta com a chave antiga
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto', 'elfo', 3), c = nova('u3', 'Caio', 'necro', 4);
  a.diz({ t: 'oi', gr: { k: a0.ult('grupo').g.chave, sem: 0, fase: 0 }, p: { nome: 'Ana', classe: 'mago', nivel: 3 } });
  assert.equal(a.ult('grupo').g.membros.length, 1);
  b.diz({ t: 'lista' });
  assert.equal(b.ult('lista').l.find((p) => p.id === a.id).equipe, 0, 'aparece livre para chamar');
  junta(b, a);
  assert.deepEqual(a.ult('grupo').g.membros.map((m) => m.nome), ['Beto', 'Ana']);
  // o Beto cai: a Ana fica só com a vaga guardada dele e o Caio pode chamar
  b.saiu();
  junta(c, a);
  assert.deepEqual(a.ult('grupo').g.membros.map((m) => m.nome), ['Caio', 'Ana']);
  // numa equipe com gente de verdade, continua sem poder
  const d = nova('u4', 'Duda');
  d.diz({ t: 'convida', id: a.id });
  assert.match(d.ult('aviso').txt, /já está em outra equipe/);
  assert.equal(v.grupos.size, 1);
});

test('equipe cheia só de vagas guardadas: a de quem caiu é liberada para quem chega', () => {
  const { nova } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto'), c = nova('u3', 'Caio'), d = nova('u4', 'Duda'), e = nova('u5', 'Eva'), f = nova('u6', 'Fabi');
  const g = nova('u7', 'Gil'), h = nova('u8', 'Hugo');
  [b, c, d, f, g, h].forEach((x) => junta(a, x));
  a.diz({ t: 'convida', id: e.id });
  assert.match(a.ult('aviso').txt, /já tem 7/);
  b.saiu();
  junta(a, e);
  assert.deepEqual(a.ult('grupo').g.membros.map((m) => m.nome), ['Ana', 'Caio', 'Duda', 'Fabi', 'Gil', 'Hugo', 'Eva']);
});

test('a lista mostra todos que estão jogando, mesmo em outra cópia do mapa ou numa cripta, e dá para chamar', () => {
  const { v, nova } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto', 'elfo', 9000), c = nova('u3', 'Caio');
  v.gente.get(b.id).mapa = 2;
  c.diz({ t: 'campo', i: -1 });
  a.diz({ t: 'lista' });
  assert.deepEqual(a.ult('lista').l.map((p) => p.nome).sort(), ['Beto', 'Caio']);
  junta(a, b);
  assert.equal(a.ult('grupo').g.membros.length, 2);
});

test('cores livres do herói: passam só as partes conhecidas e só cor em #rrggbb', () => {
  const { v, nova } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto', 'elfo', 3);
  b.diz({ t: 'oi', p: { nome: 'Beto', classe: 'elfo', nivel: 3, cor: { roupa: 2, x: { cabelo: '#c8202f', roupa: '#15161B', capa: 'red', metal: '#fff', xis: '#ffffff', pele: 5 } } } });
  v.tique();
  assert.deepEqual(a.ult('q').l[0].cor.x, { cabelo: '#c8202f', roupa: '#15161B' });
  assert.equal(a.ult('q').l[0].cor.roupa, 2);
});

test('F5 sozinho na masmorra: a ficha enviada de novo não cria uma cópia na cidade', () => {
  const { v, nova } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto', 'elfo', 3);
  const ficha = (nivel) => ({ t: 'oi', p: { nome: 'Beto', classe: 'elfo', nivel, arma: 1, cor: { roupa: 2 } } });
  const veBeto = (id) => { v.tique(); return a.ult('m').l.some((x) => x[0] === id); };
  b.diz({ t: 'campo', i: 0 });
  assert.ok(veBeto(b.id), 'na cidade, aparece');
  b.diz({ t: 'campo', i: -1 });
  assert.ok(!veBeto(b.id), 'na masmorra, some');
  b.saiu();
  const n = nova('u2', 'Beto', 'elfo', 0);
  n.diz({ t: 'campo', i: -1 });
  assert.ok(!veBeto(n.id), 'depois do F5 continua fora do mapa');
  n.diz(ficha(4));
  assert.ok(!veBeto(n.id), 'subiu de nível lá dentro: continua fora do mapa');
  n.diz({ t: 'campo', i: 0 });
  n.diz(ficha(5));
  assert.ok(veBeto(n.id), 'voltou para a cidade: aparece de novo');
});

test('líder passa a liderança; quem não é líder não consegue, e só para alguém da equipe', () => {
  const { v, nova } = mesa();
  const a = nova('u1', 'Ana'), b = nova('u2', 'Beto', 'elfo', 3), c = nova('u3', 'Caio', 'mago', 3);
  a.diz({ t: 'convida', id: b.id });
  b.diz({ t: 'responde', de: a.id, sim: true });
  const lider = () => a.ult('grupo').g.lider;
  const era = lider(), outro = era === a.id ? b : a, eu = era === a.id ? a : b;
  outro.diz({ t: 'lider', id: outro.id });
  assert.equal(lider(), era);
  eu.diz({ t: 'lider', id: c.id });
  assert.equal(lider(), era);
  eu.diz({ t: 'lider', id: outro.id });
  assert.equal(lider(), outro.id);
  assert.ok(v);
});
