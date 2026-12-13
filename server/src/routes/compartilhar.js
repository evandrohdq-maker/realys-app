// Compartilhar fora do Realyz: a página que abre quando alguém toca no link ou lê o QR Code.
//   GET /p/:id        → post (só post público de perfil aberto, ou de página)
//   GET /u/:username  → perfil (só perfil aberto, empresa ou prestador)
//   GET /vaga/:id     → vaga de emprego (para o grupo do WhatsApp; leva ao cadastro e à vaga)
//   GET /empresas     → para empresas: como divulgar vagas grátis (leva ao cadastro de empresa)
//   GET /m/:id        → música do Realyz (artista ou Acervo): cartão de apresentação, ouvir e planos
//   GET /clipe/:video → clipe do YouTube compartilhado pelo Realyz: abre no player do Realyz
//   GET /produto/:id  → produto indicado por alguém (?ref=quem indicou): foto, preço, loja e o botão
//                       que abre o produto no Realyz guardando a indicação (vale pontos de saque)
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

function pagina({ titulo, descricao, imagem, url, apiBase, corpo, botoes }) {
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
.vaga h1{font-size:21px;margin:0 0 4px}.vaga .emp{color:#5B564B;font-size:14px}.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.tag{background:#F5EFE2;border-radius:999px;padding:4px 10px;font-size:13px;font-weight:600;color:#3F3A2E}.tag.ouro{background:#D9BC72;color:#14120E}.tag.raio{background:#14120E;color:#F5C331}
.lin{margin-top:10px;font-size:14px}.lin b{display:block;font-size:12px;color:#7A5806;letter-spacing:1px;text-transform:uppercase;margin-bottom:2px}
.aviso{background:#14120E;color:#fff;border-radius:18px;padding:16px;margin-top:16px;font-size:14px}.aviso b{color:#F5C331}.aviso ul{margin:8px 0 0;padding-left:18px}
.passos{counter-reset:p;list-style:none;padding:0;margin:0}.passos li{counter-increment:p;position:relative;padding:10px 0 10px 44px;border-bottom:1px solid #F0E9DA}
.passos li:before{content:counter(p);position:absolute;left:0;top:10px;width:30px;height:30px;border-radius:50%;background:#14120E;color:#F5C331;font-weight:800;display:flex;align-items:center;justify-content:center}
</style>
</head>
<body>
<main>
<header>${ESTRELA}<b>REALYZ</b></header>
${corpo}
<div class="btns">
${botoes || `<a class="b b1" href="${esc(apiBase)}/baixar/realyz.apk">Baixar o Realyz</a>
<a class="b b2" href="${SITE}">Abrir no site</a>`}
</div>
<p class="lema">Pessoas reais. Negócios reais.</p>
</main>
</body>
</html>`;
}

import { makeCartaoVaga } from '../cartaoVaga.js';
import { makeCartaoMidia } from '../cartaoMidia.js';
import { readFileSync } from 'node:fs';

export default function compartilharRoutes(r, { db, cfg, ff }) {
  const cartaoVaga = ff ? makeCartaoVaga({ ff, cfg }) : null;
  const cartaoMidia = ff ? makeCartaoMidia({ ff, cfg }) : null;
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
  // ---------- Produto indicado ----------
  r.get(
    '/produto/:id',
    ({ params, query, req, res }) => {
      const base = baseDe(req);
      const id = String(params.id || '').slice(0, 60);
      const ref = String((query && query.ref) || '').replace(/[^\w-]/g, '').slice(0, 60);
      const url = aqui(req, `/produto/${encodeURIComponent(id)}${ref ? `?ref=${ref}` : ''}`);
      const p = db.prepare('SELECT p.*, c.name AS loja FROM products p JOIN companies c ON c.id = p.company_id WHERE p.id = ? AND p.active = 1').get(id);
      if (!p) return indisponivel(req, res, url, 'Produto não encontrado.');
      const foto = abs(base, p.photo);
      const preco = `R$ ${(p.price / 100).toFixed(2).replace('.', ',')}`;
      const abrir = `${SITE}/?produto=${encodeURIComponent(p.id)}${ref ? `&ref=${ref}` : ''}`;
      responder(
        res,
        200,
        pagina({
          titulo: `${p.name} · ${preco}`,
          descricao: `${p.loja} no Realyz. ${corta(p.description, 160) || 'Compre com pagamento seguro e entrega pelo Realyz.'}`,
          imagem: foto,
          url,
          apiBase: base,
          corpo: `<section class="card">${foto ? `<img class="midia" src="${esc(foto)}" alt="">` : ''}<div class="txt"><b style="font-size:19px">${esc(p.name)}</b>\n<span style="font-size:20px;font-weight:800;color:#7A5806">${esc(preco)}</span>\n${esc(p.loja)}${p.description ? `\n\n${esc(corta(p.description, 400))}` : ''}</div></section>`,
          botoes: `<a class="b b1" href="${esc(abrir)}">Ver no Realyz</a>\n<a class="b b2" href="${esc(base)}/baixar/realyz.apk">Baixar o Realyz</a>`,
        })
      );
    },
    { auth: false }
  );
  // ---------- Vaga (link para o grupo do WhatsApp) ----------
  // Qualquer pessoa vê a vaga; "Quero esta vaga" leva ao cadastro do Realyz e, depois dele, direto
  // para a vaga. O aviso explica que a mesma conta serve para todas as vagas e para o resto do app.
  const UNID = { mes: 'por mês', dia: 'por dia', hora: 'por hora', turno: 'por turno' };
  const TIPO = { clt: 'CLT', temporario: 'Temporário', extra: 'Extra', freela: 'Freela', estagio: 'Estágio' };
  const brl = (v) => 'R$ ' + Number(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const dataBR = (iso) => (iso ? iso.split('-').reverse().slice(0, 2).join('/') : '');
  const AVISO_CONTA = `<div class="aviso"><b>Cadastro grátis, uma conta para tudo.</b> Com o mesmo cadastro você se candidata a <b>todas as vagas</b> do Realyz e recebe aviso quando abrir uma que combina com você.
<ul><li>O Realyz é também <b>rede social</b>, <b>compras</b> e <b>serviços</b>, com pessoas e empresas verificadas.</li>
<li>Quer trabalhar por conta? A gente te ajuda a <b>abrir o seu MEI</b> e prestar serviço pela plataforma.</li>
<li>Se candidatar e divulgar vagas é <b>sempre grátis</b>.</li></ul></div>`;
  r.get(
    '/vaga/:id',
    ({ params, req, res }) => {
      const base = baseDe(req);
      const id = String(params.id || '').slice(0, 60);
      const url = aqui(req, `/vaga/${encodeURIComponent(id)}`);
      const v = db.prepare('SELECT v.*, u.name AS empresa, u.photo AS foto, u.status AS u_status FROM vagas v JOIN users u ON u.id = v.empresa_id WHERE v.id = ?').get(id);
      if (!v || v.u_status !== 'ativo') return indisponivel(req, res, url, 'Esta vaga não está mais disponível.');
      let d = {};
      try {
        d = JSON.parse(v.dados);
      } catch (e) {}
      const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
      const fechada = v.status !== 'aberta' || (d.urgente && d.data && d.data < hoje);
      const valor = d.salario ? `${brl(d.salario)} ${UNID[d.salarioUnidade] || ''}` : '';
      const quando = d.urgente ? `${d.data === hoje ? 'Hoje' : dataBR(d.data)}${d.horaInicio ? `, das ${d.horaInicio}${d.horaFim ? ` às ${d.horaFim}` : ''}` : ''}` : d.horaInicio ? `Das ${d.horaInicio}${d.horaFim ? ` às ${d.horaFim}` : ''}` : '';
      const tags = [
        d.urgente ? '<span class="tag raio">⚡ Extra para hoje</span>' : '',
        TIPO[d.tipo] ? `<span class="tag ouro">${esc(TIPO[d.tipo])}</span>` : '',
        d.escala ? `<span class="tag">${esc(d.escala)}</span>` : '',
        valor ? `<span class="tag">${esc(valor)}</span>` : '',
        d.urgente && d.qtd > 1 ? `<span class="tag">${d.qtd} vagas</span>` : '',
      ].join('');
      const linha = (rot, val) => (val ? `<div class="lin"><b>${esc(rot)}</b>${esc(val)}</div>` : '');
      const foto = abs(base, v.foto);
      const quero = `${SITE}/?vaga=${encodeURIComponent(v.id)}`;
      // Prévia no WhatsApp: o cartão de convite da vaga (imagem com título, valor e horário).
      const cartaoUrl = cartaoVaga ? aqui(req, `/vaga/${encodeURIComponent(v.id)}/cartao.png`) : null;
      responder(
        res,
        200,
        pagina({
          titulo: `${d.urgente ? '⚡ ' : ''}${d.titulo || 'Vaga'} · ${v.empresa}`,
          descricao: corta([valor, quando, d.cidade].filter(Boolean).join(' · ') || 'Vaga de emprego no Realyz. Candidate-se grátis.', 180),
          imagem: cartaoUrl || foto,
          url,
          apiBase: base,
          corpo: `<section class="card vaga">${quemHtml(v.empresa, 'Empresa verificada no Realyz', foto)}<div class="txt" style="padding-top:0">
<h1>${esc(d.titulo || 'Vaga')}</h1>${fechada ? '<div class="lin"><b>Vaga encerrada</b>Veja outras vagas abertas no Realyz.</div>' : ''}
<div class="tags">${tags}</div>
${linha('Quando', quando)}${linha('Dias', (d.dias || []).join(', '))}${linha('Turnos', (d.turnos || []).join(', '))}
${linha('Benefícios', (d.beneficios || []).join(' · '))}${linha('Como chegar', (d.transporte || []).join(' · '))}
${linha('Local', [d.endereco, d.cidade].filter(Boolean).join(' · '))}${linha('Precisa ter', (d.itens || []).join(' · '))}
${d.descricao ? `<div class="lin"><b>Sobre a vaga</b>${esc(corta(d.descricao, 1500))}</div>` : ''}</div></section>${AVISO_CONTA}`,
          botoes: `<a class="b b1" href="${esc(quero)}">${fechada ? 'Ver outras vagas' : d.urgente ? 'Quero este extra' : 'Quero esta vaga'}</a>
<a class="b b2" href="${esc(base)}/baixar/realyz.apk">Baixar o app do Realyz</a>`,
        })
      );
    },
    { auth: false }
  );

  // Cartão de convite da vaga (PNG 1080 x 1080): prévia do link e imagem para o grupo ou o Status.
  r.get(
    '/vaga/:id/cartao.png',
    async ({ params, res }) => {
      const v = db.prepare('SELECT v.*, u.name AS empresa, u.status AS u_status FROM vagas v JOIN users u ON u.id = v.empresa_id WHERE v.id = ?').get(String(params.id || '').slice(0, 60));
      if (!v || v.u_status !== 'ativo' || !cartaoVaga) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Cartão não encontrado.');
      }
      let d = {};
      try {
        d = JSON.parse(v.dados);
      } catch (e) {}
      const arq = await cartaoVaga(v.id, d, v.empresa, `${SITE}/vaga/${v.id}`);
      if (!arq) {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Cartão indisponível agora.');
      }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300', 'Content-Disposition': `inline; filename="vaga-${v.id}.png"` });
      res.end(readFileSync(arq));
    },
    { auth: false }
  );

  // ---------- Música do Realyz (link para o WhatsApp e as outras redes) ----------
  // id: o da música do artista ("srv_..." como no app, ou o id do servidor) ou o da faixa do Acervo.
  // Mostra o cartão de apresentação, a música (Acervo: ouve inteira; artista: no Realyz, com os
  // planos e a compra) e o botão que abre o player do Realyz.
  const PREMIUM = 'Realyz Premium: sem propaganda e com músicas offline. 3 meses grátis, depois R$ 23,90 por mês.'; // src/taxas.js › musicaPremium
  const musicaDe = (idIn) => {
    const id = String(idIn || '').replace(/^srv_/, '').slice(0, 80);
    const t = db.prepare("SELECT t.*, COALESCE(pg.name, u.name) AS artista, u.status AS u_status FROM tracks t JOIN users u ON u.id = t.artist_id LEFT JOIN paginas pg ON pg.id = t.pagina_id AND pg.removed = 0 WHERE t.id = ?").get(id);
    if (t && t.active && t.u_status === 'ativo') return { id: t.id, appId: 'srv_' + t.id, titulo: t.title, artista: t.artista, estilo: t.genre, capa: t.album_capa || t.cover, url: t.url, livre: false, preco: (t.price + Math.round((cfg.musicFee ?? 0.99) * 100)) / 100 };
    const f = db.prepare('SELECT f.*, a.nome AS artista, a.ativo AS a_ativo FROM acervo_faixas f JOIN acervo_artistas a ON a.id = f.artista_id WHERE f.id = ?').get(id);
    if (f && f.ativo && f.a_ativo) return { id: f.id, appId: f.id, titulo: f.titulo, artista: f.artista, estilo: f.genero, capa: f.capa, url: f.url, livre: true, licenca: f.licenca };
    return null;
  };
  const brlM = (v) => 'R$ ' + Number(v).toFixed(2).replace('.', ',');
  r.get(
    '/m/:id',
    ({ params, req, res }) => {
      const base = baseDe(req);
      const m = musicaDe(params.id);
      const url = aqui(req, `/m/${encodeURIComponent(String(params.id || '').slice(0, 80))}`);
      if (!m) return indisponivel(req, res, url, 'Esta música não está mais disponível.');
      const capa = abs(base, m.capa);
      const audio = m.livre ? abs(base, m.url) : null;
      const ouvir = `${SITE}/?musica=${encodeURIComponent(m.appId)}`;
      responder(
        res,
        200,
        pagina({
          titulo: `${m.titulo} · ${m.artista} | Realyz`,
          descricao: `Ouça "${m.titulo}" de ${m.artista} no Realyz.`,
          imagem: cartaoMidia ? aqui(req, `/m/${encodeURIComponent(m.id)}/cartao.png`) : capa,
          url,
          apiBase: base,
          corpo: `<article class="card">${capa ? `<img class="midia" src="${esc(capa)}" alt="">` : ''}<div class="txt"><b style="font-size:20px">${esc(m.titulo)}</b><br><span style="color:#7A5806;font-weight:700">${esc(m.artista)}</span>${m.estilo ? ` · ${esc(m.estilo)}` : ''}</div>${audio ? `<audio controls preload="none" src="${esc(audio)}" style="width:calc(100% - 28px);margin:0 14px 14px"></audio>` : ''}</article>
<div class="aviso"><b>Ouça mais no Realyz.</b><ul><li>Grátis com propaganda: a galeria dos artistas e o Acervo livre.</li><li>${esc(PREMIUM)}</li>${m.livre ? `<li>Música de licença livre (${esc(m.licenca)}).</li>` : `<li>Compre e baixe direto do artista: ${esc(brlM(m.preco))}. O valor vai para o artista.</li>`}</ul></div>`,
          botoes: `<a class="b b1" href="${esc(ouvir)}">▶ Ouvir no Realyz</a>
<a class="b b2" href="${esc(base)}/baixar/realyz.apk">Baixar o Realyz</a>`,
        })
      );
    },
    { auth: false }
  );
  r.get(
    '/m/:id/cartao.png',
    async ({ params, req, res }) => {
      const m = musicaDe(params.id);
      if (!m || !cartaoMidia) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Cartão não encontrado.');
      }
      const arq = await cartaoMidia(m.id, 'musica', { titulo: m.titulo, artista: m.artista, estilo: m.estilo, capa: abs(baseDe(req), m.capa), link: `${SITE}/m/${m.id}` });
      if (!arq) {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Cartão indisponível agora.');
      }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300' });
      res.end(readFileSync(arq));
    },
    { auth: false }
  );

  // ---------- Clipe do YouTube compartilhado pelo Realyz ----------
  // Em vez do link do YouTube puro, vai o link do Realyz: a prévia mostra o cartão do clipe com a
  // marca do Realyz, e o botão abre o clipe no player do Realyz. Nome e artista vêm no link (?t=&a=).
  const idVideo = (v) => (/^[\w-]{6,20}$/.test(String(v || '')) ? String(v) : null);
  const clipeDe = (params, query) => {
    const v = idVideo(params.video);
    if (!v) return null;
    return { v, titulo: corta(query.t, 120) || 'Clipe', artista: corta(query.a, 80), capa: `https://i.ytimg.com/vi/${v}/hqdefault.jpg` };
  };
  const qsClipe = (c) => `t=${encodeURIComponent(c.titulo)}${c.artista ? `&a=${encodeURIComponent(c.artista)}` : ''}`;
  r.get(
    '/clipe/:video',
    ({ params, query, req, res }) => {
      const base = baseDe(req);
      const c = clipeDe(params, query);
      const url = c ? aqui(req, `/clipe/${c.v}?${qsClipe(c)}`) : aqui(req, '/clipe/');
      if (!c) return indisponivel(req, res, url, 'Clipe não encontrado.');
      const abrir = `${SITE}/?clipe=${c.v}&${qsClipe(c)}`;
      responder(
        res,
        200,
        pagina({
          titulo: `${c.titulo}${c.artista ? ` · ${c.artista}` : ''} | Realyz`,
          descricao: 'Assista no player do Realyz.',
          imagem: cartaoMidia ? aqui(req, `/clipe/${c.v}/cartao.png?${qsClipe(c)}`) : c.capa,
          url,
          apiBase: base,
          corpo: `<article class="card"><a href="${esc(abrir)}"><img class="midia" src="${esc(c.capa)}" alt=""></a><div class="txt"><b style="font-size:20px">${esc(c.titulo)}</b>${c.artista ? `<br><span style="color:#7A5806;font-weight:700">${esc(c.artista)}</span>` : ''}</div></article>
<div class="aviso"><b>No Realyz você assiste aos clipes no nosso player</b>, monta coleções e ouve as músicas dos artistas. ${esc(PREMIUM)}</div>`,
          botoes: `<a class="b b1" href="${esc(abrir)}">▶ Assistir no Realyz</a>
<a class="b b2" href="${esc(base)}/baixar/realyz.apk">Baixar o Realyz</a>`,
        })
      );
    },
    { auth: false }
  );
  r.get(
    '/clipe/:video/cartao.png',
    async ({ params, query, res }) => {
      const c = clipeDe(params, query);
      if (!c || !cartaoMidia) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Cartão não encontrado.');
      }
      const arq = await cartaoMidia(c.v, 'clipe', { titulo: c.titulo, artista: c.artista, capa: c.capa, link: `${SITE}/clipe/${c.v}` });
      if (!arq) {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Cartão indisponível agora.');
      }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300' });
      res.end(readFileSync(arq));
    },
    { auth: false }
  );

  // ---------- Para empresas (link para mandar às empresas que divulgam vagas nos grupos) ----------
  r.get(
    '/empresas',
    ({ req, res }) => {
      const base = baseDe(req);
      responder(
        res,
        200,
        pagina({
          titulo: 'Divulgue suas vagas no Realyz (grátis)',
          descricao: 'Cole o texto da vaga, publique em segundos e mande o link no grupo. Candidatos verificados, indicados e organizados.',
          url: aqui(req, '/empresas'),
          apiBase: base,
          corpo: `<section class="card"><div class="txt"><h1 style="font-size:21px;margin:0 0 6px">Sua empresa contratando? Divulgue grátis no Realyz.</h1>
Publicar vaga e receber candidatos é <b>sempre grátis</b>. Você continua mandando no grupo do WhatsApp, só que agora com o link da vaga: os candidatos chegam organizados, com currículo, e não pelo seu privado.</div></section>
<section class="card" style="margin-top:14px"><div class="txt"><b style="color:#7A5806;letter-spacing:1px;font-size:12px">COMO DIVULGAR SUA VAGA</b>
<ol class="passos">
<li><b>Cadastre a empresa</b> com o CNPJ (MEI vale). Leva 3 minutos.</li>
<li>Em <b>Empregos › Minhas vagas</b>, toque em <b>Anunciar vaga</b> e <b>cole o texto</b> que você manda no grupo. O Realyz preenche a vaga sozinho: função, salário, horário, escala e benefícios.</li>
<li>Confira e publique. Precisa de gente hoje? Marque <b>Extra para hoje</b>: quem faz a função e está perto recebe o aviso na hora, e o primeiro que aceitar fica com a vaga.</li>
<li>Toque em <b>Mandar no WhatsApp</b> e poste o link no grupo, como sempre. O link já aparece com o <b>cartão de convite</b> da vaga, que também pode ir como imagem no grupo ou no Status.</li>
<li>Os candidatos aparecem em <b>Minhas vagas</b>, com currículo e compatibilidade. O Realyz também mostra os <b>indicados</b> que combinam, para você convidar.</li>
</ol></div></section>
<div class="aviso"><b>Tudo num lugar só:</b> RH com candidatos e andamento (vista, entrevista, contratado), equipe, vendas e clientes. Empresas e pessoas verificadas, sem perfil falso.</div>`,
          botoes: `<a class="b b1" href="${SITE}/?empresa=vagas">Cadastrar minha empresa grátis</a>
<a class="b b2" href="${esc(base)}/baixar/realyz.apk">Baixar o app do Realyz</a>`,
        })
      );
    },
    { auth: false }
  );

}
