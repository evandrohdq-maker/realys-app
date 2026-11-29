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
      ['Paradise Found', 'Pop', 'Paradise_Found.mp3', 'mu1'],
      ['Late Night Radio', 'Pop', 'Late Night Radio.mp3', 'mu2'],
      ['Cloud Dancer', 'Eletrônica', 'Cloud Dancer.mp3', 'mu3'],
      ['Boogie Party', 'Rock', 'Boogie Party.mp3', 'mu4'],
      ['Pleasant Porridge', 'Rock', 'Pleasant Porridge.mp3', 'mu5'],
      ['Galactic Rap', 'Rap', 'Galactic Rap.mp3', 'mu6'],
      ['Space Jazz', 'Instrumental', 'Space Jazz.mp3', 'mu7'],
      ['Vibing Over Venus', 'Instrumental', 'Vibing Over Venus.mp3', 'mu8'],
      ['Morning', 'Instrumental', 'Morning.mp3', 'mu9'],
      ['Tiki Bar Mixer', 'Instrumental', 'Tiki Bar Mixer.mp3', 'mu10'],
      ['Del Rio Bravo', 'Instrumental', 'Del Rio Bravo.mp3', 'mu11'],
      ['Ether Vox', 'Pop', 'Ether Vox.mp3', 'mu12'],
    ],
  },
];

// Licenças aceitas no acervo: só as que deixam usar num app com propaganda (uso comercial).
export const LICENCAS_ACERVO = ['CC0', 'Domínio público', 'CC BY 4.0', 'CC BY 3.0', 'CC BY-SA 4.0', 'CC BY-SA 3.0'];

export function makeAcervo({ db, cfg }) {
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
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const mime = String(res.headers.get('content-type') || '').split(';')[0].trim();
    if (tipo === 'audio' && !/^audio\//.test(mime)) throw new Error('não é áudio');
    if (tipo === 'imagem' && !/^image\//.test(mime)) throw new Error('não é imagem');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 40 * 1024 * 1024) throw new Error('arquivo grande demais');
    const id = newId('md');
    writeFileSync(join(mediaDir, id), buf);
    db.prepare(`INSERT INTO media (id, owner_id, mime, size, created_at, uso, moderacao) VALUES (?,?,?,?,?,'publico','liberado')`).run(id, 'realys', mime, statSync(join(mediaDir, id)).size, now());
    return `/media/${id}`;
  };
  let baixando = false;
  const baixarCopias = async () => {
    if (baixando) return { pendentes: 0 };
    baixando = true;
    let feitas = 0;
    try {
      for (const f of db.prepare(`SELECT id, url, capa FROM acervo_faixas WHERE url LIKE 'http%' OR capa LIKE 'http%'`).all()) {
        try {
          if (/^http/.test(f.url)) db.prepare('UPDATE acervo_faixas SET url = ? WHERE id = ?').run(await guardar(f.url, 'audio'), f.id);
          if (/^http/.test(f.capa || '')) db.prepare('UPDATE acervo_faixas SET capa = ? WHERE id = ?').run(await guardar(f.capa, 'imagem'), f.id);
          feitas++;
        } catch (e) {
          console.warn(`[acervo] não deu para guardar ${f.id}: ${e.message}`);
        }
      }
      for (const a of db.prepare(`SELECT id, capa, foto FROM acervo_artistas WHERE capa LIKE 'http%' OR foto LIKE 'http%'`).all()) {
        try {
          if (/^http/.test(a.capa || '')) db.prepare('UPDATE acervo_artistas SET capa = ? WHERE id = ?').run(await guardar(a.capa, 'imagem'), a.id);
          if (/^http/.test(a.foto || '')) db.prepare('UPDATE acervo_artistas SET foto = ? WHERE id = ?').run(await guardar(a.foto, 'imagem'), a.id);
        } catch (e) {
          console.warn(`[acervo] não deu para guardar a imagem de ${a.id}: ${e.message}`);
        }
      }
    } finally {
      baixando = false;
    }
    return { feitas, pendentes: db.prepare(`SELECT COUNT(*) n FROM acervo_faixas WHERE url LIKE 'http%'`).get().n };
  };

  semear();
  // Produção: baixa as cópias um pouco depois de ligar (sem atrasar a subida do servidor).
  let timer = null;
  if (cfg.acervoBaixar) {
    timer = setTimeout(() => baixarCopias().catch(() => {}), 15000);
    if (timer.unref) timer.unref();
  }
  return { semear, baixarCopias, parar: () => timer && clearTimeout(timer) };
}
