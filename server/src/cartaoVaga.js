// Cartão de convite da vaga: uma imagem quadrada (1080 x 1080) nas cores do Realyz, com o título,
// a empresa, o valor, o horário, a escala, os benefícios e o link. Serve de prévia quando o link vai
// no WhatsApp e pode ser postado como imagem no grupo ou no Status. Gerado pelo ffmpeg (drawtext),
// guardado em disco e refeito só quando a vaga muda.
import { mkdirSync, existsSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const L = 1080;
const MARGEM = 90;
const OURO = '0xF5C331';
const UNID = { mes: 'por mês', dia: 'por dia', hora: 'por hora', turno: 'por turno' };
const TIPO = { clt: 'CLT', temporario: 'Temporário', extra: 'Extra', freela: 'Freela', estagio: 'Estágio' };
const brl = (v) => 'R$ ' + Number(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const dataBR = (iso, hoje) => (iso === hoje ? 'hoje' : iso ? iso.split('-').reverse().slice(0, 2).join('/') : '');

// Quebra o texto em linhas que cabem na largura (letra média da DejaVu Bold ≈ 0,6 do tamanho).
export function quebrar(texto, size, maxLinhas) {
  const cabe = Math.floor((L - 2 * MARGEM) / (size * 0.6));
  const palavras = String(texto || '').replace(/\s+/g, ' ').trim().split(' ');
  const linhas = [];
  let atual = '';
  for (const p of palavras) {
    const tenta = atual ? `${atual} ${p}` : p;
    if (tenta.length <= cabe) atual = tenta;
    else {
      if (atual) linhas.push(atual);
      atual = p.length > cabe ? p.slice(0, cabe - 1) + '…' : p;
    }
  }
  if (atual) linhas.push(atual);
  if (linhas.length > maxLinhas) {
    const corte = linhas.slice(0, maxLinhas);
    corte[maxLinhas - 1] = corte[maxLinhas - 1].replace(/.?$/, '…');
    return corte;
  }
  return linhas;
}

// O que vai escrito no cartão, de cima para baixo: [{ texto, size, cor, y }].
export function linhasDoCartao(d, empresa, link, hoje) {
  const out = [];
  let y = 120;
  // Não passa da faixa dourada do rodapé: o que não couber fica de fora (os detalhes estão no link).
  const add = (texto, size, cor, espaco = 14) => {
    if (y + size > L - 250) return;
    out.push({ texto, size, cor, y });
    y += size + espaco;
  };
  add(d.urgente ? 'EXTRA PARA HOJE · VAGA NO REALYZ' : 'VAGA DE EMPREGO · REALYZ', 30, OURO, 40);
  quebrar(d.titulo || 'Vaga', 70, 3).forEach((l) => add(l, 70, 'white', 16));
  y += 10;
  add(empresa || '', 40, OURO, 44);
  const valor = d.salario ? `${brl(d.salario)} ${UNID[d.salarioUnidade] || ''}` : '';
  const quando = d.urgente
    ? `${dataBR(d.data, hoje)}${d.horaInicio ? `, das ${d.horaInicio}${d.horaFim ? ` às ${d.horaFim}` : ''}` : ''}`
    : d.horaInicio
      ? `Das ${d.horaInicio}${d.horaFim ? ` às ${d.horaFim}` : ''}`
      : '';
  const itens = [
    valor,
    quando ? (d.urgente ? `Quando: ${quando}` : quando) : '',
    [d.urgente ? '' : TIPO[d.tipo], d.escala ? `escala ${d.escala}` : ''].filter(Boolean).join(' · '),
    d.urgente && d.qtd > 1 ? `${d.qtd} vagas` : '',
  ].filter(Boolean);
  itens.slice(0, 4).forEach((t) => add(t, 40, 'white', 18));
  if ((d.beneficios || []).length) quebrar(d.beneficios.join(' · '), 32, 2).forEach((l) => add(l, 32, '0xD9D2BF', 12));
  return { linhas: out, rodape: [{ texto: 'Candidate-se grátis:', size: 32, cor: '0x0B1124', y: L - 200 }, { texto: link.replace(/^https?:\/\//, ''), size: 36, cor: '0x0B1124', y: L - 156 }, { texto: 'Pessoas reais. Negócios reais.', size: 26, cor: OURO, y: L - 70 }] };
}

export function makeCartaoVaga({ ff, cfg }) {
  const dir = join(cfg.dataDir, 'cartoes-vaga');
  mkdirSync(dir, { recursive: true });
  const fonte = cfg.fonteVideo || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
  const andando = new Map();
  // Devolve o caminho do PNG (gera se a vaga mudou). null se o ffmpeg não estiver disponível.
  return async function cartao(vagaId, d, empresa, link) {
    const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
    const chave = createHash('sha1').update(JSON.stringify([d, empresa, link, d.urgente ? hoje : ''])).digest('hex').slice(0, 12);
    const arq = join(dir, `${vagaId}-${chave}.png`);
    if (existsSync(arq)) return arq;
    if (andando.has(arq)) return andando.get(arq);
    const p = (async () => {
      const { linhas, rodape } = linhasDoCartao(d, empresa, link, hoje);
      const tmp = join(dir, `.t-${vagaId}-${chave}`);
      mkdirSync(tmp, { recursive: true });
      try {
        // Cada texto num arquivo: sem problema com aspas, dois-pontos e acentos no drawtext.
        const filtros = [
          `drawbox=x=24:y=24:w=${L - 48}:h=${L - 48}:color=${OURO}:t=6`,
          `drawbox=x=${MARGEM - 30}:y=${L - 230}:w=${L - 2 * (MARGEM - 30)}:h=124:color=${OURO}:t=fill`,
        ];
        [...linhas, ...rodape].forEach((l, i) => {
          const f = join(tmp, `${i}.txt`);
          writeFileSync(f, l.texto);
          const x = rodape.includes(l) ? '(w-text_w)/2' : String(MARGEM);
          filtros.push(`drawtext=fontfile=${fonte}:textfile=${f}:fontsize=${l.size}:fontcolor=${l.cor}:x=${x}:y=${l.y}`);
        });
        await ff.run(ff.bin, ['-y', '-v', 'error', '-f', 'lavfi', '-i', `color=c=0x0B1124:s=${L}x${L}`, '-frames:v', '1', '-vf', filtros.join(','), arq], { timeoutMs: 30000 });
        // Versões antigas do cartão desta vaga saem.
        readdirSync(dir).filter((n) => n.startsWith(`${vagaId}-`) && n !== `${vagaId}-${chave}.png`).forEach((n) => rmSync(join(dir, n), { force: true }));
        return arq;
      } catch (e) {
        console.warn('[cartao-vaga]', e.message);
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
