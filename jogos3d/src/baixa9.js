// TUDO BAIXADO ANTES DE ENTRAR (Evandro, 31/12/2026, 15h19: "o jogador só vai conseguir entrar depois que já tiver tudo baixado").
// Conta os corpos, armas e prédios que ainda estão chegando; a tela de carregamento só abre quando a fila esvazia. Assim a internet fica livre para o jogo e para a voz.
let falta = 0, total = 0, quieto = 0; const F = window.fetch.bind(window);
window.fetch = (u, ...o) => { if (!/^\/jogos\/p-/.test(String(u))) return F(u, ...o); falta++; total++; const fim = () => { falta--; quieto = performance.now(); }; return F(u, ...o).then(async (r) => { const b = await r.arrayBuffer(); fim(); return new Response(b, { status: r.status, headers: r.headers }); }, (e) => { fim(); throw e; }); };
export const zeraFila = () => { total = falta; };
/** espera a fila ficar vazia por um instante. diz(feitos, total) a cada passo; no máximo `max` ms, para internet ruim não prender ninguém */
export async function filaVazia(diz, calmo = 900, max = 90000) { const t0 = performance.now(); quieto = t0; for (;;) { const t = performance.now(); if (!falta && t - quieto > calmo || t - t0 > max) return; diz && diz(total - falta, total); await new Promise((f) => setTimeout(f, 120)); } }
