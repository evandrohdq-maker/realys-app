// Realyz Ascensão (jogo de história): luta, XP em equipe, itens, troca, mercado e entrada pelo bilhete.
// Base copiada do robô das duas contas: faz tudo o que duas pessoas fazem uma com a outra no Realyz, do jeito que o
// app e o site fazem (mesmos endereços do servidor). Se algo quebrar, o relatório diz em português
// qual passo falhou, para corrigir antes de ir para o servidor.
//   npm test   (roda sozinho no GitHub a cada mudança no servidor)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

import { CLASSES, precoCampeao, parteXp, mapaMasmorra, MASMORRAS, xpPara } from '../src/rpg/comum.js';

let app, base, dir;
const S = {};
const enviados = []; // e-mails que o servidor mandaria (código do esqueci a senha)

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-rpg-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345', testDeposits: true, mail: { ready: true, send: async (m) => enviados.push(m) } }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

async function api(method, path, { who, body, headers = {}, raw } = {}) {
  const h = { ...headers };
  if (who) h.Authorization = `Bearer ${S[who].token}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    data = text;
  }
  return { status: res.status, data };
}
// passo: o que a pessoa estava fazendo (aparece no relatório se falhar).
const ok = async (passo, ...a) => {
  const r = await api(...a);
  assert.ok(r.status < 300, `FALHOU: ${passo} → ${a[0]} ${a[1]} respondeu ${r.status}: ${JSON.stringify(r.data)}`);
  return r.data;
};

const keep = (who, d) => (S[who] = { token: d.accessToken, id: d.user.id });

const P = {}; // quem → { con, recebe, msgs }
const DOCS = ['529.982.247-25', '111.444.777-35', '390.533.447-05', '168.995.350-09', '935.411.347-80'];
async function conta(q, i) { keep(q, await ok(`${q} se cadastrar`, 'POST', '/auth/signup', { body: { kind: 'pessoa', name: `${q} Teste`, doc: DOCS[i], username: `jog${q}`, email: `${q}@realyz.com.br`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO } })); }
function liga(q, classe) { const g = app.hub.jogo, p = { msgs: [], de: (t) => p.msgs.filter((m) => m.t === t), ult: (t) => p.de(t).at(-1), con: { manda: (t) => p.msgs.push(JSON.parse(t)), fecha() {} } }; P[q] = p; p.recebe = g.conecta(S[q].id, p.con); p.diz = (o) => p.recebe(JSON.stringify(o)); if (classe) p.diz({ t: 'criar', nome: `Heroi ${q}`, classe, visual: { pele: 2 } }); return p; }
const viva = (q) => app.hub.jogo._.online.get(S[q].id);
// Robô: anda até o inimigo mais perto (ou até a próxima sala) e usa tudo.
function joga(qs, max = 12000) {
  const _ = app.hub.jogo._; let k = 0; const s0 = viva(qs[0]).sala;
  for (; k < max; k++) {
    const Sl = viva(qs[0]).sala; if (Sl !== s0) break;
    if (k % 3 === 0) for (const q of qs) { const v = viva(q); if (v.morto) continue; const vivos = [...Sl.mon.values()].filter((m) => !m.dono && m.hp > 0 && m.sala <= Sl.ab).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z)); const corpo = v.c.classe === 'necromante' && [...Sl.mon.values()].find((m) => !m.dono && m.hp <= 0 && m.b.esp && !m.usado && v.c.nivel > 0); const m = corpo || vivos[0], alc = corpo ? 4 : CLASSES[v.c.classe].alc * 0.75; let tx = 0, tz = 0; if (m) { const d = Math.hypot(m.x - v.x, m.z - v.z); const sala = Sl.mapa.salas[m.sala], dentro = Math.abs(v.x - sala.x) < sala.w && Math.abs(v.z - sala.z) < sala.h; const al = dentro ? m : rota(Sl, v, m.sala); if (d > alc || !dentro) { const L = Math.hypot(al.x - v.x, al.z - v.z) || 1; tx = (al.x - v.x) / L; tz = (al.z - v.z) / L; } else if (alc > 5 && d < 4) { tx = -(m.x - v.x) / d; tz = -(m.z - v.z) / d; } }
      P[q].diz({ t: 'mv', x: tx, z: tz }); P[q].diz({ t: 'a', v: true }); for (const i of [0, 1, 2]) if (k % 9 === 0) P[q].diz({ t: 'h', i }); if (v.hp < v.f.hp * 0.5) P[q].diz({ t: 'pot', k: 'vida' }); }
    _.passo(Sl, 0.08); if (k % 12 === 0) zeraLimite(qs);
  }
  return k * 0.08;
}
const rota = (Sl, v, sala) => { const s = Sl.mapa.salas; for (let i = 0; i < sala; i++) if (Math.abs(v.x - s[i].x) < s[i].w && Math.abs(v.z - s[i].z) < s[i].h) return s[i + 1]; return s[sala]; };
const real = Date.now; let avanco = 0; const zeraLimite = () => { avanco += 1001; }; // o limite é de pedidos por segundo
test('entrada pelo bilhete (uma vez só)', async () => {
  for (const [i, q] of ['ana', 'bia', 'caio', 'davi', 'eva'].entries()) await conta(q, i);
  const { bilhete } = await ok('pedir o bilhete', 'POST', '/jogos/ascensao/bilhete', { who: 'ana', body: {} });
  assert.equal((await api('POST', '/jogos/ascensao/bilhete', { body: {} })).status, 401);
  const ws = new WebSocket(`${base.replace('http', 'ws')}/ws-jogo?b=${bilhete}`);
  const m = await new Promise((r, x) => { ws.onmessage = (e) => r(JSON.parse(e.data)); ws.onerror = () => x(new Error('não ligou')); });
  assert.equal(m.t, 'criar');
  const ruim = await new Promise((r) => { const w = new WebSocket(`${base.replace('http', 'ws')}/ws-jogo?b=${bilhete}`); w.onopen = () => r('abriu'); w.onerror = () => r('recusou'); });
  assert.equal(ruim, 'recusou', 'bilhete usado não serve de novo');
  ws.close(); await new Promise((r) => setTimeout(r, 60));
});
test('criar personagem e jogar a primeira masmorra', () => {
  Date.now = () => real() + avanco;
  const a = liga('ana'); a.diz({ t: 'criar', nome: 'x', classe: 'mago' }); assert.ok(a.ult('criar').erro); a.diz({ t: 'criar', nome: 'Luna', classe: 'constructor' }); assert.ok(a.ult('criar').erro);
  a.diz({ t: 'criar', nome: 'Luna', classe: 'guerreiro' }); assert.equal(a.ult('ola').classe, 'guerreiro'); assert.equal(a.ult('mapa').tipo, 'cidade');
  app.hub.jogo._.passo(viva('ana').sala, 0.08); assert.equal(a.ult('eu').nv, 0, 'todos começam no nível 0');
  a.diz({ t: 'aventura', onde: 'pico' }); assert.equal(viva('ana').sala.tipo, 'cidade', 'nível baixo não entra'); a.diz({ t: 'aventura', onde: '__proto__' }); assert.equal(viva('ana').sala.tipo, 'cidade');
  const res = []; for (const classe of Object.keys(CLASSES)) { const v = viva('ana'); v.c.classe = classe; v.c.nivel = 0; v.c.xp = 0; v.c.servos = []; v.c.pocoes = { vida: 5, mana: 3 }; app.hub.jogo._.refaz(v, true); let t = 0, ven = 0; for (let k = 0; k < 4; k++) { a.msgs.length = 0; a.diz({ t: 'volta' }); a.diz({ t: 'missao', id: 'm1' }); a.diz({ t: 'aventura', onde: 'covil' }); assert.equal(v.sala.tipo, 'masmorra'); t += joga(['ana']); if (a.de('fim').some((f) => f.ok)) ven++; } res.push(`${classe}: venceu ${ven}/4, ${Math.round(t / 4)}s cada, nível ${v.c.nivel}, ouro ${v.c.ouro}, itens ${v.itens.length}, servos ${v.c.servos.map((s) => s.tipo)}`); assert.ok(v.c.nivel > 0); }
  console.log(res.join('\n'));
});
test('XP em equipe: 4 profissões = cheio', () => {
  assert.deepEqual([['mago'], ['mago', 'mago'], ['mago', 'druida'], ['mago', 'druida', 'guerreiro'], ['mago', 'druida', 'guerreiro', 'arqueiro'], ['mago', 'druida', 'guerreiro', 'mago']].map(parteXp), [1, 0.25, 0.5, 0.75, 1, 0.75]);
  viva('ana').c.classe = 'guerreiro'; viva('ana').c.nivel = 3; viva('ana').c.servos = []; app.hub.jogo._.refaz(viva('ana'), true); P.ana.diz({ t: 'volta' });
  for (const [q, c] of [['bia', 'mago'], ['caio', 'druida'], ['davi', 'necromante']]) { liga(q, c); viva(q).c.nivel = 3; app.hub.jogo._.refaz(viva(q), true); P.ana.diz({ t: 'equipe', op: 'convida', id: viva(q).id }); P[q].diz({ t: 'equipe', op: 'aceita' }); }
  const eq = P.ana.ult('equipe').e; assert.equal(eq.gente.length, 4); assert.equal(eq.xp, 1);
  liga('eva', 'arqueiro'); P.ana.diz({ t: 'equipe', op: 'convida', id: viva('eva').id }); assert.equal(viva('eva').pedE, undefined, 'equipe cheia');
  P.bia.diz({ t: 'aventura', onde: 'covil', junto: true }); assert.equal(viva('bia').sala.tipo, 'cidade', 'só o líder abre');
  P.ana.diz({ t: 'aventura', onde: 'covil', junto: true }); const Sl = viva('ana').sala; for (const q of ['bia', 'caio', 'davi']) assert.equal(viva(q).sala, Sl); assert.equal(viva('eva').sala.tipo, 'cidade');
  const t = joga(['ana', 'bia', 'caio', 'davi']); assert.ok(P.ana.de('fim').some((f) => f.ok), 'a equipe venceu'); console.log('equipe de 4:', Math.round(t), 's · servos do necromante:', viva('davi').c.servos.map((s) => s.tipo).join());
  assert.ok(viva('davi').c.servos.length >= 1, 'necromante levantou um especial');
  for (const q of ['ana', 'bia', 'caio', 'davi']) { P[q].diz({ t: 'volta' }); }
});
test('troca e mercado', () => {
  zeraLimite();
  app.db.prepare('DELETE FROM rpg_itens WHERE usando = 0').run(); // a bolsa enche jogando, e bolsa cheia não troca
  const _ = app.hub.jogo._, a = viva('ana'), b = viva('bia'); const it = (P1, n) => _.poeItem(P1.uid, { espaco: 'anel', nome: n, nv: 1, rar: 2, classe: null, at: { dano: 3 } });
  const x = it(a, 'Anel da Ana'), y = it(b, 'Anel da Bia'); _.refaz(a); _.refaz(b); _.ouro(a.uid, 500 - a.c.ouro); _.ouro(b.uid, 300 - b.c.ouro);
  P.ana.diz({ t: 'troca', op: 'pede', id: b.id }); P.bia.diz({ t: 'troca', op: 'aceita' }); P.ana.diz({ t: 'troca', op: 'oferta', itens: [x, y], ouro: 100 }); assert.deepEqual(P.ana.ult('troca').eu.itens, [x], 'não oferece item dos outros');
  P.bia.diz({ t: 'troca', op: 'oferta', itens: [y], ouro: 0 }); P.ana.diz({ t: 'troca', op: 'ok' }); P.bia.diz({ t: 'troca', op: 'oferta', itens: [], ouro: 0 }); P.bia.diz({ t: 'troca', op: 'ok' }); assert.ok(!P.ana.ult('troca').fim, 'mudou a oferta depois do ok: precisa confirmar de novo');
  P.bia.diz({ t: 'troca', op: 'oferta', itens: [y], ouro: 0 }); P.ana.diz({ t: 'vende', id: x }); P.ana.diz({ t: 'troca', op: 'ok' }); P.bia.diz({ t: 'troca', op: 'ok' }); assert.ok(P.ana.ult('troca').fim); assert.ok(a.itens.some((i) => i.id === y) && b.itens.some((i) => i.id === x)); assert.deepEqual([a.c.ouro, b.c.ouro], [400, 400]);
  P.ana.diz({ t: 'mercado', op: 'anuncia', id: y, preco: -5 }); assert.ok(a.itens.some((i) => i.id === y)); P.ana.diz({ t: 'mercado', op: 'anuncia', id: y, preco: 350 }); assert.ok(!a.itens.some((i) => i.id === y));
  P.ana.diz({ t: 'mercado', op: 'compra', id: y, preco: 350 }); P.bia.diz({ t: 'mercado', op: 'compra', id: y, preco: 1 }); assert.equal(b.c.ouro, 400, 'preço diferente não compra'); P.bia.diz({ t: 'mercado', op: 'compra', id: y, preco: 350 }); assert.deepEqual([a.c.ouro, b.c.ouro], [750, 50]); assert.ok(b.itens.some((i) => i.id === y));
  P.caio.diz({ t: 'mercado', op: 'compra', id: y, preco: 350 }); assert.ok(b.itens.some((i) => i.id === y)); P.bia.diz({ t: 'mercado', op: 'compra', id: 'nada', preco: 1 });
  zeraLimite(); P.bia.diz({ t: 'veste', id: y }); assert.ok(b.itens.find((i) => i.id === y).usando); P.bia.diz({ t: 'mercado', op: 'anuncia', id: y, preco: 10 }); assert.ok(b.itens.some((i) => i.id === y), 'item em uso não vai ao mercado');
  P.bia.diz({ t: 'compra', k: 'vida', n: 20 }); assert.equal(b.c.ouro, 50, 'sem ouro não compra'); for (const l of ['{', 'null', '[]', '{"t":"constructor"}', '{"t":"mv","x":1e99,"z":"a"}']) P.bia.recebe(l);
  _.passo(b.sala, 0.08); assert.ok(Math.hypot(b.mx, b.mz) <= 1.001);
});
test('torre e volta do personagem', () => {
  const a = viva('ana'); P.ana.diz({ t: 'equipe', op: 'sai' }); a.c.nivel = 12; app.hub.jogo._.refaz(a, true); P.ana.diz({ t: 'aventura', onde: 'torre', andar: 40 }); assert.equal(a.sala.andar, 1, 'a torre começa no 1');
  for (let k = 0; k < 6 && a.sala.tipo === 'torre'; k++) { zeraLimite(); joga(['ana'], 5000); } assert.ok(a.c.torre >= 3, `andar ${a.c.torre}`); console.log('torre: andar', a.c.torre);
  const nv = a.c.nivel; app.hub.jogo.desliga(S.ana.id, P.ana.con); assert.equal(viva('ana'), undefined); liga('ana'); assert.equal(P.ana.ult('ola').nome, 'Luna'); assert.equal(viva('ana').c.nivel, nv); Date.now = real;
});
test('equipe não se desfaz quando a conexão cai: guarda a vaga e volta para a masmorra', () => {
  for (const q of ['bia', 'caio']) { app.hub.jogo.desliga(S[q].id, P[q].con); liga(q); P[q].diz({ t: 'equipe', op: 'sai' }); if (viva(q).sala.tipo !== 'cidade') P[q].diz({ t: 'volta' }); }
  P.bia.diz({ t: 'equipe', op: 'cria' }); const E = viva('bia').eq; P.caio.diz({ t: 'equipe', op: 'entra', id: E }); assert.equal(viva('caio').eq, E);
  P.bia.diz({ t: 'aventura', onde: 'covil', junto: true }); const s = viva('caio').sala; assert.equal(s.tipo, 'masmorra');
  app.hub.jogo.desliga(S.bia.id, P.bia.con); assert.equal(app.hub.jogo._.equipes.get(E).lider, viva('caio').uid); assert.equal(app.hub.jogo._.equipes.get(E).gente.length, 2);
  liga('bia'); assert.equal(viva('bia').eq, E); assert.equal(viva('bia').sala, s, 'voltou para a luta'); assert.equal(P.bia.ult('equipe').e.gente.length, 2);
  for (const q of ['bia', 'caio']) { P[q].diz({ t: 'volta' }); P[q].diz({ t: 'equipe', op: 'sai' }); }
});

test('campeões: contrato pelo nível, luta junto, defende e some no fim', () => {
  Date.now = () => real() + avanco; const _ = app.hub.jogo._; zeraLimite(); const d = liga('davi', 'druida'), v = viva('davi'); assert.equal(v.sala.tipo, 'cidade'); _.ouro(v.uid, -v.c.ouro);
  d.diz({ t: 'campeao', k: 'guerreiro', nv: 0 }); assert.equal(v.c.campeoes.length, 0, 'sem ouro não contrata'); _.ouro(v.uid, 5000 - v.c.ouro);
  d.diz({ t: 'campeao', k: 'nada', nv: 0 }); d.diz({ t: 'campeao', k: 'guerreiro', nv: 99 }); assert.equal(v.c.campeoes[0].nv, v.c.nivel + 3, 'no máximo 3 acima'); assert.equal(v.c.ouro, 5000 - precoCampeao(v.c.nivel + 3)); d.diz({ t: 'campeao', k: 'guerreiro', nv: 0 }); assert.equal(v.c.campeoes.length, 1);
  assert.ok(precoCampeao(10) > precoCampeao(5)); d.diz({ t: 'campeao', k: 'mago', nv: 1 }); d.diz({ t: 'campeao', k: 'druida', nv: 0 }); d.diz({ t: 'campeao', k: 'arqueiro', nv: 0 }); assert.equal(v.c.campeoes.length, 3);
  zeraLimite(); app.hub.jogo.desliga(S.davi.id, d.con); liga('davi'); const w = viva('davi'); assert.equal(w.c.campeoes.length, 3, 'contrato fica guardado'); P.davi.diz({ t: 'aventura', onde: 'covil' }); const s = w.sala, cs = () => [...s.mon.values()].filter((m) => m.camp); assert.equal(cs().length, 3); assert.equal(P.davi.ult('mapa').ents.length + P.davi.de('ent').length > 3, true);
  // parado sem fazer nada: os campeões vencem a primeira sala sozinhos e o cavaleiro segura os inimigos
  s.ab = 1; const r = s.mapa.salas[1]; w.x = r.x; w.z = r.z + r.h - 1.5; for (const m of cs()) { m.x = w.x; m.z = w.z; } let k = 0; for (; k < 1500 && [...s.mon.values()].some((m) => !m.dono && m.hp > 0 && m.sala === 1); k++) { w.inv = 1; _.passo(s, 0.08); } assert.ok(k < 1500, 'limparam a sala'); assert.ok(w.c.xp > 0 || w.c.nivel > 0, 'o dono ganha XP'); console.log('campeões limparam a sala em', (k * 0.08).toFixed(1), 's');
  const g = cs().find((m) => m.camp === 'guerreiro'); g.hp = 0; g.volta = 1; for (let i = 0; i < 20; i++) _.passo(s, 0.08); assert.ok(g.hp > 0, 'levanta de novo');
  zeraLimite(); P.davi.diz({ t: 'volta' }); assert.equal(w.c.campeoes.length, 0, 'contrato cumprido'); assert.equal(cs().length, 0); Date.now = real;
});
test('andar: o aparelho manda onde está, sem atravessar parede nem correr demais', () => {
  const _ = app.hub.jogo._, w = viva('davi'), p = P.davi, s = w.sala; _.passo(s, 0.08); const n = w.pulo; w.x = 0; w.z = 8; w.folego = 14;
  p.diz({ t: 'mv', x: 1, z: 0, px: 0.4, pz: 8, n }); assert.ok(Math.abs(w.x - 0.4) < 0.01); for (let i = 0; i < 12; i++) _.passo(s, 0.08); assert.ok(Math.abs(w.x - 0.4) < 0.01, 'internet parada: o servidor não anda sozinho');
  p.diz({ t: 'mv', x: 1, z: 0, px: 5.4, pz: 8, n }); assert.ok(Math.abs(w.x - 5.4) < 0.01, 'voltou: aceita onde o herói está'); assert.equal(w.pulo, n);
  p.diz({ t: 'mv', x: 1, z: 0, px: 900, pz: 8, n }); assert.ok(w.x < 24 && w.pulo === n + 1, 'longe demais volta'); const x = w.x; p.diz({ t: 'mv', x: 1, z: 0, px: 0, pz: 8, n }); assert.equal(w.x, x, 'recado velho não vale');
  p.diz({ t: 'mv', x: 0, z: 0, px: 'a', pz: null, n: w.pulo }); w.livre = false; p.diz({ t: 'mv', x: -1, z: 0 }); _.passo(s, 0.08); assert.ok(w.x < x, 'página antiga continua andando');
});
test('brado: puxa todos, quem ataca de longe vem bater de perto e depois volta ao normal', () => {
  Date.now = () => real() + avanco + 9e5; const _ = app.hub.jogo._, w = viva('davi'); zeraLimite(); _.ouro(w.uid, 9000); w.c.nivel = 9; w.c.campeoes = []; _.refaz(w, true); P.davi.diz({ t: 'campeao', k: 'guerreiro', nv: 9 }); P.davi.diz({ t: 'aventura', onde: 'ninho' });
  const s = w.sala; assert.equal(s.tipo, 'masmorra'); const g = [...s.mon.values()].find((m) => m.camp), todos = [...s.mon.values()].filter((m) => !m.dono); s.mon.clear(); s.mon.set(g.id, g); const sp = todos.find((m) => m.tipo === 'serpente'); assert.ok(sp); s.mon.set(sp.id, sp);
  sp.sala = 0; sp.hp = sp.hpm = 1e6; g.hp = g.hpm = 1000; g.dano = 0; w.x = 0; w.z = 6; g.x = 0; g.z = 2; sp.x = 3; sp.z = -5; g.esp = 0; s.proj.length = 0;
  _.passo(s, 0.08); assert.equal(sp.isca && sp.isca.id, g.id, 'puxou'); g.esp = 99; const n0 = s.t; let tiros = 0, perto = 0, golpes = 0; while (s.t < n0 + 4.8) { w.inv = 1; const h = g.hp; _.passo(s, 0.08); if (g.hp < h) golpes++; tiros += s.proj.filter((p) => p.m === sp).length; if (Math.hypot(sp.x - g.x, sp.z - g.z) < 3) perto++; }
  assert.equal(tiros, 0, 'puxada não atira'); assert.ok(perto > 15, 'chegou perto'); assert.ok(golpes > 0, 'bate de perto');
  g.x = w.x = 0; g.z = -40; w.z = 6; sp.x = 0; sp.z = -1; g.volta = 99; g.hp = 0; sp.isca = null; tiros = 0; for (let i = 0; i < 60; i++) { w.inv = 1; g.volta = 99; _.passo(s, 0.08); tiros += s.proj.filter((p) => p.m === sp).length; } assert.ok(tiros > 0, 'voltou a atirar de longe');
  zeraLimite(); P.davi.diz({ t: 'volta' }); Date.now = real;
});
test('maga contratada: magias em área pegam vários e nunca ferem o dono', () => {
  Date.now = () => real() + avanco + 18e5; const _ = app.hub.jogo._, w = viva('davi'); zeraLimite(); _.ouro(w.uid, 9000); w.c.nivel = 9; w.c.campeoes = []; _.refaz(w, true); P.davi.diz({ t: 'campeao', k: 'mago', nv: 9 }); P.davi.diz({ t: 'aventura', onde: 'covil' });
  const s = w.sala, m = [...s.mon.values()].find((q) => q.camp), ini = [...s.mon.values()].filter((q) => !q.dono).slice(0, 4); s.mon.clear(); s.mon.set(m.id, m); ini.forEach((q, i) => { s.mon.set(q.id, q); q.sala = 0; q.hp = q.hpm = 1e6; q.dano = 0; q.x = -1.5 + i; q.z = -4; }); w.x = 0; w.z = -3; m.x = 0; m.z = 4; m.esp = 0; w.hp = w.f.hp;
  const usou = new Set(); let menor = w.hp; for (let i = 0; i < 260; i++) { for (const q of ini) { q.x = -1.5 + ini.indexOf(q); q.z = -4; } w.x = 0; w.z = -3; _.passo(s, 0.08); s.zonas.forEach((z) => usou.add(z.k)); s.proj.forEach((p) => usou.add(p.k)); menor = Math.min(menor, w.hp); }
  assert.ok(usou.has('meteoro') && usou.has('nevasca') && usou.has('fogo')); assert.ok(ini.every((q) => q.hp < 1e6), 'pega todos'); assert.ok(menor >= w.f.hp - 40, 'magia da maga não fere o dono'); zeraLimite(); P.davi.diz({ t: 'volta' }); Date.now = real;
});
test('mira: a magia vai para onde a pessoa apontou; as que saem em volta do herói não mudam', () => {
  Date.now = () => real() + avanco + 27e5; const _ = app.hub.jogo._, w = viva('davi'), p = P.davi; zeraLimite(); w.c.classe = 'mago'; w.c.nivel = 9; w.c.campeoes = []; _.refaz(w, true); p.diz({ t: 'aventura', onde: 'covil' });
  const s = w.sala, [a, b] = [...s.mon.values()].filter((q) => !q.dono); s.mon.clear(); for (const [q, x] of [[a, -5], [b, 5]]) { s.mon.set(q.id, q); q.sala = 0; q.hp = q.hpm = 1e6; q.dano = 0; q.b = { ...q.b, vel: 0 }; q.x = x; q.z = 0; } w.x = -1; w.z = 0;
  const pronto = () => { w.hcd = [0, 0, 0]; w.mp = w.f.mp; a.hp = b.hp = 1e6; zeraLimite(); }, roda = (n) => { for (let i = 0; i < n; i++) { w.inv = 1; _.passo(s, 0.08); } };
  pronto(); p.diz({ t: 'h', i: 0, x: 5, z: 0 }); roda(14); assert.ok(b.hp < 1e6 && a.hp === 1e6, 'bola de fogo no da direita, mesmo com o outro mais perto'); pronto(); p.diz({ t: 'h', i: 0 }); roda(14); assert.ok(a.hp < 1e6 && b.hp === 1e6, 'toque simples: o mais perto');
  pronto(); p.diz({ t: 'h', i: 2, x: 500, z: 0 }); assert.ok(Math.abs(s.zonas.at(-1).x - 11) < 0.01, 'alcance máximo'); s.zonas.length = 0; pronto(); p.diz({ t: 'h', i: 1, x: 9, z: 9 }); assert.equal(s.zonas.at(-1).x, -1, 'nevasca sai em volta do herói'); s.zonas.length = 0;
  pronto(); p.diz({ t: 'h', i: 2, x: NaN, z: 'a' }); p.diz({ t: 'a', v: true, x: 5, z: 0 }); w.cd = 0; s.zonas.length = 0; roda(14); assert.ok(b.hp < 1e6 && a.hp === 1e6, 'ataque vai no inimigo que o mouse aponta'); p.diz({ t: 'a', v: false }); zeraLimite(); p.diz({ t: 'volta' }); w.c.classe = 'druida'; _.refaz(w, true); Date.now = real;
});
