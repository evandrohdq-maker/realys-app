// Realyz Cursos: livraria do próprio Realyz, cursos de exemplo, texto dos livros e liberação das
// vendas depois da garantia. As rotas ficam em routes/cursos.js; as taxas em cursosTaxas.js.
//
// Livraria Realyz: clássicos brasileiros em DOMÍNIO PÚBLICO (autores mortos há mais de 70 anos).
// O texto vem do Projeto Gutenberg; o servidor guarda uma cópia e tira o cabeçalho, o rodapé e
// a licença deles (com isso o texto, que é de domínio público, pode ser vendido como edição do
// Realyz, sem usar a marca deles). A grafia é a original da época.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { now } from './http.js';
import { fetchOuCurl } from './acervoFontes.js';

const GUT = (n) => `https://www.gutenberg.org/cache/epub/${n}/pg${n}.txt`;
const UA = 'RealyzLivraria/1.0 (https://realyz.com.br; livros em dominio publico)';

// [id, título (grafia de hoje), autor, ano, nº no Gutenberg, cor da capa, preço em centavos, descrição]
export const LIVRARIA = [
  ['lv_dom_casmurro', 'Dom Casmurro', 'Machado de Assis', '1899', 55752, '#6B4E9B', 490,
    'Bentinho, já velho, conta a história do amor por Capitu desde a infância e a dúvida que atravessa o livro inteiro: ela o traiu ou não?'],
  ['lv_bras_cubas', 'Memórias Póstumas de Brás Cubas', 'Machado de Assis', '1881', 54829, '#2F6E8E', 490,
    'Um defunto autor narra a própria vida com ironia, sem medo de expor a vaidade e as fraquezas da elite do Rio de Janeiro.'],
  ['lv_esau_jaco', 'Esaú e Jacó', 'Machado de Assis', '1904', 56737, '#8E5A2F', 490,
    'Os gêmeos Pedro e Paulo brigam desde o ventre da mãe e crescem em lados opostos, no fim do Império e começo da República.'],
  ['lv_memorial_aires', 'Memorial de Aires', 'Machado de Assis', '1908', 55797, '#4E7D5B', 490,
    'O diário do conselheiro Aires, diplomata aposentado, que observa com delicadeza a vida e os amores de quem está à sua volta.'],
  ['lv_helena', 'Helena', 'Machado de Assis', '1876', 67162, '#9B4E6B', 490,
    'Ao morrer, o conselheiro Vale reconhece uma filha que ninguém conhecia. A chegada de Helena muda a família e esconde um segredo.'],
  ['lv_papeis_avulsos', 'Papéis Avulsos', 'Machado de Assis', '1882', 57001, '#5B5B8E', 490,
    'Contos clássicos, entre eles "O Alienista", em que um médico decide internar a cidade inteira em nome da ciência.'],
  ['lv_poesias_machado', 'Poesias Completas', 'Machado de Assis', '1901', 61653, '#7D6B2F', 490,
    'Os poemas reunidos pelo próprio Machado, de Crisálidas a Ocidentais.'],
  ['lv_cortico', 'O Cortiço', 'Aluísio Azevedo', '1890', 69187, '#A0522D', 490,
    'A vida agitada de um cortiço no Rio de Janeiro e a ambição de João Romão, dono do lugar, num retrato forte do Brasil do século XIX.'],
  ['lv_policarpo', 'Triste Fim de Policarpo Quaresma', 'Lima Barreto', '1915', 67535, '#2F7D7D', 490,
    'O major Quaresma ama o Brasil acima de tudo e tenta salvá-lo com ideias cada vez mais ousadas, até se chocar com a realidade.'],
  ['lv_iracema', 'Iracema', 'José de Alencar', '1865', 67740, '#3E8E4E', 490,
    'A lenda do Ceará: o amor da índia Iracema, "a virgem dos lábios de mel", pelo português Martim.'],
];

// Cursos de exemplo (marcados "Exemplo"): mostram aos criadores como fica a vitrine. Não se compram.
export const EXEMPLOS = [
  ['cx_treino_casa', 'treino', 'Saúde e treino', 'Treino em casa: 30 dias', 'Exemplo de criador', '#E07A3F', 4700,
    'Plano de 30 dias com vídeos curtos, sem aparelhos, para quem quer começar a se exercitar em casa. Inclui planilha de acompanhamento.',
    [['Aula 1: aquecimento e postura', 8], ['Aula 2: treino de pernas', 15], ['Aula 3: braços e abdômen', 14]]],
  ['cx_excel', 'curso', 'Trabalho e carreira', 'Planilhas do zero ao avançado', 'Exemplo de criador', '#2F8E5B', 9700,
    'Aprenda a montar planilhas de controle, fórmulas e gráficos para o trabalho e para o seu negócio.',
    [['Primeiros passos', 12], ['Fórmulas que todo mundo usa', 20], ['Gráficos e painéis', 18]]],
  ['cx_confeitaria', 'curso', 'Culinária', 'Confeitaria para vender', 'Exemplo de criador', '#C2577A', 19700,
    'Bolos, doces de festa e como calcular o preço para vender com lucro. Com apostila de receitas.',
    [['Massas básicas', 22], ['Recheios e coberturas', 25], ['Preço de venda e embalagem', 16]]],
  ['cx_mei', 'apostila', 'Negócios e MEI', 'Apostila: abra e organize seu MEI', 'Exemplo de criador', '#3F6FE0', 2700,
    'Passo a passo para abrir o MEI, emitir nota, pagar o DAS e separar as contas da empresa das contas pessoais.',
    []],
];

export const TIPOS_CURSO = ['curso', 'apostila', 'ebook', 'treino', 'mentoria'];
export const CATEGORIAS_CURSO = ['Saúde e treino', 'Trabalho e carreira', 'Negócios e MEI', 'Culinária', 'Beleza', 'Idiomas', 'Tecnologia', 'Música e arte', 'Agro', 'Fé e família', 'Concursos e estudos', 'Outros'];

// Tira do texto do Gutenberg o cabeçalho, o rodapé e a licença; junta as linhas de cada parágrafo.
export function limparTextoGutenberg(bruto) {
  let t = String(bruto || '').replace(/\r\n?/g, '\n').replace(/^﻿/, '');
  const ini = t.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/i);
  if (ini >= 0) t = t.slice(t.indexOf('\n', ini) + 1);
  const fim = t.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i);
  if (fim >= 0) t = t.slice(0, fim);
  // Qualquer linha que ainda cite o projeto (créditos de digitalização) sai.
  t = t.split('\n').filter((l) => !/gutenberg/i.test(l)).join('\n');
  t = t.replace(/_([^_\n]+)_/g, '$1'); // itálico marcado com _ _
  const pars = t
    .split(/\n\s*\n+/)
    .map((p) => p.split('\n').map((l) => l.trim()).filter(Boolean).join(' '))
    .map((p) => p.replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean);
  return pars.join('\n\n');
}

// Divide o livro em páginas de leitura (~4.500 letras, sem cortar parágrafo).
export function paginar(texto, tamanho = 4500) {
  const pars = String(texto || '').split('\n\n');
  const paginas = [];
  let atual = '';
  for (const p of pars) {
    if (atual && atual.length + p.length > tamanho) {
      paginas.push(atual);
      atual = '';
    }
    atual = atual ? `${atual}\n\n${p}` : p;
  }
  if (atual) paginas.push(atual);
  return paginas;
}

export function makeCursos({ db, cfg, wallet, hub, fiscal, baixar = fetchOuCurl }) {
  const dir = join(cfg.dataDir, 'livraria');
  mkdirSync(dir, { recursive: true });
  const arquivo = (id) => join(dir, `${id}.txt`);
  const cache = new Map();

  const semear = () => {
    const t = now();
    LIVRARIA.forEach(([id, titulo, autor, ano, n, cor, preco, desc], i) => {
      db.prepare(`INSERT OR IGNORE INTO cursos (id, criador_id, tipo, categoria, titulo, autor, descricao, preco, cor, livraria, fonte_url, licenca, ano, status, created_at, updated_at)
        VALUES (?, 'realys', 'ebook', 'Clássicos brasileiros', ?, ?, ?, ?, ?, 1, ?, 'Domínio público', ?, 'publicado', ?, ?)`).run(id, titulo, autor, desc, preco, cor, GUT(n), ano, t - i, t - i);
    });
    EXEMPLOS.forEach(([id, tipo, cat, titulo, autor, cor, preco, desc, aulas], i) => {
      db.prepare(`INSERT OR IGNORE INTO cursos (id, criador_id, tipo, categoria, titulo, autor, descricao, preco, cor, aulas, exemplo, status, created_at, updated_at)
        VALUES (?, 'realys', ?, ?, ?, ?, ?, ?, ?, ?, 1, 'publicado', ?, ?)`).run(id, tipo, cat, titulo, autor, desc, preco, cor, JSON.stringify(aulas.map(([t2, min]) => ({ titulo: t2, minutos: min }))), t - 100 - i, t - 100 - i);
    });
    // Texto já guardado no disco (servidor reiniciado): marca como pronto.
    for (const [id] of LIVRARIA) {
      if (existsSync(arquivo(id))) {
        const pags = paginar(readFileSync(arquivo(id), 'utf8')).length;
        db.prepare('UPDATE cursos SET texto_ok = 1, paginas = ? WHERE id = ?').run(pags, id);
      }
    }
  };

  // Baixa o texto dos livros que ainda não estão no disco (com calma: um por vez).
  let baixando = false;
  const baixarLivros = async () => {
    if (baixando) return;
    baixando = true;
    try {
      const faltam = db.prepare("SELECT id, fonte_url FROM cursos WHERE livraria = 1 AND texto_ok = 0 AND fonte_url IS NOT NULL").all();
      for (const l of faltam) {
        try {
          const res = await baixar(l.fonte_url, { redirect: 'follow', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const texto = limparTextoGutenberg(await res.text());
          if (texto.length < 5000) throw new Error('texto curto demais');
          guardarTexto(l.id, texto);
        } catch (e) {
          console.warn(`[livraria] ${l.id}: ${e.message}`);
        }
        await new Promise((r) => setTimeout(r, 3000));
      }
    } finally {
      baixando = false;
    }
  };

  const guardarTexto = (id, texto) => {
    writeFileSync(arquivo(id), texto);
    cache.delete(id);
    db.prepare('UPDATE cursos SET texto_ok = 1, paginas = ?, updated_at = ? WHERE id = ?').run(paginar(texto).length, now(), id);
  };

  const paginasDe = (id) => {
    if (!cache.has(id)) {
      if (!existsSync(arquivo(id))) return null;
      if (cache.size > 6) cache.delete(cache.keys().next().value);
      cache.set(id, paginar(readFileSync(arquivo(id), 'utf8')));
    }
    return cache.get(id);
  };

  // Garantia acabou: o dinheiro retido vai para o criador (menos a taxa). Livro do próprio Realyz:
  // o valor já está no Realyz, só marca e registra a receita.
  const liberarVencidas = () => {
    const vencidas = db.prepare("SELECT * FROM cursos_compras WHERE status = 'retida' AND libera_em <= ?").all(now());
    for (const c of vencidas) {
      try {
        db.exec('BEGIN IMMEDIATE');
        const ainda = db.prepare("SELECT status FROM cursos_compras WHERE id = ?").get(c.id);
        if (ainda.status !== 'retida') {
          db.exec('ROLLBACK');
          continue;
        }
        const curso = db.prepare('SELECT titulo FROM cursos WHERE id = ?').get(c.curso_id) || { titulo: 'curso' };
        if (c.criador_id === 'realys') {
          fiscal.registrar({ origem: 'venda_ebook', ref: c.id, tomadorId: c.aluno_id, valorCents: c.preco });
        } else {
          const liquido = c.preco - c.taxa;
          wallet.move('realys', 'saldo', -liquido, 'Cursos retido', `Venda liberada ${c.id}`, c.id);
          wallet.move(c.criador_id, 'saldo', liquido, 'Cursos', `Venda de "${curso.titulo}" (garantia concluída)`, c.id);
          fiscal.registrar({ origem: 'comissao_curso', ref: c.id, tomadorId: c.criador_id, valorCents: c.taxa });
          hub && hub.send(c.criador_id, 'curso_liberado', { titulo: curso.titulo, valor: liquido / 100 });
        }
        db.prepare("UPDATE cursos_compras SET status = 'liberada', updated_at = ? WHERE id = ?").run(now(), c.id);
        db.exec('COMMIT');
      } catch (e) {
        try { db.exec('ROLLBACK'); } catch {}
        console.warn(`[cursos] liberar ${c.id}: ${e.message}`);
      }
    }
    return vencidas.length;
  };

  semear();
  const timers = [];
  const t1 = setInterval(() => liberarVencidas(), 10 * 60 * 1000);
  t1.unref && t1.unref();
  timers.push(t1);
  if (cfg.livrariaBaixar) {
    const t2 = setTimeout(() => baixarLivros().catch(() => {}), 30000);
    const t3 = setInterval(() => baixarLivros().catch(() => {}), 6 * 3600 * 1000);
    [t2, t3].forEach((t) => t.unref && t.unref());
    timers.push(t2, t3);
  }
  return { semear, baixarLivros, guardarTexto, paginasDe, liberarVencidas, parar: () => timers.forEach((t) => clearTimeout(t)) };
}
