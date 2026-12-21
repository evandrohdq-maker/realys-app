// Licitações abertas para os prestadores e fornecedores do Realyz.
//
// Fonte: API de consulta do PNCP (Portal Nacional de Contratações Públicas), pública e sem cadastro:
//   GET https://pncp.gov.br/api/consulta/v1/contratacoes/proposta?dataFinal=AAAAMMDD&codigoModalidadeContratacao=N&uf=RS&pagina=1&tamanhoPagina=50
// Ela devolve as contratações que ainda recebem propostas. O servidor lê de tempos em tempos e guarda;
// o app só conversa com o Realyz (nunca com o governo direto).
//
// Cuidado conhecido: a API aceita "palavraChave" e ignora sem avisar. Por isso o filtro por palavra é
// feito aqui, no texto guardado (sem acento, minúsculo).
//
// Quem usa:
//  - Grátis: vê as licitações da cidade dele (1 cidade) e recebe um resumo por dia.
//  - Plano Licitante (R$ 29,90/mês, pela carteira): participar (orçar) dos pedidos dos órgãos do Realyz;
//    várias cidades ou o estado inteiro, aviso na hora
//    para cada licitação nova que bate com as palavras dele e checklist de documentos.
// As licitações são informação pública: vender o aviso rápido não tira a vez de ninguém na disputa
// (é o que fazem os sites de alerta de licitação). Os pedidos de orçamento dos órgãos DENTRO do Realyz
// seguem outra regra (aviso igual para todos): ver orcamentosPublicos.js.
import { buscarJson as buscarJsonPadrao } from './acervoFontes.js';
import { fail, newId, now, toReais } from './http.js';
import { tx } from './db.js';
import { tetoMei } from './fiscal/impostos.js';

const DIA = 86400000;
const HORA = 3600000;
export const PLANO_LICITANTE = { nome: 'Licitante', cents: 2990, dias: 30 };
export const CIDADES_GRATIS = 1;
export const CIDADES_PLANO = 30;
// Modalidades que interessam a prestador e fornecedor (código do PNCP → nome).
export const MODALIDADES = {
  8: 'Dispensa',
  6: 'Pregão eletrônico',
  7: 'Pregão presencial',
  4: 'Concorrência eletrônica',
  5: 'Concorrência presencial',
  12: 'Credenciamento',
};
// Documentos que quase toda licitação pede (o edital sempre manda; isto é o básico para deixar pronto).
export const DOCUMENTOS_BASICOS = [
  { id: 'cnpj', nome: 'Cartão CNPJ atualizado', onde: 'Receita Federal (gratuito)' },
  { id: 'contrato', nome: 'Contrato social ou Certificado do MEI (CCMEI)', onde: 'Junta Comercial ou Portal do Empreendedor' },
  { id: 'federal', nome: 'Certidão negativa federal e da dívida ativa da União', onde: 'Receita Federal (gratuito)' },
  { id: 'estadual', nome: 'Certidão negativa estadual', onde: 'Secretaria da Fazenda do estado (gratuito)' },
  { id: 'municipal', nome: 'Certidão negativa municipal', onde: 'Prefeitura da sua cidade' },
  { id: 'fgts', nome: 'Certificado de regularidade do FGTS (CRF)', onde: 'Caixa (gratuito)' },
  { id: 'trabalhista', nome: 'Certidão negativa de débitos trabalhistas (CNDT)', onde: 'TST (gratuito)' },
  { id: 'falencia', nome: 'Certidão negativa de falência', onde: 'Fórum / Tribunal de Justiça do estado' },
  { id: 'sicaf', nome: 'Cadastro no SICAF / Compras.gov.br (para compras federais e muitas prefeituras)', onde: 'gov.br (gratuito, conta prata ou ouro)' },
];

// Tira acento e deixa minúsculo, para comparar palavras.
export const normal = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const corta = (t, n) => {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
};
// "2026-12-21T08:59:00" é hora de Brasília (o PNCP não manda fuso).
const dataBR = (s) => {
  if (!s) return null;
  const t = Date.parse(String(s).slice(0, 19) + '-03:00');
  return Number.isFinite(t) ? t : null;
};
const aaaammdd = (ms) => new Date(ms - 3 * HORA).toISOString().slice(0, 10).replace(/-/g, '');
const hojeBR = (ms) => new Date(ms - 3 * HORA).toISOString().slice(0, 10);

// Uma contratação do PNCP → linha da tabela (ou null se faltar o essencial).
export function doPncp(c, modalidade) {
  if (!c || !c.numeroControlePNCP || !c.objetoCompra) return null;
  const o = c.orgaoEntidade || {};
  const u = c.unidadeOrgao || {};
  const fim = dataBR(c.dataEncerramentoProposta);
  if (!fim || !u.codigoIbge) return null;
  if (c.situacaoCompraId && Number(c.situacaoCompraId) !== 1) return null; // suspensa, revogada, anulada
  const cnpj = String(o.cnpj || '').replace(/\D/g, '');
  const link = /^https:\/\//.test(String(c.linkSistemaOrigem || '')) ? String(c.linkSistemaOrigem).slice(0, 500) : null;
  const objeto = corta(c.objetoCompra, 600);
  const row = {
    id: String(c.numeroControlePNCP).slice(0, 60),
    orgao_cnpj: cnpj,
    orgao_nome: corta(o.razaoSocial, 150),
    unidade: corta(u.nomeUnidade, 150),
    municipio: corta(u.municipioNome, 80),
    ibge: String(u.codigoIbge).replace(/\D/g, '').slice(0, 7),
    uf: String(u.ufSigla || '').slice(0, 2).toUpperCase(),
    modalidade: c.modalidadeNome ? corta(c.modalidadeNome, 40) : MODALIDADES[modalidade] || 'Licitação',
    objeto,
    valor_cents: Number.isFinite(Number(c.valorTotalEstimado)) && Number(c.valorTotalEstimado) > 0 ? Math.round(Number(c.valorTotalEstimado) * 100) : null,
    abertura: dataBR(c.dataAberturaProposta),
    encerramento: fim,
    link,
    link_pncp: cnpj && c.anoCompra && c.sequencialCompra ? `https://pncp.gov.br/app/editais/${cnpj}/${c.anoCompra}/${c.sequencialCompra}` : 'https://pncp.gov.br/app/editais',
  };
  row.busca = normal([row.objeto, row.orgao_nome, row.unidade, row.municipio, row.modalidade].join(' '));
  return row;
}

export function makeLicitacoes({ db, cfg = {}, wallet, hub, fiscal, buscar = buscarJsonPadrao, agora = () => Date.now() }) {
  const ufs = (cfg.licitacoesUfs && cfg.licitacoesUfs.length ? cfg.licitacoesUfs : ['RS']).map((u) => String(u).toUpperCase());
  const PAGINAS = cfg.licitacoesPaginas || 30; // por modalidade e UF (50 por página)

  // ── Plano Licitante ──
  const plano = (userId) => {
    let p = db.prepare('SELECT * FROM lic_planos WHERE user_id = ?').get(userId);
    let guarda = 0;
    while (p && p.status !== 'cancelado' && p.paid_until <= agora() && guarda++ < 12) {
      try {
        tx(db, () => {
          const ref = newId('lp');
          wallet.pay(userId, PLANO_LICITANTE.cents, 'Planos', `Plano ${PLANO_LICITANTE.nome} (mensal)`, ref);
          wallet.move('realys', 'saldo', PLANO_LICITANTE.cents, 'Planos', `Plano ${PLANO_LICITANTE.nome}`, ref);
          if (fiscal) fiscal.registrar({ origem: 'plano', ref, tomadorId: userId, valorCents: PLANO_LICITANTE.cents, descricao: 'Plano Licitante (alertas de licitação)' });
          db.prepare("UPDATE lic_planos SET paid_until = paid_until + ?, status = 'ok', updated_at = ? WHERE user_id = ?").run(PLANO_LICITANTE.dias * DIA, agora(), userId);
        });
      } catch (e) {
        db.prepare("UPDATE lic_planos SET status = 'atrasado', updated_at = ? WHERE user_id = ?").run(agora(), userId);
        break;
      }
      p = db.prepare('SELECT * FROM lic_planos WHERE user_id = ?').get(userId);
    }
    return p;
  };
  // Plano Combo da loja (loja + Licitações): o acesso vem do plano da loja em dia.
  const comboAte = (userId) => {
    try {
      const r = db.prepare("SELECT lp.paid_until FROM loja_planos lp JOIN companies c ON c.id = lp.company_id WHERE c.owner_id = ? AND lp.combo = 1 AND lp.status = 'ok' AND lp.paid_until > ?").get(userId, agora());
      return r ? r.paid_until : 0;
    } catch { return 0; }
  };
  // Cancelado continua valendo até o fim do período já pago (só não renova).
  const valeAte = (p) => (p && (p.status === 'ok' || p.status === 'cancelado') && p.paid_until > agora() ? p.paid_until : 0);
  const temPlano = (userId) => {
    if (comboAte(userId)) return true;
    return !!valeAte(plano(userId));
  };
  function assinar(userId) {
    const p = db.prepare('SELECT * FROM lic_planos WHERE user_id = ?').get(userId);
    if (comboAte(userId)) fail(409, 'As Licitações já estão no seu Plano Combo da loja.');
    if (p && p.status === 'ok' && p.paid_until > agora()) fail(409, 'Seu plano Licitante já está ativo.');
    tx(db, () => {
      const ref = newId('lp');
      wallet.pay(userId, PLANO_LICITANTE.cents, 'Planos', `Plano ${PLANO_LICITANTE.nome} (mensal)`, ref);
      wallet.move('realys', 'saldo', PLANO_LICITANTE.cents, 'Planos', `Plano ${PLANO_LICITANTE.nome}`, ref);
      if (fiscal) fiscal.registrar({ origem: 'plano', ref, tomadorId: userId, valorCents: PLANO_LICITANTE.cents, descricao: 'Plano Licitante (alertas de licitação)' });
      const t = agora();
      db.prepare(`INSERT INTO lic_planos (user_id, paid_until, status, created_at, updated_at) VALUES (?,?,'ok',?,?)
        ON CONFLICT(user_id) DO UPDATE SET paid_until = MAX(lic_planos.paid_until, ?) + ?, status = 'ok', updated_at = excluded.updated_at`).run(userId, t + PLANO_LICITANTE.dias * DIA, t, t, t, PLANO_LICITANTE.dias * DIA);
    });
    return planoView(userId);
  }
  function cancelar(userId) {
    db.prepare("UPDATE lic_planos SET status = 'cancelado', updated_at = ? WHERE user_id = ?").run(agora(), userId);
    return planoView(userId);
  }
  const planoView = (userId) => {
    const p = plano(userId);
    const combo = comboAte(userId);
    const ativo = !!combo || !!valeAte(p);
    return {
      nome: PLANO_LICITANTE.nome,
      preco: toReais(PLANO_LICITANTE.cents),
      ativo,
      combo: !!combo,
      ate: combo || (p ? p.paid_until : null),
      status: combo ? 'ok' : p ? p.status : null,
      renova: !!combo || !!(p && p.status === 'ok'),
      cidadesMax: ativo ? CIDADES_PLANO : CIDADES_GRATIS,
      inclui: ['Participar dos pedidos de orçamento dos órgãos cadastrados no Realyz (escolas, prefeituras, secretarias): o Realyz junta os 3 orçamentos e entrega ao órgão', 'Aviso na hora de cada pedido novo dos órgãos', 'Aviso na hora das licitações do governo em até 30 cidades ou no estado inteiro', 'Checklist dos documentos para participar'],
    };
  };

  // ── Preferências (cidades e palavras) ──
  const prefs = (userId) => {
    const p = db.prepare('SELECT * FROM lic_prefs WHERE user_id = ?').get(userId);
    return { cidades: p ? JSON.parse(p.cidades) : [], palavras: p ? JSON.parse(p.palavras) : [], avisos: p ? !!p.avisos : true, resumoEm: p ? p.resumo_em : null };
  };
  function salvarPrefs(userId, body = {}) {
    const max = temPlano(userId) ? CIDADES_PLANO : CIDADES_GRATIS;
    const todoEstado = !!body.todoEstado && max > 1;
    let cidades = Array.isArray(body.cidades) ? body.cidades : [];
    cidades = cidades
      .map((c) => ({ ibge: String((c && c.ibge) || '').replace(/\D/g, '').slice(0, 7), nome: corta(c && c.nome, 80) }))
      .filter((c) => c.ibge.length === 7);
    cidades = [...new Map(cidades.map((c) => [c.ibge, c])).values()];
    if (cidades.length > max) fail(402, max === 1 ? 'No grátis você acompanha 1 cidade. Com o plano Licitante, até 30 cidades ou o estado inteiro.' : `Até ${max} cidades no plano Licitante.`, 'plano_licitante');
    if (todoEstado) cidades = [{ ibge: '*', nome: 'Estado inteiro' }];
    const palavras = (Array.isArray(body.palavras) ? body.palavras : String(body.palavras || '').split(','))
      .map((w) => normal(w).replace(/[^a-z0-9 -]/g, '').trim())
      .filter((w) => w.length >= 3)
      .slice(0, 20);
    db.prepare(`INSERT INTO lic_prefs (user_id, cidades, palavras, avisos, updated_at) VALUES (?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET cidades = excluded.cidades, palavras = excluded.palavras, avisos = excluded.avisos, updated_at = excluded.updated_at`)
      .run(userId, JSON.stringify(cidades), JSON.stringify([...new Set(palavras)]), body.avisos === false ? 0 : 1, agora());
    return prefs(userId);
  }

  const view = (r) => ({
    id: r.id,
    orgao: r.orgao_nome,
    unidade: r.unidade,
    cidade: `${r.municipio}/${r.uf}`,
    ibge: r.ibge,
    modalidade: r.modalidade,
    objeto: r.objeto,
    valor: r.valor_cents != null ? toReais(r.valor_cents) : null,
    abertura: r.abertura,
    encerramento: r.encerramento,
    link: r.link || r.link_pncp,
    linkPncp: r.link_pncp,
    pedidoRealyz: pedidoDa(r.id),
  });
  // O próprio órgão está no Realyz pedindo orçamentos para esta licitação?
  const pedidoDa = (licId) => {
    try {
      const p = db.prepare("SELECT id FROM pedidos_orcamento WHERE licitacao_id = ? AND status = 'aberto' AND prazo > ? ORDER BY created_at DESC LIMIT 1").get(licId, agora());
      return p ? p.id : null;
    } catch { return null; }
  };
  const bate = (r, palavras) => !palavras.length || palavras.some((w) => r.busca.includes(w));

  // Lista para o app. Grátis: só a cidade escolhida. Plano: as cidades dele, o estado inteiro ou qualquer cidade.
  // Ver as licitações é grátis e livre: qualquer cidade, ou o estado inteiro, de qualquer ramo (o prestador
  // pode indicar para amigos). O plano Licitante é para os AVISOS (mais cidades e na hora).
  // cidade: código IBGE de uma cidade, ou "todas". Sem cidade: as cidades que a pessoa acompanha; se ainda
  // não escolheu nenhuma, o estado inteiro.
  function listar(userId, { cidade, q, limite = 60 } = {}) {
    const p = prefs(userId);
    const pago = temPlano(userId);
    let ibges = p.cidades.map((c) => c.ibge);
    if (cidade === 'todas' || cidade === '*') ibges = ['*'];
    else if (cidade) ibges = [String(cidade).replace(/\D/g, '').slice(0, 7)];
    if (!ibges.length) ibges = ['*'];
    const t = agora();
    const todo = ibges.includes('*');
    const max = Math.min(Number(limite) || 60, 200);
    const onde = todo ? 'encerramento > ?' : `encerramento > ? AND ibge IN (${ibges.map(() => '?').join(',')})`;
    const args = todo ? [t] : [t, ...ibges];
    const termos = q ? normal(q).split(/\s+/).filter((w) => w.length >= 3) : [];
    // Mais leve: para a contagem e o cartão do MEI basta o valor de cada uma; a lista completa só vem
    // das que aparecem na tela (sem puxar 2000 licitações inteiras a cada busca).
    const rows = db.prepare(`SELECT valor_cents FROM licitacoes WHERE ${onde} ORDER BY encerramento LIMIT 2000`).all(...args);
    const mei = dadosMei(userId, rows);
    const lista = termos.length
      ? db.prepare(`SELECT * FROM licitacoes WHERE ${onde} ORDER BY encerramento LIMIT 2000`).all(...args).filter((r) => termos.every((w) => r.busca.includes(w))).slice(0, max)
      : db.prepare(`SELECT * FROM licitacoes WHERE ${onde} ORDER BY encerramento LIMIT ?`).all(...args, max);
    const itens = lista.map(view);
    // Edital e link de envio da proposta só para quem assina (o prestador participa pelo Realyz).
    if (!pago) for (const it of itens) { it.linkPncp = null; it.link = null; }
    // Os "tenho interesse" da pessoa numa consulta só (não uma por licitação).
    const ints = itens.length ? db.prepare(`SELECT licitacao_id, tipo FROM lic_interesses WHERE user_id = ? AND licitacao_id IN (${itens.map(() => '?').join(',')})`).all(userId, ...itens.map((i) => i.id)) : [];
    const porId = new Map(ints.map((x) => [x.licitacao_id, x.tipo]));
    for (const it of itens) it.interesse = porId.get(it.id) || null;
    return { plano: planoView(userId), prefs: p, itens, total: rows.length, filtro: todo ? 'todas' : ibges.length === 1 ? ibges[0] : 'minhas', documentos: pago ? DOCUMENTOS_BASICOS : null, atualizadoEm: ultimaLeitura, mei };
  }

  // Dados para o MEI decidir se vale virar ME: quantas licitações abertas nas cidades dele passam do teto
  // anual do MEI (um contrato só já estouraria) e quanto ele já usou do teto pelo Realyz. ME/EPP não recebe.
  function dadosMei(userId, rows) {
    const cfgNota = db.prepare('SELECT regime FROM nota_prestador_cfg WHERE owner_id = ?').get(userId);
    if (cfgNota && cfgNota.regime === 'simples') return null;
    const trabalha = db.prepare("SELECT 1 FROM perfis_trabalho WHERE owner_id = ? AND status = 'ativo' UNION SELECT 1 FROM companies WHERE owner_id = ?").get(userId, userId);
    if (!trabalha) return null;
    const ano = new Date(agora() - 3 * HORA).getUTCFullYear();
    const teto = tetoMei(ano) * 100;
    const comValor = rows.filter((r) => r.valor_cents != null);
    const acima = comValor.filter((r) => r.valor_cents > teto);
    let usado = null;
    try {
      usado = fiscal && fiscal.meiDe ? fiscal.meiDe(userId, ano) : null;
    } catch (e) {}
    return {
      teto: toReais(teto),
      abertas: rows.length,
      comValor: comValor.length,
      acimaDoTeto: acima.length,
      pctAcima: comValor.length ? Math.round((acima.length / comValor.length) * 100) : 0,
      somaAcima: toReais(acima.reduce((s, r) => s + r.valor_cents, 0)),
      usadoPct: usado ? usado.usadoPct : null,
      recebidoAno: usado ? usado.recebido : null,
    };
  }

  // Cidades que têm licitação aberta (para o seletor do app), com a quantidade.
  const cidades = (uf) =>
    db.prepare(`SELECT ibge, municipio AS nome, uf, COUNT(*) AS abertas FROM licitacoes WHERE encerramento > ? ${uf ? 'AND uf = ?' : ''} GROUP BY ibge ORDER BY municipio`)
      .all(...(uf ? [agora(), String(uf).toUpperCase()] : [agora()]));

  const detalhe = (id) => {
    const r = db.prepare('SELECT * FROM licitacoes WHERE id = ?').get(String(id));
    if (!r) fail(404, 'Licitação não encontrada (talvez já tenha encerrado).');
    return { ...view(r), documentos: DOCUMENTOS_BASICOS };
  };

  // ── Leitura do PNCP ──
  let ultimaLeitura = null;
  let lendo = false;
  const gravar = db.prepare(`INSERT INTO licitacoes (id, orgao_cnpj, orgao_nome, unidade, municipio, ibge, uf, modalidade, objeto, valor_cents, abertura, encerramento, link, link_pncp, busca, lida_em)
    VALUES (@id, @orgao_cnpj, @orgao_nome, @unidade, @municipio, @ibge, @uf, @modalidade, @objeto, @valor_cents, @abertura, @encerramento, @link, @link_pncp, @busca, @lida_em)
    ON CONFLICT(id) DO UPDATE SET objeto = excluded.objeto, valor_cents = excluded.valor_cents, abertura = excluded.abertura, encerramento = excluded.encerramento,
      link = excluded.link, busca = excluded.busca, modalidade = excluded.modalidade`);

  async function atualizar() {
    if (lendo) return { ocupado: true };
    lendo = true;
    const t0 = agora();
    let novas = 0;
    let lidas = 0;
    const erros = [];
    try {
      const fim = aaaammdd(t0 + 365 * DIA);
      for (const uf of ufs) {
        for (const mod of Object.keys(MODALIDADES)) {
          for (let pagina = 1; pagina <= PAGINAS; pagina++) {
            const url = `https://pncp.gov.br/api/consulta/v1/contratacoes/proposta?dataFinal=${fim}&codigoModalidadeContratacao=${mod}&uf=${uf}&pagina=${pagina}&tamanhoPagina=50`;
            let r;
            try {
              r = await buscar(url, { timeoutMs: 40000 });
            } catch (e) {
              if (!/HTTP 204/.test(e.message)) erros.push(`${uf}/${MODALIDADES[mod]}: ${e.message}`);
              break;
            }
            const lista = (r && Array.isArray(r.data) && r.data) || [];
            tx(db, () => {
              for (const c of lista) {
                const row = doPncp(c, mod);
                if (!row) continue;
                lidas++;
                const ja = db.prepare('SELECT 1 FROM licitacoes WHERE id = ?').get(row.id);
                if (!ja) novas++;
                gravar.run({ ...row, lida_em: ja ? 0 : agora() });
              }
            });
            if (!r || !r.paginasRestantes || r.paginasRestantes <= 0 || !lista.length) break;
          }
        }
      }
      // Encerradas há mais de 2 dias saem; os avisos antigos também.
      db.prepare('DELETE FROM licitacoes WHERE encerramento < ?').run(agora() - 2 * DIA);
      db.prepare('DELETE FROM lic_avisados WHERE created_at < ?').run(agora() - 120 * DIA);
      ultimaLeitura = agora();
    } finally {
      lendo = false;
    }
    const avisos = avisar();
    return { lidas, novas, erros, avisos };
  }

  // Avisos: plano = na hora (até 5 por leitura, por pessoa); grátis = 1 resumo por dia da cidade dele.
  function avisar() {
    if (!hub) return 0;
    let n = 0;
    const t = agora();
    const hoje = hojeBR(t);
    const horaBR = new Date(t - 3 * HORA).getUTCHours();
    const todos = db.prepare('SELECT * FROM lic_prefs WHERE avisos = 1').all();
    for (const pr of todos) {
      const cid = JSON.parse(pr.cidades).map((c) => c.ibge);
      if (!cid.length) continue;
      const palavras = JSON.parse(pr.palavras);
      const pago = temPlano(pr.user_id);
      if (pago) {
        const novas = cid.includes('*')
          ? db.prepare('SELECT * FROM licitacoes WHERE lida_em > ? AND encerramento > ? ORDER BY lida_em DESC LIMIT 500').all(t - 2 * DIA, t)
          : db.prepare(`SELECT * FROM licitacoes WHERE lida_em > ? AND encerramento > ? AND ibge IN (${cid.map(() => '?').join(',')}) ORDER BY lida_em DESC LIMIT 500`).all(t - 2 * DIA, t, ...cid);
        let enviados = 0;
        for (const r of novas) {
          if (enviados >= 5) break;
          if (!bate(r, palavras)) continue;
          const ja = db.prepare('INSERT OR IGNORE INTO lic_avisados (user_id, lic_id, created_at) VALUES (?,?,?)').run(pr.user_id, r.id, t);
          if (!ja.changes) continue;
          hub.send(pr.user_id, 'licitacao', { id: r.id, objeto: r.objeto, cidade: r.municipio, modalidade: r.modalidade, valor: r.valor_cents != null ? toReais(r.valor_cents) : null, encerramento: r.encerramento });
          enviados++;
          n++;
        }
      } else if (pr.resumo_em !== hoje && horaBR >= 8) {
        const abertas = db.prepare(`SELECT * FROM licitacoes WHERE encerramento > ? AND ibge IN (${cid.map(() => '?').join(',')})`).all(t, ...cid).filter((r) => bate(r, palavras));
        db.prepare('UPDATE lic_prefs SET resumo_em = ? WHERE user_id = ?').run(hoje, pr.user_id);
        if (abertas.length) {
          hub.send(pr.user_id, 'licitacao-resumo', { abertas: abertas.length, cidade: abertas[0].municipio });
          n++;
        }
      }
    }
    return n;
  }

  // ── Caixa de interesses e lembretes ──
  const meuInteresse = (userId, licId) => { const r = db.prepare('SELECT tipo FROM lic_interesses WHERE user_id = ? AND licitacao_id = ?').get(userId, licId); return r ? r.tipo : null; };
  function interessar(userId, licId) {
    const r = db.prepare('SELECT id FROM licitacoes WHERE id = ?').get(String(licId || ''));
    if (!r) fail(404, 'Licitação não encontrada.');
    db.prepare("INSERT INTO lic_interesses (user_id, licitacao_id, tipo, created_at) VALUES (?,?, 'interesse', ?) ON CONFLICT(user_id, licitacao_id) DO NOTHING").run(userId, r.id, agora());
    return interesses(userId);
  }
  function desinteressar(userId, licId) {
    db.prepare('DELETE FROM lic_interesses WHERE user_id = ? AND licitacao_id = ?').run(userId, String(licId || ''));
    return interesses(userId);
  }
  function interesses(userId) {
    const pago = temPlano(userId);
    const itens = db.prepare('SELECT i.tipo, i.created_at salvo_em, l.* FROM lic_interesses i JOIN licitacoes l ON l.id = i.licitacao_id WHERE i.user_id = ? ORDER BY l.encerramento').all(userId).map((r) => {
      const v = { ...view(r), tipo: r.tipo, salvoEm: r.salvo_em, encerrada: r.encerramento <= agora() };
      if (!pago) { v.linkPncp = null; v.link = null; }
      return v;
    });
    return { itens, abertas: itens.filter((x) => !x.encerrada).length };
  }
  // "Participar": começa pelo Realyz. Precisa do plano Licitante. Devolve o roteiro, o edital e os documentos.
  function participar(userId, licId) {
    const r = db.prepare('SELECT * FROM licitacoes WHERE id = ?').get(String(licId || ''));
    if (!r) fail(404, 'Licitação não encontrada.');
    if (!temPlano(userId)) fail(402, 'Para participar pelo Realyz, assine o plano Licitante. Toque em "Tenho interesse" para salvar e lembrar depois.', 'plano_licitante');
    if (r.encerramento <= agora()) fail(409, 'O prazo de propostas desta licitação já acabou.');
    db.prepare("INSERT INTO lic_interesses (user_id, licitacao_id, tipo, created_at) VALUES (?,?, 'participando', ?) ON CONFLICT(user_id, licitacao_id) DO UPDATE SET tipo = 'participando'").run(userId, r.id, agora());
    const v = view(r);
    return {
      licitacao: v,
      documentos: DOCUMENTOS_BASICOS,
      passos: [
        'Leia o edital: o que o órgão quer, as quantidades e as regras.',
        'Confira os documentos da lista e deixe tudo em dia na sua Pasta de documentos do Realyz.',
        'Monte a proposta com o seu preço.',
        'Mande a proposta no portal indicado antes do prazo.',
        'O Realyz lembra você 2 dias antes e no dia do fim das propostas.',
      ],
    };
  }
  // Lembretes: 2 dias antes e no dia do fim das propostas.
  function lembrar() {
    const t = agora();
    let n = 0;
    for (const r of db.prepare('SELECT i.user_id, i.tipo, i.aviso_2d, i.aviso_dia, l.id, l.objeto, l.municipio, l.encerramento FROM lic_interesses i JOIN licitacoes l ON l.id = i.licitacao_id WHERE l.encerramento > ? AND l.encerramento < ? AND (i.aviso_2d = 0 OR i.aviso_dia = 0)').all(t, t + 2 * 24 * HORA)) {
      const dia = r.encerramento - t <= 12 * HORA;
      if (dia && r.aviso_dia) continue;
      if (!dia && r.aviso_2d) continue;
      db.prepare(`UPDATE lic_interesses SET ${dia ? 'aviso_dia = 1, aviso_2d = 1' : 'aviso_2d = 1'} WHERE user_id = ? AND licitacao_id = ?`).run(r.user_id, r.id);
      hub.send(r.user_id, 'licitacao-lembrete', { id: r.id, objeto: r.objeto, cidade: r.municipio, encerramento: r.encerramento, hoje: dia, participando: r.tipo === 'participando' });
      n++;
    }
    return n;
  }

  let timer = null;
  let timerLembrete = null;
  function start() {
    if (timer || cfg.licitacoesLigadas === false) return;
    const roda = () => atualizar().catch(() => {});
    const t1 = setTimeout(roda, 2 * 60000);
    timer = setInterval(roda, (cfg.licitacoesHoras || 3) * HORA);
    t1.unref?.();
    timer.unref?.();
    timerLembrete = setInterval(() => { try { lembrar(); } catch {} }, HORA);
    timerLembrete.unref?.();
  }
  const stop = () => {
    if (timer) clearInterval(timer);
    if (timerLembrete) clearInterval(timerLembrete);
    timer = null;
    timerLembrete = null;
  };

  return { listar, cidades, detalhe, prefs, salvarPrefs, planoView, assinar, cancelar, temPlano, atualizar, avisar, interessar, desinteressar, interesses, participar, lembrar, start, stop };
}
