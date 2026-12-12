// Sympla no painel da empresa (ligar/desligar a conta) e a vitrine nos Eventos.
import { fail } from '../http.js';
import { makeSympla } from '../sympla.js';

export default function symplaRoutes(r, deps) {
  const { db, cipher } = deps;
  const s = deps.sympla || (deps.sympla = makeSympla({ db, cipher }));
  const empresa = (user) => {
    const c = db.prepare('SELECT id FROM companies WHERE owner_id = ?').get(user.id);
    if (!c) fail(403, 'Só contas de empresa ligam a Sympla.');
    return c.id;
  };
  r.get('/empresa/sympla', ({ user }) => s.status(empresa(user)));
  r.post('/empresa/sympla', ({ user, body }) => s.ligar(empresa(user), body && body.token));
  r.delete('/empresa/sympla', ({ user }) => s.desligar(empresa(user)));
  // Ler de novo agora (no máximo 1 vez por minuto por empresa).
  const ultima = new Map();
  r.post('/empresa/sympla/atualizar', ({ user }) => {
    const id = empresa(user);
    if (Date.now() - (ultima.get(id) || 0) < 60000) fail(429, 'Acabamos de ler a Sympla. Tente de novo em um minuto.');
    ultima.set(id, Date.now());
    return s.atualizar(id);
  });
  r.get('/events/sympla', ({ query }) => s.listar({ cidade: query && query.cidade }), { auth: false });

  // Releitura sozinha a cada 30 min (a primeira 1 min depois de o servidor ligar).
  if (process.env.NODE_ENV !== 'test' && !process.env.NODE_TEST_CONTEXT) {
    const t1 = setTimeout(() => s.atualizarTodas().catch(() => {}), 60000);
    const t2 = setInterval(() => s.atualizarTodas().catch(() => {}), 30 * 60000);
    t1.unref?.();
    t2.unref?.();
  }
}
