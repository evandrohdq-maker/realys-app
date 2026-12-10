// Músicas de fora do Realyz (as famosas: funk, pagode, trap, DJs…). Não são nossas, então:
//   - nunca são vendidas nem baixadas, e não entram no acervo nem no banco;
//   - Apple Music (iTunes Search API, sem chave): só a prévia de 30 s, sempre ao lado do botão
//     "Ouvir no Apple Music" (a regra deles: a prévia serve para promover a música na loja);
//   - YouTube (YouTube Data API, precisa de YOUTUBE_API_KEY): só o clipe no player oficial do
//     YouTube, sem tirar a propaganda dele e sem anúncio nosso em cima do vídeo.
// O Deezer e o Spotify ficaram de fora: os termos do Deezer proíbem app com propaganda e o Spotify
// não entrega mais a prévia para apps novos (nov/2024).
//
// Nada carrega quando o app abre: a busca só roda quando a pessoa aperta "buscar", e as sugestões
// são poucas (por estilo). As respostas ficam um tempo só na memória do servidor (o Apple pede
// cache das buscas; o YouTube tem cota diária: cada busca gasta 100 dos 10 mil pontos do dia).
import { buscarJson as buscarJsonPadrao } from './acervoFontes.js';

const HORA = 3600000;
// A pessoa está esperando na tela: a Apple ou o YouTube que demorar mais que isso fica de fora desta vez.
const ESPERA_MAX = 8000;
// Estilo do Realyz → o que procurar nas lojas (Brasil). Trap gringo e DJs famosos também.
export const BUSCA_POR_ESTILO = {
  Funk: ['funk', 'mc funk'],
  Pagode: ['pagode'],
  Rap: ['rap nacional'],
  Trap: ['trap', 'trap americano'],
  Eletrônica: ['dj eletronica', 'edm'],
  Remix: ['remix'],
  Sertanejo: ['sertanejo'],
  Gospel: ['gospel'],
  Pop: ['pop'],
  Rock: ['rock'],
  MPB: ['mpb'],
  Forró: ['forró'],
  Country: ['country'],
  'Black music': ['black music'],
};
export const ESTILOS_EXTERNOS = Object.keys(BUSCA_POR_ESTILO);
// Artistas de fora escolhidos a dedo: entram primeiro nas sugestões do estilo deles
// (algumas músicas e um clipe), misturados com o resto. Continuam nunca à venda.
export const ARTISTAS_DESTAQUE = {
  Eletrônica: ['Jan Blomqvist'],
};

const limpa = (s, n = 120) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const html = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// Música da Apple (iTunes Search API) no formato do Realyz. Sem prévia ou sem link da loja, fica de fora.
export function daApple(x) {
  if (!x || x.kind !== 'song' || !/^https:\/\//.test(x.previewUrl || '') || !/^https:\/\//.test(x.trackViewUrl || '')) return null;
  return {
    id: 'apple:' + x.trackId,
    fonte: 'apple',
    title: limpa(x.trackName, 90),
    artist: limpa(x.artistName, 80),
    album: limpa(x.collectionName, 90) || null,
    genre: limpa(x.primaryGenreName, 40) || null,
    // Capa maior (a busca manda 100x100; o mesmo endereço serve em 300x300).
    cover: x.artworkUrl100 ? String(x.artworkUrl100).replace(/100x100bb/, '300x300bb') : null,
    preview: x.previewUrl,
    link: x.trackViewUrl,
    explicit: x.trackExplicitness === 'explicit',
  };
}
// Vídeo do YouTube no formato do Realyz (só o id: o app mostra no player oficial).
export function doYoutube(x) {
  const id = x && x.id && x.id.videoId;
  if (!id || !/^[\w-]{6,20}$/.test(id) || !x.snippet) return null;
  const s = x.snippet;
  const th = s.thumbnails || {};
  return {
    id: 'yt:' + id,
    fonte: 'youtube',
    videoId: id,
    title: limpa(html(s.title), 100),
    artist: limpa(html(s.channelTitle), 80),
    cover: (th.high || th.medium || th.default || {}).url || null,
    link: `https://www.youtube.com/watch?v=${id}`,
  };
}

export function makeMusicaExterna({ cfg = {}, buscar = buscarJsonPadrao, agora = () => Date.now() } = {}) {
  const cache = new Map(); // chave → { ate, valor }
  const andando = new Map(); // a mesma busca pedida por várias pessoas ao mesmo tempo: vai uma vez só
  const guardado = async (chave, validade, fazer) => {
    const c = cache.get(chave);
    if (c && c.ate > agora()) return c.valor;
    if (andando.has(chave)) return andando.get(chave);
    const p = (async () => {
      let valor;
      try {
        valor = await fazer();
      } catch (e) {
        // Falhou (a Apple limita pedidos seguidos, o site demorou): tenta mais uma vez logo depois.
        await new Promise((ok) => setTimeout(ok, 900));
        valor = await fazer();
      }
      if (cache.size > 2000) cache.delete(cache.keys().next().value); // o mais antigo sai
      // Vazio fica guardado pouco tempo (10 min): pode ter sido só um momento ruim da fonte.
      cache.set(chave, { ate: agora() + (valor && valor.length ? validade : 10 * 60000), valor });
      return valor;
    })();
    andando.set(chave, p);
    try {
      return await p;
    } finally {
      andando.delete(chave);
    }
  };
  const chaveYt = cfg.youtubeApiKey || '';

  const apple = (termo, limite = 25) =>
    guardado(`a|${termo}|${limite}`, 12 * HORA, async () => {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(termo)}&media=music&entity=song&country=BR&lang=pt_br&limit=${limite}`;
      const r = await buscar(url, { timeoutMs: ESPERA_MAX });
      return ((r && r.results) || []).map(daApple).filter(Boolean);
    });
  const youtube = (termo, limite = 10) =>
    !chaveYt
      ? Promise.resolve([])
      : guardado(`y|${termo}|${limite}`, 24 * HORA, async () => {
          // Categoria 10 = Música; só vídeos que o dono deixa tocar fora do YouTube.
          const url =
            'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&videoEmbeddable=true&videoSyndicated=true' +
            `&regionCode=BR&relevanceLanguage=pt&safeSearch=moderate&maxResults=${limite}&q=${encodeURIComponent(termo)}&key=${encodeURIComponent(chaveYt)}`;
          const r = await buscar(url, { timeoutMs: ESPERA_MAX });
          return ((r && r.items) || []).map(doYoutube).filter(Boolean);
        });
  // Uma fonte fora do ar não derruba a outra.
  // Quem falhou vai na resposta (falhou: ['apple']): o app tenta de novo sozinho em vez de desistir.
  const seguro = (p, nome, falhas) =>
    p.catch((e) => {
      console.warn(`[musica-externa] ${nome}: ${e.message}`);
      if (falhas) falhas.push(nome);
      return [];
    });

  // comYoutube: falso enquanto a pessoa digita (só a Apple, sem gastar a cota do YouTube);
  // verdadeiro quando ela aperta buscar.
  const buscarTudo = async (q, { comYoutube = true } = {}) => {
    const termo = limpa(q, 80).toLowerCase();
    if (termo.length < 2) return { apple: [], youtube: [], youtubeLigado: !!chaveYt };
    const falhou = [];
    const [a, y] = await Promise.all([seguro(apple(termo), 'apple', falhou), comYoutube ? seguro(youtube(termo), 'youtube', falhou) : Promise.resolve([])]);
    return { apple: a, youtube: y, youtubeLigado: !!chaveYt, falhou };
  };

  // Sugestões pelo gosto do cliente: poucos itens de cada estilo que ele mais ouve, misturados.
  const sugestoes = async (estilos) => {
    const lista = (estilos || []).filter((e) => BUSCA_POR_ESTILO[e]).slice(0, 3);
    const usar = lista.length ? lista : ['Funk', 'Sertanejo', 'Pop'];
    const porEstilo = await Promise.all(
      usar.map(async (e) => {
        const termos = BUSCA_POR_ESTILO[e];
        const destaques = ARTISTAS_DESTAQUE[e] || [];
        const [a, y, ...d] = await Promise.all([
          seguro(apple(termos[0], 25), 'apple'),
          seguro(youtube(termos[0], 5), 'youtube'),
          ...destaques.map(async (nome) => {
            const [da, dy] = await Promise.all([seguro(apple(nome, 10), 'apple'), seguro(youtube(nome, 2), 'youtube')]);
            // Só as músicas do próprio artista (a busca da loja às vezes traz outros).
            const dele = (t) => String(t.artist || '').toLowerCase().includes(nome.toLowerCase());
            return { apple: da.filter(dele).slice(0, 3), youtube: dy.slice(0, 1) };
          }),
        ]);
        const comEstilo = (t) => ({ ...t, estilo: e });
        const apples = [...d.flatMap((x) => x.apple), ...a].slice(0, 8).map(comEstilo);
        const videos = [...d.flatMap((x) => x.youtube), ...y].slice(0, 3).map(comEstilo);
        return { estilo: e, apple: apples, youtube: videos };
      }),
    );
    // Intercala os estilos (um de cada vez) para a lista não ficar só de um.
    const mistura = (k) => {
      const out = [];
      const vistos = new Set();
      for (let i = 0; i < 10; i++) for (const p of porEstilo) if (p[k][i] && !vistos.has(p[k][i].id)) (vistos.add(p[k][i].id), out.push(p[k][i]));
      return out;
    };
    return { estilos: usar, apple: mistura('apple').slice(0, 15), youtube: mistura('youtube').slice(0, 6), youtubeLigado: !!chaveYt };
  };

  return { buscar: buscarTudo, sugestoes, limparCache: () => cache.clear() };
}
