// Monta o servidor: banco, rotas, autenticação, WebSocket.
import { randomBytes } from 'node:crypto';
import credentialRoutes from './routes/credentials.js';
import { makeSaqueLive } from './saqueLive.js';
import segurancaRoutes from './routes/seguranca.js';
import documentosRoutes from './routes/documentos.js';
import fiscalRoutes from './routes/fiscal.js';
import conviteRoutes from './routes/convites.js';
import { makeFiscal } from './fiscal/index.js';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openDb } from './db.js';
import { Router, HttpError, readBody, sendJson, corsHeaders } from './http.js';
import { verifyToken, hashPassword } from './auth.js';
import { makeWallet } from './wallet.js';
import { Hub } from './ws.js';
import { makeLendasVivo } from './lendasVivo.js';
import { iceDe } from './ice.js';
import { makeRpg } from './rpg/jogo.js';
import { makeAmigosJogo } from './amigosJogo.js';
import { newId, now } from './http.js';
import authRoutes from './routes/auth.js';
import walletRoutes from './routes/wallet.js';
import commerceRoutes from './routes/commerce.js';
import promocoesRoutes from './routes/promocoes.js';
import { makePromocoes } from './promocoesSemanais.js';
import socialRoutes from './routes/social.js';
import profissoesRoutes from './routes/profissoes.js';
import turbinarRoutes from './routes/turbinar.js';
import servicesRoutes from './routes/services.js';
import internetRoutes from './routes/internet.js';
import eventosRoutes from './routes/eventos.js';
import musicasRoutes from './routes/musicas.js';
import cursosRoutes from './routes/cursos.js';
import { makeCursos } from './cursos.js';
import livesRoutes from './routes/lives.js';
import transporteRoutes from './routes/transporte.js';
import hospedagemRoutes from './routes/hospedagem.js';
import equipeRoutes, { makeEquipe } from './routes/equipe.js';
import mediaRoutes from './routes/media.js';
import adminRoutes from './routes/admin.js';
import crescimentoRoutes, { makeCrescimento } from './crescimento.js';
import vitrineRoutes from './routes/vitrine.js';
import { exigirBiometria, exigirPrazoBiometria } from './bioGate.js';
import { exigirComprasLiberadas, MSG_COMPRAS_BLOQUEADAS } from './comprasGate.js';
import { protegerDinheiroDeTeste, rodarComoTeste } from './teste.js';
import biometriaRoutes from './routes/biometria.js';
import videoRoutes from './routes/video.js';
import { makeCipher, parseKeys } from './crypto.js';
import { makeMatcher } from './biometria/matcher.js';
import { makeBiometria } from './biometria/service.js';
import { makeMaintenance } from './maintenance.js';
import { makeMeiValores } from './meiValores.js';
import { makePix } from './pagamentos/pix.js';
import { makeGetnet } from './pagamentos/getnet.js';
import { makeIA } from './ia/index.js';
import { makeAtendente } from './ia/atendente.js';
import iaRoutes from './routes/ia.js';
import planosRoutes from './routes/planos.js';
import { makePlanos } from './planos.js';
import { makeRedeParceiros } from './redeParceiros.js';
import { makeCobrancas } from './cobrancas.js';
import { makeEstacaoPlano } from './estacaoPlano.js';
import { makeArtistaPacote } from './artistaPacote.js';
import { makeProtecao } from './protecao.js';
import { makeInteligencia } from './inteligencia.js';
import noticiasRoutes from './routes/noticias.js';
import showsRoutes from './routes/shows.js';
import empregosRoutes from './routes/empregos.js';
import logisticaRoutes from './routes/logistica.js';
import pushRoutes from './routes/push.js';
import pioneirosRoutes from './routes/pioneiros.js';
import veiculosRoutes from './routes/veiculos.js';
import reelsRoutes from './routes/reels.js';
import jogosRoutes from './routes/jogos.js';
import { ajustaLendas, AJUSTES } from './lendasAjustes.js';
import { aChegar, entrega } from './lendasJunta.js';
import { makeFotos } from './lendasFotos.js';
import { makeLendasItens } from './lendasItens.js';
import { makeMercado } from './lendasMercado.js';
import { makeCasas } from './lendasCasas.js';
import { makeBarcos } from './lendasBarcos.js';
import { makeRanking } from './lendasRanking.js';
import { makeBotaoAnuncio } from './botaoAnuncio.js';
import bolsoRoutes from './routes/bolso.js';
import acervoRoutes from './routes/acervo.js';
import musicaExternaRoutes from './routes/musicaExterna.js';
import viagensRoutes from './routes/viagens.js';
import symplaRoutes from './routes/sympla.js';
import eventosUsuarioRoutes from './routes/eventosUsuario.js';
import { makeFreteNacional } from './freteNacional.js';
import { makeAcervo } from './acervo.js';
import baixarRoutes from './routes/baixar.js';
import compartilharRoutes from './routes/compartilhar.js';
import privacidadeRoutes from './routes/privacidade.js';
import cotacoesRoutes from './routes/cotacoes.js';
import { makePrivacidade } from './privacidade.js';
import trabalhoRoutes, { trabalhoAdminRoutes } from './routes/trabalho.js';
import suporteRoutes from './routes/suporte.js';
import dateRoutes from './routes/date.js';
import estacoesRoutes from './routes/estacoes.js';
import negociosRoutes, { makeNegocios } from './routes/negocios.js';
import licitacoesRoutes from './routes/licitacoes.js';
import gruposRoutes from './routes/grupos.js';
import paginasRoutes from './routes/paginas.js';
import { makeCobrancaPaginas } from './paginas.js';
import { makeFfmpeg } from './ffmpeg.js';
import { makeEdicao } from './edicao.js';
import { makeGravador } from './gravador.js';
import edicaoRoutes from './routes/edicao.js';
import espacosRoutes from './routes/espacos.js';
import contasTesteRoutes from './contasTeste.js';
import { makePush } from './push.js';
import { makeTaxaPioneiro } from './taxaPioneiro.js';
import { makeTeleGratis } from './teleGratis.js';
import { makeLojaPlano } from './lojaPlano.js';
import { makeCrm } from './crm.js';

// Dados públicos de uma pessoa (nunca devolve hash de senha nem documento completo).
export function publicUser(u, { self = false } = {}) {
  if (!u) return null;
  const out = {
    id: u.id,
    kind: u.kind,
    name: u.name,
    username: u.username,
    roles: JSON.parse(u.roles),
    socialClass: u.social_class,
    about: u.about,
    photo: u.photo,
    privacy: u.privacy,
    teste: !!u.teste, // conta de teste (selo "Teste" no perfil)
  };
  if (self) Object.assign(out, { socialTitular: !!u.social_titular, email: u.email, emailOk: !!u.email_ok, duasEtapas: !!u.totp_on, titularNome: u.titular_nome || null, phone: u.phone, doc: u.doc, status: u.status, createdAt: u.created_at });
  return out;
}

export function createApp(cfg) {
  const db = openDb(cfg.dbFile || join(cfg.dataDir, 'realys.db'));
  const wallet = makeWallet(db, cfg);
  const hub = new Hub();
  const amigosJogo = makeAmigosJogo({ db, hub });
  const itensLendas = makeLendasItens(db), fotosLendas = makeFotos(db);
  try {
    const n = itensLendas.comeca();
    if (n) console.log(`Lendas: ${n} itens que os jogadores já tinham entraram no livro.`);
  } catch (e) {
    console.error('Lendas: livro dos itens', e.message);
  }
  const rankingLendas = makeRanking(db);
  hub.lendas = makeLendasVivo({
    ranking: rankingLendas,
    itens: itensLendas,
    mercado: makeMercado(db, { itens: itensLendas }),
    casas: makeCasas(db),
    barcos: makeBarcos(db),
    ice: (id) => iceDe(cfg, id),
    herois: (id) => {
      const l = db.prepare('SELECT dados FROM jogos_lendas WHERE user_id = ?').get(id), u = db.prepare('SELECT username FROM users WHERE id = ?').get(id);
      return { dono: id, conta: (u && u.username) || '', dados: l ? entrega(fotosLendas.saiu(id, JSON.parse(l.dados))) : null, recomeca: !!l && aChegar(JSON.parse(l.dados)) };
    },
    amigos: amigosJogo,
    denunciar: (de, alvo, motivo) => db.prepare('INSERT INTO reports (id, from_id, target_kind, target_id, reason, created_at) VALUES (?,?,?,?,?,?)').run('rp_' + randomBytes(9).toString('hex'), de, 'user', alvo, motivo, Date.now()),
  });
  const router = new Router();
  // Crescimento: conta quem usou o app em cada dia e hora (painel e preço da publicidade).
  const crescimento = makeCrescimento(db);

  const userById = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const authUser = (token) => {
    const p = verifyToken(token, cfg.jwtSecret);
    if (!p) return null;
    const u = userById(p.sub);
    if (!u || u.status !== 'ativo') return null;
    crescimento.marcar(u);
    return u;
  };

  const cipher = makeCipher(parseKeys(cfg.biometricKeys));
  const matcher = cfg.matcher || makeMatcher(cfg);
  const biometria = makeBiometria({ db, cfg, matcher, cipher });
  const fiscal = makeFiscal({ db, cfg, hub, clients: cfg.fiscalClients || {} });
  // GetNet (conta de lojista): teste das chaves no admin e, com GETNET_PIX=true, o Pix dos depósitos.
  const getnet = cfg.getnet || makeGetnet(cfg);
  // Pix de verdade dos depósitos: GetNet quando ligada, senão Santander. Sem credenciais, fica desligado.
  const pix = cfg.pix || (getnet.ready ? getnet : makePix(cfg));
  // Notificações com o app fechado (Firebase). Sem a chave no .env, ficam desligadas.
  const push = makePush({ db, cfg });
  hub.offline = push.aviso;
  // Contas de teste: dinheiro fictício nunca chega a conta real, ao caixa nem às notas (src/teste.js).
  protegerDinheiroDeTeste(db, wallet, fiscal);
  // Funcionários da empresa: mensagem de cliente e venda nova também avisam quem está trabalhando
  // pela empresa agora (routes/equipe.js).
  const promocoes = makePromocoes(db, { hub });
  const botao = makeBotaoAnuncio({ db, promocoes }); // botão das propagandas
  const equipe = makeEquipe({ db, hub, cfg, botao });
  const enviar = hub.send.bind(hub);
  hub.send = (userId, type, data) => {
    enviar(userId, type, data);
    try {
      equipe.espelhar(userId, type, data);
    } catch (e) {}
  };
  const deps = { db, cfg, wallet, hub, equipe, botao, userById, publicUser, cipher, matcher, biometria, fiscal, pix, getnet, push, teleGratis: makeTeleGratis(db, cfg), lojaPlano: makeLojaPlano(db, wallet), crm: makeCrm({ db, hub }), negocios: makeNegocios({ db, wallet, hub }) };
  // Promoções da semana das lojas: o preço da promoção entra e sai da vitrine sozinho, no dia e no horário.
  deps.rpg = hub.jogo = makeRpg({ db, amigos: amigosJogo }); // jogo de história com várias pessoas
  deps.promocoes = promocoes;
  deps.saqueLive = makeSaqueLive({ db, cfg, wallet, hub });
  // Guarda e limpeza de dados conforme a lei (LGPD e Marco Civil): src/privacidade.js.
  deps.privacidade = makePrivacidade({ db, cfg, biometria, hub, push });
  // IA do Realyz (atendente das empresas e copiloto de vendas).
  deps.ia = cfg.ia || makeIA(cfg);
  // Frete nacional (Melhor Envio). Nos testes vem um falso em cfg.freteNacional (sem internet).
  deps.freteNacional = cfg.freteNacional || makeFreteNacional({ cfg });
  deps.crescimento = crescimento;
  deps.planos = makePlanos(db);
  deps.rede = makeRedeParceiros(db, { planos: deps.planos });
  // Taxa menor dos motoboys e motoristas Pioneiros (src/taxaPioneiro.js).
  deps.taxaPioneiro = makeTaxaPioneiro(db);
  // Mensalidade das páginas (2ª em diante: R$ 14,90 por mês do saldo).
  deps.paginasCobranca = makeCobrancaPaginas(db, wallet);
  // Assinaturas: Date+ e planos sem renovação automática (avisa no vencimento); páginas, rádios/TVs e
  // pacote do artista com a cobrança mensal que já tinham.
  const estacaoCob = makeEstacaoPlano(db, wallet);
  const bloqueado = (userId, aviso) => {
    try {
      hub.send(userId, 'plano_conta', { status: 'vencido', aviso });
    } catch (e) {}
  };
  const artistaCob = makeArtistaPacote(db, wallet);
  deps.cobrancas = makeCobrancas({
    db,
    cfg,
    wallet,
    hub,
    pix,
    // Empresas, rádios/TVs, páginas e artistas: renova pela carteira. Sem saldo, o serviço fica bloqueado
    // (a loja não aceita pedido, a rádio sai da lista pública, a página não publica, o pacote para), mas o
    // dono continua entrando e vendo a página dele. Em cada bloqueio, avisa no celular uma vez.
    extras: [
      ['paginas', () => {
        let n = 0;
        for (const pg of db.prepare(`SELECT * FROM paginas WHERE removed = 0 AND paga = 1 AND pago_ate <= ? AND plano_status = 'ok' LIMIT 200`).all(Date.now())) {
          const depois = deps.paginasCobranca.cobrarSeVenceu(pg);
          if (depois && depois.plano_status === 'atrasado') bloqueado(pg.owner_id, `A mensalidade da página ${pg.name} venceu e não havia saldo. A página continua aberta, mas não publica até você pagar.`);
          n++;
        }
        return n;
      }],
      ['estacoes', () => {
        let n = 0;
        for (const e of db.prepare(`SELECT id, owner_id, name, kind FROM estacoes WHERE status = 'ativa' AND pago_ate IS NOT NULL AND pago_ate <= ? AND plano_status != 'atrasado' LIMIT 200`).all(Date.now())) {
          const depois = estacaoCob.cobrar(e.id);
          if (depois && depois.plano_status === 'atrasado') bloqueado(e.owner_id, `O plano da ${e.kind === 'tv' ? 'TV' : 'rádio'} ${e.name} venceu e não havia saldo. Ela saiu da lista pública até você pagar; a página continua com você.`);
          n++;
        }
        return n;
      }],
      ['lojas', () => {
        let n = 0;
        for (const c of db.prepare(`SELECT c.* FROM loja_planos p JOIN companies c ON c.id = p.company_id WHERE p.paid_until <= ? AND p.status = 'ok' LIMIT 200`).all(Date.now())) {
          const depois = deps.lojaPlano.get(c);
          if (depois && depois.status === 'atrasado') bloqueado(c.owner_id, `O plano da loja ${c.name} venceu e não havia saldo. A loja continua aberta para você, mas não aceita pedidos até você pagar.`);
          n++;
        }
        return n;
      }],
      ['artistas', () => {
        let n = 0;
        for (const { user_id } of db.prepare(`SELECT user_id FROM artista_pacotes WHERE status = 'ativo' AND pago_ate <= ? LIMIT 200`).all(Date.now())) {
          const depois = artistaCob.renovar(user_id);
          if (depois && depois.status === 'vencido') bloqueado(user_id, 'O pacote de divulgação do artista venceu e não havia saldo. Sua página de artista continua; a divulgação volta quando você renovar.');
          n++;
        }
        return n;
      }],
    ],
  });
  // Editor de vídeo (fila do ffmpeg, 1º mês grátis) e gravação das lives para cortes.
  deps.ff = cfg.ff || makeFfmpeg(cfg);
  deps.edicao = makeEdicao({ db, cfg, wallet, hub, ff: deps.ff });
  // Acervo livre (músicas gratuitas e perfis dos artistas, só no servidor).
  deps.acervo = makeAcervo({ db, cfg, ff: deps.ff });
  // Realyz Cursos: Livraria Realyz (livros em domínio público), exemplos e liberação das vendas.
  deps.cursos = makeCursos({ db, cfg, wallet: deps.wallet, hub: deps.hub, fiscal: deps.fiscal });
  deps.gravador = makeGravador({ db, cfg, hub, ff: deps.ff });
  deps.protecao = makeProtecao(deps);
  deps.inteligencia = makeInteligencia(deps);
  deps.atendente = makeAtendente(deps);
  // Tentativas de login por IP (proteção contra quem tenta adivinhar senha).
  const attempts = new Map();
  deps.limitLogin = (key) => {
    const t = now();
    const a = (attempts.get(key) || []).filter((x) => t - x < 15 * 60 * 1000);
    if (a.length >= 10) throw new HttpError(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');
    a.push(t);
    attempts.set(key, a);
  };
  deps.clearLogin = (key) => attempts.delete(key);
  // Hub de Negócios e Arena Gamer (espaços de cada cliente, salas privadas e voz em grupo).
  deps.espacos = espacosRoutes(router, deps);
  [authRoutes, walletRoutes, commerceRoutes, promocoesRoutes, socialRoutes, servicesRoutes, livesRoutes, mediaRoutes, adminRoutes, crescimentoRoutes, biometriaRoutes, videoRoutes, credentialRoutes, segurancaRoutes, documentosRoutes, fiscalRoutes, conviteRoutes, eventosRoutes, musicasRoutes, cursosRoutes, iaRoutes, noticiasRoutes, showsRoutes, pushRoutes, empregosRoutes, logisticaRoutes, profissoesRoutes, turbinarRoutes, contasTesteRoutes, baixarRoutes, compartilharRoutes, privacidadeRoutes, cotacoesRoutes, trabalhoRoutes, trabalhoAdminRoutes, planosRoutes, suporteRoutes, dateRoutes, estacoesRoutes, negociosRoutes, gruposRoutes, paginasRoutes, edicaoRoutes, pioneirosRoutes, reelsRoutes, acervoRoutes, musicaExternaRoutes, viagensRoutes, symplaRoutes, eventosUsuarioRoutes, transporteRoutes, equipeRoutes, vitrineRoutes, veiculosRoutes, internetRoutes, licitacoesRoutes, jogosRoutes, bolsoRoutes].forEach((r) => r(router, deps));
  // Hospedagem (hotéis, pousadas, temporada) com envio direto à FNRH.
  deps.hospedagem = hospedagemRoutes(router, deps);
  // `ajustes`: quantos ajustes de heróis já rodaram. Nunca pode derrubar a resposta: a atualização automática depende dela.
  const ajustesFeitos = () => {
    try {
      return db.prepare('SELECT COUNT(*) AS n FROM jogos_ajustes').get().n;
    } catch (e) {
      return null;
    }
  };
  // jogadores em equipe dentro de masmorra (deploy/auto-update.sh espera eles saírem) e as masmorras dadas pelo último ajuste
  // quais entregas de heróis ainda faltam e qual versão do servidor está no ar (para conferir de fora, sem entrar na máquina)
  const ajustesFaltam = () => {
    try {
      const tem = new Set(db.prepare('SELECT id FROM jogos_ajustes').all().map((l) => l.id));
      return AJUSTES.filter((a) => !tem.has(a.id) && now() < (a.ate || Infinity)).map((a) => a.id);
    } catch (e) {
      return null;
    }
  };
  const versaoNoAr = (() => {
    try {
      const g = new URL('../../.git/', import.meta.url), h = readFileSync(new URL('HEAD', g), 'utf8').trim();
      return (h.startsWith('ref: ') ? readFileSync(new URL(h.slice(5), g), 'utf8') : h).trim().slice(0, 8);
    } catch (e) {
      return null;
    }
  })();
  const testeFalhou = () => {
    try {
      return readFileSync('/var/lib/realys/teste-falhou', 'utf8').trim().slice(0, 8);
    } catch (e) {
      return null;
    }
  };
  const naMasmorra = () => (hub.lendas ? [...hub.lendas.gente.values()].filter((j) => j.dentro).length : 0);
  const ultimasNovas = () => {
    try {
      const l = db.prepare('SELECT antes FROM jogos_ajustes ORDER BY em DESC LIMIT 1').get();
      return (l && JSON.parse(l.antes).novas) || null;
    } catch (e) {
      return null;
    }
  };
  router.get('/health', () => ({ ok: true, name: 'Realyz', time: now(), versao: versaoNoAr, testeFalhou: testeFalhou(), ajustes: ajustesFeitos(), faltam: ajustesFaltam(), masmorra: naMasmorra(), novas: ultimasNovas() }), { auth: false });
  // O que está ligado agora (o app pergunta ao abrir e mostra o aviso de compras bloqueadas).
  router.get('/status', () => ({
    compras: cfg.comprasLiberadas ? 'liberadas' : 'bloqueadas',
    comprasAviso: cfg.comprasLiberadas ? null : MSG_COMPRAS_BLOQUEADAS,
    pix: pix && pix.ready ? 'pronto' : 'aguardando_conta',
  }), { auth: false });

  // Administrador inicial (ADMIN_PASSWORD no .env).
  if (cfg.adminPassword && !db.prepare('SELECT 1 FROM users WHERE username = ?').get(cfg.adminUsername)) {
    const id = newId('u');
    db.prepare(`INSERT INTO users (id, kind, name, username, pass_hash, roles, created_at) VALUES (?, 'pessoa', 'Administrador', ?, ?, '["admin"]', ?)`).run(
      id, cfg.adminUsername, hashPassword(cfg.adminPassword), now()
    );
    wallet.ensure(id);
  }
  // Analista inicial (ANALISTA_USERNAME e ANALISTA_PASSWORD no .env): vê o painel, não muda nada.
  if (cfg.analistaPassword && cfg.analistaUsername && !db.prepare('SELECT 1 FROM users WHERE username = ?').get(cfg.analistaUsername)) {
    const id = newId('u');
    db.prepare(`INSERT INTO users (id, kind, name, username, pass_hash, roles, created_at) VALUES (?, 'pessoa', 'Analista', ?, ?, '["analista"]', ?)`).run(
      id, cfg.analistaUsername, hashPassword(cfg.analistaPassword), now()
    );
  }


  const maintenance = makeMaintenance({ db, cfg, cipher, biometria, matcher });
  // Valores do MEI (DAS e limite) atualizados sozinhos pelo salário mínimo oficial do Banco Central.
  const meiValores = makeMeiValores({ db });
  router.get('/mei/valores', () => meiValores.valores(), { auth: false });
  router.post('/admin/mei/atualizar', () => meiValores.atualizar(), { auth: 'admin' });
  router.put('/admin/mei/valores', ({ body }) => {
    const ok = {};
    const num = (v) => Number(v);
    if (body.salarioMinimo != null && num(body.salarioMinimo) >= 1000) ok.salarioMinimo = num(body.salarioMinimo);
    for (const k of ['inssPct', 'inssPctCaminhoneiro', 'icms', 'iss', 'toleranciaPct']) if (body[k] != null && num(body[k]) >= 0) ok[k] = num(body[k]);
    if (Array.isArray(body.limites)) ok.limites = body.limites.filter((l) => l && num(l.desde) > 2000 && num(l.valor) > 0).map((l) => ({ desde: num(l.desde), valor: num(l.valor) }));
    return meiValores.gravar({ ...ok, fonte: 'ajuste do administrador' });
  }, { auth: 'admin' });
  router.get('/admin/manutencao', () => maintenance.history(), { auth: 'admin' });
  router.post('/admin/manutencao/:job', ({ params }) => maintenance.run(params.job), { auth: 'admin' });
  // Rodar a varredura de vencimentos e cobranças agora (o servidor já roda sozinho a cada minuto).
  router.post('/admin/cobrancas/rodar', () => deps.cobrancas.varrer(), { auth: 'admin' });

  const server = createServer(async (req, res) => {
    const cors = cfg.corsOrigin;
    try {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, corsHeaders(cors));
        return res.end();
      }
      const url = new URL(req.url, 'http://x');
      const found = router.match(req.method, url.pathname);
      if (!found) throw new HttpError(404, 'Endereço não encontrado.');
      if (found.notAllowed) throw new HttpError(405, 'Método não permitido.');
      const { route, params } = found;
      const ctx = { req, res, params, query: Object.fromEntries(url.searchParams), ip: req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress };

      // auth: 'optional' = aberta, mas se vier o token a rota sabe quem é (ex.: vitrine de cursos).
      const semTokenOpcional = route.opts.auth === 'optional' && !(req.headers.authorization || '').trim();
      if (semTokenOpcional) ctx.roles = [];
      if (route.opts.auth !== false && !semTokenOpcional) {
        const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
        ctx.user = authUser(token);
        if (!ctx.user) throw new HttpError(401, 'Sessão expirada. Entre de novo.', 'sem_sessao');
        ctx.roles = JSON.parse(ctx.user.roles);
        // Registro de acesso (Marco Civil, art. 15): data, hora e IP, guardados 6 meses.
        try {
          deps.privacidade.acesso(ctx.user.id, ctx.ip);
        } catch (e) {}
        // Analista: vê todo o painel do administrador (só leitura: GET), sem aprovar, bloquear ou mudar nada.
        const analistaLendo = ctx.roles.includes('analista') && req.method === 'GET';
        if (route.opts.auth === 'admin' && !ctx.roles.includes('admin') && !analistaLendo) throw new HttpError(403, 'Só o administrador pode fazer isso.');
        // Central 24 h: operadores designados pelo administrador (papel "central") e o próprio administrador.
        if (route.opts.auth === 'central' && !ctx.roles.includes('admin') && !ctx.roles.includes('central')) throw new HttpError(403, 'Só a central 24 h pode fazer isso.');
        // Compra, contratação e carteira: só com a biometria aprovada (src/bioGate.js).
        exigirBiometria(db, cfg, route, req.method, ctx.user, ctx.roles);
        exigirPrazoBiometria(db, cfg, route, req.method, ctx.user, ctx.roles);
        // Administrador: painel só com a verificação em duas etapas ligada (Google Authenticator).
        if (cfg.admin2fa && ctx.user && ((ctx.roles || []).includes('admin') || (ctx.roles || []).includes('analista')) && !ctx.user.totp_on && /^\/admin/.test(route.path)) {
          throw new HttpError(403, 'Ative a verificação em duas etapas (Google Authenticator) no seu Perfil para usar o painel do administrador.', 'ativar_2fa');
        }
        // Compras temporariamente bloqueadas (src/comprasGate.js).
        exigirComprasLiberadas(cfg, route, req.method, ctx.roles, ctx.user);
        // Funcionário trabalhando pela empresa (perfil "Vendedor · Loja"): responde como a empresa,
        // só nas rotas liberadas (routes/equipe.js).
        const comoEmpresa = req.headers['x-realyz-empresa'];
        if (comoEmpresa) {
          const { dono, staff } = equipe.agirComo(ctx.user, comoEmpresa, req.method, url.pathname);
          ctx.staffUser = ctx.user;
          ctx.staff = staff;
          ctx.user = dono;
          ctx.roles = JSON.parse(dono.roles);
        }
      }
      if (route.opts.raw) ctx.raw = await readBody(req, (route.opts.limitMb ? route.opts.limitMb(req) : cfg.maxUploadMb) * 1024 * 1024);
      else if (req.method !== 'GET' && req.method !== 'DELETE') {
        const buf = await readBody(req, (route.opts.jsonMb || 1) * 1024 * 1024);
        try {
          ctx.body = buf.length ? JSON.parse(buf.toString()) : {};
        } catch (e) {
          throw new HttpError(400, 'Dados em formato inválido.');
        }
      } else ctx.body = {};

      // Funcionário não marca "fechado" direto quando a empresa pede aprovação: usa "Fechar negócio".
      if (ctx.staff && req.method === 'PATCH' && /^\/crm\/leads\//.test(url.pathname) && ctx.body && ctx.body.stage === 'fechado' && (!ctx.staff.p.fechar || ctx.staff.fechar !== 'direto')) {
        throw new HttpError(403, ctx.staff.p.fechar ? 'Na sua empresa o fechamento passa por aprovação: use "Fechar negócio".' : 'A empresa não liberou fechar negócio para o seu setor.', 'precisa_aprovacao');
      }
      const out = await rodarComoTeste(ctx.user, () => route.handler(ctx));
      // Entrou (senha, cadastro ou sessão do aparelho): registra o acesso. Conta com exclusão marcada:
      // entrar de novo dentro do prazo cancela a exclusão.
      if (out && out.user && out.user.id && out.accessToken && /^\/auth\/(login|signup|refresh|titular)/.test(route.path)) {
        try {
          deps.privacidade.acesso(out.user.id, ctx.ip, route.path.replace('/auth/', ''));
          if (deps.privacidade.cancelarExclusao(out.user.id)) out.exclusaoCancelada = true;
        } catch (e) {}
      }
      if (res.headersSent) return; // a rota já respondeu sozinha (ex.: arquivo de mídia)
      sendJson(res, route.opts.status || 200, out === undefined ? { ok: true } : out, cors);
    } catch (e) {
      if (res.headersSent) return res.end();
      if (e instanceof HttpError) return sendJson(res, e.status, { error: e.message, code: e.code }, cors);
      if (/UNIQUE constraint failed/.test(e.message)) return sendJson(res, 409, { error: 'Esse registro já existe.' }, cors);
      console.error(new Date().toISOString(), req.method, req.url, e);
      sendJson(res, 500, { error: 'Erro no servidor. Tente de novo em instantes.' }, cors);
    }
  });

  hub.attach(server, (token) => {
    const u = authUser(token);
    return u ? u.id : null;
  });

  // Conexão parada fica aberta por 75 s (o padrão é 5 s). Com a máquina ocupada, quem ia usar de novo encontrava a porta fechada no mesmo instante
  // e recebia erro. Era isso que reprovava os testes no servidor e segurava toda versão nova (02/01/2027).
  server.keepAliveTimeout = 75000;
  server.headersTimeout = 80000;

  const close = () =>
    new Promise((resolve) => {
      deps.rpg.para();
      hub.closeAll();
      hub.lendas.parar();
      fiscal.stop();
      server.close(() => {
        db.close();
        resolve();
      });
      server.closeAllConnections?.();
    });

  // Confere os depósitos Pix abertos a cada minuto (além de quando o app pergunta).
  let pixTimer = null;
  const startPix = () => {
    if (pix.ready && !pixTimer) pixTimer = setInterval(() => pix.conferirDepositos && pix.conferirDepositos().catch(() => {}), 60000);
  };
  // Lembretes de retorno do CRM: confere a cada minuto e avisa no celular de quem marcou.
  let ajusteEm = 0;
  const ajustes = () => {
    if (Date.now() - ajusteEm < 600000) return; // ao ligar e, enquanto faltar algum, a cada 10 minutos
    ajusteEm = Date.now();
    try {
      for (const id of ajustaLendas(db)) {
        const a = db.prepare('SELECT user_id FROM jogos_ajustes WHERE id = ?').get(id);
        if (a && id.includes('-zera-')) hub.lendas.recomeca(a.user_id); // se está jogando agora, volta para a escolha de herói
      }
    } catch (e) {
      console.error('Lendas: ajuste', e.message);
    }
  };
  ajustes();
  const crmTimer = setInterval(() => {
    ajustes();
    try {
      deps.crm.lembretes();
      deps.negocios.reembolsos();
      deps.cobrancas.varrer();
      deps.edicao.renovar();
      deps.gravador.limpar();
      deps.espacos.limpar();
      deps.privacidade.varrer(); // roda de hora em hora (prazos vencidos)
      deps.saqueLive.fecharMes(); // a partir do dia 15: pagamento dos presentes do mês anterior
      deps.crescimento.automatico(); // preço da publicidade: uma vez por mês
      deps.promocoes.avisar(); // promoções da semana: avisa os seguidores da loja no dia (uma vez por dia)
    } catch (e) {}
  }, 60000);
  if (crmTimer.unref) crmTimer.unref();
  // Rastreio dos envios por transportadora (Melhor Envio): confere a cada hora; postado → "A caminho".
  const rastreioTimer = setInterval(() => {
    if (deps.conferirRastreios && deps.freteNacional && deps.freteNacional.ligado()) deps.conferirRastreios().catch(() => {});
  }, 3600000);
  if (rastreioTimer.unref) rastreioTimer.unref();
  return { server, db, hub, wallet, cursos: deps.cursos, saqueLive: deps.saqueLive, privacidade: deps.privacidade, cobrancas: deps.cobrancas, edicao: deps.edicao, gravador: deps.gravador, crm: deps.crm, negocios: deps.negocios, conferirRastreios: () => deps.conferirRastreios(), bling: deps.bling, licitacoes: deps.licitacoes, meiTeto: deps.meiTeto, orcamentosPublicos: deps.orcamentosPublicos, close: async () => { if (deps.licitacoes) deps.licitacoes.stop(); if (deps.bling) deps.bling.stop(); if (deps.meiTeto) deps.meiTeto.stop(); if (pixTimer) clearInterval(pixTimer); clearInterval(crmTimer); clearInterval(rastreioTimer); deps.edicao.parar(); deps.acervo.parar(); deps.cursos.parar(); deps.gravador.pararTudo(); meiValores.stop(); return close(); }, maintenance, meiValores, biometria, fiscal, pix, getnet, startPix };
}
