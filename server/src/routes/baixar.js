// APK do Realyz servido pelo próprio servidor (sem depender das Releases do GitHub, que ficam fechadas
// quando o repositório é privado). O deploy/publicar-site.sh baixa o APK novo para data/baixar/.
//   GET /baixar/realyz.apk   → o arquivo (aceita "Range", para continuar download que caiu)
//   GET /app/versao          → { build, url, size } para o app saber se tem atualização
import { existsSync, statSync, readFileSync, createReadStream, appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
  const errosLog = join(cfg.dataDir, 'erros-app.log');
  const info = () => {
    try {
      return JSON.parse(readFileSync(join(dir, 'versao.json'), 'utf8'));
    } catch (e) {
      return null;
    }
  };
  // Travas da atualização (o admin controla pelo painel):
  //  - pausada: ninguém recebe a versão nova (versão com bug? pausa até corrigir)
  //  - percentual: a versão nova vai só para essa parte dos celulares (5%, 25%… 100%). Cada celular
  //    cai sempre do mesmo lado para a mesma versão (sorteio fixo pelo código do aparelho).
  //  - novaVersao: com quanto % cada versão nova começa (100 = todo mundo na hora)
  const controleArq = join(dir, 'controle.json');
  const lerControle = () => {
    let c = {};
    try {
      c = JSON.parse(readFileSync(controleArq, 'utf8'));
    } catch (e) {}
    return { pausada: !!c.pausada, percentual: c.percentual == null ? 100 : Number(c.percentual), novaVersao: c.novaVersao == null ? 100 : Number(c.novaVersao), build: Number(c.build) || 0 };
  };
  const gravarControle = (c) => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(controleArq, JSON.stringify(c));
  };
  // Versão nova publicada: o percentual volta para o de começo (novaVersao).
  const controleAtual = (build) => {
    const c = lerControle();
    if (build && c.build !== build) {
      c.build = build;
      c.percentual = c.novaVersao;
      try {
        gravarControle(c);
      } catch (e) {}
    }
    return c;
  };
  const sorteio = (id, build) => parseInt(createHash('sha256').update(`${id}:${build}`).digest('hex').slice(0, 8), 16) % 100;

  r.get('/app/versao', ({ query }) => {
    const v = info();
    if (!v || !existsSync(apk)) fail(404, 'APK ainda não publicado no servidor.');
    const build = Number(v.build) || 0;
    const c = controleAtual(build);
    const id = String((query && query.id) || '').slice(0, 80);
    const fora = c.pausada || (c.percentual < 100 && (!id || sorteio(id, build) >= c.percentual));
    // Fora da vez (ou pausada): responde sem link, o app segue na versão que já tem.
    if (fora) return { build: 0, url: null, size: 0, notes: '', name: '', aguardando: true };
    const base = cfg.publicUrl || 'https://api.realyz.com.br';
    return { build, name: v.name || `Realyz ${v.build}`, notes: v.notes || '', url: `${base}/baixar/realyz.apk`, size: statSync(apk).size };
  }, { auth: false });

  // Painel do admin: ver e mudar as travas da atualização.
  r.get('/admin/atualizacao', () => {
    const v = info();
    const build = v ? Number(v.build) || 0 : 0;
    const c = controleAtual(build);
    let erros = [];
    try {
      erros = readFileSync(errosLog, 'utf8').trim().split('\n').slice(-5).reverse().map((l) => JSON.parse(l));
    } catch (e) {}
    return { build, pausada: c.pausada, percentual: c.percentual, novaVersao: c.novaVersao, erros };
  }, { auth: 'admin' });
  r.post('/admin/atualizacao', ({ body }) => {
    const b = body || {};
    const v = info();
    const c = controleAtual(v ? Number(v.build) || 0 : 0);
    const pct = (x) => Math.max(0, Math.min(100, Math.round(Number(x))));
    if (b.pausada != null) c.pausada = !!b.pausada;
    if (b.percentual != null && Number.isFinite(Number(b.percentual))) c.percentual = pct(b.percentual);
    if (b.novaVersao != null && Number.isFinite(Number(b.novaVersao))) c.novaVersao = pct(b.novaVersao);
    gravarControle(c);
    return { ok: true, pausada: c.pausada, percentual: c.percentual, novaVersao: c.novaVersao };
  }, { auth: 'admin' });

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
