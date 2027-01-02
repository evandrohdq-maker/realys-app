// Realyz Lendas: passar itens, potes, comida, runas e ouro entre quem está na mesma equipe e no mesmo lugar.
// Três jeitos: mandar direto (da), largar no chão para a equipe pegar (larga/cata) e a mesa de troca (troca).
// Nada some e nada dobra: quem manda separa a carga no próprio aparelho até o servidor responder "foi" ou "nao", e quem
// recebe confirma cada entrega pelo número ("peguei"). Caiu a conexão no meio: o jogo pergunta como ficou ("como").
import { randomBytes } from 'node:crypto';
import { CHEFES } from './lendasChefes.js';

const COMIDAS = new Set(['maca', 'cogu', 'pao', 'queijo', 'peixe', 'carne', 'ave', 'coelho', 'cervo', 'javali', 'folha', 'seca', 'espeto', 'ensopado', 'brasa', 'magma', 'enguia', 'salam']);
const RUNAS = new Set(['fogo', 'gelo', 'energia', 'terra', 'selva', 'morte', 'sagrado', 'muro', 'desint', 'bfogo', 'bveneno', 'benergia']);
// materiais das masmorras e o que os ofícios fabricam (jogos3d/src/oficios.js)
export const OFICIO = new Set(['ferro', 'mola', 'erva', 'cristal', 'cogm', 'frasco', 'luz', 'seda', 'sombra', 'pena', 'couro', 'almav', 'gazua', 'mini', 'mana9', 'vida9', 'bencao', 'tempera', 'leveza', 'esquiva', 'sumico', 'almas', 'seiva', 'fonte', 'mareb']);
const CLASSES = new Set(['guerreiro', 'elfo', 'mago', 'necro', 'druida', 'paladino', 'ladrao', 'assassino', 'monge']);
const LUGARES = new Set(['arma', 'arm', 'anel', 'bota', 'elmo', 'calca', 'escudo', 'amuleto', 'colar']);
// Campo novo em novoItem() ou atributo novo em COLARES (jogos3d/src/classes.js)? Ponha aqui também, senão o item não pode ser passado.
const CAMPOS = new Set(['id', 's', 'r', 'lv', 'n', 'b', 'a', 'c', 'esc', 't', 'en', 'inf']);
// encanto da encantadora, preso no item (jogos3d/src/encantos9.js): vai junto quando o item troca de dono
const ENCANTO = new Set(['vida', 'mana', 'crit', 'def', 'vel', 'arte', 'mente']);
const limpaEn = (e) => (e && typeof e === 'object' && (ENCANTO.has(e.k) || ehEl(e.k)) && inteiro(e.n, 0, 5) && Number.isFinite(e.s) && e.s > 0 && e.s <= 86400 ? { k: e.k, n: e.n, s: Math.round(e.s) } : null);
const ATR = new Set(['atq', 'vida', 'def', 'mana', 'crit', 'vel', 'magia', 'cura', 'ouro9', 'rmana']);
const PORCENTO = new Set(['crit', 'vel', 'magia', 'cura', 'ouro9', 'rmana']);
export const ehEl = (k) => /^[dp](fogo|gelo|morte|terra|selva|energia|sagrado)$/.test(k); // dano (d) e proteção (p) de elemento
export const CARGA_MAX = 12; // coisas diferentes de uma vez
export const CHAO = 1800000; // o que ninguém pegou do chão some em meia hora; nunca volta sozinho para quem largou
const GUARDA = 86400000; // respostas e entregas pendentes: um dia
const NO_CHAO = 40;
const PERTO = 14; // metros para pedir a troca com quem não é da equipe
const LONGE = 30; // metros para a troca ser desfeita
const inteiro = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

// Um item só com os campos que o jogo conhece; qualquer coisa estranha recusa.
export function limpaItem(i) {
  if (!i || typeof i !== 'object' || !/^[\w-]{4,40}$/.test(i.id) || !LUGARES.has(i.s) || !inteiro(i.r, 0, 4) || !inteiro(i.lv, 0, 1010) || !Object.keys(i).every((k) => CAMPOS.has(k))) return null;
  const n = String(i.n || '').replace(/[<>&"]/g, '').slice(0, 48);
  if (!n || (i.c != null && !CLASSES.has(i.c)) || (i.a != null && !/^[a-z]{2,16}$/.test(i.a)) || (i.t != null && !/^[a-z]{2,16}$/.test(i.t))) return null;
  const b = {};
  for (const [k, v] of Object.entries(i.b && typeof i.b === 'object' ? i.b : {})) {
    if (!(ATR.has(k) || ehEl(k)) || !Number.isFinite(v) || v < 0 || v > (PORCENTO.has(k) || ehEl(k) ? 60 : 40 * (1 + i.lv * 0.14) * 4)) return null; // muito acima do que o jogo sorteia
    b[k] = v;
  }
  return { id: i.id, s: i.s, r: i.r, lv: i.lv, n, b, ...(i.a ? { a: i.a } : {}), ...(i.t ? { t: i.t } : {}), ...(i.c ? { c: i.c } : {}), ...(i.esc ? { esc: 1 } : {}), ...(i.inf ? { inf: 1 } : {}), ...(limpaEn(i.en) ? { en: limpaEn(i.en) } : {}) };
}
// Carga: ['i', item] · ['p', 'v' ou 'm', tamanho, quantos] · ['c', comida, quantas] · ['r', runa, quantas] · ['m', material ou fabricado, quantos] · ['o', ouro]
export function limpaCarga(l, vazia = false) {
  if (!Array.isArray(l) || l.length > CARGA_MAX || (!l.length && !vazia)) return null;
  const vistos = new Set();
  const r = [];
  for (const q of l) {
    if (!Array.isArray(q)) return null;
    let x = null;
    let k = '';
    if (q[0] === 'i') {
      const i = limpaItem(q[1]);
      if (i) [x, k] = [['i', i], 'i' + i.id];
    } else if (q[0] === 'p' && (q[1] === 'v' || q[1] === 'm') && inteiro(q[2], 0, 3) && inteiro(q[3], 1, 9999)) [x, k] = [['p', q[1], q[2], q[3]], `p${q[1]}${q[2]}`];
    else if (q[0] === 'c' && COMIDAS.has(q[1]) && inteiro(q[2], 1, 999)) [x, k] = [['c', q[1], q[2]], 'c' + q[1]];
    else if (q[0] === 'r' && RUNAS.has(q[1]) && inteiro(q[2], 1, 200)) [x, k] = [['r', q[1], q[2]], 'r' + q[1]];
    else if (q[0] === 'm' && OFICIO.has(q[1]) && inteiro(q[2], 1, 999)) [x, k] = [['m', q[1], q[2]], 'm' + q[1]];
    else if (q[0] === 't' && CHEFES.has(q[1]) && inteiro(q[2], 1, 99)) [x, k] = [['t', q[1], q[2]], 't' + q[1]]; // troféu de chefe
    else if (q[0] === 'o' && inteiro(q[1], 1, 1e9)) [x, k] = [['o', q[1]], 'o'];
    if (!x || vistos.has(k)) return null;
    vistos.add(k);
    r.push(x);
  }
  return r;
}

/** m = { agora, gente, grupos, manda }: o que lendasVivo.js já tem */
export function makeTroca({ agora, gente, grupos, manda, itens = null }) {
  const feitos = new Map(); // conta|número -> até quando lembrar
  const fila = new Map(); // conta -> entregas que a pessoa ainda não confirmou
  const mesas = new Map(); // número da mesa -> troca aberta
  let varreu = 0;
  const novo = () => randomBytes(9).toString('hex');
  const numero = (k) => typeof k === 'string' && /^[a-z0-9]{8,32}$/.test(k);
  const jaFoi = (j, k) => feitos.has(`${j.conta}|${k}`);
  const marca = (j, k) => feitos.set(`${j.conta}|${k}`, agora() + GUARDA);
  // conferência (lendasItens.js): só passa o que é mesmo da pessoa
  const confere = (j, c) => (itens && c.length ? itens.confere(j.conta, c, j.p.nivel) : '');
  const passa = (de, para, c) => itens && c.length && itens.passa(de, para, c);
  const nao = (j, k, txt) => manda(j, { t: 'nao', k, txt });

  // mesma equipe e mesmo lugar: a mesma cripta ou a mesma ilha
  const juntos = (a, b) => !!(a && b && a !== b && a.grupo && a.grupo === b.grupo && !a.ausente && !b.ausente && !a.sala && !b.sala && (a.dentro ? b.dentro : !b.dentro && a.campo != null && a.campo === b.campo));
  // trocar vale também com quem não é da equipe: os dois no mapa aberto, na mesma ilha e perto um do outro
  const noMapa = (j) => j.pronto && !j.ausente && !j.sala && !j.dentro && !j.longe && j.campo != null;
  const podem = (a, b, dist) => juntos(a, b) || !!(a && b && a !== b && noMapa(a) && noMapa(b) && a.campo === b.campo && a.mapa === b.mapa && Math.hypot(a.x - b.x, a.z - b.z) <= dist);
  const lugar = (j) => (j.dentro ? 'm' + ((grupos.get(j.grupo) || {}).sem || 0) : j.campo == null ? null : 'c' + j.campo); // sem: cada ida à masmorra tem o seu chão

  function entrega(conta, c, de, por) {
    const e = { e: novo(), c, de, por, ate: agora() + GUARDA };
    if (!fila.has(conta)) fila.set(conta, []);
    fila.get(conta).push(e);
    for (const j of gente.values()) if (j.conta === conta && !j.ausente && j.pronto && !j.sala) manda(j, { t: 'chega', e: e.e, c, de, por });
  }
  // ───── chão da equipe ─────
  const chao = (g) => (g.chao = g.chao || new Map());
  const noLugar = (g, l) => g.membros.map((id) => gente.get(id)).filter((o) => o && !o.ausente && lugar(o) === l);
  function mostra(j) {
    const g = grupos.get(j.grupo);
    if (!g || !g.chao) return;
    const l = lugar(j);
    const v = [...g.chao.values()].filter((q) => q.l === l).map((q) => ({ id: q.id, x: q.x, z: q.z, c: q.c }));
    if (v.length) manda(j, { t: 'chao', l: v });
  }
  function apaga(g, serve) {
    for (const q of [...g.chao.values()]) {
      if (!serve(q)) continue;
      g.chao.delete(q.id);
      noLugar(g, q.l).forEach((o) => manda(o, { t: 'sumiu', id: q.id }));
    }
  }
  // ───── mesa de troca ─────
  const mesaDe = (j) => (j.mesa ? mesas.get(j.mesa) : null);
  function pinta(t) {
    for (const [a, b] of [[t.a, t.b], [t.b, t.a]]) manda(a, { t: 'mesa', k: t.k, v: t.v, com: b.id, nome: b.p.nome, meu: t.of.get(a), dele: t.of.get(b), okM: t.ok.has(a), okD: t.ok.has(b) });
  }
  function acaba(t, txt) {
    if (!mesas.delete(t.k)) return;
    for (const j of [t.a, t.b]) {
      j.mesa = null;
      manda(j, { t: 'trocafim', k: t.k, txt });
    }
  }
  // saiu da equipe, caiu a conexão ou foi para outro lugar
  function mexeu(j) {
    const t = mesaDe(j);
    if (t && !podem(t.a, t.b, LONGE)) acaba(t, 'A troca foi desfeita. Cada um ficou com o que era seu.');
  }

  const acoes = {
    // o que cada um tem de suprimento, para a equipe ver quem está ficando sem
    su(j, m) {
      const v = Array.isArray(m.v) ? m.v.slice(0, 5) : [];
      if (v.length !== 5 || !v.every((n) => Number.isFinite(n))) return;
      j.su = v.map((n) => Math.max(0, Math.min(1e6, Math.round(n * 10) / 10)));
      const g = grupos.get(j.grupo);
      if (g) g.membros.forEach((id) => id !== j.id && gente.has(id) && manda(gente.get(id), { t: 'su', id: j.id, v: j.su }));
    },
    da(j, m) {
      if (!numero(m.k)) return;
      if (jaFoi(j, m.k)) return manda(j, { t: 'foi', k: m.k });
      const c = limpaCarga(m.c);
      const o = gente.get(m.pa);
      if (!c) return nao(j, m.k, 'Não deu para enviar isso.');
      if (!juntos(j, o)) return nao(j, m.k, 'Para passar alguma coisa, o amigo precisa estar na equipe e no mesmo lugar que você.');
      const ruim = confere(j, c);
      if (ruim) return nao(j, m.k, ruim);
      passa(j.conta, o.conta, c);
      marca(j, m.k);
      manda(j, { t: 'foi', k: m.k });
      entrega(o.conta, c, j.p.nome, m.auto ? 'auto' : 'da');
    },
    larga(j, m) {
      if (!numero(m.k)) return;
      if (jaFoi(j, m.k)) return manda(j, { t: 'foi', k: m.k });
      const g = grupos.get(j.grupo);
      const c = limpaCarga(m.c);
      const l = lugar(j);
      if (!c || !g || !l || !Number.isFinite(m.x) || !Number.isFinite(m.z)) return nao(j, m.k, 'Não deu para largar aqui.');
      if (chao(g).size >= NO_CHAO) return nao(j, m.k, 'Já tem coisa demais no chão. Peguem um pouco antes.');
      const ruim = confere(j, c);
      if (ruim) return nao(j, m.k, ruim);
      passa(j.conta, '', c);
      marca(j, m.k);
      const q = { id: novo(), c, x: Math.round(m.x * 10) / 10, z: Math.round(m.z * 10) / 10, l, ate: agora() + CHAO };
      g.chao.set(q.id, q);
      manda(j, { t: 'foi', k: m.k });
      noLugar(g, l).forEach((o) => manda(o, { t: 'chao', l: [{ id: q.id, x: q.x, z: q.z, c, ...(o === j ? { meu: 1 } : { de: j.p.nome }) }] }));
    },
    // o primeiro que chega leva
    cata(j, m) {
      const g = grupos.get(j.grupo);
      const q = g && g.chao && g.chao.get(m.id);
      if (!q || q.l !== lugar(j)) return manda(j, { t: 'sumiu', id: String(m.id).slice(0, 32) });
      g.chao.delete(q.id);
      noLugar(g, q.l).forEach((o) => manda(o, { t: 'sumiu', id: q.id }));
      passa('', j.conta, q.c);
      entrega(j.conta, q.c, '', 'chao');
    },
    peguei(j, m) {
      const l = fila.get(j.conta);
      if (!l) return;
      const r = l.filter((e) => e.e !== m.e);
      if (r.length) fila.set(j.conta, r);
      else fila.delete(j.conta);
    },
    // a conexão voltou: o que eu tinha separado foi ou não foi?
    como(j, m) {
      if (!numero(m.k)) return;
      if (jaFoi(j, m.k)) manda(j, { t: 'foi', k: m.k });
      else if (!mesas.has(m.k) || !mesas.get(m.k).ok.has(j)) nao(j, m.k, '');
    },
    troca(j, m) {
      const o = gente.get(m.id);
      const diz = (txt) => manda(j, { t: 'aviso', txt });
      if (!podem(j, o, PERTO)) return diz('Para trocar, chegue mais perto dessa pessoa.');
      if (o.mudos.has(j.conta) || (o.naoTroca && (o.naoTroca.get(j.conta) || 0) > agora())) return diz(`${o.p.nome} não quer trocar agora.`);
      if (mesaDe(j)) return diz('Você já está em uma troca.');
      if (mesaDe(o)) return diz(`${o.p.nome} já está em uma troca.`);
      if (agora() - (j.pediuT || -1e9) < 3000) return;
      j.pediuT = agora();
      o.trocaDe = { j, ate: agora() + 30000 };
      manda(o, { t: 'pedetroca', de: j.id, nome: j.p.nome, nivel: j.p.nivel });
      diz(`Pedido de troca enviado para ${o.p.nome}.`);
    },
    trocasim(j, m) {
      const p = j.trocaDe;
      j.trocaDe = null;
      const o = p && p.j.id === m.de ? p.j : null;
      if (!o) return;
      if (m.sim !== true) (j.naoTroca = j.naoTroca || new Map()).set(o.conta, agora() + 60000); // recusou: 1 minuto sem novo pedido dessa pessoa
      if (m.sim !== true) return manda(o, { t: 'aviso', txt: `${j.p.nome} não quer trocar agora.` });
      if (p.ate < agora() || !podem(j, o, LONGE) || mesaDe(j) || mesaDe(o)) return manda(j, { t: 'aviso', txt: 'Esse pedido de troca não vale mais.' });
      const t = { k: novo(), v: 0, a: o, b: j, of: new Map([[o, []], [j, []]]), ok: new Set() };
      mesas.set(t.k, t);
      o.mesa = j.mesa = t.k;
      pinta(t);
    },
    // mudou o que está na mesa: os dois precisam aceitar de novo
    poe(j, m) {
      const t = mesaDe(j);
      const c = limpaCarga(m.c, true);
      if (!t || !c) return;
      const ruim = confere(j, c);
      if (ruim) {
        manda(j, { t: 'aviso', txt: ruim });
        return pinta(t);
      }
      t.of.set(j, c);
      t.ok.clear();
      t.v++;
      pinta(t);
    },
    aceita(j, m) {
      const t = mesaDe(j);
      if (!t) return manda(j, { t: 'trocafim', k: String(m.k).slice(0, 32), txt: 'A troca não vale mais.' });
      if (m.k !== t.k || m.v !== t.v) return pinta(t); // aceitou uma mesa que já tinha mudado
      if (!podem(t.a, t.b, LONGE)) return acaba(t, 'Vocês ficaram longe um do outro. Cada um ficou com o que era seu.');
      if (!t.of.get(t.a).length && !t.of.get(t.b).length) return;
      t.ok.add(j);
      if (t.ok.size < 2) return pinta(t);
      if (confere(t.a, t.of.get(t.a)) || confere(t.b, t.of.get(t.b))) return acaba(t, 'A troca não passou na conferência. Cada um ficou com o que era seu.');
      passa(t.a.conta, t.b.conta, t.of.get(t.a));
      passa(t.b.conta, t.a.conta, t.of.get(t.b));
      mesas.delete(t.k);
      for (const [a, b] of [[t.a, t.b], [t.b, t.a]]) {
        a.mesa = null;
        marca(a, t.k);
        manda(a, { t: 'foi', k: t.k, troca: 1 });
        if (t.of.get(b).length) entrega(a.conta, t.of.get(b), b.p.nome, 'troca');
      }
    },
    desiste(j) {
      const t = mesaDe(j);
      if (t) acaba(t, 'A troca foi desfeita. Cada um ficou com o que era seu.');
    },
  };
  return {
    acoes,
    mexeu,
    mostra,
    // entrou no jogo (ou voltou): recebe o que ficou esperando
    chegou(j) {
      (fila.get(j.conta) || []).forEach((e) => manda(j, { t: 'chega', e: e.e, c: e.c, de: e.de, por: e.por }));
    },
    suprimentos(j) {
      const g = grupos.get(j.grupo);
      if (g) g.membros.forEach((id) => { const o = gente.get(id); if (o && o !== j && o.su) manda(j, { t: 'su', id, v: o.su }); });
    },
    limpa() {
      const t = agora();
      for (const g of grupos.values()) if (g.chao && g.chao.size) apaga(g, (q) => q.ate < t);
      if (t - varreu < 60000) return;
      varreu = t;
      for (const [k, ate] of feitos) if (ate < t) feitos.delete(k);
      for (const [c, l] of fila) { const r = l.filter((e) => e.ate >= t); if (r.length) fila.set(c, r); else fila.delete(c); }
    },
  };
}
