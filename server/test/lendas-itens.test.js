// Realyz Lendas: conferência de itens. Item inventado ou copiado não passa; item de verdade nunca é barrado nem apagado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { makeLendasItens, itemPossivel, chaveItem } from '../src/lendasItens.js';
import { makeLendasVivo } from '../src/lendasVivo.js';
import { novoItem, SLOTS, infernal, forca, preco, precoInf } from '../../jogos3d/src/classes.js';
import { codigo } from '../../jogos3d/src/nomes9.js';
import { cacas } from '../../jogos3d/src/treino.js';

const H = 3600e3;
function banco() {
  const db = openDb(':memory:');
  let t = 1.8e12;
  return { db, it: () => makeLendasItens(db, { agora: () => t }), passa: (ms) => (t += ms) };
}
const heroi = (m = {}) => ({ criado: 1, nome: 'Ana', classe: 'mago', nivel: 10, xpT: 0, ouro: 100, itens: [], depo: [], eq: {}, ...m });
const usuario = (db, id) => db.prepare("INSERT INTO users (id, kind, name, username, roles, created_at) VALUES (?, 'pessoa', ?, ?, '[]', 1)").run(id, id, id);

test('tudo o que o jogo sorteia é possível; mais forte que o máximo, não', () => {
  for (const c of ['guerreiro', 'mago', 'elfo', 'ladrao', 'paladino', 'necro', 'druida', 'assassino', 'monge']) for (const lv of [0, 1, 7, 60, 333, 1000]) for (const [s] of SLOTS) if (s !== 'amuleto') for (let r = 0; r < 5; r++) for (let n = 0; n < 12; n++) {
    const i = novoItem(c, lv, 0, s, r);
    assert.ok(itemPossivel(i), JSON.stringify(i));
  }
  const i = novoItem('mago', 50, 0, 'arma', 4);
  assert.ok(!itemPossivel({ ...i, b: { atq: Math.round(i.b.atq * 1.5) } }));
  assert.ok(!itemPossivel({ ...i, r: 0 }), 'raridade menor não tem essa força');
  assert.ok(!itemPossivel({ ...i, b: { ...i.b, cura: 5 } }), 'característica que a peça não tem');
});

test('item ganho passa para o outro e a cópia fica presa', () => {
  const { db, it } = banco(), l = it(), i = novoItem('mago', 12, 0, 'anel', 2), c = [['i', i]];
  l.salvou('u1', heroi({ itens: [i] }));
  assert.equal(l.confere('u1', c, 10), '');
  l.passa('u1', 'u2', c);
  assert.equal(l.confere('u2', c, 5), '');
  assert.match(l.confere('u1', c, 10), /outra pessoa/);
  l.salvou('u1', heroi({ itens: [i] }));
  assert.match(l.confere('u1', c, 10), /outra pessoa/, 'salvar a cópia não devolve o item');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM jogos_lendas_itens').get().n, 1);
});

test('item acabado de cair passa na hora, sem esperar salvar', () => {
  const l = banco().it();
  assert.equal(l.confere('u1', [['i', novoItem('mago', 12, 0, 'arma', 1)]], 10), '');
});

test('nível impossível, item forte demais e lendário em quantidade não passam', () => {
  const { it, passa } = banco(), l = it();
  assert.match(l.confere('u1', [['i', novoItem('mago', 900, 0, 'arma', 4)]], 1000), /conferido/);
  const i = novoItem('mago', 10, 0, 'arma', 1);
  assert.match(l.confere('u1', [['i', { ...i, b: { atq: 5000 } }]], 10), /conferido/);
  let n = 0;
  for (let k = 0; k < 80; k++) if (!l.confere('u1', [['i', novoItem('mago', 10, 0, 'arma', 4)]], 10)) n++;
  assert.equal(n, 30);
  passa(25 * H);
  assert.equal(l.confere('u1', [['i', novoItem('mago', 10, 0, 'arma', 4)]], 10), '', 'no outro dia volta a valer');
});

test('quem sobe rápido de verdade é acreditado', () => {
  const { it, passa } = banco(), l = it();
  l.salvou('u1', heroi({ nivel: 50 }));
  passa(H);
  l.salvou('u1', heroi({ nivel: 150 }));
  assert.equal(l.confere('u1', [['i', novoItem('mago', 160, 0, 'arma', 3)]], 150), '');
  assert.equal(cacas(50), 38);
  assert.equal(cacas(300), 73 + 200 * 0.165);
});

test('ouro: passa o que dá para ter ganho, não um bilhão', () => {
  const { it } = banco(), l = it();
  assert.equal(l.confere('u1', [['o', 20000]], 10), '');
  assert.match(l.confere('u1', [['o', 1e9]], 10), /mais ouro/);
  l.passa('u1', 'u2', [['o', 20000]]);
  assert.equal(l.confere('u2', [['o', 60000]], 1), '', 'o que recebeu pode passar adiante');
});

test('começo: o que os jogadores já tinham entra no livro, uma vez só, sem barrar item antigo', () => {
  const { db, it } = banco();
  usuario(db, 'u1');
  const velho = { ...novoItem('mago', 300, 0, 'bota', 4), b: { vida: 900, vel: 30 } }, r = novoItem('elfo', 5, 0, 'arma', 1), eq = novoItem('mago', 80, 0, 'arma', 4);
  const d = heroi({ nivel: 200, ouro: 5e6, itens: [velho], eq: { arma: eq }, reserva: [heroi({ criado: 2, depo: [r] })] });
  db.prepare('INSERT INTO jogos_lendas (user_id, criado, xp_total, nivel, dados, updated_at) VALUES (?,?,?,?,?,?)').run('u1', 1, 0, 200, JSON.stringify(d), 1);
  const l = it();
  assert.equal(l.comeca(), 3);
  assert.equal(it().comeca(), 0);
  assert.equal(l.confere('u1', [['i', velho], ['i', r], ['i', eq], ['o', 5e6]], 200), '');
});

test('na mesa: item falso não entra, e item trocado muda de dono', () => {
  const { it } = banco(), itens = it(), v = makeLendasVivo({ passo: 0, itens });
  const nova = (conta) => {
    const cx = [], j = v.entra(conta, { envia: (s) => cx.push(JSON.parse(s)), fecha() {} });
    const eu = { id: cx[0].id, diz: (m) => j.recebe(JSON.stringify(m)), tem: (t) => cx.filter((m) => m.t === t), ult: (t) => cx.filter((m) => m.t === t).at(-1) };
    eu.diz({ t: 'oi', p: { nome: conta, classe: 'mago', nivel: 10 } });
    eu.diz({ t: 'campo', i: 0 });
    return eu;
  };
  const a = nova('Ana'), b = nova('Beto');
  a.diz({ t: 'troca', id: b.id });
  b.diz({ t: 'trocasim', de: a.id, sim: true });
  const i = novoItem('mago', 10, 0, 'arma', 2), falso = { ...i, id: 'falso123', b: { atq: 300 } };
  a.diz({ t: 'poe', c: [['i', falso]] });
  assert.equal(a.ult('mesa').meu.length, 0);
  assert.match(a.ult('aviso').txt, /conferido/);
  a.diz({ t: 'poe', c: [['i', i]] });
  const m = a.ult('mesa');
  a.diz({ t: 'aceita', k: m.k, v: m.v });
  b.diz({ t: 'aceita', k: m.k, v: m.v });
  assert.equal(b.ult('chega').c[0][1].id, i.id);
  assert.equal(itens.confere('Beto', [['i', i]], 10), '');
  assert.match(itens.confere('Ana', [['i', i]], 10), /outra pessoa/);
});

test('encanto da encantadora vai junto com o item e não muda a conferência', async () => {
  const { limpaItem } = await import('../src/lendasTroca.js');
  const { ENCANTOS, tiposDe, poeEn, gastaEn } = await import('../../jogos3d/src/encantos9.js');
  for (const s of ['arma', 'arm', 'escudo', 'bota', 'anel', 'colar']) for (const k of tiposDe(s)) for (let n = 0; n < 3; n++) {
    const i = novoItem('guerreiro', 40, 0, s, 3), S = { ouro: 7e5, eq: { [s]: i }, classe: 'guerreiro' };
    assert.ok(poeEn(S, i, k, n)); assert.equal(S.ouro, 7e5 - ENCANTOS[k][5][n]);
    assert.ok(ENCANTOS[k][5][n] >= 250e3 && ENCANTOS[k][5][n] <= 700e3);
    assert.deepEqual(limpaItem(i).en, { k, n, s: 86400 }); assert.ok(itemPossivel(i));
    const { en, ...sem } = i; assert.equal(chaveItem(i), chaveItem(sem));
    assert.equal(gastaEn(S, 86399).length, 0); assert.equal(gastaEn(S, 5).length, 1); assert.ok(!i.en);
  }
  const i = novoItem('guerreiro', 40, 0, 'arma', 3);
  assert.ok(!limpaItem({ ...i, en: { k: 'tudo', n: 9, s: 1e9 } }).en, 'encanto inventado não passa');
  assert.ok(!poeEn({ ouro: 1e6, eq: {} }, i, 'vel', 0), 'velocidade só em bota');
  assert.ok(!poeEn({ ouro: 1000, eq: {} }, i, 'crit', 0), 'sem ouro não encanta');
});

test('item Infernal: mais forte que o comum, aceito pelo servidor, e falso não passa', () => {
  const media = (f) => { let a = 0; for (let n = 0; n < 300; n++) a += f(); return a / 300; };
  for (const c of ['guerreiro', 'mago', 'elfo', 'ladrao', 'paladino', 'necro', 'druida', 'assassino', 'monge']) for (const s of ['arma', 'arm', 'elmo', 'anel', 'colar', 'bota', 'calca']) for (const lv of [380, 580, 1000]) for (const r of [2, 3]) {
    for (let n = 0; n < 12; n++) {
      const a = novoItem(c, lv, 0, s, r), i = infernal(a);
      assert.ok(itemPossivel(i), JSON.stringify(i));
      assert.ok(i.n.length <= 48 && /Inferna(l|is)/.test(i.n), i.n);
      if (s !== 'arma' && s !== 'colar') assert.equal(codigo(i), codigo(a), 'o desenho continua o mesmo: ' + i.n);
      assert.ok(precoInf(i) > preco(i) * 10, 'comprar e revender na loja nunca dá lucro');
    }
    if (/^(arma|arm|elmo|calca)$/.test(s)) assert.ok(media(() => forca(infernal(novoItem(c, lv, 0, s, r)))) > media(() => forca(novoItem(c, lv, 0, s, r + 1))), `${c} ${s} ${r}: passa da raridade de cima`);
  }
  const i = infernal(novoItem('mago', 580, 0, 'arm', 3)), { inf: _, ...sem } = i;
  assert.ok(!itemPossivel(sem), 'sem a marca, a força não é possível');
  assert.ok(!itemPossivel({ ...i, r: 4 }) && !itemPossivel({ ...i, lv: 50 }), 'não existe infernal lendário nem de nível baixo');
  assert.ok(!itemPossivel({ ...i, b: { ...i.b, vida: i.b.vida * 2 } }));
  assert.notEqual(chaveItem(i), chaveItem(sem));
  const { it } = banco(), l = it();
  l.salvou('a', heroi({ nivel: 580, itens: [i] }));
  assert.ok(!itemPossivel({ ...i, s: 'escudo' }));
});
