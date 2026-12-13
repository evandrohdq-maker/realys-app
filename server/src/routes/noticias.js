// Notícias e alertas de verdade, de fontes públicas e gratuitas:
// - Agência Brasil (EBC): reprodução permitida com crédito da fonte.
// - INMET: avisos meteorológicos oficiais.
// O servidor busca os feeds (RSS), guarda 10 minutos e entrega em JSON para o app e o site
// (no site o navegador não consegue ler esses feeds direto, por causa do CORS).
import { parseRss } from '../rss.js';

// livre: fonte pública que permite reproduzir o texto com crédito (Agência Brasil e gov.br).
// As outras aparecem só com manchete, um resumo curto e o link para a matéria no site delas.
// urls: endereços alternativos do mesmo feed (se um sair do ar ou mudar, tenta o próximo).
const AB = (sec, cat) => ({ urls: [`https://agenciabrasil.ebc.com.br/feed/${sec}/feed.xml`, `https://agenciabrasil.ebc.com.br/rss/${sec}/feed.xml`], source: 'Agência Brasil', livre: true, max: 25, cat });
const GOV = (sec, cat) => ({ url: `https://www.gov.br/pt-br/noticias/${sec}/RSS`, source: 'Governo Federal (gov.br)', livre: true, max: 15, cat });
const G1 = (sec, cat) => ({ url: `https://g1.globo.com/rss/g1/${sec}`, source: 'g1', max: 20, cat });
export const FEEDS = {
  noticias: [
    { urls: ['https://agenciabrasil.ebc.com.br/feed/ultimasnoticias/feed.xml', 'https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml'], source: 'Agência Brasil', livre: true },
    // Agência Brasil por assunto (mais conteúdo em cada aba).
    AB('economia', 'economia'),
    AB('internacional', 'mundo'),
    AB('saude', 'saude'),
    AB('esportes', 'esportes'),
    AB('geral', 'brasil'),
    AB('politica', 'brasil'),
    AB('educacao', 'brasil'),
    AB('meio-ambiente', 'clima'),
    // Órgãos oficiais: agro, meio ambiente e saúde.
    GOV('agricultura-e-pecuaria', 'agro'),
    GOV('meio-ambiente-e-clima', 'clima'),
    GOV('saude-e-vigilancia-sanitaria', 'saude'),
    // Manchete, resumo e link para a matéria no site de cada um.
    G1('', 'brasil'),
    G1('economia/', 'economia'),
    G1('mundo/', 'mundo'),
    G1('tecnologia/', 'tecnologia'),
    G1('ciencia-e-saude/', 'saude'),
    G1('economia/agronegocios/', 'agro'),
    G1('natureza/', 'clima'),
    // Sua cidade: o piloto é em Passo Fundo (RS), então entram as notícias do Rio Grande do Sul.
    G1('rs/rio-grande-do-sul/', 'cidade'),
    { url: 'https://ge.globo.com/rss/ge/', source: 'ge', max: 20, cat: 'esportes' },
    { url: 'https://www.canalrural.com.br/feed/', source: 'Canal Rural', max: 20, cat: 'agro' },
    { url: 'https://olhardigital.com.br/feed/', source: 'Olhar Digital', max: 20, cat: 'tecnologia' },
    { url: 'https://tecnoblog.net/feed/', source: 'Tecnoblog', max: 20, cat: 'tecnologia' },
    { url: 'https://feeds.bbci.co.uk/portuguese/rss.xml', source: 'BBC News Brasil', max: 20, cat: 'mundo' },
    // Negócios e startups (aba Negócios do app): empreendedorismo, MEI, startups e inovação.
    { urls: ['https://startups.com.br/feed/'], source: 'Startups', max: 20, cat: 'negocios' },
    { urls: ['https://www.startse.com/artigos/feed/', 'https://www.startse.com/feed/'], source: 'StartSe', max: 20, cat: 'negocios' },
    { urls: ['https://agenciasebrae.com.br/feed/'], source: 'Agência Sebrae', max: 20, cat: 'negocios' },
    G1('economia/pme/', 'negocios'),
    { urls: ['https://exame.com/negocios/feed/', 'https://exame.com/feed/'], source: 'Exame', max: 15, cat: 'negocios' },
  ],
  alertas: [{ url: 'https://apiprevmet3.inmet.gov.br/avisos/rss', source: 'INMET', livre: true }],
};
// Resumo curto (até ~280 letras, sem cortar palavra) para as fontes que não liberam o texto.
const resumo = (t) => {
  const s = String(t || '').split('\n').find((l) => l.trim().length > 30) || String(t || '');
  if (s.length <= 280) return s.trim();
  return s.slice(0, 280).replace(/\s+\S*$/, '').trim() + '…';
};
const TTL = 10 * 60 * 1000;
const cache = {};
// Foto de verdade da matéria: o RSS da Agência Brasil quase sempre traz só a logo, então o servidor
// abre a página da notícia e pega a imagem de destaque (og:image). Guarda por link.
const fotos = new Map();
const BAD = /logo|\.svg(\?|$)|ebc\.png\?|pixel|tracking|1x1/i;
async function fotoDe(link) {
  if (!link || !/^https:\/\//.test(link)) return '';
  if (fotos.has(link)) return fotos.get(link);
  let url = '';
  try {
    const res = await fetch(link, { headers: { 'User-Agent': 'Realyz/1.0 (+https://realyz.com.br)' }, signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      const html = (await res.text()).slice(0, 200000);
      const m = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
      if (m && !BAD.test(m[1])) url = m[1].replace(/&amp;/g, '&');
    }
  } catch (e) {}
  if (fotos.size > 3000) fotos.clear();
  fotos.set(link, url);
  return url;
}

const UA = 'Mozilla/5.0 (compatible; RealyzNoticias/1.0; +https://realyz.com.br)';
async function baixarFeed(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml, */*' }, redirect: 'follow', signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const itens = parseRss(await res.text());
  if (!itens.length) throw new Error('feed vazio');
  return itens;
}
export const situacao = {}; // como foi a última leitura de cada fonte (para o painel e os logs)
async function lerFeed(kind, f) {
  const urls = f.urls || [f.url];
  for (const url of urls) {
    try {
      const items = (await baixarFeed(url))
        .slice(0, f.max || 40)
        .map((i) => ({ ...i, text: f.livre ? i.text : resumo(i.text), source: f.source, livre: !!f.livre, ...(f.cat ? { cat: f.cat } : {}), photo: BAD.test(i.photo || '') ? '' : i.photo }));
      situacao[urls[0]] = { ok: true, n: items.length, url, at: Date.now() };
      return items;
    } catch (e) {
      situacao[urls[0]] = { ok: false, erro: e.message, url, at: Date.now() };
    }
  }
  console.warn(`[noticias] ${f.source} (${f.cat || 'geral'}): ${situacao[urls[0]].erro}`);
  return [];
}

// Fotos das matérias em segundo plano, poucas por vez: a lista sai na hora e as fotos vão
// aparecendo nas próximas atualizações do app.
let buscandoFotos = false;
async function completarFotos(items) {
  if (buscandoFotos) return;
  buscandoFotos = true;
  try {
    const falta = items.filter((i) => !i.photo && i.link);
    for (let k = 0; k < falta.length; k += 6) await Promise.all(falta.slice(k, k + 6).map(async (i) => { i.photo = await fotoDe(i.link); }));
  } finally {
    buscandoFotos = false;
  }
}

const atualizando = {};
async function atualizar(kind) {
  if (atualizando[kind]) return atualizando[kind];
  atualizando[kind] = (async () => {
    // Todas as fontes ao mesmo tempo; a mesma matéria (mesmo link ou título) entra uma vez só.
    const listas = await Promise.all(FEEDS[kind].map((f) => lerFeed(kind, f)));
    const vistos = new Set();
    const out = [];
    for (const it of listas.flat()) {
      const k = (it.link || '').replace(/[?#].*$/, '') || it.title;
      const kt = String(it.title || '').toLowerCase().replace(/\W+/g, '');
      if (vistos.has(k) || vistos.has(kt)) continue;
      vistos.add(k);
      vistos.add(kt);
      out.push(it);
    }
    // Mais novas primeiro.
    out.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
    // Se todas as fontes falharem, fica com a última lista boa (não esvazia a tela).
    if (out.length || !cache[kind]) cache[kind] = { at: Date.now(), items: out };
    else cache[kind].at = Date.now();
    const ok = Object.values(situacao).filter((x) => x.ok).length;
    console.log(`[noticias] ${kind}: ${out.length} itens (${ok} fonte(s) respondendo).`);
    if (kind === 'noticias') completarFotos(cache[kind].items).catch(() => {});
    return cache[kind].items;
  })().finally(() => { atualizando[kind] = null; });
  return atualizando[kind];
}

async function load(kind) {
  const c = cache[kind];
  if (c && c.items.length && Date.now() - c.at < TTL) return c.items;
  // Já tem lista (mesmo velha): entrega na hora e atualiza por trás.
  if (c && c.items.length) {
    atualizar(kind).catch(() => {});
    return c.items;
  }
  return atualizar(kind);
}

export default function noticiasRoutes(r, deps = {}) {
  const cfg = deps.cfg || {};
  // No servidor de verdade: busca ao ligar e a cada 10 minutos, para a página abrir na hora.
  if (cfg.production && !cfg.noticiasDesligadas) {
    const rodar = () => { atualizar('noticias').catch(() => {}); atualizar('alertas').catch(() => {}); };
    const t1 = setTimeout(rodar, 5000);
    const t2 = setInterval(rodar, TTL);
    [t1, t2].forEach((t) => t.unref && t.unref());
  }
  r.get('/noticias', async () => ({ items: (await load('noticias')).slice(0, 400) }), { auth: false });
  r.get('/alertas', async () => ({ items: (await load('alertas')).slice(0, 40) }), { auth: false });
  // Para o administrador ver quais fontes estão respondendo.
  r.get('/admin/noticias/fontes', () => ({ fontes: Object.entries(situacao).map(([k, v]) => ({ feed: k, ...v })) }), { auth: 'admin' });
}
