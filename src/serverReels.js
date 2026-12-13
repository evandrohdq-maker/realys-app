// Reels no servidor: publicar (o vídeo sobe e vai para todos) e buscar os Reels de cada área.
// Sem servidor (demonstração), o Reel fica só no aparelho, como antes.
import { useEffect, useState } from 'react';
import { api, serverOn, uploadMedia, mediaUrl, API_URL } from './api';
import { areaQuery } from './geo';

// Reel do servidor no formato dos Reels do app.
const KIND = { food: 'food', mercado: 'food', shop: 'shop', servicos: 'servicos', negocios: 'negocios', comunidade: 'user', musica: 'user' };
export const reelLocal = (r) => ({
  id: 'srv_' + r.id,
  serverId: r.id,
  title: r.titulo || '',
  video: mediaUrl(r.video),
  poster: r.poster ? mediaUrl(r.poster) : null,
  user: r.autor && r.autor.nome,
  userId: r.autor && r.autor.id,
  kind: KIND[r.area] || 'user',
  area: r.area,
  ad: !!r.anuncio,
  turbinado: !!r.turbinado,
  turbinadoId: r.turbinadoId || null, // anúncio: o app avisa a visualização (cobra o anunciante)
  cta: r.cta || null,
  views: r.views || 0,
  likes: 0,
});

// Anúncio visto ou clicado: o servidor conta uma vez por pessoa e cobra o anunciante pelo entregue.
const avisados = new Set();
export function eventoAnuncio(turbinadoId, tipo = 'view') {
  if (!turbinadoId || !serverOn()) return;
  const k = `${turbinadoId}:${tipo}`;
  if (avisados.has(k)) return;
  avisados.add(k);
  api('POST', `/turbinar/${turbinadoId}/evento`, { tipo }).catch(() => avisados.delete(k));
}

// Publica: sobe o vídeo e cria o Reel. area: shop | food | mercado | servicos | negocios (empresa).
// Quem precisa saber que o Reel ficou pronto no servidor (ex.: Turbinar logo depois de publicar).
const prontos = new Set();
export const aoPublicarReel = (fn) => (prontos.add(fn), () => prontos.delete(fn));
const avisar = (localId, r) => prontos.forEach((fn) => fn(localId, r));

export async function publicarReel(reel, area) {
  if (!serverOn() || !reel || !reel.video) return avisar(reel && reel.id, reel), reel;
  const v = typeof reel.video === 'string' ? reel.video : null;
  if (!v) return avisar(reel.id, reel), reel;
  try {
    const url = /^https?:/.test(v) && v.startsWith(API_URL) ? v : await uploadMedia(v, 'video/mp4');
    const poster = typeof reel.poster === 'string' && reel.poster.startsWith(API_URL) ? reel.poster.replace(API_URL, '') : undefined;
    const r = await api('POST', '/reels', { video: url.replace(API_URL, ''), poster, titulo: reel.title || '', area, cta: reel.cta || undefined });
    const pronto = { ...reel, ...reelLocal(r) };
    avisar(reel.id, pronto);
    return pronto;
  } catch (e) {
    avisar(reel.id, null);
    throw e;
  }
}

// Reels do servidor de uma área (ou todas, sem área). Atualiza a cada abertura da tela.
export function useServerReels(area) {
  const [lista, setLista] = useState([]);
  useEffect(() => {
    if (!serverOn()) return undefined;
    let vivo = true;
    // Os anúncios dependem da cidade de quem vê (só com a localização já liberada).
    areaQuery()
      .catch(() => '')
      .then((q) => api('GET', `/reels?lugar=reels${area ? `&area=${area}` : ''}${q}`))
      .then((l) => vivo && setLista((l || []).map(reelLocal)))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [area]);
  return lista;
}
