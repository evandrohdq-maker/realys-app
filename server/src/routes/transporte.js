// Transporte: empresas de ônibus no Realyz (urbano da cidade, linhas entre cidades e entre estados).
// A empresa (conta com CNPJ) cadastra as linhas da cidade e as viagens; o cliente vê tudo em
// Transporte e em Notícias › Transporte, no lugar dos dados de exemplo.
// Venda de passagem pelo servidor e o GPS da frota ficam para a etapa seguinte (precisam do Pix ligado
// e do acordo com cada empresa); por enquanto a passagem segue o fluxo do app.
import { fail, newId, now, str, money, int, toReais, oneOf } from '../http.js';
import { moderateText } from '../moderacaoTexto.js';

const ESCOPOS = ['municipal', 'intermunicipal', 'interestadual'];
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export default function transporteRoutes(r, { db }) {
  const companyOf = (userId) => db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(userId);
  const minhaEmpresa = (user) => {
    const c = companyOf(user.id);
    if (!c) fail(403, 'Só contas de empresa (com CNPJ) cadastram linhas e viagens.');
    return c;
  };
  const limpo = (txt, nome) => {
    const m = moderateText(txt, 'publico');
    if (!m.ok) fail(422, `${nome}: ${m.why}`);
    return txt;
  };
  const hora = (v, nome, optional = false) => {
    const h = str(v, nome, { optional, max: 5 });
    if (!h) return null;
    if (!HORA.test(h)) fail(400, `Escreva ${nome} no formato 07:30.`);
    return h;
  };
  const lista = (v) => (Array.isArray(v) ? v : String(v || '').split(/[,;\n]/)).map((x) => String(x || '').trim()).filter(Boolean).slice(0, 40).map((x) => x.slice(0, 60));

  const lineView = (l) => ({
    id: l.id, companyId: l.company_id, company: l.company_name, code: l.code, name: l.name, city: l.city || '', fare: toReais(l.fare),
    stops: JSON.parse(l.stops || '[]'), schedule: l.schedule || '', accessible: !!l.accessible, ac: !!l.ac, status: l.status, server: true,
  });
  const tripView = (t) => ({
    id: t.id, companyId: t.company_id, company: t.company_name, scope: t.scope, from: t.origin, to: t.dest, depart: t.depart, arrive: t.arrive || '',
    days: t.days || '', kind: t.kind || 'Convencional', price: toReais(t.price), seatsLeft: t.seats, status: t.status, server: true,
  });
  const LSQL = 'SELECT l.*, c.name AS company_name FROM transit_lines l JOIN companies c ON c.id = l.company_id';
  const TSQL = 'SELECT t.*, c.name AS company_name FROM transit_trips t JOIN companies c ON c.id = t.company_id';

  // Tudo que está no ar (para o cliente). ?cidade=Passo Fundo filtra as linhas urbanas.
  r.get('/transporte', ({ query }) => {
    const cidade = String(query.cidade || '').trim();
    const linhas = cidade
      ? db.prepare(`${LSQL} WHERE l.status = 'ativa' AND lower(l.city) = lower(?) ORDER BY l.code LIMIT 300`).all(cidade)
      : db.prepare(`${LSQL} WHERE l.status = 'ativa' ORDER BY l.code LIMIT 300`).all();
    const viagens = db.prepare(`${TSQL} WHERE t.status = 'ativa' ORDER BY t.depart LIMIT 500`).all();
    const empresas = [...new Map([...linhas, ...viagens].map((x) => [x.company_id, { id: x.company_id, name: x.company_name }])).values()];
    return { linhas: linhas.map(lineView), viagens: viagens.map(tripView), empresas };
  }, { auth: false });

  // Painel da empresa: as minhas linhas e viagens (inclusive as pausadas).
  r.get('/transporte/meus', ({ user }) => {
    const c = companyOf(user.id);
    if (!c) return { empresa: null, linhas: [], viagens: [] };
    return {
      empresa: { id: c.id, name: c.name },
      linhas: db.prepare(`${LSQL} WHERE l.company_id = ? AND l.status != 'removida' ORDER BY l.code`).all(c.id).map(lineView),
      viagens: db.prepare(`${TSQL} WHERE t.company_id = ? AND t.status != 'removida' ORDER BY t.depart`).all(c.id).map(tripView),
    };
  });

  const dadosLinha = (b) => ({
    code: limpo(str(b.code, 'o número da linha', { max: 20 }), 'Número da linha'),
    name: limpo(str(b.name, 'o nome da linha (ex.: Centro ⇄ UPF)', { min: 3, max: 80 }), 'Nome da linha'),
    city: str(b.city, 'a cidade', { optional: true, max: 60 }) || '',
    fare: money(b.fare, 'a tarifa', { min: 0, max: 100 }),
    stops: JSON.stringify(lista(b.stops)),
    schedule: limpo(str(b.schedule, 'os horários', { optional: true, max: 400 }) || '', 'Horários'),
    accessible: b.accessible ? 1 : 0,
    ac: b.ac ? 1 : 0,
  });
  r.post('/transporte/linhas', ({ user, body }) => {
    const c = minhaEmpresa(user);
    const d = dadosLinha(body);
    const id = newId('tl');
    db.prepare('INSERT INTO transit_lines (id, company_id, code, name, city, fare, stops, schedule, accessible, ac, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
      id, c.id, d.code, d.name, d.city, d.fare, d.stops, d.schedule, d.accessible, d.ac, 'ativa', now(), now()
    );
    return lineView(db.prepare(`${LSQL} WHERE l.id = ?`).get(id));
  }, { status: 201 });

  const minhaLinha = (user, id) => {
    const c = minhaEmpresa(user);
    const l = db.prepare(`SELECT * FROM transit_lines WHERE id = ? AND company_id = ? AND status != 'removida'`).get(String(id || ''), c.id);
    if (!l) fail(404, 'Linha não encontrada.');
    return l;
  };
  r.put('/transporte/linhas/:id', ({ user, params, body }) => {
    const l = minhaLinha(user, params.id);
    const d = dadosLinha(body);
    const status = body.status ? oneOf(body.status, 'a situação', ['ativa', 'pausada']) : l.status;
    db.prepare('UPDATE transit_lines SET code=?, name=?, city=?, fare=?, stops=?, schedule=?, accessible=?, ac=?, status=?, updated_at=? WHERE id = ?').run(
      d.code, d.name, d.city, d.fare, d.stops, d.schedule, d.accessible, d.ac, status, now(), l.id
    );
    return lineView(db.prepare(`${LSQL} WHERE l.id = ?`).get(l.id));
  });
  r.delete('/transporte/linhas/:id', ({ user, params }) => {
    const l = minhaLinha(user, params.id);
    db.prepare(`UPDATE transit_lines SET status = 'removida', updated_at = ? WHERE id = ?`).run(now(), l.id);
    return { ok: true };
  });

  const dadosViagem = (b) => ({
    scope: oneOf(b.scope, 'o tipo de viagem', ['intermunicipal', 'interestadual']),
    origin: limpo(str(b.from, 'a cidade de saída (ex.: Passo Fundo - RS)', { min: 3, max: 60 }), 'Saída'),
    dest: limpo(str(b.to, 'a cidade de destino', { min: 3, max: 60 }), 'Destino'),
    depart: hora(b.depart, 'o horário de saída'),
    arrive: hora(b.arrive, 'o horário de chegada', true),
    days: str(b.days, 'os dias', { optional: true, max: 60 }) || '',
    kind: str(b.kind, 'o tipo do ônibus', { optional: true, max: 30 }) || 'Convencional',
    price: money(b.price, 'o preço da passagem', { min: 1, max: 5000 }),
    seats: int(b.seats ?? 40, 'os lugares', { min: 1, max: 80 }),
  });
  r.post('/transporte/viagens', ({ user, body }) => {
    const c = minhaEmpresa(user);
    const d = dadosViagem(body);
    const id = newId('tt');
    db.prepare('INSERT INTO transit_trips (id, company_id, scope, origin, dest, depart, arrive, days, kind, price, seats, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
      id, c.id, d.scope, d.origin, d.dest, d.depart, d.arrive, d.days, d.kind, d.price, d.seats, 'ativa', now(), now()
    );
    return tripView(db.prepare(`${TSQL} WHERE t.id = ?`).get(id));
  }, { status: 201 });
  const minhaViagem = (user, id) => {
    const c = minhaEmpresa(user);
    const t = db.prepare(`SELECT * FROM transit_trips WHERE id = ? AND company_id = ? AND status != 'removida'`).get(String(id || ''), c.id);
    if (!t) fail(404, 'Viagem não encontrada.');
    return t;
  };
  r.put('/transporte/viagens/:id', ({ user, params, body }) => {
    const t = minhaViagem(user, params.id);
    const d = dadosViagem(body);
    const status = body.status ? oneOf(body.status, 'a situação', ['ativa', 'pausada']) : t.status;
    db.prepare('UPDATE transit_trips SET scope=?, origin=?, dest=?, depart=?, arrive=?, days=?, kind=?, price=?, seats=?, status=?, updated_at=? WHERE id = ?').run(
      d.scope, d.origin, d.dest, d.depart, d.arrive, d.days, d.kind, d.price, d.seats, status, now(), t.id
    );
    return tripView(db.prepare(`${TSQL} WHERE t.id = ?`).get(t.id));
  });
  r.delete('/transporte/viagens/:id', ({ user, params }) => {
    const t = minhaViagem(user, params.id);
    db.prepare(`UPDATE transit_trips SET status = 'removida', updated_at = ? WHERE id = ?`).run(now(), t.id);
    return { ok: true };
  });
}

export { ESCOPOS };
