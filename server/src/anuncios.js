// Onde cada anúncio (Turbinar) pode aparecer e para quem.
//
// Classe: o anunciante marca o que está anunciando (Comida, Hospedagem, Imóveis...).
// Lugares do app:
//   - passeio (a pessoa está só olhando): feed do Início, Reels, Stories, Lives, Músicas, perfis e o
//     painel de trabalho dos prestadores → qualquer classe, variando os assuntos;
//   - procura (a pessoa está decidindo uma compra): Hospedagem, Imóveis, Comida, Loja, busca de
//     serviços, Eventos, Transporte → só as classes daquele assunto (quem procura hospedagem não vê
//     comercial de comida);
//   - sem anúncio: Notícias, carrinho, pagamento, conversas, biometria, socorro e corrida em andamento.
// Público: aberto (toda a rede na área escolhida) ou filtrado (idade e interesses).
// Área: cidade + raio em km (até 15 km, e só dentro daquela cidade). Até 5 áreas.
// Interesses: o Realyz anota as classes que cada pessoa procura. O interesse vale um dia sim, um dia
// não, um dia sim (dias 0 e 2 depois da última procura), para, e volta por 1 dia quando completa uma
// semana (dia 7, a lembrada). Depois disso, some (não fica a semana inteira no mesmo assunto, como
// no Instagram). Procurou de novo: o ciclo recomeça.
// Variedade: nos lugares de passeio, no máximo 1 anúncio de cada classe por pessoa a cada 24 h, e
// nunca dois da mesma classe seguidos. Nos lugares de procura (a pessoa está procurando aquilo), vale
// a classe do assunto. Cada pessoa vê o mesmo anúncio uma vez só.

export const CLASSES = {
  comida: 'Comida',
  hospedagem: 'Hospedagem e viagens',
  imoveis: 'Imóveis',
  moda: 'Moda',
  beleza: 'Beleza',
  casa: 'Casa e reparos',
  automotivo: 'Automotivo',
  eventos: 'Shows e eventos',
  musica: 'Música',
  saude: 'Saúde',
  pets: 'Pets',
  tecnologia: 'Tecnologia',
  educacao: 'Cursos',
  transporte: 'Transporte',
  outros: 'Outros',
};
export const PASSEIO = ['inicio', 'reels', 'stories', 'lives', 'musicas', 'perfil', 'prestador'];
export const PROCURA = {
  hospedagem: ['hospedagem'],
  imoveis: ['imoveis'],
  comida: ['comida'],
  loja: ['moda', 'beleza', 'casa', 'tecnologia', 'automotivo', 'pets', 'saude', 'outros'],
  servicos: ['casa', 'automotivo', 'beleza', 'saude', 'pets', 'educacao'],
  eventos: ['eventos', 'musica'],
  transporte: ['transporte'],
};
export const SEM_ANUNCIO = ['carrinho', 'pagamento', 'conversa', 'biometria', 'socorro', 'corrida', 'noticias'];
export const RAIO_MAX_KM = 15;
export const MAX_AREAS = 5;
const DIA = 86400000;
export const DIAS_DO_INTERESSE = [0, 2, 7]; // dias (contados da última procura) em que o interesse vale

// Nome de cidade comparável: sem acento, minúsculo, sem espaços sobrando.
export const cidadeChave = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export function km(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Idade pela data de nascimento (dd/mm/aaaa ou aaaa-mm-dd), ou null.
export function idade(nascimento, t = Date.now()) {
  const s = String(nascimento || '');
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/) || s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const [d, mo, a] = s.includes('/') ? [+m[1], +m[2], +m[3]] : [+m[3], +m[2], +m[1]];
  const hoje = new Date(t - 3 * 3600000);
  let anos = hoje.getUTCFullYear() - a;
  if (hoje.getUTCMonth() + 1 < mo || (hoje.getUTCMonth() + 1 === mo && hoje.getUTCDate() < d)) anos--;
  return anos;
}

// O lugar aceita esta classe?
export function lugarAceita(lugar, classe) {
  if (!lugar || SEM_ANUNCIO.includes(lugar)) return false;
  if (PASSEIO.includes(lugar)) return true;
  const ok = PROCURA[lugar];
  return !!ok && ok.includes(classe || 'outros');
}

// Lê e confere o público que o anunciante escolheu (POST /turbinar).
export function lerPublico(body, fail) {
  const classe = CLASSES[body.classe] ? body.classe : fail(400, 'Escolha a classe do que você está anunciando.');
  const publico = body.publico === 'filtrado' ? 'filtrado' : 'aberto';
  const areas = (Array.isArray(body.areas) ? body.areas : []).slice(0, MAX_AREAS + 1);
  if (areas.length > MAX_AREAS) fail(400, `No máximo ${MAX_AREAS} cidades por anúncio.`);
  const lista = areas.map((a) => {
    const lat = Number(a && a.lat);
    const lng = Number(a && (a.lng != null ? a.lng : a.lon));
    const raio = Math.round(Number(a && a.raio));
    const cidade = String((a && a.cidade) || '').trim().slice(0, 80);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) fail(400, 'Marque o ponto da área no mapa.');
    if (!cidade) fail(400, 'Falta a cidade da área.');
    if (!(raio >= 1 && raio <= RAIO_MAX_KM)) fail(400, `O raio vai de 1 a ${RAIO_MAX_KM} km (fica dentro da cidade).`);
    return { lat, lng, raio, cidade };
  });
  let idadeMin = null;
  let idadeMax = null;
  let interesses = [];
  if (publico === 'filtrado') {
    idadeMin = body.idadeMin == null ? 18 : Math.round(Number(body.idadeMin));
    idadeMax = body.idadeMax == null ? 99 : Math.round(Number(body.idadeMax));
    if (!(idadeMin >= 18 && idadeMax <= 99 && idadeMin <= idadeMax)) fail(400, 'A idade vai de 18 a 99 anos.');
    interesses = [...new Set((Array.isArray(body.interesses) ? body.interesses : []).filter((x) => CLASSES[x]))].slice(0, 6);
    if (idadeMin === 18 && idadeMax === 99 && !interesses.length) fail(400, 'No público filtrado, escolha a idade ou os interesses.');
  }
  return { classe, publico, areas: lista, idadeMin, idadeMax, interesses };
}

// Campanha comunitária gratuita (órgão público com selo): evento da comunidade ou solicitação aos
// prestadores. Não paga e não tira lugar de anúncio pago: só entra nos espaços que sobram.
export function campanhaComunitaria(db, { userId, alvo, alvoTipo, classe, endsAt, lat, lng, cidade }) {
  const t = Date.now();
  const fim = Math.min(Math.max(Number(endsAt) || 0, t + DIA), t + 14 * DIA);
  const areas = Number.isFinite(lat) && Number.isFinite(lng) ? JSON.stringify([{ cidade: cidade || '', lat, lng, raio: RAIO_MAX_KM }]) : null;
  db.prepare("UPDATE turbinar SET status = 'fim' WHERE alvo = ? AND alvo_tipo = ? AND comunitaria = 1 AND status = 'ativo'").run(alvo, alvoTipo);
  const id = 'tb' + Math.random().toString(36).slice(2, 12);
  db.prepare(`INSERT INTO turbinar (id, user_id, alvo, alvo_tipo, objetivo, por_dia, dias, total, cpm, cpc, created_at, ends_at, classe, publico, areas, comunitaria)
    VALUES (?,?,?,?,'seguidores',0,?,0,0,0,?,?,?,'aberto',?,1)`).run(id, userId, alvo, alvoTipo, Math.ceil((fim - t) / DIA), t, fim, classe, areas);
  return id;
}

export function makeAnuncios(db) {
  const interessesDe = (userId, t = Date.now()) =>
    new Set(
      db
        .prepare('SELECT classe, at FROM interesses WHERE user_id = ? AND n >= 1 AND at > ?')
        .all(userId, t - (Math.max(...DIAS_DO_INTERESSE) + 1) * DIA)
        .filter((x) => DIAS_DO_INTERESSE.includes(Math.floor((t - x.at) / DIA)))
        .map((x) => x.classe),
    );
  // Procurou num lugar de procura: anota o interesse (uma vez por dia e classe).
  const anotar = (userId, lugar, t = Date.now()) => {
    const cls = PROCURA[lugar];
    if (!userId || !cls || cls.length > 3) return; // Loja e Serviços são amplos demais para dizer o interesse
    const ins = db.prepare('INSERT INTO interesses (user_id, classe, n, at) VALUES (?,?,1,?) ON CONFLICT(user_id, classe) DO UPDATE SET n = n + (CASE WHEN at < ? THEN 1 ELSE 0 END), at = MAX(at, excluded.at)');
    cls.forEach((c) => ins.run(userId, c, t, t - DIA));
  };

  // Este anúncio pode aparecer para esta pessoa, neste lugar e neste ponto?
  const elegivel = (b, viewer, { lugar, ponto, cidade, interesses }) => {
    if (!lugarAceita(lugar, b.classe)) return false;
    // Solicitação de órgão público: só para quem trabalha (painel do prestador e busca de serviços).
    if (b.alvo_tipo === 'pedido' && !['prestador', 'servicos'].includes(lugar)) return false;
    if (viewer && b.user_id === viewer.id) return false;
    const areas = b.areas ? JSON.parse(b.areas) : [];
    if (areas.length) {
      if (!ponto) return false;
      const c = cidadeChave(cidade);
      if (!areas.some((a) => (!c || cidadeChave(a.cidade) === c) && km(a, ponto) <= a.raio)) return false;
    }
    if (b.publico === 'filtrado') {
      const comIdade = b.idade_min != null && !(b.idade_min === 18 && b.idade_max === 99);
      if (comIdade) {
        const anos = viewer ? idade(viewer.nascimento) : null;
        if (anos == null || anos < b.idade_min || anos > b.idade_max) return false;
      }
      const quer = b.interesses ? JSON.parse(b.interesses) : [];
      if (quer.length && !quer.some((x) => interesses.has(x))) return false;
    }
    return true;
  };

  // Anúncios para esta pessoa neste lugar (já tira os que ela viu).
  const para = (viewer, { lugar, tipo, ponto, cidade, limite = 3 }) => {
    if (!lugar || SEM_ANUNCIO.includes(lugar)) return [];
    const now = Date.now();
    const vistos = viewer ? new Set(db.prepare("SELECT boost_id FROM turbinar_eventos WHERE user_id = ? AND tipo = 'view'").all(viewer.id).map((x) => x.boost_id)) : new Set();
    const interesses = viewer ? interessesDe(viewer.id, now) : new Set();
    // Classes que a pessoa já viu nas últimas 24 h (para variar nos lugares de passeio).
    const vistasHoje = new Set(
      viewer ? db.prepare("SELECT DISTINCT t.classe FROM turbinar_eventos e JOIN turbinar t ON t.id = e.boost_id WHERE e.user_id = ? AND e.tipo = 'view' AND e.created_at > ?").all(viewer.id, now - DIA).map((x) => x.classe) : [],
    );
    const passeio = PASSEIO.includes(lugar);
    const where = ["status = 'ativo'", 'ends_at > ?'];
    const args = [now];
    if (tipo) where.push('alvo_tipo = ?'), args.push(tipo);
    return db
      .prepare(`SELECT * FROM turbinar WHERE ${where.join(' AND ')} ORDER BY RANDOM() LIMIT 60`)
      .all(...args)
      .filter((b) => !vistos.has(b.id) && (!passeio || !vistasHoje.has(b.classe)) && elegivel(b, viewer, { lugar, ponto, cidade, interesses }))
      // Pagos primeiro; a campanha comunitária gratuita do órgão só entra nos espaços que sobram
      // (e nunca toma a vez de um pago da mesma classe).
      .sort((a, b) => (a.comunitaria || 0) - (b.comunitaria || 0))
      // Passeio: um de cada classe (variedade). Procura: pode repetir a classe do assunto.
      .filter((b, i, l) => !passeio || l.findIndex((x) => x.classe === b.classe) === i)
      .slice(0, limite);
  };

  return { anotar, elegivel, para, interessesDe };
}
