// Realyz Lendas: junta os heróis de dois aparelhos da mesma conta, sem um apagar o outro.
// Usado pelo servidor (routes/jogos.js) e pelo próprio jogo (jogos3d/src/lendas.js).
// Cada herói é reconhecido pelo momento em que foi criado. Do mesmo herói, fica o que tem mais XP;
// com a mesma XP (só guardou itens, comprou casa...), fica o mexido por último (mexeu).
// Quem está em jogo é o do conjunto mexido por último (troca). Herói apagado fica anotado em `apagados`.
export const chaveL = (d) => (d ? d.troca || d.criado || 0 : 0);
export const herois = (d) => {
  if (!d) return [];
  const { reserva, apagados, troca, ...h } = d;
  return [h, ...(Array.isArray(reserva) ? reserva : []).filter((r) => r && typeof r === 'object' && r.criado).map(({ reserva: _r, apagados: _a, troca: _t, ...r }) => r)];
};
// h é mais novo que j? (os dois são o mesmo herói)
export const maisNovo = (h, j) => (h.xpT || 0) > (j.xpT || 0) || ((h.xpT || 0) === (j.xpT || 0) && ((h.mexeu || 0) > (j.mexeu || 0) || ((h.mexeu || 0) === (j.mexeu || 0) && !!h.saiu && !j.saiu)));
// masmorra vencida nunca se perde: a cópia que fica ganha as que só a outra tinha (e passa a ser a mais nova das duas)
const somaVenc = (h, j) => {
  if (j.tira9 && !(h.tira9 && h.tira9.t >= j.tira9.t)) h = { ...h, tira9: j.tira9 }; // pedido do administrador para sair de uma masmorra (lendasAjustes.js)
  if (j.vis9 && j.vis9 !== h.vis9) h = { ...h, vis9: Object.fromEntries(Object.entries({ ...j.vis9, ...h.vis9 }).map(([k, v]) => [k, Math.max(v, j.vis9[k] || 0)])) }; // até onde a conta recebeu de cada aparelho (lendasSoma.js)
  if (!Array.isArray(h.venc) || !Array.isArray(j.venc)) return h;
  const mais = j.venc.filter((n) => !h.venc.includes(n));
  return mais.length ? { ...h, venc: [...h.venc, ...mais], fase: Math.max(h.fase || 1, j.fase || 1), mexeu: Math.max(h.mexeu || 0, j.mexeu || 0) + 1 } : h;
};
export function juntaLendas(a, b) {
  if (!a || !b) return a || b || null;
  const [novo, velho] = chaveL(b) > chaveL(a) || (chaveL(b) === chaveL(a) && b.xpT >= a.xpT) ? [b, a] : [a, b];
  const fora = [...new Set([...(velho.apagados || []), ...(novo.apagados || [])])].slice(-60);
  // herói recomeçado do zero pelo administrador (lendasAjustes.js): o de antes não volta, nem se for o que está em jogo no aparelho
  const todos = [...herois(novo), ...herois(velho)];
  const recomeco = new Map(todos.filter((h) => h.zera9).flatMap((h) => [h.zera9, ...(Array.isArray(h.zeraA) ? h.zeraA : [])].map((k) => [k, h.criado])));
  const emJogo = recomeco.get(novo.criado) || novo.criado;
  const m = new Map();
  for (const h of todos) {
    if (recomeco.has(h.criado)) continue;
    if (fora.includes(h.criado) && h.criado !== emJogo) continue;
    const j = m.get(h.criado);
    if (!j) m.set(h.criado, h);
    else m.set(h.criado, maisNovo(h, j) ? somaVenc(h, j) : somaVenc(j, h));
  }
  const ativo = m.get(emJogo);
  m.delete(emJogo);
  const r = { ...ativo, reserva: [...m.values()].slice(0, 199) };
  if (chaveL(novo) !== emJogo || r.reserva.length) r.troca = chaveL(novo);
  if (fora.length) r.apagados = fora;
  return r;
}
// Herói recomeçado do zero que ainda não chegou no aparelho do jogador (zeraP): o conjunto da conta vai com a data mais nova,
// para ganhar da cópia antiga que está lá. Quando o aparelho salva já com o herói novo e sem o antigo, a marca sai.
export const aChegar = (d) => herois(d).some((h) => h.zeraP);
export const entrega = (d, t = Date.now()) => (d && aChegar(d) ? { ...d, troca: Math.max(t + 2000, (d.troca || 0) + 1000) } : d);
export function chegou(j, veio) {
  const tem = new Set(herois(veio).map((h) => h.criado));
  const limpa = (h) => {
    if (!h.zeraP || !tem.has(h.criado) || tem.has(h.zera9)) return h;
    const { zeraP, ...r } = h;
    return r;
  };
  const r = limpa(j);
  return Array.isArray(r.reserva) ? { ...r, reserva: r.reserva.map(limpa) } : r;
}
// marca para saber se dois conjuntos são iguais
export const marcaL = (d) => (d ? `${d.criado}|${herois(d).map((h) => `${h.criado}:${h.xpT}:${h.mexeu || 0}`).sort().join()}|${[...(d.apagados || [])].sort().join()}` : '');
