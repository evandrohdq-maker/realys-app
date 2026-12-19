// Rotas de Licitações (PNCP), pedidos de orçamento de órgãos públicos e Bling (dropshipping).
import { fail } from '../http.js';
import { makeLicitacoes, DOCUMENTOS_BASICOS } from '../licitacoes.js';
import { makeOrcamentosPublicos, CATEGORIAS_ORCAMENTO, TAXA_ORCAMENTO_PCT } from '../orcamentosPublicos.js';
import { makeBling } from '../bling.js';
import { makeMeiTeto } from '../meiTeto.js';

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export default function licitacoesRoutes(r, deps) {
  const { db, cfg, wallet, hub, fiscal, cipher } = deps;
  const lic = deps.licitacoes || (deps.licitacoes = makeLicitacoes({ db, cfg, wallet, hub, fiscal, buscar: cfg.buscarPncp }));
  const orc = deps.orcamentosPublicos || (deps.orcamentosPublicos = makeOrcamentosPublicos({ db, cfg, wallet, hub, fiscal, notaPrestador: deps.notaPrestador }));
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
  r.post('/licitacoes/plano', ({ user }) => lic.assinar(user.id));
  r.delete('/licitacoes/plano', ({ user }) => lic.cancelar(user.id));
  r.get('/licitacoes/item/:id', ({ params }) => lic.detalhe(params.id));
  r.post('/admin/licitacoes/atualizar', () => lic.atualizar(), { auth: 'admin' });

  // ── Órgão público ──
  r.get('/orgao', ({ user }) => ({ orgao: orc.orgaoDe(user.id), categorias: CATEGORIAS_ORCAMENTO, taxaPct: TAXA_ORCAMENTO_PCT }));
  r.post('/orgao', ({ user, body }) => orc.cadastrarOrgao(user, body || {}));
  r.get('/orgao/pedidos', ({ user }) => orc.meusPedidos(user));
  r.post('/orgao/pedidos', ({ user, body }) => orc.criarPedido(user, body || {}));
  r.get('/orgao/pedidos/:id', ({ user, params }) => orc.verPedidoDono(user, params.id));
  r.post('/orgao/pedidos/:id/escolher', ({ user, params, body }) => orc.escolher(user, params.id, body || {}));
  r.post('/orgao/pedidos/:id/concluir', ({ user, params }) => orc.concluir(user, params.id));
  r.post('/orgao/pedidos/:id/cancelar', ({ user, params }) => orc.cancelarPedido(user, params.id));
  r.get('/orgao/pedidos/:id/consolidacao', ({ user, params }) => orc.consolidacao(user, params.id));
  r.get('/admin/orgaos', () => orc.pendentesAdmin(), { auth: 'admin' });
  r.post('/admin/orgaos/:id/aprovar', ({ params }) => orc.decidirOrgao(params.id, true), { auth: 'admin' });
  r.post('/admin/orgaos/:id/recusar', ({ params }) => orc.decidirOrgao(params.id, false), { auth: 'admin' });

  // ── Quem orça (prestador, fornecedor, loja) ──
  r.get('/orcamentos-publicos', ({ user, query }) => orc.abertos(user, { cidade: query && query.cidade }));
  r.get('/orcamentos-publicos/simular', ({ query }) => orc.simular(query && query.valor, query && query.frete));
  r.post('/orcamentos-publicos/:id/orcar', ({ user, params, body }) => orc.enviarOrcamento(user, params.id, body || {}));
  r.get('/orcamentos-publicos/meus', ({ user }) => orc.meusOrcamentos(user));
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
