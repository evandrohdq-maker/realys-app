// Viagens › Inspire-se: as fotos dos destinos e das aventuras (Wikipédia/Commons, com crédito),
// guardadas no nosso servidor e entregues daqui.
import { existsSync, statSync, createReadStream, openSync, readSync, closeSync } from 'node:fs';
import { makeViagens } from '../viagens.js';
import { fail } from '../http.js';

export default function viagensRoutes(r, deps) {
  const v = deps.viagens || (deps.viagens = makeViagens({ cfg: deps.cfg }));
  // Aquece logo que o servidor liga: a primeira pessoa já recebe as fotos prontas (e já baixadas).
  const aquecer = setTimeout(() => v.todas().catch(() => {}), 8000);
  if (aquecer && aquecer.unref) aquecer.unref();
  r.get('/viagens/fotos', () => v.todas());
  // A foto guardada no servidor (pública, como as fotos dos posts).
  r.get('/viagens/foto/:arq', ({ params, res }) => {
    const id = String(params.arq || '').replace(/\.jpg$/i, '');
    const file = v.caminhoFoto && v.caminhoFoto(id);
    if (!file || !existsSync(file)) fail(404, 'Foto não encontrada.');
    // O tipo pela assinatura do arquivo (a foto do Commons pode ser JPEG, PNG ou WebP).
    const cab = Buffer.alloc(12);
    const fd = openSync(file, 'r');
    readSync(fd, cab, 0, 12, 0);
    closeSync(fd);
    const tipo = cab[0] === 0x89 ? 'image/png' : cab.toString('ascii', 8, 12) === 'WEBP' ? 'image/webp' : 'image/jpeg';
    const cors = (deps.cfg && deps.cfg.corsOrigin) || '*';
    res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': statSync(file).size, 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': cors });
    createReadStream(file).pipe(res);
  }, { auth: false });
}
