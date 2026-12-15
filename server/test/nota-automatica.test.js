// Nota automática do prestador: o Realyz emite a NFS-e no CNPJ do MEI do prestador (procuração 00233 +
// certificado do Realyz). Aqui a Receita é um emissor falso que guarda o que recebeu.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { montarDps } from '../src/fiscal/nfseNacional.js';

const enviadas = [];
let falhar = null;
const emissor = {
  async emitir({ emitente, nota }) {
    enviadas.push({ emitente, nota });
    if (falhar) return { ok: false, erro: falhar, temporario: false };
    return { ok: true, chave: '4314100' + '2' + '2' + emitente.cnpj + String(nota.numero).padStart(13, '0') + '2612' + '123456789' + '0' };
  },
};
let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-nota-auto-'));
  app = createApp(loadConfig({
    dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false,
    fiscalCnpj: '45997418000153', notaPrestadorAtiva: true, notaPrestadorClients: { emissor },
    consultaCnpj: async (cnpj) => ({ razao_social: 'EDU ELETRICISTA MEI', opcao_pelo_mei: true, codigo_municipio_ibge: 4314100, municipio: 'PASSO FUNDO', uf: 'RS' }),
  }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
async function call(method, path, token, body) {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${data.error}`), { status: res.status });
  return data;
}
const pessoa = (name, doc, username) => call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });

test('DPS do MEI sai no CNPJ do prestador, com opção MEI', () => {
  const { xml } = montarDps({ ambiente: 2, emitente: { cnpj: '11222333000181', municipio: '4314100', opSimpNac: 2 }, nota: { serie: '900', numero: 1, emitidaEm: Date.now(), valorCents: 15000, descricao: 'Troca de tomada', cTribNac: '070201', tomador: { doc: '52998224725', nome: 'Clara' } } });
  assert.match(xml, /<prest><CNPJ>11222333000181<\/CNPJ>/);
  assert.match(xml, /<opSimpNac>2<\/opSimpNac>/);
  assert.match(xml, /<CPF>52998224725<\/CPF>/);
});

test('nota automática: ativar, emitir no serviço pago e ganhar o bônus sozinho', async () => {
  const cli = await pessoa('Clara Cliente', '52998224725', 'clara');
  const ele = await pessoa('Edu Eletricista', '11144477735', 'edu');
  app.db.prepare("INSERT INTO perfis_trabalho (id, owner_id, tipo, cnpj, nome, status, created_at) VALUES ('pt1', ?, 'prestador', '11222333000181', 'Edu MEI', 'ativo', ?)").run(ele.user.id, Date.now());
  await call('PUT', '/providers/me', ele.accessToken, { service: 'eletricista', functions: ['Tomadas'], price: 100, priceUnit: 'visita' });
  await call('POST', '/providers/me/location', ele.accessToken, { lat: -28.26, lng: -52.4 });

  let v = await call('GET', '/me/nota-automatica', ele.accessToken);
  assert.equal(v.disponivel, true);
  assert.equal(v.cnpjRealyz, '45997418000153');
  assert.equal(v.pronta, false);
  // Só o CNPJ do próprio perfil de trabalho.
  await assert.rejects(call('PUT', '/me/nota-automatica', ele.accessToken, { cnpj: '45997418000153', cTribNac: '070201', procuracao: true }), /perfil de trabalho/);
  await assert.rejects(call('PUT', '/me/nota-automatica', ele.accessToken, { cnpj: '11.222.333/0001-81', cTribNac: '7' }), /código do serviço/);
  v = await call('PUT', '/me/nota-automatica', ele.accessToken, { cnpj: '11.222.333/0001-81', cTribNac: '070201', procuracao: true });
  assert.equal(v.pronta, true);
  assert.equal(v.config.municipio, '4314100');
  assert.equal(v.config.cidade, 'PASSO FUNDO/RS');

  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 1000 });
  const c = await call('POST', '/calls', cli.accessToken, { providerId: ele.user.id, problem: 'Tomada solta' });
  await call('PATCH', `/calls/${c.id}`, ele.accessToken, { status: 'Aceito' });
  await assert.rejects(call('POST', `/calls/${c.id}/emitir-nota`, ele.accessToken, {}), /concluir/);
  await call('POST', `/calls/${c.id}/confirmar-visita`, cli.accessToken);
  await call('POST', `/calls/${c.id}/pay`, cli.accessToken, { amount: 150 });
  await call('POST', `/calls/${c.id}/relatorio`, ele.accessToken, { feito: 'Troquei a tomada solta da sala.' });
  const qr = await call('POST', `/calls/${c.id}/relatorio/aprovar`, cli.accessToken);
  await call('POST', `/calls/${c.id}/concluir`, ele.accessToken, { token: qr.token });

  // Valor acima do que o cliente pagou pelo Realyz não passa.
  await assert.rejects(call('POST', `/calls/${c.id}/emitir-nota`, ele.accessToken, { valor: 5000 }), /não pode passar/);

  // A Receita recusa: o erro chega em português, com a dica da procuração, e dá para tentar de novo com o mesmo número.
  falhar = 'E0718 - Procurador sem autorização';
  await assert.rejects(call('POST', `/calls/${c.id}/emitir-nota`, ele.accessToken, {}), /procuração/);
  falhar = null;
  const r = await call('POST', `/calls/${c.id}/emitir-nota`, ele.accessToken, { descricao: 'Troca de tomada da sala' });
  assert.equal(r.call.nota.tipo, 'nacional');
  assert.equal(r.desconto.ativo, true);
  assert.match(r.emitida.link, /consultapublica/);
  const ult = enviadas.at(-1);
  assert.equal(ult.emitente.cnpj, '11222333000181');
  assert.equal(ult.emitente.opSimpNac, 2);
  assert.equal(ult.nota.numero, enviadas[enviadas.length - 2].nota.numero); // reaproveitou o número da tentativa com erro
  assert.equal(ult.nota.tomador.doc, '52998224725');
  assert.equal(ult.nota.cTribNac, '070201');
  assert.equal(ult.nota.descricao, 'Troca de tomada da sala');
  assert.ok(ult.nota.valorCents >= 15000);
  // Não emite duas vezes.
  await assert.rejects(call('POST', `/calls/${c.id}/emitir-nota`, ele.accessToken, {}), /já tem nota/);
  // Cliente não emite nota do prestador.
  await assert.rejects(call('POST', `/calls/${c.id}/emitir-nota`, cli.accessToken, {}), /404/);
});
