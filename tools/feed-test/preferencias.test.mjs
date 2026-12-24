// node tools/feed-test/preferencias.test.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const src = await readFile(new URL('../../src/preferenciasFeed.js', import.meta.url), 'utf8');
const M = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const H = 3600e3, agora = 1e12;
const P = (id, o = {}) => ({ id: 'srv_' + id, serverId: id, server: true, author: 'Bia', authorId: 'u2', text: '', at: agora - H, ...o });
const ctx = { meuId: 'eu', meuNome: 'Eu', amigos: new Set(['u1']) };
const ids = (l) => l.map((p) => p.serverId).join();
const ap = (l, f, c = ctx) => ids(M.aplicarPreferencias(l, f, c, agora));
const meu = P('m', { authorId: 'eu', text: 'golpe politica' }), amigo = P('a', { authorId: 'u1' }), sug = P('s');
// conta sem preferências: nada muda
assert.equal(ap([meu, amigo, sug], undefined), 'm,a,s');
// pausa: some só o sugerido; vence depois de 30 dias; amigos ainda carregando não somem
assert.equal(ap([meu, amigo, sug], { semSugeridosAte: agora + 1 }), 'm,a');
assert.equal(ap([meu, amigo, sug], { semSugeridosAte: agora - 1 }), 'm,a,s');
assert.equal(ap([amigo, sug], { semSugeridosAte: agora + 1 }, { ...ctx, amigos: null }), 'a,s');
// não tenho interesse: some o post; com dois, para de sugerir a pessoa, mas o amigo continua
let f = M.marcarInteresse(null, sug, 'nao', agora);
assert.equal(ap([sug, P('s2')], f), 's2');
f = M.marcarInteresse(f, P('s2'), 'nao', agora);
assert.equal(ap([P('s3'), amigo], f), 'a');
f = M.marcarInteresse(f, P('s2'), null, agora);
assert.equal(ap([P('s2'), P('s3')], f), 's2,s3');
// um post nunca fica nos dois; interesse sobe a pessoa
f = M.marcarInteresse(f, sug, 'sim', agora);
assert.ok(!f.nao.s && f.sim.s);
assert.equal(ap([amigo, P('z', { at: agora - 4 * H })], f), 'z,a');
// palavras inteiras, sem acento, e nunca no meu próprio post
assert.equal(ap([meu, P('x', { text: 'Caiu num GOLPE!' }), P('y', { text: 'golpeou a bola' })], { palavras: ['golpe'] }), 'm,y');
assert.ok(M.temPalavra('Promoção de Verão hoje', ['promocao de verao']));
assert.ok(!M.temPalavra('qualquer coisa', ['', '  ', '!!!']));
// política: só dos sugeridos; coisa forte: de todos
const pol = { text: 'Debate com os candidatos a prefeito' };
assert.equal(ap([P('p1', pol), P('p2', { ...pol, authorId: 'u1' })], { menosPolitica: true }), 'p2');
assert.equal(ap([P('q', { text: 'Tiroteio no centro' }), amigo], { menosSensivel: true }), 'a');
// respostas e resumo
assert.match(M.responderSobrePost('Isso é golpe?', sug), /não garante/);
assert.match(M.responderSobrePost('qual é a música?', P('k', { musica: { title: 'Luz', artist: 'Ana' } })), /Luz, de Ana/);
assert.equal(M.responderSobrePost('quero uma pizza', sug), null);
assert.match(M.resumoDoPost(P('k', { image: 'x', text: 'oi', time: 'há 2 h' })), /^Bia publicou uma foto \(há 2 h\)\. Diz: “oi”/);
console.log('ok');
