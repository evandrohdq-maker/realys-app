// Prestadores de serviço (eletricista, motorista, motoboy, hotelaria...), chamados e avaliações.
// O prestador liga o GPS e fica disponível; o cliente vê os mais próximos com nota, o que faz e
// quanto cobra, escolhe, chama ou agenda e acompanha o prestador chegando.
import { exigirParceiroDeTeste } from '../teste.js';
import { exigirTrabalho, exigirSemServicoAberto, recuperarPrestador } from '../trabalho.js';
import { semContato } from '../moderacaoTexto.js';
import { fail, newId, now, str, money, int, coord, toReais } from '../http.js';
import { tx } from '../db.js';
import { verifyToken } from '../auth.js';
import { publicName } from '../providerName.js';
import { makeNotaServico, validarNota, NOTA } from '../notaServico.js';
import { makeRedeParceiros, REDE } from '../redeParceiros.js';
import { makeRelatorio } from '../relatorioServico.js';
import { makeNotaPrestador } from '../notaPrestador.js';

const CALL_STATUS = ['Solicitado', 'Aceito', 'A caminho', 'Chegou', 'Concluído', 'Recusado', 'Cancelado'];
import { taxaPublicaEmAberto } from '../orcamentosPublicos.js';
import { veiculoAprovado, TIPO_DO_SERVICO } from './veiculos.js';
const TRANSPORT = ['motorista', 'motoboy', 'frete', 'carro', 'moto', 'van'];
// Próxima corrida: motorista terminando uma corrida com destino até 2,5 km do embarque do novo passageiro,
// chegando em até 12 min (contando o fim da corrida atual), recebe a próxima antes de acabar.
export const PROXIMA = { raioKm: 2.5, maxEtaMin: 12, minPorKm: 4 };

// Horário de trabalho: 7 dias (domingo = 0), cada um { on, from, to } em horas. "to" pode passar da
// meia-noite (ex.: 18 às 2). As horas são de Brasília, não do servidor.
const FUSO = 'America/Sao_Paulo';
const DIAS_SEMANA = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function agoraLocal(at) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: FUSO, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at)).map((p) => [p.type, p.value]));
  return { dia: DIAS_SEMANA[parts.weekday], hora: Number(parts.hour) + Number(parts.minute) / 60 };
}
export function emHorario(horario, at = Date.now()) {
  if (!Array.isArray(horario) || horario.length !== 7) return false;
  const { dia, hora } = agoraLocal(at);
  const hoje = horario[dia];
  if (hoje && hoje.on && (hoje.to > hoje.from ? hora >= hoje.from && hora < hoje.to : hora >= hoje.from)) return true;
  // Turno de ontem que passa da meia-noite (ex.: sexta 18 às 2 vale até sábado 2h).
  const ontem = horario[(dia + 6) % 7];
  return !!(ontem && ontem.on && ontem.to <= ontem.from && hora < ontem.to);
}
const lerHorario = (p) => {
  try {
    return p && p.horario ? JSON.parse(p.horario) : null;
  } catch (e) {
    return null;
  }
};

// Distância em km entre dois pontos (fórmula de haversine).
export function distanceKm(lat1, lng1, lat2, lng2) {
  const rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

export default function servicesRoutes(r, deps) {
  const { db, cfg, wallet, hub, userById, biometria, fiscal, taxaPioneiro, rede: redeDep, planos } = deps;
  const notaServico = makeNotaServico(db);
  const rede = redeDep || makeRedeParceiros(db, { planos });
  const relatorio = makeRelatorio(db, { hub, userById, publicName });
  const notaPrestador = makeNotaPrestador({ db, cfg, clients: cfg.notaPrestadorClients || {} });
  deps.notaPrestador = notaPrestador; // a nota do orçamento público (routes/licitacoes.js) usa a mesma configuração
  // Para o cliente, o prestador aparece só com o primeiro nome e a inicial do sobrenome
  // ("Carlos L."): ele não acha o prestador pelo nome completo para contratar por fora.
  // Histórico do cliente com o prestador: serviços concluídos pelo Realyz (a visita confirmada conta).
  const historico = (clientId, providerId) => {
    if (!clientId || clientId === providerId) return null;
    const h = db.prepare(`SELECT COUNT(*) n, MAX(updated_at) ultimo FROM service_calls WHERE client_id = ? AND provider_id = ? AND (status = 'Concluído' OR visit_state = 'liberada')`).get(clientId, providerId);
    return h && h.n ? { servicos: h.n, ultimo: h.ultimo } : null;
  };
  // Preço da visita para este cliente: o de cliente fiel, se o prestador oferece e o cliente já tem histórico.
  // Rede de Parceiros: o cliente parceiro paga 10% a menos (não soma com o de fiel: vale o maior).
  const precoVisita = (p, clientId) => {
    const cheia = p.visit_fee || 0;
    const fiel = p.visit_fee_fiel != null && p.visit_fee_fiel < cheia && !!historico(clientId, p.user_id);
    const r = clientId && cheia ? rede.calcular({ compradorId: clientId, vendedorNaRede: rede.prestador(p.user_id).vale, vendedorUserId: p.user_id, valorCents: cheia }) : { m: null, cents: 0 };
    if (r.cents && (!fiel || cheia - r.cents < p.visit_fee_fiel)) return { cobra: cheia - r.cents, cheia, fiel: false, rede: r };
    return { cobra: fiel ? p.visit_fee_fiel : cheia, cheia, fiel, rede: null };
  };
  const providerView = (p, from, { own = false, viewer = null } = {}) => {
    const u = userById(p.user_id);
    const km = from && p.lat != null ? distanceKm(from.lat, from.lng, p.lat, p.lng) : null;
    const hist = viewer && !own ? historico(viewer.id, p.user_id) : null;
    const pv = precoVisita(p, viewer && viewer.id);
    return {
      // Cliente fiel: preço da visita para quem já fez serviço com ele, e o histórico com quem está vendo.
      visitFeeFiel: p.visit_fee_fiel != null ? toReais(p.visit_fee_fiel) : null,
      visitFeeParaVoce: toReais(pv.cobra),
      clienteFiel: pv.fiel,
      // Rede de Parceiros: o prestador está na rede, e quanto o cliente que está vendo ganha (10% ou 0).
      parceiroRealyz: rede.prestador(p.user_id).vale,
      descontoParceiro: pv.rede && pv.rede.cents ? REDE.pct : 0,
      degraus: own ? p.degraus || 0 : undefined,
      historico: hist,
      id: p.user_id, name: own ? u.name : publicName(u.name), fullName: own ? u.name : undefined, photo: u.photo, service: p.service, outros: JSON.parse(p.outros || '[]'), functions: JSON.parse(p.functions), price: toReais(p.price), priceUnit: p.price_unit,
      // Nota de serviço pelo Realyz: selo e 1 h no topo da lista de próximos.
      seloNota: notaServico.notas90(p.user_id) > 0, notaBoost: !!(p.nota_boost_until && p.nota_boost_until > now()),
      available: !!p.available, vehicle: p.vehicle, visitFee: toReais(p.visit_fee || 0), rating: +p.rating.toFixed(1), ratingCount: p.rating_count,
      distanceKm: km == null ? null : +km.toFixed(1), etaMin: km == null ? null : Math.max(3, Math.round(km * (TRANSPORT.includes(p.service) ? 4 : 6))),
    };
  };

  // ── Próxima corrida (motorista em rota para o bairro do passageiro) ──
  const corridasAbertas = (userId) => db.prepare("SELECT * FROM service_calls WHERE provider_id = ? AND status IN ('Aceito','A caminho','Chegou') ORDER BY created_at").all(userId);
  const pontoValido = (pt) => pt && Number.isFinite(Number(pt.lat)) && Number.isFinite(Number(pt.lng)) && Math.abs(pt.lat) <= 90 && Math.abs(pt.lng) <= 180 ? { lat: Number(pt.lat), lng: Number(pt.lng) } : null;
  // Motorista ocupado com UMA corrida que termina perto do embarque: oferece a próxima.
  // Já tem uma próxima (duas abertas ou uma pedida esperando)? Não oferece outra.
  const proximaPara = (p, embarque) => {
    if (!TRANSPORT.includes(p.service) || !embarque || p.lat == null) return null;
    const abertas = corridasAbertas(p.user_id);
    if (abertas.length !== 1) return null;
    if (db.prepare("SELECT 1 FROM service_calls WHERE provider_id = ? AND status = 'Solicitado' AND proxima = 1").get(p.user_id)) return null;
    const a = abertas[0];
    if (a.destino_lat == null || a.destino_lng == null) return null;
    const kmFim = distanceKm(p.lat, p.lng, a.destino_lat, a.destino_lng);
    const kmEmbarque = distanceKm(a.destino_lat, a.destino_lng, embarque.lat, embarque.lng);
    if (kmEmbarque > PROXIMA.raioKm) return null;
    const etaMin = Math.max(3, Math.round((kmFim + kmEmbarque) * PROXIMA.minPorKm));
    if (etaMin > PROXIMA.maxEtaMin) return null;
    return { etaMin, kmDoDestino: +kmEmbarque.toFixed(1) };
  };

  // Cadastro do prestador: funções e valores, que a Lotus repassa ao cliente.
  r.put('/providers/me', ({ body, user, roles }) => {
    exigirTrabalho(db, user, 'prestador', roles, cfg);
    const functions = Array.isArray(body.functions) ? body.functions.map((f) => String(f).trim().slice(0, 60)).filter(Boolean).slice(0, 15) : [];
    if (!functions.length) fail(400, 'Informe pelo menos uma função (o que você faz).');
    const row = {
      service: str(body.service, 'o tipo de serviço', { max: 40 }).toLowerCase(), functions: JSON.stringify(functions),
      // Preço que só sai depois de ver o serviço: 0 = "a combinar" (na visita ou no orçamento).
      price: body.price === undefined || body.price === null || body.price === '' || Number(body.price) === 0 ? 0 : money(body.price, 'preço'),
      price_unit: str(body.priceUnit, 'a unidade do preço (hora, visita, corrida...)', { max: 30 }), vehicle: str(body.vehicle, 'o veículo', { optional: true, max: 80 }) || null,
    };
    // Outras profissões (botão "Adicionar outra profissão"): até 4, sem repetir a principal.
    row.outros = JSON.stringify([...new Set((Array.isArray(body.outros) ? body.outros : []).map((x) => String(x).trim().toLowerCase().slice(0, 40)).filter((x) => x && x !== row.service))].slice(0, 4));
    // Taxa de visita: quem define é o prestador. Sem informar, quem cobra "por visita" usa o próprio preço.
    row.visit_fee = body.visitFee !== undefined && body.visitFee !== null && body.visitFee !== '' ? money(body.visitFee, 'taxa de visita', { min: 0 }) : /visita/i.test(row.price_unit) ? row.price : 0;
    // Visita de cliente fiel (opcional): menor que a visita normal e nunca abaixo da taxa do Realyz,
    // que continua sobre o preço cheio (o prestador não pode ficar no negativo).
    row.visit_fee_fiel = body.visitFeeFiel !== undefined && body.visitFeeFiel !== null && body.visitFeeFiel !== '' ? money(body.visitFeeFiel, 'visita de cliente fiel', { min: 0 }) : null;
    if (row.visit_fee_fiel != null) {
      const taxa = Math.round((row.visit_fee * cfg.visitFeePct) / 100);
      if (row.visit_fee_fiel >= row.visit_fee) fail(400, 'O preço de cliente fiel precisa ser menor que a visita normal.');
      if (row.visit_fee_fiel < taxa) fail(400, `O preço de cliente fiel não pode ser menor que a taxa do Realyz (${toReais(taxa).toFixed(2).replace('.', ',')}), que é calculada sobre a visita normal.`);
    }
    // Trocou de profissão (ex.: motorista virou mecânico): sem serviço em aberto, e volta a ficar
    // indisponível até ligar de novo, porque cada profissão tem a sua conferência (rosto, veículo).
    const antes = db.prepare('SELECT service FROM providers WHERE user_id = ?').get(user.id);
    const trocou = !!antes && antes.service !== row.service;
    if (trocou) exigirSemServicoAberto(db, user.id, 'trocar de profissão');
    tx(db, () => {
      if (trocou) db.prepare('UPDATE providers SET available = 0, auto_horario = 0 WHERE user_id = ?').run(user.id);
      if (antes) {
        db.prepare('UPDATE providers SET visit_fee = ?, outros = ?, visit_fee_fiel = ? WHERE user_id = ?').run(row.visit_fee, row.outros, row.visit_fee_fiel, user.id);
        db.prepare('UPDATE providers SET service = ?, functions = ?, price = ?, price_unit = ?, vehicle = ?, updated_at = ? WHERE user_id = ?').run(row.service, row.functions, row.price, row.price_unit, row.vehicle, now(), user.id);
      } else {
        db.prepare('INSERT INTO providers (user_id, service, functions, price, price_unit, vehicle, updated_at) VALUES (?,?,?,?,?,?,?)').run(user.id, row.service, row.functions, row.price, row.price_unit, row.vehicle, now());
        db.prepare('UPDATE providers SET visit_fee = ?, outros = ?, visit_fee_fiel = ? WHERE user_id = ?').run(row.visit_fee, row.outros, row.visit_fee_fiel, user.id);
        recuperarPrestador(db, user.id);
        const roles = JSON.parse(user.roles);
        if (!roles.includes('prestador')) db.prepare('UPDATE users SET roles = ? WHERE id = ?').run(JSON.stringify([...roles, 'prestador']), user.id);
      }
    });
    return providerView(db.prepare('SELECT * FROM providers WHERE user_id = ?').get(user.id), null, { own: true });
  });

  // Liga/desliga o GPS e a disponibilidade. Chamado de tempos em tempos pelo app com a posição.
  // Se o prestador estiver a caminho de um cliente, o cliente recebe a posição na hora.
  r.post('/providers/me/location', ({ body, user }) => {
    const p = db.prepare('SELECT * FROM providers WHERE user_id = ?').get(user.id);
    if (!p) fail(404, 'Cadastre-se como prestador primeiro.');
    const lat = coord(body.lat, 'latitude');
    const lng = coord(body.lng, 'longitude');
    const going = body.available !== false;
    // Entregador e motorista: sem verificação facial nas últimas 6 h, não ficam disponíveis.
    if (going && TRANSPORT.includes(p.service) && !biometria.periodicOk(user.id)) {
      db.prepare('UPDATE providers SET available = 0, updated_at = ? WHERE user_id = ?').run(now(), user.id);
      fail(403, 'Confirme seu rosto para continuar disponível. Isso é feito a cada 6 horas.', 'verificacao_periodica');
    }
    // Motorista e motoboy: só com o veículo aprovado (documento e fotos em Meu veículo).
    if (going && cfg.exigirVeiculo && TIPO_DO_SERVICO[p.service] && !veiculoAprovado(db, user.id)) {
      db.prepare('UPDATE providers SET available = 0, updated_at = ? WHERE user_id = ?').run(now(), user.id);
      fail(403, 'Envie o documento e as fotos do seu veículo em Meu veículo. Depois de aprovado, você já pode ficar disponível.', 'veiculo_pendente');
    }
    db.prepare('UPDATE providers SET lat = ?, lng = ?, available = ?, updated_at = ? WHERE user_id = ?').run(lat, lng, going ? 1 : 0, now(), user.id);
    for (const c of db.prepare(`SELECT id, client_id FROM service_calls WHERE provider_id = ? AND status IN ('Aceito','A caminho')`).all(user.id)) {
      hub.send(c.client_id, 'tracking', { callId: c.id, lat, lng });
    }
    // Entregas em andamento: o cliente e a loja veem o entregador no mapa.
    for (const e of db.prepare(`SELECT id, order_id, loja_id, cliente_id FROM entregas WHERE entregador_id = ? AND status IN ('aceita','coletada')`).all(user.id)) {
      [e.loja_id, e.cliente_id].filter(Boolean).forEach((u) => hub.send(u, 'tracking', { entregaId: e.id, orderId: e.order_id, lat, lng }));
    }
    return { ok: true };
  });

  // Horário de trabalho: o prestador programa os dias e as horas e liga "ficar disponível sozinho".
  // No horário, ele aparece para os clientes e recebe os chamados (notificação mesmo com o app fechado).
  r.get('/providers/me/horario', ({ user }) => {
    const p = db.prepare('SELECT horario, auto_horario FROM providers WHERE user_id = ?').get(user.id);
    if (!p) fail(404, 'Cadastre-se como prestador primeiro.');
    const horario = lerHorario(p);
    return { auto: !!p.auto_horario, horario, agora: emHorario(horario) };
  });
  r.put('/providers/me/horario', ({ body, user }) => {
    const p = db.prepare('SELECT * FROM providers WHERE user_id = ?').get(user.id);
    if (!p) fail(404, 'Cadastre-se como prestador primeiro.');
    const h = body.horario;
    if (!Array.isArray(h) || h.length !== 7) fail(400, 'Mande os 7 dias da semana.');
    const horario = h.map((d, i) => {
      const from = Number(d && d.from);
      const to = Number(d && d.to);
      if (!(from >= 0 && from < 24 && to >= 0 && to <= 24) || from === to) fail(400, `Horário inválido no dia ${i}.`);
      return { on: !!(d && d.on), from, to };
    });
    const auto = !!body.auto;
    db.prepare('UPDATE providers SET horario = ?, auto_horario = ?, updated_at = updated_at WHERE user_id = ?').run(JSON.stringify(horario), auto ? 1 : 0, user.id);
    return { auto, horario, agora: emHorario(horario) };
  });

  // Os mais próximos de um tipo de serviço, com nota, funções, preço e tempo para chegar.
  // Entram: quem ligou o "disponível" com o GPS atualizado nos últimos 15 minutos, e quem está no
  // horário de trabalho programado (última posição das últimas 24 h; transporte com o rosto em dia).
  r.get('/providers/nearby', ({ query, user }) => {
    const from = { lat: coord(query.lat, 'latitude'), lng: coord(query.lng, 'longitude') };
    const max = Math.min(20, Number(query.max || 5));
    const fresh = now() - 15 * 60 * 1000;
    const dia = now() - 24 * 60 * 60 * 1000;
    const rows = db.prepare(`SELECT p.* FROM providers p JOIN users u ON u.id = p.user_id WHERE p.lat IS NOT NULL AND u.status = 'ativo' AND ((p.available = 1 AND p.updated_at > ?) OR (p.auto_horario = 1 AND p.updated_at > ?)) ${query.service ? 'AND (p.service = ? OR EXISTS (SELECT 1 FROM json_each(p.outros) WHERE value = ?))' : ''}`)
      .all(...(query.service ? [fresh, dia, String(query.service).toLowerCase(), String(query.service).toLowerCase()] : [fresh, dia]))
      .filter((p) => (p.available === 1 && p.updated_at > fresh) || (emHorario(lerHorario(p)) && (!TRANSPORT.includes(p.service) || biometria.periodicOk(p.user_id))));
    // Quem está com o boost da nota de serviço vem primeiro; o resto, do mais perto para o mais longe.
    // Recusas seguidas: cada degrau conta como 3 km a mais (desce na lista); cada serviço concluído sobe um.
    const degrausDe = new Map(rows.map((p) => [p.user_id, p.degraus || 0]));
    const perto = (x) => (x.finalizando ? x.etaMin / PROXIMA.minPorKm : x.distanceKm == null ? 9999 : x.distanceKm) + 3 * (degrausDe.get(x.id) || 0);
    // Motorista em outra corrida: só aparece se ela termina perto daqui (próxima corrida), com o tempo
    // contando o fim da corrida atual. Os outros ocupados ficam fora da lista.
    const vistos = rows
      .map((p) => {
        if (!TRANSPORT.includes(p.service) || !corridasAbertas(p.user_id).length) return providerView(p, from, { viewer: user });
        const px = proximaPara(p, from);
        return px ? { ...providerView(p, from, { viewer: user }), etaMin: px.etaMin, finalizando: px } : null;
      })
      .filter(Boolean);
    const todos = vistos.sort((a, b) => (b.notaBoost ? 1 : 0) - (a.notaBoost ? 1 : 0) || perto(a) - perto(b));
    // Quem já atendeu este cliente pelo Realyz entra na lista mesmo fora dos mais perto (marcado com o histórico).
    const lista = todos.slice(0, max);
    todos.slice(max).filter((p) => p.historico).forEach((p) => lista.push(p));
    return lista;
  });

  r.get('/providers/:id', ({ params, req }) => {
    const p = db.prepare('SELECT * FROM providers WHERE user_id = ?').get(params.id);
    if (!p) fail(404, 'Prestador não encontrado.');
    // Rota aberta: com o login, mostra também o histórico e o preço de cliente fiel de quem está vendo.
    const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const pl = tok ? verifyToken(tok, cfg.jwtSecret) : null;
    return providerView(p, null, { own: !!pl && pl.sub === p.user_id, viewer: pl ? { id: pl.sub } : null });
  }, { auth: false });

  // ── Chamados ──
  const notaDe = (id) => db.prepare('SELECT chave, tipo, created_at FROM service_notas WHERE call_id = ?').get(id);
  const callView = (c) => ({ proxima: c.proxima ? { etaMin: c.proxima_eta } : null, destino: c.destino || null, relatorio: relatorio.resumo(c), nota: (() => { const n = notaDe(c.id); return n ? { chave: n.chave, tipo: n.tipo, at: n.created_at } : null; })(), visitFee: toReais(c.visit_fee || 0), visitFeeCheia: toReais(c.visit_fee_cheia || c.visit_fee || 0), clienteFiel: !!c.fiel, descontoParceiro: toReais(c.desconto_rede || 0), outroDia: c.outro_dia || null, visitState: c.visit_state || null, problem: c.problem || '', rideFee: toReais(c.ride_fee || 0), id: c.id, clientId: c.client_id, client: userById(c.client_id).name, providerId: c.provider_id, provider: publicName(userById(c.provider_id).name), service: c.service, address: c.address, when: c.when_text, status: c.status, createdAt: c.created_at, updatedAt: c.updated_at });

  // O cliente chama agora ou agenda ("amanhã às 9h"). Só depois que confirmou no app.
  r.post('/calls', ({ body, user }) => {
    const p = db.prepare('SELECT * FROM providers WHERE user_id = ?').get(String(body.providerId || ''));
    if (!p) fail(404, 'Prestador não encontrado.');
    if (p.user_id === user.id) fail(400, 'Você não pode chamar a si mesmo.');
    exigirParceiroDeTeste(db, p.user_id);
    const when = str(body.when, 'o horário', { optional: true, max: 60 }) || null;
    if (!when && !p.available) fail(409, 'Esse prestador não está disponível agora. Você pode agendar.');
    // Corrida: onde o passageiro está (embarque) e para onde vai (destino).
    const embarque = pontoValido(body.embarque);
    const destinoPt = pontoValido(body.destinoPt);
    const destino = str(body.destino, 'o destino', { optional: true, max: 200 }) || null;
    // Motorista em outra corrida: só pega esta se a atual termina perto do embarque (próxima corrida).
    let px = null;
    if (!when && TRANSPORT.includes(p.service) && corridasAbertas(p.user_id).length) {
      px = proximaPara(p, embarque);
      if (!px) fail(409, 'Esse motorista está em outra corrida, longe daqui. Escolha outro motorista.', 'motorista_ocupado');
    }
    const id = newId('ch');
    const t = now();
    const problem = str(body.problem, 'o que você precisa', { optional: true, max: 500 }) || '';
    semContato(problem); // telefone e link ficam fora do chamado: a conversa é pelo Realyz
    // Serviço com visita (não é transporte): o cliente paga a taxa de visita agora e ela fica retida.
    // Cliente fiel (já fez serviço com ele pelo Realyz): paga o preço de fiel que o prestador escolheu.
    const pv = precoVisita(p, user.id);
    const fee = !TRANSPORT.includes(p.service) ? pv.cobra : 0;
    tx(db, () => {
      let fromGift = 0;
      if (fee) {
        fromGift = wallet.pay(user.id, fee, 'Serviços', `Taxa de visita retida (${p.service})`, id).fromGift;
        wallet.move('realys', 'saldo', fee, 'Visitas retidas', `Taxa de visita retida do chamado ${id}`, id);
      }
      db.prepare('INSERT INTO service_calls (id, client_id, provider_id, service, address, when_text, status, created_at, updated_at, visit_fee, visit_from_gift, visit_state, problem, visit_fee_cheia, fiel) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
        id, user.id, p.user_id, p.service, str(body.address, 'o endereço', { optional: true, max: 200 }), when, 'Solicitado', t, t, fee, fromGift, fee ? 'retida' : null, problem, fee ? pv.cheia : null, fee && pv.fiel ? 1 : 0
      );
      if (TRANSPORT.includes(p.service)) {
        db.prepare('UPDATE service_calls SET embarque_lat = ?, embarque_lng = ?, destino = ?, destino_lat = ?, destino_lng = ?, proxima = ?, proxima_eta = ? WHERE id = ?').run(
          embarque ? embarque.lat : null, embarque ? embarque.lng : null, destino, destinoPt ? destinoPt.lat : null, destinoPt ? destinoPt.lng : null, px ? 1 : 0, px ? px.etaMin : null, id
        );
      }
      // Desconto da rede na visita: conta no limite do mês de quem recebeu (volta se a visita for devolvida).
      if (fee && pv.rede && pv.rede.cents) {
        db.prepare('UPDATE service_calls SET desconto_rede = ? WHERE id = ?').run(pv.rede.cents, id);
        rede.registrar(pv.rede.m, id, 'visita', pv.rede.cents, t);
      }
    });
    const call = callView(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(id));
    hub.send(p.user_id, 'call', call);
    return call;
  }, { status: 201 });

  // Taxa de visita retida volta para o cliente, no mesmo bolso de onde saiu (recusou, cancelou ou não apareceu).
  const devolverVisita = (c, motivo) => {
    if (c.visit_state !== 'retida' || !c.visit_fee) return;
    wallet.move('realys', 'saldo', -c.visit_fee, 'Visitas retidas', `${motivo} (chamado ${c.id})`, c.id);
    wallet.move(c.client_id, 'presente', c.visit_from_gift || 0, 'Estorno', `Taxa de visita devolvida: ${motivo}`, c.id);
    wallet.move(c.client_id, 'saldo', c.visit_fee - (c.visit_from_gift || 0), 'Estorno', `Taxa de visita devolvida: ${motivo}`, c.id);
    db.prepare("UPDATE service_calls SET visit_state = 'devolvida' WHERE id = ?").run(c.id);
    rede.estornar(c.id, 'visita');
  };

  // O cliente confirma que a visita aconteceu: o Realyz fica com a parte dele e o resto vai para o prestador.
  r.post('/calls/:id/confirmar-visita', ({ params, user }) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ? AND client_id = ?').get(params.id, user.id);
    if (!c) fail(404, 'Chamado não encontrado.');
    if (c.visit_state !== 'retida') fail(409, 'Essa visita não tem taxa retida para liberar.');
    if (!['Aceito', 'A caminho', 'Chegou', 'Concluído'].includes(c.status)) fail(409, 'O prestador ainda não aceitou essa visita.');
    // A taxa do Realyz é sobre o preço cheio da visita, mesmo quando o cliente fiel pagou menos
    // (o desconto é do prestador). Nunca passa do que o cliente pagou.
    const cut = Math.min(c.visit_fee, Math.round(((c.visit_fee_cheia || c.visit_fee) * cfg.visitFeePct) / 100));
    tx(db, () => {
      wallet.move('realys', 'saldo', -(c.visit_fee - cut), 'Visitas retidas', `Visita confirmada (chamado ${c.id})`, c.id);
      wallet.move(c.provider_id, 'saldo', c.visit_fee - cut, 'Serviços', `Taxa de visita de ${user.name}`, c.id);
      if (cut) fiscal.registrar({ origem: 'taxa_visita', ref: c.id, tomadorId: c.provider_id, valorCents: cut });
      db.prepare("UPDATE service_calls SET visit_state = 'liberada', updated_at = ? WHERE id = ?").run(now(), c.id);
    });
    hub.send(c.provider_id, 'payment', { callId: c.id, amount: toReais(c.visit_fee - cut), from: user.name });
    return callView(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(c.id));
  });

  // O prestador aceitou e não foi: a taxa volta e o chamado é cancelado.
  r.post('/calls/:id/nao-compareceu', ({ params, user }) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ? AND client_id = ?').get(params.id, user.id);
    if (!c) fail(404, 'Chamado não encontrado.');
    if (!['Aceito', 'A caminho'].includes(c.status)) fail(409, 'Só dá para avisar que o prestador não veio depois que ele aceitou.');
    tx(db, () => {
      devolverVisita(c, 'o prestador não compareceu');
      db.prepare("UPDATE service_calls SET status = 'Cancelado', updated_at = ? WHERE id = ?").run(now(), c.id);
    });
    const call = callView(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(c.id));
    hub.send(c.provider_id, 'call', call);
    return call;
  });

  r.get('/calls', ({ user }) => {
    // Relatório sem resposta do cliente no prazo: o serviço se conclui sozinho (o prestador não fica travado).
    relatorio.vencidos(user.id).forEach((id) => concluir(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(id), { auto: true }));
    return db.prepare('SELECT * FROM service_calls WHERE client_id = ? OR provider_id = ? ORDER BY created_at DESC LIMIT 50').all(user.id, user.id).map(callView);
  });

  // Prestador aceita, sai, chega, conclui ou recusa. Cliente pode cancelar antes de concluir.
  r.patch('/calls/:id', ({ params, body, user }) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ?').get(params.id);
    if (!c || (c.client_id !== user.id && c.provider_id !== user.id)) fail(404, 'Chamado não encontrado.');
    if (!CALL_STATUS.includes(body.status)) fail(400, 'Status inválido.');
    if (['Concluído', 'Recusado', 'Cancelado'].includes(c.status)) fail(409, `Este chamado já está ${c.status.toLowerCase()}.`);
    if (c.client_id === user.id && body.status !== 'Cancelado') fail(403, 'Só o prestador muda esse status.');
    // Serviço na casa do cliente (não é transporte): finaliza pelo relatório aprovado e o QR Code do cliente.
    if (body.status === 'Concluído' && !TRANSPORT.includes(c.service)) fail(409, 'Para finalizar, envie o relatório do serviço. O cliente aprova e você lê o QR Code dele.', 'relatorio_obrigatorio');
    // Verificação facial: o prestador confirma o rosto para aceitar e para finalizar cada serviço.
    // Taxa do Realyz de um serviço para órgão público em aberto: não aceita chamados novos até pagar.
    if (c.provider_id === user.id && c.status === 'Solicitado' && body.status === 'Aceito' && taxaPublicaEmAberto(db, user.id)) fail(402, 'Você tem a taxa do Realyz de um serviço para órgão público em aberto. Pague em Licitações › Meus para voltar a aceitar chamados.', 'taxa_pendente');
    if (c.provider_id === user.id && c.status === 'Solicitado' && body.status === 'Aceito') biometria.consume(user.id, 'aceite', c.id);
    if (c.provider_id === user.id && body.status === 'Concluído') biometria.consume(user.id, 'finalizacao', c.id);
    tx(db, () => {
      if (['Recusado', 'Cancelado'].includes(body.status)) devolverVisita(c, body.status === 'Recusado' ? 'o prestador recusou' : 'chamado cancelado');
      db.prepare('UPDATE service_calls SET status = ?, updated_at = ? WHERE id = ?').run(body.status, now(), c.id);
      if (c.provider_id === user.id) {
        // Recusas seguidas: a partir da 2ª, cada recusa desce um degrau na busca. Aceitar quebra a
        // sequência; cada serviço concluído sobe um degrau (a volta é aos poucos). Cancelado pelo
        // cliente e "agenda cheia · sugerir outro dia" não contam.
        if (body.status === 'Recusado') {
          const pr = db.prepare('SELECT recusas_seguidas FROM providers WHERE user_id = ?').get(user.id);
          const seq = ((pr && pr.recusas_seguidas) || 0) + 1;
          db.prepare(`UPDATE providers SET recusas_seguidas = ?${seq >= 2 ? ', degraus = degraus + 1' : ''} WHERE user_id = ?`).run(seq, user.id);
        } else if (body.status === 'Aceito') db.prepare('UPDATE providers SET recusas_seguidas = 0 WHERE user_id = ?').run(user.id);
        else if (body.status === 'Concluído') db.prepare('UPDATE providers SET recusas_seguidas = 0, degraus = MAX(0, degraus - 1) WHERE user_id = ?').run(user.id);
      }
    });
    const call = callView(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(c.id));
    hub.send(user.id === c.client_id ? c.provider_id : c.client_id, 'call', call);
    return call;
  });

  // Pagar o serviço pelo Realyz: sai do cliente (presentes primeiro) e entra no saldo do prestador.
  r.post('/calls/:id/pay', ({ params, body, user }) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ? AND client_id = ?').get(params.id, user.id);
    if (!c) fail(404, 'Chamado não encontrado.');
    if (['Recusado', 'Cancelado'].includes(c.status)) fail(409, 'Esse chamado foi cancelado.');
    const amount = money(body.amount, 'pagamento', { min: 1, max: 50000 });
    const provider = userById(c.provider_id);
    // Corrida e entrega: o Realyz fica com a parte dele (18%). Nos outros serviços o valor combinado vai inteiro ao prestador
    // (o Realyz já recebeu pela taxa de visita).
    // Motoboy ou motorista Pioneiro: taxa menor (src/taxaPioneiro.js).
    const pctPioneiro = TRANSPORT.includes(c.service) && taxaPioneiro ? taxaPioneiro.pct(c.provider_id, cfg.rideFeePct, { tipo: 'corrida' }) : null;
    const ridePct = pctPioneiro == null ? cfg.rideFeePct : Math.min(pctPioneiro, cfg.rideFeePct);
    const fee = TRANSPORT.includes(c.service) ? Math.round((amount * ridePct) / 100) : 0;
    // Rede de Parceiros: 10% a menos para o cliente parceiro, já no valor (corrida, entrega ou serviço).
    // Sai da parte do prestador; a taxa do Realyz é sobre o valor cheio.
    const dr = rede.calcular({ compradorId: user.id, vendedorNaRede: rede.prestador(provider.id).vale, vendedorUserId: provider.id, valorCents: amount });
    const desc = Math.min(dr.cents, amount - fee);
    const paid = tx(db, () => {
      const r2 = wallet.pay(user.id, amount - desc, 'Serviços', `${c.service} com ${publicName(provider.name)}${desc ? ' · desconto Parceiro Realyz' : ''}`, c.id);
      wallet.move(provider.id, 'saldo', amount - fee - desc, 'Serviços', `Serviço para ${user.name}${desc ? ' · desconto Parceiro Realyz' : ''}`, c.id);
      if (desc) {
        rede.registrar(dr.m, c.id, 'pagamento', desc);
        db.prepare('UPDATE service_calls SET desconto_rede = desconto_rede + ? WHERE id = ?').run(desc, c.id);
      }
      if (fee) {
        wallet.move('realys', 'saldo', fee, 'Comissão', `Comissão da corrida ${c.id}`, c.id);
        fiscal.registrar({ origem: 'comissao_corrida', ref: c.id, tomadorId: provider.id, valorCents: fee });
        db.prepare('UPDATE service_calls SET ride_fee = ride_fee + ? WHERE id = ?').run(fee, c.id);
      }
      return r2;
    });
    hub.send(provider.id, 'payment', { callId: c.id, amount: toReais(amount - fee - desc), from: user.name });
    return { amount: toReais(amount), descontoParceiro: toReais(desc), pago: toReais(amount - desc), fee: toReais(fee), fromGift: toReais(paid.fromGift), fromWallet: toReais(paid.fromWallet) };
  });

  // Rede de Parceiros (prestador): entra ou sai. Ao entrar, aceita a regra. Mostra se está valendo
  // (plano pago e ativo) e quanto ainda recebe de desconto no mês.
  r.get('/providers/me/rede', ({ user }) => {
    const st = rede.prestador(user.id);
    const m = rede.membro(user.id);
    const pr = db.prepare('SELECT degraus, recusas_seguidas FROM providers WHERE user_id = ?').get(user.id) || {};
    return { ...st, pct: REDE.pct, restanteCents: rede.restante(m), limiteCents: m ? m.limite : REDE.limitePrestador, degraus: pr.degraus || 0, recusasSeguidas: pr.recusas_seguidas || 0 };
  });
  r.put('/providers/me/rede', ({ body, user }) => {
    const p = db.prepare('SELECT rede_parceiros FROM providers WHERE user_id = ?').get(user.id);
    if (!p) fail(404, 'Faça primeiro o cadastro de prestador.');
    const ligar = !!body.ligar;
    if (ligar && !p.rede_parceiros && body.aceiteRegra !== true) fail(400, 'Para entrar na Rede de Parceiros, aceite a regra.');
    db.prepare(`UPDATE providers SET rede_parceiros = ?${ligar && !p.rede_parceiros ? ', rede_aceite_at = ?' : ''} WHERE user_id = ?`).run(...(ligar && !p.rede_parceiros ? [1, now(), user.id] : [ligar ? 1 : 0, user.id]));
    return rede.prestador(user.id);
  });

  // Agenda cheia: em vez de recusar, o prestador sugere outro dia (não conta como recusa). O cliente
  // aceita (o chamado fica agendado para o novo dia e o prestador confirma) ou não (cancela; a visita
  // volta, sem contar contra o prestador).
  r.post('/calls/:id/outro-dia', ({ params, body, user }) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ? AND provider_id = ?').get(params.id, user.id);
    if (!c) fail(404, 'Chamado não encontrado.');
    if (c.status !== 'Solicitado') fail(409, 'Só dá para sugerir outro dia antes de aceitar.');
    const quando = str(body.quando, 'o dia e o horário', { max: 60 });
    db.prepare('UPDATE service_calls SET outro_dia = ?, updated_at = ? WHERE id = ?').run(quando, now(), c.id);
    const call = callView(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(c.id));
    hub.send(c.client_id, 'call', call);
    return call;
  });
  r.post('/calls/:id/outro-dia/resposta', ({ params, body, user }) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ? AND client_id = ?').get(params.id, user.id);
    if (!c) fail(404, 'Chamado não encontrado.');
    if (!c.outro_dia || c.status !== 'Solicitado') fail(409, 'Não há outro dia sugerido para responder.');
    tx(db, () => {
      // Aceitou o dia: o chamado fica agendado para ele e volta para o prestador confirmar (com o rosto, como sempre).
      if (body.aceito) db.prepare('UPDATE service_calls SET when_text = outro_dia, outro_dia = NULL, updated_at = ? WHERE id = ?').run(now(), c.id);
      else {
        devolverVisita(c, 'o outro dia sugerido não serviu');
        db.prepare("UPDATE service_calls SET outro_dia = NULL, status = 'Cancelado', updated_at = ? WHERE id = ?").run(now(), c.id);
      }
    });
    const call = callView(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(c.id));
    hub.send(c.provider_id, 'call', call);
    return call;
  });

  // ── Relatório do serviço e QR Code de finalização (src/relatorioServico.js no app) ──
  // Serviço concluído: fecha o relatório, sobe um degrau do prestador e avisa os dois.
  const concluir = (c, { auto = false } = {}) => {
    const t = now();
    tx(db, () => {
      db.prepare("UPDATE service_calls SET status = 'Concluído', updated_at = ? WHERE id = ?").run(t, c.id);
      db.prepare("UPDATE service_relatorios SET status = 'concluido', token = NULL, auto = ?, concluido_em = ?, aprovado_em = COALESCE(aprovado_em, ?), updated_at = ? WHERE call_id = ?").run(auto ? 1 : 0, t, t, t, c.id);
      db.prepare('UPDATE providers SET recusas_seguidas = 0, degraus = MAX(0, degraus - 1) WHERE user_id = ?').run(c.provider_id);
    });
    const call = callView(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(c.id));
    hub.send(c.client_id, 'call', call);
    hub.send(c.provider_id, 'call', call);
    return call;
  };
  const chamadoDe = (id, user) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ?').get(id);
    if (!c || (c.client_id !== user.id && c.provider_id !== user.id)) fail(404, 'Chamado não encontrado.');
    return c;
  };

  // O prestador manda (ou corrige) o relatório depois de terminar: o que fez, materiais, garantia e fotos.
  r.post('/calls/:id/relatorio', ({ params, body, user }) => {
    const c = chamadoDe(params.id, user);
    if (c.provider_id !== user.id) fail(403, 'Só o prestador envia o relatório.');
    if (TRANSPORT.includes(c.service)) fail(409, 'Corridas e entregas não têm relatório: o cliente avalia no fim.');
    if (!['Aceito', 'A caminho', 'Chegou'].includes(c.status)) fail(409, c.status === 'Concluído' ? 'Esse serviço já foi concluído.' : 'Aceite o chamado antes de enviar o relatório.');
    semContato([body.feito, body.materiais, body.observacoes, body.garantia].filter((x) => typeof x === 'string').join('\n'));
    const rel = relatorio.enviar(c, {
      feito: str(body.feito, 'o que foi feito', { min: 10, max: 2000 }),
      materiais: str(body.materiais, 'os materiais', { optional: true, max: 1000 }) || null,
      observacoes: str(body.observacoes, 'as observações', { optional: true, max: 1000 }) || null,
      garantia: str(body.garantia, 'a garantia', { optional: true, max: 200 }) || null,
      fotos: relatorio.fotosValidas(body.fotos, user.id),
    });
    hub.send(c.client_id, 'relatorio', { callId: c.id, status: rel.status, provider: publicName(user.name) });
    return rel;
  }, { status: 201 });

  // Os dois veem o relatório. O QR (token) só vai para o cliente; para o prestador, só depois que o cliente mandou.
  r.get('/calls/:id/relatorio', ({ params, user }) => {
    const c = chamadoDe(params.id, user);
    if (relatorio.vencidos(user.id).includes(c.id)) concluir(c, { auto: true });
    const rel = relatorio.ver(c.id, user.id === c.client_id ? 'cliente' : 'prestador');
    if (!rel) fail(404, 'Esse serviço ainda não tem relatório.');
    return rel;
  });

  // Cliente pede ajuste: o relatório volta para o prestador com o que faltou.
  r.post('/calls/:id/relatorio/ajuste', ({ params, body, user }) => {
    const c = chamadoDe(params.id, user);
    if (c.client_id !== user.id) fail(403, 'Só o cliente pede ajuste.');
    const rel = relatorio.ajuste(c, str(body.motivo, 'o que faltou', { min: 5, max: 500 }));
    hub.send(c.provider_id, 'relatorio', { callId: c.id, status: rel.status, motivo: rel.ajuste });
    return rel;
  });

  // Cliente aprova: gera o QR Code (uso único, só para esse prestador, vale 24 h). Vencido, aprova de novo e sai outro.
  r.post('/calls/:id/relatorio/aprovar', ({ params, user }) => {
    const c = chamadoDe(params.id, user);
    if (c.client_id !== user.id) fail(403, 'Só o cliente aprova o relatório.');
    const rel = relatorio.aprovar(c);
    hub.send(c.provider_id, 'relatorio', { callId: c.id, status: rel.status });
    return rel;
  });

  // Cliente longe de casa: manda o QR para o prestador pela conversa. Na mensagem vem o botão
  // "Concluir serviço", que só funciona na conta do prestador desse chamado.
  r.post('/calls/:id/relatorio/enviar-qr', ({ params, user }) => {
    const c = chamadoDe(params.id, user);
    if (c.client_id !== user.id) fail(403, 'Só o cliente manda o QR Code.');
    const rel = relatorio.enviarAoPrestador(c);
    const msg = relatorio.mensagem(c, rel.token);
    hub.send(c.provider_id, 'message', { ...msg, fromName: user.name });
    hub.send(c.provider_id, 'relatorio', { callId: c.id, status: rel.status, distancia: true });
    return rel;
  });

  // O prestador conclui: lendo o QR na tela do cliente ou tocando no botão da mensagem. Confirma o rosto.
  r.post('/calls/:id/concluir', ({ params, body, user }) => {
    const c = chamadoDe(params.id, user);
    if (c.provider_id !== user.id) fail(403, 'Esse QR Code é de outro prestador.');
    if (c.status === 'Concluído') fail(409, 'Esse serviço já foi concluído.');
    relatorio.conferirToken(c.id, String(body.token || ''));
    biometria.consume(user.id, 'finalizacao', c.id);
    return concluir(c);
  });

  // Nota de serviço: o prestador registra a NFS-e de um serviço concluído pelo Realyz.
  // Ganha selo, 1 h no topo da lista de próximos e o desconto nas lojas parceiras por 90 dias.
  r.post('/calls/:id/nota', ({ params, body, user }) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ? AND provider_id = ?').get(params.id, user.id);
    if (!c) fail(404, 'Chamado não encontrado.');
    if (c.status !== 'Concluído') fail(409, 'Registre a nota depois de concluir o serviço.');
    // Só serviço que passou pelo Realyz: visita paga e liberada, ou pagamento do serviço pelo app.
    const pago = c.visit_state === 'liberada' || db.prepare("SELECT 1 FROM ledger WHERE user_id = ? AND ref = ? AND amount > 0 LIMIT 1").get(user.id, c.id);
    if (!pago) fail(409, 'A nota dá bônus só em serviço pago pelo Realyz.');
    if (notaDe(c.id)) fail(409, 'Esse serviço já tem nota registrada.');
    const u = db.prepare('SELECT doc FROM users WHERE id = ?').get(user.id);
    const docs = [u && u.doc, ...db.prepare("SELECT cnpj FROM perfis_trabalho WHERE owner_id = ? AND status = 'ativo'").all(user.id).map((x) => x.cnpj)];
    const n = validarNota(body.chave, { docs, desde: c.created_at });
    if (!n) fail(400, 'Digite a chave de acesso da NFS-e (50 posições) ou o número da nota.');
    if (n.erro) fail(400, n.erro);
    if (db.prepare('SELECT 1 FROM service_notas WHERE provider_id = ? AND chave = ?').get(user.id, n.chave)) fail(409, 'Essa nota já foi usada em outro serviço.');
    return gravarNota(c, user.id, n.chave, n.tipo);
  }, { status: 201 });

  // Grava a nota do serviço e dá o bônus (selo, 1 h no topo da lista, desconto nas lojas parceiras).
  function gravarNota(c, userId, chave, tipo, extra = {}) {
    const t = now();
    tx(db, () => {
      db.prepare('INSERT INTO service_notas (id, call_id, provider_id, chave, tipo, created_at) VALUES (?,?,?,?,?,?)').run(newId('nt'), c.id, userId, chave, tipo, t);
      const p = db.prepare('SELECT nota_boost_until FROM providers WHERE user_id = ?').get(userId);
      const desde = p && p.nota_boost_until > t ? p.nota_boost_until : t;
      db.prepare('UPDATE providers SET nota_boost_until = ? WHERE user_id = ?').run(desde + NOTA.boostMs, userId);
    });
    const p = db.prepare('SELECT nota_boost_until FROM providers WHERE user_id = ?').get(userId);
    return { ...extra, call: callView(db.prepare('SELECT * FROM service_calls WHERE id = ?').get(c.id)), boostAte: p ? p.nota_boost_until : null, desconto: notaServico.situacao(userId) };
  }

  // Nota automática: o Realyz emite a NFS-e no CNPJ do MEI do prestador (procuração 00233 + certificado do
  // Realyz). Configuração (CNPJ, código do serviço, procuração) e emissão no serviço concluído.
  r.get('/me/nota-automatica', ({ user }) => notaPrestador.view(user.id));
  r.put('/me/nota-automatica', ({ user, body }) => notaPrestador.salvar(user, body));
  r.post('/calls/:id/emitir-nota', async ({ params, body, user }) => {
    const c = db.prepare('SELECT * FROM service_calls WHERE id = ? AND provider_id = ?').get(params.id, user.id);
    if (!c) fail(404, 'Chamado não encontrado.');
    if (c.status !== 'Concluído') fail(409, 'Emita a nota depois de concluir o serviço.');
    if (notaDe(c.id)) fail(409, 'Esse serviço já tem nota registrada.');
    const r2 = await notaPrestador.emitir(c, user, body);
    return gravarNota(c, user.id, r2.chave, 'nacional', { emitida: r2 });
  }, { status: 201 });

  // Situação do desconto do prestador nas lojas parceiras (quanto ainda pode usar no mês).
  r.get('/me/desconto-prestador', ({ user }) => {
    const s = notaServico.situacao(user.id);
    return { ...s, usadoMes: toReais(s.usadoMesCents), limiteMes: toReais(s.limiteMesCents), restante: toReais(s.restanteCents) };
  });

  // ── Avaliações: depois de pedido entregue ou serviço concluído ──
  r.post('/ratings', ({ body, user }) => {
    const kind = body.targetKind === 'call' ? 'call' : 'order';
    const id = String(body.targetId || '');
    const stars = int(body.stars, 'nota', { min: 1, max: 5 });
    if (kind === 'order') {
      const o = db.prepare('SELECT * FROM orders WHERE id = ? AND buyer_id = ?').get(id, user.id);
      if (!o) fail(404, 'Pedido não encontrado.');
      if (o.status !== 'Entregue') fail(409, 'Você poderá avaliar quando o pedido for entregue.');
    } else {
      const c = db.prepare('SELECT * FROM service_calls WHERE id = ? AND client_id = ?').get(id, user.id);
      if (!c) fail(404, 'Chamado não encontrado.');
      if (c.status !== 'Concluído') fail(409, 'Você poderá avaliar quando o serviço for concluído.');
    }
    tx(db, () => {
      db.prepare('INSERT INTO ratings (id, from_id, target_kind, target_id, stars, comment, created_at) VALUES (?,?,?,?,?,?,?)').run(newId('av'), user.id, kind, id, stars, str(body.comment, 'o comentário', { optional: true, max: 500 }), now());
      if (kind === 'call') {
        const c = db.prepare('SELECT provider_id FROM service_calls WHERE id = ?').get(id);
        const p = db.prepare('SELECT rating, rating_count FROM providers WHERE user_id = ?').get(c.provider_id);
        // O prestador pode ter encerrado o perfil depois do serviço: a nota entra no cadastro guardado.
        const guardado = p ? null : db.prepare('SELECT dados FROM providers_encerrados WHERE user_id = ?').get(c.provider_id);
        const x = p || (guardado && JSON.parse(guardado.dados));
        if (x) {
          const n = x.rating_count + 1;
          const nota = (x.rating * x.rating_count + stars) / n;
          if (p) db.prepare('UPDATE providers SET rating = ?, rating_count = ? WHERE user_id = ?').run(nota, n, c.provider_id);
          else db.prepare('UPDATE providers_encerrados SET dados = ? WHERE user_id = ?').run(JSON.stringify({ ...x, rating: nota, rating_count: n }), c.provider_id);
        }
      }
    });
    return { ok: true };
  }, { status: 201 });
}
