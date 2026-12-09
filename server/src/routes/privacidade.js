// Rotas da guarda e limpeza de dados (regras em src/privacidade.js).
import { fail, newId, now, str } from '../http.js';
import { checkPassword } from '../auth.js';
import { par } from '../privacidade.js';

export default function privacidadeRoutes(r, { db, privacidade, userById }) {
  const pessoa = (id) => {
    const u = userById(String(id || ''));
    if (!u || u.kind === 'sistema') fail(404, 'Pessoa não encontrada.');
    return u;
  };

  // Regras em vigor (o app mostra os avisos com estes números).
  r.get('/privacidade/regras', () => privacidade.regras(), { auth: false });

  // ── Conversa particular ──
  r.get('/conversations/:userId/espaco', ({ params, user }) => privacidade.espaco(user.id, pessoa(params.userId).id));
  r.post('/conversations/:userId/limpar', ({ params, user }) => privacidade.limparConversa(user.id, pessoa(params.userId).id));
  r.get('/conversations/:userId/exportar', ({ params, user }) => {
    const o = pessoa(params.userId);
    return { com: { id: o.id, name: o.name, username: o.username }, mensagens: privacidade.exportarConversa(user.id, o.id) };
  });

  // ── Exclusão de conta ──
  // O que ainda impede de excluir (saldo, pedido em andamento) e a data marcada, se já pediu.
  r.get('/me/exclusao', ({ user }) => {
    const u = db.prepare('SELECT exclusao_em FROM users WHERE id = ?').get(user.id);
    return { pendencias: privacidade.pendencias(user.id), exclusaoEm: (u && u.exclusao_em) || null, dias: privacidade.regras().exclusaoDias };
  });
  // Pede com a senha. Sai de todos os aparelhos; entrar de novo em até 30 dias cancela.
  r.post('/me/excluir', ({ body, user }) => {
    const u = db.prepare('SELECT pass_hash FROM users WHERE id = ?').get(user.id);
    if (!u || !u.pass_hash || !checkPassword(String((body && body.senha) || ''), u.pass_hash)) fail(401, 'Senha incorreta.', 'senha');
    return privacidade.pedirExclusao(user.id);
  });

  // ── Preservação (só o administrador): ordem judicial, autoridade ou denúncia ──
  r.get('/admin/preservacoes', () => db.prepare('SELECT * FROM preservacoes ORDER BY created_at DESC LIMIT 500').all(), { auth: 'admin' });
  r.post('/admin/preservacoes', ({ body, user }) => {
    const tipo = ['usuario', 'conversa', 'canal'].includes(body.tipo) ? body.tipo : fail(400, 'Tipo: usuario, conversa ou canal.');
    let alvo = str(body.alvo, 'o alvo', { max: 200 });
    if (tipo === 'conversa') {
      const [a, b] = alvo.split('|');
      if (!a || !b) fail(400, 'Conversa: os dois ids separados por | (ex.: u_1|u_2).');
      alvo = par(a, b);
    }
    const motivo = str(body.motivo, 'o motivo (ex.: número do processo)', { max: 300 });
    const dias = Number(body.dias);
    const id = newId('pv');
    db.prepare('INSERT INTO preservacoes (id, tipo, alvo, motivo, ate, criado_por, created_at) VALUES (?,?,?,?,?,?,?)').run(id, tipo, alvo, motivo, dias > 0 ? now() + dias * 86400000 : null, user.id, now());
    return { id, tipo, alvo, motivo };
  }, { auth: 'admin', status: 201 });
  r.delete('/admin/preservacoes/:id', ({ params }) => {
    if (!db.prepare('DELETE FROM preservacoes WHERE id = ?').run(params.id).changes) fail(404, 'Preservação não encontrada.');
    return { ok: true };
  }, { auth: 'admin' });
  // Registros de acesso de uma conta: só com ordem judicial (Marco Civil, arts. 10 e 15).
  r.get('/admin/registros-acesso/:userId', ({ params, query }) => {
    if (!String(query.ordem || '').trim()) fail(400, 'Informe a ordem judicial (número do processo) em ?ordem=');
    return db.prepare('SELECT ip, evento, at FROM registros_acesso WHERE user_id = ? ORDER BY at DESC LIMIT 5000').all(params.userId);
  }, { auth: 'admin' });
  // Roda a rotina agora (prazos vencidos).
  r.post('/admin/privacidade/varrer', () => privacidade.varrer({ forcar: true }), { auth: 'admin' });
}
