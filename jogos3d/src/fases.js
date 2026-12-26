// Fases dos jogos: cada fase tem a palavra REALYZ uma vez no caminho.
//  • A primeira letra só aparece depois do começo e volta até a pessoa pegar (até 6 vezes).
//  • Pegou a primeira: as outras vêm em ordem, uma vez cada. Passou por uma, a fase fica sem a palavra.
//  • Palavra inteira: poder. Quando o poder acaba, a fase acaba (nenhuma letra aparece durante o poder).
//  • A fase passa de qualquer jeito, mas só fica COMPLETA com a palavra. Tudo vai para o ranking.
import { PALAVRA } from './premios.js';
export const INICIO = 125, REPETE = 6;
export const novaPalavra = () => ({ li: 0, pegas: [0, 0, 0, 0, 0, 0], rep: 0, ped: null, cheia: false, fimZ: null, fim: false });
// qual letra pôr agora no ponto z (-1 = nenhuma)
export const letraEm = (L, z) => L.ped || L.li > 5 || z > -INICIO ? -1 : L.li;
export const poeLetra = (L, o) => { o.i = L.li; o.tp = 'letra' + L.li; L.ped = o; return o; };
export function confere(L, z) { const p = L.ped; if (!p) return null; if (p.f) { L.ped = null; L.pegas[p.i] = 1; L.li = p.i + 1; if (L.li > 5) { L.cheia = L.pegas.every(Boolean); if (!L.cheia) L.fimZ = z - 45; } return L.cheia ? 'cheia' : 'pegou'; } if (p.z > z + 5) { L.ped = null; if (!p.i && ++L.rep < REPETE) return 'repete'; L.li = p.i ? p.i + 1 : 6; if (L.li > 5) L.fimZ = z - 45; return 'perdeu'; } return null; }
export const acabouFase = (L, z, turbo) => !L.fim && (L.cheia ? turbo <= 0 : L.fimZ != null && z < L.fimZ) && (L.fim = true);
export const juntadas = (L) => [...PALAVRA].map((l, i) => L.pegas[i] ? l : '·').join(' ');
export const letrinhas = (L) => `<div class="let gr">${[...PALAVRA].map((l, i) => `<b class="${L.pegas[i] ? 'on' : 'x'}">${l}</b>`).join('')}</div>`;
// guardado no aparelho e avisado ao app (que manda para o ranking)
export function fasesDo(jogo, guarda, avisa) { const K = 'fases_' + jogo, KA = 'fase_' + jogo; const todas = () => guarda.ler(K, {}); const livre = () => Object.keys(todas()).reduce((m, k) => Math.max(m, +k + 1), 1);
  const o = { n: Math.min(guarda.ler(KA, 1), livre()), livre, completas: () => Object.values(todas()).filter((f) => f[0] === 6).length,
    vai(n) { o.n = Math.max(1, Math.min(livre(), n)); guarda.por(KA, o.n); },
    registra(letras, moedas) { const t = todas(), a = t[o.n], melhor = !a || (letras === 6) !== (a[0] === 6) ? !a || letras === 6 : moedas > a[1]; if (melhor) { t[o.n] = [letras, moedas]; guarda.por(K, t); } avisa(`fase:${jogo}:${o.n}:${letras}:${moedas}`); return melhor; },
    texto() { const a = todas()[o.n]; return !a ? 'Ainda não jogou esta fase' : a[0] === 6 ? `Completa · ${a[1]} moedas` : `Incompleta · ${a[0]} de 6 letras · ${a[1]} moedas`; } };
  return o; }
export function menuFases(F, $, som, direto, avisa) { const d = () => { $('fnum').textContent = 'Fase ' + F.n; $('fst').textContent = F.texto(); $('fmenos').disabled = F.n <= 1; $('fmais').disabled = F.n >= F.livre(); $('rank').hidden = !direto; }; $('fmenos').onclick = () => { som.lado(); F.vai(F.n - 1); d(); }; $('fmais').onclick = () => { som.lado(); F.vai(F.n + 1); d(); }; $('rank').onclick = () => avisa('ranking'); return d; }
