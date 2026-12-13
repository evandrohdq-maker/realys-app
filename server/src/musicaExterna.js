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
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { buscarJson as buscarJsonPadrao } from './acervoFontes.js';

const HORA = 3600000;
// A pessoa está esperando na tela: a Apple ou o YouTube que demorar mais que isso fica de fora desta vez.
const ESPERA_MAX = 8000;
// Estilo do Realyz → o que procurar nas lojas (Brasil). Trap gringo e DJs famosos também.
// Vários termos por estilo: a cada rodízio (2 h) vale outro, para as sugestões e os clipes não ficarem
// sempre os mesmos (cada termo do YouTube fica guardado 7 dias, então girar é que traz clipe novo).
export const BUSCA_POR_ESTILO = {
  Funk: ['funk', 'mc funk', 'funk lançamento', 'funk mandelão', 'funk paulista'],
  Pagode: ['pagode', 'pagode ao vivo', 'pagode lançamento'],
  Rap: ['rap nacional', 'rap nacional lançamento', 'boom bap nacional'],
  Trap: ['trap', 'trap americano', 'trap nacional', 'trap lançamento', 'mafia trap'],
  Eletrônica: ['dj eletronica', 'edm', 'melodic techno', 'afro house', 'progressive house', 'techno rave'],
  Remix: ['remix', 'remix eletronico', 'funk remix'],
  Sertanejo: ['sertanejo', 'sertanejo lançamento', 'sertanejo ao vivo'],
  Gospel: ['gospel', 'trap gospel', 'louvor'],
  Pop: ['pop'],
  Rock: ['rock'],
  MPB: ['mpb'],
  Forró: ['forró'],
  Country: ['country'],
  'Black music': ['black music'],
};
export const ESTILOS_EXTERNOS = Object.keys(BUSCA_POR_ESTILO);
// Artistas de fora em destaque: entram primeiro nas sugestões do estilo deles (algumas músicas e um
// clipe). Vão revezando: a cada 2 horas o destaque de cada estilo é outro da lista. Nunca à venda.
export const ARTISTAS_DESTAQUE = {
  Eletrônica: ['Jan Blomqvist', 'Alok', 'Vintage Culture', 'Anyma', 'Meduza', 'Fred again..'],
  Funk: ['MC Ryan SP', 'Kevin o Chris', 'MC IG', 'Pedro Sampaio'],
  Sertanejo: ['Henrique e Juliano', 'Ana Castela', 'Jorge e Mateus', 'Luan Pereira'],
  Pop: ['Anitta', 'Luísa Sonza', 'Dua Lipa', 'Sabrina Carpenter'],
  Trap: ['Matuê', 'Teto', 'Veigh', 'Travis Scott'],
  Rap: ["Racionais MC's", 'Djonga', 'Filipe Ret', 'BK'],
  Pagode: ['Menos é Mais', 'Thiaguinho', 'Péricles', 'Ferrugem'],
  Gospel: ['Gabriela Rocha', 'Isadora Pompeo', 'Fernandinho', 'Aline Barros'],
  Rock: ['Foo Fighters', 'Linkin Park', 'Legião Urbana', 'Capital Inicial'],
  MPB: ['Marisa Monte', 'Djavan', 'Caetano Veloso', 'Gilberto Gil'],
  Forró: ['Xand Avião', 'Wesley Safadão', 'Mari Fernandez', 'Nattan'],
  Country: ['Morgan Wallen', 'Luke Combs', 'Zach Bryan'],
  'Black music': ['Bruno Mars', 'SZA', 'Beyoncé'],
};
// Gênero da Apple → estilo do Realyz (para separar a parada das mais tocadas por estilo).
export const GENERO_ESTILO = [
  ['Funk', /funk/i],
  ['Sertanejo', /sertanej/i],
  ['Pagode', /pagode|samba/i],
  ['Forró', /forr[oó]|ax[eé]|arrocha|piseiro/i],
  ['Gospel', /gospel|crist[aã]|christian|worship/i],
  ['MPB', /mpb|bossa/i],
  ['Eletrônica', /electr|eletr|dance|house|techno|trance/i],
  ['Trap', /trap/i],
  ['Rap', /hip.?hop|rap/i],
  ['Black music', /r&b|soul/i],
  ['Country', /country/i],
  ['Rock', /rock|metal|alternativ/i],
  ['Pop', /pop/i],
];
export const estiloDoGenero = (g) => (GENERO_ESTILO.find(([, re]) => re.test(String(g || ''))) || [null])[0];
// A parada das mais tocadas do Brasil na Apple (muda todo dia). Dois endereços: se um sair do ar, usa o outro.
const PARADA_URLS = [
  'https://rss.marketingtools.apple.com/api/v2/br/music/most-played/100/songs.json',
  'https://rss.applemarketingtools.com/api/v2/br/music/most-played/100/songs.json',
];
// Indicações do Realyz: músicas escolhidas a dedo que aparecem primeiro para todo mundo (a música e o
// clipe), com o selo "REALYZ INDICA". Não ficam fixas: é uma lista que vai revezando — a cada rodízio
// (2 h) entram INDICADAS_POR_VEZ diferentes. Para trocar, é só mexer nesta lista.
// clipe: o que buscar no YouTube (ex.: a versão ao vivo); sem ele, busca artista + música.
// As 3 primeiras foram as que o Evandro indicou (dez/2026); ficam no rodízio como as outras.
export const INDICACOES = [
  { artist: 'Monolink', title: 'Father Ocean', estilo: 'Eletrônica', clipe: 'Monolink Father Ocean Live Video', clipeTitulo: /live video/i },
  { artist: 'Ben Böhmer', title: 'Beyond Beliefs', estilo: 'Eletrônica', clipe: 'Ben Böhmer Beyond Beliefs Live from König Galerie Berlin', clipeTitulo: /k[oö]nig galerie|berlin/i },
  // Música da Apple: basta o 1º artista (a loja escreve "Lynnic, ItsArius & Dinia").
  { artist: 'Lynnic', title: 'Gravity', estilo: 'Eletrônica', clipe: 'Lynnic ItsArius Dinia Gravity Live Performance', clipeTitulo: /live performance/i },
  { artist: 'RÜFÜS DU SOL', title: 'Innerbloom', estilo: 'Eletrônica', clipe: 'RÜFÜS DU SOL Innerbloom Live' },
  { artist: 'Matuê', title: 'Quer Voar', estilo: 'Trap' },
  { artist: 'Lane 8', title: 'Fingerprint', estilo: 'Eletrônica' },
  { artist: 'Jan Blomqvist', title: 'Time Again', estilo: 'Eletrônica' },
  { artist: 'Fred again..', title: 'Delilah (pull me out of this)', estilo: 'Eletrônica', clipe: 'Fred again Delilah pull me out of this' },
  { artist: 'Travis Scott', title: 'FE!N', estilo: 'Trap', clipe: 'Travis Scott FE!N' },
  { artist: 'Kölsch', title: 'Grey', estilo: 'Eletrônica' },
  { artist: 'Alok', title: 'Hear Me Now', estilo: 'Eletrônica' },
  { artist: 'Monolink', title: 'Return to Oz', estilo: 'Eletrônica', clipe: 'Monolink Return to Oz Live' },
  { artist: 'Teto', title: 'M4', estilo: 'Trap' },
  { artist: 'Ben Böhmer', title: 'Breathing', estilo: 'Eletrônica' },
];
export const INDICADAS_POR_VEZ = 3;
// As indicações deste rodízio (vez = número do rodízio): andam pela lista, sem repetir dentro da vez.
export function indicacoesDaVez(vez, lista = INDICACOES, quantas = INDICADAS_POR_VEZ) {
  if (!lista.length) return [];
  const n = Math.min(quantas, lista.length);
  const ini = (((vez * n) % lista.length) + lista.length) % lista.length;
  return Array.from({ length: n }, (_, k) => lista[(ini + k) % lista.length]);
}
export const RODIZIO = 2 * 3600000; // troca o destaque e o termo de busca do estilo a cada 2 h
// Nome sem acento, "&" vira "e" (a loja escreve "Henrique & Juliano").
const normaliza = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ').trim();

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
    lancado: typeof x.releaseDate === 'string' ? x.releaseDate.slice(0, 10) : null,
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
        // Cota do YouTube acabou ou acesso negado (403/429): repetir não adianta, só atrasa.
        if (/HTTP (403|429)/.test(e.message || '')) throw e;
        // Falhou (o site demorou, caiu a conexão): tenta mais uma vez logo depois.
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
  // ---------- Cota do YouTube ----------
  // 10 mil pontos por dia; cada busca gasta 100 (≈ 100 buscas por dia para o app inteiro). Antes as
  // sugestões (que trocam de artista e de termo a cada 2 h) gastavam a cota sozinhas e, quando ela
  // acabava, os clipes sumiam de TODA busca até umas 5 h da manhã. Agora:
  //   - o que o YouTube respondeu fica guardado 7 dias e num arquivo (reiniciar o servidor não perde);
  //   - as sugestões só usam até metade da cota do dia: o resto fica para quem busca;
  //   - a busca diz ao app quando a cota acabou (youtubeSemCota), para ele avisar em vez de sumir.
  const COTA_DIA = Number(cfg.youtubeCotaDia) || 10000;
  const CUSTO_BUSCA = 100;
  const YT_VALIDADE = 7 * 24 * HORA;
  const arquivoYt = cfg.dataDir ? join(cfg.dataDir, 'musica-externa-youtube.json') : null;
  const ytGuardado = new Map(); // chave → { ate, valor } (só os resultados do YouTube)
  let gasto = { dia: '', pontos: 0 };
  // O dia da cota do YouTube vira à meia-noite do Pacífico (≈ 8 h UTC).
  const diaCota = () => new Date(agora() - 8 * HORA).toISOString().slice(0, 10);
  const pontosHoje = () => (gasto.dia === diaCota() ? gasto.pontos : 0);
  if (arquivoYt) {
    try {
      const j = JSON.parse(readFileSync(arquivoYt, 'utf8'));
      for (const [k, v] of j.cache || []) if (v && v.ate > agora()) ytGuardado.set(k, v);
      if (j.gasto) gasto = j.gasto;
    } catch (e) {}
  }
  let salvarDepois = null;
  const salvarYt = () => {
    if (!arquivoYt || salvarDepois) return;
    salvarDepois = setTimeout(() => {
      salvarDepois = null;
      try {
        mkdirSync(cfg.dataDir, { recursive: true });
        const vivos = [...ytGuardado].filter(([, v]) => v.ate > agora()).slice(-3000);
        writeFileSync(arquivoYt + '.tmp', JSON.stringify({ cache: vivos, gasto }));
        renameSync(arquivoYt + '.tmp', arquivoYt);
      } catch (e) {
        console.warn(`[musica-externa] não salvou o cache do YouTube: ${e.message}`);
      }
    }, 3000);
    salvarDepois.unref?.();
  };
  const gastar = () => {
    const d = diaCota();
    gasto = { dia: d, pontos: (gasto.dia === d ? gasto.pontos : 0) + CUSTO_BUSCA };
    salvarYt();
  };

  const apple = (termo, limite = 25) =>
    guardado(`a|${termo}|${limite}`, 12 * HORA, async () => {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(termo)}&media=music&entity=song&country=BR&lang=pt_br&limit=${limite}`;
      const r = await buscar(url, { timeoutMs: ESPERA_MAX });
      return ((r && r.results) || []).map(daApple).filter(Boolean);
    });
  // Cota diária do YouTube (10 mil unidades; cada busca gasta 100). Acabou (403): para de pedir até ela
  // voltar (meia-noite no horário do Pacífico ≈ 5h em Brasília) e avisa no log uma vez.
  let ytParadoAte = 0;
  const proximaCota = () => {
    const d = new Date(agora());
    const v = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8, 5);
    return v > agora() ? v : v + 24 * HORA;
  };
  // reserva: a busca só sai se o gasto do dia ainda deixar essa parte da cota livre (as sugestões
  // deixam metade para as buscas das pessoas).
  const youtube = (termo, limite = 10, { reserva = 0 } = {}) => {
    if (!chaveYt) return Promise.resolve([]);
    const chave = `y|${termo}|${limite}`;
    const c = ytGuardado.get(chave);
    if (c && c.ate > agora()) return Promise.resolve(c.valor);
    if (agora() < ytParadoAte || pontosHoje() + CUSTO_BUSCA > COTA_DIA - reserva) return Promise.resolve([]);
    return guardado(chave, YT_VALIDADE, async () => {
      // Categoria 10 = Música; só vídeos que o dono deixa tocar fora do YouTube.
      const url =
        'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&videoEmbeddable=true&videoSyndicated=true' +
        `&regionCode=BR&relevanceLanguage=pt&safeSearch=moderate&maxResults=${limite}&q=${encodeURIComponent(termo)}&key=${encodeURIComponent(chaveYt)}`;
      try {
        gastar();
        const r = await buscar(url, { timeoutMs: ESPERA_MAX });
        const valor = ((r && r.items) || []).map(doYoutube).filter(Boolean);
        if (valor.length) (ytGuardado.set(chave, { ate: agora() + YT_VALIDADE, valor }), salvarYt());
        return valor;
      } catch (e) {
        if (/HTTP 403/.test(e.message || '')) {
          ytParadoAte = proximaCota();
          gasto = { dia: diaCota(), pontos: COTA_DIA };
          salvarYt();
          console.warn(`[musica-externa] YouTube: cota do dia acabou (ou a chave foi recusada). Volta ${new Date(ytParadoAte).toISOString()}.`);
        }
        throw e;
      }
    });
  };
  const ytSemCota = () => !!chaveYt && (agora() < ytParadoAte || pontosHoje() + CUSTO_BUSCA > COTA_DIA);
  // Nas sugestões: só com a cota sobrando mais da metade.
  const youtubeSug = (termo, limite) => youtube(termo, limite, { reserva: COTA_DIA / 2 });

  // Parada das mais tocadas (6 h guardada): a lista da Apple não traz a prévia, então busca as
  // músicas pelo id (lookup) para vir com prévia, capa e gênero. Falhou: fica sem (usa as listas fixas).
  const paradaBuscar = () =>
    guardado('parada|br', 6 * HORA, async () => {
      let feed = null;
      let erro = null;
      for (const u of PARADA_URLS) {
        try {
          feed = await buscar(u, { timeoutMs: ESPERA_MAX });
          if (feed && feed.feed && (feed.feed.results || []).length) break;
        } catch (e) {
          erro = e;
        }
      }
      const ids = ((feed && feed.feed && feed.feed.results) || []).map((x) => String(x.id)).filter((x) => /^\d+$/.test(x)).slice(0, 100);
      if (!ids.length) throw erro || new Error('parada vazia');
      const r = await buscar(`https://itunes.apple.com/lookup?id=${ids.join(',')}&country=BR&entity=song`, { timeoutMs: ESPERA_MAX });
      const porId = new Map(((r && r.results) || []).map((x) => [String(x.trackId), x]));
      // Na ordem da parada (a 1ª é a mais tocada), com a posição.
      return ids
        .map((id, i) => {
          const t = daApple(porId.get(id));
          return t ? { ...t, posicao: i + 1, estilo: estiloDoGenero(t.genre) } : null;
        })
        .filter(Boolean);
    });

  // A parada nunca segura as sugestões: devolve na hora a última que veio (ou nada) e atualiza por trás.
  // Falhou: só tenta de novo depois de 1 h (o endereço da Apple pode não responder do servidor).
  let paradaUltima = [];
  let paradaTentarDepois = 0;
  const parada = async () => {
    if (agora() >= paradaTentarDepois) {
      paradaTentarDepois = agora() + HORA;
      paradaBuscar()
        .then((x) => {
          paradaUltima = x;
          paradaTentarDepois = agora() + 6 * HORA;
        })
        .catch((e) => console.warn(`[musica-externa] parada: ${e.message} (tenta de novo em 1 h)`));
    }
    return paradaUltima;
  };
  // Cada parte das sugestões tem prazo: o que demorar fica de fora desta vez (e entra na próxima,
  // quando já estiver guardado). Assim o app nunca fica esperando.
  const comPrazo = (p, ms, padrao) => Promise.race([p, new Promise((ok) => setTimeout(() => ok(padrao), ms).unref?.())]);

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
    return { apple: a, youtube: y, youtubeLigado: !!chaveYt, youtubeSemCota: comYoutube && !y.length && ytSemCota(), falhou };
  };

  // Sugestões pelo gosto do cliente: poucos itens de cada estilo que ele mais ouve, misturados.
  const sugestoes = async (estilos) => {
    const lista = (estilos || []).filter((e) => BUSCA_POR_ESTILO[e]).slice(0, 3);
    const usar = lista.length ? lista : ['Funk', 'Sertanejo', 'Pop'];
    const topo = await seguro(parada(), 'parada'); // a parada é uma só para todos os estilos
    // Indicações: a música certa (mesmo artista e nome) e o clipe dela.
    // Indicações e estilos ao mesmo tempo (antes um esperava o outro).
    const daVez = Math.floor(agora() / RODIZIO);
    const indicadasP = comPrazo(Promise.all(
      indicacoesDaVez(daVez).map(async (m) => {
        const termo = `${m.artist} ${m.title}`;
        const [a, y] = await Promise.all([seguro(apple(termo, 10), 'apple'), seguro(youtubeSug(m.clipe || termo, 5), 'youtube')]);
        // Clipe: o que tem o nome pedido (ex.: "Live Video"); se nenhum tiver, o primeiro.
        const clipe = (m.clipeTitulo && y.find((v) => m.clipeTitulo.test(v.title))) || y[0];
        const certa = a.find((t) => normaliza(t.artist).includes(normaliza(m.artist)) && normaliza(t.title).includes(normaliza(m.title)));
        const marca = (t) => ({ ...t, indicada: true, estilo: m.estilo || t.estilo || null });
        return { apple: certa ? [marca(certa)] : [], youtube: clipe ? [marca(clipe)] : [] };
      }),
    ), 7000, []);
    const porEstilo = (await Promise.all(
      usar.map((e) => comPrazo((async () => {
        // Rodízio: a cada 2 h, outro artista em destaque e outro termo de busca do estilo.
        const vez = Math.floor(agora() / RODIZIO);
        const termos = BUSCA_POR_ESTILO[e];
        const termo = termos[vez % termos.length];
        // Destaque: primeiro quem está tocando agora (parada do estilo); depois a lista fixa.
        const emAlta = topo.filter((t) => t.estilo === e);
        const lista = [...new Set([...emAlta.map((t) => t.artist).slice(0, 8), ...(ARTISTAS_DESTAQUE[e] || [])])];
        const destaques = lista.length ? [lista[vez % lista.length]] : [];
        const [a, y, ...d] = await Promise.all([
          seguro(apple(termo, 25), 'apple'),
          seguro(youtubeSug(termo, 5), 'youtube'),
          ...destaques.map(async (nome) => {
            const [da, dy] = await Promise.all([seguro(apple(nome, 10), 'apple'), seguro(youtubeSug(nome, 2), 'youtube')]);
            // Só as músicas do próprio artista (a busca da loja às vezes traz outros).
            const dele = (t) => normaliza(t.artist).includes(normaliza(nome));
            return { apple: da.filter(dele).slice(0, 3).map((t) => ({ ...t, destaque: true })), youtube: dy.slice(0, 1).map((t) => ({ ...t, destaque: true })) };
          }),
        ]);
        const comEstilo = (t) => ({ ...t, estilo: e });
        // Novidades: as lançadas mais recentemente (últimos 6 meses) entre as do estilo, logo depois do destaque.
        const seisMeses = new Date(agora() - 183 * 86400000).toISOString().slice(0, 10);
        // Vale também o que está na parada do estilo (as lançadas há pouco e que estão tocando).
        const novas = [...emAlta, ...a]
          .filter((t) => t.lancado && t.lancado >= seisMeses)
          .sort((p, q) => (q.lancado > p.lancado ? 1 : -1))
          .filter((t, k, l) => l.findIndex((x) => x.id === t.id) === k)
          .slice(0, 2)
          .map((t) => ({ ...t, novo: true }));
        const idsNovas = new Set(novas.map((t) => t.id));
        // Em alta: até 2 das mais tocadas do estilo agora (girando entre as 6 primeiras).
        const altaResto = emAlta.filter((t) => !idsNovas.has(t.id)).slice(0, 6);
        const alta = altaResto.length ? [0, 1].map((k) => altaResto[(vez + k) % altaResto.length]).filter((t, k, l) => l.indexOf(t) === k).map((t) => ({ ...t, emAlta: true })) : [];
        const usados = new Set([...idsNovas, ...alta.map((t) => t.id)]);
        // O resto do estilo começa num ponto diferente a cada rodízio (a lista não fica sempre igual).
        const resto = a.filter((t) => !usados.has(t.id));
        const giro = resto.length ? (vez * 5) % resto.length : 0;
        const apples = [...d.flatMap((x) => x.apple), ...novas, ...alta, ...resto.slice(giro), ...resto.slice(0, giro)]
          .filter((t, k, l) => l.findIndex((x) => x.id === t.id) === k)
          .slice(0, 8)
          .map(comEstilo);
        // Clipes do estilo: começam num ponto diferente a cada rodízio (não fica sempre o mesmo na frente).
        const gy = y.length ? (vez * 2) % y.length : 0;
        const videos = [...d.flatMap((x) => x.youtube), ...y.slice(gy), ...y.slice(0, gy)]
          .filter((t, k, l) => l.findIndex((x) => x.id === t.id) === k)
          .slice(0, 3)
          .map(comEstilo);
        return { estilo: e, apple: apples, youtube: videos };
      })(), 8000, null)),
    )).filter(Boolean); // estilo que demorou fica de fora desta vez
    const indicadas = await indicadasP;
    // Intercala os estilos (um de cada vez) para a lista não ficar só de um.
    const mistura = (k) => {
      const out = [];
      const vistos = new Set();
      for (let i = 0; i < 10; i++) for (const p of porEstilo) if (p[k][i] && !vistos.has(p[k][i].id)) (vistos.add(p[k][i].id), out.push(p[k][i]));
      return out;
    };
    const primeiro = (k) => {
      const ind = indicadas.flatMap((x) => x[k]);
      const ids = new Set(ind.map((t) => t.id));
      return [...ind, ...mistura(k).filter((t) => !ids.has(t.id))];
    };
    return { estilos: usar, apple: primeiro('apple').slice(0, 15), youtube: primeiro('youtube').slice(0, 6), youtubeLigado: !!chaveYt };
  };

  // Fila de clipes que não acaba: chegou no último, o app pede mais. Vêm clipes do mesmo artista e do
  // mesmo estilo, intercalados, sem os que já tocaram. Usa a parte da cota das sugestões (a busca da
  // pessoa nunca fica sem) e, se ela acabou, o que já está guardado de outras buscas e sugestões.
  const maisClipes = async ({ artista = '', estilo = '', excluir = [] } = {}) => {
    const fora = new Set((excluir || []).map((x) => String(x)));
    const termos = [];
    const a = limpa(artista, 60).toLowerCase();
    if (a.length >= 2) termos.push(a);
    // Até 3 termos do estilo, começando num diferente a cada rodízio (poupa a cota e varia a fila).
    const doEstilo = BUSCA_POR_ESTILO[estilo] || [];
    const ini = doEstilo.length ? Math.floor(agora() / RODIZIO) % doEstilo.length : 0;
    for (const t of [...doEstilo.slice(ini), ...doEstilo.slice(0, ini)].slice(0, 3)) termos.push(t);
    const listas = await Promise.all(termos.map((t) => seguro(youtubeSug(t, 10), 'youtube')));
    const vistos = new Set();
    const novo = (t) => t && t.videoId && !fora.has(t.videoId) && !vistos.has(t.videoId) && vistos.add(t.videoId);
    const out = [];
    for (let i = 0; i < 10; i++) for (const l of listas) if (l[i] && novo(l[i])) out.push(estilo ? { ...l[i], estilo } : l[i]);
    if (out.length < 5) {
      const guardados = [];
      for (const [, v] of ytGuardado) if (v.ate > agora()) for (const t of v.valor || []) guardados.push(t);
      for (let k = guardados.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [guardados[k], guardados[j]] = [guardados[j], guardados[k]];
      }
      for (const t of guardados) if (out.length < 10 && novo(t)) out.push(t);
    }
    return { youtube: out.slice(0, 10) };
  };

  return { buscar: buscarTudo, sugestoes, maisClipes, limparCache: () => (cache.clear(), ytGuardado.clear()), cotaYoutube: () => ({ usados: pontosHoje(), dia: COTA_DIA }) };
}
