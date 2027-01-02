// Realyz Lendas: mudanças em heróis pedidas pelo administrador do jogo (nível e masmorras vencidas).
// Cada ajuste roda uma vez só. O herói de antes fica guardado em jogos_ajustes.antes, para poder desfazer.
// Se o herói ainda não está no servidor, ou se há o mesmo nome em contas diferentes, não mexe em ninguém e tenta de novo depois.
import { herois } from './lendasJunta.js';
import { precisa } from './lendasContas.js';
import { PRECO, limpaEstilo } from './lendasBarcos.js';
import { PRESENTE500 } from './lendasPresente.js';

export const AJUSTES = [
  { id: '2026-12-27-birinha', heroi: 'birinha', nivel: 200, masmorrasDe: 'nsd angel', masmorras: 37, ate: Date.parse('2026-12-27T18:20:00-03:00') },
  // o primeiro podia esperar para sempre pelo herói modelo: este sobe o nível, dá as masmorras e já leva para a cidade da Ilha dos Dragões (5)
  { id: '2026-12-27-birinha-3', heroi: 'birinha', nivel: 200, masmorrasDe: 'nsd angel', masmorras: 37, ilha: 5, solto: true, ate: Date.parse('2026-12-28T12:00:00-03:00') },
  // a atualização do servidor tirou o Nsd Angel da masmorra antes do chefe: ganha só as masmorras que o Birinha já venceu e ele não (nada mais muda)
  { id: '2026-12-28-nsd-angel', heroi: 'nsd angel', igualaA: 'birinha', ate: Date.parse('2026-12-30T12:00:00-03:00') },
  // ficou preso na primeira masmorra depois do F5: ela conta como vencida e ele volta para a cidade (Evandro, 29/12/2026)
  { id: '2026-12-29-overlordblack', usuario: 'overlordblack', vence: 1, ate: Date.parse('2027-01-05T12:00:00-03:00') },
  // recomeçam do nível 0, como herói criado agora, com o mesmo nome, profissão, raça e aparência (Evandro, 29/12/2026)
  { id: '2026-12-29-zera-nsd-fuinha', heroi: 'nsd fuinha', zera: true, ate: Date.parse('2027-01-05T12:00:00-03:00') },
  { id: '2026-12-29-zera-rei-macaco', heroi: 'rei macaco', zera: true, ate: Date.parse('2027-01-05T12:00:00-03:00') },
  // o druida Divino sobe para o nível 27 e fica com o mesmo número de masmorras do Bira (Evandro, 30/12/2026, 22h48)
  { id: '2026-12-30-divino-27', heroi: 'divino', classe: 'druida', nivelPara: 27, masmorrasIgual: 'bira', ate: Date.parse('2027-01-05T12:00:00-03:00') },
  // o guerreiro Ncon recomeça do nível 0, sem masmorras vencidas, como herói criado agora (Evandro, 31/12/2026, 03h52)
  { id: '2026-12-31-zera-ncon', heroi: 'ncon', zera: true, ate: Date.parse('2027-01-07T12:00:00-03:00') },
  // no recomeço do Ncon só o nível e as masmorras deviam zerar: volta a espada, os equipamentos, o ouro, a mochila e o depósito de antes (Evandro, 31/12/2026, 04h01)
  { id: '2026-12-31-devolve-ncon', devolve: '2026-12-31-zera-ncon', ate: Date.parse('2027-01-07T12:00:00-03:00') },
  // navio de guerra pronto para a turma (Evandro, 01/01/2027, 02h34). Cada um entra quando a conta for achada; quem já tem barco fica no dele, e a turma usa esse
  ...[['nsd angel'], ['fuinha a lenda', 'a lenda', 'fuinha'], ['birinha']].map((n) => ({ id: `2027-01-01-navio-${n[0].replace(/ /g, '-')}`, navio: 'guerra-nsd', nomes: n, turma: ['nsd angel', 'fuinha a lenda', 'birinha'], ate: Date.parse('2027-01-15T12:00:00-03:00') })),
  // a conta é a mesma que já recebeu o navio (`navioDe`); só sem ele procura pelo nome do herói
  // heróis de presente nível 500 (Evandro, 01/01/2027, 16h53; visual da folha dele, arte_herois/folha-avatares-500.webp), cada um com o seu avatar
  ...[['lotus-negra', 'nsd-angel', ['nsd angel', 'ncon', 'divino'], { nome: 'Lotus Negra', classe: 'druida', raca: 'elfo', av: 'lobo', sexo: 1, h9: 1, x: { cabelo: '#f4f4f8', roupa: '#1c3a20', detalhe: '#7ac060', capa: '#1a3a1c' } }], ['mortis', 'birinha', ['bira', 'birinha'], { nome: 'Mortis', classe: 'necro', raca: 'sombrio', av: 'corvo', sexo: 0, h9: 3 }], ['shadow', 'fuinha-a-lenda', ['fuinha a lenda', 'a lenda', 'fuinha'], { nome: 'Shadow', classe: 'ladrao', raca: 'humano', av: 'pantera', sexo: 0, h9: 2 }]].map(([k, nv, dono, { sexo, h9, x, ...c }]) => ({ id: `2027-01-01-heroi-${k}`, navioDe: `2027-01-01-navio-${nv}`, dono, ...(k === 'lotus-negra' ? { usuario: 'admin' } : {}), cria: { ...c, nivel: 500, cor: { roupa: 3, cabelo: 0, mecha: 0, pele: 0, olho: 0, metal: 0, detalhe: 0, corte: 0, ombro: 0, cabeca: 0, capa: 0, simbolo: 0, alt: 1, brilho: 0, sexo, h9, ...(x ? { x } : {}) } }, ate: Date.parse('2027-01-20T12:00:00-03:00') })),
];
// XP somada do nível 0 ao 200 (soma de `precisa` em jogos3d/src/classes.js). Entre dois aparelhos fica o herói com mais XP,
// então sem ela a cópia antiga do celular voltaria por cima.
const XP_ATE = { 200: 15693172 };
const NV_ILHA1 = 20; // masmorras 1 a 20: ilha de iniciante
// a primeira arma de cada profissão; o herói novo é igual ao `novo` de jogos3d/src/classes.js
const ARMA0 = { guerreiro: ['porrete', 'Porrete de Ferro'], elfo: ['caca', 'Arco de Caça'], mago: ['aprendiz', 'Cajado do Aprendiz'], necro: ['vigilia', 'Cajado da Vigília'], druida: ['cogumelo', 'Cajado do Cogumelo'], paladino: ['escudeiro', 'Espada do Escudeiro'], ladrao: ['faca', 'Faca de Bolso'], assassino: ['gemeas', 'Adagas Gêmeas'], monge: ['bambu', 'Bastão de Bambu'] };
export function heroiNovo(h, t) {
  const arma = (a, n, k) => ({ id: `${t.toString(36)}${k}`, s: 'arma', r: 0, lv: 0, a, n, b: { atq: 4 }, c: h.classe });
  return {
    v: 1, xp9: 1, mp9: 2, criado: t, nome: h.nome, classe: h.classe, raca: h.raca, cor: h.cor, nivel: 0, xp: 0, xpT: 0, ouro: 40, pts: 0,
    atr: { forca: 0, vigor: 0, guarda: 0, agil: 0, mente: 0, sorte: 0 },
    ...(h.classe === 'paladino' ? { duas9: 1, arm9: arma('curto', 'Arco Curto', 'z1') } : {}),
    eq: { arma: arma(...ARMA0[h.classe], 'z0'), arm: null, anel: null, bota: null },
    itens: [], corda: true, poc: 50, pocm: 50, com: { pao: 3, maca: 3 }, fed: 300, sk: {}, ilha: 0, casas: [], fase: 1, almas: [], mortos: 0, chefes: 0, bau: 0, feitas: 0, loja: null, depo: [], mini: 0, seg: {}, roda: [0, 0, 0], pena: 3, pn3: 0, fecha: h.classe === 'ladrao' ? 10 : 0, venc: [], torre: 0,
  };
}
/** herói de presente: nível alto, vestido, com as ilhas abertas, pontos livres para a pessoa distribuir e fora do ranking (semRk) */
export function heroiPronto({ nome: nm, classe, raca, cor, nivel, av }, t) {
  const b = heroiNovo({ nome: nm, classe, raca, cor }, t), P = PRESENTE500[classe];
  const novoId = (i, k) => ({ ...i, id: `${t.toString(36)}${k}` });
  let xpT = 0;
  for (let i = 0; i < nivel; i++) xpT += precisa(i);
  return {
    ...b, nivel, nvP: nivel, xpT, pts: nivel * 3, ouro: 2e6, pena: 50, poc: 500, pocm: 500, com: { pao: 40, maca: 40 },
    eq: { ...b.eq, ...Object.fromEntries(Object.entries(P.eq).map(([k, i], n) => [k, novoId(i, `e${n}`)])) },
    itens: P.itens.map((i, n) => novoId(i, `m${n}`)),
    venc: Array.from({ length: NV_ILHA1 }, (_, i) => i + 1), fase: NV_ILHA1 + 1, saiu: t, ilha: 1, av9: av, semRk: 1, lvi9: 1, mexeu: t,
  };
}
// o que é caminhada do herói (fica o de agora); todo o resto é coisa dele (volta o de antes do recomeço)
const CAMINHO = ['v', 'criado', 'nome', 'classe', 'raca', 'cor', 'nivel', 'xp', 'xpT', 'xp9', 'mp9', 'pts', 'nvP', 'atr', 'roda', 'roda2', 'rp2', 'sk', 'hab', 'seg', 'venc', 'torre', 'fase', 'mortos', 'chefes', 'bau', 'feitas', 'onde', 'saco', 'tira9', 'vis9', 'de9', 'ap9', 'zera9', 'zeraA', 'zeraP', 'mexeu', 'reserva', 'apagados', 'troca', 'caiu', 'cac9', 'saiu', 'ilha', 'rota9', 'ceia9', 'est', 'dia', 'fed', 'loja', 'deserto'];
const PILHA = ['poc', 'pocm', 'ouro', 'pena', 'mini', 'fecha', 'pest', 'laco'];
export function devolveCoisas(agoraH, antes, t) {
  const r = { ...antes };
  for (const k of CAMINHO) {
    delete r[k];
    if (agoraH[k] !== undefined) r[k] = agoraH[k];
  }
  const num = (v) => (Number.isFinite(v) ? v : 0);
  const novoH = heroiNovo(agoraH, 0);
  for (const k of PILHA) r[k] = num(antes[k]) + Math.max(0, num(agoraH[k]) - num(novoH[k])); // o que ele juntou depois do recomeço soma
  for (const k of ['com', 'run', 'mat']) if (agoraH[k] && typeof agoraH[k] === 'object') r[k] = Object.fromEntries([...new Set([...Object.keys(antes[k] || {}), ...Object.keys(agoraH[k])])].map((q) => [q, num((antes[k] || {})[q]) + Math.max(0, num(agoraH[k][q]) - num((novoH[k] || {})[q]))]));
  const tem = new Set([...(antes.itens || []), ...(antes.depo || []), ...Object.values(antes.eq || {})].filter(Boolean).map((i) => i.id));
  const veste = Object.values(agoraH.eq || {}).filter((i) => i && !/z[01]$/.test(String(i.id))); // a arma de herói novo não precisa vir junto
  r.eq = { ...antes.eq };
  r.itens = [...(antes.itens || []), ...[...(agoraH.itens || []), ...veste].filter((i) => i && !tem.has(i.id))];
  r.depo = [...(antes.depo || []), ...(agoraH.depo || []).filter((i) => i && !tem.has(i.id))];
  r.mexeu = Math.max(t, num(agoraH.mexeu) + 1);
  return r;
}
const nome = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
const vencidas = (h) => (Array.isArray(h.venc) ? h.venc.filter((n) => Number.isInteger(n) && n > 0) : []);

export function ajustaLendas(db, { agora = Date.now, lista = AJUSTES } = {}) {
  const feitos = [];
  const falta = lista.filter((a) => !db.prepare('SELECT 1 FROM jogos_ajustes WHERE id = ?').get(a.id));
  if (!falta.length) return feitos;
  const guarda = (id, conta, d, antes, t) => {
    db.exec('BEGIN');
    try {
      db.prepare('UPDATE jogos_lendas SET xp_total = ?, nivel = ?, dados = ?, updated_at = ? WHERE user_id = ?').run(d.xpT, d.nivel, JSON.stringify(d), t, conta);
      db.prepare('INSERT INTO jogos_ajustes (id, user_id, antes, em) VALUES (?,?,?,?)').run(id, conta, JSON.stringify(antes), t);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };
  const todos = [];
  for (const l of db.prepare('SELECT user_id, dados, updated_at FROM jogos_lendas').all()) {
    try {
      const d = JSON.parse(l.dados);
      for (const h of herois(d)) todos.push({ conta: l.user_id, d, h, nome: nome(h.nome), em: l.updated_at || 0 });
    } catch (e) {}
  }
  // um herói pelo nome; repetido em contas diferentes, vale a única que jogou nas últimas 6 horas
  const acha = (n) => {
    let l = todos.filter((x) => x.nome === nome(n));
    if (!l.length) l = todos.filter((x) => x.nome.includes(nome(n)));
    if (new Set(l.map((x) => x.conta)).size > 1) l = l.filter((x) => agora() - x.em < 6 * 3600e3);
    return new Set(l.map((x) => x.conta)).size === 1 ? l.sort((x, y) => (y.h.xpT || 0) - (x.h.xpT || 0))[0] : null;
  };
  const contas = (id) => {
    try {
      return db.prepare('SELECT username FROM users WHERE id = ?').get(id)?.username;
    } catch (e) {
      return '';
    }
  };
  for (const a of falta) {
    if (agora() > (a.ate || Infinity)) continue;
    if (a.cria) {
      // herói novo, já em nível alto, somado à conta: nenhum dos heróis que a pessoa tem é mexido
      const l = a.usuario ? todos.filter((x) => nome(contas(x.conta)).replace(/^\*/, '') === nome(a.usuario)) : [];
      // já entregue pelo próprio jogo (presente9), em qualquer conta: marca como feito e não cria outro (Evandro, 02/01/2027, 01h32: "os heróis já foram entregues")
      const ja = todos.find((x) => x.nome === nome(a.cria.nome) && x.h.classe === a.cria.classe && x.h.nivel >= a.cria.nivel);
      if (ja) {
        db.prepare('INSERT INTO jogos_ajustes (id, user_id, antes, em) VALUES (?,?,?,?)').run(a.id, ja.conta, '{}', agora());
        console.log(`Lendas: ajuste ${a.id} feito (${a.cria.nome} já foi entregue pelo jogo).`);
        feitos.push(a.id);
        continue;
      }
      const doNavio = a.navioDe && db.prepare('SELECT user_id FROM jogos_ajustes WHERE id = ?').get(a.navioDe)?.user_id;
      const q = l[0] || (doNavio && todos.find((x) => x.conta === doNavio)) || (a.dono ? a.dono.reduce((r, n) => r || acha(n), null) : null);
      const todosD = q ? herois(q.d) : [];
      if (!q || todosD.length > 198) {
        console.log(`Lendas: ajuste ${a.id} esperando (${q ? 'conta cheia de heróis' : 'conta não achada'}).`);
        continue;
      }
      // o jogo também pode ter entregado (presente9 em jogos3d/src/lendas.js), ou a pessoa já apagou: marca como feito e não cria o segundo
      if (todosD.some((x) => x.nome === a.cria.nome)) {
        db.prepare('INSERT INTO jogos_ajustes (id, user_id, antes, em) VALUES (?,?,?,?)').run(a.id, q.conta, '{}', agora());
        console.log(`Lendas: ajuste ${a.id} feito (${a.cria.nome} já estava na conta).`);
        feitos.push(a.id);
        continue;
      }
      const t = Math.max(agora(), ...todosD.map((x) => x.criado + 1));
      const n = heroiPronto(a.cria, t);
      const { reserva, ...ativo } = q.d;
      const d = { ...ativo, reserva: [n, ...(Array.isArray(reserva) ? reserva : [])] };
      guarda(a.id, q.conta, d, { criado: t, cria: a.cria.nome }, agora());
      for (const x of todos) if (x.conta === q.conta) x.d = d;
      todos.push({ conta: q.conta, d, h: n, nome: nome(n.nome), em: q.em });
      console.log(`Lendas: ajuste ${a.id} feito (${n.nome}, nível ${n.nivel}).`);
      feitos.push(a.id);
      continue;
    }
    if (a.navio) {
      const q = a.nomes.reduce((r, n) => r || acha(n), null);
      if (!q) {
        console.log(`Lendas: ajuste ${a.id} esperando (herói não achado ou nome repetido).`);
        continue;
      }
      const t = agora(), dele = (c) => db.prepare('SELECT barco FROM jogos_lendas_barco_gente WHERE user_id = ?').get(c)?.barco;
      // se alguém da turma já encomendou um, é esse que fica pronto para todos
      const donos = a.turma.map((n) => acha(n)).filter(Boolean).map((x) => dele(x.conta)).filter(Boolean);
      const id = dele(q.conta) || donos[0] || a.navio;
      db.exec('BEGIN');
      try {
        db.prepare('INSERT OR IGNORE INTO jogos_lendas_barco (id, nome, estilo, pago, vida, pronto, em) VALUES (?,?,?,?,100,?,?)').run(id, 'Navio da Turma', JSON.stringify(limpaEstilo([3, 1, 0, 1])), PRECO, t, t);
        db.prepare('UPDATE jogos_lendas_barco SET pago = ?, pronto = ? WHERE id = ? AND (pronto = 0 OR pronto > ?)').run(PRECO, t, id, t);
        db.prepare('INSERT OR IGNORE INTO jogos_lendas_barco_gente (user_id, barco, nome, classe, nivel, deu, em) VALUES (?,?,?,?,?,0,?)').run(q.conta, id, String(q.h.nome).slice(0, 24), String(q.h.classe || 'guerreiro'), q.h.nivel | 0, t);
        db.prepare('INSERT INTO jogos_ajustes (id, user_id, antes, em) VALUES (?,?,?,?)').run(a.id, q.conta, '{}', t);
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
      console.log(`Lendas: ajuste ${a.id} feito (navio ${id}).`);
      feitos.push(a.id);
      continue;
    }
    if (a.devolve) {
      const g = db.prepare('SELECT user_id, antes FROM jogos_ajustes WHERE id = ?').get(a.devolve);
      const antes = g && JSON.parse(g.antes);
      const q = antes && todos.find((x) => x.conta === g.user_id && x.h.zera9 === antes.criado);
      if (!q) {
        console.log(`Lendas: ajuste ${a.id} esperando (o recomeço ainda não rodou).`);
        continue;
      }
      // sai com outra data de criação, como no recomeço: o jogo aberto troca para este e a cópia sem os itens não volta
      const todosD = herois(q.d);
      const t = Math.max(agora(), ...todosD.map((x) => x.criado + 1));
      const n = { ...devolveCoisas(q.h, antes, t), criado: t, zera9: q.h.criado, zeraA: [antes.criado], zeraP: 1 };
      const [ativo, ...reserva] = todosD.map((x) => (x.criado === q.h.criado ? n : x));
      const d = { ...ativo, reserva, apagados: [...(q.d.apagados || []), antes.criado, q.h.criado].slice(-60), troca: Math.max(t, (q.d.troca || 0) + 1) };
      guarda(a.id, q.conta, d, q.h, agora());
      for (const x of todos) if (x.conta === q.conta) x.d = d;
      const i = todos.findIndex((x) => x.conta === q.conta && x.h.criado === q.h.criado);
      todos[i] = { ...todos[i], h: n };
      console.log(`Lendas: ajuste ${a.id} feito (nível ${n.nivel}, ${n.itens.length} itens devolvidos).`);
      feitos.push(a.id);
      continue;
    }
    if (a.zera) {
      const q = acha(a.heroi);
      if (!q || !ARMA0[q.h.classe]) {
        console.log(`Lendas: ajuste ${a.id} esperando (herói não achado ou nome repetido).`);
        continue;
      }
      // o herói recomeçado nasce com outra data de criação: assim a cópia adiantada do aparelho não volta por cima (lendasJunta.js)
      const todosD = herois(q.d);
      const t = Math.max(agora(), ...todosD.map((x) => x.criado + 1));
      const n = { ...heroiNovo(q.h, t), zera9: q.h.criado, zeraP: 1 };
      const [ativo, ...reserva] = todosD.map((x) => (x.criado === q.h.criado ? n : x));
      const d = { ...ativo, reserva, apagados: [...(q.d.apagados || []), q.h.criado].slice(-60), troca: Math.max(t, (q.d.troca || 0) + 1) };
      guarda(a.id, q.conta, d, q.h, agora());
      for (const x of todos) if (x.conta === q.conta) x.d = d; // os dois podem ser da mesma conta
      const i = todos.findIndex((x) => x.conta === q.conta && x.h.criado === q.h.criado);
      todos[i] = { ...todos[i], h: n };
      console.log(`Lendas: ajuste ${a.id} feito (recomeçou do nível 0).`);
      feitos.push(a.id);
      continue;
    }
    if (a.vence) {
      // a conta pelo nome de usuário; sem ela, o herói com esse nome exato, se for um só. Na conta com vários heróis, vale o que tem o mesmo nome, depois o que está na masmorra, depois o que está em jogo
      let l = todos.filter((x) => nome(contas(x.conta)) === nome(a.usuario));
      if (!l.length) l = todos.filter((x) => x.nome === nome(a.usuario));
      if (new Set(l.map((x) => x.conta)).size !== 1) {
        console.log(`Lendas: ajuste ${a.id} esperando (${l.length ? 'nome repetido' : 'conta não achada'}).`);
        continue;
      }
      const { conta, d } = l[0];
      const q = l.find((x) => x.nome === nome(a.usuario)) || l.find((x) => x.h.onde && x.h.onde.f === a.vence) || l.find((x) => x.h.criado === d.criado) || l[0];
      const h = d.criado === q.h.criado ? d : d.reserva.find((r) => r.criado === q.h.criado);
      const { reserva, apagados, troca, ...antes } = h;
      const t = Math.max(agora(), (h.mexeu || 0) + 1);
      h.venc = [...new Set([...vencidas(h), a.vence])];
      h.fase = Math.max(h.fase || 1, a.vence + 1);
      h.tira9 = { f: a.vence, t }; // o jogo dele, aberto ou não, leva para a cidade
      if (h.onde && h.onde.f === a.vence) h.onde = null;
      h.mexeu = t;
      guarda(a.id, conta, d, antes, agora());
      console.log(`Lendas: ajuste ${a.id} feito (masmorra ${a.vence} vencida).`);
      feitos.push(a.id);
      continue;
    }
    if (a.nivelPara) {
      const de = acha(a.masmorrasIgual);
      const l = todos.filter((x) => x.nome === nome(a.heroi) && (!a.classe || x.h.classe === a.classe));
      const quem = l.length > 1 ? l.filter((x) => agora() - x.em < 6 * 3600e3) : l;
      if (quem.length !== 1 || !de) {
        console.log(`Lendas: ajuste ${a.id} esperando (${l.length} heróis com esse nome, modelo ${de ? 'achado' : 'não achado'}).`);
        continue;
      }
      const { conta, d } = quem[0];
      const h = d.criado === quem[0].h.criado ? d : d.reserva.find((r) => r.criado === quem[0].h.criado);
      const { reserva, apagados, troca, ...antes } = h;
      if ((h.nivel || 0) < a.nivelPara) {
        h.pts = (h.pts || 0) + 3 * Math.max(0, a.nivelPara - Math.max(h.nivel || 0, h.nvP || 0)); // 3 pontos por nível, como no jogo
        h.nivel = a.nivelPara;
        h.xp = 0;
        let xp = 0;
        for (let i = 0; i < a.nivelPara; i++) xp += precisa(i);
        h.xpT = Math.max((h.xpT || 0) + Math.round(xp * 0.1), Math.round(xp * 1.1)); // com folga: a cópia aberta no aparelho dele não volta por cima
      }
      h.nvP = Math.max(h.nvP || 0, h.nivel);
      // as dele ficam; entram as do modelo, da mais fácil para a mais difícil, até dar o mesmo número. Quem ainda não pegou o barco só recebe as da primeira ilha
      const falta = Math.max(0, new Set(vencidas(de.h)).size - new Set(vencidas(h)).size);
      const novas = [...new Set(vencidas(de.h))].filter((n) => !vencidas(h).includes(n) && (h.saiu || n <= NV_ILHA1)).sort((x, y) => x - y).slice(0, falta);
      h.venc = [...vencidas(h), ...novas];
      h.fase = Math.max(h.fase || 1, ...novas.map((n) => n + 1));
      h.mexeu = Math.max(agora(), (h.mexeu || 0) + 1);
      guarda(a.id, conta, d, { ...antes, novas }, agora());
      console.log(`Lendas: ajuste ${a.id} feito (nível ${h.nivel}, ${h.venc.length} masmorras; modelo com ${vencidas(de.h).length}).`);
      feitos.push(a.id);
      continue;
    }
    if (a.igualaA) {
      const [quem, de] = [a.heroi, a.igualaA].map((n) => acha(n));
      if (!quem || !de) {
        console.log(`Lendas: ajuste ${a.id} esperando (herói ${quem ? 'achado' : 'não achado'}, modelo ${de ? 'achado' : 'não achado'}).`);
        continue;
      }
      const { conta, d } = quem;
      const h = d.criado === quem.h.criado ? d : d.reserva.find((r) => r.criado === quem.h.criado);
      const { reserva, apagados, troca, ...antes } = h;
      const novas = vencidas(de.h).filter((n) => !vencidas(h).includes(n));
      h.venc = [...vencidas(h), ...novas];
      h.fase = Math.max(h.fase || 1, ...novas.map((n) => n + 1));
      h.mexeu = Math.max(agora(), (h.mexeu || 0) + 1); // o aparelho dele pega a lista nova; se ele jogou mais, juntaLendas soma as masmorras das duas cópias
      guarda(a.id, conta, d, { ...antes, novas }, agora());
      console.log(`Lendas: ajuste ${a.id} feito (masmorras ${novas.join(', ') || 'nenhuma'}).`);
      feitos.push(a.id);
      continue;
    }
    let alvos = todos.filter((x) => x.nome === nome(a.heroi)).sort((x, y) => (y.h.xpT || 0) - (x.h.xpT || 0));
    if (a.solto) {
      // nome escrito com algo a mais ("Birinha BR") vale se for um só; com o nome repetido em contas diferentes, vale a única que jogou nas últimas 6 horas
      if (!alvos.length) alvos = todos.filter((x) => x.nome.includes(nome(a.heroi)));
      if (new Set(alvos.map((x) => x.conta)).size > 1) alvos = alvos.filter((x) => agora() - x.em < 6 * 3600e3);
    }
    const modelos = todos.filter((x) => x.nome === nome(a.masmorrasDe));
    const modelo = modelos.find((x) => vencidas(x.h).length === a.masmorras) || (new Set(modelos.map((x) => x.conta)).size === 1 ? modelos.sort((x, y) => vencidas(y.h).length - vencidas(x.h).length)[0] : null);
    if (!alvos.length || new Set(alvos.map((x) => x.conta)).size > 1 || (!a.solto && (!modelo || !vencidas(modelo.h).length))) {
      console.log(`Lendas: ajuste ${a.id} esperando (${alvos.length} heróis com esse nome, modelo ${modelo ? 'achado' : 'não achado'}).`);
      continue;
    }
    const venc = modelo && vencidas(modelo.h).length ? vencidas(modelo.h) : Array.from({ length: a.masmorras }, (_, i) => i + 1);
    const { conta, d } = alvos[0];
    const h = d.criado === alvos[0].h.criado ? d : d.reserva.find((r) => r.criado === alvos[0].h.criado);
    const { reserva, apagados, troca, ...antes } = h;
    const t = agora();
    if ((h.nivel || 0) < a.nivel) {
      h.pts = (h.pts || 0) + 3 * Math.max(0, a.nivel - Math.max(h.nivel || 0, h.nvP || 0)); // 3 pontos por nível, como no jogo
      h.nivel = a.nivel;
      h.xp = 0;
    }
    h.nvP = Math.max(h.nvP || 0, h.nivel);
    h.xpT = Math.max((h.xpT || 0) + (a.solto ? 3e6 : 1), XP_ATE[a.nivel]); // com folga: a cópia que está aberta no aparelho dele não volta por cima
    h.venc = [...new Set([...venc, ...vencidas(h)])];
    h.fase = Math.max(h.fase || 1, (modelo && modelo.h.fase) || Math.min(37, a.masmorras) + 1);
    // masmorras das ilhas do mar só existem para quem já pegou o barco; as casas da primeira ilha voltam em ouro, como na viagem
    if (!h.saiu && h.venc.some((n) => n > NV_ILHA1)) {
      const casas = (h.casas || []).filter((c) => String(c).startsWith('0:'));
      h.ouro = (h.ouro || 0) + casas.length * 3000;
      h.casas = (h.casas || []).filter((c) => !casas.includes(c));
      if (casas.includes(h.lar)) h.lar = null;
      h.saiu = t;
      h.ilha = 1;
      h.onde = null;
    }
    if (a.ilha && h.saiu && h.ilha !== a.ilha) {
      h.ilha = a.ilha;
      h.onde = null; // acorda no meio da cidade
    }
    h.loja = null;
    h.mexeu = t;
    guarda(a.id, conta, d, antes, t);
    console.log(`Lendas: ajuste ${a.id} feito (nível ${h.nivel}, ${h.venc.length} masmorras).`);
    feitos.push(a.id);
  }
  return feitos;
}
