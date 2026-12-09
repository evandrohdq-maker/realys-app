// Fontes do Acervo livre (músicas gratuitas, nunca à venda). O servidor busca sozinho, filtra a
// licença e cria o perfil do artista com crédito, licença e link da fonte.
//
//   ccMixter: remixes, instrumentais, eletrônica, hip hop, ambiente… A busca por programa é
//     aberta para sites e aplicativos de terceiros. Só entram as músicas CC BY, CC BY-SA e CC0
//     (as "não comercial" e as de "sampling" ficam de fora: o Realyz tem propaganda).
//   Wikimedia Commons: clássica e gravações livres (todo arquivo de lá permite uso comercial).
//     A biografia do artista vem da Wikipédia (licença CC BY-SA), com o crédito.
//
// Tudo passa por um "buscador" (fetch) injetável, para os testes rodarem sem internet.
import { execFile } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { newId, now } from './http.js';

export const UA = 'RealyzAcervo/1.0 (https://realyz.com.br; acervo livre de musicas com credito)';

// Baixa pelo curl do sistema. Serve para sites com servidor muito antigo (como o ccMixter), em que
// o fetch do Node recusa a conexão segura ("fetch failed") mas o curl consegue.
export function viaCurl(url, { headers = {}, timeoutMs = 60000 } = {}) {
  const arq = join(tmpdir(), 'realyz-curl-' + newId('c'));
  const args = ['-sS', '-L', '--max-time', String(Math.ceil(timeoutMs / 1000)), '-o', arq, '-w', '%{http_code} %{content_type}'];
  for (const [k, v] of Object.entries(headers)) args.push('-H', `${k}: ${v}`);
  args.push(url);
  return new Promise((resolve, reject) => {
    execFile('curl', args, { timeout: timeoutMs + 5000 }, (err, out) => {
      if (err) {
        rmSync(arq, { force: true });
        return reject(new Error(`curl: ${String(err.message).split('\n')[0]}`));
      }
      const [status, ...tipo] = String(out).trim().split(' ');
      let corpo = Buffer.alloc(0);
      try {
        corpo = readFileSync(arq);
      } catch (e) {}
      rmSync(arq, { force: true });
      resolve(new Response(corpo, { status: Number(status) || 502, headers: { 'content-type': tipo.join(' ') || 'application/octet-stream' } }));
    });
  });
}
// fetch normal; se a conexão falhar (não é erro de HTTP, é o site que não conversa), tenta pelo curl.
export async function fetchOuCurl(url, op = {}) {
  try {
    return await fetch(url, op);
  } catch (e) {
    if (op.signal && op.signal.aborted && /timeout/i.test(String(op.signal.reason))) throw e;
    return viaCurl(url, { headers: op.headers || {}, timeoutMs: op.timeoutMs || 60000 });
  }
}
// timeoutMs: quanto esperar o site (a busca de músicas de fora usa pouco: a pessoa está esperando).
// method/headers/body: para APIs que pedem POST com JSON (ex.: cotação de frete).
export const buscarJson = async (url, { timeoutMs = 30000, method, headers = {}, body } = {}) => {
  const op = { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(timeoutMs), timeoutMs };
  if (method) op.method = method;
  if (body !== undefined) op.body = body;
  const res = await (method && method !== 'GET' ? fetch(url, op) : fetchOuCurl(url, op));
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${new URL(url).hostname}`);
  return JSON.parse(await res.text());
};

const semHtml = (t) => String(t || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const corta = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);

// Licença pelo endereço dela: só as que deixam usar num app com propaganda.
export function licencaAberta(url, nome = '') {
  const u = String(url || '').toLowerCase();
  const n = String(nome || '').toLowerCase();
  if (/licenses\/[a-z-]*(nc|nd)|sampling|\/nc|\/nd/.test(u) || /non-?commercial|noderiv|no deriv|sampling/.test(n)) return null;
  if (/publicdomain\/zero|\bcc0\b|cc zero/.test(u + ' ' + n)) return 'CC0';
  if (/publicdomain\/mark|public domain|domínio público|\bpd\b/.test(u + ' ' + n)) return 'Domínio público';
  const m = /licenses\/(by(?:-sa)?)\/(\d\.\d)/.exec(u);
  if (m) return `CC ${m[1].toUpperCase()} ${m[2]}`;
  if (/^cc by-sa/.test(n)) return 'CC BY-SA 4.0';
  if (/^cc by\b/.test(n) || /^attribution(?! ?non| ?share| ?no)/.test(n)) return 'CC BY 4.0';
  return null;
}
// Estilo do Realyz pelas tags (ccMixter) ou categorias (Wikimedia). A ordem importa: vale o primeiro.
// "Remix" fica por último: um remix de rock é Rock, um de trap é Trap (antes, quase tudo virava Remix).
// No ccMixter (site gringo) "funk" é o funk americano: vai para Black music. Funk é só o brasileiro.
// Country não é sertanejo: tem estilo próprio.
const ESTILOS = [
  [/gospel|christian|worship|louvor|\bjesus\b/, 'Gospel'], // "trap gospel" é gospel
  [/\bai\b|ai_?generated|\bsuno\b|\budio\b/, 'IA'],
  [/sertanejo|mod[aã]o|brazilian_?country/, 'Sertanejo'],
  [/\bcountry\b|country_|bluegrass/, 'Country'],
  [/pagode|samba/, 'Pagode'],
  [/baile|funk_?carioca|brazilian_?funk|funk_?brasil|funk_?br\b|mandel[aã]o/, 'Funk'],
  [/trap|drill|mafia|phonk/, 'Trap'],
  [/hip_?hop|\brap\b|rapper|boom_?bap/, 'Rap'],
  [/rock|metal|punk|grunge|indie|alternative/, 'Rock'],
  [/\bpop\b|pop_|synth_?pop|dance_?pop/, 'Pop'],
  [/electro|electronic|edm|techno|house|trance|dubstep|drum_?and_?bass|dnb|synth|future_?bass|\bbass\b/, 'Eletrônica'],
  [/\bfunk\b|funky|\bsoul\b|r_?n_?b|rnb|disco/, 'Black music'],
  [/remix|mashup/, 'Remix'],
];
// null: não é de nenhum estilo do acervo (fica de fora).
export const estiloDe = (texto) => {
  const t = String(texto || '').toLowerCase();
  const e = ESTILOS.find(([re]) => re.test(t));
  return e ? e[1] : null;
};
// Os únicos estilos do acervo.
export const ESTILOS_ACERVO = ['Eletrônica', 'Remix', 'Rap', 'Trap', 'Funk', 'Pagode', 'Pop', 'Rock', 'Sertanejo', 'Country', 'Gospel', 'Black music', 'IA'];
// As tags da música no ccMixter (o estilo sai delas; ficam guardadas para reclassificar depois).
export const tagsCcmixter = (u) => (String(u.upload_tags || '') + ' ' + (u.upload_extra && u.upload_extra.usertags ? u.upload_extra.usertags : '')).trim().slice(0, 1000);

// ---------- ccMixter ----------
// O acervo do Realyz: eletrônica, remix, rap/hip hop, funk, pagode, pop e rock (com rock clássico),
// de produção independente.
// Também sertanejo/country, gospel (trap gospel), trap pesado (dark trap, drill) e música feita com IA.
export const CCMIXTER_TAGS = ['remix', 'electronic', 'edm', 'house', 'techno', 'trance', 'future_bass', 'dubstep', 'drum_and_bass', 'trap', 'dark_trap', 'drill', 'mafia', 'hip_hop', 'rap', 'funk', 'baile_funk', 'brazil', 'samba', 'pagode', 'sertanejo', 'country', 'gospel', 'christian', 'worship', 'pop', 'rock', 'classic_rock', 'hard_rock', 'indie', 'alternative', 'punk', 'blues_rock', 'ai', 'ai_generated', 'suno', 'udio'];
// Converte uma música da busca do ccMixter. Devolve null se a licença não serve ou não tem MP3.
export function daCcmixter(u) {
  const licenca = licencaAberta(u.license_url, u.license_name);
  if (!licenca) return null;
  const arq = (u.files || []).find((f) => /\.mp3($|\?)/i.test(f.download_url || '') || /audio\/mpeg/.test((f.file_format_info && f.file_format_info['mime_type']) || ''));
  if (!arq || !/^https?:\/\//.test(arq.download_url || '')) return null;
  // O ccMixter às vezes manda o link com http: o Realyz toca sempre pelo https.
  const mp3 = String(arq.download_url).replace(/^http:\/\//, 'https://');
  const usuario = String(u.user_name || '').slice(0, 60);
  if (!usuario || !u.upload_id) return null;
  const nome = semHtml(u.user_real_name || usuario).slice(0, 80) || usuario;
  const tags = tagsCcmixter(u);
  return {
    artista: {
      externo: 'ccmixter:' + usuario,
      nome,
      site: `https://ccmixter.org/people/${encodeURIComponent(usuario)}`,
      tipos: /remix/i.test(tags) ? ['Produtor musical', 'DJ'] : ['Músico', 'Produtor musical'],
      bio: `${nome} é artista da comunidade ccMixter, onde publica músicas com licença aberta para qualquer pessoa ouvir e usar com o crédito. As faixas no Realyz vêm de lá, com a licença e o link de cada uma.`,
      licenca,
      credito: `${nome} · ccMixter (ccmixter.org) · ${licenca}`,
    },
    faixa: {
      externo: 'ccmixter:' + u.upload_id,
      titulo: semHtml(u.upload_name).slice(0, 90) || 'Sem título',
      genero: estiloDe(tags),
      tags,
      url: mp3,
      fonte: u.file_page_url || `https://ccmixter.org/files/${encodeURIComponent(usuario)}/${u.upload_id}`,
      licenca,
      descricao: corta(semHtml(u.upload_description_plain || u.upload_description || ''), 400) || null,
    },
  };
}
export async function buscarCcmixter({ buscar = buscarJson, tags = CCMIXTER_TAGS, porTag = 12 } = {}) {
  const out = [];
  for (const tag of tags) {
    // As novidades (mais recentes) e as mais bem avaliadas de cada estilo.
    for (const [lic, ordem] of [['by', 'date'], ['by', 'rank'], ['zero', 'date']]) {
      try {
        const url = `https://ccmixter.org/api/query?f=json&lic=${lic}&tags=${encodeURIComponent(tag)}&sort=${ordem}&limit=${porTag}`;
        const l = await buscar(url);
        (Array.isArray(l) ? l : []).forEach((u) => {
          const x = daCcmixter(u);
          if (x) out.push(x);
        });
      } catch (e) {
        console.warn(`[acervo] ccMixter ${tag}/${lic}/${ordem}: ${e.message}`);
      }
    }
  }
  return out;
}

// ---------- Wikimedia Commons ----------
export const COMMONS_CATEGORIAS = ['Category:Musopen', 'Category:Audio files of classical music', 'Category:Piano music audio files', 'Category:Jazz audio files'];
// Converte um arquivo de áudio do Commons (com os metadados do imageinfo).
export function doCommons(p, categoria = '') {
  const ii = p.imageinfo && p.imageinfo[0];
  // Só gravação de verdade: MIDI (partitura tocada pelo aparelho) e formatos estranhos ficam de fora.
  if (!ii || !/^audio\/(ogg|mpeg|mp3|flac|x-flac|wav|x-wav|webm|opus)$/.test(ii.mime || '') || !/^https:\/\//.test(ii.url || '')) return null;
  const m = ii.extmetadata || {};
  const v = (k) => (m[k] && m[k].value) || '';
  const licenca = licencaAberta(v('LicenseUrl'), v('LicenseShortName')) || (/public domain|pd/i.test(v('LicenseShortName')) ? 'Domínio público' : null);
  if (!licenca) return null;
  const artistaNome = corta(semHtml(v('Artist')), 80) || null;
  if (!artistaNome || /unknown|desconhecid|anonymous/i.test(artistaNome)) return null;
  const titulo = corta(semHtml(v('ObjectName')) || String(p.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' '), 90);
  const segundos = Number(ii.duration || 0);
  if (segundos && (segundos < 40 || segundos > 20 * 60)) return null; // nem vinheta, nem gravação de horas
  return {
    artista: {
      externo: 'commons:' + artistaNome.toLowerCase(),
      nome: artistaNome,
      site: null,
      tipos: /orchestra|orquestra|ensemble|quartet|choir|coro|band/i.test(artistaNome) ? ['Banda'] : ['Músico'],
      bio: null, // vem da Wikipédia depois (biografiaWikipedia)
      licenca,
      credito: `${artistaNome} · Wikimedia Commons · ${licenca}`,
    },
    faixa: {
      externo: 'commons:' + p.pageid,
      titulo: titulo || 'Sem título',
      genero: estiloDe(categoria + ' ' + v('Categories') + ' ' + titulo),
      url: ii.url,
      fonte: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title || '')}`,
      licenca,
      descricao: corta(semHtml(v('ImageDescription')), 400) || null,
    },
  };
}
export async function buscarCommons({ buscar = buscarJson, categorias = COMMONS_CATEGORIAS, porCategoria = 40 } = {}) {
  const out = [];
  for (const cat of categorias) {
    try {
      const url =
        'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=categorymembers&gcmtype=file' +
        `&gcmtitle=${encodeURIComponent(cat)}&gcmlimit=${porCategoria}&prop=imageinfo&iiprop=url|mime|extmetadata|size&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl|ObjectName|ImageDescription|Categories`;
      const r = await buscar(url);
      Object.values((r && r.query && r.query.pages) || {}).forEach((p) => {
        const x = doCommons(p, cat);
        if (x) out.push(x);
      });
    } catch (e) {
      console.warn(`[acervo] Commons ${cat}: ${e.message}`);
    }
  }
  return out;
}
// Biografia pela Wikipédia (português primeiro; senão, inglês). Licença CC BY-SA, com o crédito.
export async function biografiaWikipedia(nome, { buscar = buscarJson } = {}) {
  for (const lang of ['pt', 'en']) {
    try {
      const r = await buscar(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(nome.replace(/ /g, '_'))}`);
      if (r && r.type === 'standard' && r.extract && r.extract.length > 80) {
        return {
          bio: corta(r.extract, 1500) + `\n\nBiografia: Wikipédia (${lang === 'pt' ? 'português' : 'inglês'}), licença CC BY-SA.`,
          foto: r.thumbnail && /^https:\/\//.test(r.thumbnail.source || '') ? r.thumbnail.source : null,
          site: r.content_urls && r.content_urls.desktop ? r.content_urls.desktop.page : null,
        };
      }
    } catch (e) {}
  }
  return null;
}

// Grava no banco o que veio das fontes (sem repetir: pelo id de fora). Devolve quantas faixas entraram.
export function gravarNoAcervo(db, itens, { limitePorArtista = 15 } = {}) {
  let novas = 0;
  for (const { artista: a, faixa: f } of itens) {
    if (!ESTILOS_ACERVO.includes(f.genero) || /instrumental|\bpiano\b|cinematic|classical/i.test(f.titulo + ' ' + (f.descricao || ''))) continue;
    if (db.prepare('SELECT 1 FROM acervo_faixas WHERE externo = ?').get(f.externo)) continue;
    let art = db.prepare('SELECT id FROM acervo_artistas WHERE externo = ?').get(a.externo);
    if (!art) {
      const id = newId('ac');
      db.prepare(`INSERT INTO acervo_artistas (id, nome, bio, tipos, site, licenca, credito, created_at, externo) VALUES (?,?,?,?,?,?,?,?,?)`).run(
        id, a.nome, a.bio, JSON.stringify(a.tipos || []), a.site, a.licenca, a.credito, now(), a.externo
      );
      art = { id };
    }
    if (db.prepare('SELECT COUNT(*) n FROM acervo_faixas WHERE artista_id = ?').get(art.id).n >= limitePorArtista) continue;
    db.prepare(`INSERT INTO acervo_faixas (id, artista_id, titulo, genero, url, fonte_url, licenca, created_at, externo, descricao, tags) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
      newId('af'), art.id, f.titulo, f.genero, f.url, f.fonte, f.licenca, now(), f.externo, f.descricao, f.tags || null
    );
    novas++;
  }
  return novas;
}
