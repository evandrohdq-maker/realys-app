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

// ───── item certo para a pessoa certa (Evandro, 30/12/2026) ─────
/** força do que cada um está usando, para mandar à equipe: { lugar: força, a9: arco do Paladino } */
export function vestido9(S, forca) { const f = {}; for (const k in S.eq) if (S.eq[k]) f[k] = Math.round(forca(S.eq[k])); if (S.arm9) f.a9 = Math.round(forca(S.arm9)); return f; }
/** quanto o item melhora quem é da profissão `cl` e veste `f`; null = não serve para essa profissão */
export function ganho9(i, cl, f, forca, longe, comEscudo) { if (i.c ? i.c !== cl && !(cl === 'paladino' && longe(i)) : false) return null; if (i.s === 'escudo' && !comEscudo(cl)) return null; if (!f) return null; const ja = cl === 'paladino' && i.s === 'arma' && longe(i) ? f.a9 : f[i.s]; return Math.round(forca(i)) - (ja || 0); }
/** para quem o item vai: o maior ganho. l = [{ id, cl, f }]. Devolve { id, g } ou null se ninguém melhora */
export function destino9(i, l, forca, longe, comEscudo) { let m = null; for (const p of l) { const g = ganho9(i, p.cl, p.f, forca, longe, comEscudo); if (g > 0 && (!m || g > m.g)) m = { id: p.id, g }; } return m; }
