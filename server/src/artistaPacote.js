// Pacote do artista (opcional): para ficar conhecido pelo público. Publicar e vender música não
// precisa de plano (o Realyz já ganha R$ 0,99 em cada venda); o pacote é divulgação.
//   - Destaque (R$ 49,90/mês): selo "Em destaque" e lugar na fila "Artistas em destaque", no topo das Músicas.
//   - Turnê   (R$ 99,90/mês): tudo do Destaque, aparece antes dos outros na galeria de artistas e as
//     músicas dele vêm primeiro na Galeria de músicas.
// Cobra da carteira na hora e renova sozinho todo mês; sem saldo na renovação, o pacote acaba.
import { fail, newId, now } from './http.js';
import { tx } from './db.js';

const DIA = 86400000;
export const PACOTES_ARTISTA = {
  destaque: { cents: 4990, nome: 'Destaque', nivel: 1, itens: ['Selo "Em destaque" na sua página de artista', 'Lugar na fila "Artistas em destaque", no topo das Músicas'] },
  turne: { cents: 9990, nome: 'Turnê', nivel: 2, itens: ['Tudo do Destaque', 'Aparece antes dos outros na galeria de artistas', 'Suas músicas vêm primeiro na Galeria de músicas'] },
};

export function makeArtistaPacote(db, wallet) {
  const get = (userId) => db.prepare('SELECT * FROM artista_pacotes WHERE user_id = ?').get(userId);
  // Renova os vencidos (um mês de cada vez). Sem saldo: o pacote acaba.
  const renovar = (userId) => {
    let p = get(userId);
    let guarda = 0;
    while (p && p.status === 'ativo' && p.pago_ate <= now() && guarda++ < 12) {
      const preco = PACOTES_ARTISTA[p.pacote];
      try {
        tx(db, () => {
          const ref = newId('ap');
          wallet.pay(userId, preco.cents, 'Pacote do artista', `Pacote ${preco.nome} (renovação)`, ref);
          wallet.move('realys', 'saldo', preco.cents, 'Pacote do artista', `Pacote ${preco.nome}`, ref);
          db.prepare('UPDATE artista_pacotes SET pago_ate = pago_ate + ? WHERE user_id = ?').run(30 * DIA, userId);
        });
      } catch (e) {
        db.prepare(`UPDATE artista_pacotes SET status = 'vencido' WHERE user_id = ?`).run(userId);
      }
      p = get(userId);
    }
    return p;
  };
  const renovarTodos = () => {
    for (const { user_id } of db.prepare(`SELECT user_id FROM artista_pacotes WHERE status = 'ativo' AND pago_ate <= ?`).all(now())) renovar(user_id);
  };
  // Nível do pacote ativo (0 = nenhum), para ordenar e marcar o selo.
  const nivel = (userId) => {
    const p = get(userId);
    return p && p.status === 'ativo' && p.pago_ate > now() ? PACOTES_ARTISTA[p.pacote].nivel : 0;
  };
  const view = (p) =>
    p ? { pacote: p.pacote, nome: PACOTES_ARTISTA[p.pacote].nome, valor: PACOTES_ARTISTA[p.pacote].cents / 100, ate: p.pago_ate, status: p.status === 'ativo' && p.pago_ate > now() ? 'ativo' : p.status === 'cancelado' && p.pago_ate > now() ? 'ate_o_fim' : 'vencido' } : null;
  // Contratar ou trocar: cobra o mês na hora. Trocar de pacote começa um mês novo.
  const contratar = (userId, pacote) => {
    const preco = PACOTES_ARTISTA[pacote];
    if (!preco) fail(400, 'Escolha o pacote Destaque ou Turnê.');
    const atual = get(userId);
    if (atual && atual.status === 'ativo' && atual.pacote === pacote && atual.pago_ate > now()) fail(409, 'Você já tem este pacote ativo.');
    tx(db, () => {
      const ref = newId('ap');
      wallet.pay(userId, preco.cents, 'Pacote do artista', `Pacote ${preco.nome}`, ref);
      wallet.move('realys', 'saldo', preco.cents, 'Pacote do artista', `Pacote ${preco.nome}`, ref);
      db.prepare(`INSERT INTO artista_pacotes (user_id, pacote, status, desde, pago_ate) VALUES (?,?,'ativo',?,?)
        ON CONFLICT(user_id) DO UPDATE SET pacote = excluded.pacote, status = 'ativo', desde = excluded.desde, pago_ate = excluded.pago_ate`).run(userId, pacote, now(), now() + 30 * DIA);
    });
    return view(get(userId));
  };
  // Cancelar: não renova; vale até o fim do mês pago.
  const cancelar = (userId) => {
    db.prepare(`UPDATE artista_pacotes SET status = 'cancelado' WHERE user_id = ? AND status = 'ativo'`).run(userId);
    return view(get(userId));
  };
  return { get, view, renovar, renovarTodos, nivel, contratar, cancelar };
}
