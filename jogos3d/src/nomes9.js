// Nome do item → código de 1 a 15 (raridade x 3 + final do nome), e o atributo que cada nome puxa. Sem desenho aqui.
export const FIM = [/Gast[oa]s?$/, /Simples$/, /do Aprendiz$/, /Firmes?$/, /da Vila$/, /do Vigia$/, /da Lua$/, /do Norte$/, /do Javali$/, /do Trovão$/, /da Meia-noite$/, /das Marés$/, /do Leão Dourado$/, /da Última Chama$/, /de Auraz$/];
export const codigo = (i) => { if (!i) return 0; const k = FIM.findIndex((r) => r.test(i.n || '')); if (k >= 0) return k + 1; let h = 0; for (const c of String(i.id || i.n || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return Math.max(0, Math.min(4, i.r | 0)) * 3 + h % 3 + 1; };
export const JOIA = { atq: '#ff4632', def: '#48a4ff', vida: '#4fe07a', crit: '#c868ff', vel: '#ffd84a' };
export const DOM9 = ['atq', 'def', 'vida', 'def', 'vida', 'crit', 'crit', 'vida', 'atq', 'atq', 'crit', 'vida', 'atq', 'crit', 'def'];
const PECA = /^(arm|elmo|calca|bota|escudo)$/; export const pedraDe = (i) => i && PECA.test(i.s) ? DOM9[codigo(i) - 1] : null;
/** a pedra soma no atributo dela. Só em item novo: mudar os números de um item que já existe faz o servidor achar que é outro (lendasItens.js, chaveItem) */
export function poePedra(i) { const d = pedraDe(i); if (!d || !i.b) return i; const f = [1, 1.35, 1.8, 2.4, 3.2][i.r] * (1 + (i.lv || 0) * .14); i.b[d] = (i.b[d] || 0) + (d === 'crit' ? [1, 1, 1, 2, 3][i.r] : Math.max(1, Math.round(f * (d === 'vida' ? 4 : .4)))); return i; }
export const NOMES9 = FIM.length, V_ITENS = 1; // V_ITENS: aumente quando refizer os ícones (public/lendas-itens-*.webp)
