// Fotos, vídeos e músicas. O app envia o arquivo direto no corpo (PUT /media, com Content-Type)
// e recebe o endereço para usar em posts, produtos, perfil, artistas etc.
import { mkdirSync, writeFileSync, createReadStream, existsSync, rmSync, linkSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fail, newId, now } from '../http.js';
import { makeImageModerator } from '../moderacaoImagem.js';
import { makeFfmpeg } from '../ffmpeg.js';

// Arquivos (PDF, Word, Excel, PowerPoint, texto, planilha, ZIP): só em conversa (uso=privado).
export const DOCS = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.ms-powerpoint': '.ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'text/plain': '.txt',
  'text/csv': '.csv',
  'application/zip': '.zip',
};
const TYPES = {
  'image/jpeg': 'imagem', 'image/png': 'imagem', 'image/webp': 'imagem', 'image/heic': 'imagem',
  'video/mp4': 'video', 'video/quicktime': 'video', 'audio/mpeg': 'audio', 'audio/mp4': 'audio', 'audio/aac': 'audio',
  // Áudio gravado na conversa: o celular grava em .m4a; o navegador do computador, em webm/ogg.
  'audio/webm': 'audio', 'audio/ogg': 'audio', 'video/webm': 'video',
  // Música de estúdio (como os artistas exportam): o servidor converte para AAC leve e apaga o original.
  'audio/wav': 'audio', 'audio/x-wav': 'audio', 'audio/wave': 'audio', 'audio/vnd.wave': 'audio',
  'audio/flac': 'audio', 'audio/x-flac': 'audio', 'audio/aiff': 'audio', 'audio/x-aiff': 'audio',
  // Outros formatos que o artista pode ter (o servidor converte para AAC na hora).
  'audio/opus': 'audio', 'audio/x-ms-wma': 'audio', 'audio/amr': 'audio', 'audio/3gpp': 'audio', 'audio/x-caf': 'audio',
};
// Nomes diferentes para o mesmo formato (cada celular/navegador manda de um jeito).
const APELIDO = { 'audio/mp3': 'audio/mpeg', 'audio/mpeg3': 'audio/mpeg', 'audio/x-mpeg': 'audio/mpeg', 'audio/x-mp3': 'audio/mpeg', 'audio/x-m4a': 'audio/mp4', 'audio/m4a': 'audio/mp4', 'audio/x-aac': 'audio/aac', 'audio/aacp': 'audio/aac', 'audio/x-wav': 'audio/wav', 'audio/vnd.wav': 'audio/wav' };
// Música de artista (?musica=1): tudo que não toca em qualquer celular e navegador vira AAC.
const TOCA_EM_TUDO = new Set(['audio/mpeg', 'audio/mp4', 'audio/aac']);
const tipoDe = (req) => {
  const m = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  return APELIDO[m] || m;
};
// Formatos de estúdio: pesados (WAV de 4 min ~ 40 MB); viram .m4a AAC 256 kbps (~8 MB).
export const ESTUDIO = new Set(['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave', 'audio/flac', 'audio/x-flac', 'audio/aiff', 'audio/x-aiff']);

// Áudio gravado na conversa pelo computador: webm/ogg não toca em todo celular (iPhone) e vem sem a duração.
// Vira .m4a na hora, que toca em qualquer aparelho.
const SO_NAVEGADOR = new Set(['audio/webm', 'audio/ogg']);

const EXT = { 'audio/wav': '.wav', 'audio/flac': '.flac', 'audio/aiff': '.aiff', 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'audio/mpeg': '.mp3', 'audio/mp4': '.m4a', 'audio/aac': '.aac', 'audio/webm': '.webm', 'audio/ogg': '.ogg', 'video/webm': '.webm' };
// "/media/md_x.mp4" e "/media/md_x" são o mesmo arquivo.
export const mediaIdOf = (v) => String(v || '').replace(/^.*\/media\//, '').replace(/\.[A-Za-z0-9]{2,4}$/, '');

export default function mediaRoutes(r, { db, cfg, hub, ff }) {
  const mod = cfg.imageModerator || makeImageModerator(cfg);
  const fx = ff || makeFfmpeg(cfg);
  // Vídeos que precisam virar MP4 comum (MOV, HEVC, 4K): um de cada vez, depois do envio.
  let filaVideo = Promise.resolve();
  const converterVideoDepois = (id, file) => {
    filaVideo = filaVideo
      .then(async () => {
        if (!(await fx.ok())) return;
        const info = await fx.probe(file);
        if (!fx.precisaConverter(info)) return;
        const size = await fx.videoUniversal(file);
        db.prepare(`UPDATE media SET mime = 'video/mp4', size = ? WHERE id = ?`).run(size, id);
      })
      .catch(() => {}); // arquivo que o ffmpeg não entende: fica como veio
    return filaVideo;
  };
  mediaRoutes.esperarConversoes = () => filaVideo;
  // Áudios de conversa antigos que ficaram em webm/ogg: converte por trás, um de cada vez, ao ligar o servidor.
  const converterAudiosAntigos = async () => {
    if (!(await fx.ok())) return;
    const tentados = new Set();
    for (const m of db.prepare("SELECT id, size FROM media WHERE mime IN ('audio/webm','audio/ogg') AND moderacao != 'removido' AND EXISTS (SELECT 1 FROM messages g WHERE g.media_type = 'audio' AND g.media LIKE '/media/' || media.id || '%') ORDER BY created_at DESC LIMIT 2000").all()) {
      const f = join(dir, m.id);
      if (tentados.has(m.id) || !existsSync(f)) continue;
      tentados.add(m.id);
      try {
        db.prepare("UPDATE media SET mime = 'audio/mp4', size = ? WHERE id = ?").run(await fx.audioLeve(f), m.id);
      } catch (e) {}
    }
  };
  mediaRoutes.converterAudiosAntigos = converterAudiosAntigos;
  const t9 = setTimeout(() => converterAudiosAntigos().catch(() => {}), 20000);
  if (t9.unref) t9.unref();
  const dir = join(cfg.dataDir, 'media');
  mkdirSync(dir, { recursive: true });

  // uso=privado: foto ou vídeo de conversa entre duas pessoas (fica só entre elas e não passa pela
  // regra de nudez). Qualquer outro uso é público (post, story, perfil, Date, loja, anúncio) e passa pela IA:
  //   bloquear -> o arquivo é apagado na hora e o envio é recusado (código "nudez");
  //   revisar  -> fica escondido até a equipe liberar;
  //   liberar  -> aparece normalmente. Biquíni, maiô e sunga podem.
  r.put('/media', async ({ req, raw, user, query }) => {
    const mime = tipoDe(req);
    const uso = query && query.uso === 'privado' ? 'privado' : 'publico';
    const musica = !!(query && query.musica === '1');
    // Arquivo (PDF, Word...): só dentro de conversa. Não passa por conversão nem pela regra de imagem.
    if (DOCS[mime]) {
      if (uso !== 'privado') fail(415, 'Arquivos (PDF, Word, planilha) só podem ser enviados nas conversas.');
      if (!raw.length) fail(400, 'Arquivo vazio.');
      if (raw.length > 50 * 1024 * 1024) fail(413, 'O arquivo pode ter até 50 MB.');
      const hashD = createHash('sha256').update(raw).digest('hex');
      const idD = newId('md');
      writeFileSync(join(dir, idD), raw);
      db.prepare('INSERT INTO media (id, owner_id, mime, size, created_at, uso, moderacao, nudez, hash) VALUES (?,?,?,?,?,?,?,?,?)').run(idD, user.id, mime, raw.length, now(), 'privado', 'liberado', null, hashD);
      return { id: idD, url: `/media/${idD}${DOCS[mime]}`, type: 'arquivo', size: raw.length };
    }
    if (!TYPES[mime]) fail(415, 'Tipo de arquivo não aceito. Envie foto (JPG, PNG, WEBP), vídeo (MP4), música (MP3, M4A, WAV, FLAC, AIFF, OGG, OPUS, WMA) ou, nas conversas, PDF, Word, Excel ou PowerPoint.');
    if (!raw.length) fail(400, 'Arquivo vazio.');
    const id = newId('md');
    const file = join(dir, id);
    // Arquivo repetido (a mesma foto ou o mesmo vídeo já está no servidor): não guarda de novo.
    // O novo endereço aponta para o mesmo arquivo no disco (link), e o espaço é usado uma vez só.
    // Apagar um dos endereços não apaga o arquivo enquanto outro ainda usa.
    // A impressão digital é do arquivo como chegou (antes de converter vídeo ou áudio).
    const hash = createHash('sha256').update(raw).digest('hex');
    const igual = db.prepare(`SELECT * FROM media WHERE hash = ? AND moderacao != 'removido' ORDER BY created_at LIMIT 1`).get(hash);
    let ligado = false;
    if (igual && existsSync(join(dir, igual.id))) {
      try {
        linkSync(join(dir, igual.id), file);
        ligado = true;
      } catch (e) {
        ligado = false;
      }
    }
    // Repetido: vale o formato e o tamanho do que já está guardado (já convertido, se foi o caso).
    let mimeFinal = ligado ? igual.mime : mime;
    let size = ligado ? igual.size : raw.length;
    if (!ligado) {
      writeFileSync(file, raw);
      // WAV/FLAC/AIFF: converte na hora (uns segundos) para AAC leve e apaga o original pesado.
      // Sem ffmpeg no servidor, guarda como veio (o celular toca WAV também).
      if ((ESTUDIO.has(mime) || SO_NAVEGADOR.has(mime) || (musica && TYPES[mime] === 'audio' && !TOCA_EM_TUDO.has(mime))) && (await fx.ok())) {
        try {
          size = await fx.audioLeve(file);
          mimeFinal = 'audio/mp4';
        } catch (e) {
          // arquivo que o ffmpeg não entende: fica como veio
        }
      }
    }
    let res = { decisao: 'liberar' };
    // A mesma foto já foi conferida como pública: vale a mesma decisão (não confere de novo).
    if (uso === 'publico' && igual && igual.uso === 'publico' && ligado) res = { decisao: igual.moderacao === 'revisao' ? 'revisar' : 'liberar', nudez: igual.nudez };
    else if (uso === 'publico' && TYPES[mime] === 'imagem') res = await mod.image(raw);
    else if (uso === 'publico' && TYPES[mime] === 'video' && mod.ready) res = await mod.frames(await mod.grab(file, { count: 6, everySec: 2 }));
    if (res.decisao === 'bloquear') {
      rmSync(file, { force: true });
      db.prepare('INSERT INTO moderacao_log (id, user_id, kind, ref, nudez, decisao, created_at) VALUES (?,?,?,?,?,?,?)').run(newId('ml'), user.id, TYPES[mime] === 'video' ? 'video' : 'foto', null, res.nudez == null ? null : res.nudez, 'bloquear', now());
      fail(422, 'Essa imagem não pode ser publicada: nudez e partes íntimas à mostra não são permitidas no Realyz. Biquíni, maiô e sunga podem.', 'nudez');
    }
    const moderacao = res.decisao === 'revisar' ? 'revisao' : 'liberado';
    if (res.decisao !== 'liberar' || res.nudez != null) {
      // Registro da decisão (sem guardar a imagem bloqueada): a equipe vê quem tenta publicar nudez repetidas vezes.
      db.prepare('INSERT INTO moderacao_log (id, user_id, kind, ref, nudez, decisao, created_at) VALUES (?,?,?,?,?,?,?)').run(newId('ml'), user.id, TYPES[mime] === 'video' ? 'video' : 'foto', id, res.nudez == null ? null : res.nudez, res.decisao, now());
    }
    db.prepare('INSERT INTO media (id, owner_id, mime, size, created_at, uso, moderacao, nudez, hash) VALUES (?,?,?,?,?,?,?,?,?)').run(id, user.id, mimeFinal, size, now(), uso, moderacao, res.nudez == null ? null : res.nudez, hash);
    // Vídeo fora do padrão (MOV, HEVC do iPhone, 4K): vira MP4 H.264 1080p em segundo plano.
    if (TYPES[mime] === 'video' && !ligado) converterVideoDepois(id, file);
    // Vídeo e música levam a extensão no endereço (/media/md_x.mp4): o app e o navegador sabem
    // pelo endereço que é vídeo/som e já abrem no player certo (foto fica sem extensão, como antes).
    const ext = TYPES[mime] === 'video' ? '.mp4' : EXT[mimeFinal] || '';
    return { id, url: `/media/${id}${ext}`, type: TYPES[mime], size, moderacao, convertido: mimeFinal !== mime ? mimeFinal : undefined, repetido: ligado };
  }, { raw: true, status: 201, limitMb: (req) => (ESTUDIO.has(tipoDe(req)) || /musica=1/.test(req.url || '') ? cfg.maxAudioMb || 150 : cfg.maxUploadMb) });

  // Fila de revisão humana (só o administrador): liberar ou remover.
  r.get('/admin/moderacao', () => ({
    items: db.prepare(`SELECT id, owner_id AS ownerId, mime, nudez, created_at AS createdAt FROM media WHERE moderacao = 'revisao' ORDER BY created_at LIMIT 100`).all().map((m) => ({ ...m, url: `/admin/moderacao/${m.id}/arquivo` })),
  }), { auth: 'admin' });
  r.get('/admin/moderacao/:id/arquivo', ({ params, res }) => {
    const m = db.prepare('SELECT * FROM media WHERE id = ?').get(params.id);
    const file = m && join(dir, m.id);
    if (!m || !existsSync(file)) fail(404, 'Arquivo não encontrado.');
    res.writeHead(200, { 'Content-Type': m.mime, 'Cache-Control': 'no-store' });
    createReadStream(file).pipe(res);
  }, { auth: 'admin' });
  r.post('/admin/moderacao/:id/:acao', ({ params }) => {
    const m = db.prepare('SELECT * FROM media WHERE id = ?').get(params.id);
    if (!m) fail(404, 'Arquivo não encontrado.');
    if (params.acao === 'liberar') db.prepare(`UPDATE media SET moderacao = 'liberado' WHERE id = ?`).run(m.id);
    else if (params.acao === 'remover') {
      rmSync(join(dir, m.id), { force: true });
      rmSync(join(dir, m.id) + '.fala.wav', { force: true });
      db.prepare(`UPDATE media SET moderacao = 'removido' WHERE id = ?`).run(m.id);
      if (hub) hub.send(m.owner_id, 'moderacao', { id: m.id, removido: true });
    } else fail(404, 'Ação inválida.');
    return { id: m.id, moderacao: params.acao === 'liberar' ? 'liberado' : 'removido' };
  }, { auth: 'admin' });

  // Áudio da conversa em WAV 16 kHz mono, para o celular transcrever ("Ver transcrição").
  r.get('/media/:id/fala', async ({ params, res }) => {
    const m = db.prepare('SELECT * FROM media WHERE id = ?').get(mediaIdOf(params.id));
    const file = m && join(dir, m.id);
    if (!m || !existsSync(file) || !/^audio\//.test(m.mime)) fail(404, 'Áudio não encontrado.');
    if (m.efemera) fail(403, 'Áudio de visualização limitada não tem transcrição.');
    if (!(await fx.ok())) fail(503, 'Transcrição indisponível agora.');
    const wav = await fx.falaWav(file);
    const size = statSync(wav).size;
    res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': size, 'Cache-Control': 'private, max-age=86400', 'Access-Control-Allow-Origin': cfg.corsOrigin });
    createReadStream(wav).pipe(res);
  });

  // Público: as fotos e vídeos aparecem no app sem precisar de token. Vídeo e música aceitam "Range"
  // (o player do celular pede pedaços do arquivo para começar a tocar rápido).
  r.get('/media/:id', ({ params, req, res }) => {
    const m = db.prepare('SELECT * FROM media WHERE id = ?').get(mediaIdOf(params.id));
    const file = m && join(dir, m.id);
    if (!m || !existsSync(file)) fail(404, 'Arquivo não encontrado.');
    // Em revisão ou removido: não aparece para ninguém até a equipe liberar.
    if (m.moderacao && m.moderacao !== 'liberado') fail(404, 'Arquivo em análise.');
    // Visualização única / duas vezes: o celular e o navegador não guardam cópia do arquivo.
    const headers = { 'Content-Type': m.mime, 'Cache-Control': m.efemera ? 'private, no-store' : 'public, max-age=31536000, immutable', 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': cfg.corsOrigin };
    // Arquivo de conversa (PDF, Word...): sempre baixa, nunca abre como página dentro do site.
    if (DOCS[m.mime]) Object.assign(headers, { 'Content-Disposition': 'attachment', 'X-Content-Type-Options': 'nosniff' });
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range) {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), m.size - 1) : m.size - 1;
      if (start > end || start >= m.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${m.size}` });
        return res.end();
      }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${m.size}`, 'Content-Length': end - start + 1 });
      createReadStream(file, { start, end }).pipe(res);
    } else {
      res.writeHead(200, { ...headers, 'Content-Length': m.size });
      createReadStream(file).pipe(res);
    }
  }, { auth: false });
}
