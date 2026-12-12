// Sympla → Eventos do Realyz (vitrine).
// A casa noturna ou produtora cola a chave da conta Sympla dela no painel (Minha Conta › Integrações
// na Sympla). A chave fica cifrada no banco e só serve para LER as festas publicadas; o Realyz nunca
// lê participantes nem pedidos. As festas futuras, públicas e não canceladas aparecem nos Eventos com
// o aviso "Ingresso na Sympla": a compra é feita lá, e o dinheiro vai para o produtor pela Sympla.
// Releitura sozinha a cada 30 min. Desligar apaga a chave e as festas.
import { buscarJson as buscarJsonPadrao } from './acervoFontes.js';
import { fail, now } from './http.js';
import { tx } from './db.js';

const API = 'https://api.sympla.com.br/public/v1.6.0/events';
const HORA = 3600000;
const corta = (t, n) => {
  const s = String(t || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
};
// "AAAA-MM-DDT00:00:00" de hoje em Brasília (a Sympla lê o "from" no fuso pedido).
const hojeSP = (ms) => new Date(ms - 3 * HORA).toISOString().slice(0, 10) + 'T00:00:00';

export function doSympla(e) {
  if (!e || !e.id || !e.name || !e.url) return null;
  if (Number(e.published) !== 1 || Number(e.cancelled) === 1 || Number(e.private_event) === 1) return null;
  const inicio = Date.parse(e.start_date);
  if (!Number.isFinite(inicio)) return null;
  const fim = e.end_date ? Date.parse(e.end_date) : null;
  const a = e.address || {};
  if (!/^https:\/\//.test(String(e.url))) return null;
  return {
    id: 'sy_' + String(e.id).replace(/[^\w-]/g, '').slice(0, 40),
    titulo: corta(e.name, 90),
    detalhe: corta(e.detail, 400),
    inicio,
    fim: Number.isFinite(fim) ? fim : null,
    local: corta([a.name, [a.address, a.address_num].filter(Boolean).join(', '), a.neighborhood].filter(Boolean).join(' · '), 160),
    cidade: corta(a.city, 60),
    uf: corta(a.state, 2).toUpperCase(),
    capa: /^https:\/\//.test(String(e.image || '')) ? String(e.image).slice(0, 500) : null,
    url: String(e.url).slice(0, 500),
    categoria: e.category_prim && e.category_prim.name ? corta(e.category_prim.name, 40) : null,
  };
}

export function makeSympla({ db, cipher, buscar = buscarJsonPadrao, agora = () => Date.now() } = {}) {
  // Lê as festas da conta (até 5 páginas de 100). Chave recusada: erro com a mensagem para o dono.
  const ler = async (token) => {
    const out = [];
    let cursor = null;
    for (let pag = 0; pag < 5; pag++) {
      const url =
        `${API}?published=published&timezone=America%2FSao_Paulo&sort=asc&field_sort=start_date&page_size=100` +
        `&from=${encodeURIComponent(hojeSP(agora()))}` + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');
      let r;
      try {
        r = await buscar(url, { headers: { s_token: token }, timeoutMs: 20000 });
      } catch (e) {
        if (/HTTP 40[13]/.test(e.message || '')) throw new Error('A Sympla recusou a chave. Gere uma nova em Minha Conta › Integrações e cole de novo.');
        throw new Error('A Sympla não respondeu agora. Tentamos de novo em 30 minutos.');
      }
      for (const e of (r && r.data) || []) {
        const x = doSympla(e);
        if (x) out.push(x);
      }
      cursor = r && r.pagination && r.pagination.next_cursor;
      if (!cursor) break;
    }
    return out;
  };

  const gravar = (companyId, eventos) =>
    tx(db, () => {
      db.prepare('DELETE FROM sympla_eventos WHERE company_id = ?').run(companyId);
      const ins = db.prepare(
        'INSERT OR REPLACE INTO sympla_eventos (id, company_id, titulo, detalhe, inicio, fim, local, cidade, uf, capa, url, categoria, atualizado_em) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      );
      for (const e of eventos) ins.run(e.id, companyId, e.titulo, e.detalhe, e.inicio, e.fim, e.local, e.cidade, e.uf, e.capa, e.url, e.categoria, now());
      db.prepare('UPDATE sympla_contas SET ultima_leitura = ?, erro = NULL, eventos = ? WHERE company_id = ?').run(now(), eventos.length, companyId);
    });

  const status = (companyId) => {
    const c = db.prepare('SELECT * FROM sympla_contas WHERE company_id = ?').get(companyId);
    if (!c) return { ligada: false };
    return { ligada: true, ligadaEm: c.ligada_em, ultimaLeitura: c.ultima_leitura, erro: c.erro || null, eventos: c.eventos };
  };

  const ligar = async (companyId, token) => {
    const t = String(token || '').trim();
    if (t.length < 20 || t.length > 200 || /\s/.test(t)) fail(400, 'Essa não parece uma chave da Sympla. Copie de Minha Conta › Integrações, na Sympla.');
    if (!cipher || !cipher.hasKey) fail(503, 'O servidor ainda não tem a chave de proteção configurada. Fale com o suporte do Realyz.');
    let eventos;
    try {
      eventos = await ler(t); // confere a chave antes de guardar
    } catch (e) {
      fail(400, e.message);
    }
    db.prepare('INSERT OR REPLACE INTO sympla_contas (company_id, token, ligada_em, ultima_leitura, erro, eventos) VALUES (?,?,?,?,NULL,0)').run(
      companyId, cipher.seal(Buffer.from(t, 'utf8')), now(), null,
    );
    gravar(companyId, eventos);
    return status(companyId);
  };

  const desligar = (companyId) =>
    tx(db, () => {
      db.prepare('DELETE FROM sympla_eventos WHERE company_id = ?').run(companyId);
      db.prepare('DELETE FROM sympla_contas WHERE company_id = ?').run(companyId);
      return { ligada: false };
    });

  const atualizar = async (companyId) => {
    const c = db.prepare('SELECT * FROM sympla_contas WHERE company_id = ?').get(companyId);
    if (!c) return { ligada: false };
    try {
      gravar(companyId, await ler(cipher.open(c.token).toString('utf8')));
    } catch (e) {
      db.prepare('UPDATE sympla_contas SET erro = ? WHERE company_id = ?').run(String(e.message || 'Falhou.').slice(0, 200), companyId);
    }
    return status(companyId);
  };

  const atualizarTodas = async () => {
    for (const { company_id } of db.prepare('SELECT company_id FROM sympla_contas').all()) await atualizar(company_id);
  };

  // Vitrine: festas a partir de agora (até 6 h depois do começo, para a festa que já começou).
  const listar = ({ cidade } = {}) => {
    const desde = agora() - 6 * HORA;
    const c = String(cidade || '').trim();
    const rows = db
      .prepare(
        `SELECT s.*, co.name AS empresa FROM sympla_eventos s JOIN companies co ON co.id = s.company_id
         WHERE COALESCE(s.fim, s.inicio) >= ? ${c ? 'AND s.cidade = ? COLLATE NOCASE' : ''} ORDER BY s.inicio LIMIT 100`,
      )
      .all(...(c ? [desde, c] : [desde]));
    return rows.map((s) => ({
      id: s.id, empresa: s.empresa, titulo: s.titulo, detalhe: s.detalhe, inicio: s.inicio, fim: s.fim,
      local: s.local, cidade: s.cidade, uf: s.uf, capa: s.capa, url: s.url, categoria: s.categoria, fonte: 'sympla',
    }));
  };

  return { ligar, desligar, atualizar, atualizarTodas, status, listar };
}
