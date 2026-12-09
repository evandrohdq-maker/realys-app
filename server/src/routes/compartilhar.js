// Compartilhar fora do Realyz: a página que abre quando alguém toca no link ou lê o QR Code.
//   GET /p/:id        → post (só post público de perfil aberto, ou de página)
//   GET /u/:username  → perfil (só perfil aberto, empresa ou prestador)
// É uma página leve (HTML), com as etiquetas og: para o WhatsApp e as outras redes mostrarem
// a prévia com foto. Quem não tem o Realyz vê o conteúdo e o botão "Baixar o Realyz".
// Conteúdo de amigos, perfil fechado, story, removido ou marcado como falso: nunca aparece aqui.
const SITE = 'https://realyz.com.br';

const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
const corta = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};
const ESTRELA = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z" fill="#D9BC72"/></svg>';

function pagina({ titulo, descricao, imagem, url, apiBase, corpo }) {
  const og = [
    ['og:site_name', 'Realyz'],
    ['og:type', 'website'],
    ['og:title', titulo],
    ['og:description', descricao],
    ['og:url', url],
    imagem ? ['og:image', imagem] : null,
  ]
    .filter(Boolean)
    .map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`)
    .join('\n');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
${og}
<meta name="twitter:card" content="${imagem ? 'summary_large_image' : 'summary'}">
<meta name="theme-color" content="#D9BC72">
<style>
*{box-sizing:border-box}body{margin:0;background:#FBF8F1;color:#14120E;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:520px;margin:0 auto;padding:20px 16px 40px}
header{display:flex;align-items:center;gap:10px;margin-bottom:18px}header b{letter-spacing:4px;font-size:14px}
.card{background:#fff;border:1px solid #F0E9DA;border-radius:20px;overflow:hidden}
.quem{display:flex;align-items:center;gap:10px;padding:14px}.quem img,.quem .ini{width:44px;height:44px;border-radius:50%;object-fit:cover;background:#F5EFE2;display:flex;align-items:center;justify-content:center;font-weight:800;color:#7A5806}
.quem span{display:block;font-size:13px;color:#5B564B}
.midia{width:100%;display:block;background:#F5EFE2;max-height:520px;object-fit:cover}
.txt{padding:14px;white-space:pre-line;word-wrap:break-word}
.capa{height:140px;background:#F5EFE2 center/cover}
.btns{display:flex;flex-direction:column;gap:10px;margin-top:18px}
.b{display:block;text-align:center;text-decoration:none;font-weight:700;border-radius:999px;padding:14px}
.b1{background:#D9BC72;color:#14120E}.b2{border:1.5px solid #E6DAC0;color:#7A5806;background:#fff}
.lema{text-align:center;color:#5B564B;font-size:13px;margin-top:18px}
</style>
</head>
<body>
<main>
<header>${ESTRELA}<b>REALYZ</b></header>
${corpo}
<div class="btns">
<a class="b b1" href="${esc(apiBase)}/baixar/realyz.apk">Baixar o Realyz</a>
<a class="b b2" href="${SITE}">Abrir no site</a>
</div>
<p class="lema">Pessoas reais. Negócios reais.</p>
</main>
</body>
</html>`;
}

export default function compartilharRoutes(r, { db, cfg }) {
  // Endereço público do servidor (para as fotos e o download do APK). PUBLIC_URL no .env; sem ele,
  // o endereço por onde a pessoa chegou.
  const baseDe = (req) => cfg.publicUrl || `https://${String(req.headers['x-forwarded-host'] || req.headers.host || 'api.realyz.com.br').split(',')[0].trim()}`;
  // Endereço do próprio link (og:url): o domínio por onde a pessoa chegou (realyz.com.br ou api.).
  const aqui = (req, caminho) => `https://${String(req.headers['x-forwarded-host'] || req.headers.host || 'realyz.com.br').split(',')[0].trim()}${caminho}`;
  const abs = (base, u) => (!u ? null : /^https?:\/\//i.test(u) ? u : u.startsWith('/') ? base + u : null);
  const ehVideo = (u) => /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(String(u || '')) || (/^\/media\//.test(u || '') && /^video\//.test((db.prepare('SELECT mime FROM media WHERE id = ?').get(String(u).replace(/^\/media\//, '').replace(/\.[A-Za-z0-9]{2,4}$/, '')) || {}).mime || ''));

  const responder = (res, status, html) => {
    res.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': status === 200 ? 'public, max-age=300' : 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src * data:; media-src *; style-src 'unsafe-inline'",
      'Referrer-Policy': 'no-referrer',
    });
    res.end(html);
  };
  const indisponivel = (req, res, url, msg) =>
    responder(
      res,
      404,
      pagina({
        titulo: 'Conteúdo no Realyz',
        descricao: 'Pessoas reais. Negócios reais.',
        url,
        apiBase: baseDe(req),
        corpo: `<div class="card"><div class="txt"><b>${esc(msg)}</b><br>Entre no Realyz para ver.</div></div>`,
      })
    );
  const quemHtml = (nome, sub, foto) =>
    `<div class="quem">${foto ? `<img src="${esc(foto)}" alt="">` : `<div class="ini">${esc(String(nome || '?').charAt(0).toUpperCase())}</div>`}<div><b>${esc(nome)}</b><span>${esc(sub)}</span></div></div>`;

  r.get(
    '/p/:id',
    ({ params, req, res }) => {
      const base = baseDe(req);
      const url = aqui(req, `/p/${encodeURIComponent(params.id)}`);
      const p = db
        .prepare('SELECT p.*, u.name AS author_name, u.username AS author_username, u.photo AS author_photo, u.privacy AS author_privacy, u.status AS author_status, pg.name AS pg_name, pg.handle AS pg_handle, pg.photo AS pg_photo, pg.removed AS pg_removed FROM posts p JOIN users u ON u.id = p.author_id LEFT JOIN paginas pg ON pg.id = p.pagina_id WHERE p.id = ?')
        .get(String(params.id).slice(0, 80));
      const publico =
        p && !p.removed && !p.flagged && p.kind === 'post' && p.author_status === 'ativo' && (p.pagina_id ? !p.pg_removed : p.visibility === 'todos' && p.author_privacy === 'todos');
      if (!publico) return indisponivel(req, res, url, p && !p.removed ? 'Este post é só para quem está no Realyz.' : 'Este post não está mais disponível.');
      const nome = p.pagina_id ? p.pg_name : p.author_name;
      const user = p.pagina_id ? p.pg_handle : p.author_username;
      const foto = abs(base, p.pagina_id ? p.pg_photo : p.author_photo);
      const midia = abs(base, p.media);
      const video = midia && ehVideo(p.media);
      const texto = String(p.text || '');
      responder(
        res,
        200,
        pagina({
          titulo: `${nome} no Realyz`,
          descricao: corta(texto, 180) || 'Veja este post no Realyz.',
          imagem: midia && !video ? midia : foto,
          url,
          apiBase: base,
          corpo: `<article class="card">${quemHtml(nome, `*${user}`, foto)}${midia ? (video ? `<video class="midia" src="${esc(midia)}" controls playsinline preload="metadata"></video>` : `<img class="midia" src="${esc(midia)}" alt="">`) : ''}${texto ? `<div class="txt">${esc(corta(texto, 2000))}</div>` : ''}</article>`,
        })
      );
    },
    { auth: false }
  );

  r.get(
    '/u/:username',
    ({ params, req, res }) => {
      const base = baseDe(req);
      const nomeUsuario = String(params.username || '').replace(/^[@*]/, '').slice(0, 60);
      const url = aqui(req, `/u/${encodeURIComponent(nomeUsuario)}`);
      const u = db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE').get(nomeUsuario);
      if (!u || u.status !== 'ativo' || u.kind === 'sistema') return indisponivel(req, res, url, 'Perfil não encontrado.');
      const negocio = u.kind === 'empresa' || !!db.prepare('SELECT 1 FROM providers WHERE user_id = ?').get(u.id);
      if (!negocio && u.privacy !== 'todos') return indisponivel(req, res, url, 'Este perfil é fechado.');
      const foto = abs(base, u.photo);
      const sobre = corta(u.about, 300);
      responder(
        res,
        200,
        pagina({
          titulo: `${u.name} (*${u.username}) no Realyz`,
          descricao: sobre || (negocio ? 'Veja os produtos e serviços no Realyz.' : 'Veja o perfil no Realyz.'),
          imagem: foto,
          url,
          apiBase: base,
          corpo: `<section class="card">${quemHtml(u.name, `*${u.username}${negocio ? ' · Negócio no Realyz' : ''}`, foto)}${sobre ? `<div class="txt">${esc(sobre)}</div>` : ''}</section>`,
        })
      );
    },
    { auth: false }
  );
}
