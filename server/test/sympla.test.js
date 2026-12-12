// Sympla → Eventos (vitrine): chave cifrada, só festas públicas e futuras, sem dados de compradores.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { openDb } from '../src/db.js';
import { makeCipher, parseKeys } from '../src/crypto.js';
import { makeSympla, doSympla } from '../src/sympla.js';

const AGORA = Date.parse('2026-12-12T15:00:00Z');
const ev = (id, extra = {}) => ({
  id, name: `Festa ${id}`, detail: '<p>Open bar até 1h</p>', url: `https://www.sympla.com.br/evento/festa/${id}`,
  image: 'https://images.sympla.com.br/x.jpg', start_date: '2026-12-19T23:00:00Z', end_date: '2026-12-20T05:00:00Z',
  published: 1, cancelled: 0, private_event: 0, reference_id: 1,
  address: { name: 'Casa X', address: 'Rua A', address_num: '10', neighborhood: 'Centro', city: 'Passo Fundo', state: 'RS', country: 'BR', zip_code: '', lat: 0, lon: 0, address_alt: '' },
  host: { name: 'Produtora', description: '' }, category_prim: { name: 'Festas e shows' }, ...extra,
});

function montar(buscar) {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (id, kind, name, username, roles, created_at) VALUES ('u1','empresa','Casa X','casax','[]',1)").run();
  db.prepare("INSERT INTO companies (id, owner_id, name, cnpj, created_at) VALUES ('c1','u1','Casa X','11222333000181',1)").run();
  const cipher = makeCipher(parseKeys(`1:${randomBytes(32).toString('hex')}`));
  return { db, s: makeSympla({ db, cipher, buscar, agora: () => AGORA }) };
}

test('só entra festa publicada, pública e não cancelada; texto sem HTML', () => {
  assert.equal(doSympla(ev('1', { cancelled: 1 })), null);
  assert.equal(doSympla(ev('2', { private_event: 1 })), null);
  assert.equal(doSympla(ev('3', { published: 0 })), null);
  const x = doSympla(ev('4'));
  assert.equal(x.id, 'sy_4');
  assert.equal(x.detalhe, 'Open bar até 1h');
  assert.equal(x.cidade, 'Passo Fundo');
  assert.match(x.local, /Casa X · Rua A, 10 · Centro/);
});

test('ligar: confere a chave na Sympla, guarda cifrada e as festas aparecem na vitrine', async () => {
  const pedidos = [];
  const buscar = async (url, op) => {
    pedidos.push({ url, op });
    if (op.headers.s_token !== 'chave-boa-0123456789abcdef') throw new Error('HTTP 401 em api.sympla.com.br');
    if (url.includes('cursor=p2')) return { data: [ev('b')], pagination: { page_size: 100, quantity: 1 } };
    return { data: [ev('a'), ev('x', { cancelled: 1 })], pagination: { page_size: 100, quantity: 2, next_cursor: 'p2' } };
  };
  const { db, s } = montar(buscar);
  await assert.rejects(s.ligar('c1', 'chave-errada-0123456789abcdef'), /recusou a chave/);
  assert.equal(s.status('c1').ligada, false);

  const st = await s.ligar('c1', 'chave-boa-0123456789abcdef');
  assert.equal(st.ligada, true);
  assert.equal(st.eventos, 2, 'leu as duas páginas e deixou a cancelada de fora');
  const guardada = db.prepare('SELECT token FROM sympla_contas').get().token;
  assert.ok(!guardada.includes('chave-boa'), 'a chave fica cifrada no banco');
  assert.ok(pedidos.every((p) => p.url.startsWith('https://api.sympla.com.br/public/v1.6.0/events?')), 'só lê eventos');

  const vitrine = s.listar({ cidade: 'passo fundo' });
  assert.deepEqual(vitrine.map((e) => e.titulo), ['Festa a', 'Festa b']);
  assert.equal(vitrine[0].empresa, 'Casa X');
  assert.equal(vitrine[0].fonte, 'sympla');
  assert.equal(s.listar({ cidade: 'Porto Alegre' }).length, 0);

  s.desligar('c1');
  assert.equal(s.listar().length, 0, 'desligar apaga as festas');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sympla_contas').get().n, 0, 'e a chave');
});

test('chave revogada na Sympla: a releitura guarda o aviso para o dono', async () => {
  let valida = true;
  const buscar = async () => {
    if (!valida) throw new Error('HTTP 401 em api.sympla.com.br');
    return { data: [ev('a')], pagination: { page_size: 100, quantity: 1 } };
  };
  const { s } = montar(buscar);
  await s.ligar('c1', 'chave-boa-0123456789abcdef');
  valida = false;
  const st = await s.atualizar('c1');
  assert.match(st.erro, /recusou a chave/);
  assert.equal(st.eventos, 1, 'as festas já lidas continuam até a festa passar');
});
