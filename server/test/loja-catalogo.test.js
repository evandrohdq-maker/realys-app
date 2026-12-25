// Loja com catálogo grande: setores, busca sem acento, "Ver mais" e escolher os produtos do fornecedor.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { classificar, PRODUCT_CLASSES } from '../src/classificar.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

const resp = (status, body) => ({ ok: status < 400, status, json: async () => body });
let catalogo = [];
const blingHttp = async (url) => {
  if (url.endsWith('/oauth/token')) return resp(200, { access_token: 'tk', refresh_token: 'rf', expires_in: 21600 });
  const m = /\/produtos\?pagina=(\d+)/.exec(url);
  if (m) return resp(200, { data: catalogo.slice((m[1] - 1) * 100, m[1] * 100) });
  return resp(404, {});
};
const item = (id, nome, preco, custo, estoque = 5) => ({ id, nome, preco, precoCusto: custo, situacao: 'A', estoque: { saldoVirtualTotal: estoque } });
let app, base, dir, token;
const call = async (method, path, body, auth = true) => {
  const r = await fetch(base + path, { method, headers: { ...(auth ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => null) };
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-loja-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', biometricKeys: '1:' + 'ab'.repeat(32), blingClientId: 'c', blingClientSecret: 's', blingRedirect: 'https://api.exemplo/bling/retorno', blingHttp }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const c = await call('POST', '/auth/signup', { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name: 'Loja Grande', doc: '11.222.333/0001-81', username: 'lojagrande', email: 'l@l.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Loja' }, false);
  token = c.data.accessToken;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('descobre o setor pelo nome', () => {
  const casos = { 'Fone Bluetooth Sem Fio': 'eletronicos/tvaudio', 'Tênis Casual Unissex': 'vestuario/calcados', 'Jogo de Panelas Antiaderente 5 peças': 'casa/cozinha', 'Fritadeira Air Fryer 4L': 'casa/eletroportateis', 'Capa para iPhone 15': 'eletronicos/acessorios', 'Smart TV 50 polegadas': 'eletronicos/tvaudio', 'Ração para Cães 10kg': 'pet/racao', 'Furadeira de Impacto 650W': 'construcao/eletricas', 'Perfume Feminino 100ml': 'beleza/perfumes' };
  for (const [n, e] of Object.entries(casos)) {
    const c = classificar(n);
    assert.equal(c && `${c.setor}/${c.grupo}`, e, n);
  }
  assert.equal(classificar('Xyz 123'), null);
});

test('a lista de setores do servidor é igual à do app', () => {
  const f = join(dirname(fileURLToPath(import.meta.url)), '../../src/productClass.js');
  if (!existsSync(f)) return;
  const s = readFileSync(f, 'utf8');
  const i = s.indexOf('[', s.indexOf('export const PRODUCT_CLASSES'));
  assert.deepEqual(new Function('return ' + s.slice(i, s.indexOf('];', i) + 1))(), PRODUCT_CLASSES);
});

test('produto cadastrado cai no setor; a loja pode trocar; busca sem acento e com várias palavras', async () => {
  const p = (await call('POST', '/products', { name: 'Tênis Casual Azul', price: 99, stock: 3 })).data;
  assert.equal(p.setor, 'vestuario');
  assert.equal(p.grupo, 'calcados');
  assert.equal((await call('GET', '/products?q=tenis%20azul', null, false)).data.length, 1);
  assert.equal((await call('GET', '/products?q=tenis%20verde', null, false)).data.length, 0);
  for (const n of ['Capa modelo 15', 'Capa modelo 5', 'Capa modelo 25']) await call('POST', '/products', { name: n, price: 10, stock: 1 });
  assert.equal((await call('GET', '/products?q=capa%20modelo%205', null, false)).data[0].name, 'Capa modelo 5');
  assert.equal((await call('GET', '/products?q=100%25', null, false)).data.length, 0);
  assert.equal((await call('GET', '/products?setor=vestuario&grupo=calcados', null, false)).data[0].id, p.id);
  assert.equal((await call('PATCH', `/products/${p.id}`, { setor: 'esporte', grupo: 'academia' })).data.setor, 'esporte');
  // Comida não entra nos setores da Loja.
  const x = (await call('POST', '/products', { name: 'Pizza Calabresa', price: 40, stock: 9, classe: 'pizzaria' })).data;
  assert.equal(x.setor, null);
  assert.ok(!(await call('GET', '/products?tipo=shop', null, false)).data.some((y) => y.id === x.id));
  assert.equal((await call('GET', `/products?ids=${p.id},nao_existe`, null, false)).data.length, 1);
});

test('fornecedor com 250 produtos: chegam escondidos, a loja escolhe, "Ver mais" e releitura respeitam a escolha', async () => {
  const url = (await call('POST', '/empresa/bling/ligar')).data.url;
  catalogo = [];
  await call('GET', `/bling/retorno?code=a&state=${new URL(url).searchParams.get('state')}`, null, false);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal((await call('PUT', '/empresa/bling/escolher', { escolher: true })).data.escolher, true);
  catalogo = Array.from({ length: 250 }, (_, i) => item(1000 + i, `Fone Bluetooth modelo ${i}`, 50, i === 0 ? 60 : 30));
  const imp = (await call('POST', '/empresa/bling/importar')).data;
  assert.equal(imp.novos, 250);
  assert.equal((await call('GET', '/products?setor=eletronicos', null, false)).data.length, 0);
  const cat = (await call('GET', '/empresa/bling/produtos')).data;
  assert.equal(cat.total, 250);
  assert.equal(cat.itens.length, 40);
  assert.equal((await call('GET', '/empresa/bling/produtos?filtro=prejuizo')).data.total, 1);
  assert.equal(cat.itens.find((x) => x.custo === 30).lucro, 20);
  // Mostra 120 na Loja (em três toques de 40).
  for (let k = 0; k < 3; k++) {
    const l = (await call('GET', `/empresa/bling/produtos?filtro=fora`)).data.itens;
    await call('POST', '/empresa/bling/mostrar', { ids: l.map((x) => x.id), mostrar: true });
  }
  const p1 = (await call('GET', '/products?setor=eletronicos&limite=100', null, false)).data;
  const p2 = (await call('GET', '/products?setor=eletronicos&limite=100&pular=100', null, false)).data;
  assert.equal(p1.length, 100);
  assert.equal(p2.length, 20);
  assert.equal(new Set([...p1, ...p2].map((x) => x.id)).size, 120);
  // Relê o fornecedor: os escolhidos continuam, os outros seguem escondidos; quem saiu do fornecedor sai da Loja.
  catalogo = catalogo.slice(0, 249);
  await call('POST', '/empresa/bling/importar');
  const st = (await call('GET', '/empresa/bling')).data;
  assert.ok(st.naLoja === 120 || st.naLoja === 119);
  assert.equal((await call('GET', '/empresa/bling/produtos')).data.total, 249);
  // Esconder de novo.
  await call('POST', '/empresa/bling/mostrar', { ids: [p1[0].id], mostrar: false });
  await call('POST', '/empresa/bling/importar');
  assert.equal((await call('GET', `/products?ids=${p1[0].id}`, null, false)).data.length, 0);
});
