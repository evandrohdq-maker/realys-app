// Notícias: cada aba recebe as fontes dela; se um endereço falhar, tenta o próximo; a lista sai
// sem esperar as fotos; se tudo falhar depois, fica a última lista boa.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const rss = (titulo, link) => `<rss><channel><item><title>${titulo}</title><link>${link}</link><pubDate>Sun, 29 Nov 2026 10:00:00 GMT</pubDate><description>Resumo da notícia ${titulo} com bastante texto para passar do limite.</description></item></channel></rss>`;

test('notícias de todas as abas, com endereço alternativo e sem travar nas fotos', async () => {
  const original = globalThis.fetch;
  let falhar = false;
  globalThis.fetch = async (url) => {
    url = String(url);
    if (falhar) return new Response('', { status: 503 });
    if (url.includes('agenciabrasil') && url.includes('/feed/')) return new Response('', { status: 404 }); // o primeiro endereço caiu
    if (url.includes('/rss') || url.includes('/feed') || url.includes('RSS')) return new Response(rss('Notícia ' + url, url.replace(/\/(rss|feed)[^]*$/i, '') + '/materia-' + encodeURIComponent(url)), { status: 200 });
    return new Promise(() => {}); // página da matéria (foto) nunca responde
  };
  try {
    const mod = await import('../src/routes/noticias.js?t=' + Date.now());
    const rotas = {};
    mod.default({ get: (p, fn) => (rotas[p] = fn) }, { cfg: {} });
    const { items } = await rotas['/noticias']();
    const cats = new Set(items.map((i) => i.cat).filter(Boolean));
    for (const c of ['brasil', 'mundo', 'economia', 'agro', 'tecnologia', 'esportes', 'saude', 'clima', 'cidade']) assert.ok(cats.has(c), `falta a aba ${c}`);
    assert.ok(items.some((i) => i.source === 'Agência Brasil'));
    // Todas as fontes fora do ar: continua a lista anterior.
    falhar = true;
    const n = items.length;
    const again = await rotas['/noticias']();
    assert.equal(again.items.length, n);
  } finally {
    globalThis.fetch = original;
  }
});
