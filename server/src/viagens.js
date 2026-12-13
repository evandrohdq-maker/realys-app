// Fotos da área Viagens (destinos e aventuras): a foto principal e uma GALERIA com mais fotos de cada lugar.
//
// De onde vêm: Wikimedia Commons (a foto principal do artigo da Wikipédia e, para a galeria, uma busca
// no próprio Commons pelo nome do lugar). Só entram fotos com licença livre que deixa usar num app com
// propaganda (CC BY, CC BY-SA, CC0, domínio público), sempre com o crédito (autor e licença).
//
// Regra do Realyz: a foto fica SALVA NO NOSSO SERVIDOR (data/viagens/<id>.jpg) e o celular só recebe o
// endereço do Realyz (/viagens/foto/<id>.jpg). Nunca o link do Commons: o celular às vezes não carrega
// direto de lá, e foi isso que deixou a página do Cambará só com o triângulo (dez/2026).
//   - Os downloads vão numa fila, um de cada vez e com pausa (o Commons recusa muitos ao mesmo tempo).
//   - Falhou? Tenta outros tamanhos, o arquivo inteiro e, de novo, mais tarde (não desiste por 7 dias).
//   - Se a foto ainda não chegou quando o celular pede, o servidor tenta baixar na hora.
//
// O servidor também "pesquisa sozinho": toda semana procura fotos novas de cada lugar e vai somando
// na galeria (até GALERIA_MAX por lugar), sem repetir.
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { buscarJson as buscarJsonPadrao, licencaAberta, fetchOuCurl, viaCurl, UA } from './acervoFontes.js';

const DIA = 24 * 3600000;
const MIN = 60000;
export const GALERIA_MAX = 8;
const semHtml = (t) => String(t || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// Baixa a foto (bytes). Só aceita imagem de verdade (jpeg/png/webp) e até 12 MB.
// Tenta pelo fetch do Node e, se a conexão ou a resposta falhar, pelo curl do sistema.
export async function baixarFotoPadrao(url) {
  const headers = { 'User-Agent': UA, Accept: 'image/jpeg,image/png,image/webp,image/*' };
  const confere = async (res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const tipo = String(res.headers.get('content-type') || '');
    if (!/^image\/(jpeg|png|webp)/.test(tipo)) throw new Error(`não é foto (${tipo || 'sem tipo'})`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2000 || buf.length > 12 * 1024 * 1024) throw new Error('tamanho estranho');
    return buf;
  };
  try {
    return await confere(await fetchOuCurl(url, { headers, signal: AbortSignal.timeout(25000), timeoutMs: 25000 }));
  } catch (e) {
    if (/HTTP 429/.test(e.message)) throw e; // pediu calma: o curl não muda nada
    return confere(await viaCurl(url, { headers, timeoutMs: 30000 }));
  }
}
// Nome seguro do arquivo guardado (só o id do cartão, ou id-g1… para a galeria).
export const arquivoGuardado = (id) => (/^[a-z0-9_-]{1,40}$/i.test(String(id)) ? `${id}.jpg` : null);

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
  missoes: ['São Miguel das Missões', 'Sítio Arqueológico de São Miguel Arcanjo'],
  torres: ['Parque Estadual da Guarita', 'Torres (Rio Grande do Sul)'],
  pomerode: ['Pomerode', 'Blumenau'],
  ouropreto: ['Ouro Preto', 'Centro histórico de Ouro Preto'],
  paraty: ['Paraty', 'Centro histórico de Paraty'],
  jeri: ['Jericoacoara', 'Parque Nacional de Jericoacoara'],
  maragogi: ['Maragogi', 'São Miguel dos Milagres'],
  pantanal: ['Pantanal', 'Pantanal Matogrossense National Park'],
  trilha: ['Caminhada', 'Hiking', 'Trekking'],
  bungee: ['Bungee jumping', 'Bungee jump'],
  rafting: ['Rafting'],
  parapente: ['Parapente', 'Paragliding'],
  rapel: ['Rapel', 'Abseiling'],
  mergulho: ['Mergulho autônomo', 'Scuba diving'],
  tirolesa: ['Tirolesa', 'Zip line'],
  bike: ['Mountain bike', 'Mountain biking'],
};

// O que procurar no Commons para a galeria de cada lugar (vários termos: soma o que achar em cada um).
export const GALERIA_TERMOS = {
  canela: ['Cascata do Caracol', 'Gramado Rio Grande do Sul', 'Lago Negro Gramado'],
  aparados: ['Itaimbezinho', 'Cânion Fortaleza Cambará', 'Aparados da Serra'],
  vinhedos: ['Vale dos Vinhedos', 'Bento Gonçalves vinhedo'],
  iguacu: ['Cataratas do Iguaçu', 'Garganta do Diabo Iguaçu'],
  bonito: ['Bonito Mato Grosso do Sul rio', 'Gruta do Lago Azul', 'Rio da Prata Bonito'],
  lencois: ['Lençóis Maranhenses', 'Lagoa Azul Lençóis'],
  chapada: ['Chapada Diamantina', 'Morro do Pai Inácio', 'Cachoeira da Fumaça'],
  noronha: ['Fernando de Noronha', 'Baía do Sancho', 'Morro Dois Irmãos Noronha'],
  jalapao: ['Jalapão', 'Fervedouro Jalapão', 'Dunas do Jalapão'],
  rastro: ['Serra do Rio do Rastro', 'Morro da Igreja Urubici', 'Urubici'],
  floripa: ['Florianópolis praia', 'Lagoa da Conceição', 'Ponte Hercílio Luz'],
  rio: ['Pão de Açúcar Rio de Janeiro', 'Cristo Redentor', 'Copacabana'],
  missoes: ['São Miguel das Missões ruínas', 'São Miguel Arcanjo ruínas'],
  torres: ['Parque da Guarita Torres', 'Torres Rio Grande do Sul praia'],
  pomerode: ['Pomerode', 'Pomerode enxaimel'],
  ouropreto: ['Ouro Preto', 'Ouro Preto igreja'],
  paraty: ['Paraty centro histórico', 'Paraty baía'],
  jeri: ['Jericoacoara', 'Pedra Furada Jericoacoara', 'Duna do Pôr do Sol Jericoacoara'],
  maragogi: ['Maragogi', 'São Miguel dos Milagres praia'],
  pantanal: ['Pantanal', 'Pantanal jaguar', 'Transpantaneira'],
  trilha: ['hiking trail mountain Brazil', 'trekking mountain'],
  bungee: ['bungee jumping', 'bungee jump bridge'],
  rafting: ['rafting', 'whitewater rafting'],
  parapente: ['paragliding', 'parapente'],
  rapel: ['abseiling', 'rappelling waterfall'],
  mergulho: ['scuba diving coral', 'Fernando de Noronha diving'],
  tirolesa: ['zip line', 'zipline forest'],
  bike: ['mountain biking', 'mountain bike trail'],
};

// Arquivo que não é foto de paisagem (mapa, brasão, logo, bandeira, desenho, selo...).
const NAO_SERVE = /\.(svg|gif|tif|tiff|pdf|djvu|webm|ogv)$|\b(map|mapa|locator|localiza|brasao|brasão|coat|logo|flag|bandeira|selo|stamp|diagram|diagrama|esquema|chart|grafico|gráfico|drawing|desenho|plan|planta|icon|ícone)\b/i;

export function makeViagens({ cfg = {}, buscar = buscarJsonPadrao, baixar = baixarFotoPadrao, agora = () => Date.now(), pausa = 1200 } = {}) {
  const cache = new Map(); // id → { ate, valor }   (valor: { foto, guardada, autor, licenca, fonte, originais, galeria })
  const arquivo = cfg.dataDir ? join(cfg.dataDir, 'viagens-fotos.json') : null;
  const pastaFotos = cfg.dataDir ? join(cfg.dataDir, 'viagens') : null;
  const caminhoFoto = (id) => (pastaFotos && arquivoGuardado(id) ? join(pastaFotos, arquivoGuardado(id)) : null);
  const temFoto = (id) => {
    const c = caminhoFoto(id);
    try {
      return !!c && existsSync(c) && statSync(c).size >= 2000;
    } catch (e) {
      return false;
    }
  };
  const nossoEndereco = (id) => `/viagens/foto/${arquivoGuardado(id)}?v=${Math.round(statSync(caminhoFoto(id)).mtimeMs / 1000)}`;

  if (arquivo) {
    try {
      for (const [k, v] of JSON.parse(readFileSync(arquivo, 'utf8'))) if (v && v.valor && v.valor.originais) cache.set(k, v);
    } catch (e) {}
  }
  let salvar = null;
  const guardar = () => {
    if (!arquivo || salvar) return;
    salvar = setTimeout(() => {
      salvar = null;
      try {
        mkdirSync(cfg.dataDir, { recursive: true });
        writeFileSync(arquivo + '.tmp', JSON.stringify([...cache]));
        renameSync(arquivo + '.tmp', arquivo);
      } catch (e) {}
    }, 3000);
    salvar.unref?.();
  };

  // ---------- Fila de downloads (um por vez, com pausa) ----------
  // Duas filas: a das capas (o que aparece primeiro na tela) não espera a das galerias.
  const filas = { capa: Promise.resolve(), galeria: Promise.resolve() };
  const tentativas = new Map(); // id → { falhas, depois }  (quando pode tentar de novo)
  const espera = (ms) => (ms > 0 ? new Promise((ok) => setTimeout(ok, ms).unref?.()) : Promise.resolve());
  // Baixa a primeira que der certo entre os endereços (tamanhos diferentes e o arquivo inteiro).
  const baixarUm = (id, originais) => {
    const qual = /-g\d+$/.test(id) ? 'galeria' : 'capa';
    const p = filas[qual].then(async () => {
      if (temFoto(id)) return true;
      if (!pastaFotos || !arquivoGuardado(id)) return false;
      const t = tentativas.get(id);
      if (t && t.depois > agora()) return false;
      let ultimoErro = null;
      for (const url of originais || []) {
        try {
          const buf = await baixar(url);
          mkdirSync(pastaFotos, { recursive: true });
          const destino = caminhoFoto(id);
          writeFileSync(destino + '.tmp', buf);
          renameSync(destino + '.tmp', destino);
          tentativas.delete(id);
          await espera(pausa);
          return true;
        } catch (e) {
          ultimoErro = e;
          // O Commons pediu calma: espera bem mais antes do próximo endereço.
          await espera(/HTTP 429/.test(e.message || '') ? pausa * 10 : pausa);
        }
      }
      const falhas = ((t && t.falhas) || 0) + 1;
      // Tenta de novo em 10 min, 20, 40… até no máximo 6 h.
      tentativas.set(id, { falhas, depois: agora() + Math.min(6 * 60, 10 * 2 ** (falhas - 1)) * MIN });
      console.warn(`[viagens] não baixou a foto ${id}: ${ultimoErro ? ultimoErro.message : 'sem endereço'} (tentativa ${falhas})`);
      return false;
    });
    filas[qual] = p.catch(() => {});
    return p;
  };

  // Endereços para baixar uma foto do Commons: miniatura 1280, 960 e o arquivo inteiro.
  const enderecos = (ii, file) => {
    const lista = [];
    if (ii.thumburl) lista.push(ii.thumburl);
    if (ii.thumburl && /\/1280px-/.test(ii.thumburl)) lista.push(ii.thumburl.replace('/1280px-', '/960px-'));
    if (ii.url && (!ii.size || ii.size < 12 * 1024 * 1024)) lista.push(ii.url);
    if (file) lista.push(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1280`);
    return [...new Set(lista)];
  };
  const credito = (ii, file) => {
    const meta = ii.extmetadata || {};
    const v = (k) => (meta[k] && meta[k].value) || '';
    const licenca = licencaAberta(v('LicenseUrl'), v('LicenseShortName'));
    if (!licenca) return null;
    return {
      autor: semHtml(v('Artist')).slice(0, 80) || 'Autor no Wikimedia Commons',
      licenca,
      fonte: ii.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`,
      originais: enderecos(ii, file),
      arquivo: file,
    };
  };
  const IIPROP = 'prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl';

  // A foto principal: tenta cada nome de artigo (português e depois inglês).
  const principal = async (nomes) => {
    for (const nome of nomes) {
      for (const lang of ['pt', 'en']) {
        try {
          const r = await buscar(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(nome).replace(/ /g, '_'))}`, { timeoutMs: 8000 });
          const src = r && (r.originalimage || r.thumbnail) && (r.originalimage || r.thumbnail).source;
          const file = arquivoDaFoto(src);
          if (!file || NAO_SERVE.test(file)) continue; // mapa, bandeira ou brasão não serve
          const m = await buscar(`https://commons.wikimedia.org/w/api.php?action=query&format=json&${IIPROP}&titles=${encodeURIComponent('File:' + file)}`, { timeoutMs: 8000 });
          const p = Object.values((m && m.query && m.query.pages) || {})[0];
          const ii = p && p.imageinfo && p.imageinfo[0];
          const c = ii && credito(ii, file);
          if (c) return c;
        } catch (e) {}
      }
    }
    return null;
  };

  // Galeria: busca no Commons pelos termos do lugar. Só foto deitada (paisagem), grande e de licença livre.
  const pesquisarGaleria = async (termos, jaTem) => {
    const achadas = [];
    const vistos = new Set(jaTem);
    for (const termo of termos || []) {
      try {
        const m = await buscar(
          `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=25&gsrsearch=${encodeURIComponent(termo + ' filetype:bitmap')}&${IIPROP}`,
          { timeoutMs: 10000 },
        );
        const paginas = Object.values((m && m.query && m.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
        for (const p of paginas) {
          const file = String(p.title || '').replace(/^File:/, '');
          const ii = p.imageinfo && p.imageinfo[0];
          if (!file || !ii || vistos.has(file) || NAO_SERVE.test(file)) continue;
          if (!ii.width || !ii.height || ii.width < 1000 || ii.width < ii.height * 1.15) continue; // paisagem, grande
          const c = credito(ii, file);
          if (!c) continue;
          vistos.add(file);
          achadas.push(c);
          if (achadas.length >= 4) break; // de cada termo, poucas: mistura os pontos do lugar
        }
      } catch (e) {}
    }
    return achadas;
  };

  // O que vai para o celular: só endereços do Realyz (das fotos que já estão no servidor).
  const publico = (id, v) => {
    if (!v) return null;
    const galeria = (v.galeria || [])
      .map((g, i) => (temFoto(`${id}-g${i + 1}`) ? { foto: nossoEndereco(`${id}-g${i + 1}`), autor: g.autor, licenca: g.licenca, fonte: g.fonte } : null))
      .filter(Boolean);
    const tem = temFoto(id);
    if (!tem && !galeria.length) return null;
    const capa = tem ? { foto: nossoEndereco(id), autor: v.autor, licenca: v.licenca, fonte: v.fonte } : galeria[0];
    return { ...capa, guardada: true, galeria };
  };

  // Baixa (na fila) o que ainda falta deste lugar.
  const completar = (id, v) => {
    const passos = [];
    if (v.originais && !temFoto(id)) passos.push(baixarUm(id, v.originais));
    (v.galeria || []).forEach((g, i) => {
      if (!temFoto(`${id}-g${i + 1}`)) passos.push(baixarUm(`${id}-g${i + 1}`, g.originais));
    });
    return Promise.all(passos);
  };

  const andando = new Map();
  const lugar = (id, nomes) => {
    const c = cache.get(id);
    if (c && c.ate > agora()) {
      completar(id, c.valor || {}).catch(() => {}); // o que faltou baixar vai tentando por trás
      return Promise.resolve(c.valor);
    }
    if (andando.has(id)) return andando.get(id);
    const p = (async () => {
      const antigo = (c && c.valor) || null;
      const capa = (antigo && antigo.originais && antigo) || (await principal(nomes || ARTIGOS_VIAGENS[id] || []));
      // Galeria: mantém as que já tem e soma as novas (até GALERIA_MAX).
      const galeria = [...((antigo && antigo.galeria) || [])];
      if (galeria.length < GALERIA_MAX) {
        const novas = await pesquisarGaleria(GALERIA_TERMOS[id], [capa && capa.arquivo, ...galeria.map((g) => g.arquivo)].filter(Boolean));
        for (const n of novas) if (galeria.length < GALERIA_MAX) galeria.push(n);
      }
      const valor = capa || galeria.length ? { ...(capa || {}), galeria } : null;
      // Pesquisa de novo em 7 dias (fotos novas para a galeria); sem nada, tenta amanhã.
      cache.set(id, { ate: agora() + (valor ? 7 * DIA : DIA), valor });
      guardar();
      // Espera a capa chegar (a tela tem o prazo dela); a galeria vai baixando por trás.
      if (valor) await Promise.race([completar(id, valor), espera(valor.originais && !temFoto(id) ? 8000 : 0)]).catch(() => {});
      return valor;
    })().finally(() => andando.delete(id));
    andando.set(id, p);
    return p;
  };

  // pedidos: [{ id, artigos }] → { id: { foto, autor, licenca, fonte, galeria: [...] } | null }
  // A tela nunca espera mais que 9 s: o que demorar vem na próxima vez (já guardado no servidor).
  const fotos = async (pedidos) => {
    const lista = (pedidos || []).slice(0, 60);
    const prazo = new Promise((ok) => setTimeout(ok, 9000).unref?.());
    const dados = {};
    await Promise.race([Promise.all(lista.map(async (x) => (dados[x.id] = await lugar(x.id, x.artigos)))), prazo]);
    const out = {};
    for (const x of lista) out[x.id] = publico(x.id, dados[x.id] || (cache.get(x.id) || {}).valor);
    return out;
  };

  // A foto pedida pelo celular que ainda não está no servidor: tenta baixar agora (no máximo 20 s).
  const garantir = async (arq) => {
    if (temFoto(arq)) return true;
    const m = /^([a-z0-9_]+)(?:-g(\d+))?$/i.exec(String(arq || ''));
    if (!m) return false;
    const v = (cache.get(m[1]) || {}).valor;
    const alvo = v && (m[2] ? (v.galeria || [])[Number(m[2]) - 1] : v);
    if (!alvo || !alvo.originais) return false;
    tentativas.delete(arq);
    return Promise.race([baixarUm(arq, alvo.originais), espera(20000).then(() => false)]);
  };

  const todas = () => fotos(Object.entries(ARTIGOS_VIAGENS).map(([id, artigos]) => ({ id, artigos })));
  return { fotos, todas, caminhoFoto, garantir, temFoto };
}
