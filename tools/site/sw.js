// Realyz no navegador (computador): guarda o próprio app no disco do computador.
// - Arquivos do app com nome de versão (/_expo/static/..., /assets/..., fontes): baixa uma vez e
//   depois abre direto do computador, sem pedir de novo ao servidor.
// - A página inicial (index.html) sempre busca a mais nova primeiro (assim a atualização chega);
//   sem internet, abre a última guardada.
// - Pedidos ao servidor do Realyz (api.realyz.com.br) não passam por aqui.
const CACHE = 'realyz-app-v1';
// /lm/vetores-<versão>.json: vetores da Lotus (o nome muda quando eles mudam).
const FIXO = /^\/(_expo\/static|assets|lm)\/|\.(woff2?|ttf|otf)$/;
const JOGO = /^\/(lendas|ascensao|forte|corrida|guardiao|jogos)\.html$/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== 'realyz-jogos').map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Player do clipe da janelinha Destacar: vai direto ao site (não pode ser guardado no lugar da página inicial).
  if (url.pathname === '/clipe-janela.html') return;

  if (FIXO.test(url.pathname)) {
    e.respondWith(
      caches.open(CACHE).then((c) =>
        c.match(req).then(
          (achou) =>
            achou ||
            fetch(req).then((res) => {
              if (res.ok) c.put(req, res.clone());
              return res;
            })
        )
      )
    );
    return;
  }

  // Páginas dos jogos (pequenas): pega a mais nova; se a internet demorar mais de 10 s ou faltar, abre a guardada.
  // O jogo em si (/jogos/<nome>-<versão>.js) a própria página guarda no aparelho.
  if (JOGO.test(url.pathname)) {
    e.respondWith(
      caches.open(CACHE).then(async (c) => {
        const chave = url.pathname;
        // no-store: nunca aproveita a página velha que o navegador guardou por conta própria.
        const rede = fetch(req.url, { cache: 'no-store' }).then((res) => {
          if (res.ok) c.put(chave, res.clone());
          return res;
        });
        const guardada = await c.match(chave);
        if (!guardada) return rede;
        return Promise.race([rede, new Promise((ok) => setTimeout(() => ok(guardada), 10000))]).catch(() => guardada);
      })
    );
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req.url, { cache: 'no-store' })
        .then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copia));
          }
          return res;
        })
        .catch(() => caches.match('/').then((r) => r || Response.error()))
    );
  }
});
