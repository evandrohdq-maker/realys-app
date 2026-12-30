// Lendas: vender o loot da caçada e dividir o ouro igual entre a equipe (Evandro, 29/12/2026).
// S.cac9 = { o: ouro que veio para este herói em nome da equipe, i: [número dos itens] }. Lendário, Épico e item encantado nunca entram na venda: vão por troca ou "Passar".
// Quem recebe é quem está na equipe e no mesmo lugar (TR.perto). O ouro vai pela mesma entrega segura das trocas (troca.js): nada some e nada dobra.
/** marca o que chegou da equipe */
export function anota9(S, ouro, item) { const c = S.cac9 && Array.isArray(S.cac9.i) ? S.cac9 : (S.cac9 = { o: 0, i: [] }); if (ouro > 0) c.o += Math.round(ouro); if (item) { c.i.push(item.id); if (c.i.length > 300) c.i.splice(0, c.i.length - 300); } }
export const serve9 = (i) => i.r <= 2 && !i.en;
/** itens da mochila que podem ser vendidos para dividir */
export function loot9(S, tudo = false) { const c = S.cac9, s = new Set(c ? c.i : []); return S.itens.filter((i) => serve9(i) && (tudo || s.has(i.id))); }
export const guardados9 = (S, tudo = false) => { const s = new Set(S.cac9 ? S.cac9.i : []); return S.itens.filter((i) => i.r > 2 && (tudo || s.has(i.id))); };
/** partes iguais; o que sobra da conta fica com quem divide */
export const parte9 = (total, n) => n > 0 ? Math.floor(Math.max(0, total) / n) : 0;
