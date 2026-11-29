// Prévia de link (post com link de fora: vídeo, post de outra rede, loja, propaganda).
// O servidor abre a página e pega o título, a descrição, a imagem e o nome do site (og:...).
// Segurança: só http/https, nunca endereços internos (127.0.0.1, rede local...), lê no máximo 400 KB.
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const PRIVADO = [/^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^::1$/, /^f[cd]/i, /^fe80/i, /^::ffff:(127|10|192\.168|169\.254)\./i];
const privado = (ip) => PRIVADO.some((re) => re.test(ip));

export function limparUrl(u) {
  const s = String(u || '').trim();
  if (!s || s.length > 500) return null;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch (e) {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !url.hostname || !url.hostname.includes('.')) return null;
  if (url.username || url.password) return null;
  return url.toString();
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) =>
  String(s || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&(\w+);/g, (m, k) => (k in ENT ? ENT[k] : m))
    .trim();
const meta = (html, nome) => {
  const a = new RegExp(`<meta[^>]+(?:property|name)=["']${nome}["'][^>]*content=["']([^"']*)["']`, 'i').exec(html);
  const b = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${nome}["']`, 'i').exec(html);
  return decode((a && a[1]) || (b && b[1]) || '');
};

// Venda de produto de fora (regra do Realyz: produto só se vende pela plataforma, com loja cadastrada).
// Vídeos, fotos, posts de outras redes, notícias e páginas comuns podem. Lojas virtuais, anúncios de
// produto e links de pagamento não.
const LOJAS = /(^|\.)(mercadolivre|mercadolibre|mercadopago|shopee|amazon|aliexpress|alibaba|magazineluiza|magalu|americanas|submarino|shoptime|casasbahia|pontofrio|extra|carrefour|kabum|shein|temu|netshoes|centauro|dafiti|zattini|renner|riachuelo|olx|enjoei|elo7|hotmart|kiwify|eduzz|monetizze|braip|pagseguro|picpay|nuvemshop|lojaintegrada|tray|wix-?stores|shopify|myshopify|ebay|wish|walmart|etsy)\.|^(mpago\.la|pag\.ae|link\.mercadopago|pay\.hotmart|amzn\.to|a\.co|s\.shopee|shope\.ee|meli\.la|bit\.ly\/m)/i;
const CAMINHO_VENDA = /\/(produto|produtos|product|products|p|dp|gp\/product|item|itens|checkout|carrinho|cart|comprar|buy|loja\/[^/]+\/p)(\/|$|\?)/i;
function ehVenda(url, html) {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, '');
  if (LOJAS.test(host) || LOJAS.test(host + u.pathname)) return true;
  if (CAMINHO_VENDA.test(u.pathname)) return true;
  if (!html) return false;
  // A própria página diz que é produto à venda (og:type product, preço, Schema.org Product/Offer).
  if (/<meta[^>]+(?:property|name)=["']og:type["'][^>]*content=["'](?:og:)?product/i.test(html)) return true;
  if (/<meta[^>]+(?:property|name)=["'](?:product:price:amount|og:price:amount|product:availability)["']/i.test(html)) return true;
  if (/"@type"\s*:\s*"(?:Product|Offer|AggregateOffer)"/i.test(html)) return true;
  return false;
}

const cache = new Map();

export async function previaDoLink(u) {
  const url = limparUrl(u);
  if (!url) return null;
  if (cache.has(url)) return cache.get(url);
  const host = new URL(url).hostname;
  const site = host.replace(/^www\./, '');
  const base = { url, site, title: site, desc: '', image: '', venda: false };
  if (ehVenda(url, '')) {
    base.venda = true;
    cache.set(url, base);
    return base;
  }
  try {
    const ips = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    if (!ips.length || ips.some((x) => privado(x.address))) return null;
    const res = await fetch(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RealyzBot/1.0; +https://realyz.com.br)', Accept: 'text/html' },
      signal: AbortSignal.timeout(7000),
    });
    // Depois de redirecionar, confere de novo que não caiu num endereço interno.
    const fim = new URL(res.url || url).hostname;
    if (fim !== host) {
      const ips2 = isIP(fim) ? [{ address: fim }] : await lookup(fim, { all: true }).catch(() => []);
      if (ips2.some((x) => privado(x.address))) return null;
    }
    if (res.ok && /html/i.test(res.headers.get('content-type') || '')) {
      const reader = res.body.getReader();
      let html = '';
      const dec = new TextDecoder();
      while (html.length < 400000) {
        const { done, value } = await reader.read();
        if (done) break;
        html += dec.decode(value, { stream: true });
        if (/<\/head>/i.test(html)) break;
      }
      reader.cancel().catch(() => {});
      const titulo = meta(html, 'og:title') || meta(html, 'twitter:title') || decode((/<title[^>]*>([^<]*)<\/title>/i.exec(html) || [])[1]);
      let image = meta(html, 'og:image') || meta(html, 'twitter:image');
      if (image) {
        try {
          image = new URL(image, res.url || url).toString();
        } catch (e) {
          image = '';
        }
      }
      Object.assign(base, {
        title: (titulo || site).slice(0, 200),
        desc: (meta(html, 'og:description') || meta(html, 'description')).slice(0, 300),
        image: /^https:\/\//.test(image) ? image.slice(0, 500) : '',
        site: (meta(html, 'og:site_name') || site).slice(0, 60),
        venda: ehVenda(res.url || url, html),
      });
    }
  } catch (e) {
    // Sem resposta: o link vai só com o endereço do site.
  }
  if (cache.size > 1000) cache.clear();
  cache.set(url, base);
  return base;
}
