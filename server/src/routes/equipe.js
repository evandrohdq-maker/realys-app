// Funcionários da empresa no Realyz (vendedor, atendimento, financeiro…).
// - A empresa escolhe e treina quem contrata; o Realyz só entrega a ferramenta.
// - A empresa convida uma conta PESSOAL do Realyz (pelo *usuário). O funcionário recebe o aviso,
//   lê e aceita o termo ("trabalho para a empresa, não para o Realyz") e ganha o perfil
//   "Setor · Empresa" no app. O funcionário não paga plano nenhum: o uso entra no contrato da empresa.
//   A conta pessoal dele continua igual (perfil social, página, artista…).
// - Trabalhando pela empresa, o app manda o cabeçalho X-Realyz-Empresa: o servidor confere que ele é
//   funcionário ativo e responde as rotas liberadas (conversas, CRM, atendente IA, catálogo) COMO a
//   empresa. Dinheiro, plano, catálogo, preços e equipe ficam só com a empresa.
// - Fechar negócio: "direto" (fecha e o cliente confirma no app) ou "aprovacao" (vai para quem dá o
//   último ok; aprovado, fecha; recusado, volta para o vendedor com o motivo).
// - Cliente novo cai para um funcionário ativo agora (o que tem menos clientes), que recebe o aviso.
//   Vendas e mensagens da loja também avisam quem está ativo.
// - Tudo que o funcionário faz pela empresa fica registrado com o nome dele (staff_log).
import { fail, newId, now, str, oneOf } from '../http.js';
import { podeComprar } from '../bioGate.js';

// Funcionário nunca fica isento da biometria: sem o rosto aprovado não aceita o convite nem trabalha
// pela empresa (atender, vender, fechar). Trocou a senha: confirma o rosto de novo.
export const MSG_FUNC_BIOMETRIA = 'Para trabalhar por uma empresa no Realyz, cadastre a sua biometria (rosto e documento). Ela é obrigatória para todo funcionário.';
function exigirBioFuncionario(db, cfg, user) {
  const roles = JSON.parse(user.roles || '[]');
  if (!podeComprar(db, cfg, user, roles)) fail(403, MSG_FUNC_BIOMETRIA, 'biometria');
  if (user.rosto_pendente) fail(403, 'Você trocou a senha. Confirme o seu rosto de novo para voltar a atender pela empresa.', 'biometria_reconferir');
}

export const TERMO_FUNCIONARIO = '2026-12-funcionario-v2';
export const TERMO_FUNCIONARIO_TEXTO = [
  'Eu trabalho para a empresa que me convidou (como funcionário, prestador de serviço MEI ou funcionário de uma revenda autorizada dela), e não para o Realyz. O Realyz só fornece a ferramenta.',
  'Meu vínculo de trabalho (contrato, salário, horário, comissão e notas) é só entre mim e a empresa. O Realyz nunca me paga nem me dá ordens.',
  'Não pago nada ao Realyz para usar o painel da empresa: o uso está no contrato da empresa.',
  'Atendo os clientes em nome da empresa, com educação e sem levar clientes, contatos ou pagamentos para fora do Realyz.',
  'Os clientes, conversas e vendas são da empresa. Tudo que eu faço pelo painel fica registrado com o meu nome.',
  'A empresa pode tirar o meu acesso a qualquer momento; minha conta pessoal no Realyz continua normal.',
];
export const PERMS_FUNCIONARIO = ['atender', 'catalogo', 'fechar', 'aprovar', 'todos'];
export const VINCULOS = ['clt', 'mei', 'revenda', 'outro'];
const ATIVO_MS = 10 * 60000; // "ativo agora": abriu o perfil da empresa nos últimos 10 min

// Rotas que o funcionário pode usar em nome da empresa (método + caminho).
const LIBERADAS = [
  [/^GET$/, /^\/conversations$/],
  [/^GET$/, /^\/messages\/[^/]+$/],
  [/^POST$/, /^\/messages$/],
  [/^GET$/, /^\/crm\/leads$/],
  [/^PATCH$/, /^\/crm\/leads\/[^/]+$/],
  [/^GET$/, /^\/ia\/(conversas|ficha)$/],
  [/^POST$/, /^\/ia\/conversas\/[^/]+\/(assumir|devolver)$/],
  [/^POST$/, /^\/ia\/sugestao$/],
  [/^GET$/, /^\/(products|stores)(\/.*)?$/],
  // Venda de planos de internet (operadora): pedidos, catálogo na conversa, auditoria e documentos.
  [/^GET$/, /^\/internet\/(planos|pedidos)(\/[^/]+)?$/],
  [/^GET$/, /^\/internet\/vendedor$/],
  [/^PATCH$/, /^\/internet\/pedidos\/[^/]+$/],
  [/^POST$/, /^\/internet\/(catalogo|pedidos\/[^/]+\/(auditoria|documentos|assumir)|planilha)$/],
  [/^POST$/, /^\/internet\/(auditoria\/ligar|auditorias\/[^/]+\/encerrar)$/],
];
export const rotaLiberada = (method, path) => LIBERADAS.some(([m, p]) => m.test(method) && p.test(path));

export function makeEquipe({ db, hub, cfg, botao }) {
  const view = (s) => ({
    id: s.id, companyId: s.company_id, company: s.company_name, userId: s.user_id, name: s.user_name, username: s.username,
    setor: s.setor, vinculo: s.vinculo || null, vinculoCnpj: s.vinculo_cnpj || null, perms: JSON.parse(s.perms || '{}'), biometria: s.bio_status === 'aprovado', fechar: s.fechar, status: s.status, invitedAt: s.invited_at, acceptedAt: s.accepted_at,
    ativo: !!(s.last_seen && now() - s.last_seen < ATIVO_MS), lastSeen: s.last_seen || null,
  });
  const SQL = 'SELECT s.*, c.name AS company_name, c.owner_id, u.name AS user_name, u.username, (SELECT b.status FROM biometria b WHERE b.user_id = s.user_id) AS bio_status FROM company_staff s JOIN companies c ON c.id = s.company_id JOIN users u ON u.id = s.user_id';
  const vinculo = (userId, companyId) => db.prepare(`${SQL} WHERE s.user_id = ? AND s.company_id = ? AND s.status = 'ativo'`).get(userId, String(companyId || ''));
  const ativosDe = (ownerId) =>
    db.prepare(`${SQL} WHERE c.owner_id = ? AND s.status = 'ativo' AND s.last_seen >= ?`).all(ownerId, now() - ATIVO_MS).map((s) => ({ ...s, p: JSON.parse(s.perms || '{}') }));
  const log = (companyId, staffUserId, acao) => db.prepare('INSERT INTO staff_log (company_id, staff_user_id, acao, at) VALUES (?,?,?,?)').run(companyId, staffUserId, String(acao).slice(0, 200), now());

  // Mensagem de cliente para a empresa: escolhe quem atende (o mesmo de antes, se ainda ativo;
  // senão o ativo com menos clientes) e avisa só ele. Venda nova: avisa todos os ativos.
  function espelhar(ownerId, type, data) {
    if (type !== 'message' && type !== 'order' && type !== 'internet') return;
    const ativos = ativosDe(ownerId).filter((s) => s.p.atender);
    // Cliente que veio do "Fale conosco": fica com o vendedor dele por 30 min, mesmo com o app dele fechado (vai notificação).
    if (type === 'message' && data && data.from) {
      const f = db.prepare(`SELECT s.user_id, c.id AS cid, c.name AS cname FROM staff_atribuicoes a JOIN companies c ON c.id = a.company_id JOIN company_staff s ON s.company_id = c.id AND s.user_id = a.staff_user_id AND s.status = 'ativo' WHERE c.owner_id = ? AND a.client_id = ? AND a.fixo = 1 AND a.at > ?`).get(ownerId, data.from, now() - 30 * 60000);
      if (f) return void hub.send(f.user_id, 'equipe-cliente', { ...data, companyId: f.cid, empresa: f.cname });
    }
    if (!ativos.length) return;
    const empresa = { companyId: ativos[0].company_id, empresa: ativos[0].company_name };
    if (type === 'internet') {
      // Pedido de internet com dono: avisa só o vendedor escolhido; sem dono, todos os ativos.
      for (const s of ativos) if (!data || !data.atendenteId || data.atendenteId === s.user_id) hub.send(s.user_id, 'equipe-internet', { ...data, ...empresa });
      return;
    }
    if (type === 'order') {
      for (const s of ativos) hub.send(s.user_id, 'equipe-venda', { ...data, ...empresa });
      return;
    }
    const cliente = data && data.from;
    if (!cliente || ativos.some((s) => s.user_id === cliente)) return;
    const atual = db.prepare('SELECT * FROM staff_atribuicoes WHERE company_id = ? AND client_id = ?').get(empresa.companyId, cliente);
    let quem = atual && ativos.find((s) => s.user_id === atual.staff_user_id);
    if (!quem) {
      const carga = (uid) => db.prepare('SELECT COUNT(*) AS n FROM staff_atribuicoes WHERE company_id = ? AND staff_user_id = ? AND at >= ?').get(empresa.companyId, uid, now() - 86400000).n;
      quem = [...ativos].sort((a, b) => carga(a.user_id) - carga(b.user_id))[0];
      db.prepare('INSERT INTO staff_atribuicoes (company_id, client_id, staff_user_id, at) VALUES (?,?,?,?) ON CONFLICT(company_id, client_id) DO UPDATE SET staff_user_id = excluded.staff_user_id, at = excluded.at, fixo = 0').run(empresa.companyId, cliente, quem.user_id, now());
    }
    hub.send(quem.user_id, 'equipe-cliente', { ...data, ...empresa });
  }

  // Rota pedida em nome da empresa: confere o vínculo e devolve o dono (a conta da empresa).
  function agirComo(user, companyId, method, path) {
    const s = vinculo(user.id, companyId);
    if (!s) fail(403, 'Você não trabalha mais para essa empresa no Realyz.', 'sem_vinculo');
    exigirBioFuncionario(db, cfg, user);
    if (!rotaLiberada(method, path)) fail(403, 'Essa parte é só da empresa. Peça para o responsável.', 'so_empresa');
    db.prepare('UPDATE company_staff SET last_seen = ? WHERE id = ?').run(now(), s.id);
    const dono = db.prepare('SELECT * FROM users WHERE id = ?').get(s.owner_id);
    if (!dono) fail(404, 'Empresa não encontrada.');
    if (method !== 'GET') log(s.company_id, user.id, `${method} ${path}`);
    return { dono, staff: { ...s, p: JSON.parse(s.perms || '{}') } };
  }

  // "Fale conosco" da propaganda: escolhe um vendedor (o que já atende este cliente; senão o que está com o app
  // aberto e tem menos clientes; senão o que apareceu por último).
  function paraVendedor(ownerId, clientId) {
    const c = db.prepare('SELECT id FROM companies WHERE owner_id = ?').get(ownerId);
    if (!c || !botao) return null;
    const l = botao.vendedores(c.id).filter((s) => s.user_id !== clientId);
    if (!l.length) return null;
    const atual = db.prepare('SELECT * FROM staff_atribuicoes WHERE company_id = ? AND client_id = ?').get(c.id, clientId);
    const carga = (uid) => db.prepare('SELECT COUNT(*) AS n FROM staff_atribuicoes WHERE company_id = ? AND staff_user_id = ? AND at >= ?').get(c.id, uid, now() - 86400000).n;
    const vivo = (s) => !!(s.last_seen && now() - s.last_seen < ATIVO_MS);
    const ord = [...l].sort((a, b) => vivo(b) - vivo(a) || (vivo(a) ? carga(a.user_id) - carga(b.user_id) : (b.last_seen || 0) - (a.last_seen || 0)));
    const q = (atual && l.find((s) => s.user_id === atual.staff_user_id && (vivo(s) || !vivo(ord[0])))) || ord[0];
    db.prepare('INSERT INTO staff_atribuicoes (company_id, client_id, staff_user_id, at, fixo) VALUES (?,?,?,?,1) ON CONFLICT(company_id, client_id) DO UPDATE SET staff_user_id = excluded.staff_user_id, at = excluded.at, fixo = 1').run(c.id, clientId, q.user_id, now());
    return q.user_id;
  }

  return { view, SQL, vinculo, espelhar, paraVendedor, agirComo, log, exigirBio: (user) => exigirBioFuncionario(db, cfg, user) };
}

export default function equipeRoutes(r, { db, hub, equipe, crm }) {
  const { view, SQL, log } = equipe;
  const companyOf = (userId) => db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(userId);
  const minhaEmpresa = (user) => {
    const c = companyOf(user.id);
    if (!c) fail(403, 'Só a conta da empresa (com CNPJ) gerencia a equipe.');
    return c;
  };
  const permsDe = (b) => Object.fromEntries(PERMS_FUNCIONARIO.map((k) => [k, !!(b && b[k])]));
  // Vínculo do funcionário com a empresa (nunca com o Realyz): CLT, prestador MEI (com o CNPJ dele) ou revenda.
  const lerVinculo = (b) => {
    if (b.vinculo == null || b.vinculo === '') return { vinculo: null, vinculoCnpj: null };
    const vinculo = oneOf(b.vinculo, 'o vínculo', VINCULOS);
    const cnpj = String(b.vinculoCnpj || '').replace(/\D/g, '');
    if ((vinculo === 'mei' || vinculo === 'revenda') && cnpj.length !== 14) fail(400, vinculo === 'mei' ? 'Informe o CNPJ do MEI do vendedor.' : 'Informe o CNPJ da revenda autorizada.');
    return { vinculo, vinculoCnpj: cnpj.length === 14 ? cnpj : null };
  };

  // ── Empresa ──
  r.get('/empresa/equipe', ({ user }) => {
    const c = companyOf(user.id);
    if (!c) return [];
    return db.prepare(`${SQL} WHERE s.company_id = ? AND s.status != 'removido' ORDER BY s.invited_at DESC`).all(c.id).map(view);
  });
  r.post('/empresa/equipe', ({ user, body }) => {
    const c = minhaEmpresa(user);
    const handle = str(body.username, 'o *usuário da pessoa', { max: 40 }).replace(/^[*@]/, '').toLowerCase();
    const u = db.prepare(`SELECT * FROM users WHERE lower(username) = ? AND kind = 'pessoa'`).get(handle);
    if (!u) fail(404, 'Não achei essa pessoa. Confira o *usuário (só contas pessoais podem ser funcionárias).');
    if (u.id === user.id) fail(400, 'Essa é a própria conta da empresa.');
    const setor = str(body.setor, 'o setor', { optional: true, max: 30 }) || 'Vendas';
    const fechar = oneOf(body.fechar || 'aprovacao', 'como fecha negócio', ['direto', 'aprovacao']);
    const perms = permsDe(body.perms || { atender: true, catalogo: true, fechar: true });
    const { vinculo, vinculoCnpj } = lerVinculo(body);
    const ja = db.prepare('SELECT * FROM company_staff WHERE company_id = ? AND user_id = ?').get(c.id, u.id);
    if (ja && ja.status === 'ativo') fail(409, 'Essa pessoa já trabalha na sua empresa.');
    const id = ja ? ja.id : newId('st');
    if (ja) db.prepare(`UPDATE company_staff SET setor=?, perms=?, fechar=?, vinculo=?, vinculo_cnpj=?, status='convidado', invited_at=?, accepted_at=NULL, removed_at=NULL WHERE id = ?`).run(setor, JSON.stringify(perms), fechar, vinculo, vinculoCnpj, now(), id);
    else db.prepare(`INSERT INTO company_staff (id, company_id, user_id, setor, perms, fechar, vinculo, vinculo_cnpj, status, invited_at) VALUES (?,?,?,?,?,?,?,?,?,?)`).run(id, c.id, u.id, setor, JSON.stringify(perms), fechar, vinculo, vinculoCnpj, 'convidado', now());
    hub.send(u.id, 'equipe-convite', { id, empresa: c.name, setor });
    return view(db.prepare(`${SQL} WHERE s.id = ?`).get(id));
  }, { status: 201 });
  const doMeuTime = (user, id) => {
    const c = minhaEmpresa(user);
    const s = db.prepare(`SELECT * FROM company_staff WHERE id = ? AND company_id = ? AND status != 'removido'`).get(String(id || ''), c.id);
    if (!s) fail(404, 'Funcionário não encontrado.');
    return { c, s };
  };
  r.put('/empresa/equipe/:id', ({ user, params, body }) => {
    const { s } = doMeuTime(user, params.id);
    const setor = str(body.setor, 'o setor', { optional: true, max: 30 }) || s.setor;
    const fechar = body.fechar ? oneOf(body.fechar, 'como fecha negócio', ['direto', 'aprovacao']) : s.fechar;
    const perms = body.perms ? permsDe(body.perms) : JSON.parse(s.perms || '{}');
    const v = body.vinculo != null ? lerVinculo(body) : { vinculo: s.vinculo || null, vinculoCnpj: s.vinculo_cnpj || null };
    db.prepare('UPDATE company_staff SET setor=?, perms=?, fechar=?, vinculo=?, vinculo_cnpj=? WHERE id = ?').run(setor, JSON.stringify(perms), fechar, v.vinculo, v.vinculoCnpj, s.id);
    return view(db.prepare(`${SQL} WHERE s.id = ?`).get(s.id));
  });
  // Tirar o acesso: na hora, o funcionário deixa de ver clientes e conversas da empresa.
  r.delete('/empresa/equipe/:id', ({ user, params }) => {
    const { c, s } = doMeuTime(user, params.id);
    db.prepare(`UPDATE company_staff SET status = 'removido', removed_at = ? WHERE id = ?`).run(now(), s.id);
    db.prepare('DELETE FROM staff_atribuicoes WHERE company_id = ? AND staff_user_id = ?').run(c.id, s.user_id);
    hub.send(s.user_id, 'equipe-removido', { empresa: c.name, companyId: c.id });
    return { ok: true };
  });
  r.get('/empresa/equipe/registro', ({ user }) => {
    const c = minhaEmpresa(user);
    return db.prepare('SELECT l.*, u.name FROM staff_log l JOIN users u ON u.id = l.staff_user_id WHERE l.company_id = ? ORDER BY l.at DESC LIMIT 200').all(c.id)
      .map((l) => ({ quem: l.name, acao: l.acao, at: l.at }));
  });

  // ── Funcionário ──
  // Meus convites e as empresas para quem trabalho (com o termo para ler antes de aceitar).
  r.get('/equipe/minhas', ({ user }) => ({
    termo: { versao: TERMO_FUNCIONARIO, itens: TERMO_FUNCIONARIO_TEXTO },
    convites: db.prepare(`${SQL} WHERE s.user_id = ? AND s.status = 'convidado' ORDER BY s.invited_at DESC`).all(user.id).map(view),
    empresas: db.prepare(`${SQL} WHERE s.user_id = ? AND s.status = 'ativo' ORDER BY s.accepted_at`).all(user.id).map(view),
  }));
  const meuConvite = (user, id) => {
    const s = db.prepare(`${SQL} WHERE s.id = ? AND s.user_id = ? AND s.status = 'convidado'`).get(String(id || ''), user.id);
    if (!s) fail(404, 'Convite não encontrado.');
    return s;
  };
  r.post('/equipe/convites/:id/aceitar', ({ user, params, body }) => {
    const s = meuConvite(user, params.id);
    equipe.exigirBio(user);
    if (body.termo !== TERMO_FUNCIONARIO) fail(400, 'Leia e aceite o termo do funcionário.', 'termo');
    db.prepare(`UPDATE company_staff SET status = 'ativo', termo = ?, accepted_at = ?, last_seen = ? WHERE id = ?`).run(TERMO_FUNCIONARIO, now(), now(), s.id);
    log(s.company_id, user.id, 'Aceitou o convite e o termo do funcionário');
    hub.send(s.owner_id, 'equipe-aceito', { nome: user.name, setor: s.setor });
    return view(db.prepare(`${SQL} WHERE s.id = ?`).get(s.id));
  });
  r.post('/equipe/convites/:id/recusar', ({ user, params }) => {
    const s = meuConvite(user, params.id);
    db.prepare(`UPDATE company_staff SET status = 'recusado' WHERE id = ?`).run(s.id);
    hub.send(s.owner_id, 'equipe-recusado', { nome: user.name });
    return { ok: true };
  });
  // Sair da empresa por conta própria.
  r.post('/equipe/:companyId/sair', ({ user, params }) => {
    const s = equipe.vinculo(user.id, params.companyId);
    if (!s) fail(404, 'Você não trabalha para essa empresa.');
    db.prepare(`UPDATE company_staff SET status = 'removido', removed_at = ? WHERE id = ?`).run(now(), s.id);
    hub.send(s.owner_id, 'equipe-saiu', { nome: user.name });
    return { ok: true };
  });
  // Ativo agora (o app manda enquanto o perfil da empresa está aberto): recebe clientes novos.
  r.post('/equipe/:companyId/ativo', ({ user, params, body }) => {
    const s = equipe.vinculo(user.id, params.companyId);
    if (!s) fail(403, 'Você não trabalha mais para essa empresa no Realyz.', 'sem_vinculo');
    equipe.exigirBio(user);
    db.prepare('UPDATE company_staff SET last_seen = ? WHERE id = ?').run(body && body.on === false ? null : now(), s.id);
    return { ativo: !(body && body.on === false) };
  });

  // ── Fechar com aprovação ──
  // O vendedor pede para fechar; quem pode aprovar (a empresa ou funcionário com "aprovar") decide.
  r.post('/equipe/:companyId/fechar', ({ user, params, body }) => {
    const s = equipe.vinculo(user.id, params.companyId);
    if (!s) fail(403, 'Você não trabalha mais para essa empresa no Realyz.', 'sem_vinculo');
    equipe.exigirBio(user);
    const p = JSON.parse(s.perms || '{}');
    if (!p.fechar) fail(403, 'A empresa não liberou fechar negócio para o seu setor.');
    const leadId = str(body.leadId, 'o atendimento', { max: 64 });
    const valor = Number(body.value || 0);
    const dados = { stage: 'fechado', value: isFinite(valor) && valor > 0 ? Math.round(valor * 100) / 100 : undefined, note: str(body.note, 'a observação', { optional: true, max: 300 }) || undefined };
    if (s.fechar === 'direto') {
      const l = crm && crm.atualizar(s.owner_id, leadId, dados);
      if (!l) fail(404, 'Atendimento não encontrado.');
      log(s.company_id, user.id, `Fechou negócio: ${l.client || leadId}`);
      return { fechado: true, lead: l };
    }
    const id = newId('ap');
    db.prepare('INSERT INTO staff_aprovacoes (id, company_id, staff_user_id, lead_id, cliente, dados, status, created_at) VALUES (?,?,?,?,?,?,?,?)').run(
      id, s.company_id, user.id, leadId, str(body.cliente, 'o cliente', { optional: true, max: 80 }) || '', JSON.stringify(dados), 'aguardando', now()
    );
    log(s.company_id, user.id, `Pediu aprovação para fechar: ${body.cliente || leadId}`);
    const aviso = { id, vendedor: user.name, cliente: body.cliente || '', valor: dados.value || 0 };
    hub.send(s.owner_id, 'equipe-aprovar', aviso);
    for (const a of db.prepare(`SELECT user_id, perms FROM company_staff WHERE company_id = ? AND status = 'ativo' AND user_id != ?`).all(s.company_id, user.id)) {
      if (JSON.parse(a.perms || '{}').aprovar) hub.send(a.user_id, 'equipe-aprovar', aviso);
    }
    return { aguardando: true, id };
  }, { status: 201 });

  const podeAprovar = (user, companyId) => {
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(String(companyId || ''));
    if (!c) fail(404, 'Empresa não encontrada.');
    if (c.owner_id === user.id) return c;
    const s = equipe.vinculo(user.id, c.id);
    if (!s || !JSON.parse(s.perms || '{}').aprovar) fail(403, 'Só quem dá o último ok pode aprovar.');
    equipe.exigirBio(user);
    return c;
  };
  r.get('/equipe/:companyId/aprovacoes', ({ user, params }) => {
    const c = podeAprovar(user, params.companyId);
    return db.prepare(`SELECT a.*, u.name AS vendedor FROM staff_aprovacoes a JOIN users u ON u.id = a.staff_user_id WHERE a.company_id = ? AND (a.status = 'aguardando' OR a.created_at >= ?) ORDER BY a.created_at DESC LIMIT 100`)
      .all(c.id, now() - 7 * 86400000)
      .map((a) => ({ id: a.id, vendedor: a.vendedor, cliente: a.cliente, leadId: a.lead_id, dados: JSON.parse(a.dados), status: a.status, motivo: a.motivo, at: a.created_at }));
  });
  r.post('/equipe/aprovacoes/:id/:decisao', ({ user, params, body }) => {
    const decisao = oneOf(params.decisao, 'a decisão', ['aprovar', 'recusar']);
    const a = db.prepare(`SELECT * FROM staff_aprovacoes WHERE id = ? AND status = 'aguardando'`).get(String(params.id || ''));
    if (!a) fail(404, 'Pedido não encontrado (ou já decidido).');
    const c = podeAprovar(user, a.company_id);
    if (a.staff_user_id === user.id) fail(400, 'Quem pediu não aprova o próprio pedido.');
    const motivo = decisao === 'recusar' ? str(body.motivo, 'o motivo', { max: 300 }) : null;
    if (decisao === 'aprovar') {
      const l = crm && crm.atualizar(c.owner_id, a.lead_id, JSON.parse(a.dados));
      if (!l) fail(404, 'O atendimento não existe mais.');
    }
    db.prepare('UPDATE staff_aprovacoes SET status = ?, motivo = ?, decided_by = ?, decided_at = ? WHERE id = ?').run(decisao === 'aprovar' ? 'aprovado' : 'recusado', motivo, user.id, now(), a.id);
    if (user.id !== c.owner_id) log(c.id, user.id, `${decisao === 'aprovar' ? 'Aprovou' : 'Recusou'} o fechamento: ${a.cliente || a.lead_id}`);
    hub.send(a.staff_user_id, 'equipe-decisao', { id: a.id, cliente: a.cliente, aprovado: decisao === 'aprovar', motivo, empresa: c.name, companyId: c.id });
    return { ok: true };
  });
}
