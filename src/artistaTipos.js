// Tipos de artista que o Realyz conhece. Não aparecem como lista na tela: o artista escreve no
// campo "Tipo de artista" e o app completa com o que se encaixa (sem acento, pelo começo das
// palavras ou pelos apelidos). O que ele escrever e não estiver aqui também vale.
// musica: true = tipo que costuma vender música (a página mostra os álbuns em destaque).
const T = (nome, palavras = '', musica = false) => ({ nome, palavras, musica });
export const TIPOS_ARTISTA = [
  T('Cantor', 'cantora cantando vocalista voz', true),
  T('Cantora', 'cantor cantando vocalista voz', true),
  T('Músico', 'musico musicista instrumentista', true),
  T('Banda', 'grupo conjunto', true),
  T('Dupla sertaneja', 'dupla sertanejo', true),
  T('DJ', 'dj disc jockey eletronica', true),
  T('Compositor', 'compositora letrista', true),
  T('Produtor musical', 'produtora beatmaker beat', true),
  T('Rapper', 'rap mc trap hip hop', true),
  T('MC', 'funk mc', true),
  T('Violonista', 'violao', true),
  T('Guitarrista', 'guitarra', true),
  T('Baterista', 'bateria', true),
  T('Tecladista', 'teclado piano pianista', true),
  T('Sanfoneiro', 'sanfona acordeon gaita gaiteiro', true),
  T('Coral', 'coro', true),
  T('Ministério de louvor', 'louvor gospel adoracao levita', true),
  T('Comediante', 'humorista comedia stand up standup piada', false),
  T('Humorista', 'comediante comedia piada', false),
  T('Ator', 'atriz atuacao teatro novela cinema', false),
  T('Atriz', 'ator atuacao teatro novela cinema', false),
  T('Dançarino', 'dancarina danca bailarino bailarina', false),
  T('Dançarina', 'dancarino danca bailarina', false),
  T('Mágico', 'magica ilusionista truques', false),
  T('Apresentador', 'apresentadora mestre de cerimonias cerimonialista', false),
  T('Locutor', 'locutora radialista narrador', false),
  T('Radialista', 'locutor radio', false),
  T('Animador de festas', 'animadora recreador recreacao festa', false),
  T('Palhaço', 'palhaca circo', false),
  T('Artista de circo', 'circense malabarista acrobata', false),
  T('Poeta', 'poesia declamador trovador', false),
  T('Escritor', 'escritora autor livro', false),
  T('Influenciador digital', 'influencer criador de conteudo youtuber', false),
  T('Imitador', 'imitacao cover sosia', false),
  T('Cover', 'tributo imitador', true),
  T('Artista plástico', 'pintor pintora escultor arte', false),
  T('Ventríloquo', 'boneco', false),
  T('Modelo', 'desfile', false),
];

const sem = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Até 3 sugestões para o que ele está escrevendo (as que começam igual vêm primeiro).
export function completarTipo(texto, jaTem = [], max = 3) {
  const q = sem(texto);
  if (q.length < 2) return [];
  const tem = new Set(jaTem.map(sem));
  return TIPOS_ARTISTA.filter((t) => !tem.has(sem(t.nome)))
    .map((t) => {
      const nome = sem(t.nome);
      const pal = sem(t.palavras);
      const nota = nome.startsWith(q) ? 3 : nome.split(' ').some((w) => w.startsWith(q)) ? 2 : pal.split(' ').some((w) => w.startsWith(q)) ? 1 : 0;
      return { ...t, nota };
    })
    .filter((t) => t.nota)
    .sort((a, b) => b.nota - a.nota)
    .slice(0, max);
}

// Pelo tipo, a página fala de música ou não (comediante, ator, mágico: sem álbuns em destaque).
export const tipoDeMusica = (tipos = []) => !tipos.length || tipos.some((n) => {
  const t = TIPOS_ARTISTA.find((x) => sem(x.nome) === sem(n));
  return t ? t.musica : false;
});
