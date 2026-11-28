// Notícias e alertas de verdade, de fontes públicas e gratuitas:
// - Agência Brasil (EBC): reprodução permitida com crédito da fonte.
// - INMET: avisos meteorológicos oficiais.
// O servidor busca os feeds (RSS), guarda 10 minutos e entrega em JSON para o app e o site
// (no site o navegador não consegue ler esses feeds direto, por causa do CORS).
import { parseRss } from '../rss.js';

// livre: fonte pública que permite reproduzir o texto com crédito (Agência Brasil e gov.br).
// As outras aparecem só com manchete, um resumo curto e o link para a matéria no site delas.
const AB = (sec, cat) => ({ url: `https://agenciabrasil.ebc.com.br/rss/${sec}/feed.xml`, source: 'Agência Brasil', livre: true, max: 25, cat });
const GOV = (sec, cat) => ({ url: `https://www.gov.br/pt-br/noticias/${sec}/RSS`, source: 'Governo Federal (gov.br)', livre: true, max: 15, cat });
export const FEEDS = {
  noticias: [
    { url: 'https://agenciabrasil.ebc.com.br/feed/ultimasnoticias/feed.xml', source: 'Agência Brasil', livre: true },
    // Agência Brasil por assunto (mais conteúdo em cada aba).
    AB('economia', 'economia'),
    AB('internacional', 'mundo'),
    AB('saude', 'saude'),
    AB('esportes', 'esportes'),
    AB('geral', 'brasil'),
    AB('educacao', 'brasil'),
    AB('meio-ambiente', 'clima'),
    // Órgãos oficiais: agro, meio ambiente e saúde.
    GOV('agricultura-e-pecuaria', 'agro'),
    GOV('meio-ambiente-e-clima', 'clima'),
    GOV('saude-e-vigilancia-sanitaria', 'saude'),
    // Agro (imprensa especializada): manchete, resumo e link.
    { url: 'https://www.canalrural.com.br/feed/', source: 'Canal Rural', max: 20, cat: 'agro' },
    // Tecnologia e ciência: manchete, resumo e link para a matéria no site deles.
    { url: 'https://olhardigital.com.br/feed/', source: 'Olhar Digital', max: 20, cat: 'tecnologia' },
    { url: 'https://tecnoblog.net/feed/', source: 'Tecnoblog', max: 20, cat: 'tecnologia' },
    // Mundo: BBC News Brasil (manchete, resumo e link).
    { url: 'https://feeds.bbci.co.uk/portuguese/rss.xml', source: 'BBC News Brasil', max: 20, cat: 'mundo' },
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

async function lerFeed(kind, f) {
  try {
    const res = await fetch(f.url, { headers: { 'User-Agent': 'Realyz/1.0 (+https://realyz.com.br)' }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) return [];
    const items = parseRss(await res.text())
      .slice(0, f.max || 40)
      .map((i) => ({ ...i, text: f.livre ? i.text : resumo(i.text), source: f.source, livre: !!f.livre, ...(f.cat ? { cat: f.cat } : {}), photo: BAD.test(i.photo || '') ? '' : i.photo }));
    // Notícias sem foto: busca a foto de destaque na página da matéria (só para as notícias, não para os alertas).
    if (kind === 'noticias') await Promise.all(items.map(async (i) => { if (!i.photo) i.photo = await fotoDe(i.link); }));
    return items;
  } catch (e) {
    return [];
  }
}

async function load(kind) {
  const c = cache[kind];
  if (c && Date.now() - c.at < TTL) return c.items;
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
  if (out.length || !c) cache[kind] = { at: Date.now(), items: out };
  return cache[kind].items;
}

export default function noticiasRoutes(r) {
  r.get('/noticias', async () => ({ items: (await load('noticias')).slice(0, 300) }), { auth: false });
  r.get('/alertas', async () => ({ items: (await load('alertas')).slice(0, 40) }), { auth: false });
}
