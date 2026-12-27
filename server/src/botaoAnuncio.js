// Botão da propaganda (Reels, posts e registros): "Comprar agora", "Saiba mais" ou "Fale conosco".
// - Tudo acontece dentro do Realyz, então a venda que nasce na propaganda cobra a comissão normal do pedido.
// - "Fale conosco" só existe se a loja tiver um VENDEDOR: funcionário cadastrado no Realyz, que aceitou o convite,
//   está ativo, pode atender e tem o setor de vendas. Tirou o vendedor, o botão some sozinho (confere a cada leitura).
// - O preço mostrado é sempre o de agora, do cadastro do produto, nunca o que veio do aparelho.
import { now, toReais } from './http.js';

const DIA = 86400000;
const TIPOS = ['comprar', 'saiba', 'atendente', 'loja', 'pagina', 'musica'];
const ROTULO = { comprar: 'Comprar agora', saiba: 'Saiba mais', atendente: 'Fale conosco', loja: 'Ver loja', pagina: 'Ver página', musica: 'Comprar a música' };
const limpo = (v) => String(v || '').replace(/^srv_/, '').slice(0, 80);
const txt = (v, n) => (v == null ? null : String(v).slice(0, n));

export function makeBotaoAnuncio({ db, promocoes }) {
  const empresaDe = (userId) => db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(userId);
  const produtoDe = (id, companyId) => db.prepare('SELECT * FROM products WHERE id = ? AND company_id = ? AND active = 1').get(limpo(id), companyId);
  // Vendedores de verdade desta loja (o setor é escrito pela empresa: Vendas, Vendedor, Vendedora, Comercial...).
  const vendedores = (companyId) =>
    db.prepare("SELECT s.*, u.name AS nome FROM company_staff s JOIN users u ON u.id = s.user_id WHERE s.company_id = ? AND s.status = 'ativo' AND u.status = 'ativo'").all(companyId)
      .filter((s) => /vend|comercial|revend/i.test(s.setor || '') && JSON.parse(s.perms || '{}').atender);
  const temVendedor = (companyId) => vendedores(companyId).length > 0;

  // O que o aplicativo mandou → o que fica guardado (texto) ou null. Lança { erro } quando a loja pediu algo que não pode.
  function guardar(c, user) {
    if (!c || typeof c !== 'object' || !TIPOS.includes(c.tipo)) return null;
    const e = user && user.kind === 'empresa' ? empresaDe(user.id) : null;
    if (e && ['comprar', 'saiba', 'atendente', 'loja'].includes(c.tipo)) {
      const p = c.produtoId ? produtoDe(c.produtoId, e.id) : null;
      const tipo = c.tipo === 'comprar' && !p ? 'loja' : c.tipo; // produto que não é da loja (ou saiu da venda): o botão abre a loja
      if (c.tipo === 'atendente' && !temVendedor(e.id)) return { erro: 'Para usar o "Fale conosco", cadastre um vendedor em Equipe e espere ele aceitar o convite.' };
      return JSON.stringify({ tipo, lojaId: 'srv_' + e.id, produtoId: p ? 'srv_' + p.id : null, nome: p ? p.name : e.name, preco: p ? toReais(p.price) : null, foto: p ? p.photo || null : null });
    }
    if (c.tipo === 'saiba' || c.tipo === 'atendente') return null; // só empresa
    const o = { tipo: c.tipo, nome: txt(c.nome, 120) };
    const preco = Number(c.preco) >= 0 && c.preco != null ? Math.round(Number(c.preco) * 100) / 100 : null;
    if (c.tipo === 'comprar') Object.assign(o, { produtoId: txt(c.produtoId, 80), lojaId: txt(c.lojaId, 80), preco, foto: txt(c.foto, 300) });
    if (c.tipo === 'loja') o.lojaId = txt(c.lojaId, 80);
    if (c.tipo === 'pagina') Object.assign(o, { paginaId: txt(c.paginaId, 80), srv: !!c.srv });
    if (c.tipo === 'musica') Object.assign(o, { trackId: txt(c.trackId, 80), artistaId: txt(c.artistaId, 80), artista: txt(c.artista, 120), preco });
    if (!o.produtoId && !o.lojaId && !o.paginaId && !o.trackId) return null;
    return JSON.stringify(o);
  }

  // O guardado → o que aparece agora.
  function mostrar(json, autorId) {
    let c;
    try {
      c = json ? JSON.parse(json) : null;
    } catch (e) {
      c = null;
    }
    if (!c) return null;
    const e = empresaDe(autorId);
    if (e && limpo(c.lojaId) === e.id) {
      const p = c.produtoId ? produtoDe(c.produtoId, e.id) : null;
      const vend = temVendedor(e.id);
      if (c.produtoId && !p) c = { ...c, produtoId: null, preco: null, foto: null, nome: e.name }; // saiu da venda
      if (p) {
        const a = promocoes ? promocoes.aplicar({ ...p, company_name: e.name }) : p;
        c = { ...c, nome: p.name, preco: toReais(a.price), precoNormal: a.promo ? toReais(p.price) : null, foto: p.photo || null };
      }
      if ((c.tipo === 'comprar' && !c.produtoId) || (c.tipo === 'atendente' && !vend)) c = { ...c, tipo: c.produtoId ? 'saiba' : 'loja' };
      c = { ...c, faleConosco: vend, contatoId: vend ? autorId : null, loja: e.name };
    }
    return { ...c, rotulo: ROTULO[c.tipo] || 'Saiba mais' };
  }

  // Toque no botão: fica guardado para saber quais propagandas vendem.
  function toque(user, { tipo, alvo, acao }) {
    const tab = tipo === 'reel' ? 'reels' : 'posts';
    const x = db.prepare(`SELECT author_id, cta FROM ${tab} WHERE id = ? AND removed = 0`).get(limpo(alvo));
    if (!x || !x.cta || x.author_id === user.id) return false;
    const e = empresaDe(x.author_id);
    if (!e) return false;
    db.prepare('INSERT INTO anuncio_toques (user_id, company_id, tipo, alvo, acao, em) VALUES (?,?,?,?,?,?)').run(user.id, e.id, tipo === 'reel' ? 'reel' : 'post', limpo(alvo), ['comprar', 'saiba', 'atendente', 'loja'].includes(acao) ? acao : 'saiba', now());
    return true;
  }
  // Pedido pago: veio de uma propaganda em que esta pessoa tocou nos últimos 7 dias? Vale a última.
  function creditar(orderId, buyerId, companyId) {
    const t = db.prepare('SELECT tipo, alvo FROM anuncio_toques WHERE user_id = ? AND company_id = ? AND em > ? ORDER BY em DESC LIMIT 1').get(buyerId, companyId, now() - 7 * DIA);
    if (t) db.prepare('UPDATE orders SET anuncio = ? WHERE id = ?').run(`${t.tipo}:${t.alvo}`, orderId);
  }
  // Resultado de cada propaganda da loja.
  function resultados(company) {
    const l = [
      ...db.prepare("SELECT id, titulo AS texto, poster AS capa, video AS media, views, created_at, cta FROM reels WHERE author_id = ? AND removed = 0 AND cta IS NOT NULL ORDER BY created_at DESC LIMIT 60").all(company.owner_id).map((x) => ({ ...x, tipo: 'reel' })),
      ...db.prepare("SELECT id, text AS texto, media AS capa, media, NULL AS views, created_at, cta, kind FROM posts WHERE author_id = ? AND removed = 0 AND cta IS NOT NULL ORDER BY created_at DESC LIMIT 60").all(company.owner_id).map((x) => ({ ...x, tipo: 'post' })),
    ].sort((a, b) => b.created_at - a.created_at).slice(0, 60);
    return l.map((x) => {
      const t = Object.fromEntries(db.prepare('SELECT acao, COUNT(DISTINCT user_id) AS n FROM anuncio_toques WHERE tipo = ? AND alvo = ? GROUP BY acao').all(x.tipo, x.id).map((r) => [r.acao, r.n]));
      const v = db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS s FROM orders WHERE anuncio = ? AND company_id = ? AND status != 'Cancelado'").get(`${x.tipo}:${x.id}`, company.id);
      return { id: x.id, tipo: x.kind === 'story' ? 'registro' : x.tipo, texto: x.texto || '', capa: x.capa, criadoEm: x.created_at, vistos: x.views, toques: Object.values(t).reduce((a, n) => a + n, 0), conversas: t.atendente || 0, pedidos: v.n, vendas: toReais(v.s) };
    });
  }
  // Ficha do produto para mandar na conversa.
  function cartaoProduto(user, id) {
    const e = empresaDe(user.id);
    const p = e && produtoDe(id, e.id);
    if (!p) return null;
    const a = promocoes ? promocoes.aplicar({ ...p, company_name: e.name }) : p;
    return { tipo: 'produto', produtoId: 'srv_' + p.id, lojaId: 'srv_' + e.id, loja: e.name, nome: p.name, preco: toReais(a.price), precoNormal: a.promo ? toReais(p.price) : null, foto: p.photo || null, descricao: String(p.description || '').slice(0, 300) };
  }
  return { cartaoProduto, guardar, mostrar, toque, creditar, resultados, temVendedor, vendedores, empresaDe };
}
