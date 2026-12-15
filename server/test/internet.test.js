// Venda de planos de internet: operadora (planos, contrato, auditoria, KMZ de viabilidade), catálogo na
// conversa, contrato assinado pelo cliente, pedido no CRM, pasta de documentos, planilha e comissão.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync, crc32 } from 'node:zlib';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { lerHps, ruaNorm, kmlDe } from '../src/viabilidade.js';
import { preencherContrato } from '../src/routes/internet.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-internet-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
async function call(method, path, token, body, raw) {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body && !raw ? { 'Content-Type': 'application/json' } : {}) }, body: raw ? body : body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${data.error}`), { status: res.status });
  return data;
}
const pessoa = (name, doc, username) => call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });

// Zip mínimo com um arquivo (para montar o KMZ do teste).
function zip(nome, conteudo) {
  const dados = Buffer.from(conteudo, 'utf8');
  const comp = deflateRawSync(dados);
  const n = Buffer.from(nome);
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8); local.writeUInt32LE(crc32(dados), 14); local.writeUInt32LE(comp.length, 18); local.writeUInt32LE(dados.length, 22); local.writeUInt16LE(n.length, 26);
  const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(8, 10); central.writeUInt32LE(crc32(dados), 16); central.writeUInt32LE(comp.length, 20); central.writeUInt32LE(dados.length, 24); central.writeUInt16LE(n.length, 28); central.writeUInt32LE(0, 42);
  const cdOff = 30 + n.length + comp.length;
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10); eocd.writeUInt32LE(46 + n.length, 12); eocd.writeUInt32LE(cdOff, 16);
  return Buffer.concat([local, n, comp, central, n, eocd]);
}
const KML = `<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>
<Placemark><name>HP 1</name><ExtendedData><Data name="CEP"><value>98300-000</value></Data><Data name="LOGRADOURO"><value>Avenida Independência</value></Data><Data name="NUMERO"><value>1200</value></Data><Data name="CIDADE"><value>Palmeira das Missões</value></Data></ExtendedData><Point><coordinates>-53.3130,-27.8990,0</coordinates></Point></Placemark>
<Placemark><name>HP 2</name><ExtendedData><SchemaData><SimpleData name="cod_postal">98300000</SimpleData><SimpleData name="rua">R. Dr. Bozano</SimpleData><SimpleData name="num_fachada">45</SimpleData></SchemaData></ExtendedData><Point><coordinates>-53.3200,-27.9000,0</coordinates></Point></Placemark>
<Placemark><name>Rua Sete de Setembro, 88 - Centro - 98300-000</name><Point><coordinates>-53.3150,-27.8950,0</coordinates></Point></Placemark>
</Document></kml>`;
const CONTRATO = 'CONTRATO DE ADESÃO AO SERVIÇO DE COMUNICAÇÃO MULTIMÍDIA. Contratada: {{operadora.nome}}, CNPJ {{operadora.cnpj}}. Assinante: {{cliente.nome}}, CPF {{cliente.cpf}}, nascido em {{cliente.nascimento}}. Endereço de instalação: {{endereco}}, CEP {{cep}}. Plano {{plano.nome}} de {{plano.velocidade}} por {{plano.preco}}, instalação {{plano.instalacao}}, fidelidade {{plano.fidelidade}}. Data {{data}}. Cláusulas gerais conforme regulamento da Anatel.';

test('KMZ: lê casas com nomes de campos diferentes e endereço no nome', () => {
  const hps = lerHps(kmlDe(zip('doc.kml', KML)));
  assert.equal(hps.length, 3);
  assert.deepEqual([hps[0].cep, hps[0].numero], ['98300000', '1200']);
  assert.equal(hps[1].rua, 'R. Dr. Bozano');
  assert.equal(hps[2].rua, 'Rua Sete de Setembro');
  assert.equal(hps[2].numero, '88');
  assert.equal(ruaNorm('Av. Independência'), ruaNorm('AVENIDA INDEPENDENCIA'));
  assert.equal(ruaNorm('Rua Doutor Bozano'), ruaNorm('R. Dr. Bozano'));
  assert.match(preencherContrato('Oi {{cliente.nome}} {{x}}', { ficha: { nome: 'Ana', cpf: '1' }, plano: { nome: 'P', velocidade: '1', precoCents: 100, instalacaoCents: 0, fidelidadeMeses: 0 }, operadora: { nome: 'O', cnpj: '1' }, endereco: 'E', cep: '1', at: 0 }), /Oi Ana \{\{x\}\}/);
});

test('operadora vende plano pelo catálogo na conversa, com contrato, auditoria e documentos', async () => {
  const op = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Coprel', titularCpf: '52998224725', name: 'Coprel Telecom', doc: '11.222.333/0001-81', username: 'coprel', email: 'coprel@t.com', password: 'senha1234', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Internet' });
  const cli = await pessoa('Clara Cliente', '39053344705', 'clara');
  const T = op.accessToken;

  // Sem contrato publicado, o plano não aparece na vitrine.
  const plano = await call('POST', '/internet/planos', T, { nome: 'Fibra 500', velocidade: '500 Mega', preco: 99.9, instalacao: 0, fidelidadeMeses: 12, cidades: ['Palmeira das Missões'] });
  const plano2 = await call('POST', '/internet/planos', T, { nome: 'Fibra 1 Giga', velocidade: '1 Giga', preco: 149.9 });
  assert.equal((await call('GET', '/internet/vitrine', cli.accessToken)).length, 0);
  await assert.rejects(call('PUT', '/internet/operadora', T, { contratoModelo: 'curto' }), /200 caracteres/);
  const cfgOp = await call('PUT', '/internet/operadora', T, { contratoModelo: CONTRATO, auditoria: true });
  assert.equal(cfgOp.contratoVersao, 1);
  assert.equal(cfgOp.auditoria, true);

  // KMZ de viabilidade.
  const imp = await call('POST', '/internet/viabilidade/importar', T, zip('rede.kml', KML), true);
  assert.equal(imp.total, 3);
  let vit = await call('GET', '/internet/vitrine?cidade=Palmeira%20das%20Miss%C3%B5es&cep=98300-000&numero=1200', cli.accessToken);
  assert.equal(vit.length, 1);
  assert.equal(vit[0].planos.length, 2);
  assert.equal(vit[0].viabilidade.viavel, true);
  vit = await call('GET', '/internet/vitrine?cidade=Ijui', cli.accessToken);
  assert.equal(vit[0].planos.length, 1); // o de 500 é só de Palmeira
  const companyId = vit[0].operadora.id;
  assert.equal((await call('POST', '/internet/viabilidade', cli.accessToken, { companyId, rua: 'Rua Doutor Bozano', numero: '45' })).viavel, true);
  assert.equal((await call('POST', '/internet/viabilidade', cli.accessToken, { companyId, rua: 'Rua Sete de Setembro', numero: '88' })).viavel, true);
  assert.equal((await call('POST', '/internet/viabilidade', cli.accessToken, { companyId, lat: -27.89901, lng: -53.31301 })).viavel, true);
  const nao = await call('POST', '/internet/viabilidade', cli.accessToken, { companyId, cep: '98300000', numero: '9999' });
  assert.equal(nao.viavel, false);
  assert.equal(nao.ruaAtendida, true);

  // Catálogo só para quem já procurou a empresa.
  await assert.rejects(call('POST', '/internet/catalogo', T, { toId: cli.user.id, planoIds: [plano.id] }), /já falaram/);
  await call('POST', '/messages', cli.accessToken, { toId: op.user.id, text: 'Oi, quais planos de internet vocês têm?' });
  const cat = await call('POST', '/internet/catalogo', T, { toId: cli.user.id, planoIds: [plano.id, plano2.id] });
  assert.equal(cat.cartao.planos.length, 2);
  const conversa = await call('GET', `/messages/${op.user.id}`, cli.accessToken);
  assert.equal(conversa.at(-1).cartao.tipo, 'planos_internet');

  // Contratar: precisa do aceite, da biometria e de viabilidade.
  const pedidoBody = { aceiteDados: true, aceiteContrato: true, endereco: 'Avenida Independência, 1200, Centro', cep: '98300-000', numero: '1200', origem: 'catalogo' };
  await assert.rejects(call('POST', `/internet/planos/${plano.id}/contratar`, cli.accessToken, { ...pedidoBody, aceiteDados: false }), /Autorize/);
  await assert.rejects(call('POST', `/internet/planos/${plano.id}/contratar`, cli.accessToken, pedidoBody), /Biometria/);
  app.db.prepare("INSERT INTO biometria (id, user_id, status, decided_at, updated_at) VALUES ('b1', ?, 'aprovado', ?, ?)").run(cli.user.id, Date.now(), Date.now());
  await assert.rejects(call('POST', `/internet/planos/${plano.id}/contratar`, cli.accessToken, { ...pedidoBody, numero: '9999', endereco: 'Avenida Independência, 9999' }), /número ainda não está liberado/);
  const ped = await call('POST', `/internet/planos/${plano.id}/contratar`, cli.accessToken, pedidoBody);
  assert.equal(ped.status, 'novo');
  assert.equal(ped.origem, 'catalogo');
  assert.match(ped.contrato.texto, /Assinante: Clara Cliente, CPF 390\.533\.447-05/);
  assert.match(ped.contrato.texto, /Coprel Telecom, CNPJ 11\.222\.333\/0001-81/);
  assert.equal(ped.contrato.hash.length, 64);

  // Operadora vê no CRM; com auditoria exigida, não aprova sem a gravação.
  const lista = await call('GET', '/internet/pedidos', T);
  assert.equal(lista.length, 1);
  assert.equal(lista[0].cliente.cpf, '390.533.447-05');
  await call('PATCH', `/internet/pedidos/${ped.id}`, T, { status: 'em_analise' });
  await assert.rejects(call('PATCH', `/internet/pedidos/${ped.id}`, T, { status: 'aprovado' }), /auditoria/);
  await assert.rejects(call('PATCH', `/internet/pedidos/${ped.id}`, T, { status: 'novo' }), /não dá para ir/);
  mkdirSync(join(dir, 'media'), { recursive: true });
  writeFileSync(join(dir, 'media', 'md_audio1'), Buffer.from('ID3fake-mp3'));
  app.db.prepare("INSERT INTO media (id, owner_id, mime, size, created_at) VALUES ('md_audio1', ?, 'audio/mpeg', 11, ?)").run(op.user.id, Date.now());
  await call('POST', `/internet/pedidos/${ped.id}/auditoria`, T, { media: '/media/md_audio1' });
  await call('PATCH', `/internet/pedidos/${ped.id}`, T, { status: 'aprovado' });
  const ag = await call('PATCH', `/internet/pedidos/${ped.id}`, T, { status: 'agendado', agendamento: 'Quinta 18/12, à tarde' });
  assert.equal(ag.agendamento, 'Quinta 18/12, à tarde');
  const meu = (await call('GET', '/internet/meus-pedidos', cli.accessToken))[0];
  assert.equal(meu.statusNome, 'Instalação agendada');

  // Pasta do cliente e planilha: link sem login, que vence.
  const docs = await call('POST', `/internet/pedidos/${ped.id}/documentos`, T);
  const html = await (await fetch(base + new URL(docs.url, base).pathname)).text();
  assert.match(html, /Clara Cliente/);
  assert.match(html, /Verificada pelo Realyz/);
  assert.match(html, /CONTRATO DE ADESÃO/);
  assert.match(html, /Baixar a gravação/);
  const audio = await fetch(base + new URL(docs.url, base).pathname + '/audio');
  assert.equal(audio.status, 200);
  assert.equal(audio.headers.get('content-type'), 'audio/mpeg');
  const pl = await call('POST', '/internet/planilha', T);
  const planilha = await (await fetch(base + new URL(pl.url, base).pathname)).text();
  assert.match(planilha, /Clara Cliente/);
  assert.match(planilha, /Fibra 500/);
  assert.equal((await fetch(base + '/internet/doc/token-falso')).status, 404);
  // Cliente não acessa o CRM da operadora.
  await assert.rejects(call('GET', '/internet/pedidos', cli.accessToken), /403/);

  // Instalado: comissão em carência; passados 30 dias sem cancelar, vai para cobrança.
  await call('PATCH', `/internet/pedidos/${ped.id}`, T, { status: 'instalado' });
  app.db.prepare('UPDATE internet_pedidos SET instalado_em = ? WHERE id = ?').run(Date.now() - 31 * 86400000, ped.id);
  const pedidos = await call('GET', '/internet/pedidos', T);
  assert.equal(pedidos[0].comissaoStatus, 'a_cobrar');
  assert.equal(pedidos[0].comissao, 80);
  // Depois de instalado, o cliente não cancela pelo app.
  await assert.rejects(call('POST', `/internet/meus-pedidos/${ped.id}/cancelar`, cli.accessToken), /não pode mais/);
});
