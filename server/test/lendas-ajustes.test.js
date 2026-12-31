// Ajuste de herói pelo administrador: nível e masmorras, uma vez só, sem errar de herói e sem a cópia antiga voltar por cima.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { ajustaLendas as ajusta, AJUSTES } from '../src/lendasAjustes.js';
import { aChegar, chegou, entrega, juntaLendas } from '../src/lendasJunta.js';

const ajustaLendas = (db, o) => ajusta(db, { lista: [{ ...AJUSTES[0], ate: undefined }], ...o });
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

test('ajuste solto: sem o herói modelo, sobe o nível, dá as masmorras e leva para a ilha; a cópia do celular não desfaz', () => {
  const { db, poe, le } = nova();
  const lista = [{ ...AJUSTES[1], ate: undefined }];
  const antes = h('Birinha BR', 10, { nivel: 129, saiu: 5, ilha: 2, onde: { x: 1 }, xpT: 9e6 });
  poe('u1', antes);
  assert.deepEqual(ajusta(db, { lista, agora: () => 1000 }), ['2026-12-27-birinha-3']);
  const d = le('u1');
  assert.deepEqual([d.nivel, d.ilha, d.onde, d.venc.length], [200, 5, null, 37]);
  assert.equal(juntaLendas(d, { ...antes, xpT: 9.5e6, mexeu: 2000 }).nivel, 200);
  assert.deepEqual(ajusta(db, { lista }), [], 'uma vez só');
});

test('ajuste solto: nome repetido vale a conta que está jogando agora; as duas jogando, não mexe', () => {
  const lista = [{ ...AJUSTES[1], ate: undefined }];
  const a = nova();
  a.poe('u1', h('Birinha', 10));
  a.poe('u2', h('Birinha', 50));
  a.db.prepare('UPDATE jogos_lendas SET updated_at = ? WHERE user_id = ?').run(9e7, 'u2');
  assert.equal(ajusta(a.db, { lista, agora: () => 9e7 + 1000 }).length, 1);
  assert.deepEqual([a.le('u1').nivel, a.le('u2').nivel], [40, 200]);
  const b = nova();
  b.poe('u1', h('Birinha', 10));
  b.poe('u2', h('Birinha', 50));
  assert.deepEqual(ajusta(b.db, { lista, agora: () => 1000 }), []);
});

test('iguala masmorras: ganha só as que faltam, sem mexer no resto, e jogar mais no celular não desfaz', () => {
  const { db, poe, le } = nova();
  const lista = [AJUSTES.find((a) => a.igualaA)];
  const eu = h('Nsd Angel', 40, { venc: [1, 2, 9], nivel: 210, xpT: 2e7, fase: 10, saiu: 5, ilha: 6, mexeu: 500 });
  poe('u1', { ...h('Outro', 41), reserva: [eu], troca: 60 });
  poe('u2', h('Birinha', 10, { venc: [1, 2, 3, 76], nivel: 205, fase: 77, saiu: 5 }));
  assert.equal(ajusta(db, { lista, agora: () => 1000 }).length, 1);
  const d = le('u1'), a = d.reserva[0];
  assert.deepEqual(a.venc, [1, 2, 9, 3, 76]);
  assert.deepEqual({ ...a, venc: 0, fase: 0, mexeu: 0 }, { ...eu, venc: 0, fase: 0, mexeu: 0 });
  assert.deepEqual(le('u2').venc, [1, 2, 3, 76], 'o Birinha não muda');
  assert.deepEqual(JSON.parse(db.prepare('SELECT antes FROM jogos_ajustes').get().antes).novas, [3, 76]);
  // ele continuou jogando com a cópia de antes: mais XP e outra masmorra
  const cel = { ...h('Outro', 41), reserva: [{ ...eu, xpT: 3e7, ouro: 999, venc: [1, 2, 9, 10], mexeu: 9000 }], troca: 60 };
  for (const j of [juntaLendas(d, cel), juntaLendas(cel, d)]) {
    const x = j.reserva.find((r) => r.criado === 40);
    assert.deepEqual([x.ouro, x.xpT, [...x.venc].sort((p, q) => p - q)], [999, 3e7, [1, 2, 3, 9, 10, 76]]);
  }
  assert.deepEqual(ajusta(db, { lista, agora: () => 1000 }), [], 'uma vez só');
});

test('iguala masmorras: sem achar um dos dois heróis, espera', () => {
  const { db, poe, le } = nova();
  poe('u1', h('Nsd Angel', 40));
  assert.deepEqual(ajusta(db, { lista: [AJUSTES.find((a) => a.igualaA)], agora: () => 1000 }), []);
  assert.deepEqual(le('u1').venc, [1, 2, 3]);
});

test('preso na masmorra: a conta pelo nome de usuário, masmorra vencida, volta para a cidade e nada mais muda', () => {
  const lista = [{ ...AJUSTES.find((a) => a.usuario === 'overlordblack'), ate: undefined }];
  const a = nova();
  a.db.exec("CREATE TABLE users (id TEXT, username TEXT); INSERT INTO users VALUES ('u1','OverlordBlack'),('u2','outro')");
  const preso = h('Sombra', 10, { nivel: 3, venc: [], fase: 1, onde: { f: 1, s: 5, t: 500, c: 10 } });
  a.poe('u1', { ...h('Reserva', 20), reserva: [preso], troca: 30 });
  a.poe('u2', h('Overlordblack', 40, { venc: [] }));
  assert.deepEqual(ajusta(a.db, { lista, agora: () => 1000 }), ['2026-12-29-overlordblack']);
  const d = a.le('u1'), b = d.reserva[0];
  assert.deepEqual([b.venc, b.fase, b.onde, b.tira9.f, b.nivel, b.ouro, b.xpT], [[1], 2, null, 1, 3, 100, 90000]);
  assert.deepEqual(d.venc, [1, 2, 3], 'o outro herói da conta não muda');
  assert.deepEqual(a.le('u2').venc, [], 'a outra conta não muda');
  // o aparelho dele, com mais XP e ainda na masmorra, recebe a masmorra vencida e o pedido para sair
  const j = juntaLendas(d, { ...preso, xpT: 99999, mexeu: 5000, troca: 6000, reserva: [] });
  assert.deepEqual([j.criado, j.xpT, j.venc, j.tira9.f], [10, 99999, [1], 1]);
  assert.deepEqual(ajusta(a.db, { lista }), [], 'uma vez só');
  const b2 = nova();
  assert.deepEqual(ajusta(b2.db, { lista }), [], 'conta que não existe: espera');
});

test('recomeçar do zero: dois heróis (até na mesma conta), mantém profissão e aparência, e a cópia do aparelho não volta', () => {
  const { db, poe, le } = nova();
  const lista = AJUSTES.filter((a) => a.zera).map((a) => ({ ...a, ate: undefined }));
  assert.equal(lista.length, 3);
  const cor = { pele: 2, sexo: 1 };
  const f = h('NSD Fuinha', 10, { classe: 'ladrao', raca: 'humano', cor, nivel: 80, xpT: 5e6 });
  const m = h('Rei Macaco', 20, { classe: 'monge', raca: 'humano', cor, nivel: 90, xpT: 6e6, casas: ['0:1'] });
  const o = h('Outro', 30, { raca: 'humano', cor });
  poe('u1', { ...f, reserva: [m, o], troca: 40 });
  poe('u2', h('Mais Um', 50));
  assert.equal(ajusta(db, { lista, agora: () => 1000 }).length, 2);
  const d = le('u1');
  const l = [d, ...d.reserva];
  assert.deepEqual(l.map((x) => [x.nome, x.classe, x.nivel, x.xpT]), [['NSD Fuinha', 'ladrao', 0, 0], ['Rei Macaco', 'monge', 0, 0], ['Outro', 'mago', 40, 90000]]);
  for (const x of l.slice(0, 2)) {
    assert.deepEqual(x.cor, cor);
    assert.deepEqual([x.itens, x.depo, x.casas, x.venc, x.ouro, x.fase], [[], [], [], [], 40, 1]);
  }
  assert.equal(new Set(l.map((x) => x.criado)).size, 3);
  assert.deepEqual(db.prepare('SELECT antes FROM jogos_ajustes ORDER BY id').all().map((x) => JSON.parse(x.antes).nivel), [80, 90]);
  assert.equal(le('u2').nivel, 40);
  // o aparelho continuou jogando com o antigo, e até trocou de herói depois: não volta
  for (const local of [{ ...f, xpT: 9e6, troca: 9999, reserva: [m, o] }, { ...m, xpT: 9e6, troca: 9999, reserva: [f, o] }]) {
    for (const j of [juntaLendas(d, local), juntaLendas(local, d)]) {
      const k = [j, ...j.reserva];
      assert.equal(k.length, 3);
      assert.equal(j.nome, local.nome);
      assert.deepEqual(k.filter((x) => x.nome !== 'Outro').map((x) => x.nivel), [0, 0]);
    }
  }
  // o jogo aberto na versão de antes não conhece o recomeço: o conjunto da conta chega com a data mais nova e o antigo sai
  const e = entrega(d, 50000);
  assert.ok(e.troca > 50000 && aChegar(e));
  assert.ok(aChegar(chegou(juntaLendas(d, { ...f, troca: 9999, reserva: [d, m, o] }), { ...f, reserva: [d, m, o] })), 'o aparelho ainda tem o antigo');
  assert.ok(!aChegar(chegou(juntaLendas(d, e), e)), 'chegou no aparelho');
  // e o que ele jogar com o novo fica
  const joga = { ...d, nivel: 3, xpT: 500, mexeu: 5000 };
  assert.equal(juntaLendas(d, joga).nivel, 3);
  assert.deepEqual(ajusta(db, { lista }), []);
});

test('Divino: nível 27 e o mesmo número de masmorras do Bira; só o druida, uma vez só, e a cópia do aparelho não desfaz', () => {
  const { db, poe, le } = nova();
  const lista = [AJUSTES.find((a) => a.nivelPara)];
  const eu = h('Divino', 40, { classe: 'druida', nivel: 12, xpT: 9000, venc: [1, 4], fase: 5, mexeu: 500 });
  poe('u1', { ...h('Nsd Angel', 41, { nivel: 591 }), reserva: [eu, h('Bira', 42, { venc: [1, 2, 3, 5, 6], nivel: 30 })], troca: 60 });
  poe('u2', h('Birinha', 10, { venc: venc37 }));
  assert.deepEqual(ajusta(db, { lista, agora: () => 1000 }), ['2026-12-30-divino-27']);
  const d = le('u1'), a = d.reserva.find((x) => x.nome === 'Divino');
  assert.deepEqual([a.nivel, a.venc, a.pts, a.fase], [27, [1, 4, 2, 3, 5], 2 + 45, 6]);
  assert.deepEqual([d.nome, d.nivel, d.reserva.find((x) => x.nome === 'Bira').venc.length], ['Nsd Angel', 591, 5]);
  const j = juntaLendas(d, { ...eu, xpT: 12000, mexeu: 9000, troca: 9000, reserva: [] });
  assert.equal([j, ...j.reserva].find((x) => x.nome === 'Divino').nivel, 27);
  assert.deepEqual(ajusta(db, { lista }), [], 'uma vez só');
});

test('Divino: sem o barco, não recebe masmorra das outras ilhas', () => {
  const { db, poe, le } = nova();
  poe('u1', h('Divino', 40, { classe: 'druida', nivel: 12, venc: [] }));
  poe('u2', h('Bira', 10, { venc: [1, 2, 25], saiu: 5 }));
  ajusta(db, { lista: [AJUSTES.find((a) => a.nivelPara)], agora: () => 1000 });
  assert.deepEqual([le('u1').venc, le('u1').saiu], [[1, 2], undefined]);
});

test('devolve: o herói recomeçado fica no nível de agora e recebe de volta espada, equipamentos, ouro, mochila e depósito', () => {
  const { db, poe, le } = nova();
  const zera = { id: 'z', heroi: 'ncon', zera: true };
  const espada = { id: 'e1', s: 'arma', r: 3, lv: 8, a: 'leao', n: 'Espada' };
  const velho = h('Ncon', 10, { classe: 'guerreiro', raca: 'humano', cor: { pele: 1 }, nivel: 10, xpT: 9000, venc: [1, 2], ouro: 263, poc: 25, casas: ['0:2'], eq: { arma: espada, arm: { id: 'a1', s: 'arm' } }, itens: [{ id: 'i1' }], depo: [{ id: 'd1' }], roda: [3, 0, 0] });
  poe('u1', { ...velho, reserva: [h('Outro', 30)], troca: 40 });
  const dev = { id: 'v', devolve: 'z' };
  assert.equal(ajusta(db, { lista: [dev], agora: () => 900 }).length, 0, 'espera o recomeço');
  assert.deepEqual(ajusta(db, { lista: [zera], agora: () => 1000 }), ['z']);
  const z = le('u1');
  // jogou um pouco com o herói zerado
  db.prepare('DELETE FROM jogos_lendas WHERE user_id = ?').run('u1');
  poe('u1', { ...z, nivel: 2, xpT: 300, xp: 5, venc: [1], ouro: 100, itens: [{ id: 'n1' }], mexeu: 1500 });
  assert.deepEqual(ajusta(db, { lista: [zera, dev], agora: () => 2000 }), ['v']);
  const d = le('u1');
  assert.deepEqual([d.nome, d.nivel, d.xpT, d.venc, d.roda], ['Ncon', 2, 300, [1], [0, 0, 0]]);
  assert.deepEqual([d.eq.arma.id, d.eq.arm.id, d.itens.map((i) => i.id), d.depo.map((i) => i.id), d.ouro, d.casas], ['e1', 'a1', ['i1', 'n1'], ['d1'], 323, ['0:2']]);
  assert.equal(d.reserva.length, 1);
  // nem a cópia zerada nem a antiga do aparelho voltam por cima
  for (const local of [{ ...z, nivel: 2, xpT: 400, troca: 99999 }, { ...velho, xpT: 99999, troca: 99999 }]) {
    const j = [juntaLendas(d, local), juntaLendas(local, d)];
    for (const k of j) assert.deepEqual([k.nome, k.eq.arma.id, k.nivel, [k, ...k.reserva].filter((x) => x.nome === 'Ncon').length], ['Ncon', 'e1', 2, 1]);
  }
  assert.deepEqual(ajusta(db, { lista: [zera, dev], agora: () => 3000 }), []);
});
