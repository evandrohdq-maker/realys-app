// Músicas de fora do Realyz (Apple Music e YouTube): só busca e sugestões, para ouvir a prévia ou
// ver o clipe e ir para a loja. Nunca vendidas, nunca baixadas, nada vai para o banco.
// Precisa estar logado (protege a cota do YouTube e o limite da Apple).
import { makeMusicaExterna, ESTILOS_EXTERNOS } from '../musicaExterna.js';

export default function musicaExternaRoutes(r, deps) {
  const ext = deps.musicaExterna || (deps.musicaExterna = makeMusicaExterna({ cfg: deps.cfg }));
  // Aquece as sugestões padrão logo que o servidor liga: a primeira pessoa não espera a Apple e o YouTube.
  const aquecer = setTimeout(() => ext.sugestoes([]).catch(() => {}), 5000);
  if (aquecer && aquecer.unref) aquecer.unref();
  r.get('/musica-externa/buscar', ({ query }) => ext.buscar(String(query.q || ''), { comYoutube: query.yt !== '0' }));
  r.get('/musica-externa/mais-clipes', ({ query }) =>
    ext.maisClipes({
      artista: String(query.artista || ''),
      estilo: ESTILOS_EXTERNOS.includes(query.estilo) ? query.estilo : '',
      excluir: String(query.excluir || '').split(',').filter((x) => /^[\w-]{6,20}$/.test(x)).slice(0, 300),
    }),
  );
  r.get('/musica-externa/sugestoes', ({ query }) =>
    ext.sugestoes(String(query.estilos || '').split(',').map((s) => s.trim()).filter((s) => ESTILOS_EXTERNOS.includes(s))),
  );
}
