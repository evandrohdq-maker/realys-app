// Realyz Lendas ao vivo: quem está no mapa se vê, monta equipe de até 5 e entra junto na masmorra.
// O jogo abre a própria conexão em  /ws/lendas?bilhete=...  (o bilhete vem de POST /jogos/lendas/entrar, vale
// 60 s e uma vez só, para a página do jogo não precisar da senha nem do acesso da conta).
// Aqui só passam posições e avisos curtos; nada disso é gravado. Um jogador da equipe (o "anfitrião") cuida dos
// inimigos da masmorra e o servidor repassa. Ninguém vê a conta de ninguém: só o nome do personagem.
import { randomBytes, randomInt } from 'node:crypto';
import { moderateText } from './moderacaoTexto.js';
import { filtroJogo } from './amigosJogo.js';
import { makeTroca } from './lendasTroca.js';
import { CASA } from './lendasCasas.js';

export const EQUIPE_MAX = 7; // era 5: o barco da equipe leva 7 (Evandro, 31/12/2026, 18h37)
const RACAS = new Set(['humano', 'elfo', 'anao', 'orc', 'pequenino', 'sombrio', 'mestico']);
const CLASSES = new Set(['guerreiro', 'elfo', 'mago', 'necro', 'druida', 'paladino', 'ladrao', 'assassino', 'monge']);
const POR_MAPA = 60; // pessoas em cada cópia do mapa
const PERTO = 65; // metros: até onde um vê o outro
const VISTOS = 16; // quantos jogadores cada um vê ao mesmo tempo
const FRASES = 10;
export const GUARDA = 300000; // caiu a conexão: a vaga na equipe fica guardada por 5 minutos
const RETOMA = 600000; // servidor recém-ligado: por 10 minutos as equipes podem se juntar de novo pela chave
// O que dá para escolher no visual do herói (quantas opções tem cada coisa; igual a CORES e ESTILO em classes.js).
// cores escolhidas pelo jogador, parte por parte (só #rrggbb)
const PARTES_COR = ['cabelo', 'pele', 'olho', 'roupa', 'capa', 'chapeu', 'metal', 'detalhe', 'couro'];
const coresLivres = (x) => { const o = x && typeof x === 'object' ? PARTES_COR.filter((k) => typeof x[k] === 'string' && /^#[0-9a-f]{6}$/i.test(x[k])).map((k) => [k, x[k]]) : []; return o.length ? [['x', Object.fromEntries(o)]] : []; };
export const VISUAL = { roupa: 12, cabelo: 12, mecha: 12, pele: 7, olho: 8, metal: 8, detalhe: 6, corte: 4, ombro: 4, cabeca: 6, capa: 4, simbolo: 6, alt: 3, brilho: 8, sexo: 2, moch: 30, rosto: 3, h9: 4 };
const num = (v, min, max) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v * 100) / 100)) : 0);
const int = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : min);

export function makeLendasVivo({ agora = Date.now, passo = 125, moderar = moderateText, denunciar = null, amigos = null, herois = null, ice = null, itens = null, mercado = null, ranking = null, casas = null, barcos = null } = {}) {
  const bilhetes = new Map();
  const gente = new Map(); // id curto -> jogador
  const porConta = new Map(); // conta -> jogador (uma conexão por conta)
  const grupos = new Map();
  // Quem caiu no meio da masmorra e a equipe venceu o chefe: o prêmio fica guardado pela conta até a pessoa voltar (por um dia).
  const premios = new Map(); // conta -> [{ fase, sem, nome, n, ate }]
  function guardaPremio(g, conta) {
    const nome = g.quem && g.quem.get(conta);
    if (!nome) return;
    g.quem.delete(conta);
    premios.set(conta, [...(premios.get(conta) || []), { fase: g.fase, sem: g.sem, nome, n: g.nquem, ate: agora() + 86400000 }].slice(-4));
    const j = porConta.get(conta);
    if (j && !j.ausente) contaPremio(j);
  }
  function contaPremio(j) {
    for (const q of premios.get(j.conta) || []) if (q.ate > agora()) manda(j, { t: 'premio', fase: q.fase, sem: q.sem, nome: q.nome, n: q.n });
  }
  let seq = 0;
  const nasceu = agora();
  let seqCampo = 0;
  const novaChave = () => randomBytes(18).toString('base64url');

  const bilhete = (userId) => {
    const t = agora();
    for (const [k, b] of bilhetes) if (b.ate < t) bilhetes.delete(k);
    const k = randomBytes(18).toString('base64url');
    bilhetes.set(k, { userId, ate: t + 60000 });
    return k;
  };
  const usar = (k) => {
    const b = bilhetes.get(k);
    bilhetes.delete(k);
    return b && b.ate >= agora() ? b.userId : null;
  };

  const ficha = (j) => ({ id: j.id, ...j.p, ...(j.ausente ? { aus: 1 } : {}), ...(j.sala ? { sv: 1 } : {}) });
  const manda = (j, m) => j.envia(JSON.stringify(m));
  const doGrupo = (g, m, menos) => g.membros.forEach((id) => id !== menos && gente.has(id) && manda(gente.get(id), m));
  const troca = makeTroca({ agora, gente, grupos, manda, itens }); // passar itens, largar no chão e mesa de troca
  const contaGrupo = (g) => doGrupo(g, { t: 'grupo', g: { id: g.id, lider: g.lider, anf: g.anf, chave: g.chave, fase: g.fase || 0, sem: g.sem || 0, dentro: [...g.dentro], membros: g.membros.map((id) => ficha(gente.get(id))) } });
  const novoMapa = () => {
    const n = new Map();
    gente.forEach((j) => n.set(j.mapa, (n.get(j.mapa) || 0) + 1));
    for (let i = 1; ; i++) if ((n.get(i) || 0) < POR_MAPA) return i;
  };
  // Conversa por voz da equipe: aqui só fica quem está nela; a voz vai direto entre os aparelhos.
  const naVoz = (g) => g.membros.filter((id) => gente.has(id) && gente.get(id).voz);
  function calaVoz(j) {
    if (!j.voz) return;
    j.voz = false;
    const g = grupos.get(j.grupo);
    if (g) doGrupo(g, { t: 'voz', l: naVoz(g) });
  }
  // Caçar juntos no mapa aberto: quem é da mesma equipe e está na mesma ilha divide as criaturas.
  // O primeiro da fila cuida delas; quem acabou de chegar (ou caiu e voltou ao templo) vai para o fim.
  const noCampo = (g, i) => g.membros.map((id) => gente.get(id)).filter((o) => o && !o.ausente && !o.dentro && o.campo === i).sort((a, b) => a.campoN - b.campoN);
  function contaCampo(g) {
    if (!g || !grupos.has(g.id)) return;
    for (const i of new Set(g.membros.map((id) => gente.get(id)).filter((o) => o && o.campo != null && !o.dentro).map((o) => o.campo))) {
      const l = noCampo(g, i).map((o) => o.id);
      l.forEach((id) => manda(gente.get(id), { t: 'campo', i, l, anf: l[0] }));
    }
  }
  // Quem está de verdade na equipe da pessoa (quem caiu só tem a vaga guardada). Sozinha numa equipe vazia, ela conta como livre:
  // depois de uma atualização do servidor cada um voltava sozinho para a equipe antiga e ninguém conseguia chamar ninguém.
  const presentes = (j) => (grupos.has(j.grupo) ? grupos.get(j.grupo).membros.map((id) => gente.get(id)).filter((o) => o && !o.ausente) : []);
  const ocupado = (j) => presentes(j).some((o) => o !== j);
  // Equipe cheia só de vagas guardadas: a vaga de quem caiu há mais tempo é liberada para quem está chegando.
  function abreVaga(g) {
    if (g.membros.length < EQUIPE_MAX) return true;
    const fora = g.membros.map((id) => gente.get(id)).filter((o) => o && o.ausente).sort((a, b) => a.ausente - b.ausente)[0];
    if (fora) fora.sair();
    return !!fora;
  }
  function saiDaMasmorra(j) {
    const g = grupos.get(j.grupo);
    j.dentro = false;
    if (!g || !g.dentro.delete(j.id)) return;
    if (g.anf === j.id) g.anf = [...g.dentro][0] || 0; // o próximo passa a cuidar dos inimigos
  }
  function saiDoGrupo(j) {
    const g = grupos.get(j.grupo);
    calaVoz(j);
    saiDaMasmorra(j);
    j.grupo = 0;
    troca.mexeu(j);
    if (!g) return;
    if (!j.ausente && g.quem) g.quem.delete(j.conta); // saiu porque quis
    g.membros = g.membros.filter((id) => id !== j.id);
    manda(j, { t: 'grupo', g: null });
    if (g.membros.length < 2) {
      g.membros.forEach((id) => {
        const o = gente.get(id);
        if (!o) return;
        o.grupo = 0;
        o.voz = false;
        o.dentro = false;
        manda(o, { t: 'grupo', g: null });
      });
      grupos.delete(g.id);
      return;
    }
    if (g.lider === j.id) g.lider = g.membros.find((id) => !gente.get(id).ausente) || g.membros[0];
    g.chave = novaChave(); // quem saiu não volta sozinho
    contaGrupo(g);
    contaCampo(g);
  }
  // Caiu a conexão (internet, celular minimizado): a equipe continua, com a vaga guardada até a pessoa voltar.
  function caiu(j) {
    if (amigos && j.am) amigos.desliga(j.conta, j.am);
    j.am = null;
    j.pronto = false;
    j.envia = () => {};
    j.fecha = () => {};
    j.ausente = agora() + GUARDA;
    calaVoz(j);
    saiDaMasmorra(j);
    { const g = grupos.get(j.grupo); if (g && g.venceu === g.sem) guardaPremio(g, j.conta); } // caiu com o chefe já vencido e sem abrir o baú
    j.campo = null;
    j.sala = false;
    troca.mexeu(j);
    contaGrupo(grupos.get(j.grupo));
    contaCampo(grupos.get(j.grupo));
  }
  function limpa() {
    const t = agora();
    troca.limpa();
    for (const [k, l] of premios) if (l.every((q) => q.ate < t)) premios.delete(k);
    for (const j of [...gente.values()]) if (j.ausente && j.ausente < t) j.sair();
    for (const g of [...grupos.values()]) if (g.membros.length < 2 && t > g.espera) g.membros.forEach((id) => gente.has(id) && saiDoGrupo(gente.get(id)));
  }
  // O servidor foi atualizado e esqueceu as equipes: quem estava junto traz a mesma chave e a equipe se monta de novo.
  function retoma(j, r) {
    if (j.grupo || !r || typeof r !== 'object' || !/^[\w-]{24}$/.test(r.k)) return;
    let g = [...grupos.values()].find((x) => x.chave === r.k);
    if (g ? g.membros.length >= EQUIPE_MAX : agora() - nasceu > RETOMA) return manda(j, { t: 'grupo', g: null });
    if (!g) {
      g = { id: ++seq, lider: j.id, anf: 0, membros: [], dentro: new Set(), chave: r.k, fase: int(r.fase, 0, 999), sem: int(r.sem, 0, 2 ** 31 - 1), espera: agora() + GUARDA };
      grupos.set(g.id, g);
    } else j.mapa = gente.get(g.lider).mapa;
    g.membros.push(j.id);
    j.grupo = g.id;
    if (r.l === true && agora() - nasceu < RETOMA) g.lider = j.id; // depois da atualização do servidor, a liderança volta para quem tinha
  }
  function lerFicha(p) {
    p = p && typeof p === 'object' ? p : {};
    let nome = String(p.nome || '').replace(/[<>&"\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 16);
    if (nome.length < 2 || !moderar(nome).ok || /https?:|www\.|\d{7,}/i.test(nome)) nome = 'Aventureiro';
    const c = p.cor && typeof p.cor === 'object' ? p.cor : {};
    return { nome, classe: CLASSES.has(p.classe) ? p.classe : 'guerreiro', cor: Object.fromEntries(Object.entries(VISUAL).map(([k, n]) => [k, k === 'alt' && c.alt === undefined ? 1 : int(c[k], 0, n - 1)]).concat(coresLivres(c.x))), nivel: int(p.nivel, 0, 1e6), arma: int(p.arma, 0, 4), aw: /^[a-z]{2,12}$/.test(p.aw) ? p.aw : '', au: int(p.au, 0, 15), arco: p.arco === true, esc: p.esc === true, ...(/^(lobo|pantera|corvo|aguia|leao|cervo|macaco|escorpiao|coruja)$/.test(p.av) ? { av: p.av } : {}), raca: RACAS.has(p.raca) ? p.raca : 'humano', ap: Array.from({ length: 6 }, (_, i) => int(Array.isArray(p.ap) ? p.ap[i] : 0, 0, i < 5 ? 34 : 75)) };
  }

  function barcoVe(o) {
    const { r } = barcos.pedido(o, { a: 've' }, presentes(o).filter((x) => x !== o).map((x) => x.conta));
    if (r) manda(o, r);
  }
  const acoes = {
    ...troca.acoes,
    // tabela de todos os jogadores (lendasRanking.js)
    rk(j, m) {
      if (ranking) manda(j, { t: 'rk', ...ranking.tabela(j.conta, { por: m.por, sk: m.sk, de: m.de }) });
    },
    // mercado entre jogadores (lendasMercado.js)
    mk(j, m) {
      if (!mercado) return;
      const [a, b, vendeu] = mercado.pedido(j, m);
      for (const r of [a, b]) if (r) manda(j, r);
      if (vendeu) for (const o of gente.values()) if (o.conta === vendeu && o.pronto) manda(o, { t: 'mk', a: 'vendeu', cx: mercado.caixa(vendeu) });
    },
    // construtor de barcos (lendasBarcos.js)
    bc(j, m) {
      if (!barcos || agora() - (j.barcoT || 0) < 250) return;
      j.barcoT = agora();
      const { r, mudou } = barcos.pedido(j, m, presentes(j).filter((o) => o !== j).map((o) => o.conta));
      if (r) manda(j, r);
      for (const c of mudou || []) { const o = porConta.get(c); if (o && o.pronto && !o.ausente) barcoVe(o); }
    },
    // vitrine e janela das casas (lendasCasas.js)
    cs(j, m) {
      if (m.a === 'bate') {
        // bater à porta: só o dono, se estiver jogando, recebe o aviso
        if (!casas || agora() - (j.bateu || 0) < 5000) return;
        j.bateu = agora();
        const d = casas.quemMora(m.c), o = d && porConta.get(d.user_id);
        if (o && o !== j && o.pronto && !o.ausente) manda(o, { t: 'cs', a: 'bateu', c: m.c, de: j.p.nome, id: j.id });
        return;
      }
      if (m.a === 'abre') {
        // o dono abre a porta para quem bateu, ou convida: só o dono de verdade daquela casa
        const d = casas && agora() - (j.abriu || 0) >= 1000 && casas.quemMora(m.c), o = gente.get(m.id);
        if (!d || d.user_id !== j.conta || !o || o === j || !o.pronto || o.ausente || o.mudos.has(j.conta)) return;
        j.abriu = agora();
        manda(o, { t: 'cs', a: 'abriu', c: m.c, de: j.p.nome });
        return;
      }
      const r = casas && casas.pedido(j, m);
      if (r) manda(j, r);
      // arrumou a casa: quem está por perto na rua vê na hora
      if (casas && (m.a === 'poe' || m.a === 'tira') && typeof m.c === 'string' && CASA.test(m.c) && agora() - (j.casaT || 0) > 300) {
        j.casaT = agora();
        for (const o of gente.values()) if (o !== j && o.pronto && !o.dentro && !o.longe && o.mapa === j.mapa && Math.hypot(o.x - j.x, o.z - j.z) < PERTO) manda(o, { t: 'cs', a: 'mudou', c: m.c });
      }
    },
    // Saiu do jogo, mas continua na sala de voz da equipe (public/voz.html): guarda o lugar na equipe e não aparece no mapa.
    sala(j, m) {
      if (j.pronto) return;
      if (m.p) j.p = lerFicha(m.p);
      j.pronto = true;
      j.sala = true;
      j.longe = true;
      j.campo = null;
      retoma(j, m.gr);
      const g = grupos.get(j.grupo);
      if (g) contaGrupo(g);
      else manda(j, { t: 'grupo', g: null });
    },
    oi(j, m) {
      // Só na chegada: o recado "campo", que vem logo depois, diz se está numa cripta. A ficha também vem de novo no meio do jogo (nível, arma, roupa),
      // sem o "campo": quem está sozinho na cripta continua fora do mapa, senão aparece uma cópia dele na cidade.
      if (!j.pronto || j.sala) j.longe = false;
      j.sala = false;
      j.p = lerFicha(m.p);
      j.pronto = true;
      if (amigos && !j.am) {
        j.am = (o) => manda(j, o);
        amigos.liga(j.conta, { jogo: 'Realyz Lendas', heroi: () => `${j.p.nome}, nível ${j.p.nivel}`, envia: j.am });
      }
      retoma(j, m.gr);
      gente.forEach((o) => o.conhece.delete(j.id)); // mudou de roupa ou de nível: manda a ficha nova
      if (grupos.has(j.grupo)) contaGrupo(grupos.get(j.grupo));
      troca.suprimentos(j);
      troca.chegou(j);
      contaPremio(j);
    },
    p(j, m) {
      const v = Array.isArray(m.v) ? m.v : [];
      j.x = num(v[0], -60000, 60000); // cada ilha do Lendas fica a 2000 da outra
      j.z = num(v[1], -40000, 40000);
      j.v = [j.x, j.z, num(v[2], -20, 20), int(v[3], 0, 9), ...(Number.isFinite(v[4]) ? [num(v[4], -99, 90)] : [])]; // v[4] = altura de quem está num andar de casa ou castelo
    },
    fala(j, m) {
      const i = int(m.i, 0, FRASES - 1);
      if (agora() - (j.falou || 0) < 1500) return;
      j.falou = agora();
      gente.forEach((o) => o !== j && ((j.dentro && o.grupo === j.grupo && j.grupo) || (!j.dentro && !o.dentro && !j.longe && !o.longe && o.mapa === j.mapa && Math.hypot(o.x - j.x, o.z - j.z) < PERTO)) && manda(o, { t: 'fala', id: j.id, i }));
    },
    // Sinal no mapa: pisca só para a equipe que está na mesma ilha.
    sinal(j, m) {
      if (!j.grupo || agora() - (j.sinalou || 0) < 800) return;
      j.sinalou = agora();
      gente.forEach((o) => o !== j && o.grupo === j.grupo && o.mapa === j.mapa && manda(o, { t: 'sinal', id: j.id, nome: j.p.nome, x: num(m.x, -2000, 2000), z: num(m.z, -2000, 2000) }));
    },
    // Conversa: com quem está perto no mapa ou só com a equipe. Passa pelo filtro de ofensa, golpe e contato.
    chat(j, m) {
      const nao = (why) => manda(j, { t: 'chatnao', c: m.c === 'equipe' ? 'equipe' : 'perto', txt: why });
      const f = filtroJogo(m.txt, moderar);
      const txt = f.txt;
      if (!f.ok && !f.why) return;
      const t = agora();
      j.falas = j.falas.filter((x) => t - x.t < 10000);
      if (j.falas.length >= 5) return nao('Você está mandando mensagens rápido demais. Espere um pouquinho.');
      if (!f.ok) return nao(f.why);
      j.falas.push({ t });
      j.disse = [...j.disse, txt].slice(-6);
      const eq = m.c === 'equipe';
      if (eq && !j.grupo) return nao('Você ainda não tem uma equipe.');
      gente.forEach((o) => {
        if (o === j || o.mudos.has(j.conta)) return;
        const ouve = eq ? o.grupo === j.grupo : !o.dentro && !j.dentro && !j.longe && !o.longe && o.mapa === j.mapa && Math.hypot(o.x - j.x, o.z - j.z) < PERTO;
        if (ouve) manda(o, { t: 'chat', id: j.id, nome: j.p.nome, c: eq ? 'equipe' : 'perto', txt });
      });
      manda(j, { t: 'chat', id: j.id, nome: j.p.nome, c: eq ? 'equipe' : 'perto', txt });
    },
    // Amigos do Realyz que estão nos jogos: lista, conversa particular e pedido de amizade.
    amigos(j) {
      if (amigos) manda(j, amigos.lista(j.conta));
    },
    dm(j, m) {
      if (amigos) amigos.dm(j.conta, m.pa, m.txt);
    },
    amizade(j, m) {
      const o = gente.get(m.id);
      const alvo = o ? o.conta : typeof m.conta === 'string' ? m.conta : null; // conta: responder a um pedido da lista
      if (!amigos || !alvo || alvo === j.conta) return;
      if (!o && !amigos.lista(j.conta).pedidos.some((x) => x.id === alvo)) return;
      if (agora() - (j.pediu || 0) < 1500) return;
      j.pediu = agora();
      const r2 = amigos.pede(j.conta, alvo);
      const nome = o ? o.p.nome : 'Essa pessoa';
      manda(j, { t: 'aviso', txt: r2 === 'amigos' ? `Você e ${nome} agora são amigos.` : r2 ? `Pedido de amizade enviado para ${nome}.` : 'Não deu para adicionar essa pessoa.' });
      if (o && r2 === 'enviado') manda(o, { t: 'pedeamigo', id: j.id, nome: j.p.nome });
      if (o && r2 === 'amigos') manda(o, { t: 'aviso', txt: `Você e ${j.p.nome} agora são amigos.` });
    },
    muda(j, m) {
      const o = gente.get(m.id);
      if (o && o !== j) j.mudos.add(o.conta);
    },
    denuncia(j, m) {
      const o = gente.get(m.id);
      if (!o || o === j || j.denunciou.has(o.conta)) return;
      j.denunciou.add(o.conta);
      j.mudos.add(o.conta);
      if (denunciar) denunciar(j.conta, o.conta, `Realyz Lendas (personagem ${o.p.nome}). Últimas mensagens: ${o.disse.join(' | ') || 'nenhuma'}`.slice(0, 900));
      manda(j, { t: 'aviso', txt: 'Denúncia enviada. Você não vai mais ver as mensagens dessa pessoa.' });
    },
    // Todo mundo que está jogando agora, em qualquer ilha, cripta ou cópia do mapa: é daqui que se chama para a equipe.
    // tempo de resposta: devolve na hora, com o de cada um da equipe junto
    pi(j, m) {
      j.ms = int(m.ms, 0, 60000);
      const g = grupos.get(j.grupo);
      manda(j, { t: 'pi', n: int(m.n, 0, 1e9), ...(g ? { g: Object.fromEntries(g.membros.filter((id) => gente.has(id) && !gente.get(id).ausente).map((id) => [id, gente.get(id).ms || 0])) } : {}) });
    },
    lista(j) {
      manda(j, { t: 'lista', l: [...gente.values()].filter((o) => o !== j && o.pronto && !o.sala).sort((a, b) => (a.mapa !== j.mapa) - (b.mapa !== j.mapa) || Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z)).slice(0, 40).map((o) => ({ ...ficha(o), dentro: o.dentro, equipe: ocupado(o) ? presentes(o).length : 0 })) });
    },
    convida(j, m) {
      const o = gente.get(m.id);
      const g = grupos.get(j.grupo);
      const diz = (txt) => manda(j, { t: 'aviso', txt });
      if (!o || o === j || !o.pronto) return diz('Essa pessoa saiu do jogo.');
      if (g && presentes(j).length >= EQUIPE_MAX) return diz('Sua equipe já tem 7 pessoas.');
      if (o.grupo && (o.grupo === j.grupo || ocupado(o))) return diz(o.grupo === j.grupo ? `${o.p.nome} já está na sua equipe.` : `${o.p.nome} já está em outra equipe.`);
      if ((o.recusou.get(j.conta) || 0) > agora()) return diz(`${o.p.nome} não quer formar equipe agora.`);
      if (agora() - (j.convidou.get(o.id) || 0) < 8000) return diz('Convite enviado. Espere a resposta.');
      j.convidou.set(o.id, agora());
      o.convites.set(j.id, agora() + 30000);
      manda(o, { t: 'convite', de: j.id, nome: j.p.nome, classe: j.p.classe, nivel: j.p.nivel });
      diz(`Convite enviado para ${o.p.nome}.`);
    },
    responde(j, m) {
      const o = gente.get(m.de);
      const vale = (j.convites.get(m.de) || 0) >= agora();
      j.convites.delete(m.de);
      if (m.sim !== true) {
        if (o) {
          j.recusou.set(o.conta, agora() + 120000);
          manda(o, { t: 'aviso', txt: `${j.p.nome} não aceitou o convite.` });
        }
        return;
      }
      const diz = (txt) => manda(j, { t: 'aviso', txt });
      if (!o || !vale) return diz('Esse convite não vale mais.');
      if (j.grupo && (j.grupo === o.grupo || ocupado(j))) return diz('Você já está em uma equipe.');
      let g = grupos.get(o.grupo);
      if (g && !abreVaga(g)) return diz('A equipe já está cheia.');
      if (j.grupo) saiDoGrupo(j); // larga a equipe vazia que tinha ficado
      g = grupos.get(o.grupo);
      if (!g) {
        g = { id: ++seq, lider: o.id, anf: 0, membros: [o.id], dentro: new Set(), chave: novaChave(), espera: 0 };
        grupos.set(g.id, g);
        o.grupo = g.id;
      }
      g.membros.push(j.id);
      j.grupo = g.id;
      j.mapa = o.mapa;
      contaGrupo(g);
      contaCampo(g);
      troca.suprimentos(j);
      troca.mostra(j);
    },
    // Entrar ou sair da conversa por voz da equipe. Quem chega (novo) liga para quem já está.
    voz(j, m) {
      const g = grupos.get(j.grupo);
      if (!g) return manda(j, { t: 'voz', l: [] });
      if (m.on !== true) {
        calaVoz(j);
        return;
      }
      j.voz = true;
      const l = naVoz(g);
      doGrupo(g, { t: 'voz', l }, j.id);
      manda(j, { t: 'voz', l, novo: true, ice: ice ? ice(j.conta) : [] });
    },
    // Recado de ligação entre duas pessoas da mesma equipe que estão na conversa.
    vz(j, m) {
      const o = gente.get(m.pa);
      if (!j.voz || !j.grupo || !o || o === j || !o.voz || o.grupo !== j.grupo || !m.d || typeof m.d !== 'object') return;
      manda(o, { t: 'vz', de: j.id, d: m.d });
    },
    sai: (j) => saiDoGrupo(j),
    tira(j, m) {
      const g = grupos.get(j.grupo);
      const o = gente.get(m.id);
      if (g && o && g.lider === j.id && o !== j && o.grupo === g.id) saiDoGrupo(o);
    },
    // O líder passa a vez: quem lidera carrega o loot da equipe.
    lider(j, m) {
      const g = grupos.get(j.grupo);
      const o = gente.get(m.id);
      if (!g || g.lider !== j.id || !o || o === j || o.grupo !== g.id || o.ausente) return;
      g.lider = o.id;
      contaGrupo(g);
    },
    // Alguém da equipe chegou na porta: todos recebem o chamado com o mesmo desenho de masmorra (semente).
    vai(j, m) {
      const g = grupos.get(j.grupo);
      if (!g || !Number.isInteger(m.fase) || m.fase < 1 || m.fase > 999) return;
      if (g.dentro.size) return manda(j, { t: 'aviso', txt: 'Sua equipe já está em uma masmorra. Espere ela sair.' });
      if (agora() - (g.chamou || 0) < 4000) return;
      g.chamou = agora();
      g.fase = m.fase;
      g.sem = randomInt(1, 2 ** 31 - 1);
      g.quem = new Map();
      g.venceu = 0;
      doGrupo(g, { t: 'vai', fase: g.fase, sem: g.sem, de: j.id });
    },
    dentro(j, m) {
      const g = grupos.get(j.grupo);
      if (!g || m.sem !== g.sem) return manda(j, { t: 'grupo', g: null, tarde: true });
      j.dentro = true;
      j.campo = null;
      g.dentro.add(j.id);
      if (g.venceu !== g.sem) (g.quem = g.quem || new Map()).set(j.conta, j.p.nome);
      if (!g.anf) g.anf = j.id;
      troca.mexeu(j);
      contaGrupo(g);
      contaCampo(g);
      troca.mostra(j);
    },
    // o anfitrião avisa que o chefe caiu: quem estava junto e perdeu a conexão recebe como se tivesse terminado
    venceu(j, m) {
      const g = grupos.get(j.grupo);
      if (!g || !j.dentro || g.anf !== j.id || m.sem !== g.sem || g.venceu === g.sem || !g.quem) return;
      g.venceu = g.sem;
      g.nquem = Math.max(1, Math.min(EQUIPE_MAX, g.quem.size));
      const dentro = new Set([...g.dentro].map((id) => gente.has(id) && gente.get(id).conta));
      for (const c of [...g.quem.keys()]) if (!dentro.has(c)) guardaPremio(g, c);
    },
    pegou(j, m) {
      const g = grupos.get(j.grupo);
      if (g && g.quem && m.sem === g.sem) g.quem.delete(j.conta);
      const l = (premios.get(j.conta) || []).filter((q) => q.sem !== m.sem);
      if (l.length) premios.set(j.conta, l);
      else premios.delete(j.conta);
    },
    fora(j) {
      const g = grupos.get(j.grupo);
      if (g && g.quem && j.dentro) g.quem.delete(j.conta);
      saiDaMasmorra(j);
      troca.mexeu(j);
      if (g) contaGrupo(g);
    },
    // O anfitrião minimizou o jogo: outro da equipe assume os inimigos.
    cede(j) {
      const g = grupos.get(j.grupo);
      if (g && !j.dentro && j.campo != null) {
        j.campoN = ++seqCampo;
        return contaCampo(g);
      }
      if (!g || g.anf !== j.id) return;
      const o = [...g.dentro].find((id) => id !== j.id);
      if (!o) return;
      g.anf = o;
      contaGrupo(g);
    },
    // Chegou numa ilha (i = número dela) ou saiu do mapa aberto (i = -1).
    campo(j, m) {
      const i = Number.isInteger(m.i) && m.i >= 0 && m.i < 100 ? m.i : null;
      j.campo = i;
      j.longe = i === null; // entrou sozinho numa cripta: some do mapa (cada equipe e cada pessoa tem a própria cópia da cripta)
      j.campoN = ++seqCampo;
      troca.mexeu(j);
      contaCampo(grupos.get(j.grupo));
      troca.mostra(j);
    },
    // No mapa aberto: repassa para quem é da equipe e está na mesma ilha.
    dc(j, m) {
      const g = grupos.get(j.grupo);
      if (!g || j.dentro || j.campo == null) return;
      const txt = JSON.stringify({ l: m.l, t: 'd', c: 1, de: j.id });
      for (const o of noCampo(g, j.campo)) if (o !== j) o.envia(txt);
    },
    // Dentro da masmorra: repassa para a equipe (ou só para "pa").
    d(j, m) {
      const g = grupos.get(j.grupo);
      if (!g || !j.dentro) return;
      const pa = m.pa;
      delete m.pa;
      const txt = JSON.stringify({ ...m, t: 'd', de: j.id });
      for (const id of g.dentro) if (id !== j.id && (!pa || pa === id) && gente.has(id)) gente.get(id).envia(txt);
    },
  };

  // conexao = { envia(texto), fecha() }. Devolve { recebe(texto), saiu() }.
  // Os heróis guardados na conta vão direto para o jogo por aqui também, sem depender de o aplicativo repassar.
  // entrou: na conexão. Com um herói recomeçado do zero, o jogo já aberto volta sozinho para a escolha de herói, como se a pessoa
  // tivesse saído e entrado (o jogo faz isso quando chega outra conta). Os outros jogadores não precisam atualizar nada.
  function mandaHerois(j, entrou) {
    if (!herois || !entrou && agora() - (j.hEm || -1e9) < 3000) return;
    j.hEm = agora();
    try {
      const { recomeca, ...h } = herois(j.conta);
      if (entrou && recomeca) {
        manda(j, { t: 'herois', ...h, dono: `${h.dono}-recomeca` });
        manda(j, { t: 'aviso', txt: 'Seu herói recomeçou do nível 0. Toque nele para jogar.' });
      }
      manda(j, { t: 'herois', ...h });
    } catch (e) {}
  }
  function entra(conta, conexao) {
    const velho = porConta.get(conta);
    const volta = velho && grupos.has(velho.grupo) ? velho : null; // estava numa equipe: volta para o mesmo lugar
    if (velho) {
      const fecha = velho.fecha;
      if (!velho.ausente) manda(velho, { t: 'outro' }); // abriu em outro aparelho
      if (volta) {
        if (!velho.ausente) caiu(velho);
        Object.assign(velho, { envia: conexao.envia, fecha: conexao.fecha, ausente: 0, conhece: new Set(), balde: 120, em: agora() });
      } else velho.sair();
      fecha();
    }
    const j = volta || { id: ++seq, conta, envia: conexao.envia, fecha: conexao.fecha, p: lerFicha(null), pronto: false, x: 0, z: 0, v: [0, 0, 0, 0], mapa: novoMapa(), grupo: 0, dentro: false, campo: null, campoN: 0, conhece: new Set(), convites: new Map(), convidou: new Map(), recusou: new Map(), falas: [], disse: [], mudos: new Set(), denunciou: new Set(), balde: 120, em: agora() };
    const vez = (j.vez = {}); // qual conexão está valendo
    j.sair = () => {
      if (gente.get(j.id) !== j) return;
      j.vez = null;
      if (amigos && j.am) amigos.desliga(j.conta, j.am);
      saiDoGrupo(j);
      gente.delete(j.id);
      if (porConta.get(conta) === j) porConta.delete(conta);
    };
    gente.set(j.id, j);
    porConta.set(conta, j);
    manda(j, { t: 'voce', id: j.id, tr: 1, ...(mercado ? { mk: 1 } : {}), ...(casas ? { cs: 1 } : {}), ...(barcos ? { bc: 1 } : {}) }); // tr: este servidor sabe passar itens entre amigos
    mandaHerois(j, true);
    return {
      saiu() {
        if (j.vez !== vez) return; // já voltou por outra conexão
        j.vez = null;
        if (grupos.has(j.grupo)) caiu(j);
        else j.sair();
      },
      recebe(txt) {
        if (j.vez !== vez || txt.length > 16000) return;
        // Limite de mensagens por pessoa (60 por segundo, com folga para rajadas).
        const t = agora();
        j.balde = Math.min(120, j.balde + ((t - j.em) / 1000) * 60);
        j.em = t;
        if (j.balde < 1) return;
        j.balde -= 1;
        let m;
        try {
          m = JSON.parse(txt);
        } catch (e) {
          return;
        }
        if (m && m.t === 'herois') return mandaHerois(j);
        if (!m || typeof m !== 'object' || !Object.hasOwn(acoes, m.t) || (!j.pronto && m.t !== 'oi' && m.t !== 'sala')) return;
        acoes[m.t](j, m);
      },
    };
  }

  // Várias vezes por segundo: cada um recebe quem está perto (a ficha vai só na primeira vez).
  function tique() {
    limpa();
    const fora = [...gente.values()].filter((j) => j.pronto && !j.dentro && !j.longe);
    for (const j of fora) {
      const l = [];
      for (const o of fora) {
        if (o === j || o.mapa !== j.mapa) continue;
        const d = Math.hypot(o.x - j.x, o.z - j.z);
        if (d < PERTO || (o.grupo && o.grupo === j.grupo)) l.push([d - (o.grupo && o.grupo === j.grupo ? 1000 : 0), o]);
      }
      l.sort((a, b) => a[0] - b[0]);
      const vistos = l.slice(0, VISTOS).map((x) => x[1]);
      const novos = vistos.filter((o) => !j.conhece.has(o.id));
      if (novos.length) manda(j, { t: 'q', l: novos.map(ficha) });
      if (vistos.length || j.conhece.size) manda(j, { t: 'm', l: vistos.map((o) => [o.id, ...o.v]) });
      j.conhece = new Set(vistos.map((o) => o.id));
    }
  }
  const timer = passo ? setInterval(tique, passo) : null;
  if (timer && timer.unref) timer.unref();
  const recomeca = (conta) => porConta.has(conta) && !porConta.get(conta).ausente && mandaHerois(porConta.get(conta), true);
  return { itens, bilhete, usar, entra, tique, recomeca, gente, grupos, total: () => gente.size, parar: () => timer && clearInterval(timer) };
}
