// Realyz Cursos: vitrine (Livraria Realyz + cursos dos criadores), compra com garantia de 7 dias,
// leitura dos livros, área do criador e aprovação pelo administrador.
// Regras: docs "Realyz Cursos: fluxo, regras e taxas". Taxas: src/cursosTaxas.js.
import { fail, newId, now, str, money, toReais } from '../http.js';
import { tx } from '../db.js';
import { moderateText } from '../moderacaoTexto.js';
import { exigirParceiroDeTeste } from '../teste.js';
import { TAXAS_CURSOS as T, taxaCurso, tarifaMeio, tabelaPublica } from '../cursosTaxas.js';
import { TIPOS_CURSO, CATEGORIAS_CURSO } from '../cursos.js';

const DIA = 86400000;
// Promessa de resultado garantido não entra (regra dos anúncios e cursos).
const PROMESSA = /(garant\w*\s+(de\s+)?(resultado|emagrec\w*|lucro|renda|aprova\w*))|((perca|perder|emagre\w*|elimine)\s+\d+\s*(kg|quilos))|(fique\s+rico)|(renda\s+garantida)|(dinheiro\s+f[aá]cil)|(cura\s+(garantida|definitiva))/i;
const MIDIA = /^\/media\/[\w.-]+$/;

export default function cursosRoutes(r, { db, cfg, wallet, hub, cursos }) {
  const A = { auth: 'admin' };
  const json = (v) => { try { return JSON.parse(v || '[]'); } catch { return []; } };
  const nomeCriador = (c) => (c.criador_id === 'realys' ? 'Realyz' : (db.prepare('SELECT name FROM users WHERE id = ?').get(c.criador_id) || {}).name || '');

  const view = (c, { completo = false } = {}) => ({
    id: c.id, tipo: c.tipo, categoria: c.categoria, titulo: c.titulo, autor: c.autor, criador: nomeCriador(c),
    descricao: c.descricao, preco: toReais(c.preco), capa: c.capa, cor: c.cor, ano: c.ano || null,
    livraria: !!c.livraria, exemplo: !!c.exemplo, licenca: c.licenca || null, formacao: c.formacao || null,
    // Livro ainda sendo preparado no servidor: aparece, mas não vende ainda.
    disponivel: c.status === 'publicado' && !c.exemplo && (!c.livraria || !!c.texto_ok),
    paginas: c.paginas || 0, vendas: c.vendas,
    aulas: json(c.aulas).map((a) => ({ titulo: a.titulo, minutos: a.minutos || null, ...(completo ? { url: a.url || null } : {}) })),
    arquivos: json(c.arquivos).map((a) => ({ nome: a.nome, ...(completo ? { url: a.url } : {}) })),
    status: c.status, motivo: c.motivo || null, createdAt: c.created_at,
  });
  const achar = (id) => {
    const c = db.prepare('SELECT * FROM cursos WHERE id = ?').get(String(id));
    if (!c) fail(404, 'Curso não encontrado.');
    return c;
  };
  const temAcesso = (c, user, roles = []) =>
    !!user && (c.criador_id === user.id || roles.includes('admin') ||
      !!db.prepare("SELECT 1 FROM cursos_compras WHERE curso_id = ? AND aluno_id = ? AND status IN ('retida','liberada')").get(c.id, user.id));
  const faturamento12m = (criadorId) =>
    db.prepare("SELECT COALESCE(SUM(preco),0) v FROM cursos_compras WHERE criador_id = ? AND status != 'reembolsada' AND created_at > ?").get(criadorId, now() - 365 * DIA).v;
  const texto = (v, nome, max, optional = true) => {
    const t = str(v, nome, { optional, max }) || null;
    if (t) {
      const m = moderateText(t, 'publico');
      if (!m.ok) fail(422, m.why, m.kind);
      if (PROMESSA.test(t)) fail(422, 'Não é permitido prometer resultado garantido (ex.: "perca 10 kg em 7 dias", "fique rico"). Descreva o que o aluno vai aprender.', 'promessa');
    }
    return t;
  };

  // ---------- Vitrine (aberta) ----------
  r.get('/cursos/taxas', () => tabelaPublica(), { auth: false });

  r.get('/cursos', ({ query }) => {
    const liv = query.livraria === '1' ? 1 : query.livraria === '0' ? 0 : null;
    const cat = query.categoria ? String(query.categoria) : null;
    const q = query.q ? `%${String(query.q).slice(0, 60)}%` : null;
    const where = ["status = 'publicado'"];
    const args = [];
    if (liv !== null) (where.push('livraria = ?'), args.push(liv));
    if (cat) (where.push('categoria = ?'), args.push(cat));
    if (q) (where.push('(titulo LIKE ? OR autor LIKE ? OR descricao LIKE ?)'), args.push(q, q, q));
    // Cursos reais primeiro, exemplos no fim.
    return db.prepare(`SELECT * FROM cursos WHERE ${where.join(' AND ')} ORDER BY exemplo ASC, vendas DESC, created_at DESC LIMIT 200`).all(...args).map((c) => view(c));
  }, { auth: false });

  // ---------- Aluno ----------
  r.get('/cursos/minhas-compras', ({ user }) => {
    cursos.liberarVencidas();
    return db.prepare('SELECT * FROM cursos_compras WHERE aluno_id = ? ORDER BY created_at DESC').all(user.id).map((p) => {
      const c = db.prepare('SELECT * FROM cursos WHERE id = ?').get(p.curso_id);
      return {
        id: p.id, curso: c ? view(c) : null, preco: toReais(p.preco), tarifa: toReais(p.tarifa_meio), status: p.status,
        compradoEm: p.created_at, garantiaAte: p.libera_em, podeReembolsar: p.status === 'retida' && p.libera_em > now(),
      };
    });
  });

  r.post('/cursos/compras/:id/reembolso', ({ user, params }) =>
    tx(db, () => {
      const p = db.prepare('SELECT * FROM cursos_compras WHERE id = ? AND aluno_id = ?').get(String(params.id), user.id);
      if (!p) fail(404, 'Compra não encontrada.');
      if (p.status !== 'retida' || p.libera_em <= now()) fail(400, `O prazo de ${T.garantiaDias} dias da garantia já acabou.`, 'garantia_acabou');
      const total = p.preco + p.tarifa_meio;
      wallet.move('realys', 'saldo', -total, 'Cursos retido', `Reembolso ${p.id}`, p.id);
      const dePresente = Math.min(p.de_presente, total);
      wallet.move(user.id, 'presente', dePresente, 'Cursos', 'Reembolso (garantia de 7 dias)', p.id);
      wallet.move(user.id, 'saldo', total - dePresente, 'Cursos', 'Reembolso (garantia de 7 dias)', p.id);
      db.prepare("UPDATE cursos_compras SET status = 'reembolsada', updated_at = ? WHERE id = ?").run(now(), p.id);
      db.prepare('UPDATE cursos SET vendas = MAX(vendas - 1, 0) WHERE id = ?').run(p.curso_id);
      if (p.criador_id !== 'realys') hub.send(p.criador_id, 'curso_reembolso', { compra: p.id });
      return { ok: true, devolvido: toReais(total) };
    })
  );

  // ---------- Criador ----------
  r.get('/cursos/criador', ({ user }) => {
    cursos.liberarVencidas();
    const meus = db.prepare("SELECT * FROM cursos WHERE criador_id = ? AND status != 'removido' ORDER BY created_at DESC").all(user.id).map((c) => view(c, { completo: true }));
    const soma = (st) => db.prepare(`SELECT COALESCE(SUM(preco - taxa),0) v, COUNT(*) n FROM cursos_compras WHERE criador_id = ? AND status = ?`).get(user.id, st);
    const ret = soma('retida');
    const lib = soma('liberada');
    return { cursos: meus, aLiberar: toReais(ret.v), vendasRetidas: ret.n, recebido: toReais(lib.v), vendasLiberadas: lib.n };
  });

  r.post('/cursos', ({ user, body }) => {
    const b = body || {};
    const tipo = String(b.tipo || '');
    if (!TIPOS_CURSO.includes(tipo)) fail(400, 'Escolha o tipo: curso, apostila, e-book, treino ou mentoria.');
    const categoria = String(b.categoria || '');
    if (!CATEGORIAS_CURSO.includes(categoria)) fail(400, 'Escolha a categoria do curso.');
    const titulo = texto(b.titulo, 'o título', 90, false);
    const descricao = texto(b.descricao, 'a descrição', 3000, false);
    const preco = money(b.preco, 'preço', { min: T.precoMinCents / 100, max: 20000 });
    const formacao = texto(b.formacao, 'a formação', 120);
    if (categoria === 'Saúde e treino' && !formacao) fail(400, 'Cursos de saúde e treino precisam da sua formação ou registro (ex.: CREF, CRN).', 'precisa_formacao');
    const capa = b.capa ? String(b.capa) : null;
    if (capa && !MIDIA.test(capa)) fail(400, 'Envie a capa pelo app.');
    const aulas = (Array.isArray(b.aulas) ? b.aulas : []).slice(0, 100).map((a, i) => {
      const url = String((a && a.url) || '');
      if (!MIDIA.test(url) && !/^https:\/\/[\w.-]+\//.test(url)) fail(400, `Aula ${i + 1}: envie o vídeo pelo app ou um link https.`);
      return { titulo: texto(a.titulo, `o título da aula ${i + 1}`, 90, false), url, minutos: Number(a.minutos) > 0 ? Math.min(600, Math.round(Number(a.minutos))) : null };
    });
    const arquivos = (Array.isArray(b.arquivos) ? b.arquivos : []).slice(0, 30).map((a, i) => {
      const url = String((a && a.url) || '');
      if (!MIDIA.test(url)) fail(400, `Arquivo ${i + 1}: envie o arquivo (PDF, apostila) pelo app.`);
      return { nome: texto(a.nome, `o nome do arquivo ${i + 1}`, 90, false), url };
    });
    if (!aulas.length && !arquivos.length) fail(400, 'Coloque pelo menos uma aula em vídeo ou um arquivo (PDF, apostila).', 'sem_conteudo');
    if (b.direitos !== true) fail(400, 'Confirme que o conteúdo é seu ou que você tem o direito de vender.', 'direitos');
    const id = newId('cu');
    db.prepare(`INSERT INTO cursos (id, criador_id, tipo, categoria, titulo, autor, descricao, preco, capa, cor, aulas, arquivos, formacao, status, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, 'analise', ?, ?)`).run(id, user.id, tipo, categoria, titulo, user.name, descricao, preco, capa, '#C9A227', JSON.stringify(aulas), JSON.stringify(arquivos), formacao, now(), now());
    return view(achar(id), { completo: true });
  }, { status: 201 });

  // ---------- Curso (depois das rotas fixas) ----------
  r.get('/cursos/:id', ({ params, user, roles }) => {
    const c = achar(params.id);
    const acesso = temAcesso(c, user, roles);
    if (c.status !== 'publicado' && !acesso) fail(404, 'Curso não encontrado.');
    const taxa = taxaCurso(c.preco, { faturamento12mCents: c.criador_id === 'realys' ? 0 : faturamento12m(c.criador_id) });
    return { ...view(c, { completo: acesso }), acesso, tarifaPix: toReais(tarifaMeio(c.preco, 'pix')), ...(user && c.criador_id === user.id ? { taxaRealyz: toReais(taxa), voceRecebe: toReais(c.preco - taxa) } : {}) };
  }, { auth: 'optional' });

  r.post('/cursos/:id/comprar', ({ user, params, body }) =>
    tx(db, () => {
      const c = achar(params.id);
      if (c.exemplo) fail(400, 'Este é um curso de exemplo, para mostrar como fica a vitrine. Ele não está à venda.', 'exemplo');
      if (c.status !== 'publicado') fail(400, 'Este curso não está à venda.');
      if (c.livraria && !c.texto_ok) fail(409, 'Este livro está sendo preparado. Tente de novo em alguns minutos.', 'preparando');
      if (c.criador_id === user.id) fail(400, 'Você já tem acesso ao seu próprio curso.');
      if (c.criador_id !== 'realys') exigirParceiroDeTeste(db, c.criador_id);
      if (temAcesso(c, user)) fail(400, 'Você já comprou este curso. Ele está em Meus cursos.', 'ja_comprado');
      const reemb = db.prepare("SELECT COUNT(*) n FROM cursos_compras WHERE aluno_id = ? AND status = 'reembolsada' AND updated_at > ?").get(user.id, now() - T.reembolsosJanelaDias * DIA).n;
      if (reemb >= T.reembolsosMax) fail(403, 'Muitos reembolsos seguidos. Por segurança, novas compras de cursos ficam pausadas por um tempo. Fale com o suporte.', 'reembolsos');
      const meio = T.meios[String((body && body.meio) || 'saldo')] ? String(body.meio || 'saldo') : 'saldo';
      const tarifa = tarifaMeio(c.preco, meio);
      const taxa = c.criador_id === 'realys' ? 0 : taxaCurso(c.preco, { faturamento12mCents: faturamento12m(c.criador_id) });
      const id = newId('cc');
      const total = c.preco + tarifa;
      const { fromGift } = wallet.pay(user.id, total, 'Cursos', `${c.titulo} (garantia de ${T.garantiaDias} dias)`, id);
      wallet.move('realys', 'saldo', total, 'Cursos retido', `Compra ${id}`, id);
      db.prepare(`INSERT INTO cursos_compras (id, curso_id, aluno_id, criador_id, preco, taxa, tarifa_meio, meio, de_presente, status, libera_em, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?, 'retida', ?, ?, ?)`).run(id, c.id, user.id, c.criador_id, c.preco, taxa, tarifa, meio, fromGift, now() + T.garantiaDias * DIA, now(), now());
      db.prepare('UPDATE cursos SET vendas = vendas + 1 WHERE id = ?').run(c.id);
      if (c.criador_id !== 'realys') hub.send(c.criador_id, 'curso_venda', { titulo: c.titulo, aluno: user.name, valor: toReais(c.preco - taxa) });
      const w = wallet.get(user.id);
      return { compra: id, pago: toReais(total), garantiaAte: now() + T.garantiaDias * DIA, wallet: { balance: toReais(w.balance), giftCredits: toReais(w.gift_credits) } };
    })
  );

  // Ler um livro da Livraria (página por página).
  r.get('/cursos/:id/ler', ({ user, params, query, roles }) => {
    const c = achar(params.id);
    if (!temAcesso(c, user, roles)) fail(403, 'Compre o livro para ler.', 'sem_acesso');
    const pags = cursos.paginasDe(c.id);
    if (!pags) fail(409, 'Este livro está sendo preparado. Tente de novo em alguns minutos.', 'preparando');
    const n = Math.max(1, Math.min(pags.length, Number(query.pagina) || 1));
    return { titulo: c.titulo, autor: c.autor, pagina: n, total: pags.length, texto: pags[n - 1] };
  });

  // Aulas e arquivos de um curso comprado.
  r.get('/cursos/:id/conteudo', ({ user, params, roles }) => {
    const c = achar(params.id);
    if (!temAcesso(c, user, roles)) fail(403, 'Compre o curso para assistir.', 'sem_acesso');
    return view(c, { completo: true });
  });

  // O criador tira o curso da vitrine (quem já comprou continua com acesso).
  r.delete('/cursos/:id', ({ user, params, roles }) => {
    const c = achar(params.id);
    if (c.criador_id !== user.id && !roles.includes('admin')) fail(403, 'Só quem criou pode remover o curso.');
    db.prepare("UPDATE cursos SET status = 'removido', updated_at = ? WHERE id = ?").run(now(), c.id);
    return { ok: true };
  });

  // ---------- Administrador: aprovar cursos ----------
  r.get('/admin/cursos', ({ query }) => {
    const st = String(query.status || 'analise');
    return db.prepare('SELECT * FROM cursos WHERE status = ? AND livraria = 0 ORDER BY created_at ASC LIMIT 200').all(st).map((c) => view(c, { completo: true }));
  }, A);
  r.post('/admin/cursos/:id/aprovar', ({ params }) => {
    const c = achar(params.id);
    db.prepare("UPDATE cursos SET status = 'publicado', motivo = NULL, updated_at = ? WHERE id = ?").run(now(), c.id);
    hub.send(c.criador_id, 'curso_aprovado', { titulo: c.titulo });
    return view(achar(c.id));
  }, A);
  r.post('/admin/cursos/:id/recusar', ({ params, body }) => {
    const c = achar(params.id);
    const motivo = str(body && body.motivo, 'o motivo', { max: 300 });
    db.prepare("UPDATE cursos SET status = 'recusado', motivo = ?, updated_at = ? WHERE id = ?").run(motivo, now(), c.id);
    hub.send(c.criador_id, 'curso_recusado', { titulo: c.titulo, motivo });
    return view(achar(c.id));
  }, A);
}
