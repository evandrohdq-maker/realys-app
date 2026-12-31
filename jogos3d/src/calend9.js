// CALENDÁRIO DO JOGO (Evandro, 31/12/2026, 03h00 e 10h40): 1 ano do jogo = 1 mês de verdade, com 365 dias de 24 horas. Cada dia do jogo leva perto de 2 horas (2h02 num mês de 31 dias).
// Começa em 01/01/2027 à meia-noite de Brasília = 1º de janeiro do Ano 1. Antes disso vale o dia antigo, de 16 minutos.
const H = 36e5, FUSO = 3 * H; export const COMECO9 = Date.UTC(2027, 0, 1, 3); export const agora9 = () => Date.now() + (globalThis.__rel9 || 0) * 1000;
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], DM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** a data do jogo num momento de verdade (ms); null antes do começo */
export function data9(ms = agora9()) { if (ms < COMECO9) return null; const l = new Date(ms - FUSO), a = l.getUTCFullYear(), m = l.getUTCMonth(), i = Date.UTC(a, m, 1), f = (ms - FUSO - i) / (Date.UTC(a, m + 1, 1) - i) * 365, n = Math.min(364, Math.floor(f)), hr = Math.min(.999999, f - n) * 24, ano = (a - 2027) * 12 + m + 1; let d = n, k = 0; while (d >= DM[k]) d -= DM[k++]; return { ano, n, abs: (ano - 1) * 365 + n, dia: d + 1, mes: MES[k], hr, est: n < 79 || n > 354 ? 'Verão' : n < 171 ? 'Outono' : n < 265 ? 'Inverno' : 'Primavera' }; }
/** ponto do dia, de 0 a 1, do jeito que o céu usa: 0 = 6h, 0,6 = 18h, 0,8 = meia-noite */
export function ponto9(ms = agora9()) { const d = data9(ms); if (!d) return ms / 1000 / 960 % 1; const h = d.hr; return h >= 6 && h < 18 ? (h - 6) / 12 * .6 : .6 + ((h + 6) % 24) / 12 * .4; }
/** número do dia (o céu de cada dia é um) */
export const nDia9 = (ms = agora9()) => { const d = data9(ms); return d ? d.abs + (d.hr < 6 ? 0 : 1) : Math.floor(ms / 1000 / 960); };
/** o verão esquenta e o inverno esfria todas as terras */
export const estacao9 = (ms = agora9()) => { const d = data9(ms); return d ? Math.cos((d.n - 15) / 365 * 6.2832) * 3.5 : 0; };
export const escreve9 = (d) => `${d.dia === 1 ? '1º' : d.dia} de ${d.mes} do Ano ${d.ano}`;
