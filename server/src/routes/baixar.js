// APK do Realyz servido pelo próprio servidor (sem depender das Releases do GitHub, que ficam fechadas
// quando o repositório é privado). O deploy/publicar-site.sh baixa o APK novo para data/baixar/.
//   GET /baixar/realyz.apk   → o arquivo (aceita "Range", para continuar download que caiu)
//   GET /app/versao          → { build, url, size } para o app saber se tem atualização
import { existsSync, statSync, readFileSync, createReadStream, appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fail } from '../http.js';

// Quantos downloads do APK estão em andamento agora. A atualização automática do servidor
// (deploy/auto-update.sh) espera eles terminarem antes de reiniciar, para não cortar no meio.
let ativos = 0;
function contar(res, stream) {
  ativos++;
  let fim = false;
  const sai = () => {
    if (!fim) {
      fim = true;
      ativos = Math.max(0, ativos - 1);
    }
  };
  res.on('close', sai);
  res.on('finish', sai);
  stream.on('error', () => {
    sai();
    res.destroy();
  });
  stream.pipe(res);
}

export default function baixarRoutes(r, { cfg }) {
  const dir = join(cfg.dataDir, 'baixar');
  const apk = join(dir, 'realyz.apk');
  const info = () => {
    try {
      return JSON.parse(readFileSync(join(dir, 'versao.json'), 'utf8'));
    } catch (e) {
      return null;
    }
  };
  r.get('/app/versao', () => {
    const v = info();
    if (!v || !existsSync(apk)) fail(404, 'APK ainda não publicado no servidor.');
    const base = cfg.publicUrl || 'https://api.realyz.com.br';
    return { build: Number(v.build) || 0, name: v.name || `Realyz ${v.build}`, notes: v.notes || '', url: `${base}/baixar/realyz.apk`, size: statSync(apk).size };
  }, { auth: false });

  r.get('/baixar/realyz.apk', ({ req, res }) => {
    if (!existsSync(apk)) fail(404, 'APK ainda não publicado no servidor.');
    const size = statSync(apk).size;
    const headers = { 'Content-Type': 'application/vnd.android.package-archive', 'Content-Disposition': 'attachment; filename="realyz.apk"', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range) {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start >= size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${size}` });
        return res.end();
      }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
      return contar(res, createReadStream(apk, { start, end }));
    }
    res.writeHead(200, { ...headers, 'Content-Length': size });
    contar(res, createReadStream(apk));
  }, { auth: false });

  // Motivo de o app ter fechado sozinho (mandado pelo celular na abertura seguinte). Só o admin lê.
  const errosLog = join(cfg.dataDir, 'erros-app.log');
  r.post('/app/erro', ({ body }) => {
    const b = body || {};
    const linha = JSON.stringify({ em: new Date().toISOString(), build: Number(b.build) || 0, aparelho: String(b.aparelho || '').slice(0, 120), texto: String(b.texto || '').slice(0, 8000) });
    try {
      if (existsSync(errosLog) && statSync(errosLog).size > 2 * 1024 * 1024) return { ok: true }; // não enche o disco
      mkdirSync(cfg.dataDir, { recursive: true });
      appendFileSync(errosLog, linha + '\n');
    } catch (e) {}
    return { ok: true };
  }, { auth: false });
  r.get('/app/erros', () => {
    try {
      return { erros: readFileSync(errosLog, 'utf8').trim().split('\n').slice(-30).reverse().map((l) => JSON.parse(l)) };
    } catch (e) {
      return { erros: [] };
    }
  }, { auth: 'admin' });

  r.get('/baixar/ativos', () => ({ ativos }), { auth: false });
}
