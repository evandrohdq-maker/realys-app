// Promoções da semana (painel da empresa) e as promoções do dia (Shop e Food).
// A regra do preço fica em ../promocoesSemanais.js; aqui ficam a programação da loja e as listas.
import { fail, newId, now, str, int, money, toReais } from '../http.js';
import { DIAS, horaValida, alvoPega } from '../promocoesSemanais.js';

const SECOES = ['mercearia', 'hortifruti', 'acougue', 'frios', 'padaria', 'congelados', 'limpeza', 'bebidas', 'outros'];
const CLASSES = ['pizzaria', 'lanches', 'japonesa', 'pratos', 'padaria', 'doces', 'bar', 'bebidas', 'mercado'];
const MAX_POR_LOJA = 30;

export default function promocoesRoutes(r, deps) {
  const { db, promocoes } = deps;
  const myCompany = (user) => {
    const c = db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(user.id);
    if (!c) fail(403, 'Só contas de empresa (CNPJ) podem programar promoções.');
    return c;
  };
  const produtoView = (p) => {
    const a = promocoes.aplicar(p);
    return { id: p.id, companyId: p.company_id, company: p.company_name, name: p.name, photo: p.photo, classe: p.classe || null, secao: p.secao || null, stock: p.stock, price: toReais(a.price), precoNormal: a.promo ? toReais(p.price) : null, promo: a.promo || null };
  };
  const alvoDe = (v) => {
    if (v === undefined || v === null || v === '') return null;
    if (v === 'loja') return 'loja';
    const [tipo, valor] = String(v).split(':');
    if (tipo === 'secao' && SECOES.includes(valor)) return v;
    if (tipo === 'classe' && CLASSES.includes(valor)) return v;
    fail(400, 'Parte da loja inválida. Use "loja", "secao:<seção>" ou "classe:<classe>".');
  };
  // Lê e confere os campos (criação ou edição). base = promoção atual, na edição.
  const ler = (c, body, base = {}) => {
    const f = {};
    if (body.nome !== undefined || !base.id) f.nome = str(body.nome, 'o nome da promoção', { min: 3, max: 40 });
    if (body.descricao !== undefined) f.descricao = str(body.descricao, 'a descrição', { optional: true, max: 200 }) || '';
    for (const k of ['inicio', 'fim']) {
      if (body[k] === undefined) continue;
      if (!horaValida(body[k])) fail(400, `Horário de ${k === 'inicio' ? 'início' : 'fim'} inválido. Use HH:MM (ex.: 08:00).`);
      f[k] = body[k];
    }
    if (body.alvo !== undefined) f.alvo = alvoDe(body.alvo);
    if (body.descontoPct !== undefined) f.desconto_pct = body.descontoPct === null || body.descontoPct === '' ? null : int(body.descontoPct, 'o desconto (%)', { min: 1, max: 90 });
    if (body.itens !== undefined) {
      if (!Array.isArray(body.itens) || body.itens.length > 60) fail(400, 'Lista de produtos inválida (até 60 por promoção).');
      const vistos = new Set();
      f.itens = JSON.stringify(
        body.itens.map((it) => {
          const p = db.prepare('SELECT id, name, price FROM products WHERE id = ? AND company_id = ?').get(String(it && it.productId), c.id);
          if (!p) fail(404, 'Um dos produtos não é da sua loja.');
          if (vistos.has(p.id)) fail(400, `${p.name} está repetido na promoção.`);
          vistos.add(p.id);
          const precoCents = money(it.preco, `o preço de promoção de ${p.name}`);
          if (precoCents >= p.price) fail(400, `O preço de promoção de ${p.name} tem que ser menor que o preço normal (R$ ${toReais(p.price).toFixed(2).replace('.', ',')}).`);
          return { productId: p.id, precoCents };
        })
      );
    }
    if (body.ativa !== undefined) f.ativa = body.ativa ? 1 : 0;
    // Tem que ter o que entrar: produtos com preço especial e/ou % numa parte da loja.
    const final = { ...base, ...f };
    const itens = JSON.parse(final.itens || '[]');
    const temPct = final.desconto_pct && final.alvo;
    if (!itens.length && !temPct) fail(400, 'Escolha os produtos com o preço da promoção ou um desconto em % para a loja toda, uma seção ou uma classe.');
    if ((final.desconto_pct && !final.alvo) || (!final.desconto_pct && final.alvo)) fail(400, 'Para o desconto em %, informe a porcentagem e onde ele vale.');
    return f;
  };
  const view = (row) => {
    const itens = promocoes.itensDe(row.itens).map((it) => {
      const p = db.prepare('SELECT name, price, photo, active FROM products WHERE id = ?').get(it.productId);
      return p ? { productId: it.productId, nome: p.name, foto: p.photo, preco: toReais(it.precoCents), precoNormal: toReais(p.price), ativo: !!p.active } : null;
    }).filter(Boolean);
    return { id: row.id, dia: row.dia, diaNome: DIAS[row.dia], nome: row.nome, descricao: row.descricao, inicio: row.inicio, fim: row.fim, alvo: row.alvo, descontoPct: row.desconto_pct, itens, ativa: !!row.ativa };
  };

  // ── Painel da empresa: a programação da semana ──
  r.get('/companies/me/promocoes', ({ user }) => {
    const c = myCompany(user);
    const lista = db.prepare('SELECT * FROM promocoes_semanais WHERE company_id = ? ORDER BY dia, inicio, created_at').all(c.id).map(view);
    return { hoje: promocoes.agora().dia, dias: DIAS, promocoes: lista };
  });

  // Criar: dia (0 = domingo … 6 = sábado) ou dias: [..] para repetir a mesma promoção em vários dias.
  r.post('/companies/me/promocoes', ({ user, body }) => {
    const c = myCompany(user);
    const dias = Array.isArray(body.dias) ? body.dias : [body.dia];
    if (!dias.length || dias.some((d) => !Number.isInteger(Number(d)) || Number(d) < 0 || Number(d) > 6)) fail(400, 'Escolha o dia da semana.');
    const unicos = [...new Set(dias.map(Number))];
    const ja = db.prepare('SELECT COUNT(*) n FROM promocoes_semanais WHERE company_id = ?').get(c.id).n;
    if (ja + unicos.length > MAX_POR_LOJA) fail(400, `Limite de ${MAX_POR_LOJA} promoções programadas por loja.`);
    const f = ler(c, body);
    const t = now();
    const criadas = unicos.map((dia) => {
      const id = newId('pr');
      db.prepare('INSERT INTO promocoes_semanais (id, company_id, dia, nome, descricao, inicio, fim, alvo, desconto_pct, itens, ativa, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
        id, c.id, dia, f.nome, f.descricao || '', f.inicio || '00:00', f.fim || '23:59', f.alvo ?? null, f.desconto_pct ?? null, f.itens || '[]', f.ativa ?? 1, t, t
      );
      return view(db.prepare('SELECT * FROM promocoes_semanais WHERE id = ?').get(id));
    });
    promocoes.limpar();
    return criadas;
  }, { status: 201 });

  const minha = (user, id) => {
    const c = myCompany(user);
    const row = db.prepare('SELECT * FROM promocoes_semanais WHERE id = ? AND company_id = ?').get(String(id), c.id);
    if (!row) fail(404, 'Promoção não encontrada na sua loja.');
    return { c, row };
  };
  r.patch('/companies/me/promocoes/:id', ({ user, params, body }) => {
    const { c, row } = minha(user, params.id);
    const f = ler(c, body, row);
    if (body.dia !== undefined) {
      const d = Number(body.dia);
      if (!Number.isInteger(d) || d < 0 || d > 6) fail(400, 'Dia da semana inválido.');
      f.dia = d;
    }
    const k = Object.keys(f);
    if (k.length) db.prepare(`UPDATE promocoes_semanais SET ${k.map((x) => `${x} = ?`).join(', ')}, updated_at = ? WHERE id = ?`).run(...k.map((x) => f[x]), now(), row.id);
    promocoes.limpar();
    return view(db.prepare('SELECT * FROM promocoes_semanais WHERE id = ?').get(row.id));
  });
  r.delete('/companies/me/promocoes/:id', ({ user, params }) => {
    const { row } = minha(user, params.id);
    db.prepare('DELETE FROM promocoes_semanais WHERE id = ?').run(row.id);
    promocoes.limpar();
    return { ok: true };
  });

  // ── Para o cliente ──
  // A programação da semana de uma loja (na página da loja: "toda terça, Terça do Sol").
  r.get('/companies/:id/promocoes', ({ params }) => {
    const lista = db.prepare('SELECT * FROM promocoes_semanais WHERE company_id = ? AND ativa = 1 ORDER BY dia, inicio').all(String(params.id));
    return { hoje: promocoes.agora().dia, promocoes: lista.map((row) => {
      const v = view(row);
      return { id: v.id, dia: v.dia, diaNome: v.diaNome, nome: v.nome, descricao: v.descricao, inicio: v.inicio, fim: v.fim, descontoPct: v.descontoPct, alvo: v.alvo, produtos: v.itens.filter((i) => i.ativo).length };
    }) };
  }, { auth: false });

  // As promoções de hoje de todas as lojas (setor de Promoções do Shop e do Food).
  // ?tipo=food só comida (produtos com classe do cardápio); ?tipo=shop o resto.
  r.get('/promocoes/hoje', ({ query }) => {
    const tipo = query.tipo === 'food' || query.tipo === 'shop' ? query.tipo : null;
    const out = [];
    for (const pr of promocoes.hoje()) {
      const c = db.prepare("SELECT c.id, c.name, c.logo FROM companies c JOIN users u ON u.id = c.owner_id WHERE c.id = ? AND u.status = 'ativo'").get(pr.company_id);
      if (!c) continue;
      const ids = new Set(pr.itens.map((i) => i.productId));
      const prods = db.prepare('SELECT p.*, ? AS company_name FROM products p WHERE p.company_id = ? AND p.active = 1 ORDER BY p.sponsored DESC, p.created_at DESC LIMIT 200').all(c.name, c.id)
        .filter((p) => ids.has(p.id) || (pr.desconto_pct && alvoPega(pr.alvo, p)))
        .filter((p) => !tipo || (tipo === 'food' ? !!p.classe : !p.classe));
      if (!prods.length) continue;
      // Mostra o preço da promoção mesmo antes do horário começar (o carrinho só cobra no horário).
      const produtos = prods.slice(0, 12).map((p) => {
        const it = pr.itens.find((i) => i.productId === p.id);
        const cents = it ? it.precoCents : Math.round((p.price * (100 - pr.desconto_pct)) / 100);
        const v = produtoView(p);
        return { ...v, precoPromo: toReais(cents), precoNormal: toReais(p.price) };
      });
      out.push({ id: pr.id, companyId: c.id, loja: c.name, logo: c.logo, nome: pr.nome, descricao: pr.descricao, inicio: pr.inicio, fim: pr.fim, valendo: pr.valendo, descontoPct: pr.desconto_pct, total: prods.length, produtos });
    }
    return { hoje: DIAS[promocoes.agora().dia], promocoes: out };
  }, { auth: false });
}
