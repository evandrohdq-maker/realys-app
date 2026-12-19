// Pedidos de orçamento de órgãos públicos dentro do Realyz.
//
// Quem pede: órgão público (prefeitura, secretaria, escola, posto de saúde, câmara, autarquia) ou entidade
// que gasta verba pública (caixa escolar, CPM, APM, conselho escolar). O cadastro passa pelo administrador
// do Realyz antes de liberar, para ninguém se passar por um órgão.
//
// Regras (pensadas para a pesquisa de preços valer na prestação de contas, como pede o PDDE e a Lei 14.133):
//  - Aviso IGUAL para todos: todo prestador e fornecedor que acompanha a cidade recebe o pedido no mesmo
//    momento. Plano pago não dá vantagem aqui.
//  - Cada empresa manda o próprio orçamento, com o próprio CNPJ, uma vez por pedido. Depois de enviado,
//    ninguém muda (nem o Realyz).
//  - Os valores ficam fechados até o prazo acabar: nem o órgão nem os concorrentes veem antes.
//  - A taxa do Realyz (5% até R$ 40 mil e 3% no que passar disso) aparece no orçamento. O valor que vale
//    na pesquisa é o total.
//  - Alerta quando dois orçamentos do mesmo pedido têm sócio ou endereço em comum (sinal de orçamento combinado).
//  - O órgão escolhe e registra o motivo (obrigatório se vieram menos de 3 orçamentos ou se não escolheu o menor).
//  - A taxa é cobrada só do vencedor, quando o órgão marca o serviço como concluído (pela carteira do vencedor;
//    sem saldo, fica pendente e o servidor tenta de novo).
import { createHash, randomBytes } from 'node:crypto';
import { fail, newId, now, toReais } from './http.js';
import { tx } from './db.js';
import { consultarCnpj } from './trabalho.js';
import { campanhaComunitaria } from './anuncios.js';

const DIA = 86400000;
export const TAXA_ORCAMENTO_PCT = 5;
// Chave Pix do prestador (CPF, CNPJ, e-mail, celular com +55 ou chave aleatória). O órgão paga direto nela.
export const chavePixValida = (v) => {
  const s = String(v || '').trim();
  const d = s.replace(/\D/g, '');
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return s.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return s.toLowerCase();
  if (/^\+?55/.test(s.replace(/[\s()-]/g, '')) && d.length >= 12 && d.length <= 13) return '+' + d;
  if (d.length === 11 || d.length === 14) return d;
  return null;
};
// Faixas da taxa: 5% sobre os primeiros R$ 40 mil e 3% sobre o que passar (sem salto na troca de faixa).
export const TAXA_ORCAMENTO_FAIXA_CENTS = 4000000;
export const TAXA_ORCAMENTO_PCT_ACIMA = 3;
export const REGRA_TAXA_ORCAMENTO = '5% até R$ 40 mil e 3% sobre o que passar de R$ 40 mil';
// Número da licitação no PNCP: "CNPJ-1-SEQUENCIAL/ANO" ou o link do edital no PNCP.
export function lerNumeroPncp(txt) {
  const t = String(txt || '').trim();
  let m = /(\d{14})-1-(\d{1,6})\/(\d{4})/.exec(t.replace(/[.\s]/g, ''));
  if (m) return { cnpj: m[1], seq: Number(m[2]), ano: m[3], id: `${m[1]}-1-${String(Number(m[2])).padStart(6, '0')}/${m[3]}` };
  m = /pncp\.gov\.br\/app\/editais\/(\d{14})\/(\d{4})\/(\d{1,6})/.exec(t);
  if (m) return { cnpj: m[1], seq: Number(m[3]), ano: m[2], id: `${m[1]}-1-${String(Number(m[3])).padStart(6, '0')}/${m[2]}` };
  return null;
}
// A taxa de um serviço para órgão está em aberto? (bloqueia orçamentos e chamados novos)
export const taxaPublicaEmAberto = (db, userId) => { try { return !!db.prepare("SELECT 1 FROM orcamentos_publicos WHERE user_id = ? AND comissao = 'pendente'").get(userId); } catch { return false; } };
export function taxaOrcamentoCents(baseCents) {
  const v = Math.max(0, Math.round(Number(baseCents) || 0));
  const ate = Math.min(v, TAXA_ORCAMENTO_FAIXA_CENTS);
  const acima = v - ate;
  return Math.round((ate * TAXA_ORCAMENTO_PCT) / 100 + (acima * TAXA_ORCAMENTO_PCT_ACIMA) / 100);
}
const avisoTaxaDe = (taxaCents) => `Inclui taxa da plataforma Realyz de ${brl(taxaCents)} (${REGRA_TAXA_ORCAMENTO})`;
export const CATEGORIAS_ORCAMENTO = [
  'Manutenção e reparos', 'Obras e reformas', 'Limpeza e conservação', 'Elétrica', 'Hidráulica', 'Pintura',
  'Jardinagem', 'Informática e tecnologia', 'Material de escritório', 'Material escolar e pedagógico',
  'Alimentação', 'Material de limpeza', 'Móveis e equipamentos', 'Transporte e fretes', 'Eventos', 'Saúde', 'Outros',
];
// Documentos que o órgão pode pedir (validade: tem data de vencimento; onde: onde tirar e conferir).
export const TIPOS_DOC = {
  cnpj: { nome: 'Cartão CNPJ', validade: false, onde: 'Receita Federal (gratuito)' },
  contrato: { nome: 'Contrato social ou Certificado do MEI (CCMEI)', validade: false, onde: 'Junta Comercial ou Portal do Empreendedor' },
  federal: { nome: 'Certidão negativa federal e da dívida ativa da União', validade: true, onde: 'Receita Federal (gratuito)' },
  estadual: { nome: 'Certidão negativa estadual', validade: true, onde: 'Secretaria da Fazenda do estado (gratuito)' },
  municipal: { nome: 'Certidão negativa municipal', validade: true, onde: 'Prefeitura da sua cidade' },
  fgts: { nome: 'Certificado de regularidade do FGTS (CRF)', validade: true, onde: 'Caixa (gratuito)' },
  trabalhista: { nome: 'Certidão negativa de débitos trabalhistas (CNDT)', validade: true, onde: 'TST (gratuito)' },
  falencia: { nome: 'Certidão negativa de falência', validade: true, onde: 'Tribunal de Justiça do estado' },
  alvara: { nome: 'Alvará de funcionamento', validade: true, onde: 'Prefeitura da sua cidade' },
  atestado: { nome: 'Atestado de capacidade técnica', validade: false, onde: 'Emitido por um cliente anterior' },
};
// Porte de quem pode orçar (o órgão escolhe). Conferido pela Receita no envio do orçamento.
export const PORTES = { mei: 'MEI', me: 'Microempresa (ME)', epp: 'Empresa de pequeno porte (EPP)', demais: 'Demais empresas' };
export const porteDe = (d) => {
  if (!d) return null;
  if (d.opcao_pelo_mei === true) return 'mei';
  const p = String(d.porte || d.descricao_porte || '').toUpperCase();
  if (/MICRO/.test(p)) return 'me';
  if (/PEQUENO/.test(p)) return 'epp';
  return p ? 'demais' : null;
};
const hojeBR = (ms) => new Date(ms - 3 * 3600000).toISOString().slice(0, 10);
const so = (v) => String(v || '').replace(/\D/g, '');
const corta = (t, n) => {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
};
const brl = (c) => 'R$ ' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// Natureza jurídica 1xxx = administração pública (Receita Federal).
export const ehAdministracaoPublica = (nat) => /^1\d{2}-?\d$/.test(String(nat || '').trim()) || /^1\d{3}$/.test(so(nat));

export function makeOrcamentosPublicos({ db, cfg = {}, wallet, hub, fiscal, notaPrestador, rede, temPlano: temPlanoDep, agora = () => Date.now() }) {
  // Participar dos pedidos dos órgãos (orçar) é do plano Licitante. Ver é livre para todos.
  const temPlano = temPlanoDep || ((userId) => { const p = db.prepare('SELECT * FROM lic_planos WHERE user_id = ?').get(userId); return !!(p && p.status === 'ok' && p.paid_until > agora()); });
  const exigirPlano = (userId) => { if (!temPlano(userId)) fail(402, 'Para participar dos pedidos dos órgãos, assine o plano Licitante (R$ 29,90 por mês). Ver os pedidos é grátis.', 'plano_licitante'); };
  const avisar = (userId, tipo, dados) => {
    try {
      if (hub) hub.send(userId, tipo, dados);
    } catch (e) {}
  };

  // CNPJ com que a conta pode orçar: perfil de trabalho ativo ou empresa (loja/fornecedor).
  const cnpjsDaConta = (userId) => {
    const out = db.prepare("SELECT cnpj, nome FROM perfis_trabalho WHERE owner_id = ? AND status = 'ativo'").all(userId).map((x) => ({ cnpj: so(x.cnpj), nome: x.nome }));
    const c = db.prepare('SELECT cnpj, name FROM companies WHERE owner_id = ?').get(userId);
    if (c) out.push({ cnpj: so(c.cnpj), nome: c.name });
    return [...new Map(out.filter((x) => x.cnpj.length === 14).map((x) => [x.cnpj, x])).values()];
  };
  const podeOrcar = (userId) => cnpjsDaConta(userId).length > 0;

  // ── Órgão ──
  const orgaoDe = (userId) => db.prepare('SELECT * FROM orgaos WHERE owner_id = ?').get(userId);
  // Selo do órgão: "Gov verificado" (órgão público confirmado pela Receita e liberado pelo Realyz) ou
// "Verba pública verificada" (caixa escolar, CPM e entidades com verba pública, liberadas pelo Realyz).
const seloDe = (o) => (o && o.status === 'aprovado' ? (o.tipo === 'publico' && ehAdministracaoPublica(o.natureza) ? 'gov' : 'verba_publica') : null);
const orgaoView = (o) => (o ? {
  id: o.id, cnpj: o.cnpj, nome: o.nome, tipo: o.tipo, responsavel: o.responsavel, cargo: o.cargo, cidade: o.cidade, ibge: o.ibge || '', uf: o.uf, status: o.status, selo: seloDe(o),
  descricao: o.descricao || '', endereco: o.endereco || '', lat: o.lat, lng: o.lng, telefone: o.telefone || '', emailOficial: o.email_oficial || '', site: o.site || '', horario: o.horario || '',
  foto: o.foto || null, vitrine: JSON.parse(o.vitrine || '[]'),
} : null);
  async function cadastrarOrgao(user, body = {}) {
    if (!(Array.isArray(user.roles) ? user.roles : JSON.parse(user.roles || '[]')).includes('orgao')) fail(403, 'Órgão público tem conta própria: crie em "Cadastre-se › Órgão público".', 'conta_orgao');
    const cnpj = so(body.cnpj || user.doc);
    if (cnpj.length !== 14) fail(400, 'Digite o CNPJ do órgão ou da entidade (14 números).');
    const tipo = body.tipo === 'verba_publica' ? 'verba_publica' : 'publico';
    const responsavel = corta(body.responsavel || user.name, 120);
    const cargo = corta(body.cargo, 80);
    if (!cargo) fail(400, 'Informe o seu cargo (ex.: diretora, secretário de obras, tesoureiro do CPM).');
    const ja = db.prepare('SELECT owner_id FROM orgaos WHERE cnpj = ?').get(cnpj);
    if (ja && ja.owner_id !== user.id) fail(409, 'Esse CNPJ já tem uma conta de órgão no Realyz. Fale com o suporte.');
    const d = await consultarCnpj(cfg, cnpj);
    if (d && d.naoExiste) fail(400, 'Esse CNPJ não existe na Receita.');
    if (d && d.descricao_situacao_cadastral && !/ativa/i.test(d.descricao_situacao_cadastral)) fail(400, 'Esse CNPJ não está ativo na Receita.');
    const natureza = d ? String(d.codigo_natureza_juridica || '') : '';
    if (tipo === 'publico' && d && !ehAdministracaoPublica(natureza)) fail(400, 'Pela Receita, esse CNPJ não é de órgão público. Se for caixa escolar, CPM ou associação que usa verba pública, escolha essa opção.');
    const nome = corta((d && (d.razao_social || d.nome_fantasia)) || body.nome, 150);
    if (!nome) fail(400, 'Informe o nome do órgão.');
    const t = agora();
    const id = ja ? orgaoDe(user.id).id : newId('org');
    db.prepare(`INSERT INTO orgaos (id, owner_id, cnpj, nome, tipo, natureza, responsavel, cargo, cidade, ibge, uf, status, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,'pendente',?,?)
      ON CONFLICT(owner_id) DO UPDATE SET cnpj = excluded.cnpj, nome = excluded.nome, tipo = excluded.tipo, natureza = excluded.natureza,
        responsavel = excluded.responsavel, cargo = excluded.cargo, cidade = excluded.cidade, ibge = excluded.ibge, uf = excluded.uf, status = 'pendente', updated_at = excluded.updated_at`)
      .run(id, user.id, cnpj, nome, tipo, natureza, responsavel, cargo, corta(d && d.municipio, 80) || corta(body.cidade, 80), so(d && d.codigo_municipio_ibge).slice(0, 7), corta(d && d.uf, 2), t, t);
    return orgaoView(orgaoDe(user.id));
  }
  // Perfil do órgão: descrição, localização, contatos oficiais, foto e vitrine (obras, eventos, ações).
  function salvarPerfil(user, body = {}) {
    const o = orgaoDe(user.id);
    if (!o) fail(404, 'Conta de órgão não encontrada.');
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const okGeo = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const site = corta(body.site, 200);
    if (site && !/^https?:\/\//i.test(site)) fail(400, 'O site precisa começar com https://');
    const foto = body.foto === null ? null : body.foto ? String(body.foto).slice(0, 300) : o.foto;
    db.prepare(`UPDATE orgaos SET descricao = ?, endereco = ?, lat = ?, lng = ?, telefone = ?, email_oficial = ?, site = ?, horario = ?, foto = ?, updated_at = ? WHERE id = ?`).run(
      corta(body.descricao, 2000), corta(body.endereco, 200), okGeo ? lat : o.lat, okGeo ? lng : o.lng, corta(body.telefone, 30), corta(body.emailOficial, 120).toLowerCase(), site, corta(body.horario, 120), foto, agora(), o.id);
    return orgaoView(orgaoDe(user.id));
  }
  function addVitrine(user, body = {}) {
    const o = orgaoDe(user.id);
    if (!o) fail(404, 'Conta de órgão não encontrada.');
    const v = JSON.parse(o.vitrine || '[]');
    if (v.length >= 60) fail(400, 'A vitrine aceita até 60 itens. Tire alguns antigos.');
    const url = String(body.arquivo || '');
    const mid = (/media\/([^/.?]+)/.exec(url) || [])[1];
    const m = mid && db.prepare('SELECT id, owner_id, mime FROM media WHERE id = ?').get(mid);
    if (!m || m.owner_id !== user.id || !/^(image|video)\//.test(m.mime)) fail(400, 'Envie a foto ou o vídeo pelo app.');
    v.unshift({ id: newId('vt'), arquivo: url.replace(/^https?:\/\/[^/]+/, ''), mime: m.mime, legenda: corta(body.legenda, 300), criadoEm: agora() });
    db.prepare('UPDATE orgaos SET vitrine = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(v), agora(), o.id);
    return orgaoView(orgaoDe(user.id));
  }
  function tirarVitrine(user, itemId) {
    const o = orgaoDe(user.id);
    if (!o) fail(404, 'Conta de órgão não encontrada.');
    const v = JSON.parse(o.vitrine || '[]').filter((x) => x.id !== itemId);
    db.prepare('UPDATE orgaos SET vitrine = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(v), agora(), o.id);
    return orgaoView(orgaoDe(user.id));
  }
  // Perfil público (o que prestadores e a população veem): sem CPF do responsável.
  function perfilPublico(id) {
    const o = db.prepare("SELECT * FROM orgaos WHERE id = ? AND status = 'aprovado'").get(id);
    if (!o) fail(404, 'Órgão não encontrado.');
    const v = orgaoView(o);
    delete v.cnpj;
    v.cnpj = o.cnpj; // CNPJ é público
    v.abertos = db.prepare("SELECT COUNT(*) n FROM pedidos_orcamento WHERE orgao_id = ? AND status = 'aberto' AND prazo > ?").get(o.id, agora()).n;
    v.concluidos = db.prepare("SELECT COUNT(*) n FROM pedidos_orcamento WHERE orgao_id = ? AND status = 'concluido'").get(o.id).n;
    return v;
  }

  const pendentesAdmin = () => db.prepare("SELECT o.*, u.name AS usuario, u.email FROM orgaos o JOIN users u ON u.id = o.owner_id WHERE o.status = 'pendente' ORDER BY o.created_at").all()
    .map((o) => ({ ...orgaoView(o), natureza: o.natureza, usuario: o.usuario, email: o.email, publicoPelaReceita: ehAdministracaoPublica(o.natureza) }));
  function decidirOrgao(id, aprovar) {
    const o = db.prepare('SELECT * FROM orgaos WHERE id = ?').get(id);
    if (!o) fail(404, 'Órgão não encontrado.');
    db.prepare('UPDATE orgaos SET status = ?, updated_at = ? WHERE id = ?').run(aprovar ? 'aprovado' : 'recusado', agora(), id);
    avisar(o.owner_id, 'orgao-cadastro', { status: aprovar ? 'aprovado' : 'recusado', nome: o.nome });
    return orgaoView(db.prepare('SELECT * FROM orgaos WHERE id = ?').get(id));
  }
  const exigirOrgao = (user) => {
    const o = orgaoDe(user.id);
    if (!o) fail(403, 'Cadastre o órgão primeiro (CNPJ, cargo e responsável).', 'sem_orgao');
    if (o.status !== 'aprovado') fail(403, o.status === 'pendente' ? 'O cadastro do órgão está em análise pelo Realyz. Você recebe o aviso quando for liberado.' : 'O cadastro do órgão não foi aprovado. Fale com o suporte.', 'orgao_' + o.status);
    return o;
  };

  // ── Pedido ──
  // O órgão informa o número da licitação dele. Só vale licitação do próprio CNPJ: é assim que ele mostra,
  // dentro do Realyz, que aquela licitação é dele e que ele quer orçamentos para ela.
  function licitacaoDoOrgao(o, numero) {
    const n = lerNumeroPncp(numero);
    if (!n) fail(400, 'Número da licitação não reconhecido. Use o número do PNCP (ex.: 87612826000190-1-000012/2026) ou cole o link do edital no PNCP.');
    if (n.cnpj !== String(o.cnpj || '').replace(/\D/g, '')) fail(403, 'Essa licitação está em outro CNPJ. O órgão só pode pedir orçamentos para as licitações dele.', 'licitacao_outro_cnpj');
    const r = db.prepare('SELECT * FROM licitacoes WHERE id = ?').get(n.id)
      || db.prepare('SELECT * FROM licitacoes WHERE orgao_cnpj = ? AND id LIKE ?').all(n.cnpj, `${n.cnpj}-1-%/${n.ano}`).find((x) => lerNumeroPncp(x.id) && lerNumeroPncp(x.id).seq === n.seq);
    return {
      numero: r ? r.id : n.id,
      encontrada: !!r,
      objeto: r ? r.objeto : null,
      modalidade: r ? r.modalidade : null,
      encerramento: r ? r.encerramento : null,
      valor: r && r.valor_cents != null ? toReais(r.valor_cents) : null,
      link: r ? r.link_pncp : `https://pncp.gov.br/app/editais/${n.cnpj}/${n.ano}/${n.seq}`,
    };
  }
  const buscarLicitacao = (user, numero) => licitacaoDoOrgao(exigirOrgao(user), numero);

  function criarPedido(user, body = {}) {
    const o = exigirOrgao(user);
    const titulo = corta(body.titulo, 120);
    const descricao = corta(body.descricao, 3000);
    if (titulo.length < 5) fail(400, 'Dê um título ao pedido (ex.: "Reforma da janela da biblioteca").');
    if (descricao.length < 15) fail(400, 'Descreva o que precisa, com quantidade e medidas. Sem marca.');
    const categoria = CATEGORIAS_ORCAMENTO.includes(body.categoria) ? body.categoria : 'Outros';
    const itens = (Array.isArray(body.itens) ? body.itens : [])
      .map((i) => ({ descricao: corta(i && i.descricao, 200), quantidade: Number(i && i.quantidade) > 0 ? Number(i.quantidade) : 1, unidade: corta((i && i.unidade) || 'un', 20) }))
      .filter((i) => i.descricao)
      .slice(0, 50);
    let dias = Math.min(30, Math.max(2, Math.round(Number(body.prazoDias) || 5)));
    const processo = corta(body.processo, 60);
    let lic = null;
    if (String(body.licitacao || '').trim()) {
      lic = licitacaoDoOrgao(o, body.licitacao);
      if (db.prepare("SELECT 1 FROM pedidos_orcamento WHERE orgao_id = ? AND licitacao_id = ? AND status = 'aberto'").get(o.id, lic.numero)) fail(409, 'Já existe um pedido aberto para essa licitação.', 'licitacao_repetida');
      if (lic.encerramento) {
        const sobra = Math.floor((lic.encerramento - agora()) / DIA);
        if (sobra < 2) fail(400, 'Essa licitação encerra em menos de 2 dias. Não dá tempo de receber orçamentos.');
        dias = Math.min(dias, sobra - 1 >= 2 ? sobra - 1 : 2);
      }
    }
    const exigidos = [...new Set((Array.isArray(body.documentos) ? body.documentos : []).filter((t) => TIPOS_DOC[t]))];
    const portes = [...new Set((Array.isArray(body.portes) ? body.portes : Object.keys(PORTES)).filter((x) => PORTES[x]))];
    if (!portes.length) fail(400, 'Escolha quem pode orçar (MEI, ME, EPP ou demais empresas).');
    // Fotos e arquivos do serviço (enviados pelo próprio órgão): até 20.
    const anexos = (Array.isArray(body.anexos) ? body.anexos : []).slice(0, 20).map((a) => {
      const mid = (/media\/([^/.?]+)/.exec(String((a && a.arquivo) || a || '')) || [])[1] || String((a && a.mediaId) || '').replace(/\..*$/, '');
      const m = mid && db.prepare('SELECT id, owner_id, mime FROM media WHERE id = ?').get(mid);
      if (!m || m.owner_id !== user.id) fail(400, 'Um dos anexos não foi enviado por esta conta. Envie de novo.');
      return { mediaId: m.id, mime: m.mime, nome: corta((a && a.nome) || '', 80) || (m.mime.startsWith('image/') ? 'Foto' : 'Arquivo') };
    });
    const t = agora();
    const id = newId('po');
    db.prepare(`INSERT INTO pedidos_orcamento (id, orgao_id, titulo, descricao, itens, categoria, cidade, ibge, prazo, status, docs_exigidos, portes, anexos, exige_fotos, licitacao_id, licitacao_processo, licitacao_info, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,'aberto',?,?,?,?,?,?,?,?,?)`).run(id, o.id, titulo, descricao, JSON.stringify(itens), categoria, o.cidade, o.ibge, t + dias * DIA, JSON.stringify(exigidos), JSON.stringify(portes), JSON.stringify(anexos), body.exigeFotos ? 1 : 0, lic ? lic.numero : null, processo || null, lic ? JSON.stringify(lic) : null, t, t);
    // Aviso igual para todos os que acompanham a cidade (ou o estado inteiro), com ou sem plano.
    const quem = db.prepare('SELECT user_id, cidades FROM lic_prefs WHERE avisos = 1').all()
      .filter((p) => p.user_id !== user.id && JSON.parse(p.cidades).some((c) => c.ibge === o.ibge || c.ibge === '*'))
      .filter((p) => cnpjsDaConta(p.user_id).some((c) => !bloqueado(c.cnpj)));
    for (const p of quem) avisar(p.user_id, 'orcamento-publico', { id, titulo, orgao: o.nome, cidade: o.cidade, prazo: t + dias * DIA, assinante: temPlano(p.user_id) });
    // "Bustadinha" gratuita: a solicitação aparece no painel dos prestadores e na busca de serviços da
    // região, só nos espaços de anúncio que sobram depois dos pagos, até o prazo.
    campanhaComunitaria(db, { userId: user.id, alvo: id, alvoTipo: 'pedido', classe: 'casa', endsAt: t + dias * DIA, lat: o.lat, lng: o.lng, cidade: o.cidade });
    return pedidoView(db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(id), { dono: true });
  }

  const licitacaoView = (p) => {
    if (!p.licitacao_id && !p.licitacao_processo) return null;
    const i = p.licitacao_info ? JSON.parse(p.licitacao_info) : {};
    return { numero: p.licitacao_id || null, processo: p.licitacao_processo || null, objeto: i.objeto || null, modalidade: i.modalidade || null, encerramento: i.encerramento || null, link: i.link || null };
  };
  const contar = (pedidoId) => db.prepare('SELECT COUNT(*) n FROM orcamentos_publicos WHERE pedido_id = ?').get(pedidoId).n;
  // Prévia do pedido para quem não assina o plano Licitante: o que é, de qual órgão, cidade e prazo, e o
  // começo da descrição. Itens, quantidades, anexos, documentos exigidos e número da licitação ficam
  // para quem assina.
  const previa = (v) => ({
    id: v.id, titulo: v.titulo, categoria: v.categoria, cidade: v.cidade, prazo: v.prazo, prazoAcabou: v.prazoAcabou, status: v.status, orgao: v.orgao,
    descricao: v.descricao.length > 90 ? v.descricao.slice(0, 90).replace(/\s+\S*$/, '') + '…' : v.descricao,
    previa: true,
    resumo: { itens: v.itens.length, anexos: v.anexos.length, documentos: v.documentos.length, licitacao: !!v.licitacao, exigeFotos: v.exigeFotos },
    itens: [], anexos: [], documentos: [], portes: [], licitacao: null, exigeFotos: false, meuOrcamento: null, recebidos: v.recebidos,
  });
  function pedidoView(p, { dono = false, userId = null } = {}) {
    const o = db.prepare('SELECT * FROM orgaos WHERE id = ?').get(p.orgao_id);
    const prazoAcabou = p.prazo <= agora();
    const base = {
      id: p.id,
      titulo: p.titulo,
      descricao: p.descricao,
      itens: JSON.parse(p.itens || '[]'),
      categoria: p.categoria,
      cidade: p.cidade,
      prazo: p.prazo,
      prazoAcabou,
      status: p.status,
      orgao: o ? { id: o.id, nome: o.nome, cnpj: o.cnpj, tipo: o.tipo, selo: seloDe(o), foto: o.foto || null } : null,
      recebidos: contar(p.id),
      taxaPct: TAXA_ORCAMENTO_PCT, taxaRegra: REGRA_TAXA_ORCAMENTO,
      documentos: JSON.parse(p.docs_exigidos || '[]').map((t) => ({ tipo: t, nome: TIPOS_DOC[t] ? TIPOS_DOC[t].nome : t })),
      portes: JSON.parse(p.portes || '[]').map((x) => ({ porte: x, nome: PORTES[x] })),
      anexos: JSON.parse(p.anexos || '[]').map((a) => ({ nome: a.nome, mime: a.mime, arquivo: `/orcamentos-publicos/${p.id}/anexos/${a.mediaId}` })),
      exigeFotos: !!p.exige_fotos,
      licitacao: licitacaoView(p),
    };
    if (dono) {
      base.conclusao = conclusaoView(p);
      const av = db.prepare('SELECT * FROM orgao_avaliacoes WHERE pedido_id = ?').get(p.id);
      base.avaliacao = av ? avaliacaoView(av) : null;
      base.podeAvaliar = p.status === 'concluido' && !av;
    }
    if (userId) {
      const meu = db.prepare('SELECT * FROM orcamentos_publicos WHERE pedido_id = ? AND user_id = ?').get(p.id, userId);
      base.meuOrcamento = meu ? orcView(meu, true) : null;
    }
    if (dono) {
      // Fechados até o prazo: o órgão só vê quantos chegaram.
      base.orcamentos = prazoAcabou || p.status !== 'aberto' ? orcamentosDoPedido(p.id) : null;
      base.podeEscolher = prazoAcabou && p.status === 'aberto' && base.recebidos > 0;
    }
    return base;
  }
  const orcView = (r, meu = false) => ({
    id: r.id,
    empresa: r.razao,
    cnpj: r.cnpj,
    valorBase: toReais(r.valor_base_cents),
    frete: toReais(r.frete_cents),
    taxa: toReais(r.taxa_cents),
    total: toReais(r.total_cents),
    avisoTaxa: avisoTaxaDe(r.taxa_cents),
    prazoEntrega: r.prazo_entrega,
    validadeDias: r.validade_dias,
    observacao: r.observacao,
    enviadoEm: r.created_at,
    status: r.status,
    documentos: JSON.parse(r.docs || '[]').map((d) => ({ tipo: d.tipo, nome: d.nome, validade: d.validade, codigo: d.codigo, mime: d.mime, arquivo: `/orgao/pedidos/${r.pedido_id}/orcamentos/${r.id}/documentos/${d.tipo}` })),
    relatorio: relatorioView(r),
    ...(meu ? { comissao: r.comissao, notaChave: r.nota_chave, chavePix: r.chave_pix || null } : {}),
  });
  // ── Avaliação do prestador pelo órgão e ranking ──
  const nota = (v) => { const n = Math.round(Number(v)); return n >= 1 && n <= 5 ? n : null; };
  const um = (v) => (v == null ? null : Math.round(v * 10) / 10);
  // Reputação de uma empresa (por CNPJ) nos serviços para órgãos públicos.
  function reputacao(cnpj) {
    const a = db.prepare('SELECT COUNT(*) n, AVG(estrelas) m, AVG(qualidade) q, AVG(prazo) p, AVG(atendimento) t FROM orgao_avaliacoes WHERE cnpj = ?').get(cnpj);
    const feitos = db.prepare("SELECT COUNT(*) n FROM orcamentos_publicos o JOIN pedidos_orcamento p ON p.id = o.pedido_id WHERE o.cnpj = ? AND p.vencedor_id = o.id AND p.status = 'concluido'").get(cnpj).n;
    const sit = situacaoRow(cnpj);
    return { media: um(a.m), total: a.n, qualidade: um(a.q), prazo: um(a.p), atendimento: um(a.t), servicosConcluidos: feitos, faixa: sit ? sit.faixa : 'verde' };
  }
  // Nota do ranking: média ajustada pelo número de avaliações (quem tem 1 avaliação de 5 não passa
  // na frente de quem tem 20 de 4,8). Conta como se toda empresa começasse com 3 avaliações de 4.
  const pontos = (soma, n) => (soma + 3 * 4) / (n + 3);

  function avaliar(user, pedidoId, body = {}) {
    const o = exigirOrgao(user);
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ? AND orgao_id = ?').get(pedidoId, o.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (p.status !== 'concluido') fail(409, 'A avaliação é feita depois que o serviço é concluído.');
    if (db.prepare('SELECT 1 FROM orgao_avaliacoes WHERE pedido_id = ?').get(p.id)) fail(409, 'Este serviço já foi avaliado.');
    const estrelas = nota(body.estrelas);
    if (!estrelas) fail(400, 'Escolha de 1 a 5 estrelas.');
    const comentario = corta(body.comentario, 600);
    if (estrelas <= 2 && comentario.length < 10) fail(400, 'Conte em poucas palavras o que não ficou bom. Isso ajuda os outros órgãos.');
    const r = db.prepare('SELECT * FROM orcamentos_publicos WHERE id = ?').get(p.vencedor_id);
    db.prepare('INSERT INTO orgao_avaliacoes (id, pedido_id, orcamento_id, orgao_id, prestador_id, cnpj, ibge, estrelas, qualidade, prazo, atendimento, comentario, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(newId('av'), p.id, r.id, o.id, r.user_id, r.cnpj, p.ibge || '', estrelas, nota(body.qualidade), nota(body.prazo), nota(body.atendimento), comentario, agora());
    avisar(r.user_id, 'orcamento-avaliado', { pedidoId: p.id, titulo: p.titulo, orgao: o.nome, estrelas });
    recalcularFaixa(r.cnpj, { estrelas });
    return verPedidoDono(user, p.id);
  }
  // O prestador pode responder (uma vez) a avaliação que recebeu.
  function responderAvaliacao(user, avaliacaoId, body = {}) {
    const a = db.prepare('SELECT * FROM orgao_avaliacoes WHERE id = ? AND prestador_id = ?').get(avaliacaoId, user.id);
    if (!a) fail(404, 'Avaliação não encontrada.');
    if (a.resposta) fail(409, 'Você já respondeu esta avaliação.');
    const resposta = corta(body.resposta, 400);
    if (resposta.length < 5) fail(400, 'Escreva a sua resposta.');
    db.prepare('UPDATE orgao_avaliacoes SET resposta = ? WHERE id = ?').run(resposta, a.id);
    return minhasAvaliacoes(user);
  }
  const avaliacaoView = (a) => {
    const og = db.prepare('SELECT nome FROM orgaos WHERE id = ?').get(a.orgao_id);
    const pd = db.prepare('SELECT titulo FROM pedidos_orcamento WHERE id = ?').get(a.pedido_id);
    return { id: a.id, orgao: og ? og.nome : '', servico: pd ? pd.titulo : '', estrelas: a.estrelas, qualidade: a.qualidade, prazo: a.prazo, atendimento: a.atendimento, comentario: a.comentario, resposta: a.resposta || null, data: a.created_at };
  };
  // Avaliações de uma empresa (as mais recentes), para quem vai escolher.
  function avaliacoesDe(cnpj, limite = 10) {
    return { reputacao: reputacao(cnpj), avaliacoes: db.prepare('SELECT * FROM orgao_avaliacoes WHERE cnpj = ? ORDER BY created_at DESC LIMIT ?').all(cnpj, limite).map(avaliacaoView) };
  }
  function minhasAvaliacoes(user) {
    const cnpjs = [...new Set([...cnpjsDaConta(user.id).map((c) => c.cnpj), ...db.prepare('SELECT DISTINCT cnpj FROM orcamentos_publicos WHERE user_id = ?').all(user.id).map((x) => x.cnpj)])];
    return cnpjs.map((c) => ({ cnpj: c, ...avaliacoesDe(c, 30), posicao: posicaoNoRanking(c), situacao: situacaoView(c) }));
  }
  // Ranking da cidade (ou do estado inteiro com ibge '*'): empresas com pelo menos 1 avaliação.
  function ranking({ ibge, limite = 30 } = {}) {
    const onde = ibge && ibge !== '*' ? 'WHERE created_at > ? AND ibge = ?' : 'WHERE created_at > ?';
    const args = [agora() - 365 * DIA, ...(ibge && ibge !== '*' ? [String(ibge).replace(/\D/g, '').slice(0, 7)] : [])];
    const linhas = db.prepare(`SELECT cnpj, COUNT(*) n, SUM(estrelas) s, AVG(estrelas) m FROM orgao_avaliacoes ${onde} GROUP BY cnpj`).all(...args)
      .filter((x) => !bloqueado(x.cnpj))
      .map((x) => ({ cnpj: x.cnpj, total: x.n, media: um(x.m), pontos: pontos(x.s, x.n) }))
      .sort((a, b) => b.pontos - a.pontos || b.total - a.total);
    return linhas.slice(0, Math.min(Number(limite) || 30, 100)).map((x, i) => {
      const nome = db.prepare('SELECT razao FROM orcamentos_publicos WHERE cnpj = ? ORDER BY created_at DESC LIMIT 1').get(x.cnpj);
      const rp = reputacao(x.cnpj);
      return { posicao: i + 1, empresa: nome ? nome.razao : x.cnpj, cnpj: x.cnpj, media: x.media, total: x.total, servicosConcluidos: rp.servicosConcluidos, faixa: rp.faixa };
    });
  }
  function posicaoNoRanking(cnpj) {
    const ib = db.prepare('SELECT ibge FROM orgao_avaliacoes WHERE cnpj = ? ORDER BY created_at DESC LIMIT 1').get(cnpj);
    if (!ib) return null;
    const r = ranking({ ibge: ib.ibge, limite: 100 }).find((x) => x.cnpj === cnpj);
    return r ? { posicao: r.posicao, ibge: ib.ibge } : null;
  }

  // ── Situação do prestador (faixas), retratação e período de teste ──
  // Verde: em dia. Amarelo: recebeu nota 1 ou 2 (aviso, continua trabalhando). Vermelho: 2 notas ruins em
  // 12 meses ou média recente abaixo de 3,5 (com 3+ avaliações): o Realyz para de indicar (não recebe
  // pedidos novos de órgãos, não orça e sai do ranking) até a retratação ser aprovada. Recuperação: volta
  // com selo nos próximos 3 serviços avaliados; nota ruim no teste volta para o vermelho.
  const ANO = 365 * DIA;
  const TESTE = 3;
  const ESPERA_RECUSA = 30 * DIA;
  const FAIXAS = {
    verde: { nome: 'Em dia', cor: 'verde', texto: 'Você recebe todos os pedidos dos órgãos e aparece no ranking.' },
    amarelo: { nome: 'Atenção', cor: 'amarelo', texto: 'Você recebeu uma nota baixa de um órgão. Leia o que ele disse e capriche nos próximos serviços: outra nota baixa em 12 meses tira você dos pedidos dos órgãos até o Realyz analisar.' },
    vermelho: { nome: 'Em análise', cor: 'vermelho', texto: 'Por causa das notas baixas, o Realyz parou de indicar você para os órgãos. Faça a sua retratação: conte o que aconteceu e o que vai fazer diferente. O Realyz analisa e pode liberar você de novo.' },
    recuperacao: { nome: 'Em recuperação', cor: 'azul', texto: 'Sua retratação foi aprovada. Você voltou a receber pedidos. Se os próximos serviços forem bem avaliados, o selo sai e você volta ao normal.' },
  };
  const situacaoRow = (cnpj) => db.prepare('SELECT * FROM prest_situacao WHERE cnpj = ?').get(cnpj);
  function situacaoView(cnpj) {
    const r = situacaoRow(cnpj) || { faixa: 'verde', retratacao_status: 'nenhuma', teste_restantes: 0 };
    const f = FAIXAS[r.faixa];
    const podeRetratar = r.faixa === 'vermelho' && r.retratacao_status !== 'enviada' && !(r.retratacao_status === 'recusada' && r.decidido_em && r.decidido_em + ESPERA_RECUSA > agora());
    return {
      faixa: r.faixa, nome: f.nome, cor: f.cor, texto: f.texto, motivo: r.motivo || '', desde: r.desde || null,
      testeRestantes: r.faixa === 'recuperacao' ? r.teste_restantes : 0,
      retratacao: r.retratacao ? { ...JSON.parse(r.retratacao), status: r.retratacao_status, resposta: r.decisao_motivo || null } : null,
      podeRetratar,
      retratarDepoisDe: r.retratacao_status === 'recusada' && r.decidido_em ? r.decidido_em + ESPERA_RECUSA : null,
    };
  }
  const bloqueado = (cnpj) => { const r = situacaoRow(cnpj); return !!r && r.faixa === 'vermelho'; };
  function mudarFaixa(cnpj, faixa, motivo, extra = {}) {
    const ant = situacaoRow(cnpj);
    const t = agora();
    if (!ant) db.prepare('INSERT INTO prest_situacao (cnpj, faixa, desde, motivo, updated_at) VALUES (?,?,?,?,?)').run(cnpj, faixa, t, motivo || '', t);
    else if (ant.faixa !== faixa || extra.forcar) db.prepare('UPDATE prest_situacao SET faixa = ?, desde = ?, motivo = ?, updated_at = ? WHERE cnpj = ?').run(faixa, t, motivo || '', t, cnpj);
    if (extra.teste != null) db.prepare('UPDATE prest_situacao SET teste_restantes = ? WHERE cnpj = ?').run(extra.teste, cnpj);
    if ((!ant && faixa !== 'verde') || (ant && ant.faixa !== faixa)) {
      const dono = db.prepare('SELECT user_id FROM orcamentos_publicos WHERE cnpj = ? ORDER BY created_at DESC LIMIT 1').get(cnpj);
      if (dono) avisar(dono.user_id, 'prestador-faixa', { faixa, nome: FAIXAS[faixa].nome, texto: FAIXAS[faixa].texto });
    }
  }
  // Recalcula depois de cada avaliação (e de avaliação removida pelo Realyz).
  function recalcularFaixa(cnpj, nova = null) {
    const r = situacaoRow(cnpj);
    if (r && r.faixa === 'vermelho') return; // só sai pela retratação aprovada
    if (r && r.faixa === 'recuperacao') {
      if (!nova) return;
      if (nova.estrelas <= 2) return mudarFaixa(cnpj, 'vermelho', 'Nova nota baixa durante o período de recuperação.', { teste: 0 });
      const resta = Math.max(0, r.teste_restantes - 1);
      if (resta === 0) return mudarFaixa(cnpj, 'verde', 'Período de recuperação concluído com boas avaliações.', { teste: 0 });
      return db.prepare('UPDATE prest_situacao SET teste_restantes = ?, updated_at = ? WHERE cnpj = ?').run(resta, agora(), cnpj);
    }
    const desde = Math.max(agora() - ANO, r ? r.zerado_em : 0);
    const a = db.prepare('SELECT COUNT(*) n, AVG(estrelas) m, SUM(CASE WHEN estrelas <= 2 THEN 1 ELSE 0 END) ruins FROM orgao_avaliacoes WHERE cnpj = ? AND created_at > ?').get(cnpj, desde);
    if ((a.ruins || 0) >= 2) return mudarFaixa(cnpj, 'vermelho', `${a.ruins} notas de 1 ou 2 estrelas em 12 meses.`);
    if (a.n >= 3 && a.m < 3.5) return mudarFaixa(cnpj, 'vermelho', `Média recente de ${String(Math.round(a.m * 10) / 10).replace('.', ',')} estrelas.`);
    if ((a.ruins || 0) >= 1) return mudarFaixa(cnpj, 'amarelo', 'Uma nota de 1 ou 2 estrelas em 12 meses.');
    if (r) mudarFaixa(cnpj, 'verde', '');
  }

  // O prestador manda a retratação (uma por vez; recusada, pode mandar de novo depois de 30 dias).
  function retratar(user, cnpj, body = {}) {
    cnpj = so(cnpj);
    if (!cnpjsDaConta(user.id).some((c) => c.cnpj === cnpj)) fail(403, 'Esse CNPJ não é da sua conta.');
    const v = situacaoView(cnpj);
    if (v.faixa !== 'vermelho') fail(409, 'A retratação é para quem está com a situação Em análise.');
    if (!v.podeRetratar) fail(409, v.retratacao && v.retratacao.status === 'enviada' ? 'Sua retratação já está com o Realyz. Aguarde a resposta.' : 'Você poderá mandar outra retratação 30 dias depois da recusa.', 'retratacao_espera');
    const oQue = corta(body.oQueAconteceu, 2000);
    const fazer = corta(body.oQueVaiMudar, 2000);
    if (oQue.length < 30) fail(400, 'Conte com mais detalhes o que aconteceu no serviço.');
    if (fazer.length < 20) fail(400, 'Conte o que você vai fazer diferente nos próximos serviços.');
    const fotos = (Array.isArray(body.fotos) ? body.fotos : []).slice(0, 10).map((f) => {
      const mid = (/media\/([^/.?]+)/.exec(String(f || '')) || [])[1] || String(f || '').replace(/\..*$/, '');
      const m = mid && db.prepare('SELECT id, owner_id, mime FROM media WHERE id = ?').get(mid);
      if (!m || m.owner_id !== user.id) fail(400, 'Envie as fotos e documentos pelo app.');
      return { mediaId: m.id, mime: m.mime };
    });
    db.prepare("UPDATE prest_situacao SET retratacao = ?, retratacao_status = 'enviada', retratacao_user = ?, decisao_motivo = NULL, updated_at = ? WHERE cnpj = ?")
      .run(JSON.stringify({ oQueAconteceu: oQue, oQueVaiMudar: fazer, fotos, enviadaEm: agora() }), user.id, agora(), cnpj);
    return situacaoView(cnpj);
  }
  // Admin: retratações esperando análise, com as avaliações ruins para conferir (e o contato do órgão).
  function retratacoesAdmin() {
    return db.prepare("SELECT * FROM prest_situacao WHERE retratacao_status = 'enviada' ORDER BY updated_at").all().map((r) => {
      const nome = db.prepare('SELECT razao FROM orcamentos_publicos WHERE cnpj = ? ORDER BY created_at DESC LIMIT 1').get(r.cnpj);
      const ruins = db.prepare('SELECT * FROM orgao_avaliacoes WHERE cnpj = ? AND estrelas <= 2 ORDER BY created_at DESC LIMIT 10').all(r.cnpj).map((a) => {
        const og = db.prepare('SELECT nome, telefone, responsavel FROM orgaos WHERE id = ?').get(a.orgao_id);
        return { ...avaliacaoView(a), telefoneOrgao: og ? og.telefone || '' : '', responsavelOrgao: og ? og.responsavel || '' : '' };
      });
      return { cnpj: r.cnpj, empresa: nome ? nome.razao : r.cnpj, motivo: r.motivo, desde: r.desde, retratacao: JSON.parse(r.retratacao), reputacao: reputacao(r.cnpj), avaliacoesRuins: ruins };
    });
  }
  function decidirRetratacao(cnpj, aprovar, motivo = '') {
    cnpj = so(cnpj);
    const r = situacaoRow(cnpj);
    if (!r || r.retratacao_status !== 'enviada') fail(404, 'Retratação não encontrada.');
    const resp = corta(motivo, 600);
    if (!aprovar && resp.length < 10) fail(400, 'Explique ao prestador por que a retratação foi recusada.');
    db.prepare('UPDATE prest_situacao SET retratacao_status = ?, decisao_motivo = ?, decidido_em = ?, updated_at = ? WHERE cnpj = ?').run(aprovar ? 'aprovada' : 'recusada', resp || null, agora(), agora(), cnpj);
    if (aprovar) {
      db.prepare('UPDATE prest_situacao SET zerado_em = ? WHERE cnpj = ?').run(agora(), cnpj);
      mudarFaixa(cnpj, 'recuperacao', 'Retratação aprovada pelo Realyz.', { teste: TESTE });
    } else if (r.retratacao_user) {
      avisar(r.retratacao_user, 'prestador-retratacao', { aprovada: false, resposta: resp });
    }
    return situacaoView(cnpj);
  }
  // Admin: tira uma avaliação que for vingança, ofensa ou não tiver nada a ver com o serviço.
  function removerAvaliacao(id, motivo = '') {
    const a = db.prepare('SELECT * FROM orgao_avaliacoes WHERE id = ?').get(id);
    if (!a) fail(404, 'Avaliação não encontrada.');
    if (corta(motivo, 300).length < 10) fail(400, 'Diga por que a avaliação foi tirada.');
    db.prepare('DELETE FROM orgao_avaliacoes WHERE id = ?').run(id);
    const r = situacaoRow(a.cnpj);
    if (r && r.faixa === 'vermelho' && r.retratacao_status !== 'enviada') {
      db.prepare("UPDATE prest_situacao SET faixa = 'amarelo' WHERE cnpj = ?").run(a.cnpj); // reavalia do zero
    }
    recalcularFaixa(a.cnpj);
    avisar(a.prestador_id, 'prestador-retratacao', { aprovada: true, resposta: 'O Realyz tirou uma avaliação que não seguia as regras.' });
    return { ok: true, situacao: situacaoView(a.cnpj) };
  }

  function orcamentosDoPedido(pedidoId) {
    const rows = db.prepare('SELECT * FROM orcamentos_publicos WHERE pedido_id = ? ORDER BY total_cents, created_at').all(pedidoId);
    // Sócio ou endereço em comum entre dois orçamentos do mesmo pedido.
    const alerta = (r) => {
      const meus = (r.socios || '').split('|').filter(Boolean);
      return rows.some((x) => x.id !== r.id && ((r.endereco && x.endereco === r.endereco) || meus.some((s) => (x.socios || '').split('|').includes(s))));
    };
    return rows.map((r, i) => ({ ...orcView(r), menor: i === 0, reputacao: reputacao(r.cnpj), alerta: alerta(r) ? 'Tem sócio ou endereço em comum com outro orçamento deste pedido. Confira antes de escolher.' : null }));
  }

  function meusPedidos(user) {
    const o = orgaoDe(user.id);
    if (!o) return { orgao: null, pedidos: [] };
    return { orgao: orgaoView(o), pedidos: db.prepare('SELECT * FROM pedidos_orcamento WHERE orgao_id = ? ORDER BY created_at DESC LIMIT 100').all(o.id).map((p) => pedidoView(p, { dono: true })) };
  }
  function verPedidoDono(user, id) {
    const o = exigirOrgao(user);
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ? AND orgao_id = ?').get(id, o.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    return pedidoView(p, { dono: true });
  }

  // Abertos para quem orça: os da(s) cidade(s) que ele acompanha (ou uma cidade pedida).
  function abertos(user, { cidade } = {}) {
    const pr = db.prepare('SELECT cidades FROM lic_prefs WHERE user_id = ?').get(user.id);
    let ibges = pr ? JSON.parse(pr.cidades).map((c) => c.ibge) : [];
    if (cidade) ibges = [so(cidade).slice(0, 7)];
    const t = agora();
    const rows = ibges.includes('*')
      ? db.prepare("SELECT * FROM pedidos_orcamento WHERE status = 'aberto' AND prazo > ? ORDER BY prazo LIMIT 200").all(t)
      : ibges.length
        ? db.prepare(`SELECT * FROM pedidos_orcamento WHERE status = 'aberto' AND prazo > ? AND ibge IN (${ibges.map(() => '?').join(',')}) ORDER BY prazo LIMIT 200`).all(t, ...ibges)
        : [];
    const assinante = temPlano(user.id);
    const pedidos = rows.map((p) => pedidoView(p, { userId: user.id }));
    return { podeOrcar: podeOrcar(user.id), assinante, precoPlano: 29.9, cnpjs: cnpjsDaConta(user.id), pedidos: assinante ? pedidos : pedidos.map(previa) };
  }

  // ── Pasta de documentos de quem orça ──
  const docValido = (d, t = agora()) => !!d && (!TIPOS_DOC[d.tipo] || !TIPOS_DOC[d.tipo].validade || (d.validade && d.validade >= hojeBR(t)));
  const docsDe = (userId) => db.prepare('SELECT * FROM docs_trabalho WHERE user_id = ?').all(userId);
  function meusDocs(user) {
    const tem = Object.fromEntries(docsDe(user.id).map((d) => [d.tipo, d]));
    return Object.entries(TIPOS_DOC).map(([tipo, t]) => {
      const d = tem[tipo];
      return { tipo, nome: t.nome, onde: t.onde, pedeValidade: t.validade, enviado: !!d, valido: docValido(d), validade: d ? d.validade : null, codigo: d ? d.codigo : '', mime: d ? d.mime : null, arquivo: d ? `/trabalho/documentos/${tipo}/arquivo` : null };
    });
  }
  function salvarDoc(user, tipo, body = {}) {
    const t = TIPOS_DOC[tipo];
    if (!t) fail(400, 'Tipo de documento desconhecido.');
    const mid = (/media\/([^/.?]+)/.exec(String(body.arquivo || '')) || [])[1] || String(body.mediaId || '').replace(/\..*$/, '');
    const m = mid && db.prepare('SELECT id, owner_id, mime FROM media WHERE id = ?').get(mid);
    if (!m || m.owner_id !== user.id) fail(400, 'Envie o arquivo do documento (PDF ou foto).');
    if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(m.mime)) fail(400, 'O documento tem que ser PDF ou foto.');
    let validade = null;
    if (t.validade) {
      validade = String(body.validade || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(validade)) fail(400, 'Informe a data de validade que está na certidão.');
      if (validade < hojeBR(agora())) fail(400, 'Essa certidão já venceu. Tire uma nova (quase todas são gratuitas e saem na hora).');
    }
    db.prepare(`INSERT INTO docs_trabalho (user_id, tipo, media_id, mime, validade, codigo, updated_at) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(user_id, tipo) DO UPDATE SET media_id = excluded.media_id, mime = excluded.mime, validade = excluded.validade, codigo = excluded.codigo, updated_at = excluded.updated_at`)
      .run(user.id, tipo, m.id, m.mime, validade, corta(body.codigo, 80), agora());
    return meusDocs(user);
  }
  const apagarDoc = (user, tipo) => (db.prepare('DELETE FROM docs_trabalho WHERE user_id = ? AND tipo = ?').run(user.id, tipo), meusDocs(user));
  const arquivoMeu = (user, tipo) => {
    const d = db.prepare('SELECT * FROM docs_trabalho WHERE user_id = ? AND tipo = ?').get(user.id, tipo);
    if (!d) fail(404, 'Documento não encontrado.');
    return { mediaId: d.media_id, mime: d.mime, nome: `${tipo}${d.mime === 'application/pdf' ? '.pdf' : '.jpg'}` };
  };

  // Antes de começar o orçamento: o que o órgão pede, o que já está em dia e a regra da taxa.
  function preparar(user, pedidoId) {
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(pedidoId);
    if (!p) fail(404, 'Pedido não encontrado.');
    exigirPlano(user.id);
    const exigidos = JSON.parse(p.docs_exigidos || '[]');
    const tem = Object.fromEntries(docsDe(user.id).map((d) => [d.tipo, d]));
    const lista = exigidos.map((tipo) => ({ tipo, nome: TIPOS_DOC[tipo].nome, onde: TIPOS_DOC[tipo].onde, enviado: !!tem[tipo], valido: docValido(tem[tipo]), validade: tem[tipo] ? tem[tipo].validade : null }));
    const faltam = lista.filter((d) => !d.valido);
    return {
      pedido: { id: p.id, titulo: p.titulo, prazo: p.prazo, aberto: p.status === 'aberto' && p.prazo > agora() },
      documentos: lista,
      faltam: faltam.length,
      portes: JSON.parse(p.portes || '[]').map((x) => PORTES[x]),
      exigeFotos: !!p.exige_fotos,
      podeComecar: !faltam.length && podeOrcar(user.id),
      taxaPct: TAXA_ORCAMENTO_PCT, taxaRegra: REGRA_TAXA_ORCAMENTO,
      regra: `O orçamento é preenchido aqui e sai com a taxa da plataforma Realyz (${REGRA_TAXA_ORCAMENTO}) somada e escrita nele, como está no Termo de Adesão (item 25-C). A taxa só é cobrada se o órgão escolher o seu orçamento e o serviço for concluído.`,
    };
  }

  // ── Orçamento ──
  async function enviarOrcamento(user, pedidoId, body = {}) {
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(pedidoId);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (p.status !== 'aberto' || p.prazo <= agora()) fail(409, 'O prazo desse pedido já acabou.');
    exigirPlano(user.id);
    const o = db.prepare('SELECT * FROM orgaos WHERE id = ?').get(p.orgao_id);
    if (o.owner_id === user.id) fail(400, 'O órgão não orça o próprio pedido.');
    const meus = cnpjsDaConta(user.id);
    if (db.prepare("SELECT 1 FROM orcamentos_publicos WHERE user_id = ? AND comissao = 'pendente'").get(user.id)) fail(402, 'Você tem a taxa do Realyz de um serviço para órgão público em aberto. Pague em Licitações › Meus para voltar a orçar.', 'taxa_pendente');
    if (!meus.length) fail(403, 'Para orçar, crie seu perfil de trabalho com CNPJ (MEI, ME ou EPP) no Perfil › Perfil de trabalho.', 'sem_cnpj');
    const cnpj = so(body.cnpj) || meus[0].cnpj;
    const meu = meus.find((m) => m.cnpj === cnpj);
    if (bloqueado(cnpj)) fail(403, 'Por causa das notas baixas, o Realyz parou de indicar esta empresa para os órgãos. Faça a sua retratação em Licitações › Meus.', 'em_analise');
    if (!meu) fail(400, 'Use um CNPJ da sua conta.');
    if (db.prepare('SELECT 1 FROM orcamentos_publicos WHERE pedido_id = ? AND (cnpj = ? OR user_id = ?)').get(p.id, cnpj, user.id)) fail(409, 'Você já mandou orçamento para esse pedido. Depois de enviado, ele não muda.');
    const base = Math.round(Number(body.valor) * 100);
    if (!Number.isFinite(base) || base < 100) fail(400, 'Informe o valor do serviço ou dos produtos (sem a taxa do Realyz).');
    if (base > 100000000) fail(400, 'Valor alto demais para pedido de orçamento. Use a licitação oficial.');
    const frete = Math.max(0, Math.round(Number(body.frete || 0) * 100));
    const prazoEntrega = corta(body.prazoEntrega, 80);
    if (!prazoEntrega) fail(400, 'Informe o prazo de entrega ou de execução (ex.: "5 dias úteis").');
    const validade = Math.min(90, Math.max(5, Math.round(Number(body.validadeDias) || 30)));
    const chavePix = chavePixValida(body.chavePix);
    if (!chavePix) fail(400, 'Informe a chave Pix da conta da sua empresa (CNPJ, e-mail, celular ou chave aleatória). É nela que o órgão vai pagar você.', 'chave_pix');
    if (!body.declaracao) fail(400, 'Confirme a declaração: o orçamento é seu, sem combinação com outras empresas.');
    const exigidos = JSON.parse(p.docs_exigidos || '[]');
    const tem = Object.fromEntries(docsDe(user.id).map((d) => [d.tipo, d]));
    const faltam = exigidos.filter((t) => !docValido(tem[t]));
    if (faltam.length) fail(409, `Faltam documentos em dia: ${faltam.map((t) => TIPOS_DOC[t].nome).join(', ')}. Envie na sua pasta de documentos e volte.`, 'docs_faltando');
    if (exigidos.length && !body.autorizoDocs) fail(400, 'Autorize o envio dos seus documentos a este órgão.');
    const docs = exigidos.map((t) => ({ tipo: t, nome: TIPOS_DOC[t].nome, mediaId: tem[t].media_id, mime: tem[t].mime, validade: tem[t].validade, codigo: tem[t].codigo }));
    // Sócios e endereço pela Receita, para o alerta de orçamento combinado.
    const d = await consultarCnpj(cfg, cnpj);
    if (d && d.descricao_situacao_cadastral && !/ativa/i.test(d.descricao_situacao_cadastral)) fail(400, 'Seu CNPJ não está ativo na Receita. Regularize antes de orçar.');
    const portesOk = JSON.parse(p.portes || '[]');
    const porte = porteDe(d);
    if (porte && portesOk.length && !portesOk.includes(porte)) fail(403, `Este órgão aceita só ${portesOk.map((x) => PORTES[x]).join(', ')}. Pela Receita, o seu CNPJ é ${PORTES[porte]}.`, 'porte');
    const socios = d && Array.isArray(d.qsa) ? d.qsa.map((s) => so(s.cnpj_cpf_do_socio) || String(s.nome_socio || '').toUpperCase().trim()).filter(Boolean).join('|') : '';
    const endereco = d ? [so(d.cep), String(d.numero || '').trim().toUpperCase()].filter(Boolean).join('-') : '';
    const taxa = taxaOrcamentoCents(base + frete);
    const id = newId('op');
    db.prepare(`INSERT INTO orcamentos_publicos (id, pedido_id, user_id, cnpj, razao, valor_base_cents, taxa_cents, total_cents, frete_cents, prazo_entrega, validade_dias, observacao, socios, endereco, status, docs, chave_pix, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'enviado',?,?,?)`)
      .run(id, p.id, user.id, cnpj, corta((d && d.razao_social) || meu.nome, 150), base, taxa, base + frete + taxa, frete, prazoEntrega, validade, corta(body.observacao, 1000), socios, endereco, JSON.stringify(docs), chavePix, agora());
    avisar(o.owner_id, 'orcamento-recebido', { pedidoId: p.id, titulo: p.titulo, recebidos: contar(p.id) });
    return orcView(db.prepare('SELECT * FROM orcamentos_publicos WHERE id = ?').get(id), true);
  }

  // Simulação para o app mostrar o total antes de enviar.
  const simular = (valor, frete = 0) => {
    const base = Math.round(Number(valor) * 100) || 0;
    const fr = Math.round(Number(frete) * 100) || 0;
    const taxa = taxaOrcamentoCents(base + fr);
    return { valorBase: toReais(base), frete: toReais(fr), taxa: toReais(taxa), total: toReais(base + fr + taxa), avisoTaxa: avisoTaxaDe(taxa) };
  };

  function meusOrcamentos(user) {
    return db.prepare('SELECT o.*, p.titulo, p.status AS pedido_status, g.nome AS orgao FROM orcamentos_publicos o JOIN pedidos_orcamento p ON p.id = o.pedido_id JOIN orgaos g ON g.id = p.orgao_id WHERE o.user_id = ? ORDER BY o.created_at DESC LIMIT 100')
      .all(user.id).map((r) => {
        const v = { ...orcView(r, true), pedidoId: r.pedido_id, titulo: r.titulo, orgao: r.orgao, pedidoStatus: r.pedido_status };
        if (r.status === 'vencedor') {
          const pd = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(r.pedido_id);
          v.relatorioAprovado = !!pd.relatorio_aprovado_em;
          v.podePagarTaxa = r.comissao !== 'paga' && pd.status !== 'cancelado';
          v.exigeFotos = !!db.prepare('SELECT exige_fotos FROM pedidos_orcamento WHERE id = ?').get(r.pedido_id).exige_fotos;
          // Rede de Parceiros: material do serviço com 10% nas lojas parceiras, pagando pelo Realyz.
          const st = rede ? rede.prestador(user.id) : null;
          v.rede = { pct: 10, ligado: !!(st && st.ligado), vale: !!(st && st.vale), dica: st && st.vale ? 'Compre o material deste serviço nas lojas Parceiras Realyz com 10% de desconto, pagando pelo app. As notas entram no seu relatório.' : 'Ligue a Rede de Parceiros (plano em dia) e compre o material com 10% de desconto nas lojas parceiras. As notas entram no seu relatório.' };
        }
        return v;
      });
  }

  // ── Escolha, conclusão e taxa ──
  function escolher(user, pedidoId, body = {}) {
    const o = exigirOrgao(user);
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ? AND orgao_id = ?').get(pedidoId, o.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (p.status !== 'aberto') fail(409, 'Esse pedido já teve escolha.');
    const lista = orcamentosDoPedido(p.id);
    if (!lista.length) fail(409, 'Ainda não chegou nenhum orçamento.');
    if (p.prazo > agora()) fail(409, 'Os orçamentos abrem quando o prazo acabar. Aí você escolhe.');
    const esc = lista.find((x) => x.id === body.orcamentoId);
    if (!esc) fail(400, 'Escolha um dos orçamentos do pedido.');
    const motivo = corta(body.motivo, 500);
    if ((lista.length < 3 || !esc.menor) && motivo.length < 10) fail(400, lista.length < 3 ? 'Vieram menos de 3 orçamentos: registre o motivo (ex.: "só 2 empresas atendem a cidade").' : 'Você não escolheu o menor preço: registre o motivo (qualidade, prazo, frete…).');
    tx(db, () => {
      db.prepare("UPDATE pedidos_orcamento SET status = 'escolhido', vencedor_id = ?, escolha_motivo = ?, updated_at = ? WHERE id = ?").run(esc.id, motivo || 'Menor preço', agora(), p.id);
      db.prepare("UPDATE orcamentos_publicos SET status = CASE WHEN id = ? THEN 'vencedor' ELSE 'nao_escolhido' END WHERE pedido_id = ?").run(esc.id, p.id);
    });
    for (const r of db.prepare('SELECT * FROM orcamentos_publicos WHERE pedido_id = ?').all(p.id)) {
      avisar(r.user_id, 'orcamento-resultado', { pedidoId: p.id, titulo: p.titulo, venceu: r.id === esc.id, orgao: o.nome, rede: r.id === esc.id });
    }
    return verPedidoDono(user, p.id);
  }

  // ── Conclusão: relatório aprovado → prestador paga a taxa → órgão gera o QR → prestador lê e encerra ──
  // Sem a taxa paga, o órgão não consegue gerar o QR e o serviço fica em aberto. Enquanto a taxa estiver em
  // aberto, o prestador não manda orçamentos nem aceita chamados novos no Realyz.
  const QR_VALIDADE = DIA;
  const linkQr = (p) => `realys://orgao-pedido/${p.id}/concluir/${p.qr_token}`;
  const vencedorDe = (p) => (p.vencedor_id ? db.prepare('SELECT * FROM orcamentos_publicos WHERE id = ?').get(p.vencedor_id) : null);
  function conclusaoView(p) {
    if (!p.vencedor_id) return null;
    const r = vencedorDe(p);
    const paga = !!r && r.comissao === 'paga';
    const qrValido = paga && p.status === 'escolhido' && p.qr_token && p.qr_expira > agora();
    return {
      relatorioEnviado: !!(r && r.relatorio),
      relatorioAprovado: !!p.relatorio_aprovado_em,
      taxa: r ? toReais(r.taxa_cents) : null,
      taxaPaga: paga,
      taxaPagaEm: r ? r.taxa_paga_em || null : null,
      podeGerarQr: p.status === 'escolhido' && !!p.relatorio_aprovado_em && paga,
      qr: qrValido ? { link: linkQr(p), expira: p.qr_expira } : null,
      concluido: p.status === 'concluido',
      // O órgão paga o total direto ao prestador, na chave Pix do CNPJ dele. O dinheiro não passa pelo Realyz.
      pagamento: r ? {
        favorecido: r.razao,
        cnpj: r.cnpj,
        chavePix: r.chave_pix || null,
        valor: toReais(r.total_cents),
        aviso: r.chave_pix
          ? `Pague ${brl(r.total_cents)} direto na chave Pix de ${r.razao} (CNPJ ${r.cnpj}). Confira se o nome que aparece no Pix é o dessa empresa. O dinheiro não passa pelo Realyz e o órgão não paga taxa.`
          : `Pague ${brl(r.total_cents)} direto na conta de ${r.razao} (CNPJ ${r.cnpj}). Peça a chave Pix pela conversa.`,
      } : null,
    };
  }

  // 1) O órgão aprova o relatório final. A taxa passa a ser devida pelo prestador.
  function aprovarRelatorio(user, pedidoId) {
    const o = exigirOrgao(user);
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ? AND orgao_id = ?').get(pedidoId, o.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (p.status !== 'escolhido') fail(409, p.status === 'concluido' ? 'Já está concluído.' : 'Escolha um orçamento primeiro.');
    const r = vencedorDe(p);
    if (!r || !r.relatorio) fail(409, 'Aguarde o relatório final do prestador (com as fotos, se você pediu).', 'sem_relatorio');
    if (!p.relatorio_aprovado_em) {
      db.prepare('UPDATE pedidos_orcamento SET relatorio_aprovado_em = ?, updated_at = ? WHERE id = ?').run(agora(), agora(), p.id);
      if (r.comissao === 'nenhuma') db.prepare("UPDATE orcamentos_publicos SET comissao = 'pendente', lembrete_em = ? WHERE id = ?").run(agora(), r.id);
      if (r.comissao !== 'paga') avisar(r.user_id, 'orcamento-aprovado', { pedidoId: p.id, titulo: p.titulo, orgao: o.nome, valor: toReais(r.taxa_cents) });
    }
    return verPedidoDono(user, p.id);
  }

  // 2) O prestador paga a taxa do Realyz pela carteira. O órgão é avisado e já pode gerar o QR.
  function pagarTaxa(user, orcamentoId) {
    const r = db.prepare('SELECT * FROM orcamentos_publicos WHERE id = ? AND user_id = ?').get(orcamentoId, user.id);
    if (!r) fail(404, 'Orçamento não encontrado.');
    if (r.status !== 'vencedor') fail(409, 'A taxa é só do orçamento escolhido pelo órgão.');
    if (r.comissao === 'paga') fail(409, 'A taxa deste serviço já está paga.');
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(r.pedido_id);
    if (p.status === 'cancelado') fail(409, 'Este pedido foi cancelado.');
    const saldo = db.prepare('SELECT balance FROM wallets WHERE user_id = ?').get(user.id);
    if (!saldo || saldo.balance < r.taxa_cents) fail(402, `Saldo insuficiente. Coloque ${brl(r.taxa_cents - ((saldo && saldo.balance) || 0))} na carteira por Pix e toque em pagar de novo.`, 'saldo_insuficiente');
    tx(db, () => {
      wallet.pay(r.user_id, r.taxa_cents, 'Taxas', 'Taxa Realyz do orçamento público', r.id);
      wallet.move('realys', 'saldo', r.taxa_cents, 'Taxas', 'Taxa de orçamento público', r.id);
      if (fiscal) fiscal.registrar({ origem: 'comissao_orcamento_publico', ref: r.id, tomadorId: r.user_id, valorCents: r.taxa_cents });
      db.prepare("UPDATE orcamentos_publicos SET comissao = 'paga', taxa_paga_em = ? WHERE id = ?").run(agora(), r.id);
    });
    const og = db.prepare('SELECT owner_id FROM orgaos WHERE id = ?').get(p.orgao_id);
    avisar(og.owner_id, 'orcamento-taxa-paga', { pedidoId: p.id, titulo: p.titulo, empresa: r.razao, aprovado: !!p.relatorio_aprovado_em });
    return meusOrcamentos(user).find((x) => x.id === r.id);
  }

  // 3) O órgão gera o QR Code de conclusão (só com a taxa paga). Uso único, vale 24 h; vencido, gera outro.
  function gerarQr(user, pedidoId) {
    const o = exigirOrgao(user);
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ? AND orgao_id = ?').get(pedidoId, o.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (p.status !== 'escolhido') fail(409, p.status === 'concluido' ? 'Já está concluído.' : 'Escolha um orçamento primeiro.');
    if (!p.relatorio_aprovado_em) fail(409, 'Aprove o relatório final do prestador primeiro.', 'relatorio_nao_aprovado');
    const r = vencedorDe(p);
    if (!r || r.comissao !== 'paga') fail(409, 'O prestador ainda não pagou a taxa do Realyz. O QR de conclusão sai assim que ele pagar, e você recebe um aviso.', 'taxa_nao_paga');
    if (!(p.qr_token && p.qr_expira > agora())) {
      db.prepare('UPDATE pedidos_orcamento SET qr_token = ?, qr_expira = ?, updated_at = ? WHERE id = ?').run(randomBytes(16).toString('hex'), agora() + QR_VALIDADE, agora(), p.id);
    }
    return verPedidoDono(user, p.id);
  }

  // 4) O prestador lê o QR na tela do órgão (ou abre o link que o órgão mandou) e o serviço é concluído.
  function concluirPorQr(user, orcamentoId, token) {
    const r = db.prepare('SELECT * FROM orcamentos_publicos WHERE id = ? AND user_id = ?').get(orcamentoId, user.id);
    if (!r) fail(404, 'Orçamento não encontrado.');
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(r.pedido_id);
    if (p.vencedor_id !== r.id) fail(403, 'Esse serviço não é seu.');
    if (p.status === 'concluido') fail(409, 'Esse serviço já está concluído.');
    if (r.comissao !== 'paga') fail(402, 'Pague a taxa do Realyz para concluir o serviço.', 'taxa_nao_paga');
    if (!p.qr_token || p.qr_expira <= agora() || String(token || '') !== p.qr_token) fail(400, 'QR Code vencido ou errado. Peça ao órgão para gerar outro.', 'qr_invalido');
    db.prepare("UPDATE pedidos_orcamento SET status = 'concluido', qr_token = NULL, updated_at = ? WHERE id = ?").run(agora(), p.id);
    const o = db.prepare('SELECT * FROM orgaos WHERE id = ?').get(p.orgao_id);
    avisar(r.user_id, 'orcamento-concluido', { pedidoId: p.id, titulo: p.titulo, orgao: o.nome });
    avisar(o.owner_id, 'orcamento-encerrado', { pedidoId: p.id, titulo: p.titulo, empresa: r.razao });
    return meusOrcamentos(user).find((x) => x.id === r.id);
  }
  // Conclusão a partir do link do QR (realys://orgao-pedido/ID/concluir/TOKEN).
  function concluirPorLink(user, pedidoId, token) {
    const r = db.prepare('SELECT * FROM orcamentos_publicos WHERE pedido_id = ? AND user_id = ? AND status = ?').get(pedidoId, user.id, 'vencedor');
    if (!r) fail(403, 'Esse QR é do serviço de outro prestador.');
    return concluirPorQr(user, r.id, token);
  }

  // Lembrete diário para quem está com a taxa em aberto (a taxa não é descontada sozinha: o prestador paga).
  const cobrarPendentes = () => {
    let n = 0;
    const limite = agora() - DIA;
    for (const r of db.prepare("SELECT * FROM orcamentos_publicos WHERE comissao = 'pendente' AND (lembrete_em IS NULL OR lembrete_em < ?) LIMIT 200").all(limite)) {
      db.prepare('UPDATE orcamentos_publicos SET lembrete_em = ? WHERE id = ?').run(agora(), r.id);
      avisar(r.user_id, 'orcamento-taxa', { valor: toReais(r.taxa_cents), aviso: `Pague ${brl(r.taxa_cents)} de taxa do Realyz para o órgão gerar o QR de conclusão. Até lá, o serviço fica em aberto e você não aceita novos trabalhos no Realyz.` });
      n++;
    }
    return n;
  };

  function cancelarPedido(user, pedidoId) {
    const o = exigirOrgao(user);
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ? AND orgao_id = ?').get(pedidoId, o.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (p.status !== 'aberto') fail(409, 'Só dá para cancelar pedido ainda aberto.');
    db.prepare("UPDATE pedidos_orcamento SET status = 'cancelado', updated_at = ? WHERE id = ?").run(agora(), p.id);
    for (const r of db.prepare('SELECT user_id FROM orcamentos_publicos WHERE pedido_id = ?').all(p.id)) avisar(r.user_id, 'orcamento-resultado', { pedidoId: p.id, titulo: p.titulo, cancelado: true, orgao: o.nome });
    return { ok: true };
  }

  // Nota de serviço do vencedor (pelo Realyz), no nome do órgão.
  async function emitirNota(user, orcamentoId, body = {}) {
    const r = db.prepare('SELECT * FROM orcamentos_publicos WHERE id = ? AND user_id = ?').get(orcamentoId, user.id);
    if (!r) fail(404, 'Orçamento não encontrado.');
    if (r.status !== 'vencedor') fail(409, 'A nota é do orçamento escolhido pelo órgão.');
    if (r.nota_chave) fail(409, 'Esse serviço já tem nota.');
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(r.pedido_id);
    const o = db.prepare('SELECT * FROM orgaos WHERE id = ?').get(p.orgao_id);
    if (!notaPrestador) fail(503, 'A emissão de nota não está disponível.');
    const n = await notaPrestador.emitirAvulsa(user, {
      cnpj: r.cnpj,
      valorCents: r.total_cents,
      descricao: corta(body.descricao, 2000) || `${p.titulo}. ${p.descricao}`.slice(0, 2000),
      tomador: { doc: o.cnpj, nome: o.nome },
    });
    db.prepare('UPDATE orcamentos_publicos SET nota_chave = ?, nota_numero = ? WHERE id = ?').run(n.chave, n.numero, r.id);
    return n;
  }

  // O órgão baixa um documento de uma empresa (só depois do prazo, só do próprio pedido).
  function arquivoParaOrgao(user, pedidoId, orcamentoId, tipo) {
    const o = exigirOrgao(user);
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ? AND orgao_id = ?').get(pedidoId, o.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (p.status === 'aberto' && p.prazo > agora()) fail(409, 'Os documentos abrem com os orçamentos, quando o prazo acabar.');
    const r = db.prepare('SELECT docs FROM orcamentos_publicos WHERE id = ? AND pedido_id = ?').get(orcamentoId, p.id);
    const d = r && JSON.parse(r.docs || '[]').find((x) => x.tipo === tipo);
    if (!d) fail(404, 'Documento não encontrado.');
    return { mediaId: d.mediaId, mime: d.mime, nome: `${tipo}${d.mime === 'application/pdf' ? '.pdf' : '.jpg'}` };
  }

  // Fotos e arquivos do pedido: para quem pode orçar (ou já orçou) e para o próprio órgão.
  function anexoDoPedido(user, pedidoId, mediaId) {
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(pedidoId);
    if (!p) fail(404, 'Pedido não encontrado.');
    const o = db.prepare('SELECT owner_id FROM orgaos WHERE id = ?').get(p.orgao_id);
    const pode = o.owner_id === user.id || podeOrcar(user.id);
    if (!pode) fail(403, 'Só prestadores e fornecedores com CNPJ veem os anexos.');
    if (o.owner_id !== user.id) exigirPlano(user.id);
    const a = JSON.parse(p.anexos || '[]').find((x) => x.mediaId === mediaId);
    if (!a) fail(404, 'Anexo não encontrado.');
    return { mediaId: a.mediaId, mime: a.mime, nome: a.mime === 'application/pdf' ? 'anexo.pdf' : a.mime.startsWith('image/') ? 'foto.jpg' : 'anexo' };
  }

  // Relatório final do vencedor: o que foi feito, fotos do serviço pronto (obrigatórias se o órgão pediu)
  // e as compras de material feitas pelo Realyz, com as notas das lojas.
  function enviarRelatorio(user, orcamentoId, body = {}) {
    const r = db.prepare('SELECT * FROM orcamentos_publicos WHERE id = ? AND user_id = ?').get(orcamentoId, user.id);
    if (!r) fail(404, 'Orçamento não encontrado.');
    if (r.status !== 'vencedor') fail(409, 'O relatório é do orçamento escolhido pelo órgão.');
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(r.pedido_id);
    if (p.status !== 'escolhido') fail(409, p.status === 'concluido' ? 'O órgão já concluiu este serviço.' : 'Este pedido não está em andamento.');
    const texto = corta(body.texto, 4000);
    if (texto.length < 20) fail(400, 'Conte no relatório o que foi feito (materiais, etapas, data de término).');
    const fotos = (Array.isArray(body.fotos) ? body.fotos : []).slice(0, 20).map((f) => {
      const mid = (/media\/([^/.?]+)/.exec(String(f || '')) || [])[1] || String(f || '').replace(/\..*$/, '');
      const m = mid && db.prepare('SELECT id, owner_id, mime FROM media WHERE id = ?').get(mid);
      if (!m || m.owner_id !== user.id || !m.mime.startsWith('image/')) fail(400, 'Envie as fotos pelo app.');
      return { mediaId: m.id, mime: m.mime };
    });
    if (p.exige_fotos && !fotos.length) fail(400, 'O órgão pediu fotos do serviço pronto. Tire e anexe as fotos.');
    const compras = [...new Set(Array.isArray(body.pedidos) ? body.pedidos : [])].slice(0, 20).map((id) => {
      const o = db.prepare('SELECT o.id, o.total, o.created_at, c.name AS loja FROM orders o JOIN companies c ON c.id = o.company_id WHERE o.id = ? AND o.buyer_id = ?').get(String(id), user.id);
      if (!o) fail(400, 'Só entram compras feitas por você no Realyz.');
      return o.id;
    });
    db.prepare('UPDATE orcamentos_publicos SET relatorio = ? WHERE id = ?').run(JSON.stringify({ texto, fotos, compras, enviadoEm: agora() }), r.id);
    const og = db.prepare('SELECT owner_id FROM orgaos WHERE id = ?').get(p.orgao_id);
    avisar(og.owner_id, 'orcamento-relatorio', { pedidoId: p.id, titulo: p.titulo, empresa: r.razao });
    return relatorioView(db.prepare('SELECT * FROM orcamentos_publicos WHERE id = ?').get(r.id));
  }
  // Compras pelo Realyz que o prestador pode juntar ao relatório (últimos 90 dias).
  const minhasCompras = (user) =>
    db.prepare("SELECT o.id, o.total, o.created_at, o.status, c.name AS loja FROM orders o JOIN companies c ON c.id = o.company_id WHERE o.buyer_id = ? AND o.status != 'Cancelado' AND o.created_at > ? ORDER BY o.created_at DESC LIMIT 50")
      .all(user.id, agora() - 90 * DIA).map((o) => ({ id: o.id, loja: o.loja, total: toReais(o.total), data: o.created_at, status: o.status }));
  function relatorioView(r) {
    if (!r || !r.relatorio) return null;
    const j = JSON.parse(r.relatorio);
    return {
      texto: j.texto,
      enviadoEm: j.enviadoEm,
      fotos: j.fotos.map((f) => ({ mime: f.mime, arquivo: `/orgao/pedidos/${r.pedido_id}/orcamentos/${r.id}/fotos/${f.mediaId}` })),
      compras: j.compras.map((id) => {
        const o = db.prepare('SELECT o.id, o.total, o.created_at, c.name AS loja, c.cnpj FROM orders o JOIN companies c ON c.id = o.company_id WHERE o.id = ?').get(id);
        const n = db.prepare("SELECT chave, link, status FROM fiscal_notas WHERE tipo = 'nfe' AND ref = ? ORDER BY created_at DESC LIMIT 1").get(id);
        return o ? { pedido: o.id, loja: o.loja, cnpjLoja: o.cnpj, total: toReais(o.total), data: o.created_at, nota: n && n.status === 'emitida' ? { chave: n.chave, link: n.link } : null } : null;
      }).filter(Boolean),
    };
  }
  function fotoDoRelatorio(user, pedidoId, orcamentoId, mediaId) {
    const o = exigirOrgao(user);
    const p = db.prepare('SELECT id FROM pedidos_orcamento WHERE id = ? AND orgao_id = ?').get(pedidoId, o.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    const r = db.prepare('SELECT relatorio FROM orcamentos_publicos WHERE id = ? AND pedido_id = ?').get(orcamentoId, p.id);
    const f = r && r.relatorio && JSON.parse(r.relatorio).fotos.find((x) => x.mediaId === mediaId);
    if (!f) fail(404, 'Foto não encontrada.');
    return { mediaId: f.mediaId, mime: f.mime, nome: 'foto.jpg' };
  }

  // Código de conferência da pesquisa de preços: o conteúdo (orçamentos e documentos) vira uma impressão
  // digital (hash). Quem recebe o PDF abre /v/orc/CODIGO e confere que nada mudou.
  const conteudoDe = (p) => JSON.stringify({
    pedido: [p.id, p.titulo, p.created_at, p.prazo],
    orcamentos: db.prepare('SELECT id, cnpj, total_cents, created_at, docs FROM orcamentos_publicos WHERE pedido_id = ? ORDER BY id').all(p.id)
      .map((r) => [r.id, r.cnpj, r.total_cents, r.created_at, JSON.parse(r.docs || '[]').map((d) => [d.tipo, d.mediaId, d.validade])]),
  });
  function codigoDe(p) {
    const hash = createHash('sha256').update(conteudoDe(p)).digest('hex');
    if (p.codigo && p.hash === hash) return p.codigo;
    const codigo = p.codigo || randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').slice(0, 8).toUpperCase();
    db.prepare('UPDATE pedidos_orcamento SET codigo = ?, hash = ? WHERE id = ?').run(codigo, hash, p.id);
    return codigo;
  }
  function conferir(codigo) {
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE codigo = ?').get(String(codigo || '').toUpperCase());
    if (!p) return null;
    const o = db.prepare('SELECT nome, cnpj FROM orgaos WHERE id = ?').get(p.orgao_id);
    const confere = createHash('sha256').update(conteudoDe(p)).digest('hex') === p.hash;
    const orcs = db.prepare('SELECT razao, cnpj, total_cents, created_at, status, docs FROM orcamentos_publicos WHERE pedido_id = ? ORDER BY total_cents').all(p.id)
      .map((r) => ({ empresa: r.razao, cnpj: r.cnpj, total: toReais(r.total_cents), enviadoEm: r.created_at, escolhido: r.status === 'vencedor', documentos: JSON.parse(r.docs || '[]').map((d) => ({ nome: d.nome, validade: d.validade, codigo: d.codigo })) }));
    return { confere, orgao: o, titulo: p.titulo, publicadoEm: p.created_at, prazo: p.prazo, orcamentos: orcs };
  }

  // Relatório de consolidação da pesquisa de preços (o app transforma em PDF).
  function consolidacao(user, pedidoId) {
    const v = verPedidoDono(user, pedidoId);
    if (!v.orcamentos) fail(409, 'Os orçamentos abrem quando o prazo acabar.');
    const p = db.prepare('SELECT * FROM pedidos_orcamento WHERE id = ?').get(pedidoId);
    const codigo = codigoDe(p);
    return {
      titulo: 'Consolidação da pesquisa de preços',
      orgao: v.orgao,
      pedido: { titulo: v.titulo, licitacao: v.licitacao, descricao: v.descricao, itens: v.itens, categoria: v.categoria, publicadoEm: p.created_at, prazo: v.prazo },
      orcamentos: v.orcamentos.map((x) => ({ id: x.id, empresa: x.empresa, cnpj: x.cnpj, total: x.total, valorBase: x.valorBase, frete: x.frete, taxa: x.taxa, prazoEntrega: x.prazoEntrega, validadeDias: x.validadeDias, observacao: x.observacao, enviadoEm: x.enviadoEm, menor: x.menor, reputacao: x.reputacao, alerta: x.alerta, escolhido: x.status === 'vencedor', documentos: x.documentos, relatorio: x.relatorio })),
      codigo,
      linkConferencia: `${cfg.publicUrl || 'https://api.realyz.com.br'}/v/orc/${codigo}`,
      escolha: p.vencedor_id ? { motivo: p.escolha_motivo } : null,
      observacao: `Orçamentos enviados pelas próprias empresas pelo Realyz, com CNPJ e data, sem alteração depois do envio. Cada valor inclui a taxa da plataforma Realyz (${REGRA_TAXA_ORCAMENTO}).`,
      geradoEm: agora(),
    };
  }

  return {
    cadastrarOrgao, salvarPerfil, addVitrine, tirarVitrine, perfilPublico, orgaoDe: (id) => orgaoView(orgaoDe(id)), pendentesAdmin, decidirOrgao, criarPedido, buscarLicitacao, recalcularFaixa, situacaoView, retratar, retratacoesAdmin, decidirRetratacao, removerAvaliacao, avaliar, responderAvaliacao, avaliacoesDe, minhasAvaliacoes, ranking, reputacao, aprovarRelatorio, pagarTaxa, gerarQr, concluirPorQr, concluirPorLink, concluir: aprovarRelatorio, meusPedidos, verPedidoDono, abertos,
    enviarOrcamento, simular, meusOrcamentos, anexoDoPedido, enviarRelatorio, minhasCompras, fotoDoRelatorio, meusDocs, salvarDoc, apagarDoc, arquivoMeu, preparar, arquivoParaOrgao, conferir, escolher, cobrarPendentes, cancelarPedido, emitirNota, consolidacao, podeOrcar,
  };
}
