// Bling (ERP) → Shop do Realyz. Serve para a loja que vende por dropshipping (ex.: WeDrop, que trabalha
// pelo Bling): o catálogo do fornecedor já está no Bling da loja, então o Realyz lê de lá.
//
// Como funciona:
//  1. A loja toca em "Ligar o Bling" no painel. O app abre a tela de autorização do Bling (OAuth 2.0).
//  2. O Bling devolve para https://api.realyz.com.br/bling/retorno com um código, que vira o token da loja.
//     O token fica cifrado no banco e se renova sozinho (refresh token vale 30 dias, renovado a cada uso).
//  3. "Importar produtos": lê os produtos ativos do Bling (nome, preço, estoque, foto) e cria ou atualiza
//     os produtos da loja no Shop. A loja pode somar uma margem (%) por cima do preço do Bling.
//     Produto que saiu do Bling fica inativo no Shop. Releitura sozinha a cada 2 horas (estoque e preço).
//  4. Pedido pago no Realyz com produto do Bling: o servidor cria o contato do cliente e o pedido de venda
//     no Bling. A WeDrop (ou o fornecedor ligado ao Bling) separa e despacha.
//  5. O rastreio que o fornecedor lança no Bling volta para o pedido no Realyz (conferido a cada 2 horas).
//
// Ligar: criar o aplicativo na Central de Extensões do Bling (área do desenvolvedor), com o link de
// redirecionamento acima e os escopos de Produtos, Estoques, Contatos e Pedidos de venda; pôr no .env
// BLING_CLIENT_ID, BLING_CLIENT_SECRET e BLING_REDIRECT_URI.
import { randomBytes } from 'node:crypto';
import { fail, now, newId } from './http.js';
import { tx } from './db.js';
import { classificar, semAcento } from './classificar.js';

const API = 'https://api.bling.com.br/Api/v3';
const AUTORIZAR = 'https://www.bling.com.br/Api/v3/oauth/authorize';
const MIN = 60000;
const so = (v) => String(v || '').replace(/\D/g, '');
const corta = (t, n) => {
  const s = String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
};
const dataBR = (ms) => new Date(ms - 3 * 3600000).toISOString().slice(0, 10);

export function makeBling({ db, cfg = {}, cipher, hub, http = (...a) => fetch(...a), agora = () => Date.now() }) {
  const ligado = () => !!(cfg.blingClientId && cfg.blingClientSecret);
  const redirect = () => cfg.blingRedirect || (cfg.publicUrl ? `${cfg.publicUrl}/bling/retorno` : '');
  const basic = () => 'Basic ' + Buffer.from(`${cfg.blingClientId}:${cfg.blingClientSecret}`).toString('base64');
  const conta = (companyId) => db.prepare('SELECT * FROM bling_contas WHERE company_id = ?').get(companyId);
  const abre = (v) => cipher.open(v).toString('utf8');
  const fecha = (v) => cipher.seal(Buffer.from(String(v), 'utf8'));

  async function pedirToken(params) {
    const r = await http(`${API}/oauth/token`, {
      method: 'POST',
      headers: { Authorization: basic(), 'Content-Type': 'application/x-www-form-urlencoded', Accept: '1.0' },
      body: new URLSearchParams(params).toString(),
      signal: AbortSignal.timeout(20000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error((j.error && (j.error.description || j.error.message || j.error)) || j.error_description || `Bling recusou (HTTP ${r.status})`);
    return j;
  }
  const guardar = (companyId, j) => {
    const t = agora();
    db.prepare(`INSERT INTO bling_contas (company_id, access_token, refresh_token, expira_em, ligada_em) VALUES (?,?,?,?,?)
      ON CONFLICT(company_id) DO UPDATE SET access_token = excluded.access_token, refresh_token = excluded.refresh_token, expira_em = excluded.expira_em, erro = NULL`)
      .run(companyId, fecha(j.access_token), fecha(j.refresh_token), t + (Number(j.expires_in) || 21600) * 1000, t);
  };

  // Link para a loja autorizar (state guardado 15 min, para o retorno saber de qual loja é).
  function linkAutorizar(companyId) {
    if (!ligado()) fail(503, 'A ligação com o Bling ainda não está ativa no servidor do Realyz.');
    const state = randomBytes(18).toString('base64url');
    db.prepare('DELETE FROM bling_estados WHERE created_at < ?').run(agora() - 15 * MIN);
    db.prepare('INSERT INTO bling_estados (state, company_id, created_at) VALUES (?,?,?)').run(state, companyId, agora());
    const q = new URLSearchParams({ response_type: 'code', client_id: cfg.blingClientId, state });
    if (redirect()) q.set('redirect_uri', redirect());
    return { url: `${AUTORIZAR}?${q}` };
  }

  // Volta do Bling com ?code=...&state=...
  async function retorno({ code, state }) {
    const e = state && db.prepare('SELECT * FROM bling_estados WHERE state = ?').get(String(state));
    if (!e || agora() - e.created_at > 15 * MIN) return { ok: false, msg: 'O link expirou. Volte ao app e toque em "Ligar o Bling" de novo.' };
    db.prepare('DELETE FROM bling_estados WHERE state = ?').run(e.state);
    if (!code) return { ok: false, msg: 'O Bling não autorizou a ligação.' };
    try {
      guardar(e.company_id, await pedirToken({ grant_type: 'authorization_code', code: String(code) }));
    } catch (err) {
      return { ok: false, msg: `Não deu para ligar: ${err.message}` };
    }
    importar(e.company_id).catch(() => {});
    return { ok: true, msg: 'Bling ligado ao Realyz! Os produtos já estão sendo importados. Pode voltar ao app.' };
  }

  async function token(companyId) {
    const c = conta(companyId);
    if (!c) fail(409, 'Ligue o Bling primeiro.', 'bling_desligado');
    if (c.expira_em - agora() > 5 * MIN) return abre(c.access_token);
    try {
      const j = await pedirToken({ grant_type: 'refresh_token', refresh_token: abre(c.refresh_token) });
      guardar(companyId, j);
      return j.access_token;
    } catch (err) {
      db.prepare('UPDATE bling_contas SET erro = ? WHERE company_id = ?').run('Autorização do Bling venceu. Ligue o Bling de novo.', companyId);
      fail(409, 'A autorização do Bling venceu. Toque em "Ligar o Bling" de novo.', 'bling_reautorizar');
    }
  }
  async function chamar(companyId, method, path, body) {
    const tk = await token(companyId);
    const r = await http(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${tk}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30000),
    });
    if (r.status === 429) throw Object.assign(new Error('Bling pediu para esperar (limite de chamadas).'), { esperar: true });
    const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
    if (!r.ok) {
      const er = j.error || {};
      const campos = Array.isArray(er.fields) ? er.fields.map((f) => f.msg || f.element).filter(Boolean).join('; ') : '';
      throw new Error(corta(`${er.description || er.message || `HTTP ${r.status}`}${campos ? ': ' + campos : ''}`, 300));
    }
    return j;
  }
  const pausa = (ms) => new Promise((res) => setTimeout(res, ms));

  // Produto do Bling → campos do produto no Realyz.
  const doBling = (p, margem) => {
    const preco = Number(p.preco);
    if (!p.id || !p.nome || !Number.isFinite(preco) || preco <= 0) return null;
    if (p.situacao && p.situacao !== 'A') return null;
    const estoque = Math.max(0, Math.floor(Number(p.estoque && (p.estoque.saldoVirtualTotal ?? p.estoque.saldoFisicoTotal)) || 0));
    return {
      bling_id: String(p.id),
      name: corta(p.nome, 120),
      description: corta(p.descricaoCurta || p.descricao || '', 1500),
      price: Math.round(preco * (1 + (Number(margem) || 0) / 100) * 100),
      custo: Number.isFinite(Number(p.precoCusto)) ? Math.round(Number(p.precoCusto) * 100) : null,
      stock: estoque,
      photo: /^https:\/\//.test(String(p.imagemURL || '')) ? String(p.imagemURL).slice(0, 500) : null,
    };
  };

  // Lê todos os produtos ativos (até 50 páginas de 100) e grava na loja.
  async function importar(companyId) {
    const c = conta(companyId);
    if (!c) fail(409, 'Ligue o Bling primeiro.', 'bling_desligado');
    const vistos = new Set();
    let novos = 0;
    let atualizados = 0;
    try {
      for (let pagina = 1; pagina <= 50; pagina++) {
        let j;
        try {
          j = await chamar(companyId, 'GET', `/produtos?pagina=${pagina}&limite=100&criterio=2&tipo=P`);
        } catch (e) {
          if (e.esperar) {
            await pausa(1500);
            pagina--;
            continue;
          }
          throw e;
        }
        const lista = Array.isArray(j.data) ? j.data : [];
        tx(db, () => {
          for (const p of lista) {
            const v = doBling(p, c.margem_pct);
            if (!v) continue;
            vistos.add(v.bling_id);
            const ja = db.prepare('SELECT id FROM products WHERE company_id = ? AND bling_id = ?').get(companyId, v.bling_id);
            if (ja) {
              db.prepare('UPDATE products SET name = ?, description = ?, price = ?, stock = ?, photo = COALESCE(?, photo), bling_custo = ?, bling_fora = 0, active = CASE WHEN bling_escondido = 1 THEN 0 ELSE 1 END WHERE id = ?')
                .run(v.name, v.description, v.price, v.stock, v.photo, v.custo, ja.id);
              atualizados++;
            } else {
              const set = classificar(v.name, v.description) || { setor: 'varios', grupo: null };
              db.prepare('INSERT INTO products (id, company_id, name, description, category, price, stock, photo, active, created_at, bling_id, bling_custo, bling_escondido, setor, grupo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
                .run(newId('p'), companyId, v.name, v.description, 'Vários', v.price, v.stock, v.photo, c.escolher ? 0 : 1, agora(), v.bling_id, v.custo, c.escolher ? 1 : 0, set.setor, set.grupo);
              novos++;
            }
          }
        });
        if (lista.length < 100) break;
        await pausa(400); // o Bling aceita poucas chamadas por segundo
      }
      // Saiu do Bling (ou foi desativado): sai do Shop.
      const doBlingNaLoja = db.prepare('SELECT id, bling_id, active FROM products WHERE company_id = ? AND bling_id IS NOT NULL AND bling_fora = 0').all(companyId);
      let inativos = 0;
      for (const p of doBlingNaLoja) if (!vistos.has(p.bling_id)) {
        db.prepare('UPDATE products SET active = 0, bling_fora = 1 WHERE id = ?').run(p.id);
        if (p.active) inativos++;
      }
      db.prepare('UPDATE bling_contas SET ultima_leitura = ?, produtos = ?, erro = NULL WHERE company_id = ?').run(agora(), vistos.size, companyId);
      return { produtos: vistos.size, novos, atualizados, inativos };
    } catch (e) {
      db.prepare('UPDATE bling_contas SET erro = ? WHERE company_id = ?').run(corta(e.message, 300), companyId);
      throw e;
    }
  }

  // Contato do cliente no Bling (procura pelo CPF/CNPJ; se não tiver, cria).
  async function contatoDe(companyId, cliente, destino) {
    const doc = so(cliente.doc);
    if (doc) {
      const ach = await chamar(companyId, 'GET', `/contatos?numeroDocumento=${doc}`).catch(() => null);
      if (ach && Array.isArray(ach.data) && ach.data[0]) return ach.data[0].id;
    }
    const d = destino || {};
    const j = await chamar(companyId, 'POST', '/contatos', {
      nome: corta(cliente.name, 120) || 'Cliente Realyz',
      tipo: doc.length === 14 ? 'J' : 'F',
      numeroDocumento: doc || undefined,
      situacao: 'A',
      email: cliente.email || undefined,
      celular: so(d.telefone || cliente.phone) || undefined,
      endereco: d.rua ? { geral: { endereco: d.rua, numero: d.numero, complemento: d.complemento || '', bairro: d.bairro, municipio: d.cidade, uf: d.uf, cep: so(d.cep) } } : undefined,
    });
    return j.data && j.data.id;
  }

  // Pedido pago no Realyz → pedido de venda no Bling (só os itens que vieram do Bling).
  async function enviarPedido(orderId) {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!o || o.bling_pedido || o.status === 'Cancelado') return null;
    if (!conta(o.company_id) || !ligado()) return null;
    const itens = db.prepare('SELECT i.*, p.bling_id FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = ? AND p.bling_id IS NOT NULL').all(o.id);
    if (!itens.length) return null;
    const cliente = db.prepare('SELECT name, doc, email, phone FROM users WHERE id = ?').get(o.buyer_id) || {};
    let destino = null;
    try {
      destino = o.destino ? { ...JSON.parse(o.destino), cep: o.cep_destino } : null;
    } catch (e) {}
    try {
      const contato = await contatoDe(o.company_id, cliente, destino);
      const corpo = {
        contato: { id: contato },
        data: dataBR(o.created_at),
        numeroLoja: o.id,
        itens: itens.map((i) => ({ produto: { id: Number(i.bling_id) || i.bling_id }, quantidade: i.qty, valor: i.price / 100, descricao: i.name })),
        observacoes: corta(`Pedido ${o.id} pelo Realyz. Entregar em: ${o.address || ''}`, 900),
      };
      if (destino && destino.rua) {
        corpo.transporte = {
          frete: (o.frete || 0) / 100,
          etiqueta: { nome: corta(cliente.name, 120), endereco: destino.rua, numero: destino.numero, complemento: destino.complemento || '', municipio: destino.cidade, uf: destino.uf, cep: so(destino.cep), bairro: destino.bairro },
        };
      }
      const j = await chamar(o.company_id, 'POST', '/pedidos/vendas', corpo);
      const id = j.data && j.data.id;
      db.prepare("UPDATE orders SET bling_pedido = ?, bling_status = 'enviado' WHERE id = ?").run(String(id), o.id);
      return { blingPedido: id };
    } catch (e) {
      db.prepare('UPDATE orders SET bling_status = ? WHERE id = ?').run(corta('erro: ' + e.message, 300), o.id);
      const dono = db.prepare('SELECT owner_id FROM companies WHERE id = ?').get(o.company_id);
      if (hub && dono) hub.send(dono.owner_id, 'bling-erro', { orderId: o.id, erro: corta(e.message, 200) });
      return { erro: e.message };
    }
  }

  // Rastreio lançado no Bling → pedido no Realyz.
  async function conferirRastreios() {
    const lista = db.prepare("SELECT * FROM orders WHERE bling_pedido IS NOT NULL AND status NOT IN ('Entregue','Cancelado') AND rastreio IS NULL LIMIT 50").all();
    let n = 0;
    for (const o of lista) {
      try {
        const j = await chamar(o.company_id, 'GET', `/pedidos/vendas/${o.bling_pedido}`);
        const vols = (j.data && j.data.transporte && j.data.transporte.volumes) || [];
        const cod = vols.map((v) => v.codigoRastreamento).find(Boolean);
        if (cod) {
          db.prepare("UPDATE orders SET rastreio = ?, bling_status = 'despachado', status = CASE WHEN status IN ('Recebido','Preparando') THEN 'A caminho' ELSE status END WHERE id = ?").run(corta(cod, 60), o.id);
          if (hub) hub.send(o.buyer_id, 'order', { id: o.id, status: 'A caminho', rastreio: cod });
          n++;
        }
        await pausa(400);
      } catch (e) {}
    }
    return n;
  }
  // Pedidos que deram erro ao ir para o Bling: tenta de novo.
  async function reenviarComErro() {
    const lista = db.prepare("SELECT id FROM orders WHERE bling_pedido IS NULL AND bling_status LIKE 'erro%' AND status NOT IN ('Cancelado') AND created_at > ? LIMIT 20").all(agora() - 3 * 86400000);
    for (const o of lista) {
      db.prepare('UPDATE orders SET bling_status = NULL WHERE id = ?').run(o.id);
      await enviarPedido(o.id);
    }
    return lista.length;
  }

  function status(companyId) {
    const c = conta(companyId);
    const pedidos = db.prepare("SELECT COUNT(*) n, SUM(CASE WHEN bling_status LIKE 'erro%' THEN 1 ELSE 0 END) e FROM orders WHERE company_id = ? AND bling_status IS NOT NULL").get(companyId);
    return {
      disponivel: ligado(),
      ligado: !!c,
      margem: c ? c.margem_pct : 0,
      escolher: !!(c && c.escolher), // true: produto novo do fornecedor chega escondido e a loja escolhe
      naLoja: db.prepare('SELECT COUNT(*) n FROM products WHERE company_id = ? AND bling_id IS NOT NULL AND active = 1').get(companyId).n,
      produtos: c ? c.produtos : 0,
      ultimaLeitura: c ? c.ultima_leitura : null,
      erro: c ? c.erro : null,
      pedidosEnviados: pedidos.n || 0,
      pedidosComErro: pedidos.e || 0,
    };
  }
  function margem(companyId, pct) {
    const v = Number(String(pct).replace(',', '.'));
    if (!Number.isFinite(v) || v < 0 || v > 300) fail(400, 'Margem entre 0% e 300%.');
    if (!conta(companyId)) fail(409, 'Ligue o Bling primeiro.');
    db.prepare('UPDATE bling_contas SET margem_pct = ? WHERE company_id = ?').run(v, companyId);
    return status(companyId);
  }
  // Escolher os produtos: novos chegam escondidos até a loja mandar mostrar. Os que já estão à venda ficam.
  function escolher(companyId, on) {
    if (!conta(companyId)) fail(409, 'Ligue o Bling primeiro.');
    db.prepare('UPDATE bling_contas SET escolher = ? WHERE company_id = ?').run(on ? 1 : 0, companyId);
    return status(companyId);
  }
  // Catálogo do fornecedor para a loja escolher. filtro: todos | loja | fora | prejuizo.
  // lucro = preço no Realyz menos o custo do fornecedor (antes das taxas, do frete e dos impostos).
  function catalogo(companyId, { q, filtro, pular } = {}) {
    const onde = ['company_id = ?', 'bling_id IS NOT NULL', 'bling_fora = 0'];
    const args = [companyId];
    for (const w of semAcento(q).split(/\s+/).filter(Boolean).slice(0, 6)) {
      onde.push("sem_acento(name) LIKE ? ESCAPE '!'");
      args.push(`%${w.replace(/[!%_]/g, '!$&')}%`);
    }
    if (filtro === 'loja') onde.push('active = 1');
    if (filtro === 'fora') onde.push('active = 0');
    if (filtro === 'prejuizo') onde.push('bling_custo > 0 AND price <= bling_custo');
    const total = db.prepare(`SELECT COUNT(*) n FROM products WHERE ${onde.join(' AND ')}`).get(...args).n;
    const itens = db.prepare(`SELECT id, name, price, bling_custo, stock, photo, active, setor, grupo FROM products WHERE ${onde.join(' AND ')} ORDER BY active DESC, stock > 0 DESC, name LIMIT 40 OFFSET ?`)
      .all(...args, Math.max(0, Math.floor(Number(pular)) || 0))
      .map((p) => ({ id: p.id, nome: p.name, preco: p.price / 100, custo: p.bling_custo ? p.bling_custo / 100 : null, lucro: p.bling_custo ? (p.price - p.bling_custo) / 100 : null, estoque: p.stock, foto: p.photo, naLoja: !!p.active, setor: p.setor, grupo: p.grupo }));
    return { total, itens };
  }
  function mostrar(companyId, ids, on) {
    const lista = (Array.isArray(ids) ? ids : []).map(String).slice(0, 200);
    if (!lista.length) fail(400, 'Escolha pelo menos um produto.');
    let n = 0;
    tx(db, () => {
      const up = db.prepare('UPDATE products SET active = ?, bling_escondido = ? WHERE id = ? AND company_id = ? AND bling_id IS NOT NULL AND bling_fora = 0');
      for (const id of lista) n += up.run(on ? 1 : 0, on ? 0 : 1, id, companyId).changes;
    });
    return { mudou: n, ...status(companyId) };
  }
  function desligar(companyId) {
    db.prepare('DELETE FROM bling_contas WHERE company_id = ?').run(companyId);
    db.prepare('UPDATE products SET active = 0 WHERE company_id = ? AND bling_id IS NOT NULL').run(companyId);
    return status(companyId);
  }

  async function rodada() {
    for (const c of db.prepare('SELECT company_id FROM bling_contas WHERE erro IS NULL OR erro NOT LIKE ?').all('Autorização%')) {
      await importar(c.company_id).catch(() => {});
    }
    await reenviarComErro().catch(() => {});
    await conferirRastreios().catch(() => {});
  }
  let timer = null;
  const start = () => {
    if (timer || !ligado()) return;
    timer = setInterval(() => rodada().catch(() => {}), 2 * 3600000);
    timer.unref?.();
  };
  const stop = () => timer && (clearInterval(timer), (timer = null));

  return { ligado, linkAutorizar, retorno, importar, enviarPedido, conferirRastreios, status, margem, escolher, catalogo, mostrar, desligar, start, stop, rodada };
}
