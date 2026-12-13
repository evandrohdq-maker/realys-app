// Fotos da área "Inspire-se" em Viagens (destinos e aventuras).
// Vêm da Wikipédia (a foto principal do artigo) e o crédito, do Wikimedia Commons: autor e licença.
// Só entram fotos com licença livre que deixa usar num app com propaganda (CC BY, CC BY-SA, CC0,
// domínio público), sempre com o crédito. A foto é BAIXADA UMA VEZ e fica guardada no nosso servidor
// (data/viagens/<id>.jpg); o app mostra pelo endereço do Realyz (/viagens/foto/<id>.jpg), sem depender
// do site de fora (o celular às vezes não carregava a foto direto do Commons). O crédito continua.
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { buscarJson as buscarJsonPadrao, licencaAberta, fetchOuCurl, UA } from './acervoFontes.js';

// Baixa a foto (bytes) do Commons. Só aceita imagem de verdade (jpeg/png/webp) e até 8 MB.
export async function baixarFotoPadrao(url) {
  const res = await fetchOuCurl(url, { headers: { 'User-Agent': UA, Accept: 'image/*' }, signal: AbortSignal.timeout(20000), timeoutMs: 20000 });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const tipo = String(res.headers.get('content-type') || '');
  if (!/^image\/(jpeg|png|webp)/.test(tipo)) throw new Error('não é foto');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2000 || buf.length > 8 * 1024 * 1024) throw new Error('tamanho estranho');
  return buf;
}
// Nome seguro do arquivo guardado (só o id do cartão).
export const arquivoGuardado = (id) => (/^[a-z0-9_-]{1,40}$/i.test(String(id)) ? `${id}.jpg` : null);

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

export function makeViagens({ cfg = {}, buscar = buscarJsonPadrao, baixar = baixarFotoPadrao, agora = () => Date.now() } = {}) {
  const cache = new Map(); // artigo → { ate, valor }
  const arquivo = cfg.dataDir ? join(cfg.dataDir, 'viagens-fotos.json') : null;
  const pastaFotos = cfg.dataDir ? join(cfg.dataDir, 'viagens') : null;
  const caminhoFoto = (id) => (pastaFotos && arquivoGuardado(id) ? join(pastaFotos, arquivoGuardado(id)) : null);
  // Guarda a foto no servidor (uma vez só). Devolve o endereço do Realyz, ou null se não deu.
  const guardarFoto = async (id, url) => {
    const destino = caminhoFoto(id);
    if (!destino) return null;
    try {
      if (!existsSync(destino) || statSync(destino).size < 2000) {
        const buf = await baixar(url);
        mkdirSync(pastaFotos, { recursive: true });
        writeFileSync(destino + '.tmp', buf);
        renameSync(destino + '.tmp', destino);
      }
      return `/viagens/foto/${arquivoGuardado(id)}?v=${Math.round(statSync(destino).mtimeMs / 1000)}`;
    } catch (e) {
      return null;
    }
  };
  if (arquivo) {
    try {
      // Guardadas antes de as fotos ficarem no servidor (sem o campo "guardada"): busca de novo, para baixar.
      for (const [k, v] of JSON.parse(readFileSync(arquivo, 'utf8'))) if (v && v.ate > agora() && (!v.valor || 'guardada' in v.valor)) cache.set(k, v);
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
  const umaFoto = async (nomes, id) => {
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
          const original = ii.thumburl || ii.url;
          const nossa = await guardarFoto(id, original);
          return {
            foto: nossa || original, // a nossa cópia; se não deu para baixar agora, o endereço do Commons
            guardada: !!nossa,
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
    // Já guardada no servidor: vale para sempre (não depende mais do Commons).
    if (c && c.valor && c.valor.guardada && caminhoFoto(chave) && existsSync(caminhoFoto(chave))) return c.valor;
    if (c && c.ate > agora()) return c.valor;
    if (andando.has(chave)) return andando.get(chave);
    const p = umaFoto(nomes, chave)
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
  return { fotos, todas, caminhoFoto };
}
