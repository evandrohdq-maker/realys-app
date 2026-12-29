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
  if (!Array.isArray(h.venc) || !Array.isArray(j.venc)) return h;
  const mais = j.venc.filter((n) => !h.venc.includes(n));
  return mais.length ? { ...h, venc: [...h.venc, ...mais], fase: Math.max(h.fase || 1, j.fase || 1), mexeu: Math.max(h.mexeu || 0, j.mexeu || 0) + 1 } : h;
};
export function juntaLendas(a, b) {
  if (!a || !b) return a || b || null;
  const [novo, velho] = chaveL(b) > chaveL(a) || (chaveL(b) === chaveL(a) && b.xpT >= a.xpT) ? [b, a] : [a, b];
  const fora = [...new Set([...(velho.apagados || []), ...(novo.apagados || [])])].slice(-60);
  const m = new Map();
  for (const h of [...herois(novo), ...herois(velho)]) {
    if (fora.includes(h.criado) && h.criado !== novo.criado) continue;
    const j = m.get(h.criado);
    if (!j) m.set(h.criado, h);
    else m.set(h.criado, maisNovo(h, j) ? somaVenc(h, j) : somaVenc(j, h));
  }
  const ativo = m.get(novo.criado);
  m.delete(novo.criado);
  const r = { ...ativo, reserva: [...m.values()].slice(0, 12) };
  if (chaveL(novo) !== novo.criado || r.reserva.length) r.troca = chaveL(novo);
  if (fora.length) r.apagados = fora;
  return r;
}
// marca para saber se dois conjuntos são iguais
export const marcaL = (d) => (d ? `${d.criado}|${herois(d).map((h) => `${h.criado}:${h.xpT}:${h.mexeu || 0}`).sort().join()}|${[...(d.apagados || [])].sort().join()}` : '');
