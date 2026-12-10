// Cartão de apresentação de uma música ou de um clipe (1080 x 1080): a capa da música (ou a imagem
// do vídeo) em destaque, o nome, o artista e a faixa dourada "Ouça no Realyz" com o link. É a prévia
// que aparece quando o link vai no WhatsApp, Instagram e outras redes. Gerado pelo ffmpeg, guardado
// em disco e refeito só quando muda.
import { mkdirSync, existsSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { quebrar } from './cartaoVaga.js';

const L = 1080;
const OURO = '0xF5C331';

// tipo: 'musica' (capa quadrada) ou 'clipe' (imagem do vídeo, 16:9).
// d = { titulo, artista, estilo, capa (endereço http da imagem ou null), link, chamada }
export function linhasMidia(d, tipo) {
  const video = tipo === 'clipe';
  const capaH = video ? 506 : 560;
  let y = 94 + capaH + 44;
  const out = [];
  const add = (texto, size, cor, espaco) => {
    if (!texto || y + size > L - 200) return;
    out.push({ texto, size, cor, y });
    y += size + espaco;
  };
  quebrar(d.titulo || (video ? 'Clipe' : 'Música'), 54, 2).forEach((l) => add(l, 54, 'white', 10));
  add([d.artista, d.estilo].filter(Boolean).join(' · '), 34, OURO, 12);
  return {
    capaH,
    capaW: video ? 900 : 560,
    linhas: out,
    selo: { texto: video ? 'CLIPE NO REALYZ' : 'MÚSICA NO REALYZ', size: 26, cor: OURO, y: 46 },
    rodape: [
      { texto: d.chamada || (video ? 'Assista no Realyz' : 'Ouça no Realyz'), size: 40, cor: '0x0B1124', y: L - 168 },
      { texto: String(d.link || '').replace(/^https?:\/\//, ''), size: 28, cor: '0x0B1124', y: L - 116 },
    ],
  };
}

export function makeCartaoMidia({ ff, cfg }) {
  const dir = join(cfg.dataDir, 'cartoes-midia');
  mkdirSync(dir, { recursive: true });
  const fonte = cfg.fonteVideo || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
  const andando = new Map();
  // Devolve o caminho do PNG (gera se mudou). null se o ffmpeg não estiver disponível.
  return async function cartao(id, tipo, d) {
    const nome = String(id).replace(/[^\w-]/g, '').slice(0, 60) || 'x';
    const chave = createHash('sha1').update(JSON.stringify([tipo, d])).digest('hex').slice(0, 12);
    const arq = join(dir, `${tipo}-${nome}-${chave}.png`);
    if (existsSync(arq)) return arq;
    if (andando.has(arq)) return andando.get(arq);
    const p = (async () => {
      const { capaH, capaW, linhas, selo, rodape } = linhasMidia(d, tipo);
      const tmp = join(dir, `.t-${nome}-${chave}`);
      mkdirSync(tmp, { recursive: true });
      const x0 = Math.round((L - capaW) / 2);
      const y0 = 94;
      const textos = (base) => {
        const f = [
          `drawbox=x=24:y=24:w=${L - 48}:h=${L - 48}:color=${OURO}:t=6`,
          `drawbox=x=${x0 - 6}:y=${y0 - 6}:w=${capaW + 12}:h=${capaH + 12}:color=${OURO}:t=6`,
          `drawbox=x=90:y=${L - 190}:w=${L - 180}:h=124:color=${OURO}:t=fill`,
        ];
        [selo, ...linhas, ...rodape].forEach((l, i) => {
          const arqT = join(tmp, `${i}.txt`);
          writeFileSync(arqT, l.texto);
          f.push(`drawtext=fontfile=${fonte}:textfile=${arqT}:fontsize=${l.size}:fontcolor=${l.cor}:x=(w-text_w)/2:y=${l.y}`);
        });
        return `${base}${f.join(',')}`;
      };
      const fundo = ['-f', 'lavfi', '-i', `color=c=0x0B1124:s=${L}x${L}`];
      try {
        let ok = false;
        if (d.capa) {
          // Com a capa: recorta no formato certo e põe no meio, com a moldura dourada.
          const grafo = `[1:v]scale=${capaW}:${capaH}:force_original_aspect_ratio=increase,crop=${capaW}:${capaH}[c];[0:v][c]overlay=${x0}:${y0},` ;
          try {
            await ff.run(ff.bin, ['-y', '-v', 'error', ...fundo, '-i', d.capa, '-frames:v', '1', '-filter_complex', textos(grafo), arq], { timeoutMs: 30000 });
            ok = true;
          } catch (e) {
            console.warn('[cartao-midia] capa', e.message);
          }
        }
        if (!ok) {
          // Sem capa (ou ela não abriu): o quadrado da capa fica escuro, com o nome do estilo.
          const nota = join(tmp, 'nota.txt');
          writeFileSync(nota, '♪');
          const sem = `drawbox=x=${x0}:y=${y0}:w=${capaW}:h=${capaH}:color=0x1B2340:t=fill,drawtext=fontfile=${fonte}:textfile=${nota}:fontsize=260:fontcolor=${OURO}:x=(w-text_w)/2:y=${y0 + Math.round(capaH / 2) - 150},`;
          await ff.run(ff.bin, ['-y', '-v', 'error', ...fundo, '-frames:v', '1', '-vf', textos(sem), arq], { timeoutMs: 30000 });
        }
        readdirSync(dir).filter((n) => n.startsWith(`${tipo}-${nome}-`) && n !== `${tipo}-${nome}-${chave}.png`).forEach((n) => rmSync(join(dir, n), { force: true }));
        return arq;
      } catch (e) {
        console.warn('[cartao-midia]', e.message);
        return null;
      } finally {
        rmSync(tmp, { recursive: true, force: true });
      }
    })();
    andando.set(arq, p);
    try {
      return await p;
    } finally {
      andando.delete(arq);
    }
  };
}
