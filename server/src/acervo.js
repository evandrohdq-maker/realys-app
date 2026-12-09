// Acervo livre do Realyz: músicas gratuitas de licença aberta (que permitem uso comercial com o
// crédito, como a CC BY) e os perfis dos artistas, com biografia. Fica todo no servidor: o app só
// busca quando a pessoa abre as Músicas (nada disso vai dentro do aplicativo).
// Nunca é vendido: as faixas do acervo não estão na tabela de músicas à venda, então o
// /tracks/comprar não acha nenhuma delas.
//
// Em produção, o servidor baixa uma cópia de cada música e capa para o próprio disco (uma vez só)
// e passa a tocar daqui, sem depender do site de origem. O link da fonte fica guardado.
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { newId, now } from './http.js';
import { buscarCcmixter, buscarCommons, biografiaWikipedia, gravarNoAcervo, buscarJson, fetchOuCurl, UA, estiloDe, tagsCcmixter } from './acervoFontes.js';

const IC = (file) => `https://incompetech.com/music/royalty-free/mp3-royaltyfree/${encodeURIComponent(file)}`;
const CAPA = (id) => `https://picsum.photos/seed/realys-cd-${id}/600/600`;

// Primeiro artista do acervo. Biografia escrita pelo Realyz.
export const ACERVO_INICIAL = [
  {
    id: 'ac_kevin_macleod',
    nome: 'Kevin MacLeod',
    tipos: ['Compositor', 'Músico'],
    cidade: 'Estados Unidos',
    desde: '1997',
    site: 'https://incompetech.com',
    licenca: 'CC BY 4.0',
    credito: 'Kevin MacLeod (incompetech.com) · Licença Creative Commons BY 4.0',
    capa: CAPA('kevin-capa'),
    bio:
      'Compositor norte-americano conhecido por uma das maiores bibliotecas de música livre do mundo. ' +
      'Há mais de duas décadas ele compõe trilhas instrumentais de quase todos os estilos (jazz, rock, ' +
      'eletrônica, orquestra, suspense e música ambiente) e libera tudo para qualquer pessoa usar, ' +
      'até em projetos comerciais, pedindo só o crédito. Suas faixas estão em milhares de vídeos, ' +
      'filmes independentes, jogos, podcasts e transmissões pelo mundo todo.',
    faixas: [
      ['Cloud Dancer', 'Eletrônica', 'Cloud Dancer.mp3', 'mu3'],
      ['Galactic Rap', 'Rap', 'Galactic Rap.mp3', 'mu6'],
    ],
  },
];

// Licenças aceitas no acervo: só as que deixam usar num app com propaganda (uso comercial).
export const LICENCAS_ACERVO = ['CC0', 'Domínio público', 'CC BY 4.0', 'CC BY 3.0', 'CC BY-SA 4.0', 'CC BY-SA 3.0'];

export function makeAcervo({ db, cfg, ff, buscar = buscarJson, baixar = fetchOuCurl, pausaMs = 1500 }) {
  const mediaDir = join(cfg.dataDir, 'media');
  mkdirSync(mediaDir, { recursive: true });

  // Coloca o acervo inicial no banco (só o que ainda não existe). Mantém o id antigo da faixa
  // (mu1…) para playlists e curtidas de quem já ouvia.
  const semear = () => {
    for (const a of ACERVO_INICIAL) {
      db.prepare(`INSERT OR IGNORE INTO acervo_artistas (id, nome, capa, bio, cidade, desde, tipos, site, licenca, credito, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
        a.id, a.nome, a.capa, a.bio, a.cidade, a.desde, JSON.stringify(a.tipos), a.site, a.licenca, a.credito, now()
      );
      a.faixas.forEach(([titulo, genero, arquivo, id], i) => {
        db.prepare(`INSERT OR IGNORE INTO acervo_faixas (id, artista_id, titulo, genero, capa, url, fonte_url, licenca, created_at) VALUES (?,?,?,?,?,?,?,?,?)`).run(
          id, a.id, titulo, genero, CAPA(id), IC(arquivo), IC(arquivo), a.licenca, now() + i
        );
      });
    }
  };

  // Cópia no próprio servidor: baixa a música/capa e grava como mídia do Realyz.
  const guardar = async (url, tipo) => {
    // Com calma e se identificando (os sites de origem bloqueiam quem baixa sem nome e rápido demais).
    // Referer do próprio site: o ccMixter só entrega o MP3 para quem vem das páginas dele (sem isso, 403).
    const res = await baixar(url, { redirect: 'follow', headers: { 'User-Agent': UA, Referer: new URL(url).origin + '/' }, signal: AbortSignal.timeout(60000) });
    // 401/403 (o site bloqueou o robô), 429 e 5xx: não é a música que sumiu, é o site que pediu
    // para esperar. Para de baixar dele nesta rodada e tenta de novo mais tarde; a faixa continua.
    if ([401, 403, 429].includes(res.status) || res.status >= 500) throw Object.assign(new Error(`HTTP ${res.status}`), { esperar: new URL(url).hostname });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    let mime = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const buf = Buffer.from(await res.arrayBuffer());
    // Site antigo que manda o MP3 como "arquivo qualquer": confere pelo começo do próprio arquivo.
    const pareceMp3 = buf.length > 1000 && (buf.slice(0, 3).toString() === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0));
    if (tipo === 'audio' && !/^audio\//.test(mime) && pareceMp3) mime = 'audio/mpeg';
    // Página no lugar do arquivo (bloqueio do site): também é "esperar", não "sumiu".
    if (tipo === 'audio' && !/^audio\//.test(mime)) throw Object.assign(new Error('não é áudio'), { esperar: new URL(url).hostname });
    if (tipo === 'imagem' && !/^image\//.test(mime)) throw new Error('não é imagem');
    if (buf.length > 60 * 1024 * 1024) throw new Error('arquivo grande demais');
    const id = newId('md');
    const arq = join(mediaDir, id);
    writeFileSync(arq, buf);
    let mimeFinal = mime;
    // OGG, FLAC, WAV (comuns no Wikimedia): vira AAC leve, que toca em todo celular e navegador.
    if (tipo === 'audio' && !/audio\/(mpeg|mp3|mp4|aac|x-m4a)/.test(mime) && ff && (await ff.ok())) {
      await ff.audioLeve(arq);
      mimeFinal = 'audio/mp4';
    }
    db.prepare(`INSERT INTO media (id, owner_id, mime, size, created_at, uso, moderacao) VALUES (?,?,?,?,?,'publico','liberado')`).run(id, 'realys', mimeFinal, statSync(arq).size, now());
    return `/media/${id}${mimeFinal === 'audio/mp4' ? '.m4a' : ''}`;
  };
  let baixando = false;
  const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
  // Uma cópia por vez, com uma pausa entre elas. Se um site pedir para esperar (429), para de
  // baixar dele nesta rodada; o que faltar é tentado de novo mais tarde (a cada hora).
  const baixarCopias = async () => {
    if (baixando) return { pendentes: -1 };
    baixando = true;
    const esperando = new Set();
    let feitas = 0;
    const host = (u) => {
      try {
        return new URL(u).hostname;
      } catch (e) {
        return '';
      }
    };
    const um = async (url, tipo, gravar, rotulo) => {
      if (!/^http/.test(url || '') || esperando.has(host(url))) return;
      try {
        gravar(await guardar(url, tipo));
        feitas++;
      } catch (e) {
        if (e.esperar) esperando.add(e.esperar);
        else {
          console.warn(`[acervo] não deu para guardar ${rotulo}: ${e.message}`);
          // Só sai do acervo a música que não existe mais na fonte (404/410) ou que é grande demais.
          // Se não deu para guardar a cópia por outro motivo, ela continua tocando pelo link da fonte.
          if (tipo === 'audio' && /HTTP 40[4]|HTTP 410|grande demais/.test(e.message)) db.prepare('UPDATE acervo_faixas SET ativo = 0 WHERE id = ?').run(rotulo);
        }
      }
      await dorme(pausaMs);
    };
    try {
      for (const f of db.prepare(`SELECT id, url, capa FROM acervo_faixas WHERE ativo = 1 AND (url LIKE 'http%' OR capa LIKE 'http%') ORDER BY (lower(url) LIKE '%.mp3%'), created_at`).all()) {
        await um(f.url, 'audio', (u) => db.prepare('UPDATE acervo_faixas SET url = ? WHERE id = ?').run(u, f.id), f.id);
        await um(f.capa, 'imagem', (u) => db.prepare('UPDATE acervo_faixas SET capa = ? WHERE id = ?').run(u, f.id), f.id);
      }
      for (const a of db.prepare(`SELECT id, capa, foto FROM acervo_artistas WHERE capa LIKE 'http%' OR foto LIKE 'http%'`).all()) {
        await um(a.capa, 'imagem', (u) => db.prepare('UPDATE acervo_artistas SET capa = ? WHERE id = ?').run(u, a.id), a.id);
        await um(a.foto, 'imagem', (u) => db.prepare('UPDATE acervo_artistas SET foto = ? WHERE id = ?').run(u, a.id), a.id);
      }
    } finally {
      baixando = false;
    }
    const pendentes = db.prepare(`SELECT COUNT(*) n FROM acervo_faixas WHERE ativo = 1 AND url LIKE 'http%'`).get().n;
    if (feitas || esperando.size) console.log(`[acervo] ${feitas} cópia(s) guardada(s); faltam ${pendentes}${esperando.size ? ` (esperando: ${[...esperando].join(', ')})` : ''}.`);
    return { feitas, pendentes, esperando: [...esperando] };
  };

  // Busca músicas novas nas fontes livres (ccMixter e Wikimedia Commons) até o limite do acervo.
  // Artista do Wikimedia ganha a biografia (e a foto) da Wikipédia, com o crédito.
  let importando = false;
  // Só o ccMixter (o Wikimedia trazia clássica, que o Realyz não quer no acervo).
  const importar = async ({ fontes = ['ccmixter'] } = {}) => {
    if (importando) return { novas: 0, ocupado: true };
    importando = true;
    try {
      const total = () => db.prepare('SELECT COUNT(*) n FROM acervo_faixas WHERE ativo = 1').get().n;
      const max = cfg.acervoMaxFaixas || 400;
      let novas = 0;
      const porFonte = {};
      for (const fonte of fontes) {
        if (total() >= max) break;
        const itens = fonte === 'ccmixter' ? await buscarCcmixter({ buscar }) : await buscarCommons({ buscar });
        const cabem = Math.max(0, max - total());
        const n = gravarNoAcervo(db, itens.slice(0, cabem * 2)) ;
        porFonte[fonte] = n;
        novas += n;
      }
      // Corta o que passou do limite (as mais novas saem) e completa as biografias que faltam.
      const passou = total() - max;
      if (passou > 0) db.prepare(`UPDATE acervo_faixas SET ativo = 0 WHERE id IN (SELECT id FROM acervo_faixas WHERE ativo = 1 AND externo IS NOT NULL ORDER BY created_at DESC LIMIT ?)`).run(passou);
      for (const a of db.prepare(`SELECT id, nome FROM acervo_artistas WHERE bio IS NULL AND externo LIKE 'commons:%' LIMIT 60`).all()) {
        const w = await biografiaWikipedia(a.nome, { buscar });
        if (w) db.prepare('UPDATE acervo_artistas SET bio = ?, foto = COALESCE(foto, ?), site = COALESCE(site, ?) WHERE id = ?').run(w.bio, w.foto, w.site, a.id);
        else db.prepare('UPDATE acervo_artistas SET bio = ? WHERE id = ?').run(`${a.nome}: gravação livre do acervo do Wikimedia Commons, com licença aberta.`, a.id);
      }
      // Artista sem nenhuma faixa ativa não aparece.
      db.prepare(`UPDATE acervo_artistas SET ativo = CASE WHEN EXISTS (SELECT 1 FROM acervo_faixas f WHERE f.artista_id = acervo_artistas.id AND f.ativo = 1) THEN 1 ELSE 0 END`).run();
      console.log(`[acervo] ${novas} música(s) nova(s) ${JSON.stringify(porFonte)}; acervo com ${total()}.`);
      return { novas, porFonte, total: total() };
    } finally {
      importando = false;
    }
  };

  // Refaz o estilo das músicas do ccMixter pelas tags. As antigas (sem tags guardadas) buscam as
  // tags no ccMixter, 20 por pedido, com calma. Sem estilo do acervo nas tags: fica como estava.
  let reclassificando = false;
  const reclassificar = async ({ lote = 20, maximo = 2000 } = {}) => {
    if (reclassificando) return { ocupado: true };
    reclassificando = true;
    let mudaram = 0;
    let conferidas = 0;
    const muda = db.prepare('UPDATE acervo_faixas SET tags = ?, genero = COALESCE(?, genero) WHERE externo = ?');
    try {
      // 1) As que já têm as tags: só recalcula (sem internet).
      for (const f of db.prepare(`SELECT externo, tags, genero FROM acervo_faixas WHERE tags IS NOT NULL AND tags != '' AND externo LIKE 'ccmixter:%'`).all()) {
        const g = estiloDe(f.tags);
        if (g && g !== f.genero) (muda.run(f.tags, g, f.externo), mudaram++);
      }
      // 2) As antigas: pede as tags ao ccMixter.
      const faltam = db.prepare(`SELECT externo FROM acervo_faixas WHERE tags IS NULL AND externo LIKE 'ccmixter:%' LIMIT ?`).all(maximo).map((x) => x.externo.slice('ccmixter:'.length));
      for (let i = 0; i < faltam.length; i += lote) {
        const ids = faltam.slice(i, i + lote);
        let lista = [];
        try {
          lista = await buscar(`https://ccmixter.org/api/query?f=json&ids=${ids.map(encodeURIComponent).join(',')}`);
        } catch (e) {
          console.warn(`[acervo] reclassificar: ${e.message}`);
          break; // site fora do ar: tenta na próxima rodada
        }
        const vieram = new Set();
        for (const u of Array.isArray(lista) ? lista : []) {
          const id = String(u.upload_id || '');
          if (!ids.includes(id)) continue;
          vieram.add(id);
          const tags = tagsCcmixter(u);
          const antes = db.prepare('SELECT genero FROM acervo_faixas WHERE externo = ?').get('ccmixter:' + id);
          const g = estiloDe(tags);
          muda.run(tags, g, 'ccmixter:' + id);
          if (g && antes && antes.genero !== g) mudaram++;
          conferidas++;
        }
        // Não veio do ccMixter (apagada lá): marca como conferida para não pedir de novo.
        ids.filter((id) => !vieram.has(id)).forEach((id) => db.prepare(`UPDATE acervo_faixas SET tags = '' WHERE externo = ?`).run('ccmixter:' + id));
        await dorme(pausaMs);
      }
    } finally {
      reclassificando = false;
    }
    const faltando = db.prepare(`SELECT COUNT(*) n FROM acervo_faixas WHERE tags IS NULL AND externo LIKE 'ccmixter:%'`).get().n;
    console.log(`[acervo] reclassificação: ${conferidas} conferida(s) no ccMixter, ${mudaram} mudaram de estilo; faltam ${faltando}.`);
    return { conferidas, mudaram, faltando };
  };

  semear();
  // Produção: busca músicas novas e baixa as cópias um pouco depois de ligar (sem atrasar a
  // subida do servidor) e de novo todo dia.
  const timers = [];
  const rodar = async () => {
    if (cfg.acervoImportar) await importar().catch((e) => console.warn(`[acervo] importar: ${e.message}`));
    if (cfg.acervoImportar) await reclassificar().catch((e) => console.warn(`[acervo] reclassificar: ${e.message}`));
    if (cfg.acervoBaixar) await baixarCopias().catch(() => {});
  };
  if (cfg.acervoImportar || cfg.acervoBaixar) {
    const t1 = setTimeout(rodar, 20000);
    const t2 = setInterval(rodar, 86400000); // todo dia
    // O que ficou faltando (site pediu para esperar): tenta de novo a cada hora.
    const t3 = setInterval(() => cfg.acervoBaixar && baixarCopias().catch(() => {}), 3600000);
    [t1, t2, t3].forEach((t) => t.unref && t.unref());
    timers.push(t1, t2, t3);
  }
  return { semear, baixarCopias, importar, reclassificar, parar: () => timers.forEach((t) => clearTimeout(t)) };
}
