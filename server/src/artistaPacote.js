// Pacote do artista (opcional): para ficar conhecido pelo público. Publicar e vender música não
// precisa de plano (o Realyz já ganha R$ 0,99 em cada venda); o pacote é divulgação.
//   - Destaque (R$ 49,90/mês): selo "Em destaque" e lugar na fila "Artistas em destaque", no topo das Músicas.
//   - Turnê   (R$ 99,90/mês): tudo do Destaque, aparece antes dos outros na galeria de artistas e as
//     músicas dele vêm primeiro na Galeria de músicas.
// Cobra da carteira na hora e renova sozinho todo mês; sem saldo na renovação, o pacote acaba.
import { fail, newId, now } from './http.js';
import { tx } from './db.js';

const DIA = 86400000;
// boostHoras: quantas horas por dia o artista escolhe para ficar "boostado" (horário de pico).
// Nessas horas ele vem em 1º lugar (antes de todos) na fila de destaque, na galeria de artistas e
// na Galeria de músicas, com o selo "Em alta agora".
export const PACOTES_ARTISTA = {
  destaque: { cents: 4990, nome: 'Destaque', nivel: 1, boostHoras: 1, peso: 1, itens: ['Selo "Em destaque" na sua página de artista', 'Lugar na fila "Artistas em destaque", no topo das Músicas', 'Anúncio com um trecho da sua música (até 30 s) nos intervalos', 'Boost: 1 hora por dia, no horário que você escolher'] },
  turne: { cents: 9990, nome: 'Turnê', nivel: 2, boostHoras: 2, peso: 3, itens: ['Tudo do Destaque', 'Aparece antes dos outros na galeria de artistas', 'Suas músicas vêm primeiro na Galeria de músicas', 'Seu anúncio toca 3 vezes mais nos intervalos', 'Boost: 2 horas por dia, nos horários que você escolher'] },
};
// Hora de agora no horário de Brasília (o boost segue a hora do Brasil).
export const ANUNCIO_MAX_SEG = 30;
export const ANUNCIO_INTERVALO_DIAS = 3; // a mesma pessoa vê o mesmo artista de novo só depois de 3 dias
export const ANUNCIO_CTAS = ['comprar', 'pagina'];
export const horaBrasil = (ms = Date.now()) => Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(new Date(ms)));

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
  const horas = (p) => {
    try {
      return JSON.parse((p && p.horarios) || '[]');
    } catch (e) {
      return [];
    }
  };
  const valendo = (p) => !!p && ['ativo', 'cancelado'].includes(p.status) && p.pago_ate > now();
  // Está boostado agora? (pacote valendo e a hora de agora é uma das escolhidas)
  const boostAgora = (userId, ms = Date.now()) => {
    const p = get(userId);
    return valendo(p) && horas(p).includes(horaBrasil(ms));
  };
  const boostados = (ms = Date.now()) => {
    const h = horaBrasil(ms);
    return new Set(db.prepare(`SELECT user_id, horarios FROM artista_pacotes WHERE status IN ('ativo','cancelado') AND pago_ate > ?`).all(now()).filter((p) => horas(p).includes(h)).map((p) => p.user_id));
  };
  // Escolher os horários do boost (horas cheias, 0 a 23, no horário de Brasília).
  const escolherHorarios = (userId, lista) => {
    const p = get(userId);
    if (!valendo(p)) fail(403, 'O boost faz parte do pacote do artista. Contrate o Destaque ou a Turnê para escolher os horários.');
    const max = PACOTES_ARTISTA[p.pacote].boostHoras;
    const hs = [...new Set((Array.isArray(lista) ? lista : []).map(Number).filter((h) => Number.isInteger(h) && h >= 0 && h <= 23))].sort((a, b) => a - b);
    if (hs.length > max) fail(400, `O pacote ${PACOTES_ARTISTA[p.pacote].nome} tem ${max} horas de boost por dia.`);
    db.prepare('UPDATE artista_pacotes SET horarios = ? WHERE user_id = ?').run(JSON.stringify(hs), userId);
    return view(get(userId));
  };
  // Anúncio do artista: qual música, de que segundo começa o trecho e o botão (comprar ou ver a página).
  const configurarAnuncio = (userId, { trackId, inicio, cta } = {}) => {
    const p = get(userId);
    if (!valendo(p)) fail(403, 'O anúncio faz parte do pacote do artista.');
    const t = trackId ? db.prepare('SELECT id FROM tracks WHERE id = ? AND artist_id = ? AND active = 1').get(String(trackId), userId) : null;
    if (trackId && !t) fail(404, 'Escolha uma música sua para o anúncio.');
    const ini = Math.max(0, Math.min(600, Math.floor(Number(inicio) || 0)));
    const c = ANUNCIO_CTAS.includes(cta) ? cta : 'comprar';
    db.prepare('UPDATE artista_pacotes SET anuncio_track = COALESCE(?, anuncio_track), anuncio_inicio = ?, anuncio_cta = ? WHERE user_id = ?').run(t ? t.id : null, ini, c, userId);
    return view(get(userId));
  };
  // Escolhe o anúncio da vez para quem está ouvindo/vendo (ouvinte = id da conta, se tiver):
  //  - cada pessoa vê o anúncio de cada artista 1 vez e só vê de novo depois de 3 dias (no feed ou
  //    nos intervalos), para não ficar repetindo a mesma propaganda; sem limite de artistas;
  //  - quem está boostado agora vai primeiro (para todos que ainda não viram);
  //  - fora do boost, sorteio com peso (Turnê 3x) entre os que a pessoa ainda não viu hoje.
  const anuncioDaVez = (ouvinte = null) => {
    let ativos = db.prepare(`SELECT ap.*, (SELECT COUNT(*) FROM tracks t WHERE t.artist_id = ap.user_id AND t.active = 1) AS n FROM artista_pacotes ap JOIN users u ON u.id = ap.user_id WHERE ap.status IN ('ativo','cancelado') AND ap.pago_ate > ? AND u.status = 'ativo'`).all(now()).filter((p) => p.n > 0 && p.user_id !== ouvinte);
    if (ouvinte) {
      const vistos = new Set(db.prepare('SELECT artista_id FROM anuncio_impressoes WHERE user_id = ? AND visto_em > ?').all(ouvinte, now() - ANUNCIO_INTERVALO_DIAS * DIA).map((x) => x.artista_id));
      ativos = ativos.filter((p) => !vistos.has(p.user_id));
    }
    if (!ativos.length) return null;
    const h = horaBrasil();
    const boost = ativos.filter((p) => horas(p).includes(h));
    const pool = boost.length ? boost : ativos;
    const total = pool.reduce((n, p) => n + PACOTES_ARTISTA[p.pacote].peso, 0);
    let r = Math.random() * total;
    const p = pool.find((x) => (r -= PACOTES_ARTISTA[x.pacote].peso) < 0) || pool[0];
    db.prepare('UPDATE artista_pacotes SET anuncio_vistos = anuncio_vistos + 1 WHERE user_id = ?').run(p.user_id);
    if (ouvinte) db.prepare('INSERT INTO anuncio_impressoes (artista_id, user_id, visto_em) VALUES (?,?,?) ON CONFLICT(artista_id, user_id) DO UPDATE SET visto_em = excluded.visto_em').run(p.user_id, ouvinte, now());
    return p;
  };
  const clique = (userId) => db.prepare('UPDATE artista_pacotes SET anuncio_cliques = anuncio_cliques + 1 WHERE user_id = ?').run(userId);
  const view = (p) =>
    p ? { anuncio: { trackId: p.anuncio_track || null, inicio: p.anuncio_inicio || 0, duracao: ANUNCIO_MAX_SEG, cta: p.anuncio_cta || 'comprar', vistos: p.anuncio_vistos || 0, cliques: p.anuncio_cliques || 0 }, pacote: p.pacote, nome: PACOTES_ARTISTA[p.pacote].nome, valor: PACOTES_ARTISTA[p.pacote].cents / 100, ate: p.pago_ate, status: p.status === 'ativo' && p.pago_ate > now() ? 'ativo' : p.status === 'cancelado' && p.pago_ate > now() ? 'ate_o_fim' : 'vencido', boost: { horas: horas(p), max: PACOTES_ARTISTA[p.pacote].boostHoras, agora: valendo(p) && horas(p).includes(horaBrasil()) } } : null;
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
      // Trocou para um pacote com menos horas de boost: fica com as primeiras que cabem.
      const p = get(userId);
      const hs = horas(p);
      if (hs.length > preco.boostHoras) db.prepare('UPDATE artista_pacotes SET horarios = ? WHERE user_id = ?').run(JSON.stringify(hs.slice(0, preco.boostHoras)), userId);
    });
    return view(get(userId));
  };
  // Cancelar: não renova; vale até o fim do mês pago.
  const cancelar = (userId) => {
    db.prepare(`UPDATE artista_pacotes SET status = 'cancelado' WHERE user_id = ? AND status = 'ativo'`).run(userId);
    return view(get(userId));
  };
  return { get, view, renovar, renovarTodos, nivel, contratar, cancelar, boostAgora, boostados, escolherHorarios, configurarAnuncio, anuncioDaVez, clique };
}
