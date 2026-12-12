// Evento grátis criado por qualquer pessoa (aniversário, encontro, rolê, pelada, culto, show na praça).
// Aparece em Eventos para todo mundo, com o "Eu vou" (confirmação de presença) e a contagem.
// Sem venda de ingresso: quem quer vender precisa de conta de empresa (MEI/CNPJ) e usa o painel.
// Texto passa pelo mesmo filtro das publicações (ódio, conteúdo sexual) e pelo anti-desvio.
import { fail, newId, now, str, int } from '../http.js';
import { moderateText, antiDesvio } from '../moderacaoTexto.js';

const HORA = 3600000;

export default function eventosUsuarioRoutes(r, { db, publicUser }) {
  const view = (e, eu) => ({
    id: e.id,
    titulo: e.titulo,
    detalhe: e.detalhe,
    inicio: e.inicio,
    local: e.local,
    cidade: e.cidade,
    status: e.status,
    criador: e.criador_nome,
    criadorUsuario: e.criador_username,
    meu: !!eu && e.user_id === eu,
    vao: db.prepare('SELECT COUNT(*) n FROM eventos_usuario_vou WHERE evento_id = ?').get(e.id).n,
    euVou: !!eu && !!db.prepare('SELECT 1 FROM eventos_usuario_vou WHERE evento_id = ? AND user_id = ?').get(e.id, eu),
  });
  const SQL = 'SELECT e.*, u.name AS criador_nome, u.username AS criador_username FROM eventos_usuario e JOIN users u ON u.id = e.user_id';
  const checar = (t) => {
    const m = moderateText(t, 'publico');
    if (!m.ok) fail(400, m.why);
    const d = antiDesvio(t);
    if (!d.ok) fail(400, 'Telefone, Pix e contatos de fora não vão no evento: quem quiser falar com você usa a conversa do Realyz.');
  };

  r.post('/eventos-usuario', ({ user, body }) => {
    const titulo = str(body.titulo, 'o nome do evento', { min: 3, max: 80 });
    const detalhe = str(body.detalhe, 'os detalhes', { optional: true, max: 500 }) || '';
    const local = str(body.local, 'o local', { min: 3, max: 140 });
    const cidade = str(body.cidade, 'a cidade', { optional: true, max: 60 }) || '';
    const inicio = int(body.inicio, 'o dia e a hora', { min: 1, max: 1e14 });
    if (inicio < Date.now() - HORA) fail(400, 'Escolha um dia e uma hora que ainda não passaram.');
    if (inicio > Date.now() + 366 * 24 * HORA) fail(400, 'Crie eventos de até um ano para frente.');
    checar(`${titulo}\n${detalhe}\n${local}`);
    // Evita enxurrada: no máximo 5 eventos abertos por pessoa.
    const abertos = db.prepare("SELECT COUNT(*) n FROM eventos_usuario WHERE user_id = ? AND status = 'aberto' AND inicio > ?").get(user.id, Date.now() - 12 * HORA).n;
    if (abertos >= 5) fail(409, 'Você já tem 5 eventos abertos. Espere um acontecer ou cancele um para criar outro.');
    const id = newId('eu');
    db.prepare('INSERT INTO eventos_usuario (id, user_id, titulo, detalhe, inicio, local, cidade, status, created_at) VALUES (?,?,?,?,?,?,?,?,?)').run(
      id, user.id, titulo, detalhe, inicio, local, cidade, 'aberto', now(),
    );
    // Quem cria já vai.
    db.prepare('INSERT OR IGNORE INTO eventos_usuario_vou (evento_id, user_id, created_at) VALUES (?,?,?)').run(id, user.id, now());
    return view(db.prepare(`${SQL} WHERE e.id = ?`).get(id), user.id);
  }, { status: 201 });

  // Abertos, de agora em diante (até 12 h depois do começo, para o que já está rolando).
  r.get('/eventos-usuario', ({ user, query }) => {
    const c = String((query && query.cidade) || '').trim();
    const rows = db
      .prepare(`${SQL} WHERE e.status = 'aberto' AND e.inicio > ? ${c ? 'AND e.cidade = ? COLLATE NOCASE' : ''} ORDER BY e.inicio LIMIT 100`)
      .all(...(c ? [Date.now() - 12 * HORA, c] : [Date.now() - 12 * HORA]));
    return rows.map((e) => view(e, user.id));
  });

  r.post('/eventos-usuario/:id/vou', ({ user, params, body }) => {
    const e = db.prepare(`${SQL} WHERE e.id = ?`).get(params.id);
    if (!e || e.status !== 'aberto') fail(404, 'Esse evento não está mais aberto.');
    if (body && body.vou === false) db.prepare('DELETE FROM eventos_usuario_vou WHERE evento_id = ? AND user_id = ?').run(e.id, user.id);
    else db.prepare('INSERT OR IGNORE INTO eventos_usuario_vou (evento_id, user_id, created_at) VALUES (?,?,?)').run(e.id, user.id, now());
    return view(e, user.id);
  });

  r.delete('/eventos-usuario/:id', ({ user, params, roles }) => {
    const e = db.prepare('SELECT * FROM eventos_usuario WHERE id = ?').get(params.id);
    if (!e || (e.user_id !== user.id && !(roles || []).includes('admin'))) fail(404, 'Evento não encontrado.');
    db.prepare("UPDATE eventos_usuario SET status = 'cancelado' WHERE id = ?").run(e.id);
    return { ok: true };
  });
}
