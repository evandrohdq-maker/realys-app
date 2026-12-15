// Venda de planos de internet pela plataforma (operadoras como a Coprel Telecom; depois outras).
//
// Operadora (conta da empresa ou vendedor dela, pelo painel de funcionário):
//  - cadastra os planos, o modelo de contrato dela e se quer auditoria (chamada gravada) antes de seguir;
//  - sobe o KMZ/KML de viabilidade (HP) para o cliente pesquisar se a casa dele tem rede;
//  - manda o catálogo de planos na conversa (vira cartão com botão "Contratar") e acompanha os pedidos no
//    CRM; muda o status (em análise, aprovado, instalação agendada, instalado...);
//  - baixa a pasta do cliente (ficha, contrato assinado, comprovante de identidade, gravação) e a planilha.
// Cliente: vê a vitrine ou o catálogo, confere a viabilidade, escolhe o plano, autoriza o envio dos dados,
// assina o contrato da operadora com o rosto e acompanha o pedido.
// Realyz: comissão por instalação ativada, que vai para cobrança depois de N dias sem cancelamento.
// A biometria nunca sai do Realyz: a operadora recebe só "identidade verificada pelo Realyz em …".
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, createReadStream } from 'node:fs';
import { join } from 'node:path';
import { fail, newId, now, str, int, money, toReais } from '../http.js';
import { makeViabilidade, soDigitos } from '../viabilidade.js';
import { mediaIdOf } from './media.js';

const DIA = 86400000;
export const STATUS_PEDIDO = ['novo', 'em_analise', 'aprovado', 'agendado', 'instalado', 'cancelado', 'recusado'];
const STATUS_NOME = { novo: 'Novo pedido', em_analise: 'Em análise', aprovado: 'Aprovado', agendado: 'Instalação agendada', instalado: 'Instalado', cancelado: 'Cancelado', recusado: 'Recusado' };
// Para onde cada status pode ir.
const PASSOS = {
  novo: ['em_analise', 'aprovado', 'recusado', 'cancelado'],
  em_analise: ['aprovado', 'recusado', 'cancelado'],
  aprovado: ['agendado', 'instalado', 'cancelado'],
  agendado: ['instalado', 'agendado', 'cancelado'],
  instalado: ['cancelado'],
  cancelado: [],
  recusado: [],
};

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (cents) => 'R$ ' + (Math.round(cents) / 100).toFixed(2).replace('.', ',');
const dt = (t) => (t ? new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');
const cpfFmt = (d) => (/^\d{11}$/.test(d || '') ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : d || '');
const cnpjFmt = (d) => (/^\d{14}$/.test(d || '') ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}` : d || '');
const cepFmt = (d) => (/^\d{8}$/.test(d || '') ? `${d.slice(0, 5)}-${d.slice(5)}` : d || '');
const csv = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;

// Preenche o modelo de contrato da operadora. Campos: {{cliente.nome}}, {{cliente.cpf}}, {{cliente.nascimento}},
// {{cliente.email}}, {{cliente.telefone}}, {{endereco}}, {{cep}}, {{plano.nome}}, {{plano.velocidade}},
// {{plano.preco}}, {{plano.instalacao}}, {{plano.fidelidade}}, {{operadora.nome}}, {{operadora.cnpj}}, {{data}}.
export function preencherContrato(modelo, { ficha, plano, operadora, endereco, cep, at }) {
  const v = {
    'cliente.nome': ficha.nome, 'cliente.cpf': cpfFmt(ficha.cpf), 'cliente.nascimento': ficha.nascimento || '', 'cliente.email': ficha.email || '', 'cliente.telefone': ficha.telefone || '',
    endereco, cep: cepFmt(cep), 'plano.nome': plano.nome, 'plano.velocidade': plano.velocidade, 'plano.preco': brl(plano.precoCents) + ' por mês',
    'plano.instalacao': plano.instalacaoCents ? brl(plano.instalacaoCents) : 'grátis', 'plano.fidelidade': plano.fidelidadeMeses ? `${plano.fidelidadeMeses} meses` : 'sem fidelidade',
    'operadora.nome': operadora.nome, 'operadora.cnpj': cnpjFmt(operadora.cnpj), data: dt(at),
  };
  return String(modelo).replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k) => (k in v ? String(v[k]) : m));
}

export default function internetRoutes(r, deps) {
  const { db, cfg, hub, biometria, crm } = deps;
  const viab = makeViabilidade(db);
  const companyOf = (userId) => db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(userId);
  const minhaEmpresa = (user) => {
    const c = companyOf(user.id);
    if (!c) fail(403, 'Só a conta da operadora (CNPJ) ou um vendedor dela faz isso.');
    return c;
  };
  const opCfg = (companyId) => db.prepare('SELECT * FROM internet_operadoras WHERE company_id = ?').get(companyId) || { company_id: companyId, auditoria: 0, contrato_modelo: '', contrato_versao: 0, pede_documento: 0, comissao_cents: null, anexos: '[]' };
  const anexosDe = (o) => { try { return JSON.parse(o.anexos || '[]'); } catch (e) { return []; } };
  const anexoView = (a) => ({ nome: a.nome, url: `/media/${a.media}` });
  const comissaoDe = (companyId) => { const o = opCfg(companyId); return o.comissao_cents != null ? o.comissao_cents : cfg.internetComissaoCents; };
  const planoView = (p) => p && ({ id: p.id, companyId: p.company_id, nome: p.nome, velocidade: p.velocidade, preco: toReais(p.preco_cents), precoCents: p.preco_cents, instalacao: toReais(p.instalacao_cents), instalacaoCents: p.instalacao_cents, fidelidadeMeses: p.fidelidade_meses, descricao: p.descricao || '', cidades: JSON.parse(p.cidades || '[]'), ativo: !!p.ativo });
  const empresaPublica = (c) => ({ id: c.id, nome: c.name, logo: c.logo || null, ownerId: c.owner_id });

  // Comissão: instalada há N dias sem cancelar → vai para cobrança.
  function varrerComissoes() {
    db.prepare("UPDATE internet_pedidos SET comissao_status = 'a_cobrar', updated_at = ? WHERE status = 'instalado' AND comissao_status = 'carencia' AND instalado_em <= ?").run(now(), now() - cfg.internetComissaoDias * DIA);
  }

  const pedidoView = (p, { completo = false } = {}) => {
    const ficha = JSON.parse(p.ficha);
    const plano = JSON.parse(p.plano);
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(p.company_id);
    return {
      id: p.id, status: p.status, statusNome: STATUS_NOME[p.status], origem: p.origem, operadora: c ? empresaPublica(c) : null, plano,
      endereco: p.endereco, cep: cepFmt(p.cep), cliente: completo ? { ...ficha, cpf: cpfFmt(ficha.cpf) } : { nome: ficha.nome },
      contrato: { versao: p.contrato_versao, hash: p.contrato_hash, assinadoEm: p.assinado_em, ...(completo ? { texto: p.contrato_texto } : {}) },
      auditoria: { exigida: !!p.auditoria, feita: !!p.auditoria_media, em: p.auditoria_em || null },
      documentoEnviado: !!p.documento_media, agendamento: p.agendamento || null, obs: completo ? p.obs || '' : undefined,
      anexos: JSON.parse(p.anexos || '[]').map(anexoView),
      atendente: completo && p.atendente_id ? (() => { const a = db.prepare('SELECT id, name FROM users WHERE id = ?').get(p.atendente_id); return a ? { id: a.id, nome: a.name } : null; })() : null,
      instaladoEm: p.instalado_em || null, historico: JSON.parse(p.historico || '[]'),
      ...(completo ? { comissao: toReais(p.comissao_cents), comissaoStatus: p.comissao_status } : {}),
      createdAt: p.created_at, updatedAt: p.updated_at,
    };
  };
  const pedidoDaEmpresa = (user, id) => {
    const c = minhaEmpresa(user);
    const p = db.prepare('SELECT * FROM internet_pedidos WHERE id = ? AND company_id = ?').get(String(id), c.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    return { c, p };
  };
  // Pedido com dono: outro vendedor só mexe depois de "Assumir" (a empresa e quem tem "todos" mexem sempre).
  const exigirDono = (p, staffUser, staff) => {
    if (!staffUser || !p.atendente_id || p.atendente_id === staffUser.id || (staff && staff.p && staff.p.todos)) return;
    const a = db.prepare('SELECT name FROM users WHERE id = ?').get(p.atendente_id);
    fail(403, `Este pedido está com ${a ? a.name : 'outro vendedor'}. Toque em "Assumir" para cuidar dele.`, 'pedido_de_outro');
  };
  const anotar = (p, texto, por) => JSON.stringify([...JSON.parse(p.historico || '[]'), { at: now(), texto, por: por || null }].slice(-100));

  // ── Operadora: configuração, planos e viabilidade ──
  const configView = (companyId) => {
    const o = opCfg(companyId);
    return { auditoria: !!o.auditoria, pedeDocumento: !!o.pede_documento, contratoModelo: o.contrato_modelo, contratoVersao: o.contrato_versao, anexos: anexosDe(o).map(anexoView), comissao: toReais(comissaoDe(companyId)), comissaoDias: cfg.internetComissaoDias, viabilidade: viab.resumo(companyId) };
  };
  // Configuração da operadora: o contrato dela (texto com os campos {{...}}), anexos em PDF, auditoria e
  // foto do documento. A própria operadora salva pelo painel, ou o administrador do Realyz carrega o
  // contrato que ela mandou (donos = quem pode ser dono dos PDFs; vazio = qualquer um, só o administrador).
  function salvarConfig(companyId, body, donos = null) {
    const o = opCfg(companyId);
    const modelo = body.contratoModelo != null ? String(body.contratoModelo).trim() : o.contrato_modelo;
    if (body.contratoModelo != null && modelo.length < 200) fail(400, 'Cole o texto completo do contrato de adesão (no mínimo 200 caracteres).');
    if (modelo.length > 60000) fail(400, 'Contrato longo demais (máximo 60 mil caracteres).');
    let anexos = anexosDe(o);
    if (Array.isArray(body.anexos)) {
      if (body.anexos.length > 6) fail(400, 'No máximo 6 anexos.');
      anexos = body.anexos.map((a) => {
        const media = mediaIdOf(a && (a.media || a.url));
        const md = media && db.prepare('SELECT owner_id, mime FROM media WHERE id = ?').get(media);
        if (!md || md.mime !== 'application/pdf') fail(400, 'Os anexos precisam ser arquivos PDF.');
        if (donos && !donos.includes(md.owner_id)) fail(400, 'Envie o PDF de novo pelo painel.');
        return { nome: str(a.nome, 'o nome do anexo', { max: 80 }), media };
      });
    }
    const mudouAnexos = JSON.stringify(anexos) !== JSON.stringify(anexosDe(o));
    const versao = modelo !== o.contrato_modelo || mudouAnexos ? o.contrato_versao + 1 : o.contrato_versao;
    const auditoria = body.auditoria != null ? (body.auditoria ? 1 : 0) : o.auditoria;
    const pedeDoc = body.pedeDocumento != null ? (body.pedeDocumento ? 1 : 0) : o.pede_documento;
    db.prepare(`INSERT INTO internet_operadoras (company_id, auditoria, contrato_modelo, contrato_versao, pede_documento, anexos, updated_at) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(company_id) DO UPDATE SET auditoria = excluded.auditoria, contrato_modelo = excluded.contrato_modelo, contrato_versao = excluded.contrato_versao, pede_documento = excluded.pede_documento, anexos = excluded.anexos, updated_at = excluded.updated_at`)
      .run(companyId, auditoria, modelo, versao, pedeDoc, JSON.stringify(anexos), now());
    return configView(companyId);
  }
  r.get('/internet/operadora', ({ user }) => configView(minhaEmpresa(user).id));
  // O que o vendedor precisa saber da operadora (sem o contrato nem a comissão).
  r.get('/internet/vendedor', ({ user }) => {
    const c = minhaEmpresa(user);
    const o = opCfg(c.id);
    return { auditoria: !!o.auditoria, planos: db.prepare('SELECT COUNT(*) n FROM internet_planos WHERE company_id = ? AND ativo = 1').get(c.id).n };
  });
  r.put('/internet/operadora', ({ user, body }) => salvarConfig(minhaEmpresa(user).id, body, [user.id]));

  const lerPlano = (body, ant = {}) => {
    const cidades = Array.isArray(body.cidades) ? body.cidades.map((x) => String(x).trim().slice(0, 60)).filter(Boolean).slice(0, 100) : JSON.parse(ant.cidades || '[]');
    return {
      nome: body.nome != null ? str(body.nome, 'o nome do plano', { max: 60 }) : ant.nome,
      velocidade: body.velocidade != null ? str(body.velocidade, 'a velocidade', { max: 30 }) : ant.velocidade,
      preco_cents: body.preco != null ? Math.round(money(body.preco, 'o preço', { min: 1, max: 100000 }) * 100) : ant.preco_cents,
      instalacao_cents: body.instalacao != null ? Math.round(Number(body.instalacao || 0) * 100) : ant.instalacao_cents || 0,
      fidelidade_meses: body.fidelidadeMeses != null ? int(body.fidelidadeMeses, 'a fidelidade', { min: 0, max: 36 }) : ant.fidelidade_meses || 0,
      descricao: body.descricao != null ? String(body.descricao).slice(0, 600) : ant.descricao || '',
      cidades: JSON.stringify(cidades),
      ativo: body.ativo != null ? (body.ativo ? 1 : 0) : ant.ativo ?? 1,
    };
  };
  r.get('/internet/planos', ({ user }) => {
    const c = minhaEmpresa(user);
    return db.prepare('SELECT * FROM internet_planos WHERE company_id = ? ORDER BY ativo DESC, preco_cents').all(c.id).map(planoView);
  });
  r.post('/internet/planos', ({ user, body }) => {
    const c = minhaEmpresa(user);
    const p = lerPlano(body);
    if (!p.nome || !p.velocidade || !p.preco_cents) fail(400, 'Informe nome, velocidade e preço do plano.');
    if (p.instalacao_cents < 0) fail(400, 'Taxa de instalação inválida.');
    const id = newId('ip');
    db.prepare('INSERT INTO internet_planos (id, company_id, nome, velocidade, preco_cents, instalacao_cents, fidelidade_meses, descricao, cidades, ativo, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(id, c.id, p.nome, p.velocidade, p.preco_cents, p.instalacao_cents, p.fidelidade_meses, p.descricao, p.cidades, p.ativo, now(), now());
    return planoView(db.prepare('SELECT * FROM internet_planos WHERE id = ?').get(id));
  }, { status: 201 });
  r.put('/internet/planos/:id', ({ user, params, body }) => {
    const c = minhaEmpresa(user);
    const ant = db.prepare('SELECT * FROM internet_planos WHERE id = ? AND company_id = ?').get(params.id, c.id);
    if (!ant) fail(404, 'Plano não encontrado.');
    const p = lerPlano(body, ant);
    db.prepare('UPDATE internet_planos SET nome=?, velocidade=?, preco_cents=?, instalacao_cents=?, fidelidade_meses=?, descricao=?, cidades=?, ativo=?, updated_at=? WHERE id = ?')
      .run(p.nome, p.velocidade, p.preco_cents, p.instalacao_cents, p.fidelidade_meses, p.descricao, p.cidades, p.ativo, now(), ant.id);
    return planoView(db.prepare('SELECT * FROM internet_planos WHERE id = ?').get(ant.id));
  });

  // KMZ/KML de viabilidade (HP). O arquivo vai no corpo; campos com nomes diferentes vão na query
  // (?cep=COD_POSTAL&rua=LOGRADOURO&numero=NUM_FACHADA).
  r.post('/internet/viabilidade/importar', ({ user, raw, query }) => {
    const c = minhaEmpresa(user);
    const mapa = { cep: query.cep, rua: query.rua, numero: query.numero, bairro: query.bairro, cidade: query.cidade, complemento: query.complemento };
    const res = viab.importar(c.id, raw, mapa);
    if (!res.ok) fail(400, res.erro);
    return res;
  }, { raw: true, limitMb: () => 300 });

  // ── Cliente: vitrine, viabilidade, contratar ──
  const operadorasAtivas = () => db.prepare(`SELECT c.* FROM companies c JOIN internet_operadoras o ON o.company_id = c.id
    WHERE length(o.contrato_modelo) >= 200 AND EXISTS (SELECT 1 FROM internet_planos p WHERE p.company_id = c.id AND p.ativo = 1)`).all();
  const planosAtivos = (companyId, cidade) => {
    const cid = String(cidade || '').trim().toLowerCase();
    return db.prepare('SELECT * FROM internet_planos WHERE company_id = ? AND ativo = 1 ORDER BY preco_cents').all(companyId).map(planoView)
      .filter((p) => !cid || !p.cidades.length || p.cidades.some((x) => x.toLowerCase() === cid));
  };
  r.get('/internet/vitrine', ({ query }) => {
    const out = [];
    for (const c of operadorasAtivas()) {
      const planos = planosAtivos(c.id, query.cidade);
      if (!planos.length) continue;
      const temEndereco = (soDigitos(query.cep).length === 8 || query.rua) && query.numero;
      const v = temEndereco && viab.temBase(c.id) ? viab.consultar(c.id, query) : null;
      out.push({ operadora: empresaPublica(c), planos, viabilidade: v, consultaViabilidade: viab.temBase(c.id) });
    }
    return out;
  });
  r.post('/internet/viabilidade', ({ body }) => {
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(String(body.companyId || ''));
    if (!c) fail(404, 'Operadora não encontrada.');
    if (!viab.temBase(c.id)) return { viavel: null, semBase: true, mensagem: 'Essa operadora ainda não publicou o mapa de cobertura. O vendedor confere para você.' };
    const v = viab.consultar(c.id, body);
    return { ...v, mensagem: v.viavel ? 'Tem viabilidade: dá para instalar nesse endereço.' : v.ruaAtendida ? 'A rede passa na sua rua, mas esse número ainda não está liberado. Fale com o vendedor.' : 'Ainda não tem rede nesse endereço.' };
  });

  // Catálogo na conversa: o vendedor escolhe os planos e manda para o cliente que já está falando com a empresa.
  r.post('/internet/catalogo', ({ user, body, staffUser }) => {
    const c = minhaEmpresa(user);
    const to = db.prepare('SELECT * FROM users WHERE id = ?').get(String(body.toId || ''));
    if (!to || to.id === user.id) fail(404, 'Cliente não encontrado.');
    // Anti-desvio: só para quem já procurou a empresa (mensagem ou atendimento no CRM).
    const procurou = db.prepare('SELECT 1 FROM messages WHERE from_id = ? AND to_id = ? LIMIT 1').get(to.id, user.id) || db.prepare('SELECT 1 FROM crm_leads WHERE owner_id = ? AND client_id = ? LIMIT 1').get(user.id, to.id);
    if (!procurou) fail(403, 'Mande o catálogo para clientes que já falaram com a sua empresa.', 'contato_pendente');
    const ids = Array.isArray(body.planoIds) ? body.planoIds.map(String).slice(0, 10) : [];
    const planos = ids.map((id) => db.prepare('SELECT * FROM internet_planos WHERE id = ? AND company_id = ? AND ativo = 1').get(id, c.id)).filter(Boolean).map(planoView);
    if (!planos.length) fail(400, 'Escolha pelo menos um plano ativo.');
    const cartao = { tipo: 'planos_internet', operadora: empresaPublica(c), planos: planos.map(({ cidades, ativo, ...p }) => p), enviadoPor: staffUser ? staffUser.name : null };
    const text = `📶 Planos de internet da ${c.name}: toque em um plano para ver e contratar.`;
    const id = newId('m');
    const at = now();
    db.prepare('INSERT INTO messages (id, from_id, to_id, text, created_at, cartao, delivered_at) VALUES (?,?,?,?,?,?,?)').run(id, user.id, to.id, text, at, JSON.stringify(cartao), hub.online(to.id) ? at : null);
    const msg = { id, from: user.id, to: to.id, text, cartao, at, deliveredAt: hub.online(to.id) ? at : null, readAt: null };
    hub.send(to.id, 'message', { ...msg, fromName: user.name });
    if (crm) try { crm.aoMensagem(user, to, text, 'Catálogo'); } catch (e) {}
    return msg;
  }, { status: 201 });

  // Prévia do contrato para o cliente ler antes de assinar: o texto da operadora já com os dados dele.
  const fichaDe = (u, bio, t) => ({ nome: u.name, cpf: soDigitos(u.doc), nascimento: u.nascimento || '', email: u.email || '', telefone: u.phone || '', identidadeVerificadaEm: (bio && (bio.decidedAt || bio.submittedAt)) || t, confirmouRostoEm: t });
  const planoSnapDe = (plano) => ({ id: plano.id, nome: plano.nome, velocidade: plano.velocidade, precoCents: plano.precoCents, instalacaoCents: plano.instalacaoCents, fidelidadeMeses: plano.fidelidadeMeses });
  r.get('/internet/planos/:id/contrato', ({ user, params, query }) => {
    const p = db.prepare('SELECT * FROM internet_planos WHERE id = ? AND ativo = 1').get(params.id);
    if (!p) fail(404, 'Plano não encontrado ou fora de venda.');
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(p.company_id);
    const o = opCfg(c.id);
    if ((o.contrato_modelo || '').length < 200) fail(409, 'A operadora ainda não publicou o contrato.');
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    const texto = preencherContrato(o.contrato_modelo, { ficha: fichaDe(u, null, now()), plano: planoSnapDe(planoView(p)), operadora: { nome: c.name, cnpj: c.cnpj }, endereco: String(query.endereco || '[endereço de instalação]').slice(0, 200), cep: soDigitos(query.cep), at: now() });
    return { operadora: empresaPublica(c), plano: planoView(p), texto, versao: o.contrato_versao, anexos: anexosDe(o).map(anexoView), auditoria: !!o.auditoria, pedeDocumento: !!o.pede_documento, biometria: biometria.hasBiometria(user.id), cadastroCompleto: soDigitos(u.doc).length === 11 };
  });

  // Quem cuida do pedido: o vendedor que já atendia esse cliente (se está ativo agora); senão, o ativo com
  // menos pedidos e atendimentos nas últimas 24 h; sem ninguém ativo, fica com a empresa (qualquer um assume).
  function escolherAtendente(c, clienteId) {
    const ativos = db.prepare(`SELECT user_id, perms FROM company_staff WHERE company_id = ? AND status = 'ativo' AND last_seen >= ?`).all(c.id, now() - 10 * 60000)
      .filter((s) => { try { return JSON.parse(s.perms || '{}').atender; } catch (e) { return false; } });
    if (!ativos.length) return null;
    const atual = db.prepare('SELECT staff_user_id FROM staff_atribuicoes WHERE company_id = ? AND client_id = ?').get(c.id, clienteId);
    if (atual && ativos.some((s) => s.user_id === atual.staff_user_id)) return atual.staff_user_id;
    const desde = now() - DIA;
    const carga = (uid) => db.prepare('SELECT COUNT(*) n FROM internet_pedidos WHERE company_id = ? AND atendente_id = ? AND created_at >= ?').get(c.id, uid, desde).n
      + db.prepare('SELECT COUNT(*) n FROM staff_atribuicoes WHERE company_id = ? AND staff_user_id = ? AND at >= ?').get(c.id, uid, desde).n;
    return [...ativos].sort((a, b) => carga(a.user_id) - carga(b.user_id))[0].user_id;
  }

  r.post('/internet/planos/:id/contratar', ({ user, params, body }) => {
    const p = db.prepare('SELECT * FROM internet_planos WHERE id = ? AND ativo = 1').get(params.id);
    if (!p) fail(404, 'Plano não encontrado ou fora de venda.');
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(p.company_id);
    const o = opCfg(c.id);
    if ((o.contrato_modelo || '').length < 200) fail(409, 'A operadora ainda não publicou o contrato. Tente mais tarde.');
    if (c.owner_id === user.id) fail(400, 'A operadora não contrata o próprio plano.');
    if (!body.aceiteDados) fail(400, `Autorize o envio dos seus dados para a ${c.name} fazer o cadastro e a instalação.`, 'sem_consentimento');
    if (!body.aceiteContrato) fail(400, 'Leia e aceite o contrato para contratar.', 'sem_aceite');
    if (anexosDe(o).length && !body.aceiteAnexos) fail(400, 'Leia e aceite os documentos anexos do contrato.', 'sem_aceite_anexos');
    if (!biometria.hasBiometria(user.id)) fail(403, 'Biometria não cadastrada. Cadastre a biometria para contratar.', 'biometria');
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    if (!soDigitos(u.doc) || soDigitos(u.doc).length !== 11) fail(400, 'Termine seu cadastro (CPF) para contratar.', 'cadastro_incompleto');
    const endereco = str(body.endereco, 'o endereço de instalação', { min: 8, max: 200 });
    const cep = soDigitos(body.cep);
    if (cep.length !== 8) fail(400, 'Informe o CEP do endereço de instalação.');
    const numero = String(body.numero || '').trim();
    // Com mapa de cobertura publicado, só contrata onde tem viabilidade.
    if (viab.temBase(c.id)) {
      const v = viab.consultar(c.id, { cep, numero: numero || endereco, rua: body.rua, cidade: body.cidade, lat: body.lat, lng: body.lng });
      if (!v.viavel) fail(409, v.ruaAtendida ? 'A rede passa na sua rua, mas esse número ainda não está liberado. Fale com o vendedor.' : 'Ainda não tem rede da operadora nesse endereço.', 'sem_viabilidade');
    }
    let documentoMedia = null;
    if (o.pede_documento) {
      documentoMedia = body.documentoMedia ? mediaIdOf(body.documentoMedia) : null;
      const md = documentoMedia && db.prepare('SELECT owner_id, mime FROM media WHERE id = ?').get(documentoMedia);
      if (!md || md.owner_id !== user.id || !/^image\//.test(md.mime)) fail(400, `A ${c.name} pede a foto do documento. Fotografe o documento para continuar.`, 'sem_documento');
    }
    biometria.consume(user.id, 'contrato', null);
    const bio = biometria.status(user.id);
    const t = now();
    const ficha = fichaDe(u, bio, t);
    const plano = planoView(p);
    const planoSnap = planoSnapDe(plano);
    const atendente = escolherAtendente(c, user.id);
    const contrato = preencherContrato(o.contrato_modelo, { ficha, plano: planoSnap, operadora: { nome: c.name, cnpj: c.cnpj }, endereco, cep, at: t });
    const hash = createHash('sha256').update(contrato).digest('hex');
    const id = newId('ipd');
    const origem = body.origem === 'catalogo' ? 'catalogo' : 'vitrine';
    const hist = JSON.stringify([{ at: t, texto: `Pedido feito pelo ${origem === 'catalogo' ? 'catálogo na conversa' : 'vitrine'}; contrato assinado com o rosto.` }]);
    db.prepare(`INSERT INTO internet_pedidos (id, plano_id, company_id, cliente_id, origem, status, plano, ficha, endereco, cep, contrato_texto, contrato_hash, contrato_versao, assinado_em, consentimento_em, documento_media, auditoria, comissao_cents, historico, anexos, atendente_id, created_at, updated_at)
      VALUES (?,?,?,?,?,'novo',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, p.id, c.id, user.id, origem, JSON.stringify(planoSnap), JSON.stringify(ficha), endereco, cep, contrato, hash, o.contrato_versao, t, t, documentoMedia, o.auditoria ? 1 : 0, comissaoDe(c.id), hist, JSON.stringify(anexosDe(o)), atendente, t, t);
    // Aviso para a operadora e o vendedor que vai cuidar (sem dados pessoais na notificação).
    hub.send(c.owner_id, 'internet', { id, tipo: 'novo_pedido', plano: plano.nome, atendenteId: atendente, texto: 'Novo pedido de internet. Abra o Realyz para ver.' });
    if (crm) try { crm.aoVender(c.owner_id, u, p.preco_cents, 'Catálogo'); } catch (e) {}
    return pedidoView(db.prepare('SELECT * FROM internet_pedidos WHERE id = ?').get(id), { completo: true });
  }, { status: 201 });

  r.get('/internet/meus-pedidos', ({ user }) =>
    db.prepare('SELECT * FROM internet_pedidos WHERE cliente_id = ? ORDER BY created_at DESC LIMIT 50').all(user.id).map((p) => pedidoView(p, { completo: true })));
  r.post('/internet/meus-pedidos/:id/cancelar', ({ user, params }) => {
    const p = db.prepare('SELECT * FROM internet_pedidos WHERE id = ? AND cliente_id = ?').get(params.id, user.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (!['novo', 'em_analise', 'aprovado', 'agendado'].includes(p.status)) fail(409, 'Esse pedido não pode mais ser cancelado pelo app. Fale com a operadora.');
    db.prepare("UPDATE internet_pedidos SET status = 'cancelado', comissao_status = 'cancelada', historico = ?, updated_at = ? WHERE id = ?").run(anotar(p, 'Cancelado pelo cliente.'), now(), p.id);
    const c = db.prepare('SELECT owner_id FROM companies WHERE id = ?').get(p.company_id);
    hub.send(c.owner_id, 'internet', { id: p.id, tipo: 'cancelado', texto: 'Um cliente cancelou o pedido de internet.' });
    return pedidoView(db.prepare('SELECT * FROM internet_pedidos WHERE id = ?').get(p.id), { completo: true });
  });

  // ── Operadora: pedidos no CRM ──
  r.get('/internet/pedidos', ({ user, query }) => {
    const c = minhaEmpresa(user);
    varrerComissoes();
    const st = STATUS_PEDIDO.includes(query.status) ? query.status : null;
    const rows = st
      ? db.prepare('SELECT * FROM internet_pedidos WHERE company_id = ? AND status = ? ORDER BY created_at DESC LIMIT 300').all(c.id, st)
      : db.prepare('SELECT * FROM internet_pedidos WHERE company_id = ? ORDER BY created_at DESC LIMIT 300').all(c.id);
    return rows.map((p) => pedidoView(p, { completo: true }));
  });
  r.get('/internet/pedidos/:id', ({ user, params }) => pedidoView(pedidoDaEmpresa(user, params.id).p, { completo: true }));
  r.post('/internet/pedidos/:id/assumir', ({ user, params, staffUser }) => {
    const { p } = pedidoDaEmpresa(user, params.id);
    const quem = staffUser || user;
    db.prepare('UPDATE internet_pedidos SET atendente_id = ?, historico = ?, updated_at = ? WHERE id = ?').run(quem.id, anotar(p, `${quem.name} assumiu o pedido.`, quem.name), now(), p.id);
    if (p.atendente_id && p.atendente_id !== quem.id) hub.send(p.atendente_id, 'equipe-internet', { id: p.id, tipo: 'assumido', texto: `${quem.name} assumiu um pedido de internet que estava com você.` });
    return pedidoView(db.prepare('SELECT * FROM internet_pedidos WHERE id = ?').get(p.id), { completo: true });
  });
  r.patch('/internet/pedidos/:id', ({ user, params, body, staffUser, staff }) => {
    const { p } = pedidoDaEmpresa(user, params.id);
    exigirDono(p, staffUser, staff);
    const por = staffUser ? staffUser.name : user.name;
    let status = p.status;
    let hist = p.historico;
    const sets = [];
    const vals = [];
    if (body.status && body.status !== p.status) {
      if (!STATUS_PEDIDO.includes(body.status)) fail(400, 'Status inválido.');
      if (!PASSOS[p.status].includes(body.status)) fail(409, `De "${STATUS_NOME[p.status]}" não dá para ir para "${STATUS_NOME[body.status]}".`);
      if (p.auditoria && !p.auditoria_media && ['aprovado', 'agendado', 'instalado'].includes(body.status)) fail(409, 'Esta operadora exige auditoria: anexe a gravação da chamada antes de aprovar.', 'sem_auditoria');
      status = body.status;
      sets.push('status = ?'); vals.push(status);
      if (status === 'instalado') { sets.push('instalado_em = ?', "comissao_status = 'carencia'"); vals.push(now()); }
      if (status === 'cancelado' || status === 'recusado') sets.push("comissao_status = CASE WHEN comissao_status = 'a_cobrar' THEN 'a_cobrar' ELSE 'cancelada' END");
      hist = anotar({ historico: hist }, `${STATUS_NOME[status]}${body.motivo ? ': ' + String(body.motivo).slice(0, 200) : ''}`, por);
    }
    if (body.agendamento != null) {
      const ag = String(body.agendamento).slice(0, 80);
      sets.push('agendamento = ?'); vals.push(ag);
      if (status === 'agendado' || body.status === 'agendado') hist = anotar({ historico: hist }, `Instalação agendada: ${ag}`, por);
    }
    if (body.obs != null) { sets.push('obs = ?'); vals.push(String(body.obs).slice(0, 2000)); }
    if (!sets.length) return pedidoView(p, { completo: true });
    sets.push('historico = ?', 'updated_at = ?'); vals.push(hist, now());
    db.prepare(`UPDATE internet_pedidos SET ${sets.join(', ')} WHERE id = ?`).run(...vals, p.id);
    const novo = db.prepare('SELECT * FROM internet_pedidos WHERE id = ?').get(p.id);
    if (status !== p.status || body.agendamento != null) hub.send(p.cliente_id, 'internet', { id: p.id, tipo: 'status', status, statusNome: STATUS_NOME[status], agendamento: novo.agendamento || null });
    return pedidoView(novo, { completo: true });
  });

  // Auditoria: a gravação da chamada (MP3 ou outro áudio enviado com PUT /media?uso=privado) vai para o pedido.
  r.post('/internet/pedidos/:id/auditoria', ({ user, params, body, staffUser, staff }) => {
    const { p } = pedidoDaEmpresa(user, params.id);
    exigirDono(p, staffUser, staff);
    const mid = mediaIdOf(body.media);
    const md = mid && db.prepare('SELECT owner_id, mime FROM media WHERE id = ?').get(mid);
    const quem = staffUser || user;
    if (!md || ![user.id, quem.id].includes(md.owner_id) || !/^audio\//.test(md.mime)) fail(400, 'Envie o áudio da chamada de auditoria (MP3).');
    db.prepare('UPDATE internet_pedidos SET auditoria_media = ?, auditoria_em = ?, auditoria_por = ?, historico = ?, updated_at = ? WHERE id = ?')
      .run(mid, now(), quem.name, anotar(p, 'Gravação da auditoria anexada.', quem.name), now(), p.id);
    return pedidoView(db.prepare('SELECT * FROM internet_pedidos WHERE id = ?').get(p.id), { completo: true });
  });

  // ── Ligação de auditoria gravada (botão "Iniciar auditoria" na conversa com o cliente) ──
  // O vendedor liga; o cliente atende com o aviso de gravação; ao desligar, o MP3 vai sozinho para o pedido.
  const voz = () => {
    if (!deps.auditoriaVoz) fail(503, 'A ligação de auditoria não está disponível neste servidor.', 'video_off');
    return deps.auditoriaVoz;
  };
  if (deps.auditoriaVoz) {
    deps.auditoriaVoz.aoTerminar((sess, mid, motivo) => {
      const p = db.prepare('SELECT * FROM internet_pedidos WHERE id = ?').get(sess.pedidoId);
      if (!p) return;
      const vend = db.prepare('SELECT name FROM users WHERE id = ?').get(sess.vend);
      const c = db.prepare('SELECT owner_id FROM companies WHERE id = ?').get(p.company_id);
      if (mid) {
        db.prepare('UPDATE internet_pedidos SET auditoria_media = ?, auditoria_em = ?, auditoria_por = ?, historico = ?, updated_at = ? WHERE id = ?')
          .run(mid, now(), vend ? vend.name : '', anotar(p, 'Ligação de auditoria gravada pelo Realyz.', vend ? vend.name : null), now(), p.id);
        hub.send(sess.vend, 'equipe-internet', { id: p.id, tipo: 'auditoria', texto: 'A gravação da auditoria ficou pronta e está no pedido.' });
        if (c && c.owner_id !== sess.vend) hub.send(c.owner_id, 'internet', { id: p.id, tipo: 'auditoria', texto: 'Gravação da auditoria anexada ao pedido.' });
      } else {
        const txt = { recusada: 'O cliente recusou a ligação de auditoria.', sem_resposta: 'O cliente não atendeu a ligação de auditoria.', sem_audio: 'A ligação terminou, mas não deu para gravar o áudio. Tente de novo.' }[motivo];
        if (txt) {
          db.prepare('UPDATE internet_pedidos SET historico = ?, updated_at = ? WHERE id = ?').run(anotar(p, txt, vend ? vend.name : null), now(), p.id);
          hub.send(sess.vend, 'equipe-internet', { id: p.id, tipo: 'auditoria', texto: txt });
        }
      }
    });
  }
  // Pela conversa: o pedido de internet em andamento mais recente desse cliente com a empresa.
  r.post('/internet/auditoria/ligar', ({ user, body, staffUser, staff }) => {
    const c = minhaEmpresa(user);
    const p = body.pedidoId
      ? db.prepare('SELECT * FROM internet_pedidos WHERE id = ? AND company_id = ?').get(String(body.pedidoId), c.id)
      : db.prepare("SELECT * FROM internet_pedidos WHERE company_id = ? AND cliente_id = ? AND status IN ('novo','em_analise','aprovado','agendado') ORDER BY created_at DESC LIMIT 1").get(c.id, String(body.clienteId || ''));
    if (!p) fail(404, 'Esse cliente ainda não tem pedido de internet em andamento. A auditoria é feita depois que ele contrata.', 'sem_pedido');
    exigirDono(p, staffUser, staff);
    const quem = staffUser || user;
    const r2 = voz().abrir({ pedidoId: p.id, vendedorId: quem.id, clienteId: p.cliente_id, empresa: c.name });
    db.prepare('UPDATE internet_pedidos SET historico = ?, updated_at = ? WHERE id = ?').run(anotar(p, 'Ligação de auditoria iniciada.', quem.name), now(), p.id);
    return { ...r2, cliente: JSON.parse(p.ficha).nome, plano: JSON.parse(p.plano).nome };
  });
  r.post('/internet/auditorias/:id/atender', ({ user, params }) => voz().entrar(params.id, user.id));
  r.post('/internet/auditorias/:id/recusar', ({ user, params }) => voz().recusar(params.id, user.id));
  r.post('/internet/auditorias/:id/encerrar', ({ user, params, staffUser }) => voz().encerrar(params.id, (staffUser || user).id));

  // ── Documentos para a operadora (link de 15 min; não precisa de login para abrir no navegador) ──
  const novoToken = (companyId, tipo, ref) => {
    const token = randomBytes(18).toString('base64url');
    db.prepare('DELETE FROM internet_downloads WHERE expira < ?').run(now());
    db.prepare('INSERT INTO internet_downloads (token, company_id, tipo, ref, expira) VALUES (?,?,?,?,?)').run(token, companyId, tipo, ref || null, now() + 15 * 60000);
    return `${cfg.publicUrl || ''}/internet/doc/${token}`;
  };
  r.post('/internet/pedidos/:id/documentos', ({ user, params }) => {
    const { c, p } = pedidoDaEmpresa(user, params.id);
    return { url: novoToken(c.id, 'pasta', p.id), expiraEmMin: 15 };
  });
  r.post('/internet/planilha', ({ user }) => {
    const c = minhaEmpresa(user);
    return { url: novoToken(c.id, 'planilha'), expiraEmMin: 15 };
  });

  const pastaHtml = (c, p, token) => {
    const f = JSON.parse(p.ficha);
    const pl = JSON.parse(p.plano);
    const linha = (k, v) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`;
    return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pedido ${esc(p.id)} · ${esc(c.name)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1b1b1f}h1{font-size:20px}h2{font-size:16px;margin-top:28px;border-bottom:2px solid #C9A227;padding-bottom:4px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #eee;font-size:14px;vertical-align:top}th{width:38%;color:#555;font-weight:600}.ok{color:#1E9E63;font-weight:700}pre{white-space:pre-wrap;font-family:Georgia,serif;font-size:13px;line-height:1.5;background:#FAF8F2;padding:14px;border-radius:8px}.mini{color:#777;font-size:12px}@media print{.noprint{display:none}}</style>
<h1>${esc(c.name)} · pedido de internet pelo Realyz</h1>
<p class="mini">Pedido ${esc(p.id)} · ${esc(STATUS_NOME[p.status])} · feito em ${esc(dt(p.created_at))}</p>
<p class="noprint"><button onclick="print()">Imprimir ou salvar em PDF</button></p>
<h2>1. Ficha de cadastro</h2><table>
${linha('Nome', f.nome)}${linha('CPF', cpfFmt(f.cpf))}${linha('Nascimento', f.nascimento)}${linha('E-mail', f.email)}${linha('Telefone', f.telefone)}
${linha('Endereço de instalação', p.endereco)}${linha('CEP', cepFmt(p.cep))}${linha('Plano', `${pl.nome} · ${pl.velocidade} · ${brl(pl.precoCents)}/mês`)}
${linha('Instalação', pl.instalacaoCents ? brl(pl.instalacaoCents) : 'grátis')}${linha('Fidelidade', pl.fidelidadeMeses ? pl.fidelidadeMeses + ' meses' : 'sem fidelidade')}
${linha('Agendamento', p.agendamento || '—')}${linha('Origem', p.origem === 'catalogo' ? 'Catálogo enviado na conversa' : 'Vitrine do Realyz')}</table>
<h2>2. Comprovante de identidade</h2><table>
<tr><th>Identidade</th><td class="ok">Verificada pelo Realyz (biometria facial conferida com documento oficial)</td></tr>
${linha('Cadastro biométrico aprovado em', dt(f.identidadeVerificadaEm))}${linha('Rosto confirmado na assinatura em', dt(f.confirmouRostoEm))}
${linha('Autorização de envio dos dados à operadora', dt(p.consentimento_em))}</table>
<p class="mini">A biometria do cliente fica guardada só no Realyz e não é repassada.${p.documento_media ? ' A foto do documento enviada pelo cliente está anexada abaixo.' : ''}</p>
${p.documento_media ? `<p><a href="${esc(token)}/documento">Baixar a foto do documento</a></p>` : ''}
<h2>3. Contrato assinado</h2><table>${linha('Versão do modelo', p.contrato_versao)}${linha('Assinado em', dt(p.assinado_em))}${linha('Impressão digital (SHA-256)', p.contrato_hash)}</table>
<pre>${esc(p.contrato_texto)}</pre>
<h2>4. Auditoria</h2>
${p.auditoria_media ? `<p>Chamada gravada em ${esc(dt(p.auditoria_em))} por ${esc(p.auditoria_por || '')}. <a href="${esc(token)}/audio">Baixar a gravação</a></p>` : `<p class="mini">${p.auditoria ? 'Auditoria exigida: gravação ainda não anexada.' : 'Esta operadora não exige auditoria.'}</p>`}
<h2>5. Histórico</h2><table>${JSON.parse(p.historico || '[]').map((h) => linha(dt(h.at), `${h.texto}${h.por ? ' · ' + h.por : ''}`)).join('')}</table>
<p class="mini" style="margin-top:28px">Documento gerado pelo Realyz em ${esc(dt(now()))}. Os dados foram enviados com autorização do cliente e só podem ser usados para o cadastro, a instalação e a auditoria deste serviço (LGPD).</p></html>`;
  };
  const enviarArquivo = (res, mid, nome) => {
    const m = mid && db.prepare('SELECT * FROM media WHERE id = ?').get(mid);
    const file = m && join(cfg.dataDir, 'media', m.id);
    if (!m || !existsSync(file)) fail(404, 'Arquivo não encontrado.');
    res.writeHead(200, { 'Content-Type': m.mime, 'Content-Length': m.size, 'Content-Disposition': `attachment; filename="${nome}"`, 'Cache-Control': 'no-store' });
    createReadStream(file).pipe(res);
  };
  r.get('/internet/doc/:token', ({ params, res }) => servirDoc(params.token, null, res), { auth: false });
  r.get('/internet/doc/:token/:parte', ({ params, res }) => servirDoc(params.token, params.parte, res), { auth: false });
  function servirDoc(token, parte, res) {
    const d = db.prepare('SELECT * FROM internet_downloads WHERE token = ? AND expira > ?').get(String(token), now());
    if (!d) fail(404, 'Link vencido. Gere um novo no Realyz.');
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(d.company_id);
    if (d.tipo === 'planilha') {
      if (parte) fail(404, 'Não encontrado.');
      const head = ['Pedido', 'Data', 'Status', 'Cliente', 'CPF', 'Nascimento', 'E-mail', 'Telefone', 'Endereço de instalação', 'CEP', 'Plano', 'Velocidade', 'Mensalidade', 'Instalação', 'Fidelidade (meses)', 'Origem', 'Auditoria', 'Agendamento', 'Instalado em', 'Contrato (SHA-256)'];
      const rows = db.prepare('SELECT * FROM internet_pedidos WHERE company_id = ? ORDER BY created_at').all(c.id).map((p) => {
        const f = JSON.parse(p.ficha);
        const pl = JSON.parse(p.plano);
        return [p.id, dt(p.created_at), STATUS_NOME[p.status], f.nome, cpfFmt(f.cpf), f.nascimento, f.email, f.telefone, p.endereco, cepFmt(p.cep), pl.nome, pl.velocidade, (pl.precoCents / 100).toFixed(2).replace('.', ','), (pl.instalacaoCents / 100).toFixed(2).replace('.', ','), pl.fidelidadeMeses, p.origem, p.auditoria ? (p.auditoria_media ? 'gravada' : 'pendente') : 'não exigida', p.agendamento || '', p.instalado_em ? dt(p.instalado_em) : '', p.contrato_hash];
      });
      const body = '﻿' + [head, ...rows].map((l) => l.map(csv).join(';')).join('\r\n');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="realyz-pedidos-internet.csv"`, 'Cache-Control': 'no-store' });
      return res.end(body);
    }
    const p = db.prepare('SELECT * FROM internet_pedidos WHERE id = ? AND company_id = ?').get(d.ref, c.id);
    if (!p) fail(404, 'Pedido não encontrado.');
    if (parte === 'audio') return enviarArquivo(res, p.auditoria_media, `auditoria-${p.id}.mp3`);
    if (parte === 'documento') return enviarArquivo(res, p.documento_media, `documento-${p.id}.jpg`);
    if (parte) fail(404, 'Não encontrado.');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    res.end(pastaHtml(c, p, `${cfg.publicUrl || ''}/internet/doc/${token}`));
  }

  // ── Administrador: comissão por operadora e o que cobrar ──
  r.put('/admin/internet/operadoras/:companyId', ({ params, body }) => {
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(params.companyId);
    if (!c) fail(404, 'Empresa não encontrada.');
    const cents = Math.round(money(body.comissao, 'a comissão', { min: 0, max: 5000 }) * 100);
    db.prepare(`INSERT INTO internet_operadoras (company_id, comissao_cents, updated_at) VALUES (?,?,?) ON CONFLICT(company_id) DO UPDATE SET comissao_cents = excluded.comissao_cents, updated_at = excluded.updated_at`).run(c.id, cents, now());
    return { companyId: c.id, comissao: toReais(cents) };
  }, { auth: 'admin' });
  // O administrador carrega o contrato e os anexos que a operadora mandou (ex.: por e-mail).
  r.get('/admin/internet/operadoras', () =>
    db.prepare(`SELECT c.id, c.name, c.cnpj, o.contrato_versao, length(o.contrato_modelo) AS tam, o.auditoria, o.anexos,
        (SELECT COUNT(*) FROM internet_planos p WHERE p.company_id = c.id AND p.ativo = 1) AS planos
      FROM companies c LEFT JOIN internet_operadoras o ON o.company_id = c.id
      WHERE o.company_id IS NOT NULL OR EXISTS (SELECT 1 FROM internet_planos p WHERE p.company_id = c.id) ORDER BY c.name`).all()
      .map((x) => ({ companyId: x.id, nome: x.name, cnpj: cnpjFmt(x.cnpj), contrato: (x.tam || 0) >= 200, contratoVersao: x.contrato_versao || 0, auditoria: !!x.auditoria, anexos: JSON.parse(x.anexos || '[]').length, planos: x.planos })), { auth: 'admin' });
  r.get('/admin/internet/operadoras/:companyId', ({ params }) => {
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(params.companyId);
    if (!c) fail(404, 'Empresa não encontrada.');
    return { companyId: c.id, nome: c.name, cnpj: cnpjFmt(c.cnpj), ...configView(c.id) };
  }, { auth: 'admin' });
  r.put('/admin/internet/operadoras/:companyId/config', ({ params, body }) => {
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(params.companyId);
    if (!c) fail(404, 'Empresa não encontrada.');
    return { companyId: c.id, nome: c.name, ...salvarConfig(c.id, body, null) };
  }, { auth: 'admin' });
  // Achar a empresa da operadora pelo CNPJ ou nome (para o administrador carregar o contrato).
  r.get('/admin/internet/buscar-empresa', ({ query }) => {
    const q = String(query.q || '').trim();
    if (q.length < 3) return [];
    const d = q.replace(/\D/g, '');
    return db.prepare('SELECT id, name, cnpj FROM companies WHERE (length(?) >= 8 AND cnpj LIKE ?) OR lower(name) LIKE ? LIMIT 20').all(d, `%${d}%`, `%${q.toLowerCase()}%`).map((c) => ({ companyId: c.id, nome: c.name, cnpj: cnpjFmt(c.cnpj) }));
  }, { auth: 'admin' });
  r.get('/admin/internet/comissoes', () => {
    varrerComissoes();
    return db.prepare(`SELECT p.company_id, c.name, p.comissao_status AS status, COUNT(*) AS pedidos, SUM(p.comissao_cents) AS total FROM internet_pedidos p JOIN companies c ON c.id = p.company_id
      WHERE p.comissao_status IN ('carencia','a_cobrar') GROUP BY p.company_id, p.comissao_status`).all().map((x) => ({ companyId: x.company_id, operadora: x.name, status: x.status, pedidos: x.pedidos, total: toReais(x.total || 0) }));
  }, { auth: 'admin' });
}
