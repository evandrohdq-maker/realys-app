// Realyz Lendas: soma o que o mesmo herói andou em dois aparelhos sem internet (Evandro, 30/12/2026).
// base = como o herói estava quando os dois se separaram; conta = como está no servidor; veio = o que chegou do aparelho.
// O resultado é a conta mais o que o aparelho andou desde a base. O que saiu (item vendido, ouro gasto) sai; o que entrou entra uma vez só.
import { maisNovo } from './lendasJunta.js';
import { minHab, pedeHab, precisa } from './lendasContas.js';

const SOMA = new Set(['ouro', 'poc', 'pocm', 'mortos', 'chefes', 'pena', 'mini', 'fecha', 'pest', 'laco', 'bau', 'xpT']);
const PILHAS = new Set(['run', 'com', 'mat', 'gua9']); // { coisa: quantas }
const MAIOR3 = new Set(['roda', 'roda2', 'rp2']); // pontos em três caminhos
const FORA = new Set(['nivel', 'xp', 'pts', 'atr', 'sk', 'nvP', 'itens', 'depo', 'eq', 'arm9', 'pot', 'pas9', 'criado', 'mexeu', 'de9', 'ap9', 'vis9', 'reserva', 'apagados', 'troca']);
// estes valem inteiros, do aparelho que mexeu: não faz sentido misturar
const INTEIRO = new Set(['almas', 'cor', 'look', 'cfg9', 'cam2', 'rtc', 'rtcA', 'rtcP', 'mov9', 'lj9', 'hot', 'onde', 'saco', 'sc9', 'ceia9', 'prc9', 'est', 'dia', 'xg9', 'rota9', 'band', 'el9', 'cac9', 'regra']);
const ig = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const mais = (j, d, b) => Math.max(0, num(j) + num(d) - num(b));

// lista: entra o que o aparelho ganhou, sai o que ele tirou
const chaves = (l) => {
  const n = new Map();
  return new Map((Array.isArray(l) ? l : []).map((x) => {
    const k = obj(x) && x.id != null ? 'i' + x.id : JSON.stringify(x);
    n.set(k, (n.get(k) || 0) + 1);
    return [`${k}#${n.get(k)}`, x];
  }));
};
function lista(b, j, d, novo) {
  const B = chaves(b), J = chaves(j), D = chaves(d);
  const r = [];
  for (const [k, x] of J) if (!B.has(k) || D.has(k)) r.push(D.has(k) && B.has(k) && !ig(D.get(k), B.get(k)) && (novo || ig(x, B.get(k))) ? D.get(k) : x);
  for (const [k, x] of D) if (!B.has(k) && !J.has(k)) r.push(x);
  return r;
}
function valor(k, b, j, d, novo) {
  if (ig(d, b) || ig(d, j)) return j;
  if (SOMA.has(k)) return mais(j, d, b);
  if (ig(j, b)) return d;
  if (INTEIRO.has(k)) return novo ? d : j;
  if (MAIOR3.has(k) && Array.isArray(j) && Array.isArray(d)) return j.map((v, i) => Math.max(num(v), num(d[i])));
  if (Array.isArray(j) && Array.isArray(d)) return lista(b, j, d, novo);
  if (typeof j === 'number' && typeof d === 'number') return Math.max(j, d);
  if (obj(j) && obj(d)) {
    const r = {};
    for (const q of new Set([...Object.keys(j), ...Object.keys(d)])) {
      const v = PILHAS.has(k) ? mais(j[q], d[q], (b || {})[q]) : valor('', (b || {})[q], j[q], d[q], novo);
      if (v !== undefined) r[q] = v;
    }
    return r;
  }
  return novo ? d : j;
}

// ───── nível e XP: a distância andada no caminho todo, não o número do nível ─────
const andou = (h) => {
  let t = num(h.xp);
  for (let i = 0; i < num(h.nivel); i++) t += precisa(i);
  return t;
};
const pico = (h) => Math.max(num(h.nvP), num(h.nivel));
const usados = (a) => Object.values(a || {}).reduce((x, n) => x + num(n), 0);
function niveis(r, b, j, d) {
  let t = Math.max(0, andou(j) + andou(d) - andou(b)), n = 0;
  while (t >= precisa(n) && n < 1000) t -= precisa(n++);
  r.nivel = n;
  r.xp = Math.floor(t);
  const alto = Math.max(pico(j), pico(d)), novo = Math.max(alto, n);
  if (j.nvP != null || d.nvP != null) r.nvP = novo;
  // pontos: 3 por nível novo; os que já estavam colocados nos dois aparelhos ficam
  const total = Math.max(num(j.pts) + usados(j.atr), num(d.pts) + usados(d.atr)) + 3 * (novo - alto);
  const atr = {};
  for (const k of new Set([...Object.keys(j.atr || {}), ...Object.keys(d.atr || {})])) atr[k] = mais((j.atr || {})[k], (d.atr || {})[k], (b.atr || {})[k]);
  r.atr = usados(atr) <= total ? atr : { ...j.atr };
  r.pts = Math.max(0, total - usados(r.atr));
}
function treinos(r, b, j, d) {
  const sk = {};
  for (const k of new Set([...Object.keys(j.sk || {}), ...Object.keys(d.sk || {})])) {
    const m = minHab(k), pede = (n) => pedeHab({ classe: r.classe, nivel: r.nivel, sk: { [k]: [n, 0] } }, k);
    const feito = (h) => {
      const s = (h.sk || {})[k];
      if (!Array.isArray(s)) return 0;
      let t = num(s[1]);
      for (let n = m; n < s[0]; n++) t += pede(n);
      return t;
    };
    let t = Math.max(0, feito(j) + feito(d) - feito(b)), n = m;
    while (n < 250 && t >= pede(n)) t -= pede(n++);
    sk[k] = [n, Math.round(t * 10) / 10];
  }
  r.sk = sk;
}
// ───── itens: cada peça tem um número só dela, e mora num lugar só ─────
const onde = (h) => {
  const m = new Map();
  const poe = (i, l) => i && typeof i === 'object' && i.id != null && !m.has(i.id) && m.set(i.id, [i, l]);
  for (const [k, i] of Object.entries(h.eq || {})) poe(i, 'eq.' + k);
  poe(h.arm9, 'arm9');
  for (const i of h.itens || []) poe(i, 'itens');
  for (const i of h.depo || []) poe(i, 'depo');
  return m;
};
function pecas(r, b, j, d, novo) {
  const B = onde(b), J = onde(j), D = onde(d), fim = [];
  for (const [id, [i, l]] of J) {
    const eb = B.get(id), ed = D.get(id);
    if (eb && !ed) continue; // o aparelho vendeu, usou ou passou adiante
    if (!eb || !ed) { fim.push([i, l]); continue; }
    const item = !ig(ed[0], eb[0]) && (novo || ig(i, eb[0])) ? ed[0] : i;
    fim.push([item, ed[1] !== eb[1] && (novo || l === eb[1]) ? ed[1] : l]);
  }
  for (const [id, [i, l]] of D) if (!B.has(id) && !J.has(id)) fim.push([i, l]);
  r.eq = Object.fromEntries(Object.keys({ ...j.eq, ...d.eq }).map((k) => [k, null]));
  r.itens = [];
  r.depo = [];
  if ('arm9' in j || 'arm9' in d) r.arm9 = null;
  // quem já estava vestido na conta tem a vez; a outra peça do mesmo lugar vai para a mochila
  for (const [i, l] of fim) {
    if (l === 'depo') r.depo.push(i);
    else if (l === 'arm9' && !r.arm9) r.arm9 = i;
    else if (l.startsWith('eq.') && !r.eq[l.slice(3)]) r.eq[l.slice(3)] = i;
    else r.itens.push(i);
  }
}

export function somaHeroi(base, conta, veio) {
  const b = base, j = conta, d = veio, novo = num(d.mexeu) >= num(j.mexeu), r = { ...j };
  for (const k of new Set([...Object.keys(j), ...Object.keys(d)])) {
    if (FORA.has(k)) continue;
    const v = valor(k, b[k], j[k], d[k], novo);
    if (v === undefined) delete r[k];
    else r[k] = v;
  }
  if (b.pn3 === undefined && j.pn3 > 0 && d.pn3 > 0) r.pena = Math.max(0, num(r.pena) - Math.min(j.pn3, d.pn3)); // as Penas devolvidas ao iniciante contam uma vez, não uma por aparelho
  niveis(r, b, j, d);
  treinos(r, b, j, d);
  pecas(r, b, j, d, novo);
  if (j.pot || d.pot) r.pot = Object.fromEntries(['v', 'm'].map((t) => [t, [0, 1, 2].map((i) => mais(((j.pot || {})[t] || [])[i], ((d.pot || {})[t] || [])[i], ((b.pot || {})[t] || [])[i]))]));
  if (j.pas9 || d.pas9) {
    r.pas9 = {};
    for (const f of new Set([...Object.keys(j.pas9 || {}), ...Object.keys(d.pas9 || {})])) {
      const [x, y, z] = [j, d, b].map((h) => (h.pas9 || {})[f] || [0, 0]);
      r.pas9[f] = [mais(x[0], y[0], z[0]), Math.max(num(x[1]), num(y[1]))];
    }
  }
  r.mexeu = Math.max(num(j.mexeu), num(d.mexeu)) + 1;
  return r;
}

/**
 * Prepara o que chegou de um aparelho para ser guardado. `foto(criado, quando)` devolve como o herói estava num momento
 * que o servidor já viu, e `ultima(criado, aparelho)` o último envio daquele aparelho (a mais nova das duas é a base).
 * vis9 = até onde a conta já recebeu de cada aparelho; ap9 = o aparelho; de9 = de qual cópia da conta ele partiu.
 */
export function somaConta(antes, d, { base, herois }) {
  const ap = typeof d.ap9 === 'string' && /^[a-z0-9]{6,24}$/.test(d.ap9) ? d.ap9 : null;
  if (!ap || !antes) return ap ? marca(d, ap, herois) : d;
  const tem = new Map(herois(antes).map((h) => [h.criado, h]));
  const um = (h) => {
    const j = tem.get(h.criado);
    if (!j) return visto(h, null, ap, h.mexeu);
    const q = num(h.mexeu);
    const v = num((j.vis9 || {})[ap]);
    if (!q || q === num(h.de9) || q === v || (q === num(j.mexeu) && !h.de9 && !v)) return { ...j, onde: h.onde || j.onde }; // nada que a conta não tenha
    if (num(j.mexeu) && (num(h.de9) === num(j.mexeu) || num((j.vis9 || {})[ap]) === num(j.mexeu))) return visto(h, j, ap, q); // só este aparelho jogou: segue dele
    const b = base(h.criado, ap, num(h.de9));
    return visto(b ? somaHeroi(b, j, h) : maisNovo(h, j) ? h : j, j, ap, q); // sem foto da separação (muito antiga): vale o de mais XP
  };
  const { reserva, apagados, troca, ...eu } = d;
  const a = um(eu);
  return { ...(a || eu), ap9: ap, ...(apagados ? { apagados } : {}), ...(troca ? { troca } : {}), ...(Array.isArray(reserva) ? { reserva: reserva.map((h) => (h && h.criado && um(h)) || h) } : {}) };
}
function visto(h, j, ap, q) {
  const v = Object.entries({ ...((j || {}).vis9 || {}), [ap]: num(q) }).slice(-8);
  return { ...h, vis9: Object.fromEntries(v) };
}
const marca = (d, ap, herois) => {
  const { reserva, ...eu } = d;
  return { ...visto(eu, null, ap, eu.mexeu), ...(Array.isArray(reserva) ? { reserva: reserva.map((h) => (h && h.criado ? visto(h, null, ap, h.mexeu) : h)) } : {}) };
};
