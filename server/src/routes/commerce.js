import { classificar, setorValido, semAcento } from '../classificar.js';
import { empresaIsenta } from '../orgaoIsento.js';
// Empresas, produtos e pedidos (Shop, Food, lojas, fornecedores).
import { registrarBusca } from '../inteligencia.js';
import { exigirParceiroDeTeste } from '../teste.js';
import { fail, newId, now, money, str, int, toReais, coord } from '../http.js';
import { tx } from '../db.js';
import { cepValido, soDigitos, formatarCep } from '../freteNacional.js';

const ORDER_STATUS = ['Recebido', 'Preparando', 'A caminho', 'Entregue', 'Cancelado'];
// Indicação de produto (regra do Realyz): a comissão do Realyz nas vendas é 10%. Quando a venda veio
// pela indicação de alguém (produto de outro estabelecimento que a pessoa divulgou), o Realyz fica com 8%
// e repassa 2% para quem indicou (mínimo R$ 0,50, nunca mais que a comissão do pedido). A loja pode
// ligar o bônus de +5% (pago pela loja) para quem indicar os produtos dela. Só paga quando o pedido é
// ENTREGUE (cancelado não paga), uma vez por pedido.
export const INDICACAO = { pct: 2, minCents: 50, extraLojaPct: 5 };

import { makeNotaServico, NOTA } from '../notaServico.js';
import { makeRedeParceiros, REDE } from '../redeParceiros.js';
import { makePromocoes } from '../promocoesSemanais.js';
export default function commerceRoutes(r, deps) {
  const notaServico = makeNotaServico(deps.db);
  const rede = deps.rede || makeRedeParceiros(deps.db, { planos: deps.planos });
  const { db, cfg, wallet, hub, biometria, fiscal, protecao, teleGratis, lojaPlano, crm, freteNacional } = deps;
  const companyOf = (userId) => db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(userId);
  const myCompany = (user) => {
    const c = companyOf(user.id);
    if (!c) fail(403, 'Só contas de empresa (CNPJ) podem fazer isso.');
    return c;
  };
  const companyView = (c) => c && { id: c.id, name: c.name, segment: c.segment, about: c.about, logo: c.logo, address: c.address, lat: c.lat, lng: c.lng, cep: c.cep ? formatarCep(c.cep) : null, envio: jsonDe(c.envio), agencias: jsonDe(c.agencias) || {}, ownerId: c.owner_id, indicacaoExtra: c.indicacao_extra_pct || 0, descontoPrestador: c.desconto_prestador_pct || 0 };
  const SECOES = ['mercearia', 'hortifruti', 'acougue', 'frios', 'padaria', 'congelados', 'limpeza', 'bebidas', 'outros'];
  const secaoOf = (v) => {
    if (v === undefined || v === null || v === '') return null;
    if (!SECOES.includes(v)) fail(400, 'Seção inválida. Use: ' + SECOES.join(', ') + '.');
    return v;
  };
  // Cardápio de comida: classes e subclasses (foodClasses no app), modos de atendimento e maioridade.
  const CLASSES = ['pizzaria', 'lanches', 'japonesa', 'pratos', 'padaria', 'doces', 'bar', 'bebidas', 'mercado'];
  const MODOS = ['entrega', 'retirada'];
  const classeOf = (v) => {
    if (v === undefined || v === null || v === '') return null;
    if (!CLASSES.includes(v)) fail(400, 'Classe inválida. Use: ' + CLASSES.join(', ') + '.');
    return v;
  };
  const subclasseOf = (v) => (v === undefined || v === null || v === '' ? null : str(v, 'a subclasse', { max: 40 }));
  const modosOf = (v) => {
    if (v === undefined || v === null) return null;
    if (!Array.isArray(v) || !v.length || v.some((x) => !MODOS.includes(x))) fail(400, 'Modo de atendimento inválido. Use entrega, retirada ou os dois.');
    return JSON.stringify(MODOS.filter((m) => v.includes(m)));
  };
  // Bebida alcoólica: o servidor define sozinho (o cliente não consegue tirar a marca).
  const ALCOOL = { bar: ['chope', 'drinks', 'vinhos'] };
  const maioridadeDe = (classe, subclasse) => (ALCOOL[classe] && ALCOOL[classe].includes(subclasse) ? 1 : 0);
  const adultoConfirmado = (userId) => db.prepare('SELECT maior_idade FROM users WHERE id = ?').get(userId)?.maior_idade === 1;
  // Promoções da semana: no dia e no horário, o preço da promoção substitui o normal (vitrine, busca e carrinho).
  const promocoes = deps.promocoes || makePromocoes(deps.db);
  const comPromo = (p) => promocoes.aplicar(p);
  const productView = (p0) => { const p = comPromo(p0); return ({ precoNormal: p.promo ? toReais(p.preco_normal) : null, promo: p.promo || null, id: p.id, companyId: p.company_id, company: p.company_name, name: p.name, description: p.description, category: p.category, setor: p.setor || null, grupo: p.grupo || null, createdAt: p.created_at, secao: p.secao || null, classe: p.classe || null, subclasse: p.subclasse || null, modos: p.modos ? JSON.parse(p.modos) : null, maioridade: !!p.maioridade, price: toReais(p.price), stock: p.stock, photo: p.photo, sponsored: !!p.sponsored, active: !!p.active, pesoG: p.peso_g || null, altCm: p.alt_cm || null, largCm: p.larg_cm || null, compCm: p.comp_cm || null, descontoPrestador: p.desconto_prestador_pct || 0 }); };
  // Peso (g) e medidas (cm) do produto embalado: para a cotação do frete nacional. Vazio = pacote padrão.
  const medida = (v, nome, max) => (v === undefined ? undefined : v === null || v === '' || Number(v) === 0 ? null : int(v, nome, { min: 1, max }));
  // Endereço completo (rua, número, bairro, cidade, UF): o que a transportadora pede na etiqueta.
  const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
  const enderecoDe = (e, quem, { telefone = false } = {}) => {
    if (!e || typeof e !== 'object') fail(400, `Informe o endereço ${quem}.`);
    const t = (v, nome, max, opt) => str(v, nome, { optional: !!opt, max, min: opt ? 0 : 1 });
    const end = {
      rua: t(e.rua, `a rua ${quem}`, 100),
      numero: t(e.numero, `o número ${quem}`, 10),
      complemento: t(e.complemento, 'o complemento', 40, true) || '',
      bairro: t(e.bairro, `o bairro ${quem}`, 60),
      cidade: t(e.cidade, `a cidade ${quem}`, 60),
      uf: String(e.uf || '').toUpperCase().slice(0, 2),
    };
    if (!UFS.includes(end.uf)) fail(400, `Estado (UF) inválido no endereço ${quem}.`);
    if (telefone || e.telefone) {
      const tel = soDigitos(e.telefone);
      if (tel.length < 10 || tel.length > 11) fail(400, `Informe o telefone ${quem} com DDD.`);
      end.telefone = tel;
    }
    return end;
  };
  const jsonDe = (t) => {
    try {
      return t ? JSON.parse(t) : null;
    } catch (e) {
      return null;
    }
  };
  const medidasDe = (body) => {
    const f = {};
    const m = { peso_g: medida(body.pesoG, 'o peso (g)', 30000), alt_cm: medida(body.altCm, 'a altura (cm)', 100), larg_cm: medida(body.largCm, 'a largura (cm)', 100), comp_cm: medida(body.compCm, 'o comprimento (cm)', 100) };
    for (const k of Object.keys(m)) if (m[k] !== undefined) f[k] = m[k];
    return f;
  };

  // ── Empresas ──
  r.get('/companies', ({ query }) => {
    const q = `%${String(query.q || '').trim()}%`;
    return db.prepare('SELECT * FROM companies WHERE name LIKE ? OR segment LIKE ? ORDER BY name LIMIT 50').all(q, q).map(companyView);
  }, { auth: false });
  // A própria loja (vem antes de /companies/:id): mostra, entre outras coisas, se o bônus de indicação está ligado.
  r.get('/companies/me', ({ user }) => companyView(myCompany(user)));
  // Botão das propagandas: o que a loja pode usar, os toques e o resultado de cada uma.
  r.get('/companies/me/anuncios', ({ user }) => {
    const c = myCompany(user);
    return { faleConosco: deps.botao.temVendedor(c.id), vendedores: deps.botao.vendedores(c.id).map((s) => ({ nome: s.nome, setor: s.setor })), comissaoPct: cfg.orderFeePct, anuncios: deps.botao.resultados(c) };
  });
  r.post('/anuncios/toque', ({ user, body }) => ({ ok: deps.botao.toque(user, body || {}) }));
  r.get('/companies/:id', ({ params }) => {
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(params.id);
    if (!c) fail(404, 'Empresa não encontrada.');
    const products = db.prepare('SELECT p.*, ? AS company_name FROM products p WHERE company_id = ? AND active = 1 ORDER BY sponsored DESC, created_at DESC').all(c.name, c.id).map(productView);
    const rating = db.prepare(`SELECT AVG(stars) AS avg, COUNT(*) AS n FROM ratings rt JOIN orders o ON rt.target_kind = 'order' AND o.id = rt.target_id WHERE o.company_id = ?`).get(c.id);
    return { ...companyView(c), products, rating: rating.n ? +rating.avg.toFixed(1) : null, ratings: rating.n };
  }, { auth: false });
  r.patch('/companies/me', ({ user, body }) => {
    const c = myCompany(user);
    const f = {};
    if (body.name !== undefined) f.name = str(body.name, 'o nome', { min: 2, max: 80 });
    if (body.segment !== undefined) f.segment = str(body.segment, 'o segmento', { optional: true, max: 60 });
    if (body.about !== undefined) f.about = str(body.about, 'a apresentação', { optional: true, max: 1000 });
    if (body.logo !== undefined) f.logo = str(body.logo, 'o logo', { optional: true, max: 300 }) || null;
    if (body.address !== undefined) f.address = str(body.address, 'o endereço', { optional: true, max: 200 });
    if (body.lat !== undefined) f.lat = coord(body.lat, 'latitude');
    if (body.lng !== undefined) f.lng = coord(body.lng, 'longitude');
    // CEP de onde a loja despacha (frete nacional).
    if (body.cep !== undefined) {
      if (body.cep && !cepValido(body.cep)) fail(400, 'CEP inválido: use os 8 números.');
      f.cep = body.cep ? soDigitos(body.cep) : null;
    }
    // Endereço de despacho (vai como remetente na etiqueta) e telefone da loja.
    if (body.envio !== undefined) f.envio = body.envio ? JSON.stringify(enderecoDe(body.envio, 'da loja', { telefone: true })) : null;
    // Agências de postagem: { id da transportadora: { id, nome, endereco } | null } (junta com as já salvas).
    if (body.agencias && typeof body.agencias === 'object') {
      const atual = jsonDe(db.prepare('SELECT agencias FROM companies WHERE owner_id = ?').get(user.id)?.agencias) || {};
      for (const [emp, a] of Object.entries(body.agencias).slice(0, 20)) {
        const k = String(emp).replace(/\D/g, '').slice(0, 10);
        if (!k) continue;
        if (!a) delete atual[k];
        else atual[k] = { id: String(a.id).replace(/\D/g, '').slice(0, 12), nome: str(a.nome, 'o nome da agência', { max: 120 }), endereco: str(a.endereco, 'o endereço da agência', { optional: true, max: 200 }) || '' };
        if (atual[k] && !atual[k].id) fail(400, 'Agência inválida.');
      }
      f.agencias = JSON.stringify(atual);
    }
    // Bônus de indicação da loja: 0 (desligado) ou 5% a mais para quem indicar os produtos dela.
    if (body.indicacaoExtra !== undefined) f.indicacao_extra_pct = body.indicacaoExtra ? INDICACAO.extraLojaPct : 0;
    // Parceiro Realyz (Rede de Parceiros): 0 (fora) ou 10% (dentro). A loja dá 10% para prestadores
    // ativos e empresas da rede (e para prestador com nota de serviço) e recebe 10% deles.
    if (body.descontoPrestador !== undefined) {
      const v = Math.round(Number(body.descontoPrestador) || 0);
      if (v && v !== REDE.pct) fail(400, `O desconto da Rede de Parceiros é de ${REDE.pct}%.`);
      // Ao entrar no programa, a loja aceita a regra (o desconto sai da parte dela; a comissão do
      // Realyz é sobre o preço cheio; até R$ 100 por prestador no mês). O aceite fica registrado.
      if (v && !c.desconto_prestador_pct) {
        if (body.aceiteRegra !== true) fail(400, 'Para participar, aceite a regra da Parceira do prestador.');
        f.desconto_prestador_aceite_at = now();
      }
      f.desconto_prestador_pct = v;
    }
    const k = Object.keys(f);
    if (k.length) db.prepare(`UPDATE companies SET ${k.map((x) => `${x} = ?`).join(', ')} WHERE id = ?`).run(...k.map((x) => f[x]), c.id);
    return companyView(db.prepare('SELECT * FROM companies WHERE id = ?').get(c.id));
  });

  // ── Produtos ──
  // Busca: patrocinados primeiro, depois os mais novos. ?q= &category= &companyId= &setor= &grupo= &tipo=shop
  // &ordem=novos|menor|maior &limite= (até 100) &pular= (para o "Ver mais").
  const ORDENS = { novos: 'p.sponsored DESC, p.created_at DESC, p.id', menor: 'p.price, p.id', maior: 'p.price DESC, p.id' };
  r.get('/products', ({ query }) => {
    const limite = Math.max(1, Math.min(100, Math.floor(Number(query.limite)) || 100));
    const pular = Math.max(0, Math.min(100000, Math.floor(Number(query.pular)) || 0));
    const where = ['p.active = 1'];
    const args = [];
    if (query.q) {
      // Cada palavra da busca tem de aparecer no nome, na descrição ou na loja; sem ligar para acento.
      for (const w of semAcento(query.q).split(/\s+/).filter(Boolean).slice(0, 6)) {
        where.push("sem_acento(p.name || ' ' || COALESCE(p.description,'') || ' ' || c.name) LIKE ? ESCAPE '!'");
        args.push(`%${w.replace(/[!%_]/g, '!$&')}%`);
      }
    }
    if (query.setor) {
      where.push('p.setor = ?');
      args.push(String(query.setor));
    }
    if (query.grupo) {
      where.push('p.grupo = ?');
      args.push(String(query.grupo));
    }
    // Só da Loja (sem comida nem mercado).
    if (query.tipo === 'shop') where.push('p.classe IS NULL AND p.secao IS NULL');
    // Produtos certos (os do carrinho): para conferir preço e se ainda estão à venda.
    if (query.ids) {
      const ids = String(query.ids).split(',').filter(Boolean).slice(0, 100);
      where.push(`p.id IN (${ids.map(() => '?').join(',') || "''"})`);
      args.push(...ids);
    }
    if (query.category) {
      where.push('p.category = ?');
      args.push(query.category);
    }
    if (query.companyId) {
      where.push('p.company_id = ?');
      args.push(query.companyId);
    }
    if (query.secao) {
      where.push('p.secao = ?');
      args.push(secaoOf(query.secao));
    }
    if (query.classe) {
      where.push('p.classe = ?');
      args.push(classeOf(query.classe));
    }
    if (query.subclasse) {
      where.push('p.subclasse = ?');
      args.push(subclasseOf(query.subclasse));
    }
    if (query.modo) {
      if (!MODOS.includes(query.modo)) fail(400, 'Modo inválido. Use entrega ou retirada.');
      where.push('p.modos LIKE ?');
      args.push(`%"${query.modo}"%`);
    }
    // Com busca: primeiro os nomes que têm mais palavras inteiras do que foi digitado ("modelo 5" antes de "modelo 15").
    const ws = query.q && (!query.ordem || query.ordem === 'novos') ? semAcento(query.q).split(/\s+/).filter(Boolean).slice(0, 6) : [];
    const ordem = ws.length ? `p.sponsored DESC, (${ws.map(() => "((' ' || sem_acento(p.name) || ' ') LIKE ? ESCAPE '!')").join(' + ')}) DESC, p.created_at DESC, p.id` : ORDENS[query.ordem] || ORDENS.novos;
    const lista = db.prepare(`SELECT p.*, c.name AS company_name, c.desconto_prestador_pct FROM products p JOIN companies c ON c.id = p.company_id WHERE ${where.join(' AND ')} ORDER BY ${ordem} LIMIT ? OFFSET ?`).all(...args, ...ws.map((w) => `% ${w.replace(/[!%_]/g, '!$&')} %`), limite, pular).map(productView);
    // Painel de inteligência: guarda só o termo buscado e quantos resultados vieram (nada de quem buscou).
    if (query.q && !query.companyId && !pular) registrarBusca(db, query.q, 'produtos', lista.length);
    return lista;
  }, { auth: false });

  // Setor da Loja: o que a loja escolheu ou o que o Realyz descobre pelo nome. Comida e mercado não têm setor.
  const setorDe = (id, body) => {
    const p = db.prepare('SELECT name, description, classe, secao FROM products WHERE id = ?').get(id);
    if (p.classe || p.secao) return;
    const s = setorValido(body.setor, body.grupo) || classificar(p.name, p.description) || { setor: 'varios', grupo: null };
    db.prepare('UPDATE products SET setor = ?, grupo = ? WHERE id = ?').run(s.setor, s.grupo, id);
  };
  r.post('/products', ({ user, body }) => {
    const c = myCompany(user);
    const id = newId('p');
    db.prepare('INSERT INTO products (id, company_id, name, description, category, price, stock, photo, secao, classe, subclasse, modos, maioridade, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
      id, c.id, str(body.name, 'o nome do produto', { max: 120 }), str(body.description, 'a descrição', { optional: true, max: 2000 }),
      str(body.category, 'a categoria', { optional: true, max: 40 }) || 'Vários', money(body.price, 'preço'), int(body.stock ?? 0, 'estoque'),
      str(body.photo, 'a foto', { optional: true, max: 300 }) || null, secaoOf(body.secao),
      classeOf(body.classe), subclasseOf(body.subclasse), modosOf(body.modos) ?? JSON.stringify(MODOS), maioridadeDe(classeOf(body.classe), subclasseOf(body.subclasse)), now()
    );
    setorDe(id, body);
    const med = medidasDe(body);
    const mk = Object.keys(med);
    if (mk.length) db.prepare(`UPDATE products SET ${mk.map((x) => `${x} = ?`).join(', ')} WHERE id = ?`).run(...mk.map((x) => med[x]), id);
    const novo = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (protecao) protecao.produto(novo);
    return productView({ ...novo, company_name: c.name });
  }, { status: 201 });

  r.patch('/products/:id', ({ user, params, body }) => {
    const c = myCompany(user);
    const p = db.prepare('SELECT * FROM products WHERE id = ? AND company_id = ?').get(params.id, c.id);
    if (!p) fail(404, 'Produto não encontrado na sua loja.');
    const f = {};
    if (body.name !== undefined) f.name = str(body.name, 'o nome do produto', { max: 120 });
    if (body.description !== undefined) f.description = str(body.description, 'a descrição', { optional: true, max: 2000 });
    if (body.category !== undefined) f.category = str(body.category, 'a categoria', { max: 40 });
    if (body.price !== undefined) f.price = money(body.price, 'preço');
    if (body.stock !== undefined) f.stock = int(body.stock, 'estoque');
    if (body.photo !== undefined) f.photo = str(body.photo, 'a foto', { optional: true, max: 300 }) || null;
    if (body.active !== undefined) f.active = body.active ? 1 : 0;
    if (body.secao !== undefined) f.secao = secaoOf(body.secao);
    if (body.classe !== undefined) f.classe = classeOf(body.classe);
    if (body.subclasse !== undefined) f.subclasse = subclasseOf(body.subclasse);
    if (body.modos !== undefined) f.modos = modosOf(body.modos);
    Object.assign(f, medidasDe(body));
    if (body.classe !== undefined || body.subclasse !== undefined) {
      f.maioridade = maioridadeDe(f.classe !== undefined ? f.classe : p.classe, f.subclasse !== undefined ? f.subclasse : p.subclasse);
    }
    if (body.setor !== undefined) setorDe(p.id, body);
    const k = Object.keys(f);
    if (k.length) db.prepare(`UPDATE products SET ${k.map((x) => `${x} = ?`).join(', ')} WHERE id = ?`).run(...k.map((x) => f[x]), p.id);
    if (protecao && (f.price !== undefined || f.name !== undefined || f.description !== undefined)) protecao.produto(db.prepare('SELECT * FROM products WHERE id = ?').get(p.id));
    return productView({ ...db.prepare('SELECT * FROM products WHERE id = ?').get(p.id), company_name: c.name });
  });

  // Estoque baixo (painel da empresa).
  r.get('/companies/me/stock', ({ user, query }) => {
    const c = myCompany(user);
    const max = Number(query.max || 5);
    return db.prepare('SELECT p.*, ? AS company_name FROM products p WHERE company_id = ? AND stock <= ? ORDER BY stock').all(c.name, c.id, max).map(productView);
  });

  // ── Pedidos ──
  // O carrinho pode ter várias lojas: vira um pedido por loja. O preço vem do servidor (não do celular).
  // Pagamento: créditos de presente primeiro, depois o saldo. A loja recebe na carteira dela.
  // ── Frete nacional (Melhor Envio) ──
  // Os itens do carrinho agrupados por loja (sem mexer no estoque), para cotar o frete de cada loja.
  const gruposDoCarrinho = (items) => {
    const lojas = new Map();
    for (const it of items) {
      const p = comPromo(db.prepare('SELECT p.*, c.name AS company_name, c.cep AS company_cep, c.agencias AS company_agencias FROM products p JOIN companies c ON c.id = p.company_id WHERE p.id = ? AND p.active = 1').get(String(it.productId)));
      if (!p) continue;
      const qty = Math.max(1, Math.min(99, Math.floor(Number(it.qty) || 1)));
      if (!lojas.has(p.company_id)) lojas.set(p.company_id, { companyId: p.company_id, company: p.company_name, cep: p.company_cep, agencias: jsonDe(p.company_agencias) || {}, linhas: [] });
      lojas.get(p.company_id).linhas.push({ p, qty });
    }
    return [...lojas.values()];
  };
  // Comida (todos os itens com classe do cardápio) é entrega local: não tem frete nacional.
  const ehComida = (g) => g.linhas.every((l) => l.p.classe);
  // Cota o frete de uma loja. Devolve { opcoes, estimado } ou { motivo } quando não dá para cotar.
  const cotarLoja = async (g, cepDestino) => {
    if (ehComida(g)) return { motivo: 'comida' };
    if (!freteNacional || !freteNacional.ligado()) return { motivo: 'desligado' };
    if (!g.cep) return { motivo: 'loja_sem_cep' };
    try {
      const r = await freteNacional.cotar(g.cep, cepDestino, g.linhas);
      // LATAM, Azul, Buslog...: só aparecem se a loja escolheu a agência onde vai postar.
      const opcoes = r.opcoes.filter((o) => !o.pedeAgencia || (g.agencias[o.empresaId] && g.agencias[o.empresaId].id)).map((o) => (o.pedeAgencia ? { ...o, agencia: g.agencias[o.empresaId].id } : o));
      return opcoes.length ? { opcoes, estimado: r.estimado } : { motivo: 'sem_opcoes' };
    } catch (e) {
      console.warn(`[frete] cotação da loja ${g.companyId}: ${e.message}`);
      return { motivo: 'fora_do_ar' };
    }
  };
  const opcaoView = (o) => ({ id: o.id, nome: o.nome, empresa: o.empresa, logo: o.logo, preco: toReais(o.precoCents), prazoDias: o.prazoDias });
  // O carrinho pergunta: quanto custa e quanto demora para chegar no CEP da pessoa (por loja).
  r.post('/frete/cotar', async ({ body }) => {
    const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    if (!cepValido(body.cep)) fail(400, 'Digite o CEP com os 8 números.');
    const cep = soDigitos(body.cep);
    const lojas = await Promise.all(
      gruposDoCarrinho(items).map(async (g) => {
        const r = await cotarLoja(g, cep);
        return { companyId: g.companyId, company: g.company, opcoes: (r.opcoes || []).map(opcaoView), estimado: !!r.estimado, motivo: r.motivo || null };
      }),
    );
    return { cep: formatarCep(cep), ligado: !!(freteNacional && freteNacional.ligado()), lojas };
  });

  r.post('/orders', async ({ user, body }) => {
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length || items.length > 50) fail(400, 'O carrinho está vazio.');
    // Frete nacional escolhido: { [companyId]: id do serviço }. O preço é cotado de novo aqui
    // (a cotação fica guardada 15 min: é a mesma que a pessoa viu), nunca vem do celular.
    const escolhas = body.frete && typeof body.frete === 'object' ? body.frete : {};
    const fretes = new Map(); // companyId → opção
    if (Object.keys(escolhas).length) {
      if (!cepValido(body.cep)) fail(400, 'Digite o CEP de entrega com os 8 números.');
      for (const g of gruposDoCarrinho(items)) {
        const servico = escolhas[g.companyId];
        if (servico == null) continue;
        const r = await cotarLoja(g, soDigitos(body.cep));
        const op = (r.opcoes || []).find((o) => o.id === String(servico));
        if (!op) fail(409, `O frete escolhido para ${g.company} não está mais disponível. Calcule o frete de novo.`, 'frete_mudou');
        fretes.set(g.companyId, op);
      }
    }
    const cepDestino = fretes.size ? soDigitos(body.cep) : null;
    const address = str(body.address, 'o endereço', { optional: true, max: 200 });
    if (fretes.size && (!address || address.length < 10)) fail(400, 'Para enviar pela transportadora, informe o endereço completo (rua e número).');
    // Endereço completo do cliente (vai como destinatário na etiqueta).
    const destinoEnd = fretes.size && body.endereco ? JSON.stringify(enderecoDe(body.endereco, 'de entrega', { telefone: true })) : null;
    // Ponto do endereço no mapa (para a central de entregas achar o entregador e a rota).
    // Quem indicou (link de indicação): conta real, ativa, e não pode ser o próprio comprador.
    const refUser = body.ref ? db.prepare("SELECT id FROM users WHERE id = ? AND status = 'ativo' AND kind != 'sistema'").get(String(body.ref)) : null;
    const refId = refUser && refUser.id !== user.id ? refUser.id : null;
    const destino = Number.isFinite(Number(body.destLat)) && Number.isFinite(Number(body.destLng)) && body.destLat !== null ? { lat: Number(body.destLat), lng: Number(body.destLng) } : null;
    // Primeira tele grátis: o servidor decide (só uma vez por pessoa, com orçamento do mês).
    let teleGratisUsada = false;
    // Desconto do prestador (nota de serviço): só nas lojas parceiras, até o limite do mês.
    let descRestante = notaServico.situacao(user.id).restanteCents;
    const created = tx(db, () => {
      const byCompany = new Map();
      for (const it of items) {
        const p = comPromo(db.prepare('SELECT p.*, c.owner_id, c.name AS company_name, c.desconto_prestador_pct FROM products p JOIN companies c ON c.id = p.company_id WHERE p.id = ? AND p.active = 1').get(String(it.productId)));
        if (!p) fail(404, 'Um dos produtos não está mais disponível.');
        if (p.maioridade && !adultoConfirmado(user.id)) fail(403, `${p.name} é bebida alcoólica: só para maiores de 18 anos. Sua maioridade não está confirmada na conta.`, 'maioridade');
        const qty = int(it.qty, 'quantidade', { min: 1, max: 99 });
        if (p.owner_id === user.id) fail(400, 'Você não pode comprar da sua própria loja.');
        exigirParceiroDeTeste(db, p.owner_id);
        const r2 = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?').run(qty, p.id, qty);
        if (!r2.changes) fail(409, `Sem estoque suficiente de ${p.name}.`);
        if (!byCompany.has(p.company_id)) byCompany.set(p.company_id, { owner: p.owner_id, name: p.company_name, descPct: p.desconto_prestador_pct || 0, lines: [] });
        byCompany.get(p.company_id).lines.push({ p, qty });
      }
      const out = [];
      // Taxa de proteção Realyz: uma vez por compra (mesmo com várias lojas), cobrada no primeiro pedido.
      let protection = Math.round(cfg.protectionFee * 100);
      for (const [companyId, g] of byCompany) {
        const id = newId('o');
        const total = g.lines.reduce((s, l) => s + l.p.price * l.qty, 0);
        // Food (todos os itens com classe de cardápio) tem comissão própria; o resto é Shop.
        const isFood = g.lines.every((l) => l.p.classe);
        // Órgão público com selo: venda da comunidade sem taxa do Realyz.
        const fee = empresaIsenta(db, companyId) ? 0 : Math.round((total * (isFood ? cfg.foodFeePct : cfg.orderFeePct)) / 100);
        if (isFood && !teleGratisUsada && teleGratis) teleGratisUsada = teleGratis.usar(user.id, id, total);
        const prot = protection;
        protection = 0;
        // Frete nacional: fica no Realyz, que compra a etiqueta da transportadora para a loja postar.
        const fr = fretes.get(companyId) || null;
        const frete = fr ? fr.precoCents : 0;
        // Desconto da Rede de Parceiros (10%) ou, para prestador com nota de serviço, o desconto da nota.
        // Não somam: vale um só. Sai da parte da loja; a comissão do Realyz segue sobre o preço cheio.
        const dr = rede.calcular({ compradorId: user.id, vendedorNaRede: g.descPct > 0, vendedorUserId: g.owner, vendedorCompanyId: companyId, valorCents: total });
        const descNota = !dr.cents && g.descPct && descRestante > 0 ? Math.min(descRestante, Math.round((total * g.descPct) / 100)) : 0;
        descRestante -= descNota;
        const desc = dr.cents || descNota;
        // O cliente paga os produtos + a taxa de proteção + o frete; a loja recebe só os produtos (menos a comissão).
        const { fromGift, fromWallet } = wallet.pay(user.id, total - desc + prot + frete, 'Compras', `Pedido em ${g.name}`, id);
        wallet.move(g.owner, 'saldo', total - fee - desc, 'Vendas', `Venda para ${user.name} (pedido ${id})${desc ? ' · desconto do prestador' : ''}`, id);
        if (fee) wallet.move('realys', 'saldo', fee, 'Comissão', `Comissão do pedido ${id}`, id);
        if (prot) wallet.move('realys', 'saldo', prot, 'Proteção', `Taxa de proteção do pedido ${id}`, id);
        if (frete) wallet.move('realys', 'saldo', frete, 'Frete', `Frete ${fr.nome} do pedido ${id}`, id);
        const t = now();
        db.prepare('INSERT INTO orders (id, buyer_id, company_id, total, from_gift, from_wallet, fee, protection, address, status, created_at, updated_at, dest_lat, dest_lng) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id, user.id, companyId, total, fromGift, fromWallet, fee, prot, address, 'Recebido', t, t, destino ? destino.lat : null, destino ? destino.lng : null);
        if (deps.botao) deps.botao.creditar(id, user.id, companyId); // venda que veio de uma propaganda
        if (desc) db.prepare('UPDATE orders SET desconto_prestador = ? WHERE id = ?').run(desc, id);
        if (dr.cents) rede.registrar(dr.m, id, 'pedido', dr.cents, t);
        if (fr) db.prepare('UPDATE orders SET frete = ?, frete_servico = ?, frete_nome = ?, frete_prazo = ?, cep_destino = ?, destino = ?, frete_pacotes = ? WHERE id = ?').run(frete, fr.id, fr.nome, fr.prazoDias, cepDestino, destinoEnd, JSON.stringify(fr.pacotes || []), id);
        if (fr && fr.agencia) db.prepare('UPDATE orders SET frete_agencia = ? WHERE id = ?').run(fr.agencia, id);
        // Indicação: guarda quem indicou (o dono da loja não ganha indicação da própria venda).
        if (refId && refId !== g.owner) {
          const extra = (db.prepare('SELECT indicacao_extra_pct FROM companies WHERE id = ?').get(companyId) || {}).indicacao_extra_pct || 0;
          db.prepare('UPDATE orders SET ref_id = ?, ref_extra_pct = ? WHERE id = ?').run(refId, extra, id);
        }
        for (const l of g.lines) db.prepare('INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?,?,?,?,?)').run(id, l.p.id, l.p.name, l.p.price, l.qty);
        // Fiscal: a comissão é serviço do Realyz para a loja (tomador = dono da loja); a NF-e do produto é da loja.
        if (fee) fiscal.registrar({ origem: 'comissao_pedido', ref: id, tomadorId: g.owner, valorCents: fee, descricao: `Intermediação de venda no Realyz (pedido ${id})` });
        // A taxa de proteção é serviço do Realyz para o cliente (tomador = quem comprou).
        if (prot) fiscal.registrar({ origem: 'taxa_protecao', ref: id, tomadorId: user.id, valorCents: prot });
        fiscal.filaNfeDoPedido(id);
        out.push({ id, owner: g.owner, company: g.name, total, desc, prot, frete, freteNome: fr ? fr.nome : null, fromGift, fromWallet });
      }
      return out;
    });
    for (const o of created) hub.send(o.owner, 'order', { id: o.id, buyer: user.name, total: toReais(o.total), status: 'Recebido' });
    // Produto que veio do Bling (dropshipping, ex.: WeDrop): o pedido vai para o Bling da loja, sem travar a compra.
    if (deps.bling) for (const o of created) deps.bling.enviarPedido(o.id).catch(() => {});
    // CRM: a compra feita pelo app fecha a etapa do atendimento desse cliente com a loja.
    if (crm) for (const o of created) try { crm.aoVender(o.owner, user, o.total, 'Shop'); } catch (e) {}
    return { teleGratis: teleGratisUsada, orders: created.map((o) => ({ id: o.id, company: o.company, total: toReais(o.total), descontoPrestador: toReais(o.desc), protection: toReais(o.prot), frete: toReais(o.frete), freteNome: o.freteNome, fromGift: toReais(o.fromGift), fromWallet: toReais(o.fromWallet), status: 'Recebido' })) };
  }, { status: 201 });

  const orderView = (o) => ({
    id: o.id, company: o.company_name, companyId: o.company_id, buyer: o.buyer_name, total: toReais(o.total), descontoPrestador: toReais(o.desconto_prestador || 0), protection: toReais(o.protection || 0), fromGift: toReais(o.from_gift),
    fromWallet: toReais(o.from_wallet), status: o.status, address: o.address, createdAt: o.created_at, updatedAt: o.updated_at,
    frete: o.frete ? { valor: toReais(o.frete), nome: o.frete_nome, prazoDias: o.frete_prazo, cep: o.cep_destino ? formatarCep(o.cep_destino) : null, rastreio: o.rastreio || null, situacao: o.rastreio_status || null, etiqueta: !!o.me_ids } : null,
    items: db.prepare('SELECT product_id AS productId, name, price, qty FROM order_items WHERE order_id = ?').all(o.id).map((i) => ({ ...i, price: toReais(i.price) })),
  });
  const ORDER_SQL = 'SELECT o.*, c.name AS company_name, b.name AS buyer_name FROM orders o JOIN companies c ON c.id = o.company_id JOIN users b ON b.id = o.buyer_id';

  // Plano da loja: ver, escolher (mensal/anual, 1º mês grátis) e pagar quando estiver atrasado.
  r.get('/companies/me/plano', ({ user }) => ({ plano: lojaPlano.get(myCompany(user)) }));
  r.post('/companies/me/plano', ({ user, body }) => ({ plano: lojaPlano.escolher(myCompany(user), String(body.plan || '')) }));
  r.post('/companies/me/plano/pagar', ({ user }) => {
    const p = lojaPlano.pagar(myCompany(user));
    if (!p) fail(404, 'A loja ainda não tem plano.');
    if (p.status === 'atrasado') fail(402, 'Saldo insuficiente na carteira da loja para pagar o plano.', 'saldo_insuficiente');
    return { plano: p };
  });

  // Primeira tele grátis: o carrinho pergunta se a pessoa ainda tem; o painel do administrador vê o orçamento.
  r.get('/food/tele-gratis', ({ user }) => (teleGratis ? teleGratis.status(user.id) : { elegivel: false }));
  r.get('/admin/tele-gratis', () => (teleGratis ? teleGratis.painel() : null), { auth: 'admin' });

  // Meus pedidos (compras) e pedidos da minha loja (vendas).
  r.get('/orders', ({ user }) => db.prepare(`${ORDER_SQL} WHERE o.buyer_id = ? ORDER BY o.created_at DESC LIMIT 50`).all(user.id).map(orderView));
  r.get('/companies/me/orders', ({ user }) => db.prepare(`${ORDER_SQL} WHERE o.company_id = ? ORDER BY o.created_at DESC LIMIT 100`).all(myCompany(user).id).map(orderView));

  // A loja muda o status. Cancelar devolve o dinheiro ao cliente (no mesmo bolso de onde saiu) e o estoque.
  r.patch('/orders/:id', async ({ user, params, body }) => {
    const c = myCompany(user);
    const o = db.prepare('SELECT * FROM orders WHERE id = ? AND company_id = ?').get(params.id, c.id);
    if (!o) fail(404, 'Pedido não encontrado na sua loja.');
    if (!ORDER_STATUS.includes(body.status)) fail(400, 'Status inválido.');
    if (o.status === 'Cancelado' || o.status === 'Entregue') fail(409, `Este pedido já está ${o.status.toLowerCase()}.`);
    // Plano da loja: escolhido no 1º pedido e em dia (cancelar nunca é travado).
    if (body.status !== 'Cancelado' && lojaPlano) lojaPlano.exigir(c);
    // Venda: o lojista confirma o rosto para mexer no pedido.
    biometria.consume(user.id, 'venda', o.id);
    // Cancelar pedido com etiqueta: o pacote não pode ter sido postado; a etiqueta é cancelada no
    // Melhor Envio (o valor volta para o saldo do Realyz lá).
    if (body.status === 'Cancelado' && o.me_ids) {
      if (o.rastreio_status === 'postado' || o.rastreio_status === 'entregue') fail(409, 'O pacote já foi postado na transportadora: não dá para cancelar. Fale com o cliente pelo chat.');
      if (o.rastreio_status !== 'cancelada') {
        try {
          await freteNacional.cancelar(jsonDe(o.me_ids) || [], `Pedido ${o.id} cancelado por ${c.name}`);
        } catch (e) {
          fail(502, `Não foi possível cancelar a etiqueta: ${e.message}`, 'melhor_envio');
        }
        db.prepare("UPDATE orders SET rastreio_status = 'cancelada' WHERE id = ?").run(o.id);
      }
    }
    tx(db, () => {
      if (body.status === 'Cancelado') {
        wallet.move(c.owner_id, 'saldo', -(o.total - o.fee - (o.desconto_prestador || 0)), 'Vendas', `Pedido ${o.id} cancelado`, o.id);
        rede.estornar(o.id, 'pedido');
        if (o.fee) wallet.move('realys', 'saldo', -o.fee, 'Comissão', `Pedido ${o.id} cancelado`, o.id);
        // Cancelado pela loja: a taxa de proteção também volta para o cliente (já está dentro do from_gift/from_wallet).
        if (o.protection) wallet.move('realys', 'saldo', -o.protection, 'Proteção', `Pedido ${o.id} cancelado`, o.id);
        if (o.frete) wallet.move('realys', 'saldo', -o.frete, 'Frete', `Pedido ${o.id} cancelado`, o.id);
        wallet.move(o.buyer_id, 'presente', o.from_gift, 'Estorno', `Pedido ${o.id} cancelado por ${c.name}`, o.id);
        wallet.move(o.buyer_id, 'saldo', o.from_wallet, 'Estorno', `Pedido ${o.id} cancelado por ${c.name}`, o.id);
        for (const i of db.prepare('SELECT product_id, qty FROM order_items WHERE order_id = ?').all(o.id)) db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(i.qty, i.product_id);
        fiscal.estornar(o.id, `Pedido ${o.id} cancelado por ${c.name}`);
        // NF-e do produto ainda na fila: não sai mais. Já emitida: pede o cancelamento ao emissor.
        db.prepare("UPDATE fiscal_notas SET status = CASE WHEN status = 'emitida' THEN 'cancelamento' ELSE 'cancelada' END, updated_at = ? WHERE tipo = 'nfe' AND ref = ? AND status IN ('fila','erro','emitida')").run(now(), o.id);
      }
      db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(body.status, now(), o.id);
      // Entregue: paga a indicação (uma vez só), em pontos de saque (os mesmos das lives).
      if (body.status === 'Entregue' && o.ref_id && !o.ref_pago) {
        const base = Math.max(INDICACAO.minCents, Math.round((o.total * INDICACAO.pct) / 100));
        const doRealyz = Math.min(base, o.fee || base); // nunca mais do que a comissão do Realyz no pedido
        if (doRealyz > 0) {
          wallet.move('realys', 'saldo', -doRealyz, 'Indicação', `Indicação do pedido ${o.id}`, o.id);
          wallet.move(o.ref_id, 'live', doRealyz, 'Indicação', `Você indicou e o pedido ${o.id} foi entregue`, o.id);
        }
        const daLoja = o.ref_extra_pct ? Math.round((o.total * o.ref_extra_pct) / 100) : 0;
        const saldoLoja = (wallet.get(c.owner_id) || {}).balance || 0;
        if (daLoja > 0 && saldoLoja >= daLoja) {
          wallet.move(c.owner_id, 'saldo', -daLoja, 'Indicação', `Bônus de indicação (pedido ${o.id})`, o.id);
          wallet.move(o.ref_id, 'live', daLoja, 'Indicação', `Bônus da loja ${c.name} (pedido ${o.id})`, o.id);
        }
        db.prepare('UPDATE orders SET ref_pago = 1 WHERE id = ?').run(o.id);
        hub.send(o.ref_id, 'indicacao', { orderId: o.id, valor: toReais(doRealyz + daLoja) });
      }
    });
    hub.send(o.buyer_id, 'order', { id: o.id, company: c.name, status: body.status });
    return orderView(db.prepare(`${ORDER_SQL} WHERE o.id = ?`).get(o.id));
  });

  // Agências de postagem (para LATAM, Azul, Buslog): a loja vê as transportadoras que pedem agência
  // e as agências delas na cidade de despacho, e escolhe uma (PATCH /companies/me { agencias }).
  r.get('/frete/agencias', async ({ user, query }) => {
    const c = myCompany(user);
    if (!freteNacional || !freteNacional.ligado()) return { ligado: false, transportadoras: [] };
    const envio = jsonDe(c.envio);
    if (!envio) fail(409, 'Salve primeiro o endereço de despacho da loja.', 'loja_sem_endereco');
    try {
      const empresas = await freteNacional.transportadorasComAgencia();
      const escolhidas = jsonDe(c.agencias) || {};
      const so = query && query.empresa ? String(query.empresa) : null;
      const transportadoras = await Promise.all(
        empresas.filter((e) => !so || e.id === so).map(async (e) => ({ ...e, escolhida: escolhidas[e.id] || null, agencias: await freteNacional.agencias(e.id, envio.uf, envio.cidade).catch(() => []) })),
      );
      return { ligado: true, cidade: `${envio.cidade}/${envio.uf}`, transportadoras };
    } catch (e) {
      fail(502, e.message, 'melhor_envio');
    }
  });

  // ── Etiqueta do frete nacional ──
  // A loja toca em "Gerar etiqueta": o Realyz compra a etiqueta no Melhor Envio (com o frete que o
  // cliente já pagou), gera e devolve o link do PDF. O pedido passa para "Preparando" (o cliente não
  // cancela mais sozinho: a etiqueta já foi paga).
  const pedidoDaLoja = (user, id) => {
    const c = myCompany(user);
    const o = db.prepare('SELECT * FROM orders WHERE id = ? AND company_id = ?').get(String(id), c.id);
    if (!o) fail(404, 'Pedido não encontrado na sua loja.');
    return { c, o };
  };
  const idsDe = (o) => jsonDe(o.me_ids) || [];
  const gerando = new Set(); // pedidos com etiqueta sendo comprada agora (evita comprar duas vezes)
  r.post('/orders/:id/etiqueta', async ({ user, params }) => {
    const { c, o } = pedidoDaLoja(user, params.id);
    if (!o.frete_servico) fail(409, 'Este pedido não tem frete por transportadora.');
    if (o.me_ids) fail(409, 'A etiqueta deste pedido já foi gerada.', 'etiqueta_ja_gerada');
    if (o.status === 'Cancelado' || o.status === 'Entregue') fail(409, `Este pedido já está ${o.status.toLowerCase()}.`);
    if (!freteNacional || !freteNacional.ligado()) fail(503, 'O frete nacional não está ligado no servidor.');
    if (lojaPlano) lojaPlano.exigir(c);
    const envio = jsonDe(c.envio);
    if (!envio || !c.cep) fail(409, 'Preencha o endereço de despacho da loja (CEP, rua, número, bairro, cidade e telefone) antes de gerar a etiqueta.', 'loja_sem_endereco');
    const destino = jsonDe(o.destino);
    if (!destino || !o.cep_destino) fail(409, 'Este pedido não tem o endereço completo do cliente. Combine a entrega com ele pelo chat.', 'pedido_sem_endereco');
    if (gerando.has(o.id)) fail(409, 'A etiqueta deste pedido já está sendo gerada. Aguarde um instante.');
    gerando.add(o.id);
    try {
      const dono = db.prepare('SELECT email, phone FROM users WHERE id = ?').get(c.owner_id) || {};
      const cliente = db.prepare('SELECT name, doc, email, phone FROM users WHERE id = ?').get(o.buyer_id) || {};
      const itens = db.prepare('SELECT name, qty, price FROM order_items WHERE order_id = ?').all(o.id);
      const nota = db.prepare("SELECT chave FROM fiscal_notas WHERE tipo = 'nfe' AND ref = ? AND status = 'emitida' AND chave IS NOT NULL").get(o.id);
      const r = await freteNacional.gerarEtiqueta({
        servico: o.frete_servico,
        agencia: o.frete_agencia || null,
        pedidoId: o.id,
        de: { nome: c.name, cnpj: c.cnpj, email: dono.email, telefone: envio.telefone || dono.phone, ...envio, cep: c.cep },
        para: { nome: cliente.name, cpf: cliente.doc && cliente.doc.length === 11 ? cliente.doc : undefined, cnpj: cliente.doc && cliente.doc.length === 14 ? cliente.doc : undefined, email: cliente.email, ...destino, telefone: destino.telefone || cliente.phone, cep: o.cep_destino },
        produtos: itens.map((i) => ({ nome: i.name, qtd: i.qty, valorCents: i.price })),
        pacotes: jsonDe(o.frete_pacotes) || [],
        seguroCents: o.total,
        nfeChave: nota ? nota.chave : null,
      });
      const t = now();
      db.prepare("UPDATE orders SET me_ids = ?, etiqueta_url = ?, rastreio_status = 'etiqueta', status = CASE WHEN status = 'Recebido' THEN 'Preparando' ELSE status END, updated_at = ? WHERE id = ?").run(JSON.stringify(r.ids), r.url, t, o.id);
      if (o.status === 'Recebido') hub.send(o.buyer_id, 'order', { id: o.id, company: c.name, status: 'Preparando' });
      return { url: r.url, pedido: orderView(db.prepare(`${ORDER_SQL} WHERE o.id = ?`).get(o.id)) };
    } catch (e) {
      if (e.status && !e.code) fail(502, e.message, 'melhor_envio');
      throw e;
    } finally {
      gerando.delete(o.id);
    }
  });
  // Imprimir de novo: link novo do PDF (o link antigo pode expirar).
  r.get('/orders/:id/etiqueta', async ({ user, params }) => {
    const { o } = pedidoDaLoja(user, params.id);
    if (!o.me_ids) fail(404, 'A etiqueta deste pedido ainda não foi gerada.');
    try {
      const url = await freteNacional.imprimir(idsDe(o));
      if (url) db.prepare('UPDATE orders SET etiqueta_url = ? WHERE id = ?').run(url, o.id);
      return { url: url || o.etiqueta_url };
    } catch (e) {
      if (o.etiqueta_url) return { url: o.etiqueta_url };
      fail(502, e.message, 'melhor_envio');
    }
  });
  // Rastreio: confere no Melhor Envio e guarda o código. Postado → "A caminho".
  const SITUACAO = { pending: 'etiqueta', released: 'etiqueta', generated: 'etiqueta', posted: 'postado', delivered: 'entregue', canceled: 'cancelada', undelivered: 'nao_entregue' };
  async function atualizarRastreio(o) {
    if (!o.me_ids || !freteNacional || !freteNacional.ligado()) return o;
    const r = await freteNacional.rastrear(idsDe(o));
    const sit = SITUACAO[r.status] || r.status || o.rastreio_status;
    const vaiACaminho = (sit === 'postado' || sit === 'entregue') && (o.status === 'Recebido' || o.status === 'Preparando');
    db.prepare(`UPDATE orders SET rastreio = COALESCE(?, rastreio), rastreio_status = ?, rastreio_em = ?${vaiACaminho ? ", status = 'A caminho', updated_at = ?" : ''} WHERE id = ?`).run(...[r.codigo, sit, now(), ...(vaiACaminho ? [now()] : []), o.id]);
    if (vaiACaminho) {
      const c = db.prepare('SELECT name FROM companies WHERE id = ?').get(o.company_id) || {};
      hub.send(o.buyer_id, 'order', { id: o.id, company: c.name, status: 'A caminho' });
    }
    return db.prepare(`${ORDER_SQL} WHERE o.id = ?`).get(o.id);
  }
  r.post('/orders/:id/rastreio', async ({ user, params }) => {
    const o = db.prepare('SELECT o.* FROM orders o JOIN companies c ON c.id = o.company_id WHERE o.id = ? AND (o.buyer_id = ? OR c.owner_id = ?)').get(String(params.id), user.id, user.id);
    if (!o) fail(404, 'Pedido não encontrado.');
    if (!o.me_ids) return orderView(db.prepare(`${ORDER_SQL} WHERE o.id = ?`).get(o.id));
    // No máximo uma consulta a cada 10 min por pedido.
    if (o.rastreio_em && now() - o.rastreio_em < 10 * 60000) return orderView(db.prepare(`${ORDER_SQL} WHERE o.id = ?`).get(o.id));
    try {
      return orderView(await atualizarRastreio(o));
    } catch (e) {
      return orderView(db.prepare(`${ORDER_SQL} WHERE o.id = ?`).get(o.id));
    }
  });
  // De tempos em tempos (app.js): confere o rastreio dos pedidos com etiqueta ainda não entregues.
  deps.conferirRastreios = async () => {
    const lista = db.prepare("SELECT * FROM orders WHERE me_ids IS NOT NULL AND status NOT IN ('Entregue','Cancelado') AND COALESCE(rastreio_status,'') NOT IN ('entregue','cancelada') AND (rastreio_em IS NULL OR rastreio_em < ?) LIMIT 50").all(now() - 2 * 3600000);
    for (const o of lista) await atualizarRastreio(o).catch(() => {});
    return lista.length;
  };

  // O cliente cancela enquanto a loja ainda não começou a preparar (status "Recebido").
  // Quem cancela paga as taxas: a comissão do Realyz e a taxa de proteção ficam retidas;
  // volta o valor dos produtos menos a comissão. A loja devolve o que recebeu (não perde nada).
  r.post('/orders/:id/cancelar', ({ user, params }) => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ? AND buyer_id = ?').get(params.id, user.id);
    if (!o) fail(404, 'Pedido não encontrado.');
    if (o.status !== 'Recebido') fail(409, o.status === 'Cancelado' ? 'Este pedido já está cancelado.' : 'A loja já começou a preparar: não dá mais para cancelar. Se houver problema, use a Garantia Realyz.');
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(o.company_id);
    // O frete volta inteiro (nada foi despachado ainda).
    const back = o.total - o.fee - (o.desconto_prestador || 0) + (o.frete || 0); // o que volta para o cliente
    const toGift = Math.min(o.from_gift, back); // créditos de presente voltam como presente (não viram saque)
    tx(db, () => {
      wallet.move(c.owner_id, 'saldo', -(o.total - o.fee - (o.desconto_prestador || 0)), 'Vendas', `Pedido ${o.id} cancelado pelo cliente`, o.id);
      rede.estornar(o.id, 'pedido');
      if (o.frete) wallet.move('realys', 'saldo', -o.frete, 'Frete', `Pedido ${o.id} cancelado pelo cliente (frete devolvido)`, o.id);
      if (toGift) wallet.move(o.buyer_id, 'presente', toGift, 'Estorno', `Pedido ${o.id} cancelado (taxas retidas)`, o.id);
      if (back - toGift) wallet.move(o.buyer_id, 'saldo', back - toGift, 'Estorno', `Pedido ${o.id} cancelado (taxas retidas)`, o.id);
      for (const i of db.prepare('SELECT product_id, qty FROM order_items WHERE order_id = ?').all(o.id)) db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(i.qty, i.product_id);
      // NF-e do produto ainda na fila não sai mais; já emitida, pede o cancelamento ao emissor.
      db.prepare("UPDATE fiscal_notas SET status = CASE WHEN status = 'emitida' THEN 'cancelamento' ELSE 'cancelada' END, updated_at = ? WHERE tipo = 'nfe' AND ref = ? AND status IN ('fila','erro','emitida')").run(now(), o.id);
      db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run('Cancelado', now(), o.id);
    });
    hub.send(c.owner_id, 'order', { id: o.id, buyer: user.name, status: 'Cancelado' });
    return { ...orderView(db.prepare(`${ORDER_SQL} WHERE o.id = ?`).get(o.id)), refunded: toReais(back), feesKept: toReais(o.fee + (o.protection || 0)) };
  });

  // Painel da empresa: vendas por dia (últimos 7 dias).
  r.get('/companies/me/sales', ({ user }) => {
    const c = myCompany(user);
    const since = now() - 7 * 86400000;
    const rows = db.prepare(`SELECT created_at, total FROM orders WHERE company_id = ? AND status != 'Cancelado' AND created_at >= ?`).all(c.id, since);
    const days = {};
    for (let i = 6; i >= 0; i--) days[new Date(now() - i * 86400000).toISOString().slice(0, 10)] = 0;
    for (const o of rows) {
      const d = new Date(o.created_at).toISOString().slice(0, 10);
      if (d in days) days[d] += o.total;
    }
    return Object.entries(days).map(([day, total]) => ({ day, total: toReais(total) }));
  });
}
