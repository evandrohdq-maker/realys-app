// Rotas de Licitações (PNCP), pedidos de orçamento de órgãos públicos e Bling (dropshipping).
import { existsSync, statSync, createReadStream } from 'node:fs';
import { join } from 'node:path';
import { fail } from '../http.js';
import { makeLicitacoes, DOCUMENTOS_BASICOS } from '../licitacoes.js';
import { makeOrcamentosPublicos, CATEGORIAS_ORCAMENTO, TAXA_ORCAMENTO_PCT, TIPOS_DOC, PORTES } from '../orcamentosPublicos.js';
import { makeBling } from '../bling.js';
import { makeMeiTeto } from '../meiTeto.js';

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export default function licitacoesRoutes(r, deps) {
  const { db, cfg, wallet, hub, fiscal, cipher } = deps;
  const lic = deps.licitacoes || (deps.licitacoes = makeLicitacoes({ db, cfg, wallet, hub, fiscal, buscar: cfg.buscarPncp }));
  const orc = deps.orcamentosPublicos || (deps.orcamentosPublicos = makeOrcamentosPublicos({ db, cfg, wallet, hub, fiscal, notaPrestador: deps.notaPrestador, rede: deps.rede, temPlano: lic.temPlano }));
  const bling = deps.bling || (deps.bling = makeBling({ db, cfg, cipher, hub, http: cfg.blingHttp }));
  // Aviso do teto do MEI só para quem trabalha (indica um contador do Realyz).
  const meiTeto = deps.meiTeto || (deps.meiTeto = makeMeiTeto({ db, fiscal, hub }));

  // ── Licitações do PNCP ──
  r.get('/licitacoes', ({ user, query }) => lic.listar(user.id, { cidade: query && query.cidade, q: query && query.q, limite: query && query.limite }));
  r.get('/licitacoes/cidades', ({ query }) => lic.cidades((query && query.uf) || 'RS'));
  r.get('/licitacoes/documentos', () => DOCUMENTOS_BASICOS);
  r.get('/licitacoes/prefs', ({ user }) => ({ prefs: lic.prefs(user.id), plano: lic.planoView(user.id) }));
  r.put('/licitacoes/prefs', ({ user, body }) => lic.salvarPrefs(user.id, body || {}));
  r.get('/licitacoes/plano', ({ user }) => lic.planoView(user.id));
  // Plano Combo (loja + Licitações num plano só, R$ 5 mais barato por cobrança). Só para quem tem loja.
  const minhaLoja = (user) => {
    const c = db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(user.id);
    if (!c) fail(404, 'O Plano Combo é para lojas e distribuidores com o plano da loja.');
    return c;
  };
  r.get('/licitacoes/combo', ({ user }) => deps.lojaPlano.comboView(minhaLoja(user)));
  r.post('/licitacoes/combo', ({ user }) => deps.lojaPlano.ativarCombo(minhaLoja(user)));
  r.delete('/licitacoes/combo', ({ user }) => deps.lojaPlano.desativarCombo(minhaLoja(user)));
  r.post('/licitacoes/plano', ({ user }) => lic.assinar(user.id));
  r.delete('/licitacoes/plano', ({ user }) => lic.cancelar(user.id));
  r.get('/licitacoes/item/:id', ({ params }) => lic.detalhe(params.id));
  // Caixa de interesses e lembretes (o id vai no corpo/consulta: o número do PNCP tem "/").
  r.get('/licitacoes/interesses', ({ user }) => lic.interesses(user.id));
  r.post('/licitacoes/interesse', ({ user, body }) => lic.interessar(user.id, body && body.id));
  r.delete('/licitacoes/interesse', ({ user, query }) => lic.desinteressar(user.id, query && query.id));
  r.post('/licitacoes/participar', ({ user, body }) => lic.participar(user.id, body && body.id));
  r.post('/admin/licitacoes/atualizar', () => lic.atualizar(), { auth: 'admin' });

  // ── Órgão público ──
  r.get('/orgao', ({ user }) => ({ orgao: orc.orgaoDe(user.id), categorias: CATEGORIAS_ORCAMENTO, taxaPct: TAXA_ORCAMENTO_PCT, tiposDocumento: Object.entries(TIPOS_DOC).map(([tipo, t]) => ({ tipo, nome: t.nome })), portes: Object.entries(PORTES).map(([porte, nome]) => ({ porte, nome })) }));
  r.post('/orgao', ({ user, body }) => orc.cadastrarOrgao(user, body || {}));
  r.put('/orgao/perfil', ({ user, body }) => orc.salvarPerfil(user, body || {}));
  r.post('/orgao/vitrine', ({ user, body }) => orc.addVitrine(user, body || {}));
  r.delete('/orgao/vitrine/:item', ({ user, params }) => orc.tirarVitrine(user, params.item));
  r.get('/orgaos/:id', ({ params }) => orc.perfilPublico(params.id));
  r.get('/orgao/licitacao', ({ user, query }) => orc.buscarLicitacao(user, query.numero));
  r.get('/orgao/pedidos', ({ user }) => orc.meusPedidos(user));
  r.post('/orgao/pedidos', ({ user, body }) => orc.criarPedido(user, body || {}));
  r.get('/orgao/pedidos/:id', ({ user, params }) => orc.verPedidoDono(user, params.id));
  r.post('/orgao/pedidos/:id/escolher', ({ user, params, body }) => orc.escolher(user, params.id, body || {}));
  // Conclusão: o órgão aprova o relatório; depois que o prestador paga a taxa, o órgão gera o QR de conclusão.
  r.post('/orgao/pedidos/:id/aprovar-relatorio', ({ user, params }) => orc.aprovarRelatorio(user, params.id));
  r.post('/orgao/pedidos/:id/concluir', ({ user, params }) => orc.aprovarRelatorio(user, params.id)); // apps antigos
  r.post('/orgao/pedidos/:id/avaliar', ({ user, params, body }) => orc.avaliar(user, params.id, body || {}));
  // Ranking: a cidade pedida, ou a primeira cidade que a pessoa acompanha em Licitações.
  r.get('/orcamentos-publicos/ranking', ({ user, query }) => {
    let ibge = query && query.cidade;
    if (!ibge && user) {
      const pr = db.prepare('SELECT cidades FROM lic_prefs WHERE user_id = ?').get(user.id);
      const c = pr ? JSON.parse(pr.cidades)[0] : null;
      ibge = c ? c.ibge : null;
    }
    return { itens: orc.ranking({ ibge, limite: query && query.limite }) };
  });
  r.get('/orcamentos-publicos/empresa/:cnpj/avaliacoes', ({ params }) => orc.avaliacoesDe(String(params.cnpj).replace(/\D/g, '').slice(0, 14)));
  r.post('/orcamentos-publicos/situacao/:cnpj/retratacao', ({ user, params, body }) => orc.retratar(user, params.cnpj, body || {}));
  r.get('/orcamentos-publicos/minhas-avaliacoes', ({ user }) => ({ empresas: orc.minhasAvaliacoes(user) }));
  r.post('/orcamentos-publicos/avaliacoes/:id/responder', ({ user, params, body }) => ({ empresas: orc.responderAvaliacao(user, params.id, body || {}) }));
  r.post('/orgao/pedidos/:id/qr', ({ user, params }) => orc.gerarQr(user, params.id));
  r.post('/orgao/pedidos/:id/cancelar', ({ user, params }) => orc.cancelarPedido(user, params.id));
  r.get('/orgao/pedidos/:id/consolidacao', ({ user, params }) => orc.consolidacao(user, params.id));
  // Documento de uma empresa, para o órgão (só depois do prazo).
  const enviarArquivo = (res, a) => {
    const file = join(cfg.dataDir, 'media', a.mediaId);
    if (!existsSync(file)) fail(404, 'Arquivo não encontrado.');
    res.writeHead(200, { 'Content-Type': a.mime, 'Content-Length': statSync(file).size, 'Content-Disposition': `attachment; filename="${a.nome}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    createReadStream(file).pipe(res);
  };
  r.get('/orgao/pedidos/:id/orcamentos/:oid/fotos/:mid', ({ user, params, res }) => enviarArquivo(res, orc.fotoDoRelatorio(user, params.id, params.oid, params.mid)));
  r.get('/orgao/pedidos/:id/orcamentos/:oid/documentos/:tipo', ({ user, params, res }) => enviarArquivo(res, orc.arquivoParaOrgao(user, params.id, params.oid, params.tipo)));
  // Conferência pública do PDF da pesquisa de preços (QR Code do PDF).
  r.get('/v/orc/:codigo', ({ params, res }) => {
    const c = orc.conferir(params.codigo);
    const dt = (t) => (t ? new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '');
    const corpo = !c
      ? '<p>⚠️ Código não encontrado. Confira se digitou certo.</p>'
      : `<p>${c.confere ? '✅ Confere: os orçamentos e documentos são os mesmos registrados no Realyz.' : '⚠️ Não confere: algo mudou depois do registro. Fale com o Realyz.'}</p>
<h2>${esc(c.titulo)}</h2><p class="m">${esc(c.orgao && c.orgao.nome)} · CNPJ ${esc(c.orgao && c.orgao.cnpj)} · publicado em ${dt(c.publicadoEm)} · prazo ${dt(c.prazo)}</p>
${c.orcamentos.map((o) => `<div class="o"><b>${esc(o.empresa)}</b> · CNPJ ${esc(o.cnpj)}${o.escolhido ? ' · <b>ESCOLHIDO</b>' : ''}<br>Total R$ ${o.total.toFixed(2).replace('.', ',')} · enviado em ${dt(o.enviadoEm)}<br><span class="m">${o.documentos.map((d) => `${esc(d.nome)}${d.validade ? ` (válida até ${esc(d.validade.split('-').reverse().join('/'))})` : ''}${d.codigo ? ` · código ${esc(d.codigo)}` : ''}`).join('<br>')}</span></div>`).join('')}`;
    const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Realyz · conferência</title>
<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:28px 18px;color:#1b1b1f;background:#fbf8f1}h1{color:#b07a0c}h2{font-size:18px}.m{color:#7a7468;font-size:13px}.o{background:#fff;border-radius:12px;padding:12px;margin:10px 0}</style>
<body><h1>Realyz · conferência da pesquisa de preços</h1>${corpo}<p class="m">Realyz · Pessoas reais. Negócios reais.</p></body></html>`;
    res.writeHead(c ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    res.end(html);
  }, { auth: false });
  r.get('/admin/orgaos', () => orc.pendentesAdmin(), { auth: 'admin' });
  r.get('/admin/retratacoes', () => orc.retratacoesAdmin(), { auth: 'admin' });
  r.post('/admin/retratacoes/:cnpj/aprovar', ({ params, body }) => orc.decidirRetratacao(params.cnpj, true, body && body.motivo), { auth: 'admin' });
  r.post('/admin/retratacoes/:cnpj/recusar', ({ params, body }) => orc.decidirRetratacao(params.cnpj, false, body && body.motivo), { auth: 'admin' });
  r.post('/admin/avaliacoes-orgao/:id/remover', ({ params, body }) => orc.removerAvaliacao(params.id, body && body.motivo), { auth: 'admin' });
  r.post('/admin/orgaos/:id/aprovar', ({ params }) => orc.decidirOrgao(params.id, true), { auth: 'admin' });
  r.post('/admin/orgaos/:id/recusar', ({ params }) => orc.decidirOrgao(params.id, false), { auth: 'admin' });

  // ── Quem orça (prestador, fornecedor, loja) ──
  r.get('/orcamentos-publicos', ({ user, query }) => orc.abertos(user, { cidade: query && query.cidade }));
  r.get('/orcamentos-publicos/simular', ({ query }) => orc.simular(query && query.valor, query && query.frete));
  r.post('/orcamentos-publicos/:id/orcar', ({ user, params, body }) => orc.enviarOrcamento(user, params.id, body || {}));
  r.get('/orcamentos-publicos/meus', ({ user }) => orc.meusOrcamentos(user));
  r.get('/orcamentos-publicos/:id/anexos/:mid', ({ user, params, res }) => enviarArquivo(res, orc.anexoDoPedido(user, params.id, params.mid)));
  r.get('/orcamentos-publicos/compras', ({ user }) => orc.minhasCompras(user));
  r.post('/orcamentos-publicos/meus/:id/pagar-taxa', ({ user, params }) => orc.pagarTaxa(user, params.id));
  r.post('/orcamentos-publicos/meus/:id/concluir', ({ user, params, body }) => orc.concluirPorQr(user, params.id, body && body.token));
  r.post('/orcamentos-publicos/pedido/:id/concluir', ({ user, params, body }) => orc.concluirPorLink(user, params.id, body && body.token));
  r.post('/orcamentos-publicos/meus/:id/relatorio', ({ user, params, body }) => orc.enviarRelatorio(user, params.id, body || {}));
  r.get('/orcamentos-publicos/:id/preparar', ({ user, params }) => orc.preparar(user, params.id));
  // Pasta de documentos (certidões, cartão CNPJ...).
  r.get('/trabalho/documentos', ({ user }) => orc.meusDocs(user));
  r.put('/trabalho/documentos/:tipo', ({ user, params, body }) => orc.salvarDoc(user, params.tipo, body || {}));
  r.delete('/trabalho/documentos/:tipo', ({ user, params }) => orc.apagarDoc(user, params.tipo));
  r.get('/trabalho/documentos/:tipo/arquivo', ({ user, params, res }) => enviarArquivo(res, orc.arquivoMeu(user, params.tipo)));
  r.post('/orcamentos-publicos/meus/:id/nota', ({ user, params, body }) => orc.emitirNota(user, params.id, body || {}));

  // ── Bling (loja) ──
  const empresa = (user) => {
    const c = db.prepare('SELECT id FROM companies WHERE owner_id = ?').get(user.id);
    if (!c) fail(403, 'Só contas de empresa ligam o Bling.');
    return c.id;
  };
  r.get('/empresa/bling', ({ user }) => bling.status(empresa(user)));
  r.post('/empresa/bling/ligar', ({ user }) => bling.linkAutorizar(empresa(user)));
  r.post('/empresa/bling/importar', ({ user }) => bling.importar(empresa(user)));
  r.put('/empresa/bling/margem', ({ user, body }) => bling.margem(empresa(user), body && body.margem));
  r.put('/empresa/bling/escolher', ({ user, body }) => bling.escolher(empresa(user), !!(body && body.escolher)));
  r.get('/empresa/bling/produtos', ({ user, query }) => bling.catalogo(empresa(user), query || {}));
  r.post('/empresa/bling/mostrar', ({ user, body }) => bling.mostrar(empresa(user), body && body.ids, !!(body && body.mostrar)));
  r.delete('/empresa/bling', ({ user }) => bling.desligar(empresa(user)));
  r.get('/bling/retorno', async ({ query, res }) => {
    const out = await bling.retorno({ code: query && query.code, state: query && query.state });
    const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Realyz · Bling</title>
<style>body{font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:40px 18px;color:#1b1b1f;background:#fbf8f1;text-align:center}h1{color:#b07a0c}p{font-size:17px;line-height:1.5}</style>
<body><h1>Realyz</h1><p>${out.ok ? '✅' : '⚠️'} ${esc(out.msg)}</p></body></html>`;
    res.writeHead(out.ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    res.end(html);
  }, { auth: false });

  if (process.env.NODE_ENV !== 'test' && !process.env.NODE_TEST_CONTEXT) {
    lic.start();
    bling.start();
    meiTeto.start();
    const t = setInterval(() => orc.cobrarPendentes(), 6 * 3600000);
    t.unref?.();
  }
}
