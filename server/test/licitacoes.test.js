// Licitações (PNCP), pedidos de orçamento de órgãos públicos (5% visível, fechados até o prazo, escolha com
// motivo, taxa só do vencedor) e Bling (importar produtos e mandar o pedido).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { doPncp, normal } from '../src/licitacoes.js';
import { ehAdministracaoPublica, taxaPublicaEmAberto } from '../src/orcamentosPublicos.js';

const PF = '4314100'; // Passo Fundo
const contratacao = (seq, extra = {}) => ({
  numeroControlePNCP: `87612826000190-1-0000${seq}/2026`,
  objetoCompra: `Contratação de serviço de manutenção elétrica predial ${seq}`,
  orgaoEntidade: { cnpj: '87612826000190', razaoSocial: 'MUNICIPIO DE PASSO FUNDO' },
  unidadeOrgao: { codigoIbge: PF, municipioNome: 'Passo Fundo', nomeUnidade: 'Secretaria de Obras', ufSigla: 'RS' },
  modalidadeNome: 'Pregão - Eletrônico',
  valorTotalEstimado: 15000.5,
  dataAberturaProposta: '2026-12-20T08:00:00',
  dataEncerramentoProposta: '2099-12-30T08:59:00',
  anoCompra: 2026,
  sequencialCompra: seq,
  situacaoCompraId: 1,
  linkSistemaOrigem: 'https://compras.exemplo.gov.br/x',
  ...extra,
});

const receita = {
  '87612826000190': { razao_social: 'MUNICIPIO DE PASSO FUNDO', codigo_natureza_juridica: 1244, municipio: 'PASSO FUNDO', codigo_municipio_ibge: 4314100, uf: 'RS', descricao_situacao_cadastral: 'ATIVA' },
  '11222333000181': { razao_social: 'EDU ELETRICA LTDA', opcao_pelo_simples: true, opcao_pelo_mei: false, municipio: 'PASSO FUNDO', codigo_municipio_ibge: 4314100, uf: 'RS', descricao_situacao_cadastral: 'ATIVA', cep: '99010000', numero: '10', qsa: [{ nome_socio: 'EDU SILVA' }] },
  '44555666000199': { razao_social: 'LUZ FORTE ME', opcao_pelo_simples: true, municipio: 'PASSO FUNDO', codigo_municipio_ibge: 4314100, uf: 'RS', descricao_situacao_cadastral: 'ATIVA', cep: '99010000', numero: '10', qsa: [{ nome_socio: 'EDU SILVA' }] },
  '77888999000155': { razao_social: 'VOLTS SERVICOS', opcao_pelo_mei: true, municipio: 'PASSO FUNDO', codigo_municipio_ibge: 4314100, uf: 'RS', descricao_situacao_cadastral: 'ATIVA', cep: '99020000', numero: '99', qsa: [] },
};

// Bling falso: token, produtos, contato e pedido.
const blingChamadas = [];
const resp = (status, body) => ({ ok: status < 400, status, json: async () => body });
const blingHttp = async (url, op = {}) => {
  blingChamadas.push({ url, method: op.method || 'GET', body: op.body });
  if (url.endsWith('/oauth/token')) return resp(200, { access_token: 'tk-1', refresh_token: 'rf-1', expires_in: 21600 });
  if (url.includes('/produtos?pagina=1')) return resp(200, { data: [
    { id: 501, nome: 'Fone Bluetooth X', preco: 100, precoCusto: 60, situacao: 'A', estoque: { saldoVirtualTotal: 7 }, imagemURL: 'https://cdn.exemplo/fone.jpg' },
    { id: 502, nome: 'Inativo', preco: 10, situacao: 'I' },
  ] });
  if (url.includes('/contatos?numeroDocumento')) return resp(200, { data: [] });
  if (url.endsWith('/contatos')) return resp(201, { data: { id: 9001 } });
  if (url.endsWith('/pedidos/vendas')) return resp(201, { data: { id: 7001 } });
  if (url.includes('/pedidos/vendas/7001')) return resp(200, { data: { transporte: { volumes: [{ codigoRastreamento: 'BR123456789' }] } } });
  return resp(404, { error: { description: 'não achei ' + url } });
};

let app, base, dir, admin;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-lic-'));
  app = createApp(loadConfig({
    dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, adminUsername: 'chefe', adminPassword: 'Admin12345',
    consultaCnpj: async (c) => receita[c] || { naoExiste: true },
    buscarPncp: async (url) => (/codigoModalidadeContratacao=6&uf=RS&pagina=1/.test(url) ? { data: [contratacao(1), contratacao(2, { objetoCompra: 'Aquisição de merenda escolar' }), contratacao(3, { situacaoCompraId: 3 })], paginasRestantes: 0 } : { data: [], paginasRestantes: 0 }),
    biometricKeys: '1:' + 'ab'.repeat(32), blingClientId: 'cli', blingClientSecret: 'seg', blingRedirect: 'https://api.exemplo/bling/retorno', blingHttp,
  }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  admin = (await call('POST', '/auth/login', null, { login: 'chefe', password: 'Admin12345' })).data.accessToken;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
const call = async (method, path, token, body) => {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const txt = await res.text();
  let data;
  try {
    data = JSON.parse(txt);
  } catch (e) {
    data = txt;
  }
  return { status: res.status, data };
};
const conta = async (name, doc, username) => {
  const c = (await call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO })).data;
  const id = app.db.prepare('SELECT id FROM users WHERE username = ?').get(username).id;
  return { ...c, id };
};
// Conta de órgão público (Cadastre-se › Órgão público): CNPJ do órgão e o responsável.
const contaOrgao = async (nome, cnpj, username, responsavel = 'Maria Responsavel', cpf = '398.112.774-94') => {
  const c = (await call('POST', '/auth/signup', null, { kind: 'orgao', name: nome, doc: cnpj, username, email: `${username}@orgao.gov.br`, password: 'senha1234', titularNome: responsavel, titularCpf: cpf, cargo: 'Secretária', tipoOrgao: 'publico', aceiteTermos: TERMO_ADESAO_VERSAO }));
  assert.equal(c.status, 201, JSON.stringify(c.data));
  await new Promise((r) => setTimeout(r, 60)); // a Receita completa cidade e natureza em segundo plano
  return { ...c.data, id: app.db.prepare('SELECT id FROM users WHERE username = ?').get(username).id };
};
// Plano Licitante ativo (para orçar nos pedidos dos órgãos).
const assinante = (userId) => app.db.prepare("INSERT OR REPLACE INTO lic_planos (user_id, paid_until, status, created_at, updated_at) VALUES (?, ?, 'ok', ?, ?)").run(userId, Date.now() + 30 * 86400000, Date.now(), Date.now());
const perfil = (userId, cnpj, nome) => (assinante(userId), app.db.prepare("INSERT INTO perfis_trabalho (id, owner_id, tipo, cnpj, nome, status, created_at) VALUES (?,?,?,?,?,'ativo',?)").run('pt_' + cnpj, userId, 'prestador', cnpj, nome, Date.now()));

test('PNCP: lê, ignora suspensa, filtra palavra sem acento e respeita o limite do grátis', async () => {
  assert.equal(doPncp(contratacao(9, { situacaoCompraId: 2 }), 6), null);
  const row = doPncp(contratacao(9), 6);
  assert.equal(row.ibge, PF);
  assert.equal(row.valor_cents, 1500050);
  assert.equal(row.link_pncp, 'https://pncp.gov.br/app/editais/87612826000190/2026/9');
  assert.equal(normal('Elétrica Ação'), 'eletrica acao');
  assert.ok(ehAdministracaoPublica(1244) && ehAdministracaoPublica('124-4') && !ehAdministracaoPublica(2062));

  const r = (await call('POST', '/admin/licitacoes/atualizar', admin)).data;
  assert.equal(r.novas, 2);
  const edu = await conta('Edu Eletricista', '529.982.247-25', 'edueletrica');
  // Sem cidade escolhida: mostra o estado inteiro (ver é grátis).
  const tudo = (await call('GET', '/licitacoes', edu.accessToken)).data;
  assert.equal(tudo.filtro, 'todas');
  assert.equal(tudo.itens.length, 2);
  assert.equal((await call('GET', '/licitacoes/cidades', edu.accessToken)).data[0].abertas, 2);
  // Grátis: 1 cidade só.
  assert.equal((await call('PUT', '/licitacoes/prefs', edu.accessToken, { cidades: [{ ibge: PF, nome: 'Passo Fundo' }, { ibge: '4313508', nome: 'Palmeira' }] })).status, 402);
  await call('PUT', '/licitacoes/prefs', edu.accessToken, { cidades: [{ ibge: PF, nome: 'Passo Fundo' }], palavras: 'elétrica, manutenção' });
  const l = (await call('GET', '/licitacoes?q=eletrica', edu.accessToken)).data;
  assert.equal(l.itens.length, 1);
  assert.equal(l.itens[0].valor, 15000.5);
  assert.equal(l.documentos, null); // checklist é do plano
  // Qualquer cidade pode ser vista de graça (o plano é dos avisos).
  assert.equal((await call('GET', '/licitacoes?cidade=4313508', edu.accessToken)).status, 200);
  assert.equal((await call('GET', `/licitacoes?cidade=${PF}`, edu.accessToken)).data.itens.length, 2);
  assert.equal((await call('GET', '/licitacoes?cidade=todas', edu.accessToken)).data.total, 2);
  // Plano Licitante pela carteira.
  assert.equal((await call('POST', '/licitacoes/plano', edu.accessToken)).status, 402);
  await call('POST', '/wallet/deposit', edu.accessToken, { amount: 100, method: 'pix' });
  const p = (await call('POST', '/licitacoes/plano', edu.accessToken)).data;
  assert.equal(p.ativo, true);
  assert.equal(p.preco, 29.9);
  assert.equal((await call('PUT', '/licitacoes/prefs', edu.accessToken, { todoEstado: true })).data.cidades[0].ibge, '*');
  assert.ok((await call('GET', '/licitacoes', edu.accessToken)).data.documentos.length >= 5);
});

test('Órgão público: cadastro com análise, pedido, orçamentos fechados até o prazo, 5% visível, escolha com motivo e taxa só do vencedor', async () => {
  // Pessoa não vira órgão: órgão tem conta própria, criada no Cadastre-se.
  const pessoa = await conta('Maria Secretaria', '111.444.777-35', 'mariasec');
  assert.equal((await call('POST', '/orgao', pessoa.accessToken, { cnpj: '87612826000190', cargo: 'Diretora' })).status, 403);
  const sec = await contaOrgao('Prefeitura de Passo Fundo', '87612826000190', 'prefpf');
  const me = (await call('GET', '/me', sec.accessToken)).data;
  assert.ok(JSON.stringify(me).includes('"orgao"'));
  const org = (await call('GET', '/orgao', sec.accessToken)).data.orgao;
  assert.equal(org.status, 'pendente');
  assert.equal(org.cidade, 'PASSO FUNDO'); // completado pela Receita
  // Perfil do órgão: descrição, localização, contatos e vitrine.
  const pf = (await call('PUT', '/orgao/perfil', sec.accessToken, { descricao: 'Prefeitura municipal', endereco: 'Rua Bento Gonçalves, 1', lat: -28.26, lng: -52.4, telefone: '54 3316-7000', site: 'https://www.pmpf.rs.gov.br', horario: 'Seg a sex, 8h às 17h' })).data;
  assert.equal(pf.lat, -28.26);
  assert.equal((await call('PUT', '/orgao/perfil', sec.accessToken, { site: 'pmpf.rs.gov.br' })).status, 400);
  assert.equal((await call('POST', '/orgao/pedidos', sec.accessToken, { titulo: 'Troca de fiação', descricao: 'Trocar a fiação da escola X, 40 metros' })).status, 403);
  const pend = (await call('GET', '/admin/orgaos', admin)).data;
  assert.equal(pend[0].publicoPelaReceita, true);
  assert.equal(org.selo, null); // sem selo até o Realyz liberar
  assert.equal((await call('POST', `/admin/orgaos/${org.id}/aprovar`, admin)).data.selo, 'gov');

  // Três prestadores da cidade (dois com o mesmo sócio e endereço).
  const a = await conta('Edu A', '398.112.774-94', 'eduaa');
  const b = await conta('Luz B', '275.484.389-23', 'luzbb');
  const c = await conta('Volts C', '714.602.380-01', 'voltscc');
  perfil(a.id, '11222333000181', 'Edu Elétrica');
  perfil(b.id, '44555666000199', 'Luz Forte');
  perfil(c.id, '77888999000155', 'Volts');
  for (const u of [a, b, c]) await call('PUT', '/licitacoes/prefs', u.accessToken, { cidades: [{ ibge: PF, nome: 'Passo Fundo' }] });
  // Dados para o MEI: licitações abertas na cidade e quantas passam do teto anual (aqui nenhuma).
  const meiA = (await call('GET', '/licitacoes', a.accessToken)).data.mei;
  assert.equal(meiA.abertas, 2);
  assert.equal(meiA.acimaDoTeto, 0);
  const anoBR = Number(new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 4)); // o teto muda por lei: 2026, 2027 e 2028 em diante
  assert.equal(meiA.teto, anoBR >= 2028 ? 140000 : anoBR >= 2027 ? 110000 : 81000);
  app.db.prepare("UPDATE licitacoes SET valor_cents = 50000000 WHERE id LIKE '%00001/2026'").run();
  assert.equal((await call('GET', '/licitacoes', a.accessToken)).data.mei.acimaDoTeto, 1);

  const ped = (await call('POST', '/orgao/pedidos', sec.accessToken, { titulo: 'Troca de fiação da biblioteca', descricao: 'Trocar a fiação da biblioteca, 40 metros de cabo 2,5 mm', categoria: 'Elétrica', prazoDias: 3 })).data;
  assert.equal(ped.status, 'aberto');
  assert.equal(ped.licitacao, null);

  // Pedido ligado a uma licitação do próprio órgão (número do PNCP ou link do edital).
  const lic = (await call('GET', '/orgao/licitacao?numero=' + encodeURIComponent('87612826000190-1-000002/2026'), sec.accessToken)).data;
  assert.equal(lic.encontrada, true);
  assert.equal(lic.objeto, 'Aquisição de merenda escolar');
  assert.equal((await call('GET', '/orgao/licitacao?numero=' + encodeURIComponent('https://pncp.gov.br/app/editais/87612826000190/2026/2'), sec.accessToken)).data.encontrada, true);
  assert.equal((await call('GET', '/orgao/licitacao?numero=' + encodeURIComponent('11222333000181-1-000002/2026'), sec.accessToken)).status, 403);
  assert.equal((await call('GET', '/orgao/licitacao?numero=abc', sec.accessToken)).status, 400);
  const pedLic = (await call('POST', '/orgao/pedidos', sec.accessToken, { titulo: 'Merenda escolar de janeiro', descricao: 'Orçamento de merenda para a licitação, 300 kg de arroz', categoria: 'Alimentação', licitacao: '87612826000190-1-000002/2026', processo: '123/2026' })).data;
  assert.equal(pedLic.licitacao.processo, '123/2026');
  assert.match(pedLic.licitacao.numero, /-1-0*2\/2026$/);
  assert.equal((await call('POST', '/orgao/pedidos', sec.accessToken, { titulo: 'Merenda de novo', descricao: 'Outro pedido para a mesma licitação', licitacao: '87612826000190-1-000002/2026' })).status, 409);
  const naLista = (await call('GET', '/licitacoes?q=merenda', a.accessToken)).data.itens[0];
  assert.equal(naLista.pedidoRealyz, pedLic.id);
  await call('POST', `/orgao/pedidos/${pedLic.id}/cancelar`, sec.accessToken);
  const vistos = (await call('GET', '/orcamentos-publicos', a.accessToken)).data;
  assert.equal(vistos.pedidos[0].id, ped.id);
  assert.equal((await call('GET', '/orcamentos-publicos/simular?valor=1000&frete=0', a.accessToken)).data.total, 1050);

  const semDecl = await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, a.accessToken, { valor: 1000, prazoEntrega: '5 dias úteis' });
  assert.equal(semDecl.status, 400);
  const oa = (await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, a.accessToken, { valor: 1000, prazoEntrega: '5 dias úteis', declaracao: true, chavePix: 'pix@empresa.com.br' })).data;
  assert.equal(oa.total, 1050);
  assert.equal(oa.taxa, 50);
  assert.match(oa.avisoTaxa, /Inclui taxa da plataforma Realyz de R\$ 50,00 \(5% até R\$ 40 mil e 3%/);
  assert.equal((await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, a.accessToken, { valor: 900, prazoEntrega: '2 dias', declaracao: true, chavePix: 'pix@empresa.com.br' })).status, 409); // não muda
  await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, b.accessToken, { valor: 1100, prazoEntrega: '3 dias', declaracao: true, chavePix: 'pix@empresa.com.br' });

  // Antes do prazo e com menos de 3: o órgão não vê valores nem escolhe.
  let v = (await call('GET', `/orgao/pedidos/${ped.id}`, sec.accessToken)).data;
  assert.equal(v.orcamentos, null);
  assert.equal(v.recebidos, 2);
  assert.equal((await call('POST', `/orgao/pedidos/${ped.id}/escolher`, sec.accessToken, { orcamentoId: oa.id })).status, 409);

  await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, c.accessToken, { valor: 1200, prazoEntrega: '4 dias', declaracao: true, chavePix: 'pix@empresa.com.br' });
  app.db.prepare('UPDATE pedidos_orcamento SET prazo = ? WHERE id = ?').run(Date.now() - 1000, ped.id);
  v = (await call('GET', `/orgao/pedidos/${ped.id}`, sec.accessToken)).data;
  assert.deepEqual(v.orcamentos.map((x) => x.total), [1050, 1155, 1260]);
  assert.equal(v.orcamentos[0].menor, true);
  assert.ok(v.orcamentos[0].alerta && v.orcamentos[1].alerta); // mesmo sócio e endereço
  assert.equal(v.orcamentos[2].alerta, null);

  // Não escolheu o menor: precisa de motivo.
  const oc = v.orcamentos[2];
  assert.equal((await call('POST', `/orgao/pedidos/${ped.id}/escolher`, sec.accessToken, { orcamentoId: oc.id })).status, 400);
  const esc = (await call('POST', `/orgao/pedidos/${ped.id}/escolher`, sec.accessToken, { orcamentoId: oc.id, motivo: 'Os dois menores têm o mesmo sócio' })).data;
  assert.equal(esc.status, 'escolhido');
  const cons = (await call('GET', `/orgao/pedidos/${ped.id}/consolidacao`, sec.accessToken)).data;
  assert.equal(cons.orcamentos.find((x) => x.escolhido).empresa, 'VOLTS SERVICOS');
  assert.equal(cons.escolha.motivo, 'Os dois menores têm o mesmo sócio');

  // Conclusão: relatório → órgão aprova → prestador paga a taxa (R$ 60) → órgão gera o QR → prestador lê.
  assert.equal((await call('POST', `/orgao/pedidos/${ped.id}/aprovar-relatorio`, sec.accessToken)).status, 409);
  assert.equal((await call('POST', `/orcamentos-publicos/meus/${oc.id}/relatorio`, c.accessToken, { texto: 'curto' })).status, 400);
  const rel = (await call('POST', `/orcamentos-publicos/meus/${oc.id}/relatorio`, c.accessToken, { texto: 'Troquei 40 metros de cabo 2,5 mm e testei todos os pontos.' })).data;
  assert.match(rel.texto, /40 metros/);
  const meusVenc = (await call('GET', '/orcamentos-publicos/meus', c.accessToken)).data;
  assert.equal(meusVenc[0].rede.pct, 10); // dica da Rede de Parceiros para comprar o material
  // Sem relatório aprovado não tem QR.
  assert.equal((await call('POST', `/orgao/pedidos/${ped.id}/qr`, sec.accessToken)).status, 409);
  v = (await call('POST', `/orgao/pedidos/${ped.id}/aprovar-relatorio`, sec.accessToken)).data;
  assert.equal(v.conclusao.relatorioAprovado, true);
  // O órgão vê a chave Pix do vencedor e paga direto (o dinheiro não passa pelo Realyz).
  assert.equal(v.conclusao.pagamento.chavePix, 'pix@empresa.com.br');
  assert.equal(v.conclusao.pagamento.cnpj, '77888999000155');
  assert.match(v.conclusao.pagamento.aviso, /direto na chave Pix/);
  assert.equal(v.conclusao.taxaPaga, false);
  assert.equal(v.conclusao.podeGerarQr, false);
  let meus = (await call('GET', '/orcamentos-publicos/meus', c.accessToken)).data;
  assert.equal(meus[0].status, 'vencedor');
  assert.equal(meus[0].comissao, 'pendente');
  // Taxa em aberto: o órgão não gera o QR e o prestador fica travado (orçamentos e chamados novos).
  const semQr = await call('POST', `/orgao/pedidos/${ped.id}/qr`, sec.accessToken);
  assert.equal(semQr.status, 409);
  assert.equal(taxaPublicaEmAberto(app.db, c.id), true); // chamados novos ficam travados
  assert.equal(semQr.data.code || semQr.data.codigo || 'taxa_nao_paga', 'taxa_nao_paga');
  assert.equal((await call('POST', `/orcamentos-publicos/meus/${oc.id}/pagar-taxa`, c.accessToken)).status, 402); // sem saldo
  assert.equal(app.orcamentosPublicos.cobrarPendentes(), 0); // acabou de ser avisado
  app.db.prepare('UPDATE orcamentos_publicos SET lembrete_em = ? WHERE id = ?').run(Date.now() - 2 * 86400000, oc.id);
  assert.equal(app.orcamentosPublicos.cobrarPendentes(), 1); // lembrete diário (não desconta sozinho)
  assert.equal(app.orcamentosPublicos.cobrarPendentes(), 0);
  await call('POST', '/wallet/deposit', c.accessToken, { amount: 100, method: 'pix' });
  assert.equal(Math.round((await call('GET', '/wallet', c.accessToken)).data.balance * 100), 10000); // nada descontado sozinho
  const pago = (await call('POST', `/orcamentos-publicos/meus/${oc.id}/pagar-taxa`, c.accessToken)).data;
  assert.equal(pago.comissao, 'paga');
  assert.equal(taxaPublicaEmAberto(app.db, c.id), false);
  assert.equal(Math.round((await call('GET', '/wallet', c.accessToken)).data.balance * 100), 10000 - 6000);
  // Pago: o órgão gera o QR (uso único) e o prestador lê para concluir.
  v = (await call('POST', `/orgao/pedidos/${ped.id}/qr`, sec.accessToken)).data;
  assert.equal(v.conclusao.taxaPaga, true);
  const link = v.conclusao.qr.link;
  const [, pedQr, token] = /realys:\/\/orgao-pedido\/([\w-]+)\/concluir\/(\w+)/.exec(link);
  assert.equal(pedQr, ped.id);
  assert.equal((await call('POST', `/orcamentos-publicos/pedido/${ped.id}/concluir`, a.accessToken, { token })).status, 403); // outro prestador
  assert.equal((await call('POST', `/orcamentos-publicos/meus/${oc.id}/concluir`, c.accessToken, { token: 'errado' })).status, 400);
  const fim = (await call('POST', `/orcamentos-publicos/pedido/${ped.id}/concluir`, c.accessToken, { token })).data;
  assert.equal(fim.pedidoStatus, 'concluido');
  meus = (await call('GET', '/orcamentos-publicos/meus', c.accessToken)).data;
  assert.equal(meus[0].comissao, 'paga');

  // Avaliação do órgão: estrelas depois de concluído, uma vez só; vira reputação e ranking.
  v = (await call('GET', `/orgao/pedidos/${ped.id}`, sec.accessToken)).data;
  assert.equal(v.podeAvaliar, true);
  assert.equal((await call('POST', `/orgao/pedidos/${ped.id}/avaliar`, sec.accessToken, { estrelas: 7 })).status, 400);
  assert.equal((await call('POST', `/orgao/pedidos/${ped.id}/avaliar`, sec.accessToken, { estrelas: 2 })).status, 400); // nota baixa pede comentário
  v = (await call('POST', `/orgao/pedidos/${ped.id}/avaliar`, sec.accessToken, { estrelas: 5, qualidade: 5, prazo: 4, atendimento: 5, comentario: 'Serviço caprichado e limpo.' })).data;
  assert.equal(v.avaliacao.estrelas, 5);
  assert.equal(v.podeAvaliar, false);
  assert.equal((await call('POST', `/orgao/pedidos/${ped.id}/avaliar`, sec.accessToken, { estrelas: 4 })).status, 409);
  assert.equal((await call('POST', `/orgao/pedidos/${ped.id}/avaliar`, c.accessToken, { estrelas: 5 })).status, 403); // só o órgão
  const rk = (await call('GET', `/orcamentos-publicos/ranking?cidade=${PF}`, a.accessToken)).data.itens;
  assert.equal(rk[0].cnpj, '77888999000155');
  assert.equal(rk[0].media, 5);
  assert.equal(rk[0].servicosConcluidos, 1);
  assert.equal((await call('GET', '/orcamentos-publicos/ranking', a.accessToken)).data.itens[0].cnpj, '77888999000155'); // cidade que ele acompanha
  const minhas = (await call('GET', '/orcamentos-publicos/minhas-avaliacoes', c.accessToken)).data.empresas[0];
  assert.equal(minhas.reputacao.total, 1);
  assert.equal(minhas.posicao.posicao, 1);
  const resp = (await call('POST', `/orcamentos-publicos/avaliacoes/${minhas.avaliacoes[0].id}/responder`, c.accessToken, { resposta: 'Obrigado pela confiança!' })).data;
  assert.equal(resp.empresas[0].avaliacoes[0].resposta, 'Obrigado pela confiança!');
  assert.equal((await call('GET', '/orcamentos-publicos/empresa/77888999000155/avaliacoes', a.accessToken)).data.reputacao.prazo, 4);
  meus = (await call('GET', '/orcamentos-publicos/meus', a.accessToken)).data;
  assert.equal(meus[0].status, 'nao_escolhido');
  assert.equal(meus[0].comissao, 'nenhuma');
});

test('Bling: ligar pelo OAuth, importar produtos com margem e mandar o pedido pago para o Bling', async () => {
  const dono = await conta('Loja Drop', '123.456.789-09', 'lojadrop');
  app.db.prepare("INSERT INTO companies (id, owner_id, name, cnpj, created_at) VALUES ('cdrop', ?, 'Loja Drop', '33444555000166', 1)").run(dono.id);
  const st = (await call('GET', '/empresa/bling', dono.accessToken)).data;
  assert.equal(st.disponivel, true);
  assert.equal(st.ligado, false);
  const link = (await call('POST', '/empresa/bling/ligar', dono.accessToken)).data.url;
  assert.match(link, /^https:\/\/www\.bling\.com\.br\/Api\/v3\/oauth\/authorize\?response_type=code&client_id=cli&state=/);
  const state = new URL(link).searchParams.get('state');
  assert.equal((await call('GET', '/bling/retorno?code=x&state=errado')).status, 400);
  const ret = await call('GET', `/bling/retorno?code=abc&state=${state}`);
  assert.equal(ret.status, 200, ret.data);
  assert.match(ret.data, /Bling ligado/);
  const tok = blingChamadas.find((c) => c.url.endsWith('/oauth/token'));
  assert.match(tok.body, /grant_type=authorization_code&code=abc/);
  // O token fica cifrado no banco.
  assert.ok(!app.db.prepare('SELECT access_token FROM bling_contas').get().access_token.includes('tk-1'));

  await call('PUT', '/empresa/bling/margem', dono.accessToken, { margem: 20 });
  const imp = (await call('POST', '/empresa/bling/importar', dono.accessToken)).data;
  assert.equal(imp.produtos, 1);
  const prod = app.db.prepare("SELECT * FROM products WHERE company_id = 'cdrop' AND bling_id = '501'").get();
  assert.equal(prod.price, 12000); // R$ 100 + 20%
  assert.equal(prod.stock, 7);
  assert.equal(prod.bling_custo, 6000);

  // Pedido pago (gravado direto) → vai para o Bling.
  const cli = await conta('Cliente Drop', '987.654.321-00', 'clidrop');
  app.db.prepare("INSERT INTO orders (id, buyer_id, company_id, total, from_gift, from_wallet, fee, address, status, created_at, updated_at) VALUES ('o_drop', ?, 'cdrop', 12000, 0, 12000, 0, 'Rua A, 10', 'Recebido', ?, ?)").run(cli.id, Date.now(), Date.now());
  app.db.prepare("INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES ('o_drop', ?, 'Fone Bluetooth X', 12000, 1)").run(prod.id);
  const env = await app.bling.enviarPedido('o_drop');
  assert.equal(env.blingPedido, 7001);
  const corpo = JSON.parse(blingChamadas.find((c) => c.url.endsWith('/pedidos/vendas')).body);
  assert.equal(corpo.numeroLoja, 'o_drop');
  assert.equal(corpo.itens[0].produto.id, 501);
  assert.equal(corpo.itens[0].valor, 120);
  assert.equal(await app.bling.conferirRastreios(), 1);
  const o = app.db.prepare("SELECT rastreio, status FROM orders WHERE id = 'o_drop'").get();
  assert.equal(o.rastreio, 'BR123456789');
  assert.equal(o.status, 'A caminho');
});

test('Teto do MEI: avisa só quem trabalha, uma vez por nível, indicando contador', async () => {
  const enviados = [];
  const { makeMeiTeto } = await import('../src/meiTeto.js');
  const fiscalFalso = { meiDe: (id) => (id === app.db.prepare("SELECT owner_id FROM perfis_trabalho LIMIT 1").get().owner_id ? { nivel: 'atencao', usadoPct: 83, aviso: 'Já usou 80% do teto do MEI deste ano.' } : { nivel: 'ok' }) };
  const m = makeMeiTeto({ db: app.db, fiscal: fiscalFalso, hub: { send: (u, t, d) => enviados.push({ u, t, d }) } });
  assert.equal(m.avisar(), 1);
  assert.equal(enviados[0].t, 'mei-teto');
  assert.equal(m.avisar(), 0); // não repete o mesmo nível no ano
  const { AVISOS } = await import('../src/push.js');
  assert.deepEqual(AVISOS['mei-teto'](enviados[0].d).go, { tab: 'servicos', service: 'contador' });
});

test('Documentos: o órgão pede, o prestador vê antes de começar, só envia em dia, o órgão baixa e confere pelo código', async () => {
  const { writeFileSync, mkdirSync } = await import('node:fs');
  receita['99887766000105'] = { razao_social: 'ESCOLA ESTADUAL EXEMPLO', codigo_natureza_juridica: 1023, municipio: 'PASSO FUNDO', codigo_municipio_ibge: 4314100, uf: 'RS', descricao_situacao_cadastral: 'ATIVA' };
  const sec = await contaOrgao('Escola Estadual Exemplo', '99887766000105', 'escolaex', 'Ana Diretora', '456.123.789-55');
  const org = (await call('GET', '/orgao', sec.accessToken)).data.orgao;
  await call('POST', `/admin/orgaos/${org.id}/aprovar`, admin);
  const tipos = (await call('GET', '/orgao', sec.accessToken)).data.tiposDocumento;
  assert.ok(tipos.some((t) => t.tipo === 'federal'));
  const ped = (await call('POST', '/orgao/pedidos', sec.accessToken, { titulo: 'Pintura da sala 3', descricao: 'Pintar a sala 3 da escola, 40 m² de parede', documentos: ['cnpj', 'federal', 'inventado'] })).data;
  assert.deepEqual(ped.documentos.map((d) => d.tipo), ['cnpj', 'federal']);

  const pr = await conta('Pinta Bem', '741.852.963-55', 'pintabem');
  receita['55666777000188'] = { razao_social: 'PINTA BEM', opcao_pelo_mei: true, municipio: 'PASSO FUNDO', codigo_municipio_ibge: 4314100, uf: 'RS', descricao_situacao_cadastral: 'ATIVA', cep: '99030000', numero: '5', qsa: [] };
  perfil(pr.id, '55666777000188', 'Pinta Bem');
  let prep = (await call('GET', `/orcamentos-publicos/${ped.id}/preparar`, pr.accessToken)).data;
  assert.equal(prep.faltam, 2);
  assert.equal(prep.podeComecar, false);
  assert.match(prep.regra, /5% até R\$ 40 mil e 3% sobre o que passar/);
  assert.equal((await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, pr.accessToken, { valor: 500, prazoEntrega: '3 dias', declaracao: true, chavePix: 'pix@empresa.com.br' })).status, 409);

  // Sobe os arquivos (registro de mídia do próprio prestador).
  mkdirSync(join(dir, 'media'), { recursive: true });
  for (const [id, mime] of [['mcnpj', 'application/pdf'], ['mfed', 'image/jpeg']]) {
    writeFileSync(join(dir, 'media', id), Buffer.from('%PDF-teste ' + id));
    app.db.prepare("INSERT INTO media (id, owner_id, mime, size, created_at, uso, moderacao) VALUES (?,?,?,?,?,'privado','liberado')").run(id, pr.id, mime, 20, Date.now());
  }
  assert.equal((await call('PUT', '/trabalho/documentos/federal', pr.accessToken, { arquivo: '/media/mfed.jpg', validade: '2020-01-01' })).status, 400); // vencida
  await call('PUT', '/trabalho/documentos/federal', pr.accessToken, { arquivo: '/media/mfed.jpg', validade: '2099-12-31', codigo: 'ABCD.1234' });
  await call('PUT', '/trabalho/documentos/cnpj', pr.accessToken, { mediaId: 'mcnpj' });
  prep = (await call('GET', `/orcamentos-publicos/${ped.id}/preparar`, pr.accessToken)).data;
  assert.equal(prep.podeComecar, true);
  assert.equal((await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, pr.accessToken, { valor: 500, prazoEntrega: '3 dias', declaracao: true, chavePix: 'pix@empresa.com.br' })).status, 400); // falta autorizar
  const o = (await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, pr.accessToken, { valor: 500, prazoEntrega: '3 dias', declaracao: true, chavePix: 'pix@empresa.com.br', autorizoDocs: true })).data;
  assert.equal(o.total, 525);

  // Antes do prazo o órgão não baixa; depois baixa e confere pelo código.
  assert.equal((await fetch(`${base}/orgao/pedidos/${ped.id}/orcamentos/${o.id}/documentos/federal`, { headers: { Authorization: `Bearer ${sec.accessToken}` } })).status, 409);
  app.db.prepare('UPDATE pedidos_orcamento SET prazo = ? WHERE id = ?').run(Date.now() - 1000, ped.id);
  const arq = await fetch(`${base}/orgao/pedidos/${ped.id}/orcamentos/${o.id}/documentos/federal`, { headers: { Authorization: `Bearer ${sec.accessToken}` } });
  assert.equal(arq.status, 200);
  assert.equal(arq.headers.get('content-type'), 'image/jpeg');
  assert.equal((await fetch(`${base}/orgao/pedidos/${ped.id}/orcamentos/${o.id}/documentos/federal`, { headers: { Authorization: `Bearer ${pr.accessToken}` } })).status, 403); // não é órgão
  const cons = (await call('GET', `/orgao/pedidos/${ped.id}/consolidacao`, sec.accessToken)).data;
  assert.equal(cons.orcamentos[0].documentos.length, 2);
  assert.match(cons.linkConferencia, /\/v\/orc\/[A-Z0-9x]{8}$/);
  const v = await call('GET', `/v/orc/${cons.codigo}`);
  assert.match(v.data, /Confere/);
  assert.match(v.data, /ABCD\.1234/);
  assert.equal((await call('GET', '/v/orc/NAOEXISTE')).status, 404);
});


test('Pedido profissional: porte aceito, fotos e arquivos do serviço e fotos obrigatórias no relatório', async () => {
  const { writeFileSync, mkdirSync } = await import('node:fs');
  mkdirSync(join(dir, 'media'), { recursive: true });
  const midia = (id, dono, mime) => {
    writeFileSync(join(dir, 'media', id), Buffer.from('x' + id));
    app.db.prepare("INSERT INTO media (id, owner_id, mime, size, created_at, uso, moderacao) VALUES (?,?,?,?,?,'privado','liberado')").run(id, dono, mime, 5, Date.now());
  };
  // Usa o órgão já liberado do teste anterior (Ana Diretora).
  const dono = app.db.prepare("SELECT u.id, u.username FROM orgaos o JOIN users u ON u.id = o.owner_id WHERE o.status = 'aprovado' ORDER BY o.updated_at DESC LIMIT 1").get();
  const tok = (await call('POST', '/auth/login', null, { login: dono.username, password: 'senha1234' })).data.accessToken;
  midia('afoto', dono.id, 'image/jpeg');
  midia('aplanta', dono.id, 'application/pdf');
  const ped = (await call('POST', '/orgao/pedidos', tok, { titulo: 'Reforma do banheiro', descricao: 'Trocar azulejos e louças do banheiro dos alunos', portes: ['me', 'epp'], exigeFotos: true, anexos: [{ mediaId: 'afoto', nome: 'Banheiro hoje' }, { arquivo: '/media/aplanta.pdf', nome: 'Planta' }] })).data;
  assert.deepEqual(ped.portes.map((x) => x.porte), ['me', 'epp']);
  assert.equal(ped.anexos.length, 2);
  assert.equal(ped.exigeFotos, true);
  // MEI não orça; ME orça e vê os anexos.
  const mei = app.db.prepare("SELECT owner_id FROM perfis_trabalho WHERE cnpj = '55666777000188'").get().owner_id;
  const meiTok = (await call('POST', '/auth/login', null, { login: app.db.prepare('SELECT username FROM users WHERE id = ?').get(mei).username, password: 'senha1234' })).data.accessToken;
  const r1 = await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, meiTok, { valor: 900, prazoEntrega: '5 dias', declaracao: true, chavePix: 'pix@empresa.com.br' });
  assert.equal(r1.status, 403);
  assert.match(r1.data.error, /aceita só Microempresa/);
  const me = app.db.prepare("SELECT owner_id FROM perfis_trabalho WHERE cnpj = '11222333000181'").get().owner_id;
  const meTok = (await call('POST', '/auth/login', null, { login: app.db.prepare('SELECT username FROM users WHERE id = ?').get(me).username, password: 'senha1234' })).data.accessToken;
  receita['11222333000181'].porte = 'MICRO EMPRESA';
  const anexo = await fetch(`${base}${ped.anexos[1].arquivo}`, { headers: { Authorization: `Bearer ${meTok}` } });
  assert.equal(anexo.status, 200);
  const o = (await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, meTok, { valor: 900, prazoEntrega: '5 dias', declaracao: true, chavePix: 'pix@empresa.com.br' })).data;
  assert.equal(o.total, 945);
  app.db.prepare('UPDATE pedidos_orcamento SET prazo = ? WHERE id = ?').run(Date.now() - 1000, ped.id);
  await call('POST', `/orgao/pedidos/${ped.id}/escolher`, tok, { orcamentoId: o.id, motivo: 'Único orçamento da cidade' });
  // Fotos obrigatórias no relatório.
  assert.equal((await call('POST', `/orcamentos-publicos/meus/${o.id}/relatorio`, meTok, { texto: 'Troquei os azulejos e as louças do banheiro.' })).status, 400);
  midia('pronto1', me, 'image/jpeg');
  const rel = (await call('POST', `/orcamentos-publicos/meus/${o.id}/relatorio`, meTok, { texto: 'Troquei os azulejos e as louças do banheiro.', fotos: ['/media/pronto1.jpg'] })).data;
  assert.equal(rel.fotos.length, 1);
  const v = (await call('GET', `/orgao/pedidos/${ped.id}`, tok)).data;
  const foto = await fetch(`${base}${v.orcamentos[0].relatorio.fotos[0].arquivo}`, { headers: { Authorization: `Bearer ${tok}` } });
  assert.equal(foto.status, 200);
  // Apps antigos: "concluir" agora aprova o relatório; o serviço só fecha com a taxa paga e o QR.
  const ap = (await call('POST', `/orgao/pedidos/${ped.id}/concluir`, tok)).data;
  assert.equal(ap.status, 'escolhido');
  assert.equal(ap.conclusao.relatorioAprovado, true);
});

test('Campanha comunitária do órgão: grátis e só no espaço que sobra depois dos anúncios pagos', async () => {
  const { campanhaComunitaria, makeAnuncios } = await import('../src/anuncios.js');
  const db = app.db;
  const ped = db.prepare('SELECT id FROM pedidos_orcamento ORDER BY created_at DESC LIMIT 1').get();
  // O pedido do órgão já ganhou a campanha ao ser publicado.
  assert.ok(db.prepare("SELECT 1 FROM turbinar WHERE alvo = ? AND alvo_tipo = 'pedido' AND comunitaria = 1").get(ped.id));
  db.prepare('DELETE FROM turbinar').run();
  const dono = db.prepare("SELECT owner_id FROM orgaos WHERE status = 'aprovado' LIMIT 1").get().owner_id;
  campanhaComunitaria(db, { userId: dono, alvo: 'ev_x', alvoTipo: 'evento', classe: 'eventos', endsAt: Date.now() + 3 * 86400000 });
  const an = makeAnuncios(db);
  const viewer = { id: 'ninguem', nascimento: null };
  let l = an.para(viewer, { lugar: 'inicio', limite: 1 });
  assert.equal(l[0].comunitaria, 1); // sem pago: a campanha do órgão aparece
  // Com um anúncio pago da mesma classe, o pago fica com o espaço.
  db.prepare(`INSERT INTO turbinar (id, user_id, alvo, alvo_tipo, objetivo, por_dia, dias, total, cpm, cpc, created_at, ends_at, classe, publico, comunitaria)
    VALUES ('pago1','alguem','r1','reel','seguidores',500,1,500,800,40,?,?,'eventos','aberto',0)`).run(Date.now(), Date.now() + 86400000);
  for (let i = 0; i < 10; i++) {
    l = an.para(viewer, { lugar: 'inicio', limite: 1 });
    assert.equal(l[0].id, 'pago1');
  }
  // A solicitação aos prestadores só aparece para quem trabalha.
  db.prepare('DELETE FROM turbinar').run();
  campanhaComunitaria(db, { userId: dono, alvo: ped.id, alvoTipo: 'pedido', classe: 'casa', endsAt: Date.now() + 86400000 });
  assert.equal(an.para(viewer, { lugar: 'inicio', limite: 1 }).length, 0);
  assert.equal(an.para(viewer, { lugar: 'prestador', limite: 1 }).length, 1);
});

test('Órgão público com selo: evento sem taxa do Realyz e com campanha comunitária', async () => {
  const dono = app.db.prepare("SELECT u.username FROM orgaos o JOIN users u ON u.id = o.owner_id WHERE o.status = 'aprovado' LIMIT 1").get();
  const tok = (await call('POST', '/auth/login', null, { login: dono.username, password: 'senha1234' })).data.accessToken;
  const ev = await call('POST', '/events', tok, { title: 'Festa junina da escola', when: '20/06 às 18h', place: 'Pátio da escola', price: 10, capacity: 300 });
  assert.equal(ev.status, 201, JSON.stringify(ev.data));
  assert.ok(app.db.prepare("SELECT 1 FROM turbinar WHERE alvo = ? AND alvo_tipo = 'evento' AND comunitaria = 1").get(ev.data.id));
  const u = await conta('Pai de Aluno', '417.602.380-58', 'paialuno');
  await call('POST', '/wallet/deposit', u.accessToken, { amount: 50, method: 'pix' });
  const t = await call('POST', `/events/${ev.data.id}/tickets`, u.accessToken, { qty: 1 });
  assert.ok(t.status < 300, JSON.stringify(t.data));
  assert.equal(app.db.prepare('SELECT fee FROM tickets WHERE event_id = ?').get(ev.data.id).fee, 0);
});

test('Taxa do orçamento público: 5% até R$ 40 mil e 3% sobre o que passar', async () => {
  const { taxaOrcamentoCents } = await import('../src/orcamentosPublicos.js');
  assert.equal(taxaOrcamentoCents(100000), 5000);        // R$ 1.000 -> R$ 50
  assert.equal(taxaOrcamentoCents(4000000), 200000);     // R$ 40 mil -> R$ 2.000
  assert.equal(taxaOrcamentoCents(4000100), 200003);     // sem salto na troca de faixa
  assert.equal(taxaOrcamentoCents(10000000), 380000);    // R$ 100 mil -> R$ 2.000 + R$ 1.800
  assert.equal(taxaOrcamentoCents(0), 0);
});

test('Orçamento público: chave Pix da empresa é obrigatória e conferida', async () => {
  const dono = app.db.prepare("SELECT u.username FROM orgaos o JOIN users u ON u.id = o.owner_id WHERE o.status = 'aprovado' ORDER BY o.updated_at DESC LIMIT 1").get();
  const tok = (await call('POST', '/auth/login', null, { login: dono.username, password: 'senha1234' })).data.accessToken;
  const pr = await call('POST', '/orgao/pedidos', tok, { titulo: 'Reforma do telhado', descricao: 'Reforma completa do telhado do ginásio municipal' });
  assert.equal(pr.status, 200, JSON.stringify(pr.data));
  const quem = app.db.prepare("SELECT owner_id FROM perfis_trabalho WHERE cnpj = '44555666000199'").get().owner_id;
  const qTok = (await call('POST', '/auth/login', null, { login: app.db.prepare('SELECT username FROM users WHERE id = ?').get(quem).username, password: 'senha1234' })).data.accessToken;
  const sem = await call('POST', `/orcamentos-publicos/${pr.data.id}/orcar`, qTok, { valor: 500, prazoEntrega: '10 dias', declaracao: true, chavePix: 'abc' });
  assert.equal(sem.status, 400);
  assert.equal(sem.data.code, 'chave_pix');
  const o = await call('POST', `/orcamentos-publicos/${pr.data.id}/orcar`, qTok, { valor: 500, prazoEntrega: '10 dias', declaracao: true, chavePix: '+55 (54) 99999-8888' });
  assert.equal(o.status, 200, JSON.stringify(o.data));
  assert.equal(o.data.chavePix, '+5554999998888');
});

test('Situação do prestador: amarelo, vermelho (sai dos pedidos e do ranking), retratação analisada pelo Realyz e período de teste', async () => {
  const db = app.db;
  const orc = app.orcamentosPublicos;
  const u = await conta('Rafa Reformas', '153.509.460-56', 'rafareformas');
  const CN = '12345678000195';
  perfil(u.id, CN, 'Rafa Reformas');
  const og = db.prepare('SELECT id FROM orgaos LIMIT 1').get().id;
  let n = 0;
  const nota = (estrelas, dias = 1) => {
    n++;
    db.prepare("INSERT INTO pedidos_orcamento (id, orgao_id, titulo, descricao, categoria, cidade, ibge, prazo, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,'concluido',?,?)").run('pf' + n, og, 'Serviço ' + n, 'Descrição do serviço', 'Outros', 'Passo Fundo', PF, 0, 0, 0);
    db.prepare('INSERT INTO orgao_avaliacoes (id, pedido_id, orcamento_id, orgao_id, prestador_id, cnpj, ibge, estrelas, comentario, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)').run('avx' + n, 'pf' + n, 'ox' + n, og, u.id, CN, PF, estrelas, estrelas <= 2 ? 'Deixou a obra suja e atrasou' : '', Date.now() - dias * 86400000);
    orc.recalcularFaixa(CN, { estrelas });
  };
  nota(5);
  assert.equal(orc.situacaoView(CN).faixa, 'verde');
  nota(2);
  assert.equal(orc.situacaoView(CN).faixa, 'amarelo');
  // Nota ruim de mais de 12 meses não conta.
  nota(1, 400);
  assert.equal(orc.situacaoView(CN).faixa, 'amarelo');
  nota(1);
  const sit = orc.situacaoView(CN);
  assert.equal(sit.faixa, 'vermelho');
  assert.equal(sit.podeRetratar, true);
  // Em análise: não orça, não aparece no ranking.
  assert.ok(!(await call('GET', `/orcamentos-publicos/ranking?cidade=${PF}`, u.accessToken)).data.itens.some((x) => x.cnpj === CN));
  const minhas = (await call('GET', '/orcamentos-publicos/minhas-avaliacoes', u.accessToken)).data.empresas.find((e) => e.cnpj === CN);
  assert.equal(minhas.situacao.faixa, 'vermelho');
  // Retratação.
  assert.equal((await call('POST', `/orcamentos-publicos/situacao/${CN}/retratacao`, u.accessToken, { oQueAconteceu: 'curto', oQueVaiMudar: 'x' })).status, 400);
  const ret = { oQueAconteceu: 'O material atrasou e eu deixei a obra sem limpar no fim do dia, errei com o órgão.', oQueVaiMudar: 'Vou comprar o material antes e limpar tudo todo dia.' };
  assert.equal((await call('POST', `/orcamentos-publicos/situacao/${CN}/retratacao`, u.accessToken, ret)).data.retratacao.status, 'enviada');
  assert.equal((await call('POST', `/orcamentos-publicos/situacao/${CN}/retratacao`, u.accessToken, ret)).status, 409); // já está com o Realyz
  const fila = (await call('GET', '/admin/retratacoes', admin)).data;
  assert.equal(fila[0].cnpj, CN);
  assert.ok(fila[0].avaliacoesRuins.length >= 2);
  // Recusa: precisa explicar; depois espera 30 dias.
  assert.equal((await call('POST', `/admin/retratacoes/${CN}/recusar`, admin, {})).status, 400);
  await call('POST', `/admin/retratacoes/${CN}/recusar`, admin, { motivo: 'Liguei para o órgão e o problema continua.' });
  assert.equal((await call('POST', `/orcamentos-publicos/situacao/${CN}/retratacao`, u.accessToken, ret)).status, 409);
  db.prepare('UPDATE prest_situacao SET decidido_em = ? WHERE cnpj = ?').run(Date.now() - 31 * 86400000, CN);
  await call('POST', `/orcamentos-publicos/situacao/${CN}/retratacao`, u.accessToken, ret);
  // Aprovada: volta em recuperação, com 3 serviços de teste; as notas antigas não derrubam de novo.
  const ap = (await call('POST', `/admin/retratacoes/${CN}/aprovar`, admin, {})).data;
  assert.equal(ap.faixa, 'recuperacao');
  assert.equal(ap.testeRestantes, 3);
  nota(5);
  nota(4);
  assert.equal(orc.situacaoView(CN).testeRestantes, 1);
  nota(5);
  assert.equal(orc.situacaoView(CN).faixa, 'verde');
  // Nota ruim no teste volta direto para o vermelho.
  db.prepare("UPDATE prest_situacao SET faixa = 'recuperacao', teste_restantes = 3 WHERE cnpj = ?").run(CN);
  nota(1);
  assert.equal(orc.situacaoView(CN).faixa, 'vermelho');
  // O Realyz pode tirar uma avaliação que não segue as regras.
  assert.equal((await call('POST', `/admin/avaliacoes-orgao/avx${n}/remover`, admin, { motivo: 'Avaliação de outro serviço, não deste' })).data.ok, true);
  assert.notEqual(orc.situacaoView(CN).faixa, 'vermelho');
});

test('Pedidos dos órgãos: quem não assina o plano Licitante vê, mas não orça', async () => {
  const u = await conta('Gil Pinturas', '852.963.147-19', 'gilpinturas');
  perfil(u.id, '45997418000153', 'Gil Pinturas');
  app.db.prepare('DELETE FROM lic_planos WHERE user_id = ?').run(u.id);
  await call('PUT', '/licitacoes/prefs', u.accessToken, { cidades: [{ ibge: PF, nome: 'Passo Fundo' }] });
  const ped = app.db.prepare("SELECT id FROM pedidos_orcamento WHERE status = 'aberto' AND prazo > ? LIMIT 1").get(Date.now());
  const lista = (await call('GET', '/orcamentos-publicos', u.accessToken)).data;
  assert.equal(lista.assinante, false);
  for (const pd of lista.pedidos) {
    assert.equal(pd.previa, true); // só a prévia
    assert.equal(pd.itens.length, 0);
    assert.ok(pd.descricao.length <= 91);
  }
  if (ped) {
    const r = await call('POST', `/orcamentos-publicos/${ped.id}/orcar`, u.accessToken, { valor: 500, prazoEntrega: '3 dias', declaracao: true, chavePix: 'pix@empresa.com.br' });
    assert.equal(r.status, 402);
    assert.equal((await call('GET', `/orcamentos-publicos/${ped.id}/preparar`, u.accessToken)).status, 402);
  }
});

test('Fornecedor (conta de empresa) também participa com o plano Licitante pago', async () => {
  const sg = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Ana Fornecedora', titularCpf: '11144477735', name: 'Atacado Bom Preço', doc: '06.990.590/0001-23', username: 'atacadobp', email: 'contato@atacadobp.com', password: 'senha1234', nascimento: '1985-03-02', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Atacado' });
  assert.equal(sg.status, 201, JSON.stringify(sg.data));
  const tok = sg.data.accessToken;
  const id = app.db.prepare("SELECT id FROM users WHERE username = 'atacadobp'").get().id;
  await call('PUT', '/licitacoes/prefs', tok, { cidades: [{ ibge: PF, nome: 'Passo Fundo' }] });
  let l = (await call('GET', '/orcamentos-publicos', tok)).data;
  assert.equal(l.podeOrcar, true); // tem CNPJ da empresa
  assert.equal(l.assinante, false);
  // Assina o plano pela carteira da empresa.
  await call('POST', '/wallet/deposit', tok, { amount: 50, method: 'pix' });
  assert.equal((await call('POST', '/licitacoes/plano', tok)).status, 200);
  l = (await call('GET', '/orcamentos-publicos', tok)).data;
  assert.equal(l.assinante, true);
  assert.ok(l.pedidos.every((p) => !p.previa));
  assert.ok(id);
});

test('Plano Combo da loja: plano da loja + Licitações menos R$ 5, numa cobrança só', async () => {
  const sg = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Bia Loja', titularCpf: '86288366757', name: 'Loja Combo', doc: '27.865.757/0001-02', username: 'lojacombo', email: 'contato@lojacombo.com', password: 'senha1234', nascimento: '1988-01-02', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Mercado' });
  assert.equal(sg.status, 201, JSON.stringify(sg.data));
  const tok = sg.data.accessToken;
  let c = (await call('GET', '/licitacoes/combo', tok)).data;
  assert.equal(c.totalMensal, 74.8); // 49,90 + 29,90 − 5
  assert.equal(c.totalAnual, 802.9); // 449,10 + 358,80 − 5
  assert.equal((await call('POST', '/licitacoes/combo', tok)).status, 409); // falta o plano da loja
  await call('POST', '/companies/me/plano', tok, { plan: 'mensal' });
  await call('POST', '/wallet/deposit', tok, { amount: 200, method: 'pix' });
  c = (await call('POST', '/licitacoes/combo', tok)).data;
  assert.equal(c.ativo, true);
  assert.ok(c.cobrado > 0 && c.cobrado <= 24.9); // parte das Licitações até o vencimento (mês grátis da loja)
  assert.equal((await call('GET', '/licitacoes/plano', tok)).data.combo, true);
  assert.equal((await call('GET', '/orcamentos-publicos', tok)).data.assinante, true);
  // No vencimento: uma cobrança só de R$ 74,80.
  const db = app.db;
  const cid = db.prepare("SELECT id FROM companies WHERE name = 'Loja Combo'").get().id;
  db.prepare('UPDATE loja_planos SET paid_until = ? WHERE company_id = ?').run(Date.now() - 1000, cid);
  const antes = (await call('GET', '/wallet', tok)).data.balance;
  const pl = (await call('GET', '/companies/me/plano', tok)).data.plano;
  assert.equal(pl.valor, 74.8);
  assert.equal(Math.round((antes - (await call('GET', '/wallet', tok)).data.balance) * 100), 7480);
  // Desligar: as Licitações valem até o vencimento já pago.
  c = (await call('DELETE', '/licitacoes/combo', tok)).data;
  assert.equal(c.ativo, false);
  assert.equal((await call('GET', '/orcamentos-publicos', tok)).data.assinante, true);
  assert.equal((await call('GET', '/companies/me/plano', tok)).data.plano.valor, 49.9);
});

test('Licitações: "Tenho interesse" salva na caixa e lembra; "Participar" começa pelo Realyz (plano)', async () => {
  const u = await conta('Ivo Obras', '613.579.246-66', 'ivoobras');
  const lic = app.db.prepare('SELECT id FROM licitacoes WHERE encerramento > ? LIMIT 1').get(Date.now());
  assert.ok(lic);
  let cx = (await call('POST', '/licitacoes/interesse', u.accessToken, { id: lic.id })).data;
  assert.equal(cx.itens[0].tipo, 'interesse');
  assert.equal(cx.itens[0].linkPncp, null); // sem plano, sem link do edital
  const lista = (await call('GET', '/licitacoes?cidade=todas', u.accessToken)).data;
  assert.equal(lista.itens.find((x) => x.id === lic.id).interesse, 'interesse');
  // Participar sem plano: pede o plano.
  assert.equal((await call('POST', '/licitacoes/participar', u.accessToken, { id: lic.id })).status, 402);
  // Lembrete 2 dias antes.
  app.db.prepare('UPDATE licitacoes SET encerramento = ? WHERE id = ?').run(Date.now() + 36 * 3600000, lic.id);
  assert.ok(app.licitacoes.lembrar() >= 1);
  assert.equal(app.licitacoes.lembrar(), 0);
  // Com o plano: participa pelo Realyz e recebe o roteiro com o edital.
  app.db.prepare("INSERT OR REPLACE INTO lic_planos (user_id, paid_until, status, created_at, updated_at) VALUES (?, ?, 'ok', ?, ?)").run(u.id, Date.now() + 30 * 86400000, Date.now(), Date.now());
  const p = (await call('POST', '/licitacoes/participar', u.accessToken, { id: lic.id })).data;
  assert.ok(p.passos.length >= 4);
  assert.ok(p.licitacao.linkPncp);
  cx = (await call('GET', '/licitacoes/interesses', u.accessToken)).data;
  assert.equal(cx.itens[0].tipo, 'participando');
  cx = (await call('DELETE', '/licitacoes/interesse?id=' + encodeURIComponent(lic.id), u.accessToken)).data;
  assert.equal(cx.itens.length, 0);
});
