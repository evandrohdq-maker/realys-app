// Fotos da área "Inspire-se" em Viagens (destinos e aventuras).
// Vêm da Wikipédia (a foto principal do artigo) e o crédito, do Wikimedia Commons: autor e licença.
// Só entram fotos com licença livre que deixa usar num app com propaganda (CC BY, CC BY-SA, CC0,
// domínio público), sempre com o crédito. Nada é baixado para o servidor: o app mostra a foto pelo
// endereço do Commons. Fica guardado 7 dias na memória (e num arquivo), para não perguntar toda hora.
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { buscarJson as buscarJsonPadrao, licencaAberta } from './acervoFontes.js';

const DIA = 24 * 3600000;
const semHtml = (t) => String(t || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// Nome do arquivo no Commons a partir do endereço da foto (inteira ou miniatura).
export function arquivoDaFoto(url) {
  const u = String(url || '');
  const m = /\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/.exec(u);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch (e) {
    return m[1];
  }
}

// Artigos da Wikipédia de cada cartão (o app mostra pelo mesmo id). Mais de um nome: tenta em ordem.
export const ARTIGOS_VIAGENS = {
  canela: ['Cascata do Caracol', 'Gramado', 'Canela (Rio Grande do Sul)'],
  aparados: ['Cânion Itaimbezinho', 'Parque Nacional de Aparados da Serra', 'Cambará do Sul'],
  vinhedos: ['Vale dos Vinhedos', 'Bento Gonçalves'],
  iguacu: ['Cataratas do Iguaçu', 'Iguazu Falls'],
  bonito: ['Bonito (Mato Grosso do Sul)', 'Gruta do Lago Azul'],
  lencois: ['Parque Nacional dos Lençóis Maranhenses', 'Lençóis Maranhenses National Park'],
  chapada: ['Parque Nacional da Chapada Diamantina', 'Chapada Diamantina'],
  noronha: ['Fernando de Noronha', 'Baía do Sancho'],
  jalapao: ['Jalapão', 'Parque Estadual do Jalapão'],
  rastro: ['Serra do Rio do Rastro', 'Urubici', 'Morro da Igreja'],
  floripa: ['Florianópolis', 'Lagoa da Conceição'],
  rio: ['Pão de Açúcar', 'Rio de Janeiro'],
  trilha: ['Caminhada', 'Hiking', 'Trekking'],
  bungee: ['Bungee jumping', 'Bungee jump'],
  rafting: ['Rafting'],
  parapente: ['Parapente', 'Paragliding'],
  rapel: ['Rapel', 'Abseiling'],
  mergulho: ['Mergulho autônomo', 'Scuba diving'],
  tirolesa: ['Tirolesa', 'Zip line'],
  bike: ['Mountain bike', 'Mountain biking'],
};

export function makeViagens({ cfg = {}, buscar = buscarJsonPadrao, agora = () => Date.now() } = {}) {
  const cache = new Map(); // artigo → { ate, valor }
  const arquivo = cfg.dataDir ? join(cfg.dataDir, 'viagens-fotos.json') : null;
  if (arquivo) {
    try {
      for (const [k, v] of JSON.parse(readFileSync(arquivo, 'utf8'))) if (v && v.ate > agora()) cache.set(k, v);
    } catch (e) {}
  }
  let salvar = null;
  const guardar = () => {
    if (!arquivo || salvar) return;
    salvar = setTimeout(() => {
      salvar = null;
      try {
        mkdirSync(cfg.dataDir, { recursive: true });
        writeFileSync(arquivo + '.tmp', JSON.stringify([...cache].filter(([, v]) => v.ate > agora())));
        renameSync(arquivo + '.tmp', arquivo);
      } catch (e) {}
    }, 3000);
    salvar.unref?.();
  };

  // Um artigo: tenta cada nome (português e depois inglês) até achar um com foto de licença livre.
  const umaFoto = async (nomes) => {
    for (const nome of nomes) {
      for (const lang of ['pt', 'en']) {
        try {
          const r = await buscar(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(nome).replace(/ /g, '_'))}`, { timeoutMs: 8000 });
          const src = r && (r.originalimage || r.thumbnail) && (r.originalimage || r.thumbnail).source;
          const file = arquivoDaFoto(src);
          if (!file || /\.svg$/i.test(file)) continue; // mapa, bandeira ou brasão não serve
          const m = await buscar(
            'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280' +
              `&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl&titles=${encodeURIComponent('File:' + file)}`,
            { timeoutMs: 8000 },
          );
          const p = Object.values((m && m.query && m.query.pages) || {})[0];
          const ii = p && p.imageinfo && p.imageinfo[0];
          if (!ii) continue;
          const meta = ii.extmetadata || {};
          const v = (k) => (meta[k] && meta[k].value) || '';
          const licenca = licencaAberta(v('LicenseUrl'), v('LicenseShortName'));
          if (!licenca) continue;
          return {
            foto: ii.thumburl || ii.url,
            autor: semHtml(v('Artist')).slice(0, 80) || 'Autor no Wikimedia Commons',
            licenca,
            fonte: ii.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`,
          };
        } catch (e) {}
      }
    }
    return null;
  };

  const andando = new Map();
  const foto = async (chave, nomes) => {
    const c = cache.get(chave);
    if (c && c.ate > agora()) return c.valor;
    if (andando.has(chave)) return andando.get(chave);
    const p = umaFoto(nomes)
      .then((valor) => {
        // Sem foto: tenta de novo em 1 dia (pode ter sido a Wikipédia fora do ar).
        cache.set(chave, { ate: agora() + (valor ? 7 * DIA : DIA), valor });
        guardar();
        return valor;
      })
      .finally(() => andando.delete(chave));
    andando.set(chave, p);
    return p;
  };

  // pedidos: [{ id, artigos: ['Gramado', ...] }] → { id: { foto, autor, licenca, fonte } | null }
  // A tela nunca espera mais que 9 s: o que demorar vem na próxima vez (já guardado).
  const fotos = async (pedidos) => {
    const lista = (pedidos || []).slice(0, 40);
    const prazo = new Promise((ok) => setTimeout(ok, 9000).unref?.());
    const out = {};
    await Promise.race([
      Promise.all(lista.map(async (x) => (out[x.id] = await foto(x.id, x.artigos)))),
      prazo,
    ]);
    for (const x of lista) if (!(x.id in out)) out[x.id] = null;
    return out;
  };

  const todas = () => fotos(Object.entries(ARTIGOS_VIAGENS).map(([id, artigos]) => ({ id, artigos })));
  return { fotos, todas };
}
