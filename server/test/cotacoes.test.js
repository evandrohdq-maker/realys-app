// Cotações: moedas, petróleo e grãos convertidos para R$/saca; insumos informados pelo administrador.
//   npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { makeCotacoes } from '../src/cotacoes.js';

const resposta = (j) => ({ ok: true, json: async () => j });
const fakeFetch = async (url) => {
  if (url.includes('awesomeapi')) return resposta({ USDBRL: { bid: '5.00', pctChange: '0.5', timestamp: '1765000000' }, EURBRL: { bid: '5.80', pctChange: '-0.2', timestamp: '1765000000' } });
  const sym = decodeURIComponent(url.split('/chart/')[1].split('?')[0]);
  const preco = { 'BZ=F': 70, 'ZS=F': 1000, 'ZC=F': 400 }[sym];
  if (preco == null) return { ok: false, status: 404 };
  return resposta({ chart: { result: [{ meta: { regularMarketPrice: preco, chartPreviousClose: preco * 0.98, regularMarketTime: 1765000000 } }] } });
};

test('cotações: moedas, petróleo em dólar e em reais, soja e milho por saca de 60 kg', async () => {
  const db = openDb(':memory:');
  const c = makeCotacoes({ db, cfg: { cotacoesFetch: fakeFetch } });
  const r = await c.atuais();
  assert.equal(r.moedas.find((m) => m.key === 'usd').valor, 5);
  const brent = r.energia.find((x) => x.key === 'brent');
  assert.equal(brent.valor, 70);
  assert.equal(brent.emReais, 350);
  assert.ok(Math.abs(brent.variacao - 2.04) < 0.05);
  // 1000 centavos/bushel = US$ 10; 60 kg = 2,2046 bushels → US$ 22,05 → R$ 110,23.
  assert.equal(r.agro.find((x) => x.key === 'soja').valor, 110.23);
  assert.ok(r.agro.find((x) => x.key === 'milho').valor > 0);
  assert.equal(r.agro.find((x) => x.key === 'trigo'), undefined, 'fonte que falhou não aparece');
});

test('insumos: o administrador informa com fonte e data; fonte fora do ar não apaga o último valor', async () => {
  const db = openDb(':memory:');
  let fora = false;
  const c = makeCotacoes({ db, cfg: { cotacoesFetch: (u) => (fora ? Promise.reject(new Error('fora')) : fakeFetch(u)) } });
  c.salvarInsumo({ label: 'Ureia', unidade: 'tonelada', valor: 3150.5, fonte: 'Cooperativa X', grupo: 'adubo' });
  const r = await c.atuais();
  assert.equal(r.insumos[0].valor, 3150.5);
  assert.equal(r.insumos[0].fonte, 'Cooperativa X');
  fora = true;
  const r2 = await c.atuais();
  assert.equal(r2.moedas.length, 2);
});
