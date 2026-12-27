// Realyz Ascensão: o mundo do jogo rodando no servidor (combate, equipe, itens, troca e mercado).
// A página só manda "quero andar para cá", "ataquei", "usei o poder 2". Vida, XP, ouro e itens são contados aqui.
import { randomBytes } from 'node:crypto';
import { newId, now } from '../http.js';
import { tx } from '../db.js';
import { moderateText } from '../moderacaoTexto.js';
import { filtroJogo, ritmo } from '../amigosJogo.js';
import { PASSO, EQUIPE_MAX, BOLSA_MAX, CLASSES, MIRA, MIRA_MAX, CAMPEOES, precoCampeao, nivelMaxCampeao, MONSTROS, MASMORRAS, CHEFES_TORRE, MISSOES, FRASES, POCOES, ESPACOS, servosMax, novoItem, valorItem, xpPara, parteXp, forca, sorteio, mapaCidade, mapaMasmorra, mapaTorre, cabe, anda, visualCerto } from './comum.js';

const R = Math.random, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), arr = (v) => Math.round(v * 100) / 100, pick = (l) => l[Math.floor(R() * l.length)];
const VOLTA_S = 6, CIDADE_MAX = 40, NIVEL_MAX = 60;

export function makeRpg({ db, log = console.error, amigos: rede = null }) {
  const podeFalar = ritmo();
  const nasceu = Date.now(); const online = new Map(), salas = new Map(), equipes = new Map(), trocas = new Map(); // userId → P
  let ids = 1, relogio = null;
  // ───── banco ─────
  const itemDe = (r) => ({ id: r.id, espaco: r.espaco, nome: r.nome, nv: r.nv, rar: r.rar, classe: r.classe, at: JSON.parse(r.at), usando: !!r.usando });
  const bolsa = (uid) => db.prepare('SELECT * FROM rpg_itens WHERE dono = ? AND a_venda = 0 ORDER BY usando DESC, criado DESC').all(uid).map(itemDe);
  const poeItem = (uid, i) => { const id = newId('ri'); db.prepare('INSERT INTO rpg_itens (id, dono, espaco, nome, nv, rar, classe, at, usando, a_venda, criado) VALUES (?,?,?,?,?,?,?,?,0,0,?)').run(id, uid, i.espaco, i.nome, i.nv, i.rar, i.classe, JSON.stringify(i.at), now()); return id; };
  const cabeBolsa = (uid) => db.prepare('SELECT COUNT(*) AS n FROM rpg_itens WHERE dono = ? AND a_venda = 0').get(uid).n < BOLSA_MAX;
  function ouro(uid, d) { const ok = db.prepare('UPDATE rpg_personagens SET ouro = ouro + ? WHERE user_id = ? AND ouro + ? >= 0').run(d, uid, d).changes > 0; const P = online.get(uid); if (ok && P) { P.c.ouro += d; P.sujo = true; } return ok; }
  const relOuro = (P) => { P.c.ouro = db.prepare('SELECT ouro FROM rpg_personagens WHERE user_id = ?').get(P.uid).ouro; P.sujo = true; };
  const salva = (P) => { const c = P.c; db.prepare('UPDATE rpg_personagens SET nivel = ?, xp = ?, torre = ?, missoes = ?, servos = ?, pocoes = ?, campeoes = ?, visto = ? WHERE user_id = ?').run(c.nivel, c.xp, c.torre, JSON.stringify(c.missoes), JSON.stringify(c.servos), JSON.stringify(c.pocoes), JSON.stringify(c.campeoes), now(), P.uid); P.salvo = 0; };
  function carrega(uid) { const r = db.prepare('SELECT * FROM rpg_personagens WHERE user_id = ?').get(uid); return r && { nome: r.nome, classe: r.classe, nivel: r.nivel, xp: r.xp, ouro: r.ouro, torre: r.torre, visual: JSON.parse(r.visual), missoes: JSON.parse(r.missoes), servos: JSON.parse(r.servos), pocoes: JSON.parse(r.pocoes), campeoes: JSON.parse(r.campeoes).filter((q) => Object.hasOwn(CAMPEOES, q.classe)) }; }
  function refaz(P, cheio) { P.itens = bolsa(P.uid); const f = forca(P.c.classe, P.c.nivel, P.itens.filter((i) => i.usando)); const k = P.f ? P.hp / P.f.hp : 1, q = P.f ? P.mp / P.f.mp : 1; P.f = f; P.hp = cheio ? f.hp : Math.min(f.hp, k * f.hp); P.mp = cheio ? f.mp : Math.min(f.mp, q * f.mp); P.sujo = P.sujaBolsa = true; const ar = P.itens.find((i) => i.usando && i.espaco === 'arma'); P.brilho = ar ? ar.rar : 0; }

  // ───── avisos ─────
  const manda = (P, o) => P.con.manda(JSON.stringify(o));
  const todos = (S, o) => { const t = JSON.stringify(o); for (const P of S.jog.values()) P.con.manda(t); };
  const diz = (P, txt, tom) => manda(P, { t: 'diz', txt, tom });
  const fichaP = (P) => ({ id: P.id, g: 'j', nome: P.c.nome, classe: P.c.classe, nv: P.c.nivel, vis: P.c.visual, br: P.brilho, eq: P.eq || null });
  const fichaM = (m) => (m.camp ? { id: m.id, g: 'c', classe: m.camp, nome: CAMPEOES[m.camp].nome, vis: CAMPEOES[m.camp].visual, br: 0, nv: m.nv, dono: m.dono } : { id: m.id, g: m.dono ? 's' : 'm', tipo: m.tipo, nv: m.nv, dono: m.dono || null });
  const chefeDe = (S, m) => [...S.jog.values()].find((P) => P.id === m.dono); // quem levou o servo ou o campeão
  const meu = (P) => { const c = P.c; return { t: 'eu', nv: c.nivel, xp: c.xp, xpn: xpPara(c.nivel), ouro: c.ouro, hpm: P.f.hp, mpm: P.f.mp, f: P.f, pocoes: c.pocoes, missoes: c.missoes, torre: c.torre, servos: c.servos, campeoes: c.campeoes.map((q) => ({ classe: q.classe, nv: q.nv })) }; };

  // ───── salas ─────
  function novaSala(tipo, o = {}) { const S = { id: 's' + ids++, tipo, jog: new Map(), mon: new Map(), proj: [], zonas: [], ab: 0, t: 0, ...o }; salas.set(S.id, S); return S; }
  function cidade() { for (const S of salas.values()) if (S.tipo === 'cidade' && S.jog.size < CIDADE_MAX) return S; return novaSala('cidade', { mapa: mapaCidade(), ab: 9 }); }
  function entra(P, S, x, z) {
    sai(P); P.sala = S; S.vazia = 0; const e = S.mapa.entrada; P.x = x ?? e.x + (R() - 0.5) * 3; P.z = z ?? e.z + (R() - 0.5) * 2; P.mx = P.mz = 0; P.atq = false; P.g = Math.PI; P.morto = 0; P.a = 0; P.buff = {}; P.inv = 2;
    P.pulo = (P.pulo || 0) + 1; P.folego = 3; P.livre = false; // posição nova: o que o aparelho mandou antes disso não vale
    if (S.tipo === 'cidade') { P.hp = P.f.hp; P.mp = P.f.mp; }
    S.jog.set(P.uid, P); manda(P, { t: 'mapa', tipo: S.tipo, sem: S.semente, n: S.n, ab: S.ab, eu: P.id, nome: S.nome || null, masm: S.masm || null, andar: S.andar || null, ents: [...[...S.jog.values()].map(fichaP), ...[...S.mon.values()].map(fichaM)], x: P.x, z: P.z, pulo: P.pulo });
    for (const Q of S.jog.values()) if (Q !== P) manda(Q, { t: 'ent', e: [fichaP(P)] });
    if (S.tipo !== 'cidade') for (const s of P.c.servos.slice(0, servosMax(P.c.nivel))) if (P.c.classe === 'necromante') poeMonstro(S, s.tipo, Math.max(s.nv, P.c.nivel - 1), P.x + (R() - 0.5) * 3, P.z + 1.5, { dono: P.id, duid: P.uid });
    if (S.tipo === 'cidade') { if (P.c.campeoes.some((q) => q.usou)) { P.c.campeoes = P.c.campeoes.filter((q) => !q.usou); salva(P); diz(P, 'Seus campeões cumpriram o contrato e se despediram.'); } } else for (const q of P.c.campeoes) if ((S.equipe || 1) + [...S.mon.values()].filter((m) => m.camp).length < EQUIPE_MAX) { q.usou = true; poeCampeao(S, P, q); }
    P.sujo = true; liga();
  }
  function sai(P) { const S = P.sala; if (!S) return; S.jog.delete(P.uid); P.sala = null; const fora = [P.id]; for (const m of S.mon.values()) if (m.dono === P.id) { S.mon.delete(m.id); fora.push(m.id); } todos(S, { t: 'fora', ids: fora }); if (!S.jog.size && S.tipo !== 'cidade') salas.delete(S.id); if (trocas.has(P.uid)) cancelaTroca(P.uid); }
  function poeMonstro(S, tipo, nv, x, z, o = {}) {
    const b = MONSTROS[tipo], n = Math.max(1, S.equipe || 1), k = o.dono ? 1 : b.chefe ? 1 + 0.75 * (n - 1) : 1 + 0.45 * (n - 1);
    const hp = Math.round(b.hp * (1 + 0.2 * nv) * k * (o.dono ? 0.6 : 1)); const m = { id: 'm' + ids++, tipo, b, nv, x, z, g: 0, hp, hpm: hp, dano: b.dano * (1 + 0.13 * nv) * (o.dono ? 0.8 : 1), cd: R() * 0.8, a: 0, at: 0, lento: 0, preso: 0, esp: 3 + R() * 2, ...o };
    S.mon.set(m.id, m); todos(S, { t: 'ent', e: [fichaM(m)] }); return m;
  }
  function poeCampeao(S, P, { classe, nv }) { // tem cerca de dois terços da força de um herói do mesmo nível
    const b = CAMPEOES[classe], hp = Math.round(b.hp * (1 + 0.15 * nv)), m = { id: 'm' + ids++, camp: classe, b, nv, dono: P.id, duid: P.uid, x: P.x + (R() - 0.5) * 3, z: P.z + 1.2, g: Math.PI, hp, hpm: hp, dano: b.dano * (1 + 0.17 * nv), cd: R(), a: 0, at: 0, lento: 0, preso: 0, esp: 2 + R() * 2 };
    S.mon.set(m.id, m); todos(S, { t: 'ent', e: [fichaM(m)] }); return m;
  }
  // Brado (o "exeta" do cavaleiro): por alguns segundos todos em volta largam o que estão fazendo e vão bater em quem gritou.
  // Quem ataca de longe também vem para perto e luta corpo a corpo; quando acaba, cada um volta ao seu jeito.
  const PUXA_S = 5, puxado = (S, m) => !!(m.isca && m.isca.ate > S.t);
  function puxa(S, quem) { let n = 0; for (const k of alvosDe(S, quem.x, quem.z, 10)) { if (S.mapa.salas && k.sala > S.ab) continue; k.bravo = true; k.isca = { id: quem.id, ate: S.t + PUXA_S }; n++; } return n; }
  // Poder próprio de cada campeão. Devolve se usou.
  function poderCampeao(S, m, a) {
    const perto = alvosDe(S, m.x, m.z, 4.6).filter((k) => !S.mapa.salas || k.sala <= S.ab), fx = (k, r) => todos(S, { t: 'fx', k, x: arr(m.x), z: arr(m.z), r, id: m.id });
    if (m.camp === 'druida') { const l = [...S.jog.values(), ...[...S.mon.values()].filter((q) => q.camp)].filter((q) => !q.morto && q.hp > 0 && dist(q, m) < 10), hm = (q) => (q.f ? q.f.hp : q.hpm); if (!l.some((q) => q.hp < hm(q) * 0.7)) return false; for (const q of l) { const v = Math.round(hm(q) * 0.14 + m.dano * 1.5); q.hp = Math.min(hm(q), q.hp + v); (S.danos = S.danos || []).push([q.id, v, 3]); } fx('cura', 9); return true; }
    if (m.camp === 'guerreiro') { if (!puxa(S, m)) return false; for (const k of perto) fereM(S, k, m.dano * 1.5, null); fx('brado', 10); return true; }
    if (m.camp === 'necromante') { if (!perto.length) return false; for (const k of perto) fereM(S, k, m.dano * 1.9, null); fx('nova', 4.6); return true; }
    if (!a || dist(m, a) > 12) return false; const l = dist(m, a) || 1, v = (n) => ({ x: m.x, z: m.z, vx: ((a.x - m.x) / l) * n, vz: ((a.z - m.z) / l) * n }); m.g = Math.atan2(a.x - m.x, a.z - m.z);
    if (m.camp === 'mago') { // magias em área: mira onde há mais inimigos juntos e alterna meteoro, nevasca e bola de fogo
      let c = a, q = 0; for (const k of alvosDe(S, m.x, m.z, 13)) { if (S.mapa.salas && k.sala > S.ab) continue; const n = alvosDe(S, k.x, k.z, 5).length; if (n > q) { q = n; c = k; } }
      m.vez = ((m.vez ?? -1) + 1) % 3; if (m.vez === 0) zona(S, { k: 'meteoro', m, x: c.x, z: c.z, r: 5.2, dura: 1.05, em: 1, uma: true, dano: m.dano * 4.2, preso: 0.8 }); else if (m.vez === 1) zona(S, { k: 'nevasca', m, x: c.x, z: c.z, r: 5.5, dura: 3.5, cada: 0.5, dano: m.dano * 0.6, lento: 1.5 }); else tiro(S, { k: 'fogo', m, ...v(15), dano: m.dano * 2.2, r: 0.6, explode: 3.8, vida: 0.95 });
    } else tiro(S, { k: 'gelo', m, ...v(22), dano: m.dano * 1.4, r: 0.8, fura: true, lento: 3, vida: 0.75 }); return true;
  }
  function lugar(S, s, perto = 0) { for (let i = 0; i < 40; i++) { const x = s.x + (R() - 0.5) * 2 * (s.w - 2.5), z = s.z + (R() - 0.5) * 2 * (s.h - 2.5); if (cabe(S.mapa, x, z, 1, 99) && S.mapa.pil.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + 1) && [...S.jog.values()].every((P) => Math.hypot(P.x - x, P.z - z) > perto)) return [x, z]; } return [s.x, s.z]; }
  function povoaMasmorra(S) { const d = MASMORRAS[S.masm]; S.mapa.salas.forEach((s, i) => { if (!i) return; const fim = i === S.mapa.salas.length - 1, bota = (t, extra = 0) => { const [x, z] = lugar(S, s); poeMonstro(S, t, d.nv + extra, x, z, { sala: i }); }; if (fim) { poeMonstro(S, d.chefe, d.nv + 2, s.x, s.z - 3, { sala: i }); return; } const q = 4 + Math.min(4, i) + (S.equipe > 1 ? S.equipe - 1 : 0); for (let k = 0; k < q; k++) bota(pick(d.gente), i > 2 ? 1 : 0); if (i === S.mapa.salas.length - 2 || (i > 1 && R() < 0.35)) bota(pick(d.elite), 1); }); }
  function povoaTorre(S) { const f = S.andar, s = S.mapa.salas[0], nv = Math.floor(f * 1.1), tipos = Object.keys(MONSTROS).filter((t) => !MONSTROS[t].esp).slice(0, 2 + Math.ceil(f / 2)); if (f % 5 === 0) { poeMonstro(S, CHEFES_TORRE[(f / 5 - 1) % 4], nv + 1, 0, -6, { sala: 0 }); return; } const q = Math.min(11, 4 + Math.floor(f / 2)) + (S.equipe - 1); for (let k = 0; k < q; k++) { const [x, z] = lugar(S, s, 7); poeMonstro(S, pick(tipos), nv, x, z, { sala: 0 }); } if (f % 3 === 0) { const [x, z] = lugar(S, s, 7); poeMonstro(S, pick(['alfa', 'tecela', 'guardiao', 'xama'].slice(0, 1 + Math.ceil(f / 4))), nv, x, z, { sala: 0 }); } }

  // ───── lutar ─────
  const amigos = (S, P) => S.jog.values();
  const alvosDe = (S, x, z, r) => [...S.mon.values()].filter((m) => !m.dono && m.hp > 0 && Math.hypot(m.x - x, m.z - z) < r + m.b.r);
  function fereM(S, m, v, P, o = {}) {
    if (m.hp <= 0 || m.dono) return; const crit = P && R() * 100 < P.f.crit; v = Math.max(1, Math.round(v * (crit ? 1.8 : 1) * (0.92 + R() * 0.16))); m.hp -= v; m.bravo = true; if (o.lento) m.lento = Math.max(m.lento, o.lento); if (o.preso && !m.b.chefe) m.preso = Math.max(m.preso, o.preso); if (o.preso && m.b.chefe) m.lento = Math.max(m.lento, 1); if (P) { m.odio = m.odio || {}; m.odio[P.id] = (m.odio[P.id] || 0) + v; P.ult = 0; }
    (S.danos = S.danos || []).push([m.id, v, crit ? 1 : 0]); if (m.hp <= 0) morreM(S, m); return v;
  }
  function fereP(S, P, v) { if (P.morto || P.inv > 0) return; const df = P.f.def * (P.buff.brado > 0 ? 1.6 : 1) + (P.buff.brado > 0 ? 8 : 0); v = Math.max(1, Math.round(v * (1 - df / (df + 45 + P.c.nivel * 5)) * (0.9 + R() * 0.2))); P.hp -= v; P.ult = 0; (S.danos = S.danos || []).push([P.id, v, 2]); if (P.hp <= 0) { P.hp = 0; P.morto = VOLTA_S; P.mx = P.mz = 0; P.atq = false; todos(S, { t: 'fx', k: 'caiu', x: P.x, z: P.z }); if ([...S.jog.values()].every((Q) => Q.morto)) { S.fim = 5; todos(S, { t: 'fim', ok: false }); } } }
  function morreM(S, m) {
    m.hp = 0; m.corpo = m.b.esp ? 25 : 1.6; m.a = 9; const c = S.mapa.salas ? m.sala : 0; const vivos = [...S.jog.values()], parte = parteXp(vivos.map((P) => P.c.classe)); const xp = m.b.xp * (1 + 0.17 * m.nv), or = m.b.ouro * (1 + 0.14 * m.nv);
    for (const P of vivos) {
      const dif = P.c.nivel - m.nv, k = dif > 6 ? Math.max(0.15, 1 - (dif - 6) * 0.12) : 1; const gx = Math.max(1, Math.round(xp * parte * k)), go = Math.max(1, Math.round(or * (0.8 + R() * 0.4))); ouro(P.uid, go); let it = null;
      const ch = m.b.chefe ? 1 : m.b.esp ? 0.55 : 0.07; if (R() < ch) { const u = R() + (m.b.chefe ? 0.22 : m.b.esp ? 0.08 : 0), rar = u > 1.12 ? 4 : u > 0.985 ? 3 : u > 0.86 ? 2 : u > 0.55 ? 1 : 0; const e = pick(Object.keys(ESPACOS)); if (cabeBolsa(P.uid)) { it = novoItem(e, Math.max(0, m.nv), rar, R() < 0.7 ? P.c.classe : pick(Object.keys(CLASSES))); it.id = poeItem(P.uid, it); P.itens = bolsa(P.uid); P.sujaBolsa = true; } else diz(P, 'Bolsa cheia: um item ficou para trás.', 'ruim'); }
      if (R() < (m.b.esp ? 0.5 : 0.08)) { const q = R() < 0.6 ? 'vida' : 'mana'; P.c.pocoes[q] = Math.min(99, (P.c.pocoes[q] || 0) + 1); }
      ganhaXp(P, gx); avanca(P, m.tipo); manda(P, { t: 'ganhou', xp: gx, ouro: go, item: it, de: m.id });
    }
    if (S.tipo === 'cidade') return; const resta = [...S.mon.values()].some((q) => !q.dono && q.hp > 0 && q.sala === c); if (resta) return;
    if (S.tipo === 'masmorra') { if (c === S.mapa.salas.length - 1) vence(S); else if (c > 0 && S.ab === c) abre(S, c + 1); } else vence(S);
  }
  function abre(S, n) { S.ab = n; todos(S, { t: 'abre', ab: n }); for (const P of S.jog.values()) if (P.morto) { P.morto = 0; P.hp = P.f.hp * 0.5; P.inv = 2; } }
  function vence(S) { if (S.ok) return; S.ok = true; for (const P of S.jog.values()) { if (P.morto) { P.morto = 0; P.hp = P.f.hp * 0.5; } if (S.tipo === 'torre') { if (S.andar > P.c.torre) { P.c.torre = S.andar; if (S.andar >= 5) avanca(P, 'torre5'); } ganhaXp(P, Math.round((22 + S.andar * 9) * parteXp([...S.jog.values()].map((Q) => Q.c.classe)))); ouro(P.uid, 10 + S.andar * 4); } salva(P); } todos(S, { t: 'fim', ok: true, andar: S.andar || null }); S.fim = S.tipo === 'torre' ? 5 : 45; }
  function ganhaXp(P, v) { const c = P.c; c.xp += v; let subiu = false; while (c.nivel < NIVEL_MAX && c.xp >= xpPara(c.nivel)) { c.xp -= xpPara(c.nivel); c.nivel++; subiu = true; } P.sujo = true; if (subiu) { refaz(P, true); salva(P); if (P.sala) todos(P.sala, { t: 'nivel', id: P.id, nv: c.nivel }); } }
  function avanca(P, alvo) { for (const m of MISSOES) if (m.alvo === alvo && P.c.missoes[m.id] >= 0 && P.c.missoes[m.id] < m.n) { P.c.missoes[m.id]++; P.sujo = true; if (P.c.missoes[m.id] === m.n) diz(P, `Missão pronta: ${m.nome}. Volte à Anciã Mirela.`, 'bom'); } }
  const tiro = (S, o) => { o.id = ids++; o.vida = o.vida || 1.1; S.proj.push(o); todos(S, { t: 'tiro', id: o.id, k: o.k, x: arr(o.x), z: arr(o.z), vx: arr(o.vx), vz: arr(o.vz), vida: arr(o.vida) }); };
  function mira(S, P, alc) { let m = null, q = alc + 1.5; for (const k of S.mon.values()) { if (k.dono || k.hp <= 0 || (S.mapa.salas && k.sala > S.ab)) continue; const d = dist(P, k) - k.b.r - (k.b.esp ? 0.5 : 0); if (d < q) { q = d; m = k; } } return m; }
  // Corrente do Necromante: pega o inimigo mais perto e pula para o próximo mais perto do último, sem atravessar parede.
  const semParede = (S, a, b) => { const n = Math.ceil(dist(a, b) / 0.6); for (let i = 1; i < n; i++) if (!cabe(S.mapa, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.1, S.ab)) return false; return true; };
  function elosDe(S, P, n) { const l = []; let p = P; while (l.length < n) { let b = null, q = l.length ? 6.5 : 11; for (const k of S.mon.values()) { if (k.dono || k.hp <= 0 || l.includes(k) || (S.mapa.salas && k.sala > S.ab)) continue; const d = dist(p, k) - k.b.r; if (d < q && semParede(S, p, k)) { q = d; b = k; } } if (!b) break; l.push(b); p = b; } return l; }
  const ponto = (m) => (Number.isFinite(m.x) && Number.isFinite(m.z) && Math.abs(m.x) < 1e4 && Math.abs(m.z) < 1e4 ? { x: m.x, z: m.z } : null);
  function ataca(S, P) {
    const c = CLASSES[P.c.classe]; P.cd = c.cd * (P.buff.vento > 0 ? 0.6 : 1); const p = P.alvoP, perto = p && mira(S, { x: p.x, z: p.z }, 1.6), m = perto && dist(P, perto) < c.alc + 2 ? perto : p && p.d ? null : mira(S, P, c.alc); if (p && !m && Math.hypot(p.x - P.x, p.z - P.z) > 0.3) P.g = Math.atan2(p.x - P.x, p.z - P.z); if (m) P.g = Math.atan2(m.x - P.x, m.z - P.z); P.a = 1; P.at = 0.35; P.golpe = (P.golpe || 0) + 1; const dx = Math.sin(P.g), dz = Math.cos(P.g);
    if (!c.proj) { for (const k of alvosDe(S, P.x + dx * 1.2, P.z + dz * 1.2, c.alc * 0.78)) fereM(S, k, P.f.dano, P); return; }
    tiro(S, { k: P.c.classe, P, x: P.x + dx * 0.6, z: P.z + dz * 0.6, vx: dx * c.proj, vz: dz * c.proj, dano: P.f.dano, r: 0.5, vida: (c.alc + 2) / c.proj });
  }
  const zona = (S, z) => { S.zonas.push(z); todos(S, { t: 'zona', k: z.k, x: arr(z.x), z: arr(z.z), r: z.r, dura: z.dura, em: z.em || 0, seg: z.P && z.segue ? z.P.id : null }); };
  function poder(S, P, i, em) { // em = onde a pessoa mirou no chão (sem isso, mira sozinho no inimigo mais perto)
    const h = CLASSES[P.c.classe].hab[i]; if (!h || P.morto || S.tipo === 'cidade') return; if (P.c.nivel < h.nv) return diz(P, `${h.nome} abre no nível ${h.nv}.`); if (P.hcd[i] > 0) return; if (P.mp < h.mp) return diz(P, 'Falta mana.', 'ruim');
    const D = P.f.dano, L = em && MIRA[h.id] ? Math.hypot(em.x - P.x, em.z - P.z) : 0, mirou = L > 0.3, k0 = mirou ? Math.min(1, MIRA_MAX / L) : 0, m = mirou ? { x: P.x + (em.x - P.x) * k0, z: P.z + (em.z - P.z) * k0 } : mira(S, P, 13); if (m && MIRA[h.id]) P.g = Math.atan2(m.x - P.x, m.z - P.z); const dx = Math.sin(P.g), dz = Math.cos(P.g), alvo = m && dist(P, m) < MIRA_MAX + 0.1 ? { x: m.x, z: m.z } : { x: P.x + dx * 6, z: P.z + dz * 6 }; const fx = (k, x = P.x, z = P.z, r = 1) => todos(S, { t: 'fx', k, x: arr(x), z: arr(z), r, id: P.id });
    if (h.id === 'erguer') { const co = [...S.mon.values()].filter((q) => !q.dono && q.hp <= 0 && q.b.esp && q.corpo > 0 && !q.usado && dist(P, q) < 7)[0]; if (!co) return diz(P, 'Chegue perto de um inimigo especial caído.'); co.usado = true; co.corpo = 0.1; const mx = servosMax(P.c.nivel); P.c.servos.push({ tipo: co.tipo, nv: co.nv }); while (P.c.servos.length > mx) { const v = P.c.servos.shift(); const sm = [...S.mon.values()].find((q) => q.dono === P.id && q.tipo === v.tipo); if (sm) { S.mon.delete(sm.id); todos(S, { t: 'fora', ids: [sm.id] }); } } poeMonstro(S, co.tipo, co.nv, co.x, co.z, { dono: P.id, duid: P.uid }); fx('erguer', co.x, co.z, 2.5); diz(P, `${co.b.nome} agora luta por você.`, 'bom'); P.sujo = true; }
    const elos = h.id === 'dreno' ? elosDe(S, P, 4) : null; if (elos && !elos.length) return diz(P, 'Nenhum inimigo por perto para prender na corrente.'); if (elos) P.g = Math.atan2(elos[0].x - P.x, elos[0].z - P.z);
    P.mp -= h.mp; P.hcd[i] = h.cd; P.a = 2; P.at = 0.45; P.golpe = (P.golpe || 0) + 1;
    switch (h.id) {
      case 'giro': for (const k of alvosDe(S, P.x, P.z, 3.6)) fereM(S, k, D * 1.8, P); fx('giro', P.x, P.z, 3.6); break;
      case 'investida': { const x0 = P.x, z0 = P.z; for (let q = 0; q < 14; q++) anda(S.mapa, P, dx * 0.55, dz * 0.55, 0.45, S.ab); for (const k of [...S.mon.values()]) { if (k.dono || k.hp <= 0) continue; const L = dist(P, { x: x0, z: z0 }) || 1, t = Math.max(0, Math.min(1, ((k.x - x0) * (P.x - x0) + (k.z - z0) * (P.z - z0)) / (L * L))); if (Math.hypot(x0 + (P.x - x0) * t - k.x, z0 + (P.z - z0) * t - k.z) < 1.8 + k.b.r) fereM(S, k, D * 1.6, P, { preso: 1.1 }); } P.pulo = (P.pulo || 0) + 1; fx('investida', x0, z0, dist(P, { x: x0, z: z0 })); break; }
      case 'brado': for (const Q of S.jog.values()) if (dist(P, Q) < 12) Q.buff.brado = 6; for (const k of alvosDe(S, P.x, P.z, 9)) { k.odio = k.odio || {}; k.odio[P.id] = Math.max(0, ...Object.values(k.odio)) + 60 + D * 3; k.bravo = true; } puxa(S, P); fx('brado', P.x, P.z, 10); break;
      case 'gelo': tiro(S, { k: 'gelo', P, x: P.x, z: P.z, vx: dx * 22, vz: dz * 22, dano: D * 1.7, r: 0.8, fura: true, lento: 3, vida: 0.75 }); break;
      case 'chuva': zona(S, { k: 'chuva', P, x: alvo.x, z: alvo.z, r: 3.6, dura: 3, cada: 0.45, dano: D * 0.6 }); break;
      case 'vento': P.buff.vento = 5; fx('vento'); break;
      case 'fogo': tiro(S, { k: 'fogo', P, x: P.x, z: P.z, vx: dx * 15, vz: dz * 15, dano: D * 2.7, r: 0.6, explode: 4.2, vida: mirou ? Math.max(0.1, Math.min(L, MIRA_MAX) / 15) : 0.95 }); break;
      case 'nevasca': zona(S, { k: 'nevasca', P, x: P.x, z: P.z, r: 6.5, dura: 3.5, cada: 0.5, dano: D * 0.75, lento: 1.5, segue: true }); break;
      case 'meteoro': zona(S, { k: 'meteoro', P, x: alvo.x, z: alvo.z, r: 6, dura: 1.05, em: 1, uma: true, dano: D * 6, preso: 0.8 }); break;
      case 'cura': for (const Q of S.jog.values()) if (!Q.morto && dist(P, Q) < 9) { const v = Math.round(Q.f.hp * 0.2 + D * 2.2); Q.hp = Math.min(Q.f.hp, Q.hp + v); (S.danos = S.danos || []).push([Q.id, v, 3]); } for (const q of S.mon.values()) if (q.camp && q.hp > 0 && dist(P, q) < 9) { const v = Math.round(q.hpm * 0.2 + D * 2.2); q.hp = Math.min(q.hpm, q.hp + v); (S.danos = S.danos || []).push([q.id, v, 3]); } fx('cura', P.x, P.z, 9); break;
      case 'raizes': zona(S, { k: 'raizes', P, x: alvo.x, z: alvo.z, r: 4, dura: 2.2, uma: true, em: 0.1, dano: D * 1.2, preso: 2.4 }); break;
      case 'espinhos': zona(S, { k: 'espinhos', P, x: P.x, z: P.z, r: 3.2, dura: 6, cada: 0.5, dano: D * 0.55, segue: true }); break;
      case 'dreno': { // três puxões: cada um fere todos os presos e devolve parte em vida
        todos(S, { t: 'fx', k: 'corrente', x: arr(P.x), z: arr(P.z), r: 2, id: P.id, ids: elos.map((k) => k.id) });
        for (let w = 0; w < 3; w++) (S.adia = S.adia || []).push({ em: 0.05 + w * 0.26, f: () => { if (P.morto || P.sala !== S) return; let v = 0; elos.forEach((k, n) => { v += fereM(S, k, D * 0.75 * 0.88 ** n, P, { lento: 1 }) || 0; }); v = Math.round(Math.min(v * 0.35, P.f.hp * 0.12)); if (v > 0) { P.hp = Math.min(P.f.hp, P.hp + v); (S.danos = S.danos || []).push([P.id, v, 3]); } } });
        break;
      }
      case 'nova': for (const k of alvosDe(S, P.x, P.z, 5.2)) fereM(S, k, D * 2.6, P); fx('nova', P.x, P.z, 5.2); break;
      default:
    }
  }
  // Caminho entre as salas: em linha reta quando dá; se há parede no meio, vai pelo corredor.
  const ondeSala = (M, e) => { const k = M.salas.findIndex((s) => Math.abs(e.x - s.x) <= s.w && Math.abs(e.z - s.z) <= s.h); if (k >= 0) return k; const c = M.rects.find((q) => q.cor && e.x >= q.x0 && e.x <= q.x1 && e.z >= q.z0 && e.z <= q.z1); return c ? c.s - 0.5 : -1; };
  function rumo(S, m, t, r) {
    const M = S.mapa; if (S.tipo !== 'masmorra') return t; const a = ondeSala(M, m), b = ondeSala(M, t); if (a < 0 || b < 0 || a === b) return t;
    const L = dist(m, t), n = Math.ceil(L / 0.6); let livre = true; for (let i = 1; i < n && livre; i++) livre = cabe(M, m.x + ((t.x - m.x) * i) / n, m.z + ((t.z - m.z) * i) / n, r, S.ab); if (livre) return t;
    const sobe = b > a, c = Number.isInteger(a) ? (sobe ? a + 1 : a) : a + 0.5, q = M.rects.find((k) => k.cor && k.s === c); if (!q) return t;
    const de = M.salas[sobe ? c - 1 : c], para = M.salas[sobe ? c : c - 1], ex = q.cor === 'x', eixo = ex ? (q.z0 + q.z1) / 2 : (q.x0 + q.x1) / 2, fora = Math.abs((ex ? m.z : m.x) - eixo), sg = Math.sign(ex ? para.x - de.x : para.z - de.z);
    const ini = ex ? de.x + sg * (de.w - 1.5) : de.z + sg * (de.h - 1.5), fim = ex ? para.x - sg * (para.w - 2) : para.z - sg * (para.h - 2), v = Number.isInteger(a) && fora > 0.9 ? ini : fim; return ex ? { x: v, z: eixo } : { x: eixo, z: v };
  }
  const quemPega = (S, m) => { let a = null, q = 1e9; if (m.dono) { const d = chefeDe(S, m), ds = d && m.camp && S.mapa.salas ? ondeSala(S.mapa, d) : -1; for (const k of S.mon.values()) { if (k.dono || k.hp <= 0 || k.sala > S.ab) continue; const v = dist(m, k); if (v < q && (!d || dist(d, k) < 14 || (ds > 0 && k.sala === ds))) { q = v; a = k; } } return a; } if (m.isca) { const k = S.mon.get(m.isca.id) || S.jog.get(m.isca.id) || [...S.jog.values()].find((P) => P.id === m.isca.id); if (k && !k.morto && k.hp > 0 && puxado(S, m)) return k; m.isca = null; } for (const P of S.jog.values()) { if (P.morto) continue; const v = dist(m, P) - Math.min(9, ((m.odio && m.odio[P.id]) || 0) / 25); if (v < q) { q = v; a = P; } } for (const k of S.mon.values()) if (k.dono && k.hp > 0) { const v = dist(m, k) + (k.camp === 'guerreiro' ? -4 : 1.5); if (v < q) { q = v; a = k; } } return a; };
  function golpeia(S, m, a, v) { if (a.uid) fereP(S, a, v); else if (m.dono) fereM(S, a, v, m.camp ? null : chefeDe(S, m)); else if (a.camp) { v = Math.round(v * (a.camp === 'guerreiro' ? 0.5 : 0.75)); a.hp -= v; (S.danos = S.danos || []).push([a.id, v, 2]); if (a.hp <= 0) { a.hp = 0; a.volta = 14; a.a = 9; a.at = 0; todos(S, { t: 'fx', k: 'caiu', x: a.x, z: a.z }); } } else { a.hp -= Math.round(v * 0.6); if (a.hp <= 0) { S.mon.delete(a.id); todos(S, { t: 'fx', k: 'sombra', x: a.x, z: a.z }); todos(S, { t: 'fora', ids: [a.id] }); } } }
  function viveM(S, m, d) {
    if (m.camp && m.hp <= 0) { if ((m.volta -= d) <= 0) { m.hp = Math.round(m.hpm * 0.5); m.a = 0; } return; }
    if (m.hp <= 0) { m.corpo -= d; if (m.corpo <= 0) { S.mon.delete(m.id); todos(S, { t: 'fora', ids: [m.id] }); } return; }
    if (m.at > 0 && (m.at -= d) <= 0) m.a = 0; m.cd -= d; if (m.lento > 0) m.lento -= d; if (m.preso > 0) { m.preso -= d; return; }
    if (!m.dono && S.mapa.salas && m.sala > S.ab) return; const a = quemPega(S, m), b = m.b, anda1 = (tx, tz, k = 1) => { ({ x: tx, z: tz } = rumo(S, m, { x: tx, z: tz }, Math.min(b.r, 0.9))); const q = Math.hypot(tx - m.x, tz - m.z) || 1, v = b.vel * k * (m.lento > 0 ? 0.45 : 1) * d; m.g = Math.atan2(tx - m.x, tz - m.z); anda(S.mapa, m, ((tx - m.x) / q) * Math.min(v, q), ((tz - m.z) / q) * Math.min(v, q), Math.min(b.r, 0.9), S.ab); if (!m.at) m.a = 3; };
    if (m.dono) { const P = chefeDe(S, m); m.hp = Math.min(m.hpm, m.hp + m.hpm * (m.camp && !a ? 0.05 : 0.015) * d); if (m.camp && (m.esp -= d) <= 0) { if (poderCampeao(S, m, a)) { m.esp = m.b.esp; m.a = 2; m.at = 0.5; m.cd = 0.7; return; } m.esp = 0.5; } if (P && (!a || dist(P, m) > (m.camp ? 24 : 15))) { if (dist(P, m) > (m.camp ? 28 : 22)) { m.x = P.x; m.z = P.z; } if (dist(P, m) > 3.2) anda1(P.x, P.z, 1.25); else if (!m.at) m.a = 0; return; } }
    if (!a) { if (!m.at) m.a = 0; return; } const q = dist(m, a) - (a.b ? a.b.r : 0.45); if (!m.bravo && !m.dono && q > 13) { if (!m.at) m.a = 0; return; } m.bravo = true;
    if (b.chefe && !m.dono && (m.esp -= d) <= 0) { m.esp = 5.2 - (m.hp < m.hpm / 2 ? 1.4 : 0); const k = R(); m.a = 2; m.at = 1; m.cd = 1.3; const lista = [...S.jog.values()].filter((P) => !P.morto); if (k < 0.3 && [...S.mon.values()].filter((x) => !x.dono && x.hp > 0).length < 5) { for (let i = 0; i < 2; i++) { const an = R() * 6.28; const x = m.x + Math.cos(an) * 4, z = m.z + Math.sin(an) * 4; if (cabe(S.mapa, x, z, 1, S.ab)) poeMonstro(S, b.chama, Math.max(0, m.nv - 1), x, z, { sala: m.sala, bravo: true }); } todos(S, { t: 'fx', k: 'rugido', x: m.x, z: m.z, r: 6 }); } else if (b.sopro && k < 0.7) { m.g = Math.atan2(a.x - m.x, a.z - m.z); for (let i = 1; i <= 4; i++) zona(S, { k: 'sopro', m, x: m.x + Math.sin(m.g) * i * 2.7, z: m.z + Math.cos(m.g) * i * 2.7, r: 1.3 + i * 0.35, em: 0.9 + i * 0.08, dura: 1 + i * 0.08, uma: true, dano: m.dano * 1.5 }); } else for (const P of lista) zona(S, { k: 'aviso', m, x: P.x, z: P.z, r: 2.8, em: 1.05, dura: 1.1, uma: true, dano: m.dano * 1.7 }); return; }
    if (m.at > 0.25) return; const corpo = !m.dono && b.proj && puxado(S, m), alc = corpo ? b.r + 1.4 : b.alc; if (q > alc) anda1(a.x, a.z, corpo ? 1.5 : 1); else { m.g = Math.atan2(a.x - m.x, a.z - m.z); if (m.cd <= 0) { m.cd = b.cd * (m.lento > 0 ? 1.6 : 1); m.a = 1; m.at = 0.55; if (b.proj && !corpo) { const l = Math.hypot(a.x - m.x, a.z - m.z) || 1; tiro(S, { k: m.camp || (m.dono ? 'sombra' : m.tipo), m, x: m.x, z: m.z, vx: ((a.x - m.x) / l) * b.proj, vz: ((a.z - m.z) / l) * b.proj, dano: m.dano, r: 0.6, vida: 1.2 }); } else (S.adia = S.adia || []).push({ em: 0.28, f: () => { if (m.hp > 0 && !m.preso && dist(m, a) - (a.b ? a.b.r : 0.45) < alc + 0.7) golpeia(S, m, a, m.dano); } }); } else if (!m.at) m.a = 0; }
    for (const k of S.mon.values()) if (k !== m && k.hp > 0) { const v = dist(m, k), w = (m.b.r + k.b.r) * 0.85; if (v < w && v > 1e-3) anda(S.mapa, m, ((m.x - k.x) / v) * (w - v) * 0.3, ((m.z - k.z) / v) * (w - v) * 0.3, Math.min(b.r, 0.9), S.ab); }
  }
  // Quem fica parado na sala vazia chama mais criaturas (só nas salas já vencidas, para não travar o caminho).
  function renasce(S, d) {
    if (S.tipo !== 'masmorra' || S.ok || S.fim > 0) return; const vivos = [...S.jog.values()].filter((P) => !P.morto), mons = [...S.mon.values()].filter((m) => !m.dono && m.hp > 0 && m.sala <= S.ab); if (!vivos.length || mons.some((m) => vivos.some((P) => dist(P, m) < 17))) { S.quieto = 0; return; } S.quieto = (S.quieto || 0) + d; if (S.quieto < 13 || mons.length > 9) return; S.quieto = 0;
    const P = pick(vivos); let i = 0, q = 1e9; S.mapa.salas.forEach((s, k) => { const v = Math.hypot(s.x - P.x, s.z - P.z); if (k > 0 && k < S.ab && v < q) { q = v; i = k; } }); if (!i || q > 22) return; const D = MASMORRAS[S.masm]; for (let k = 0; k < 3; k++) { const [x, z] = lugar(S, S.mapa.salas[i], 5); poeMonstro(S, pick(D.gente), D.nv, x, z, { sala: i, bravo: true }); } if (!S.avisou) { S.avisou = true; todos(S, { t: 'diz', txt: 'Quem fica parado chama os bichos. Continue avançando!' }); }
  }
  // O herói anda na hora no aparelho e manda onde está; aqui só se confere se dava para chegar lá (parede e velocidade).
  // Assim, se a internet ou o celular engasga, ninguém é puxado para trás nem aparece em outro lugar.
  function segue(P, m) {
    if (m.n !== P.pulo) return; P.livre = true; const S = P.sala, L = Math.hypot(m.px - P.x, m.pz - P.z); if (L < 0.005) return;
    const n = Math.max(1, Math.ceil(Math.min(L, 40) / 0.4)), k = Math.min(1, Math.max(0, P.folego) / L), dx = ((m.px - P.x) * k) / n, dz = ((m.pz - P.z) * k) / n; for (let i = 0; i < n; i++) anda(S.mapa, P, dx, dz, 0.45, S.ab);
    P.folego -= L * k; if (Math.hypot(m.px - P.x, m.pz - P.z) > 1.2) P.pulo++; // não dava: o aparelho volta para cá
  }
  function passo(S, d) {
    renasce(S, d);
    S.t += d; if (S.adia) S.adia = S.adia.filter((k) => ((k.em -= d) <= 0 ? (k.f(), false) : true));
    for (const P of S.jog.values()) {
      const c = CLASSES[P.c.classe]; const vm = c.vel * (P.buff.vento > 0 ? 1.5 : 1) * 1.12; P.folego = Math.min(vm * 2.5, (P.folego || 0) + vm * d); for (const k in P.buff) if (P.buff[k] > 0) P.buff[k] -= d; if (P.inv > 0) P.inv -= d; P.cd -= d; for (let i = 0; i < 3; i++) if (P.hcd[i] > 0) P.hcd[i] -= d; if (P.pcd > 0) P.pcd -= d; if (P.at > 0 && (P.at -= d) <= 0) P.a = 0; P.salvo += d; if (P.salvo > 15) salva(P);
      if (P.morto) { if (P.morto > 0.1) P.morto = Math.max(0.1, P.morto - d); P.a = 9; continue; } P.ult = (P.ult || 0) + d; P.mp = Math.min(P.f.mp, P.mp + P.f.mp * 0.022 * d + 0.6 * d); if (P.ult > 5) P.hp = Math.min(P.f.hp, P.hp + P.f.hp * 0.04 * d);
      if (P.mx || P.mz) { const v = c.vel * (P.buff.vento > 0 ? 1.5 : 1) * (P.at > 0.1 && P.a === 1 && !c.proj ? 0.55 : 1) * d; if (!(P.at > 0.12)) P.g = Math.atan2(P.mx, P.mz); if (!P.livre) anda(S.mapa, P, P.mx * v, P.mz * v, 0.45, S.ab); if (!(P.at > 0)) P.a = 3; } else if (P.a === 3) P.a = 0;
      if (P.atq && P.cd <= 0 && S.tipo !== 'cidade') ataca(S, P);
    }
    for (const m of [...S.mon.values()]) viveM(S, m, d);
    S.proj = S.proj.filter((p) => { p.vida -= d; if (p.vida <= 0) { if (p.explode) estoura(S, p); return false; } const n = 3; for (let i = 0; i < n; i++) { p.x += (p.vx * d) / n; p.z += (p.vz * d) / n; if (!cabe(S.mapa, p.x, p.z, 0.1, S.ab) || S.mapa.pil.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r)) { if (p.explode) estoura(S, p); todos(S, { t: 'some', id: p.id, x: arr(p.x), z: arr(p.z) }); return false; } const doJ = p.P || (p.m && p.m.dono); if (doJ) { for (const k of alvosDe(S, p.x, p.z, p.r)) { if (p.ja && p.ja.has(k.id)) continue; if (S.mapa.salas && k.sala > S.ab) continue; if (p.explode) { estoura(S, p); todos(S, { t: 'some', id: p.id, x: arr(p.x), z: arr(p.z) }); return false; } fereM(S, k, p.dano, p.P || (p.m.camp ? null : chefeDe(S, p.m)), { lento: p.lento }); if (!p.fura) { todos(S, { t: 'some', id: p.id, x: arr(p.x), z: arr(p.z) }); return false; } (p.ja = p.ja || new Set()).add(k.id); } } else { const a = [...S.jog.values()].find((P) => !P.morto && Math.hypot(P.x - p.x, P.z - p.z) < p.r + 0.45) || [...S.mon.values()].find((k) => k.dono && k.hp > 0 && Math.hypot(k.x - p.x, k.z - p.z) < p.r + k.b.r); if (a) { golpeia(S, p.m, a, p.dano); todos(S, { t: 'some', id: p.id, x: arr(p.x), z: arr(p.z) }); return false; } } } return true; });
    S.zonas = S.zonas.filter((z) => { z.t = (z.t || 0) + d; if (z.segue && z.P) { if (z.P.morto || z.P.sala !== S) return false; z.x = z.P.x; z.z = z.P.z; } const bate = () => { if (z.P || z.m.camp) for (const k of alvosDe(S, z.x, z.z, z.r)) fereM(S, k, z.dano, z.P || null, { lento: z.lento, preso: z.preso }); else if (z.m.hp > 0) for (const P of S.jog.values()) if (Math.hypot(P.x - z.x, P.z - z.z) < z.r + 0.2) fereP(S, P, z.dano); }; if (z.uma) { if (!z.foi && z.t >= z.em) { z.foi = true; bate(); } } else { z.p = (z.p || 0) + d; if (z.p >= z.cada) { z.p = 0; bate(); } } return z.t < z.dura; });
    if (S.fim > 0 && (S.fim -= d) <= 0) { const l = [...S.jog.values()]; if (S.ok && S.tipo === 'torre') { const N = salaTorre(S.andar + 1, l.length, S.eq); l.forEach((P) => entra(P, N)); salas.delete(S.id); } else { l.forEach((P) => { P.hp = P.f.hp; entra(P, cidade()); }); salas.delete(S.id); } return; }
    const j = [...S.jog.values()].map((P) => [P.id, arr(P.x), arr(P.z), arr(P.g), Math.ceil(P.hp), P.f.hp, P.a, P.golpe || 0, (P.buff.brado > 0 ? 1 : 0) + (P.buff.vento > 0 ? 2 : 0)]), m = [...S.mon.values()].filter((q) => !S.mapa.salas || q.dono || q.sala <= S.ab + 1).map((q) => [q.id, arr(q.x), arr(q.z), arr(q.g), Math.max(0, Math.ceil(q.hp)), q.hpm, q.a, (q.lento > 0 ? 1 : 0) + (q.preso > 0 ? 2 : 0) + (q.hp <= 0 && q.b.esp && !q.usado ? 4 : 0) + (q.hp > 0 && puxado(S, q) ? 8 : 0)]);
    const base = JSON.stringify({ t: 's', j, m, d: S.danos || undefined }).slice(0, -1); S.danos = null; for (const P of S.jog.values()) { P.con.manda(`${base},"p":[${arr(P.mp)},${P.hcd.map((x) => arr(Math.max(0, x))).join()},${arr(Math.max(0, P.pcd || 0))},${arr(P.morto)},${P.pulo || 0}]}`); if (P.sujo) { P.sujo = false; manda(P, meu(P)); } if (P.sujaBolsa) { P.sujaBolsa = false; manda(P, { t: 'bolsa', itens: P.itens }); } }
  }
  function estoura(S, p) { for (const k of alvosDe(S, p.x, p.z, p.explode)) if (!(S.mapa.salas && k.sala > S.ab)) fereM(S, k, p.dano, p.P); todos(S, { t: 'fx', k: 'explode', x: arr(p.x), z: arr(p.z), r: p.explode }); }
  function liga() { if (relogio) return; let ult = Date.now(); relogio = setInterval(() => { const t = Date.now(); let n = Math.min(3, Math.round((t - ult) / (PASSO * 1000))) || 1; ult = t; for (const S of [...salas.values()]) { if (!S.jog.size) { if (S.tipo !== 'cidade' || salas.size > 1) salas.delete(S.id); continue; } try { for (let i = 0; i < n && S.jog.size; i++) passo(S, PASSO); } catch (e) { log('[ascensao]', e); } } if (!online.size) { clearInterval(relogio); relogio = null; salas.clear(); } }, PASSO * 1000); if (relogio.unref) relogio.unref(); }

  // ───── masmorra, torre e equipe ─────
  const semente = () => randomBytes(4).readUInt32LE(0);
  function salaTorre(f, n, eq) { const s = semente(), S = novaSala('torre', { semente: s, andar: f, mapa: mapaTorre(s), equipe: n, eq, nome: `Torre · andar ${f}`, ab: 0 }); povoaTorre(S); return S; }
  function aventura(P, onde, junto, andar) {
    if (!P.sala || P.sala.tipo !== 'cidade') return; const E = junto && equipes.get(P.eq), l = E ? E.gente.map((u) => online.get(u)).filter((Q) => Q && Q.sala && Q.sala.tipo === 'cidade') : [P]; if (E && E.lider !== P.uid) return diz(P, 'Só o líder da equipe abre o portal.'); let S;
    if (onde === 'torre') { const max = Math.min(...l.map((Q) => Q.c.torre)) + 1; S = salaTorre(Math.max(1, Math.min(max, Number(andar) || max)), l.length, P.eq); } else { const d = Object.hasOwn(MASMORRAS, onde) && MASMORRAS[onde]; if (!d) return; const fraco = l.find((Q) => Q.c.nivel < d.nv); if (fraco) return diz(P, `${fraco === P ? 'Você precisa' : fraco.c.nome + ' precisa'} do nível ${d.nv} para entrar.`, 'ruim'); const s = semente(); S = novaSala('masmorra', { semente: s, n: d.salas, masm: onde, nome: d.nome, mapa: mapaMasmorra(s, d.salas), equipe: l.length, eq: P.eq, ab: 1 }); povoaMasmorra(S); }
    l.forEach((Q) => entra(Q, S));
  }
  const vistaE = (E) => ({ id: E.id, lider: E.lider, aberta: E.aberta, gente: E.gente.map((u) => { const P = online.get(u); return P && { id: P.id, nome: P.c.nome, classe: P.c.classe, nv: P.c.nivel, lider: u === E.lider }; }).filter(Boolean) });
  function contaE(E) { const v = vistaE(E); v.k = E.k = E.k || randomBytes(18).toString('base64url'); v.xp = parteXp(v.gente.map((g) => g.classe)); for (const u of E.gente) { const P = online.get(u); if (P) manda(P, { t: 'equipe', e: v }); } }
  function saiE(P) { const E = equipes.get(P.eq); P.eq = null; if (!E) return; E.gente = E.gente.filter((u) => u !== P.uid); if (!E.gente.length) equipes.delete(E.id); else { E.k = null; if (E.lider === P.uid) E.lider = E.gente.find((u) => online.has(u)) || E.gente[0]; contaE(E); } manda(P, { t: 'equipe', e: null }); }
  // Caiu a conexão: a vaga na equipe fica guardada por 5 minutos. Se era o líder, outro abre os portais enquanto isso.
  function guardaE(P) {
    const E = equipes.get(P.eq); if (!E) return; const u0 = P.uid; for (const u of E.gente) { const Q = online.get(u); if (Q && Q !== P) diz(Q, `A conexão de ${P.c.nome} caiu. A vaga na equipe está guardada.`); }
    if (E.lider === u0) E.lider = E.gente.find((u) => u !== u0 && online.has(u)) || u0; E.fora = E.fora || new Map(); const vez = {}; E.fora.set(u0, vez);
    const t = setTimeout(() => { if (E.fora.get(u0) !== vez) return; E.fora.delete(u0); E.gente = E.gente.filter((u) => u !== u0); E.k = null; if (!E.gente.length) return equipes.delete(E.id); if (E.lider === u0) E.lider = E.gente.find((u) => online.has(u)) || E.gente[0]; contaE(E); }, 300000); if (t.unref) t.unref();
  }
  // Voltou: mesma equipe e, se ela ainda está na masmorra, volta para perto dos amigos.
  function voltaE(P) { const E = [...equipes.values()].find((q) => q.fora && q.fora.has(P.uid)); if (!E) return; E.fora.delete(P.uid); P.eq = E.id; if (!online.has(E.lider)) E.lider = P.uid; contaE(E); const Q = E.gente.map((u) => online.get(u)).find((q) => q && q !== P && q.sala && q.sala.tipo !== 'cidade' && q.sala.eq === E.id && !q.sala.ok); if (Q) entra(P, Q.sala, Q.x, Q.z); }
  // O servidor foi atualizado: quem estava junto traz a mesma chave e a equipe se monta de novo (só nos primeiros 10 minutos).
  function retomaE(P, k) { if (P.eq || typeof k !== 'string' || !/^[\w-]{24}$/.test(k)) return; let E = [...equipes.values()].find((q) => q.k === k); if (!E) { if (Date.now() - nasceu > 600000) return manda(P, { t: 'equipe', e: null }); E = criaE(P); E.k = k; return contaE(E); } if (E.gente.length < EQUIPE_MAX) { E.gente.push(P.uid); P.eq = E.id; contaE(E); } }
  function entraE(P, E) { if (P.eq === E.id) return; if (E.gente.length >= EQUIPE_MAX) return diz(P, 'Essa equipe já está cheia.'); saiE(P); E.gente.push(P.uid); P.eq = E.id; contaE(E); }
  function criaE(P) { if (P.eq) return equipes.get(P.eq); const E = { id: 'e' + ids++, lider: P.uid, aberta: true, gente: [P.uid] }; equipes.set(E.id, E); P.eq = E.id; contaE(E); return E; }
  const porId = (P, id) => P.sala && [...P.sala.jog.values()].find((Q) => Q.id === id && Q !== P);

  // ───── troca entre dois jogadores ─────
  const mostraT = (T) => { for (const [eu, o] of [[T.a, T.b], [T.b, T.a]]) { const P = online.get(eu.uid), Q = online.get(o.uid); if (P && Q) manda(P, { t: 'troca', com: Q.c.nome, eu: { ouro: eu.ouro, itens: eu.itens, ok: eu.ok }, ele: { ouro: o.ouro, itens: o.itens.map((id) => Q.itens.find((i) => i.id === id)).filter(Boolean), ok: o.ok } }); } };
  function cancelaTroca(uid, txt = 'Troca cancelada.') { const T = trocas.get(uid); if (!T) return; for (const l of [T.a, T.b]) { trocas.delete(l.uid); const P = online.get(l.uid); if (P) { manda(P, { t: 'troca', fim: true }); diz(P, txt); } } }
  function fechaTroca(T) {
    const lados = [[T.a, T.b], [T.b, T.a]]; let erro = '';
    try { tx(db, () => { for (const [de, para] of lados) { if (de.ouro) { if (!db.prepare('UPDATE rpg_personagens SET ouro = ouro - ? WHERE user_id = ? AND ouro >= ?').run(de.ouro, de.uid, de.ouro).changes) throw new Error('ouro'); db.prepare('UPDATE rpg_personagens SET ouro = ouro + ? WHERE user_id = ?').run(de.ouro, para.uid); } for (const id of de.itens) if (!db.prepare('UPDATE rpg_itens SET dono = ? WHERE id = ? AND dono = ? AND a_venda = 0 AND usando = 0').run(para.uid, id, de.uid).changes) throw new Error('item'); } for (const [de] of lados) if (db.prepare('SELECT COUNT(*) AS n FROM rpg_itens WHERE dono = ? AND a_venda = 0').get(de.uid).n > BOLSA_MAX) throw new Error('bolsa'); }); } catch (e) { erro = e.message === 'bolsa' ? 'Não coube na bolsa de um dos dois.' : 'A troca não pôde ser feita.'; }
    for (const l of [T.a, T.b]) { trocas.delete(l.uid); const P = online.get(l.uid); if (P) { relOuro(P); P.itens = bolsa(P.uid); P.sujaBolsa = true; manda(P, { t: 'troca', fim: true }); diz(P, erro || 'Troca feita!', erro ? 'ruim' : 'bom'); } }
  }

  // ───── pedidos do jogador ─────
  const idItem = (P, id) => P.itens.find((i) => i.id === String(id));
  const preco = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 && n <= 1e7 ? n : 0; };
  const listaMercado = (P) => manda(P, { t: 'mercado', itens: db.prepare('SELECT i.*, c.nome AS vendedor FROM rpg_itens i JOIN rpg_personagens c ON c.user_id = i.dono WHERE i.a_venda > 0 ORDER BY i.criado DESC LIMIT 200').all().map((r) => ({ ...itemDe(r), preco: r.a_venda, vendedor: r.vendedor, meu: r.dono === P.uid })) });
  const naCidade = (P) => P.sala && P.sala.tipo === 'cidade';
  const vitrine = (P) => { const n = Math.max(0, P.c.nivel), r = sorteio(n * 977 + P.uid.length * 31 + Math.floor(Date.now() / 36e5)); return ['arma', 'arma', 'armadura', 'elmo', 'anel', 'armadura'].map((e, k) => { const i = novoItem(e, Math.max(0, n + (k % 2)), r() < 0.35 ? 1 : 0, P.c.classe); i.k = k; i.preco = Math.round(valorItem(i) * 2.2); return i; }); };
  const PEDIDOS = {
    mv(P, m) { const x = Number(m.x) || 0, z = Number(m.z) || 0, q = Math.hypot(x, z); P.mx = q > 1 ? x / q : x; P.mz = q > 1 ? z / q : z; if (P.morto) P.mx = P.mz = 0; if (Number.isFinite(m.px) && Number.isFinite(m.pz) && !P.morto && P.sala) segue(P, m); },
    a(P, m) { P.atq = !!m.v && !P.morto; P.alvoP = P.atq ? ponto(m) : null; if (P.alvoP) P.alvoP.d = !!m.d; }, // d = apontou de propósito: bate para lá mesmo sem inimigo
    h(P, m) { if (P.sala) poder(P.sala, P, m.i | 0, ponto(m)); },
    pot(P, m) { const k = m.k === 'mana' ? 'mana' : 'vida'; if (P.morto || P.pcd > 0) return; if (!P.c.pocoes[k]) return diz(P, `Você não tem ${POCOES[k].nome}.`); P.c.pocoes[k]--; P.pcd = 4; if (k === 'vida') P.hp = Math.min(P.f.hp, P.hp + P.f.hp * 0.45); else P.mp = Math.min(P.f.mp, P.mp + P.f.mp * 0.5); P.sujo = true; if (P.sala) todos(P.sala, { t: 'fx', k: k === 'vida' ? 'cura' : 'mana', x: P.x, z: P.z, r: 1.6, id: P.id }); },
    aventura(P, m) { aventura(P, String(m.onde), !!m.junto, m.andar); },
    volta(P) { if (naCidade(P)) return; entra(P, cidade()); },
    levanta(P) { if (P.morto && P.morto <= 0.1) entra(P, cidade()); },
    veste(P, m) { const i = idItem(P, m.id); if (!i) return; if (i.classe && i.classe !== P.c.classe) return diz(P, `Essa arma é de ${CLASSES[i.classe].nome}.`); if (i.nv > P.c.nivel + 1) return diz(P, `Precisa do nível ${i.nv - 1}.`); if (trocas.has(P.uid)) return; tx(db, () => { db.prepare('UPDATE rpg_itens SET usando = 0 WHERE dono = ? AND espaco = ?').run(P.uid, i.espaco); if (!i.usando) db.prepare('UPDATE rpg_itens SET usando = 1 WHERE id = ? AND dono = ? AND a_venda = 0').run(i.id, P.uid); }); refaz(P); if (P.sala) todos(P.sala, { t: 'ent', e: [fichaP(P)] }); },
    vende(P, m) { if (!naCidade(P)) return; const i = idItem(P, m.id); if (!i || i.usando || trocas.has(P.uid)) return; if (db.prepare('DELETE FROM rpg_itens WHERE id = ? AND dono = ? AND a_venda = 0 AND usando = 0').run(i.id, P.uid).changes) { const v = Math.round(valorItem(i) * 0.3); ouro(P.uid, v); P.itens = bolsa(P.uid); P.sujaBolsa = true; diz(P, `Vendido por ${v} de ouro.`, 'bom'); } },
    campeao(P, m) {
      if (!naCidade(P)) return; const k = String(m.k), l = P.c.campeoes; if (!Object.hasOwn(CAMPEOES, k)) return;
      if (l.some((q) => q.classe === k)) return diz(P, `${CAMPEOES[k].nome} já vai com você.`); if (l.length >= EQUIPE_MAX - 1) return diz(P, 'Você já tem 3 campeões.');
      const nv = Math.min(nivelMaxCampeao(P.c.nivel), Math.max(0, m.nv | 0)); if (!ouro(P.uid, -precoCampeao(nv))) return diz(P, 'Falta ouro.', 'ruim'); l.push({ classe: k, nv }); salva(P); P.sujo = true; diz(P, `${CAMPEOES[k].nome}, nível ${nv}, vai com você na próxima aventura.`, 'bom');
    },
    loja(P) { manda(P, { t: 'loja', itens: vitrine(P) }); },
    compra(P, m) { if (!naCidade(P)) return; if (Object.hasOwn(POCOES, String(m.k))) { const n = Math.min(20, Math.max(1, m.n | 0)); if ((P.c.pocoes[m.k] || 0) + n > 99) return diz(P, 'Você já tem muitas.'); if (!ouro(P.uid, -POCOES[m.k].preco * n)) return diz(P, 'Falta ouro.', 'ruim'); P.c.pocoes[m.k] = (P.c.pocoes[m.k] || 0) + n; salva(P); P.sujo = true; return; } const i = vitrine(P)[m.k | 0]; if (!i) return; if (!cabeBolsa(P.uid)) return diz(P, 'Bolsa cheia.', 'ruim'); if (!ouro(P.uid, -i.preco)) return diz(P, 'Falta ouro.', 'ruim'); poeItem(P.uid, i); P.itens = bolsa(P.uid); P.sujaBolsa = true; diz(P, `${i.nome} é seu.`, 'bom'); },
    mercado(P, m) {
      if (!naCidade(P)) return; if (m.op === 'anuncia') { const v = preco(m.preco), i = idItem(P, m.id); if (!v) return diz(P, 'Coloque um preço em ouro, de 1 a 10 milhões.'); if (!i || i.usando || trocas.has(P.uid)) return diz(P, 'Esse item não pode ser anunciado agora.'); if (db.prepare('SELECT COUNT(*) AS n FROM rpg_itens WHERE dono = ? AND a_venda > 0').get(P.uid).n >= 12) return diz(P, 'Você já tem 12 anúncios.'); db.prepare('UPDATE rpg_itens SET a_venda = ?, criado = ? WHERE id = ? AND dono = ? AND usando = 0 AND a_venda = 0').run(v, now(), i.id, P.uid); diz(P, 'Anunciado no mercado.', 'bom'); }
      if (m.op === 'tira') { if (!cabeBolsa(P.uid)) return diz(P, 'Bolsa cheia.', 'ruim'); db.prepare('UPDATE rpg_itens SET a_venda = 0 WHERE id = ? AND dono = ?').run(String(m.id), P.uid); }
      if (m.op === 'compra') { const r = db.prepare('SELECT * FROM rpg_itens WHERE id = ? AND a_venda > 0').get(String(m.id)); if (!r) diz(P, 'Esse item já foi vendido.'); else if (r.dono === P.uid) diz(P, 'Esse anúncio é seu.'); else if (r.a_venda !== Number(m.preco)) diz(P, 'O preço mudou. Confira de novo.'); else if (!cabeBolsa(P.uid)) diz(P, 'Bolsa cheia.', 'ruim'); else { let ok = false; try { tx(db, () => { if (!db.prepare('UPDATE rpg_personagens SET ouro = ouro - ? WHERE user_id = ? AND ouro >= ?').run(r.a_venda, P.uid, r.a_venda).changes) throw new Error('ouro'); if (!db.prepare('UPDATE rpg_itens SET dono = ?, a_venda = 0, usando = 0 WHERE id = ? AND a_venda = ? AND dono = ?').run(P.uid, r.id, r.a_venda, r.dono).changes) throw new Error('item'); db.prepare('UPDATE rpg_personagens SET ouro = ouro + ? WHERE user_id = ?').run(r.a_venda, r.dono); }); ok = true; } catch (e) { diz(P, e.message === 'ouro' ? 'Falta ouro.' : 'Não deu para comprar.', 'ruim'); } if (ok) { relOuro(P); diz(P, `${r.nome} é seu.`, 'bom'); const V = online.get(r.dono); if (V) { relOuro(V); diz(V, `Vendeu ${r.nome} por ${r.a_venda} de ouro.`, 'bom'); } } } }
      P.itens = bolsa(P.uid); P.sujaBolsa = true; listaMercado(P);
    },
    troca(P, m) {
      if (m.op === 'cancela') return cancelaTroca(P.uid); if (!naCidade(P)) return;
      if (m.op === 'pede') { const Q = porId(P, m.id); if (!Q || trocas.has(P.uid) || trocas.has(Q.uid)) return diz(P, 'Essa pessoa não pode trocar agora.'); Q.pedT = { uid: P.uid, ate: Date.now() + 30000 }; manda(Q, { t: 'convite', k: 'troca', nome: P.c.nome, id: P.id }); return diz(P, `Pedido de troca enviado para ${Q.c.nome}.`); }
      if (m.op === 'aceita') { const Q = P.pedT && P.pedT.ate > Date.now() && online.get(P.pedT.uid); P.pedT = null; if (!Q || Q.sala !== P.sala || trocas.has(Q.uid) || trocas.has(P.uid)) return diz(P, 'O pedido venceu.'); const T = { a: { uid: Q.uid, ouro: 0, itens: [], ok: false }, b: { uid: P.uid, ouro: 0, itens: [], ok: false } }; trocas.set(Q.uid, T); trocas.set(P.uid, T); return mostraT(T); }
      const T = trocas.get(P.uid); if (!T) return; const eu = T.a.uid === P.uid ? T.a : T.b, ele = eu === T.a ? T.b : T.a;
      if (m.op === 'oferta') { const o = Number(m.ouro); eu.ouro = Number.isInteger(o) && o >= 0 ? Math.min(o, P.c.ouro) : 0; eu.itens = [...new Set((Array.isArray(m.itens) ? m.itens : []).map(String))].filter((id) => { const i = idItem(P, id); return i && !i.usando; }).slice(0, 8); eu.ok = ele.ok = false; mostraT(T); } // mudou a oferta: os dois precisam confirmar de novo
      if (m.op === 'ok') { eu.ok = true; if (ele.ok) fechaTroca(T); else mostraT(T); }
    },
    equipe(P, m) {
      if (m.op === 'cria') criaE(P); if (m.op === 'retoma') retomaE(P, m.k); if (m.op === 'sai') saiE(P);
      if (m.op === 'lista') manda(P, { t: 'equipes', l: [...equipes.values()].filter((E) => E.aberta && E.gente.length < EQUIPE_MAX && E.id !== P.eq).slice(0, 30).map(vistaE) });
      if (m.op === 'entra') { const E = equipes.get(String(m.id)); if (E && E.aberta) entraE(P, E); else diz(P, 'Essa equipe fechou.'); }
      if (m.op === 'convida') { const Q = porId(P, m.id); if (!Q) return; const E = criaE(P); if (E.gente.length >= EQUIPE_MAX) return diz(P, 'Sua equipe já está cheia.'); Q.pedE = { id: E.id, ate: Date.now() + 30000 }; manda(Q, { t: 'convite', k: 'equipe', nome: P.c.nome, id: P.id }); diz(P, `Convite enviado para ${Q.c.nome}.`); }
      if (m.op === 'aceita') { const E = P.pedE && P.pedE.ate > Date.now() && equipes.get(P.pedE.id); P.pedE = null; if (E) entraE(P, E); else diz(P, 'O convite venceu.'); }
      if (m.op === 'aberta') { const E = equipes.get(P.eq); if (E && E.lider === P.uid) { E.aberta = !E.aberta; contaE(E); } }
    },
    missao(P, m) { if (!naCidade(P)) return; const q = MISSOES.find((x) => x.id === m.id); if (!q) return; const e = P.c.missoes[q.id]; if (e === undefined) { P.c.missoes[q.id] = q.id === 'm6' && P.c.torre >= 5 ? 1 : 0; } else if (e >= q.n) { P.c.missoes[q.id] = -1; ouro(P.uid, q.ouro); if (q.item) { if (cabeBolsa(P.uid)) { poeItem(P.uid, novoItem(pick(Object.keys(ESPACOS)), P.c.nivel, q.item, P.c.classe)); P.itens = bolsa(P.uid); P.sujaBolsa = true; } else { P.c.missoes[q.id] = e; ouro(P.uid, -q.ouro); return diz(P, 'Abra espaço na bolsa para receber o prêmio.', 'ruim'); } } diz(P, `Missão completa: +${q.xp} XP e +${q.ouro} de ouro.`, 'bom'); ganhaXp(P, q.xp); } salva(P); P.sujo = true; },
    frase(P, m) { const f = FRASES[m.i | 0]; if (f && P.sala && !(P.fala > Date.now())) { P.fala = Date.now() + 1500; todos(P.sala, { t: 'fala', id: P.id, txt: f }); } },
    // conversa escrita: com quem está no mesmo lugar, com a equipe ou com um amigo do Realyz
    chat(P, m) {
      const c = m.c === 'equipe' ? 'equipe' : 'perto', nao = (txt) => manda(P, { t: 'chatnao', c, txt }); const f = filtroJogo(m.txt); if (!f.ok) return f.why ? nao(f.why) : undefined; const E = equipes.get(P.eq); if (c === 'equipe' && !E) return nao('Você ainda não tem uma equipe.'); if (!podeFalar(P.uid)) return nao('Você está mandando mensagens rápido demais. Espere um pouquinho.');
      P.disse = [...(P.disse || []), f.txt].slice(-6); for (const Q of c === 'equipe' ? online.values() : P.sala ? P.sala.jog.values() : [P]) { if (c === 'equipe' && Q.eq !== P.eq || Q.mudos && Q.mudos.has(P.uid)) continue; manda(Q, { t: 'chat', id: P.id, nome: P.c.nome, c, txt: f.txt }); }
    },
    amigos(P) { if (rede) manda(P, rede.lista(P.uid)); },
    dm(P, m) { if (rede) rede.dm(P.uid, m.pa, m.txt); },
    amizade(P, m) {
      const Q = m.id ? [...online.values()].find((q) => q.id === m.id) : null, alvo = Q ? Q.uid : typeof m.conta === 'string' ? m.conta : null; if (!rede || !alvo || alvo === P.uid || (P.pediu || 0) > Date.now()) return; if (!Q && !rede.lista(P.uid).pedidos.some((x) => x.id === alvo)) return; P.pediu = Date.now() + 1500; const r = rede.pede(P.uid, alvo), nome = Q ? Q.c.nome : 'essa pessoa'; diz(P, r === 'amigos' ? `Você e ${nome} agora são amigos.` : r ? `Pedido de amizade enviado para ${nome}.` : 'Não deu para adicionar essa pessoa.'); if (Q && r === 'enviado') manda(Q, { t: 'pedeamigo', id: P.id, nome: P.c.nome });
    },
    muda(P, m) { const Q = [...online.values()].find((q) => q.id === m.id); if (Q && Q !== P) (P.mudos = P.mudos || new Set()).add(Q.uid); },
    solta(P, m) { if (P.c.classe !== 'necromante') return; const i = m.i | 0; if (P.c.servos[i] && naCidade(P)) { P.c.servos.splice(i, 1); salva(P); P.sujo = true; } },
  };
  function criar(uid, m) {
    if (!Object.hasOwn(CLASSES, String(m.classe))) return 'Escolha uma profissão.'; const nome = String(m.nome || '').replace(/\s+/g, ' ').trim(); if (!/^[\p{L}\d ]{3,16}$/u.test(nome)) return 'O nome precisa ter de 3 a 16 letras ou números.'; const mod = moderateText(nome); if (mod && mod.ok === false) return 'Escolha outro nome.';
    if (db.prepare('SELECT 1 FROM rpg_personagens WHERE nome = ? COLLATE NOCASE').get(nome)) return 'Esse nome já é de outra pessoa.';
    db.prepare('INSERT INTO rpg_personagens (user_id, nome, classe, visual, criado, visto) VALUES (?,?,?,?,?,?)').run(uid, nome, m.classe, JSON.stringify(visualCerto(m.visual)), now(), now()); const id = poeItem(uid, novoItem('arma', 0, 0, m.classe)); db.prepare('UPDATE rpg_itens SET usando = 1 WHERE id = ?').run(id); return '';
  }
  // con = { manda(texto), fecha() }
  function conecta(uid, con) {
    const velho = online.get(uid); if (velho) { velho.con.manda(JSON.stringify({ t: 'outro' })); velho.con.fecha(); desliga(uid, velho.con); }
    const comeca = () => { const c = carrega(uid); if (!c) return con.manda(JSON.stringify({ t: 'criar' })); const P = { uid, id: 'p' + ids++, con, c, hcd: [0, 0, 0], cd: 0, pcd: 0, a: 0, salvo: 0, buff: {}, x: 0, z: 0, g: 0 }; online.set(uid, P); if (rede) { P.am = (o) => manda(P, o); rede.liga(uid, { jogo: 'Realyz Ascensão', heroi: () => `${P.c.nome}, nível ${P.c.nivel}`, envia: P.am }); } refaz(P, true); manda(P, { t: 'ola', nome: c.nome, classe: c.classe, visual: c.visual, brilho: P.brilho }); entra(P, cidade()); voltaE(P); };
    comeca(); let jan = Date.now(), n = 0;
    return (txt) => { const t = Date.now(); if (t - jan > 1000) { jan = t; n = 0; } if (++n > 60 || txt.length > 2000) return; let m; try { m = JSON.parse(txt); } catch (e) { return; } if (!m || typeof m !== 'object') return; const P = online.get(uid);
      try { if (!P) { if (m.t === 'criar' && !carrega(uid)) { const e = criar(uid, m); if (e) con.manda(JSON.stringify({ t: 'criar', erro: e })); else comeca(); } return; } if (P.con === con && Object.hasOwn(PEDIDOS, m.t)) PEDIDOS[m.t](P, m); } catch (e) { log('[ascensao]', e); } };
  }
  function desliga(uid, con) { const P = online.get(uid); if (!P || P.con !== con) return; if (rede) rede.desliga(uid, P.am); salva(P); sai(P); online.delete(uid); if (P.eq) { guardaE(P); const E = equipes.get(P.eq); if (E) contaE(E); } }
  // entrada: o app pede um bilhete (vale 1 minuto e uma vez) e a página do jogo usa para conectar
  const bilhetes = new Map();
  const bilhete = (uid) => { const t = Date.now(); for (const [k, b] of bilhetes) if (b.ate < t) bilhetes.delete(k); const k = randomBytes(24).toString('base64url'); bilhetes.set(k, { uid, ate: t + 60000 }); return k; };
  const usaBilhete = (k) => { const b = bilhetes.get(k); bilhetes.delete(k); return b && b.ate > Date.now() ? b.uid : null; };
  const para = () => { for (const [u, P] of [...online]) { salva(P); online.delete(u); P.con.fecha(); } clearInterval(relogio); relogio = null; };
  return { conecta, desliga, bilhete, usaBilhete, para, _: { online, salas, equipes, passo, poeItem, ouro, refaz, poeMonstro, fereM, fereP } };
}
