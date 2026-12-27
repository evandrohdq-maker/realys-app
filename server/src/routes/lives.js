// Lives: abrir, encerrar, listar por assunto e presentes ao vivo.
// O vídeo em si passa por um serviço de transmissão (ex.: LiveKit) ligado depois; aqui ficam
// as lives no ar, quem transmite e o dinheiro dos presentes.
import { temAlgum } from '../trabalho.js';
import { exigirParceiroDeTeste } from '../teste.js';
import { fail, newId, now, str, int, toReais } from '../http.js';
import { tx } from '../db.js';
import { moderateText, antiDesvio } from '../moderacaoTexto.js';

// Link da live do console: YouTube (watch?v=, youtu.be/, /live/, /shorts/) ou canal da Twitch.
export function linkDoConsole(link) {
  const t = String(link || '').trim();
  if (!t || t.length > 300) return null;
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
  } catch (e) {
    return null;
  }
  const host = u.hostname.replace(/^(www|m)\./, '');
  const yt = /^[\w-]{11}$/;
  if (host === 'youtu.be') {
    const id = u.pathname.slice(1).split('/')[0];
    return yt.test(id) ? { tipo: 'youtube', id } : null;
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const v = u.searchParams.get('v');
    if (v && yt.test(v)) return { tipo: 'youtube', id: v };
    const m = u.pathname.match(/^\/(?:live|shorts|embed)\/([\w-]{11})/);
    return m ? { tipo: 'youtube', id: m[1] } : null;
  }
  if (host === 'twitch.tv') {
    const canal = u.pathname.split('/')[1] || '';
    return /^[a-zA-Z0-9_]{3,25}$/.test(canal) ? { tipo: 'twitch', id: canal.toLowerCase() } : null;
  }
  return null;
}

// Mesmos presentes do app (src/gifts.js), em centavos.
export const LIVE_GIFTS = { rosa: 100, coracao: 200, aplauso: 500, estrela: 1000, coroa: 5000, foguete: 10000, diamante: 30000, lotus: 50000 };
// Mesmos segmentos do app (src/liveData.js): o "puxar para cima" vai para a próxima live do mesmo segmento.
const CATS = ['gamers', 'artistas', 'compras', 'esportes', 'saude', 'fe', 'cursos', 'faculdades', 'tecnologia', 'agro', 'negocios', 'culinaria', 'beleza', 'arte', 'humor', 'podcasts', 'noticias', 'noite', 'comunidade', 'entretenimento'];
// Pausa da tela (live de jogo): 'abrindo' = o streamer está saindo do Realyz e abrindo o jogo (a tela
// inicial do celular não aparece); 'seguranca' = senha, carteira, Pix etc. Fica na memória, como a plateia.
const PAUSE_MOTIVOS = ['abrindo', 'seguranca'];
const HOSTS = ['usuario', 'empresa', 'artista', 'prestador', 'fornecedor'];

export default function livesRoutes(r, { db, cfg, wallet, hub, fiscal, gravador }) {
  const paused = new Map(); // liveId -> motivo
  const view = (l) => ({ paused: paused.get(l.id) || null, id: l.id, hostId: l.host_id, hostType: l.host_type, host: l.host_name, cat: l.cat, segmento: l.segmento || null, title: l.title, source: l.source || 'camera', embed: l.embed ? JSON.parse(l.embed) : null, status: l.status, giftsTotal: toReais(l.gifts_total), startedAt: l.started_at, endedAt: l.ended_at, viewers: viewersOf(l.id) });
  // Entrou ou saiu live do ar: quem está com o Realyz aberto atualiza a lista na hora.
  const mudouLista = () => hub && hub.todos && hub.todos('lives', { at: now() });
  const watching = new Map(); // liveId -> Map<userId, lastSeen>
  // Feed ao vivo (comentários, presentes e curtidas) de cada live, na memória: o streamer lê pelo
  // GET /lives/:id/feed, inclusive com o Realyz minimizado e o jogo aberto (a telinha por cima do jogo).
  // Guarda só os últimos 200 itens de cada live; ao encerrar, some.
  const feeds = new Map(); // liveId -> { seq, items, likes }
  const feedOf = (id) => {
    if (!feeds.has(id)) feeds.set(id, { seq: 0, items: [], likes: 0 });
    return feeds.get(id);
  };
  const pushFeed = (id, item) => {
    const f = feedOf(id);
    f.seq += 1;
    f.items.push({ ...item, seq: f.seq, at: now() });
    if (f.items.length > 200) f.items.splice(0, f.items.length - 200);
    return f.seq;
  };
  const lastComment = new Map(); // userId -> quando comentou (no máximo 1 comentário por segundo)
  const marcarAssistindo = (l, userId) => {
    if (l.status !== 'ao_vivo' || userId === l.host_id) return;
    if (!watching.has(l.id)) watching.set(l.id, new Map());
    const m = watching.get(l.id);
    m.set(userId, now());
  };
  const viewersOf = (id) => {
    const m = watching.get(id);
    if (!m) return 0;
    const t = now();
    for (const [u, seen] of m) if (t - seen > 60000) m.delete(u);
    return m.size;
  };

  // Sinal de vida de quem transmite: o app manda a cada 30 s enquanto a imagem está saindo.
  // Fechou a aba/o app sem encerrar: depois de 90 s sem sinal, a live sai do ar sozinha (antes ficava
  // "ao vivo" para sempre, e quem entrava via só "a imagem ainda não chegou").
  // Vale para toda live: a que travou antes de a imagem sair (nunca mandou sinal) também cai, com
  // folga de 3 min desde que abriu. Ao religar o servidor, as lives abertas ganham 90 s para voltar
  // a mandar sinal; sem isso, ficavam "ao vivo" para sempre (live fantasma com 0 assistindo).
  const pings = new Map(); // liveId -> último sinal
  const SEM_SINAL_MS = 90000;
  const FOLGA_INICIO_MS = 90000;
  // Live de jogo pela tela do celular: o streamer sai do Realyz e o jogo leva de 30 s a 1 min para
  // abrir. Nesse tempo o celular pode atrasar o sinal; a live espera até 3 min antes de cair.
  const SEM_SINAL_TELA_MS = 180000;
  {
    const t = now();
    for (const l of db.prepare(`SELECT id FROM lives WHERE status = 'ao_vivo'`).all()) pings.set(l.id, t);
  }
  const encerrarParadas = () => {
    const t = now();
    for (const [id, last] of pings) {
      if (t - last <= SEM_SINAL_MS) continue;
      const l = db.prepare(`SELECT * FROM lives WHERE id = ? AND status = 'ao_vivo'`).get(id);
      if (!l) {
        pings.delete(id);
        continue;
      }
      if ((l.source === 'tela' || paused.get(id) === 'abrindo') && t - last <= SEM_SINAL_TELA_MS) continue;
      pings.delete(id);
      db.prepare(`UPDATE lives SET status = 'encerrada', ended_at = ? WHERE id = ?`).run(t, id);
      if (gravador) gravador.parar(id);
      watching.delete(id);
      paused.delete(id);
      feeds.delete(id);
      mudouLista();
    }
  };
  const varredura = setInterval(encerrarParadas, 30000);
  if (varredura.unref) varredura.unref();
  r.post('/lives/:id/ping', ({ params, user }) => {
    const l = db.prepare(`SELECT * FROM lives WHERE id = ? AND host_id = ?`).get(params.id, user.id);
    if (!l) fail(404, 'Transmissão não encontrada.');
    if (l.status !== 'ao_vivo') return { status: l.status };
    pings.set(l.id, now());
    return { status: l.status };
  });

  r.get('/lives', ({ query }) => {
    encerrarParadas();
    const rows = query.cat
      ? db.prepare(`SELECT * FROM lives WHERE status = 'ao_vivo' AND cat = ? ORDER BY started_at DESC`).all(query.cat)
      : db.prepare(`SELECT * FROM lives WHERE status = 'ao_vivo' ORDER BY started_at DESC`).all();
    return rows.map(view);
  }, { auth: false });

  r.post('/lives', ({ body, user }) => {
    const hostType = HOSTS.includes(body.hostType) ? body.hostType : 'usuario';
    const roles = JSON.parse(user.roles);
    if (hostType === 'empresa' && !roles.includes('empresa')) fail(403, 'Só contas de empresa transmitem como empresa.');
    if (hostType === 'prestador' && !roles.includes('prestador')) fail(403, 'Cadastre-se como prestador para transmitir como prestador.');
    const cat = CATS.includes(body.cat) ? body.cat : 'comunidade';
    // Uma live por vez: abrir outra encerra a anterior.
    db.prepare(`UPDATE lives SET status = 'encerrada', ended_at = ? WHERE host_id = ? AND status = 'ao_vivo'`).run(now(), user.id);
    const company = hostType === 'empresa' ? db.prepare('SELECT name FROM companies WHERE owner_id = ?').get(user.id) : null;
    const id = newId('lv');
    // Fonte do vídeo: câmera ou tela do celular (jogos).
    // estudio = Realyz Estúdio (OBS no computador, configurado pelo nosso instalador).
    const source = ['tela', 'estudio', 'console'].includes(body.source) ? body.source : 'camera';
    // Console (PlayStation/Xbox): a pessoa transmite do console para o YouTube ou a Twitch e cola o link;
    // o Realyz mostra o player oficial e os comentários, reações e presentes ficam aqui.
    let embed = null;
    if (source === 'console') {
      embed = linkDoConsole(body.link);
      if (!embed) fail(400, 'Cole o link da sua live no YouTube ou na Twitch (ex.: youtube.com/live/… ou twitch.tv/seu_canal).', 'link');
    }
    // Segmento escrito por quem transmite (curto e moderado).
    const segmento = str(body.segmento, 'o segmento', { optional: true, max: 40 }) || null;
    if (segmento) {
      const m = moderateText(segmento, 'publico');
      if (!m.ok) fail(422, m.why, m.kind);
    }
    db.prepare('INSERT INTO lives (id, host_id, host_type, host_name, cat, title, source, status, started_at, segmento, embed) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(
      id, user.id, hostType, company ? company.name : user.name, cat, str(body.title, 'o título', { max: 120 }), source, 'ao_vivo', now(), segmento, embed ? JSON.stringify(embed) : null
    );
    // Relógio do sinal começa ao abrir (com folga para câmera/permissões); se nunca pingar, cai sozinha.
    pings.set(id, now() + FOLGA_INICIO_MS);
    const live = view(db.prepare('SELECT * FROM lives WHERE id = ?').get(id));
    mudouLista();
    // Avisa na hora quem favoritou este streamer e ligou o sininho.
    for (const f of db.prepare('SELECT user_id FROM streamer_favs WHERE host_id = ? AND notify = 1 AND user_id != ?').all(user.id, user.id)) hub.send(f.user_id, 'live-favorito', { ...live, hostName: live.host });
    return live;
  }, { status: 201 });

  // ---------- Streamers favoritos ----------
  // Favoritar (coração) e receber aviso (sininho) são separados: notify diz se quer o aviso.
  const hostOf = (id) => {
    const h = db.prepare(`SELECT id FROM users WHERE id = ? AND kind != 'sistema'`).get(String(id || '').slice(0, 64));
    if (!h) fail(404, 'Streamer não encontrado.');
    return h.id;
  };
  r.put('/streamers/:id/favorito', ({ params, body, user }) => {
    const hostId = hostOf(params.id);
    if (hostId === user.id) fail(400, 'Você não pode favoritar você mesmo.');
    const notify = body && body.notify ? 1 : 0;
    db.prepare('INSERT INTO streamer_favs (user_id, host_id, notify, created_at) VALUES (?,?,?,?) ON CONFLICT(user_id, host_id) DO UPDATE SET notify = excluded.notify').run(user.id, hostId, notify, now());
    return { hostId, favorito: true, notify: !!notify };
  });
  r.delete('/streamers/:id/favorito', ({ params, user }) => {
    db.prepare('DELETE FROM streamer_favs WHERE user_id = ? AND host_id = ?').run(user.id, String(params.id || '').slice(0, 64));
    return { hostId: params.id, favorito: false, notify: false };
  });
  // Meus streamers favoritos, com quem está ao vivo agora.
  r.get('/streamers/favoritos', ({ user }) =>
    db.prepare(`SELECT f.host_id, f.notify, u.name, (SELECT id FROM lives l WHERE l.host_id = f.host_id AND l.status = 'ao_vivo' LIMIT 1) AS live_id FROM streamer_favs f JOIN users u ON u.id = f.host_id WHERE f.user_id = ? ORDER BY f.created_at DESC`)
      .all(user.id)
      .map((f) => ({ hostId: f.host_id, name: f.name, notify: !!f.notify, liveId: f.live_id || null })));
  // Para o streamer: quantas pessoas favoritaram e quantas recebem o aviso.
  r.get('/streamers/me/fas', ({ user }) => {
    const c = db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(notify), 0) AS avisos FROM streamer_favs WHERE host_id = ?').get(user.id);
    return { favoritaram: c.total, recebemAviso: c.avisos };
  });

  r.get('/lives/:id', ({ params, user }) => {
    const l = db.prepare('SELECT * FROM lives WHERE id = ?').get(params.id);
    if (!l) fail(404, 'Transmissão não encontrada.');
    // Quem abre a live conta como espectador (o app chama de novo a cada ~30 s enquanto assiste).
    marcarAssistindo(l, user.id);
    return view(l);
  });

  // Feed ao vivo: quem assiste chama a cada ~3 s (e conta como espectador); quem transmite também, para a
  // telinha por cima do jogo mostrar quantos assistem, os comentários correndo, presentes e curtidas.
  r.get('/lives/:id/feed', ({ params, query, user }) => {
    const l = db.prepare('SELECT * FROM lives WHERE id = ?').get(params.id);
    if (!l) fail(404, 'Transmissão não encontrada.');
    marcarAssistindo(l, user.id);
    const f = feedOf(l.id);
    const since = Math.max(0, parseInt(query.since, 10) || 0);
    // Primeira leitura (since=0): só os últimos 20, para não despejar a live inteira.
    const items = since ? f.items.filter((i) => i.seq > since) : f.items.slice(-20);
    return { status: l.status, viewers: viewersOf(l.id), likes: f.likes, paused: paused.get(l.id) || null, giftsTotal: toReais(l.gifts_total), seq: f.seq, items };
  });

  // Comentário na live: chega para todos que estão assistindo e para o streamer.
  r.post('/lives/:id/comments', ({ params, body, user }) => {
    const l = db.prepare('SELECT * FROM lives WHERE id = ?').get(params.id);
    if (!l || l.status !== 'ao_vivo') fail(404, 'Essa transmissão já terminou.');
    const text = str(body.text, 'o comentário', { max: 200 });
    if (!text || !text.trim()) fail(400, 'Escreva o comentário.');
    const m = moderateText(text, 'publico');
    if (!m.ok) fail(400, m.why, 'moderacao');
    const d = antiDesvio(text);
    if (!d.ok) fail(400, d.why, 'desvio');
    const t = now();
    if (t - (lastComment.get(user.id) || 0) < 1000) fail(429, 'Calma: um comentário por segundo.');
    lastComment.set(user.id, t);
    marcarAssistindo(l, user.id);
    const seq = pushFeed(l.id, { kind: 'comment', who: user.name, uid: user.id, text: text.trim(), host: user.id === l.host_id });
    return { seq };
  }, { status: 201 });

  // Reações rápidas na live: emoji ou figurinha (lista fixa, igual à do app em src/components/LiveReacoes.js).
  // Quem assiste e o próprio streamer podem mandar; chega para todos e sobe flutuando na tela.
  const REACOES = new Set(['😂', '🔥', '👏', '😮', '😍', '💯', '🙏', '🎉', 'gg', 'hype', 'clutch', 'lol', 'f', 'top']);
  const lastReacao = new Map();
  r.post('/lives/:id/reacoes', ({ params, body, user }) => {
    const l = db.prepare('SELECT * FROM lives WHERE id = ?').get(params.id);
    if (!l || l.status !== 'ao_vivo') fail(404, 'Essa transmissão já terminou.');
    const valor = String((body && body.valor) || '');
    if (!REACOES.has(valor)) fail(400, 'Reação desconhecida.');
    const t = now();
    if (t - (lastReacao.get(user.id) || 0) < 400) return { ok: true };
    lastReacao.set(user.id, t);
    marcarAssistindo(l, user.id);
    const seq = pushFeed(l.id, { kind: 'reacao', who: user.name, uid: user.id, valor, host: user.id === l.host_id });
    return { seq };
  }, { status: 201 });

  // Curtir um comentário (pelo número dele no feed). Uma curtida por pessoa por comentário.
  const curtidasComent = new Map(); // liveId -> Set("seq:uid")
  r.post('/lives/:id/comments/:seq/curtir', ({ params, user }) => {
    const l = db.prepare('SELECT * FROM lives WHERE id = ?').get(params.id);
    if (!l || l.status !== 'ao_vivo') fail(404, 'Essa transmissão já terminou.');
    const alvo = parseInt(params.seq, 10);
    const c = feedOf(l.id).items.find((i) => i.seq === alvo && i.kind === 'comment');
    if (!c) fail(404, 'Comentário não encontrado.');
    if (!curtidasComent.has(l.id)) curtidasComent.set(l.id, new Set());
    const ja = curtidasComent.get(l.id);
    const k = `${alvo}:${user.id}`;
    if (ja.has(k)) return { curtidas: c.curtidas || 0 };
    ja.add(k);
    c.curtidas = (c.curtidas || 0) + 1;
    if (user.id === l.host_id) c.streamerCurtiu = true;
    pushFeed(l.id, { kind: 'curtida_coment', alvo, curtidas: c.curtidas, streamer: user.id === l.host_id, who: user.name, uid: user.id });
    return { curtidas: c.curtidas };
  });

  // Curtidas (coraçõezinhos): quem assiste manda de uma vez quantas tocou (até 50).
  r.post('/lives/:id/likes', ({ params, body, user }) => {
    const l = db.prepare('SELECT * FROM lives WHERE id = ?').get(params.id);
    if (!l || l.status !== 'ao_vivo') fail(404, 'Essa transmissão já terminou.');
    if (l.host_id === user.id) return { likes: feedOf(l.id).likes };
    const n = int(body.n ?? 1, 'curtidas', { min: 1, max: 50 });
    const f = feedOf(l.id);
    f.likes += n;
    marcarAssistindo(l, user.id);
    pushFeed(l.id, { kind: 'like', who: user.name, uid: user.id, n });
    return { likes: f.likes };
  });

  r.post('/lives/:id/end', ({ params, user }) => {
    const l = db.prepare(`SELECT * FROM lives WHERE id = ? AND host_id = ?`).get(params.id, user.id);
    if (!l) fail(404, 'Transmissão não encontrada.');
    db.prepare(`UPDATE lives SET status = 'encerrada', ended_at = ? WHERE id = ?`).run(now(), l.id);
    // Estava gravando para cortes: fecha a gravação (vai para o editor de vídeo).
    if (gravador) gravador.parar(l.id);
    watching.delete(l.id);
    paused.delete(l.id);
    feeds.delete(l.id);
    pings.delete(l.id);
    mudouLista();
    return view(db.prepare('SELECT * FROM lives WHERE id = ?').get(l.id));
  });

  // Quem transmite a tela avisa a pausa (abrindo o jogo / segurança) e quem está assistindo recebe na hora.
  r.post('/lives/:id/pause', ({ params, body, user }) => {
    const l = db.prepare(`SELECT * FROM lives WHERE id = ? AND host_id = ? AND status = 'ao_vivo'`).get(params.id, user.id);
    if (!l) fail(404, 'Transmissão não encontrada.');
    const motivo = body.paused ? (PAUSE_MOTIVOS.includes(body.motivo) ? body.motivo : 'seguranca') : null;
    if (motivo) paused.set(l.id, motivo);
    else paused.delete(l.id);
    viewersOf(l.id);
    for (const u of (watching.get(l.id) || new Map()).keys()) hub.send(u, 'live-pausa', { liveId: l.id, paused: motivo });
    return view(l);
  });

  // Presente na live: sai do saldo de quem assiste (valor + taxa) e vira crédito de live de quem transmite.
  r.post('/lives/:id/gifts', ({ params, body, user }) => {
    const l = db.prepare(`SELECT * FROM lives WHERE id = ?`).get(params.id);
    if (!l || l.status !== 'ao_vivo') fail(404, 'Essa transmissão já terminou.');
    if (l.host_id === user.id) fail(400, 'Você não pode presentear a sua própria transmissão.');
    exigirParceiroDeTeste(db, l.host_id);
    // Live é livre para todos; receber presente (dinheiro) é trabalho: só criador de conteúdo ou artista
    // com o perfil de trabalho com CNPJ.
    const host = db.prepare('SELECT * FROM users WHERE id = ?').get(l.host_id);
    if (!temAlgum(db, host, ['criador', 'artista'], JSON.parse((host && host.roles) || '[]'), cfg)) {
      fail(403, 'Esta pessoa ainda não recebe presentes: para receber, ela precisa do perfil de trabalho de criador de conteúdo com CNPJ.', 'host_sem_cnpj');
    }
    const unit = LIVE_GIFTS[body.gift];
    if (!unit) fail(400, 'Presente inválido.');
    const qty = int(body.qty ?? 1, 'quantidade', { min: 1, max: 100 });
    const value = unit * qty;
    const fee = wallet.giftFee(value);
    const id = newId('lg');
    tx(db, () => {
      // Igual ao app: quem envia paga só o valor; os 10% do Realyz saem do presente.
      wallet.move(user.id, 'saldo', -value, 'Presentes', `Transmissão de ${l.host_name}: ${body.gift}${qty > 1 ? ` x${qty}` : ''}`, id);
      wallet.move(l.host_id, 'live', value - fee, 'Ao vivo', `${user.name} enviou ${body.gift}${qty > 1 ? ` x${qty}` : ''} na live "${l.title}"`, id);
      if (fee) wallet.move('realys', 'saldo', fee, 'Taxa de presente', `Taxa do presente de transmissão ${id}`, id);
      if (fee) fiscal.registrar({ origem: 'taxa_live', ref: id, tomadorId: user.id, valorCents: fee });
      db.prepare('INSERT INTO live_gifts (id, live_id, from_id, host_id, gift, qty, value, fee, created_at) VALUES (?,?,?,?,?,?,?,?,?)').run(id, l.id, user.id, l.host_id, body.gift, qty, value, fee, now());
      db.prepare('UPDATE lives SET gifts_total = gifts_total + ? WHERE id = ?').run(value, l.id);
    });
    pushFeed(l.id, { kind: 'gift', who: user.name, uid: user.id, gift: body.gift, qty, value: toReais(value) });
    hub.send(l.host_id, 'live_gift', { liveId: l.id, from: user.name, gift: body.gift, qty, value: toReais(value) });
    return { id, value: toReais(value), fee: toReais(fee), total: toReais(value), net: toReais(value - fee), wallet: { balance: toReais(wallet.get(user.id).balance) } };
  }, { status: 201 });

  // Últimos presentes de uma live (para mostrar nos comentários).
  r.get('/lives/:id/gifts', ({ params }) =>
    db.prepare('SELECT g.gift, g.qty, g.value, g.created_at AS at, u.name AS "from" FROM live_gifts g JOIN users u ON u.id = g.from_id WHERE g.live_id = ? ORDER BY g.created_at DESC LIMIT 30').all(params.id).map((g) => ({ ...g, value: toReais(g.value) }))
  );
}
