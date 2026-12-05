// Feed ao vivo de uma live de verdade (servidor): comentários, presentes, curtidas e quantas pessoas
// estão assistindo. Pergunta ao servidor a cada 3 s (GET /lives/:id/feed?since=...).
// Funciona também com o Realyz minimizado e o jogo aberto: quem transmite a tela continua recebendo,
// e a telinha por cima do jogo (src/liveOverlay.js) mostra tudo.
import { useEffect, useRef } from 'react';
import { api } from './api';
import { intervaloFundo } from './relogioFundo';

// fundo: quem transmite (continua recebendo com o jogo aberto). Quem só assiste para em segundo plano.
export function useLiveFeed(liveId, onFeed, every = 3000, fundo = false) {
  const cb = useRef(onFeed);
  cb.current = onFeed;
  useEffect(() => {
    if (!liveId) return;
    let alive = true;
    let since = 0;
    let busy = false;
    const load = async () => {
      if (busy || !alive) return;
      busy = true;
      try {
        const f = await api('GET', `/lives/${liveId}/feed?since=${since}`);
        if (!alive || !f) return;
        const first = since === 0;
        since = f.seq || since;
        cb.current && cb.current(f, first);
      } catch (e) {
        // sem internet por um instante: tenta de novo na próxima volta
      } finally {
        busy = false;
      }
    };
    load();
    // setInterval direto (e não aCada): com o jogo aberto o Realyz fica em segundo plano e o feed
    // precisa continuar chegando para a telinha por cima do jogo.
    // Relógio que não congela no Android com o app atrás do jogo (ver src/relogioFundo.js).
    const parar = fundo ? intervaloFundo(load, every) : ((t) => () => clearInterval(t))(setInterval(load, every));
    return () => {
      alive = false;
      parar();
    };
  }, [liveId, every, fundo]);
}

// Curtidas: junta os toques e manda de uma vez (no máximo a cada 1,5 s).
export function makeLikeSender(liveId) {
  let pend = 0;
  let timer = null;
  return (n = 1) => {
    if (!liveId) return;
    pend += n;
    if (timer) return;
    timer = setTimeout(() => {
      const q = Math.min(50, pend);
      pend = 0;
      timer = null;
      api('POST', `/lives/${liveId}/likes`, { n: q }).catch(() => {});
    }, 1500);
  };
}
